// src/middleware/auth.js — JWT + bcrypt.
// Passwords are hashed with bcrypt and never stored in plain text.
// Tokens are JWT, valid 30 days. Every protected route uses requireAuth
// and then scopes every query to req.user.id — a user only ever sees
// their own rows.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me-in-production';
if (!process.env.JWT_SECRET) {
  console.warn('[auth] WARNING: JWT_SECRET is not set. Using a dev secret — set JWT_SECRET in .env on Render.');
}

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function checkPassword(password, hash) {
  if (!hash) return false;
  try {
    return bcrypt.compareSync(password, hash);
  } catch (e) {
    return false;
  }
}

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ ok: false, error: 'Login required. Send Authorization: Bearer <token>.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ ok: false, error: 'Login has expired. Please sign in again.' });
  }
}

module.exports = { hashPassword, checkPassword, signToken, requireAuth };
