import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { fail } from '../utils/response.js';
export function authenticate(req, res, next) { const token = req.headers.authorization?.replace(/^Bearer\s+/i, ''); if (!token) return fail(res, 401, 'Sign in to continue'); try { req.user = jwt.verify(token, env.jwtSecret); next(); } catch { return fail(res, 401, 'Session expired. Sign in again'); } }
export const authorizeRoles = (...roles) => (req, res, next) => roles.includes(req.user?.role) ? next() : fail(res, 403, 'You do not have access to this section');
