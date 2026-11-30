import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'village_health'
};

const API_BASE = 'http://localhost:4000/api';

console.log('====================================================');
console.log(' COMPREHENSIVE INTEGRATION & REGRESSION TEST SUITE');
console.log(' Target MySQL: ', `${config.host}:${config.port}`);
console.log(' Database:     ', config.database);
console.log(' API Base:     ', API_BASE);
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] ${testName}`);
    throw new Error(`Assertion failed: ${testName}`);
  }
}

async function runDatabaseTests() {
  console.log('>>> 1. DATABASE TESTS <<<');
  let conn;
  try {
    conn = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database
    });
    assert(true, 'MySQL 8.4 TCP Connection established');
  } catch (err) {
    assert(false, `MySQL connection failed: ${err.message}`);
  }

  // Database Existence Check
  const [dbResult] = await conn.query('SELECT DATABASE() AS current_db');
  assert(dbResult[0].current_db === config.database, `Active database is ${config.database}`);

  // Tables & Views Check
  const [tables] = await conn.query('SHOW TABLES');
  assert(tables.length >= 35, `Found ${tables.length} tables and views (expected >= 35)`);

  // Foreign Keys Check
  const [fks] = await conn.query(`
    SELECT COUNT(*) AS fk_count 
    FROM information_schema.REFERENTIAL_CONSTRAINTS 
    WHERE CONSTRAINT_SCHEMA = ?
  `, [config.database]);
  assert(fks[0].fk_count >= 20, `Referential integrity active: ${fks[0].fk_count} foreign keys`);

  // Seed Data Check
  const [[{ mCount }]] = await conn.query('SELECT COUNT(*) AS mCount FROM members');
  assert(mCount >= 560, `Members table contains >= 560 rows (found: ${mCount})`);

  const [[{ dCount }]] = await conn.query('SELECT COUNT(*) AS dCount FROM dose_records');
  assert(dCount > 4000, `Dose records populated (found: ${dCount} rows)`);

  // View Query Check
  const [coverageRows] = await conn.query('SELECT * FROM vw_village_coverage LIMIT 5');
  assert(coverageRows.length > 0 && coverageRows[0].coverage_pct !== undefined, 'vw_village_coverage view returns calculated metrics');

  // Stored Procedure sp_load_warehouse execution check
  await conn.query('CALL sp_load_warehouse()');
  const [[{ factCount }]] = await conn.query('SELECT COUNT(*) AS factCount FROM fact_vaccination');
  assert(factCount > 0, `sp_load_warehouse ETL populated facts (${factCount} rows)`);

  // Safe Transactional Insert/Update/Delete Test
  await conn.beginTransaction();
  const [[village]] = await conn.query('SELECT id FROM villages LIMIT 1');
  const [[organizer]] = await conn.query('SELECT id FROM users WHERE role IN ("doctor", "manager") LIMIT 1');
  const [ins] = await conn.query(
    'INSERT INTO vaccination_camps (village_id, camp_date, organized_by, title, status) VALUES (?, CURDATE(), ?, "Test Camp", "scheduled")',
    [village.id, organizer.id]
  );
  assert(ins.insertId > 0, `Test insert succeeded with generated ID ${ins.insertId}`);

  await conn.query('UPDATE vaccination_camps SET title = "Updated Test Camp" WHERE id = ?', [ins.insertId]);
  const [[checkRow]] = await conn.query('SELECT title FROM vaccination_camps WHERE id = ?', [ins.insertId]);
  assert(checkRow.title === 'Updated Test Camp', 'Test update verified in transaction');

  await conn.rollback();
  const [[afterRollback]] = await conn.query('SELECT id FROM vaccination_camps WHERE id = ?', [ins.insertId]);
  assert(!afterRollback, 'Transactional rollback verified (no test residue)');

  await conn.end();
  console.log('[✓] All Database tests completed successfully.\n');
}

async function runBackendApiTests() {
  console.log('>>> 2. BACKEND API & INTEGRATION TESTS <<<');

  // 1. Health check
  const healthRes = await fetch(`${API_BASE}/health`);
  const healthData = await healthRes.json();
  assert(healthRes.status === 200, 'GET /api/health returns HTTP 200');
  assert(healthData.data?.database === 'connected', 'GET /api/health reports database connected');

  // 2. Locations endpoint check
  const locRes = await fetch(`${API_BASE}/auth/locations`);
  const locData = await locRes.json();
  assert(locRes.status === 200, 'GET /api/auth/locations returns HTTP 200');
  assert(locData.data?.villages?.length > 0 && locData.data?.blocks?.length > 0, 'Public locations endpoint returns villages and blocks');

  // 3. New User Registration Test (Patient / Citizen)
  const testPatientEmail = `testpatient_${Date.now()}@villagehealth.in`;
  const regPatientRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Pooja Test Patil',
      email: testPatientEmail,
      password: 'SecurePass@2026',
      role: 'user',
      address_village: 'House 45, Near Post Office, Koranit Village',
      gender: 'female',
      date_of_birth: '1998-04-12'
    })
  });
  const regPatientData = await regPatientRes.json();
  assert(regPatientRes.status === 201, 'POST /api/auth/register registers new patient (HTTP 201)');
  assert(regPatientData.data?.token && regPatientData.data?.user?.role === 'user', 'New patient received JWT token and user profile');

  // Duplicate registration rejection
  const dupRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Duplicate Patient',
      email: testPatientEmail,
      password: 'SecurePass@2026',
      role: 'user'
    })
  });
  assert(dupRes.status === 409, 'POST /api/auth/register rejects duplicate email (HTTP 409)');

  // New Doctor Registration Test
  const testDoctorEmail = `testdoc_${Date.now()}@villagehealth.in`;
  const regDocRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Dr Sneha Kulkarni',
      email: testDoctorEmail,
      password: 'DoctorPass@2026',
      role: 'doctor',
      village_id: 1,
      license_no: `MH-LIC-${Date.now().toString().slice(-4)}`
    })
  });
  const regDocData = await regDocRes.json();
  assert(regDocRes.status === 201, 'POST /api/auth/register registers new doctor with license');
  assert(regDocData.data?.token && regDocData.data?.user?.role === 'doctor', 'New doctor received JWT token');

  // New Manager Registration Test
  const testMgrEmail = `testmgr_${Date.now()}@villagehealth.in`;
  const regMgrRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Manager Rahul Deshmukh',
      email: testMgrEmail,
      password: 'ManagerPass@2026',
      role: 'manager',
      block_id: 1
    })
  });
  const regMgrData = await regMgrRes.json();
  assert(regMgrRes.status === 201, 'POST /api/auth/register registers new block manager');
  assert(regMgrData.data?.token && regMgrData.data?.user?.role === 'manager', 'New manager received JWT token');

  // Verify newly registered patient can sign in with JWT
  const loginNewPatientRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testPatientEmail, password: 'SecurePass@2026' })
  });
  assert(loginNewPatientRes.status === 200, 'Newly registered patient logs in successfully with password');

  // 4. Authentication: Invalid login
  const badLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor1@villagehealth.in', password: 'WrongPassword' })
  });
  const badLoginData = await badLoginRes.json();
  assert(badLoginRes.status === 401, 'POST /api/auth/login rejects invalid password with HTTP 401');
  assert(badLoginData.success === false, 'Error message properly formatted in API fail response');

  // 3. Authentication: Valid logins for all 4 roles
  const testRoles = [
    { role: 'user', email: 'family01@villagehealth.in' },
    { role: 'doctor', email: 'doctor1@villagehealth.in' },
    { role: 'manager', email: 'manager1@villagehealth.in' },
    { role: 'dm', email: 'dm@villagehealth.in' }
  ];

  const tokens = {};
  for (const { role, email } of testRoles) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Health@2026' })
    });
    const data = await res.json();
    assert(res.status === 200, `POST /api/auth/login succeeded for ${role} (${email})`);
    assert(data.data?.token && data.data?.user?.role === role, `JWT token received and role matches ${role}`);
    tokens[role] = data.data.token;
  }

  // 4. Token validation: /api/auth/me
  const meRes = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${tokens.doctor}` }
  });
  const meData = await meRes.json();
  assert(meRes.status === 200, 'GET /api/auth/me accepts Bearer token');
  assert(meData.data?.email === 'doctor1@villagehealth.in', 'GET /api/auth/me decodes user profile correctly');

  // 5. Role-Scoped Dashboards
  for (const role of ['user', 'doctor', 'manager', 'dm']) {
    const dashRes = await fetch(`${API_BASE}/${role}/dashboard`, {
      headers: { Authorization: `Bearer ${tokens[role]}` }
    });
    const dashData = await dashRes.json();
    assert(dashRes.status === 200, `GET /api/${role}/dashboard returns HTTP 200`);
    assert(Array.isArray(dashData.data?.members), `GET /api/${role}/dashboard returns scoped members array`);
    assert(typeof dashData.data?.metrics?.coverage === 'number', `GET /api/${role}/dashboard returns coverage metrics`);
  }

  // 6. Data Warehouse Analytics (/api/dm/analytics)
  const analyticsRes = await fetch(`${API_BASE}/dm/analytics`, {
    headers: { Authorization: `Bearer ${tokens.dm}` }
  });
  const analyticsData = await analyticsRes.json();
  assert(analyticsRes.status === 200, 'GET /api/dm/analytics returns HTTP 200');
  assert(Array.isArray(analyticsData.data) && analyticsData.data.length > 0, `Analytics returns ${analyticsData.data?.length} fact aggregations`);

  // 7. Role-Based Access Control check: Non-DM blocked from analytics
  const forbiddenRes = await fetch(`${API_BASE}/user/analytics`, {
    headers: { Authorization: `Bearer ${tokens.user}` }
  });
  assert(forbiddenRes.status === 403, 'RBAC blocks user role from analytics (HTTP 403 Forbidden)');

  // 8. 404 Route handling
  const notFoundRes = await fetch(`${API_BASE}/non_existent_endpoint`);
  assert(notFoundRes.status === 404, 'Undefined route returns formatted HTTP 404');

  console.log('[✓] All Backend API integration tests completed successfully.\n');
}

async function main() {
  try {
    await runDatabaseTests();
    await runBackendApiTests();
    console.log('====================================================');
    console.log(` ALL TESTS PASSED: ${passedTests}/${totalTests} tests succeeded!`);
    console.log('====================================================');
    process.exit(0);
  } catch (err) {
    console.error('\n[FATAL TEST FAILURE]:', err.message);
    process.exit(1);
  }
}

main();
