import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import {
  getDashboard,
  getCamps,
  makeCamp,
  recordDose,
  getWarehouseAnalytics,
  addFamilyMember,
  registerForCamp,
  updateHospitalProfile
} from '../controllers/portalController.js';
import { validate } from '../middleware/validate.js';

const r = Router();
r.use(authenticate);

r.get('/dashboard', getDashboard);
r.get('/camps', getCamps);
r.get('/analytics', authorizeRoles('hospital'), getWarehouseAnalytics);
r.put('/profile', authorizeRoles('hospital'), updateHospitalProfile);
r.put('/hospital/profile', authorizeRoles('hospital'), updateHospitalProfile);

r.post(
  '/camps',
  authorizeRoles('manager', 'hospital'),
  body('camp_date').isISO8601().withMessage('Valid camp date is required (YYYY-MM-DD)'),
  body('title').trim().notEmpty().withMessage('Campaign title is required'),
  body('village_id').optional({ nullable: true }),
  validate,
  makeCamp
);

r.post(
  '/doses',
  authorizeRoles('doctor'),
  body('member_id').isInt({ min: 1 }),
  body('vaccine_id').isInt({ min: 1 }),
  body('dose_number').isInt({ min: 1 }),
  body('date_given').isISO8601(),
  validate,
  recordDose
);

// Add family member
r.post(
  '/members',
  body('first_name').trim().notEmpty().withMessage('First name is required'),
  body('date_of_birth').isISO8601().withMessage('Valid date of birth required (YYYY-MM-DD)'),
  validate,
  addFamilyMember
);

// Join / Register for an upcoming campaign
r.post(
  '/camps/join',
  body('camp_id').isInt({ min: 1 }).withMessage('Valid camp selection required'),
  body('member_name').trim().notEmpty().withMessage('Member name is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('age').isInt({ min: 0, max: 120 }).withMessage('Valid age required'),
  body('gender').isIn(['female', 'male', 'other']).withMessage('Valid gender required'),
  validate,
  registerForCamp
);

export default r;
