export const ok = (res, data, message = 'OK') => res.json({ success: true, data, message });
export const fail = (res, status, message) => res.status(status).json({ success: false, data: null, message });
