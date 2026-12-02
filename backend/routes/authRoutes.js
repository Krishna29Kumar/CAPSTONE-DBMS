import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { login, register, locations, me } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';

const r = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
});

r.post(
  '/login',
  loginLimiter,
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 1, max: 100 }),
  validate,
  login
);

r.post(
  '/register',
  loginLimiter,
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be at least 2 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Invalid email address. Please enter a valid email')
    .matches(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    .withMessage('Invalid email format (e.g. user@example.com)')
    .normalizeEmail(),
  body('password').isLength({ min: 6, max: 100 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['user', 'doctor', 'manager', 'hospital']).withMessage('Role must be user, doctor, manager, or hospital'),
  body('address').optional().trim(),
  body('address_village').optional().trim(),
  body('village_id').optional({ nullable: true }),
  body('block_id').optional({ nullable: true }),
  body('license_no').optional().trim(),
  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Mobile number must be 10 digits and start after 5 (6, 7, 8, or 9)'),
  body('hospital_name').optional().trim(),
  body('hospital_id').optional({ nullable: true }),
  body('hospital_type').optional().trim(),
  body('emergency_helpline').optional().trim(),
  body('total_beds').optional(),
  body('available_beds').optional(),
  body('icu_beds').optional(),
  validate,
  register
);

r.get('/locations', locations);

r.get('/me', authenticate, me);

export default r;
