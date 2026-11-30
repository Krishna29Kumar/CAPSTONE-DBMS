import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root or current directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'village_health'
};

console.log('----------------------------------------------------');
console.log(' Village Health Database Migration Runner');
console.log(' Target Server:', `${config.host}:${config.port}`);
console.log(' Database:     ', config.database);
console.log(' User:         ', config.user);
console.log('----------------------------------------------------');

async function run() {
  // 1. Initial connection without database selection to ensure DB exists
  let initialConn;
  try {
    initialConn = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      multipleStatements: true
    });
  } catch (err) {
    console.error(`[Error] Failed to connect to MySQL server at ${config.host}:${config.port}`);
    console.error(err.message);
    process.exit(1);
  }

  try {
    // Ensure the dedicated database exists
    await initialConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    console.log(`[OK] Dedicated database '${config.database}' is ready.`);

    // Enable log_bin_trust_function_creators if server has log_bin enabled
    try {
      await initialConn.query('SET GLOBAL log_bin_trust_function_creators = 1;');
    } catch (_) {
      // Ignore if user lacks SUPER or already set
    }
  } finally {
    await initialConn.end();
  }

  // 2. Connect to the dedicated database
  const conn = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    multipleStatements: true
  });

  try {
    // 3. Ensure migrations tracking table exists
    await conn.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        migration VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    const [rows] = await conn.query('SELECT migration FROM schema_migrations;');
    const applied = new Set(rows.map(r => r.migration));

    // 4. Find migration files
    const migrationsDir = path.resolve(__dirname, 'migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('[Notice] No migrations directory found.');
      return;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    // Check if mysql CLI is available on host
    let hasMysqlCli = false;
    try {
      execSync('mysql --version', { stdio: 'ignore' });
      hasMysqlCli = true;
    } catch (_) {
      hasMysqlCli = false;
    }

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`[Skipped] ${file} (already applied)`);
        continue;
      }

      console.log(`[Applying] ${file}...`);
      const filePath = path.join(migrationsDir, file);

      if (hasMysqlCli) {
        // Run via mysql CLI to guarantee proper handling of DELIMITER $$ etc.
        const pwArg = config.password ? `-p${config.password}` : '';
        const cmd = `mysql -h ${config.host} -P ${config.port} -u ${config.user} ${pwArg} ${config.database} < "${filePath}"`;
        execSync(cmd, { stdio: 'inherit' });
      } else {
        // Fallback: Strip client delimiters and execute via mysql2
        let sql = fs.readFileSync(filePath, 'utf8');
        // Replace DELIMITER $$ ... $$ DELIMITER ; with standard statements
        sql = sql.replace(/DELIMITER\s+\$\$/gi, '');
        sql = sql.replace(/\$\$\s*DELIMITER\s*;/gi, ';');
        sql = sql.replace(/\$\$/g, ';');
        await conn.query(sql);
      }

      await conn.query('INSERT INTO schema_migrations (migration) VALUES (?);', [file]);
      console.log(`[Done] ${file} applied successfully.`);
    }

    console.log('----------------------------------------------------');
    console.log(' All migrations applied successfully!');
    console.log('----------------------------------------------------');
  } catch (err) {
    console.error('[Migration Error]:', err);
    process.exit(1);
  } finally {
    await conn.end();
  }
}

run();
