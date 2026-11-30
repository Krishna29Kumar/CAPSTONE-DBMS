import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment variables from .env
dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config();

console.log('====================================================');
console.log(' Starting Village Health Tracker (Full Stack)');
console.log(' MySQL Host:', `${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}`);
console.log(' Database:  ', process.env.DB_NAME || 'village_health');
console.log(' Backend:    http://localhost:4000');
console.log(' Frontend:   http://localhost:5173');
console.log(' Press Ctrl+C to stop both servers');
console.log('====================================================\n');

const backend = spawn('node', ['server.js'], {
  cwd: path.join(rootDir, 'backend'),
  stdio: 'pipe',
  env: { ...process.env }
});

const frontend = spawn('npx', ['vite', '--host', '0.0.0.0'], {
  cwd: path.join(rootDir, 'frontend'),
  stdio: 'pipe',
  env: { ...process.env }
});

backend.stdout.on('data', data => {
  process.stdout.write(`\x1b[36m[Backend]\x1b[0m ${data}`);
});
backend.stderr.on('data', data => {
  process.stderr.write(`\x1b[31m[Backend Error]\x1b[0m ${data}`);
});

frontend.stdout.on('data', data => {
  process.stdout.write(`\x1b[32m[Frontend]\x1b[0m ${data}`);
});
frontend.stderr.on('data', data => {
  process.stderr.write(`\x1b[33m[Frontend Warn]\x1b[0m ${data}`);
});

function cleanup() {
  console.log('\nShutting down dev servers...');
  backend.kill('SIGTERM');
  frontend.kill('SIGTERM');
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
