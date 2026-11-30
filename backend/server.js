import app from './app.js'; import { env } from './config/env.js'; import { pool } from './config/db.js';
const server=app.listen(env.port,()=>console.log(`Village Health API listening on http://localhost:${env.port}`));
process.on('SIGTERM',async()=>{server.close();await pool.end();process.exit(0)});
