import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

console.log('====================================================');
console.log(' STARTING SAFE DATABASE SETUP');
console.log(' Server:   ', `${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}`);
console.log(' Database: ', process.env.DB_NAME || 'village_health');
console.log('====================================================\n');

try {
  // Step 1: Run migrations
  console.log('Step 1/3: Running database migrations...');
  execSync('node database/migrate.js', { stdio: 'inherit' });

  // Step 2: Seed data
  console.log('\nStep 2/3: Populating seed records...');
  execSync('npm --prefix backend run seed', { stdio: 'inherit' });

  // Step 3: Run warehouse ETL
  console.log('\nStep 3/3: Executing warehouse ETL procedure...');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'village_health'
  });

  await conn.query('CALL sp_load_warehouse();');
  const [[{ count }]] = await conn.query('SELECT COUNT(*) AS count FROM fact_vaccination;');
  console.log(`[✓] Warehouse loaded successfully with ${count} fact records.`);
  await conn.end();

  // Verification
  console.log('\nVerifying database integrity...');
  execSync('node database/check.js', { stdio: 'inherit' });

  console.log('\n[SUCCESS] Database setup completed cleanly without errors!');
} catch (err) {
  console.error('\n[ERROR] Database setup failed:', err.message);
  process.exit(1);
}
