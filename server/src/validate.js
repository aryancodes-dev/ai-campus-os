// src/validate.js — small shared input checks.
// Every route validates before touching the database: bad input gets
// a clear 400 error, never a crash and never a bad row.
function isEmail(e) {
  return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function cleanStr(v, max) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, max || 500);
}

function isISODate(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v + 'T00:00:00').getTime());
}

function isInt(v) {
  return Number.isInteger(v) && v >= 0;
}

function parseId(param) {
  return /^\d+$/.test(String(param)) ? Number(param) : null;
}

module.exports = { isEmail, cleanStr, isISODate, isInt, parseId };
