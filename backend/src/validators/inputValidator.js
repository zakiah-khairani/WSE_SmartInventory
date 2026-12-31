function requireNonEmpty(val, field) { return typeof val !== 'string' || !val.trim() ? `${field} wajib diisi.` : null; }
function requireNonNegInt(val, field) { const num = Number(val); return !Number.isInteger(num) || num < 0 ? `${field} harus bilangan bulat >= 0.` : null; }
function requirePositiveInt(val, field) { const num = Number(val); return !Number.isInteger(num) || num <= 0 ? `${field} harus bilangan bulat > 0.` : null; }
module.exports = { requireNonEmpty, requireNonNegInt, requirePositiveInt };
