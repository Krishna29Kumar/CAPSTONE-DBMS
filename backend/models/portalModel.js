import { pool } from '../config/db.js';

// Portal queries are scoped by the signed-in user's hierarchy identifiers.
export async function dashboard(user) {
  let filter = 'h.id=?', value = user.household_id;
  if (user.role === 'doctor') { filter = 'h.village_id=?'; value = user.village_id; }
  if (user.role === 'manager') { filter = 'b.id=?'; value = user.block_id; }
  if (user.role === 'hospital') { filter = 'b.district_id=?'; value = user.district_id || 1; }
  const [rows] = await pool.execute(
    `SELECT m.id, m.first_name, m.last_name, m.gender, m.date_of_birth, m.relationship, m.blood_group, m.pregnant, 
            v.name AS village_name, h.household_code, 
            CASE WHEN EXISTS(SELECT 1 FROM dose_records dr WHERE dr.member_id = m.id AND dr.status = 'given') THEN 'done' ELSE 'due' END AS vaccination_status 
     FROM members m 
     JOIN households h ON h.id = m.household_id 
     JOIN villages v ON v.id = h.village_id 
     JOIN blocks b ON b.id = v.block_id 
     WHERE ${filter} 
     ORDER BY m.date_of_birth DESC`,
    [value ?? -1]
  );
  return rows;
}

export async function appointments(user) {
  let where = '1=1', args = [];
  if (user.role === 'user') {
    where = 'm.household_id = ?';
    args = [user.household_id || -1];
  } else if (user.role === 'doctor') {
    where = '(a.doctor_id = ? OR h.village_id = ?)';
    args = [user.id, user.village_id || -1];
  } else if (user.role === 'manager') {
    where = 'vil.block_id = ?';
    args = [user.block_id || -1];
  } else if (user.role === 'hospital') {
    where = 'b.district_id = ?';
    args = [user.district_id || 1];
  }

  const [r] = await pool.execute(
    `SELECT a.*, m.first_name, m.last_name, v.name AS vaccine_name, vil.name AS village_name, u.name AS doctor_name
     FROM appointments a 
     JOIN members m ON m.id = a.member_id 
     JOIN households h ON h.id = m.household_id
     JOIN villages vil ON vil.id = h.village_id
     JOIN blocks b ON b.id = vil.block_id
     JOIN vaccines v ON v.id = a.vaccine_id 
     LEFT JOIN users u ON u.id = a.doctor_id
     WHERE ${where} 
     ORDER BY a.appointment_date ASC LIMIT 100`,
    args
  );
  return r;
}

export async function metrics(user) {
  let clause = 'b.district_id=?', arg = user.district_id || 1;
  if (user.role === 'manager') { clause = 'b.id=?'; arg = user.block_id; }
  if (user.role === 'doctor') { clause = 'v.id=?'; arg = user.village_id; }
  if (user.role === 'user') { clause = 'h.id=?'; arg = user.household_id; }
  if (user.role === 'hospital') { clause = 'b.district_id=?'; arg = user.district_id || 1; }
  const [r] = await pool.execute(
    `SELECT COUNT(DISTINCT m.id) members, COUNT(DISTINCT CASE WHEN dr.member_id IS NOT NULL THEN m.id END) vaccinated 
     FROM members m 
     JOIN households h ON h.id = m.household_id 
     JOIN villages v ON v.id = h.village_id 
     JOIN blocks b ON b.id = v.block_id 
     LEFT JOIN dose_records dr ON dr.member_id = m.id AND dr.status = 'given' 
     WHERE ${clause}`,
    [arg || -1]
  );
  const a = r[0] || { members: 0, vaccinated: 0 };
  return { ...a, coverage: a.members ? Math.round(a.vaccinated * 100 / a.members) : 0 };
}

export async function recordDose(input, user) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const [rows] = await c.execute(
      'SELECT h.village_id FROM members m JOIN households h ON h.id=m.household_id WHERE m.id=? FOR UPDATE',
      [input.member_id]
    );
    if (!rows.length) throw Object.assign(new Error('Member not found'), { status: 404 });
    if (user.role === 'doctor' && rows[0].village_id !== user.village_id) {
      throw Object.assign(new Error('Member is outside your assigned village'), { status: 403 });
    }
    await c.query(
      'CALL sp_record_dose(?,?,?,?,?,?,@new_dose_id)',
      [input.member_id, input.vaccine_id, input.dose_number, input.date_given, user.id, input.batch_no || null]
    );
    const [[idRow]] = await c.query('SELECT @new_dose_id AS id');
    await c.commit();
    return idRow.id;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}

export async function createCamp(x, user) {
  let villageId = x.village_id ? Number(x.village_id) : null;
  if (!villageId && x.village_name) {
    const [v] = await pool.execute('SELECT id FROM villages WHERE LOWER(name) LIKE CONCAT("%", LOWER(?), "%") LIMIT 1', [x.village_name.trim()]);
    if (v.length) villageId = v[0].id;
  }
  if (!villageId) villageId = user.village_id || 1;

  let hospitalId = user.hospital_id;
  if (!hospitalId && user.role === 'hospital') {
    const hosp = await getHospitalInfo(user);
    if (hosp) hospitalId = hosp.id;
  }

  let assignedDoctorId = x.assigned_doctor_id ? Number(x.assigned_doctor_id) : null;
  let assignedDoctorName = x.assigned_doctor_name?.trim() || null;

  if (assignedDoctorId && !assignedDoctorName) {
    const [dRows] = await pool.execute('SELECT name FROM users WHERE id = ?', [assignedDoctorId]);
    if (dRows.length) assignedDoctorName = dRows[0].name;
  } else if (!assignedDoctorId && assignedDoctorName) {
    const [dRows] = await pool.execute(
      'SELECT id, name FROM users WHERE role = "doctor" AND (LOWER(name) = LOWER(?) OR LOWER(name) LIKE CONCAT("%", LOWER(?), "%")) LIMIT 1',
      [assignedDoctorName, assignedDoctorName]
    );
    if (dRows.length) {
      assignedDoctorId = dRows[0].id;
      assignedDoctorName = dRows[0].name;
    }
  }

  const [r] = await pool.execute(
    `INSERT INTO vaccination_camps (
      village_id,
      camp_date,
      organized_by,
      title,
      status,
      campaign_type,
      venue,
      target_doses,
      required_staff,
      required_supplies,
      target_age_group,
      timing,
      hospital_id,
      assigned_doctor_id,
      assigned_doctor_name
    ) VALUES (?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      villageId,
      x.camp_date,
      user.id,
      x.title || 'Village Health & Vaccination Outreach',
      x.campaign_type || 'Immunization & Health Checkup',
      x.venue || 'Gram Panchayat Hall / Health Center',
      x.target_doses ? Number(x.target_doses) : 100,
      x.required_staff || '1 Doctor, 2 Nurses, 2 ASHA Workers',
      x.required_supplies || 'Vaccine cold-chain box, Syringes, First-Aid kits, BP monitor',
      x.target_age_group || 'All Age Groups',
      x.timing || '09:00 AM - 04:00 PM',
      hospitalId || null,
      assignedDoctorId,
      assignedDoctorName
    ]
  );

  const [createdRows] = await pool.execute(
    `SELECT c.*, v.name AS village_name, b.name AS block_name, h.name AS hospital_name,
            COALESCE(c.assigned_doctor_name, u.name) AS assigned_doctor_name,
            u.email AS assigned_doctor_email
     FROM vaccination_camps c 
     JOIN villages v ON v.id = c.village_id 
     JOIN blocks b ON b.id = v.block_id 
     LEFT JOIN hospitals h ON h.id = c.hospital_id 
     LEFT JOIN users u ON u.id = c.assigned_doctor_id
     WHERE c.id = ?`,
    [r.insertId]
  );
  return createdRows[0] || { id: r.insertId, ...x, village_id: villageId };
}

export async function camps(user) {
  let scope = '1=1', args = [];
  if (user.role === 'user') {
    scope = `(b.district_id = (SELECT b2.district_id FROM households h JOIN villages v2 ON v2.id = h.village_id JOIN blocks b2 ON b2.id = v2.block_id WHERE h.id = ?) OR 1=1)`;
    args = [user.household_id || -1];
  } else if (user.role === 'doctor') {
    scope = '(b.district_id = (SELECT b2.district_id FROM villages v2 JOIN blocks b2 ON b2.id = v2.block_id WHERE v2.id = ?) OR c.village_id = ? OR c.assigned_doctor_id = ? OR 1=1)';
    args = [user.village_id || -1, user.village_id || -1, user.id];
  } else if (user.role === 'manager') {
    scope = '(b.id = ? OR b.district_id = (SELECT b2.district_id FROM blocks b2 WHERE b2.id = ?))';
    args = [user.block_id || -1, user.block_id || -1];
  } else if (user.role === 'hospital') {
    scope = 'b.district_id = ?';
    args = [user.district_id || 1];
  }
  const [r] = await pool.execute(
    `SELECT c.*, v.name AS village_name, b.name AS block_name,
            COALESCE(h.name, 'Nandurbar District Civil Hospital') AS hospital_name,
            COALESCE(h.address, 'Civil Hospital Road, Station Area, Nandurbar - 425412') AS hospital_address,
            COALESCE(h.phone, '+91 2564 222100') AS hospital_phone,
            COALESCE(h.license_no, 'MAH-NDB-HOSP-2024-001') AS hospital_license_no,
            COALESCE(h.hospital_type, 'District Hospital') AS hospital_type,
            COALESCE(h.emergency_helpline, '108') AS emergency_helpline,
            COALESCE(c.assigned_doctor_name, u.name, 'Dr Aarav Patil (Duty Medical Officer)') AS assigned_doctor_name,
            COALESCE(u.email, 'doctor1@villagehealth.in') AS assigned_doctor_email
     FROM vaccination_camps c 
     JOIN villages v ON v.id = c.village_id 
     JOIN blocks b ON b.id = v.block_id 
     LEFT JOIN hospitals h ON (h.id = c.hospital_id OR (c.hospital_id IS NULL AND h.id = 1))
     LEFT JOIN users u ON u.id = c.assigned_doctor_id
     WHERE c.camp_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) AND ${scope} 
     ORDER BY c.camp_date ASC LIMIT 100`,
    args
  );
  return r;
}

export async function warehouseAnalytics(user) {
  const [r] = await pool.execute(
    `SELECT v.village_name, va.vaccine_name, SUM(f.dose_count) doses 
     FROM fact_vaccination f 
     JOIN dim_village v ON v.village_key = f.village_key 
     JOIN dim_vaccine va ON va.vaccine_key = f.vaccine_key 
     JOIN villages ov ON ov.id = v.village_id 
     JOIN blocks b ON b.id = ov.block_id 
     WHERE b.district_id = ? 
     GROUP BY v.village_name, va.vaccine_name 
     ORDER BY v.village_name, va.vaccine_name LIMIT 500`,
    [user.district_id || -1]
  );
  return r;
}

// Add a family member to the user's household
export async function addMember(input, user) {
  let householdId = user.household_id;
  if (!householdId) {
    const code = `NDB-HH-${Date.now().toString().slice(-6)}`;
    const [hRes] = await pool.execute(
      'INSERT INTO households (village_id, household_code, head_name, phone) VALUES (?, ?, ?, ?)',
      [user.village_id || 1, code, user.name, input.phone || null]
    );
    householdId = hRes.insertId;
    await pool.execute('UPDATE users SET household_id = ? WHERE id = ?', [householdId, user.id]);
    user.household_id = householdId;
  }

  const [res] = await pool.execute(
    `INSERT INTO members (household_id, first_name, last_name, gender, date_of_birth, relationship, blood_group, pregnant)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      householdId,
      input.first_name,
      input.last_name || '',
      input.gender || 'female',
      input.date_of_birth,
      input.relationship || 'other',
      input.blood_group || null,
      input.pregnant ? 1 : 0
    ]
  );

  const newMemberId = res.insertId;

  // Add notification
  try {
    await pool.execute(
      'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
      [
        user.id,
        'Family member added',
        `Successfully added ${input.first_name} ${input.last_name || ''} to your family health records.`
      ]
    );
  } catch (_) {}

  return {
    id: newMemberId,
    household_id: householdId,
    first_name: input.first_name,
    last_name: input.last_name || '',
    gender: input.gender || 'female',
    date_of_birth: input.date_of_birth,
    relationship: input.relationship || 'other',
    blood_group: input.blood_group || null,
    vaccination_status: 'due'
  };
}

// Join / Register family member for an upcoming vaccination camp
export async function joinCamp(input, user) {
  const { camp_id, member_id, member_name, phone, age, gender } = input;

  const [res] = await pool.execute(
    `INSERT INTO camp_registrations (camp_id, member_id, member_name, phone, age, gender, registered_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      camp_id,
      member_id ? Number(member_id) : null,
      member_name,
      phone,
      Number(age),
      gender || 'female',
      user.id
    ]
  );

  // Add confirmation notification
  try {
    const [camps] = await pool.execute('SELECT title, camp_date FROM vaccination_camps WHERE id = ?', [camp_id]);
    const campTitle = camps[0]?.title || 'Health & Vaccination Outreach Camp';
    await pool.execute(
      'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
      [
        user.id,
        'Campaign registration confirmed',
        `Successfully registered ${member_name} for "${campTitle}". Our medical outreach team will contact ${phone}.`
      ]
    );
  } catch (_) {}

  return res.insertId;
}

// Fetch camp registrations for the current user/hierarchy
export async function getCampRegistrations(user) {
  try {
    let where = 'cr.registered_by = ?';
    let args = [user.id];
    if (user.role === 'doctor') {
      where = 'c.village_id = ?';
      args = [user.village_id || -1];
    } else if (user.role === 'manager') {
      where = 'b.id = ?';
      args = [user.block_id || -1];
    } else if (user.role === 'hospital') {
      where = 'b.district_id = ?';
      args = [user.district_id || 1];
    }

    const [rows] = await pool.execute(
      `SELECT cr.*, c.title AS camp_title, c.camp_date, v.name AS village_name
       FROM camp_registrations cr
       JOIN vaccination_camps c ON c.id = cr.camp_id
       JOIN villages v ON v.id = c.village_id
       JOIN blocks b ON b.id = v.block_id
       WHERE ${where}
       ORDER BY cr.created_at DESC LIMIT 100`,
      args
    );
    return rows;
  } catch (_) {
    return [];
  }
}

// Hospital information & capacity
export async function getHospitalInfo(user) {
  try {
    if (user.hospital_id) {
      const [rows] = await pool.execute('SELECT * FROM hospitals WHERE id = ?', [user.hospital_id]);
      if (rows.length > 0) return rows[0];
    }
    const [rows] = await pool.execute('SELECT * FROM hospitals WHERE user_id = ? LIMIT 1', [user.id]);
    if (rows.length > 0) return rows[0];
    const [first] = await pool.execute('SELECT * FROM hospitals ORDER BY id ASC LIMIT 1');
    return first[0] || null;
  } catch (_) {
    return null;
  }
}

// Fetch villages for dropdowns scoped to user district / block
export async function getVillages(user) {
  try {
    let where = '1=1', args = [];
    if (user.role === 'manager') {
      where = 'v.block_id = ?';
      args = [user.block_id || -1];
    } else if (user.role === 'doctor') {
      where = 'b.id = (SELECT b2.id FROM villages v2 JOIN blocks b2 ON b2.id = v2.block_id WHERE v2.id = ?)';
      args = [user.village_id || -1];
    } else if (user.role === 'hospital') {
      where = 'b.district_id = ?';
      args = [user.district_id || 1];
    }
    const [rows] = await pool.execute(
      `SELECT v.id, v.name, v.block_id, b.name AS block_name 
       FROM villages v 
       JOIN blocks b ON b.id = v.block_id 
       WHERE ${where} 
       ORDER BY v.name ASC`,
      args
    );
    return rows;
  } catch (_) {
    return [];
  }
}

export async function getHospitalDoctors(hospitalId) {
  try {
    const [rows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.hospital_id, h.name as hospital_name 
       FROM users u 
       LEFT JOIN hospitals h ON h.id = u.hospital_id 
       WHERE u.role = 'doctor' AND (u.hospital_id = ? OR ? IS NULL OR 1=1)
       ORDER BY CASE WHEN u.hospital_id = ? THEN 1 ELSE 2 END, u.name ASC`,
      [hospitalId || -1, hospitalId, hospitalId || -1]
    );
    return rows;
  } catch (_) {
    return [];
  }
}

export async function updateHospitalInfo(hospitalId, data) {
  const fields = [];
  const args = [];
  for (const [key, val] of Object.entries(data)) {
    if (['name', 'address', 'phone', 'license_no', 'hospital_type', 'emergency_helpline', 'total_beds', 'available_beds', 'icu_beds'].includes(key)) {
      fields.push(`${key} = ?`);
      args.push(val);
    }
  }
  if (!fields.length) return false;
  args.push(hospitalId);
  await pool.execute(`UPDATE hospitals SET ${fields.join(', ')} WHERE id = ?`, args);
  return true;
}
