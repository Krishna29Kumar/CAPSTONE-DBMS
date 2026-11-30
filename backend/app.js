import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes.js';
import portalRoutes from './routes/portalRoutes.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();
app.use(helmet());
app.use(cors({
  origin: (!env.clientOrigin || env.clientOrigin === '*') ? true : [env.clientOrigin, 'http://localhost:5173']
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS alive');
    res.json({
      success: true,
      data: { status: 'ok', database: 'connected', serverTime: new Date().toISOString() },
      message: 'API and MySQL 8.4 database ready'
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      data: { status: 'degraded', database: 'disconnected', error: err.message },
      message: 'MySQL database connection error'
    });
  }
});

app.use('/api/auth', authRoutes);
for (const p of ['user', 'doctor', 'manager', 'hospital', 'analytics']) {
  app.use(`/api/${p}`, portalRoutes);
}
app.use(notFound);
app.use(errorHandler);

export default app;
