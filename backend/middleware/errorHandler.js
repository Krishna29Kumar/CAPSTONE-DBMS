import { fail } from '../utils/response.js';
export function notFound(req, res) { fail(res, 404, `Route not found: ${req.method} ${req.path}`); }
export function errorHandler(err, req, res, next) { console.error(err); if (res.headersSent) return next(err); fail(res, err.status || 500, err.message || 'Unexpected server error'); }
