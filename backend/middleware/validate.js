import { validationResult } from 'express-validator';
export function validate(req, res, next) { const errors = validationResult(req); if (!errors.isEmpty()) return res.status(422).json({ success: false, data: errors.array(), message: 'Please check the form fields' }); next(); }
