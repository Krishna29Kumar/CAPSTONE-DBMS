export function ageInDays(dob, today = new Date()) { return Math.max(0, Math.floor((today - new Date(dob)) / 86400000)); }
export function ageLabel(dob) { const d = ageInDays(dob); return d < 30 ? `${d} days` : d < 365 ? `${Math.floor(d / 30)} months` : `${Math.floor(d / 365)} years`; }
export function dueState(due, done) { if (done) return 'done'; return new Date(due) < new Date() ? 'overdue' : 'due'; }
