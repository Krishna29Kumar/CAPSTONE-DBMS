import { pool } from '../config/db.js';

export async function findUser(email) {
  const [rows] = await pool.execute(
    'SELECT id, email, password_hash, role, household_id, member_id, village_id, block_id, district_id, hospital_id, name FROM users WHERE email=? AND active=1 LIMIT 1',
    [email]
  );
  return rows[0];
}

export async function getLocations() {
  const [blocks] = await pool.execute('SELECT id, name, district_id FROM blocks ORDER BY name ASC');
  const [villages] = await pool.execute(`
    SELECT v.id, v.name, v.block_id, b.name AS block_name, v.population 
    FROM villages v 
    LEFT JOIN blocks b ON b.id = v.block_id 
    ORDER BY v.name ASC
  `);
  const [hospitals] = await pool.execute('SELECT id, name, hospital_type, address FROM hospitals ORDER BY name ASC');
  return { blocks, villages, hospitals };
}

export async function findHospitalByName(hospitalName) {
  if (!hospitalName || typeof hospitalName !== 'string') return null;
  const trimmed = hospitalName.trim();
  const [rows] = await pool.execute(
    `SELECT id, name, hospital_type, address, village_id, block_id, district_id 
     FROM hospitals 
     WHERE LOWER(name) = LOWER(?) 
        OR LOWER(name) LIKE CONCAT('%', LOWER(?), '%')
        OR LOWER(?) LIKE CONCAT('%', LOWER(name), '%')
     ORDER BY CASE WHEN LOWER(name) = LOWER(?) THEN 1 ELSE 2 END 
     LIMIT 1`,
    [trimmed, trimmed, trimmed, trimmed]
  );
  return rows[0] || null;
}

export async function createUser({
  name,
  email,
  password_hash,
  role,
  address = null,
  village_id = null,
  block_id = null,
  license_no = null,
  phone = null,
  gender = 'female',
  date_of_birth = '2000-01-01',
  hospital_type = 'District Hospital',
  hospital_name = null,
  hospital_id = null,
  emergency_helpline = null,
  total_beds = 120,
  available_beds = 40,
  icu_beds = 12,
  village_name = null,
  block_name = null,
  designation = null
}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let finalVillageId = village_id ? Number(village_id) : null;
    let finalBlockId = block_id ? Number(block_id) : null;
    let finalDistrictId = 1;
    let finalHouseholdId = null;
    let finalMemberId = null;
    let finalHospitalId = hospital_id ? Number(hospital_id) : null;

    // Doctor hospital validation and linkage
    if (role === 'doctor') {
      if (!finalHospitalId && hospital_name) {
        const [hospRows] = await conn.execute(
          `SELECT id, name, village_id, block_id, district_id 
           FROM hospitals 
           WHERE LOWER(name) = LOWER(?) 
              OR LOWER(name) LIKE CONCAT('%', LOWER(?), '%')
              OR LOWER(?) LIKE CONCAT('%', LOWER(name), '%')
           ORDER BY CASE WHEN LOWER(name) = LOWER(?) THEN 1 ELSE 2 END 
           LIMIT 1`,
          [hospital_name.trim(), hospital_name.trim(), hospital_name.trim(), hospital_name.trim()]
        );
        if (hospRows.length > 0) {
          finalHospitalId = hospRows[0].id;
          if (hospRows[0].village_id) finalVillageId = hospRows[0].village_id;
          if (hospRows[0].block_id) finalBlockId = hospRows[0].block_id;
          if (hospRows[0].district_id) finalDistrictId = hospRows[0].district_id;
        } else {
          throw Object.assign(new Error('Hospital not registered. Please register it first.'), { status: 404 });
        }
      } else if (!finalHospitalId) {
        throw Object.assign(new Error('Hospital Name is required for Doctor registration.'), { status: 400 });
      }
    }

    // If an address/village string was provided, try matching against existing villages in MySQL
    const vCandidate = village_name || address;
    if (!finalVillageId && vCandidate && typeof vCandidate === 'string') {
      const trimmed = vCandidate.trim();
      const [vMatch] = await conn.execute(
        `SELECT id, block_id FROM villages 
         WHERE LOWER(?) LIKE CONCAT('%', LOWER(name), '%') 
            OR LOWER(name) LIKE CONCAT('%', LOWER(?), '%') 
         LIMIT 1`,
        [trimmed, trimmed]
      );
      if (vMatch.length > 0) {
        finalVillageId = vMatch[0].id;
        finalBlockId = vMatch[0].block_id;
      }
    }

    if (!finalBlockId && block_name && typeof block_name === 'string') {
      const bTrimmed = block_name.trim();
      const [bMatch] = await conn.execute(
        `SELECT id, district_id FROM blocks 
         WHERE LOWER(?) LIKE CONCAT('%', LOWER(name), '%') 
            OR LOWER(name) LIKE CONCAT('%', LOWER(?), '%') 
         LIMIT 1`,
        [bTrimmed, bTrimmed]
      );
      if (bMatch.length > 0) {
        finalBlockId = bMatch[0].id;
        finalDistrictId = bMatch[0].district_id || 1;
      }
    }

    // Default to village 1 if no village specified
    if (!finalVillageId) {
      finalVillageId = 1;
    }

    // Resolve block and district IDs
    if (finalVillageId) {
      const [vRows] = await conn.execute(
        'SELECT v.id, v.block_id, b.district_id FROM villages v JOIN blocks b ON b.id = v.block_id WHERE v.id = ?',
        [finalVillageId]
      );
      if (vRows.length > 0) {
        finalBlockId = vRows[0].block_id;
        finalDistrictId = vRows[0].district_id || 1;
      }
    } else if (finalBlockId) {
      const [bRows] = await conn.execute(
        'SELECT district_id FROM blocks WHERE id = ?',
        [finalBlockId]
      );
      if (bRows.length > 0) {
        finalDistrictId = bRows[0].district_id || 1;
      }
    }

    // Role specific hierarchy setup
    if (role === 'user') {
      // Patient / Household Citizen
      const hhCode = `NDB-REG-${Date.now().toString().slice(-6)}`;
      const userPhone = phone || `9${String(Date.now()).slice(-9)}`;

      const [hhRes] = await conn.execute(
        'INSERT INTO households (village_id, household_code, head_name, phone) VALUES (?, ?, ?, ?)',
        [finalVillageId, hhCode, name, userPhone]
      );
      finalHouseholdId = hhRes.insertId;

      // Create primary family member
      const parts = name.trim().split(/\s+/);
      const firstName = parts[0] || 'Resident';
      const lastName = parts.slice(1).join(' ') || 'Patil';

      const [mRes] = await conn.execute(
        'INSERT INTO members (household_id, first_name, last_name, gender, date_of_birth, relationship) VALUES (?, ?, ?, ?, ?, ?)',
        [finalHouseholdId, firstName, lastName, gender || 'female', date_of_birth || '1998-05-15', 'head']
      );
      finalMemberId = mRes.insertId;
    } else if (role === 'hospital') {
      // Hospital Authority
      const hospLic = license_no || `HOSP-${Date.now().toString().slice(-6)}`;
      const hospPhone = phone || '+91 2564 222100';
      const [hRes] = await conn.execute(
        `INSERT INTO hospitals (name, address, phone, license_no, hospital_type, emergency_helpline, total_beds, available_beds, icu_beds, blood_bank, ambulance_service, village_id, block_id, district_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?)`,
        [
          name,
          address || 'Main Hospital Campus',
          hospPhone,
          hospLic,
          hospital_type || 'District Hospital',
          emergency_helpline || hospPhone,
          Number(total_beds) || 120,
          Number(available_beds) || 40,
          Number(icu_beds) || 12,
          finalVillageId,
          finalBlockId || 1,
          finalDistrictId || 1
        ]
      );
      finalHospitalId = hRes.insertId;
    }

    // Insert into users table
    const finalName = (role === 'manager' && designation && !name.includes('(')) ? `${name} (${designation})` : name;
    const [uRes] = await conn.execute(
      `INSERT INTO users (name, email, password_hash, role, household_id, member_id, village_id, block_id, district_id, hospital_id, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        finalName,
        email,
        password_hash,
        role,
        finalHouseholdId,
        finalMemberId,
        finalVillageId,
        finalBlockId || 1,
        finalDistrictId || 1,
        finalHospitalId
      ]
    );

    const newUserId = uRes.insertId;

    if (finalHospitalId) {
      await conn.execute('UPDATE hospitals SET user_id = ? WHERE id = ?', [newUserId, finalHospitalId]);
    }

    // Populate EER Subtype tables
    if (role === 'doctor') {
      const lic = license_no || `MH-DOC-${String(newUserId).padStart(4, '0')}`;
      await conn.execute(
        'INSERT INTO doctors (user_id, license_no) VALUES (?, ?)',
        [newUserId, lic]
      );
      if (finalVillageId) {
        await conn.execute(
          'INSERT IGNORE INTO doctor_villages (doctor_id, village_id) VALUES (?, ?)',
          [newUserId, finalVillageId]
        );
      }
    } else if (role === 'manager') {
      await conn.execute(
        'INSERT INTO managers (user_id) VALUES (?)',
        [newUserId]
      );
    } else if (role === 'user') {
      await conn.execute(
        'INSERT INTO citizens (user_id) VALUES (?)',
        [newUserId]
      );
    }

    await conn.commit();

    return {
      id: newUserId,
      name,
      email,
      role,
      household_id: finalHouseholdId,
      member_id: finalMemberId,
      village_id: finalVillageId,
      block_id: finalBlockId || 1,
      district_id: finalDistrictId || 1,
      hospital_id: finalHospitalId
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
