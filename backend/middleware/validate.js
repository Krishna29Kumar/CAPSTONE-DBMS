import { validationResult } from 'express-validator';
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstMsg = errors.array()[0]?.msg || 'Please check the form fields';
    return res.status(422).json({ success: false, data: errors.array(), message: firstMsg });
  }
  next();
}
