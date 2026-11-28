// src/routes/auth.js — signup, login, Gmail OTP, and /me.
// OTP honesty, written into the code:
// - POST /api/auth/otp/send creates a REAL 6-digit OTP (crypto-random,
//   valid 10 minutes, single use) and stores it in the database.
// - If SMTP is configured, the code is sent as a real Gmail email.
// - If SMTP is NOT configured, no email is sent and nothing is faked:
//   the code is printed in the server console only, and the API answer
//   says so plainly (emailSent: false).
// - POST /api/auth/otp/verify checks the code on the SERVER. A wrong or
//   expired code gets 401. The code is NEVER in the API response in
//   production (DEV_OTP_VISIBLE=true only for local testing).
const express = require('express');
const crypto = require('crypto');
const { hashPassword, checkPassword, signToken, requireAuth } = require('../middleware/auth');
const { authLimiter, otpLimiter } = require('../middleware/rateLimit');
const { sendOtpEmail, emailConfigured } = require('../mailer');
const { isEmail } = require('../validate');

function authRoutes(db) {
  const router = express.Router();
  const DEV_OTP_VISIBLE = process.env.DEV_OTP_VISIBLE === 'true';

  const publicUser = (u) => ({
    id: u.id, email: u.email, name: u.name || null,
    college: u.college || null, course: u.course || null,
    semester: u.semester || null, created_at: u.created_at,
  });

  // POST /api/auth/signup  { email, password, name? }
  router.post('/signup', authLimiter, (req, res) => {
    const { email, password, name } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ ok: false, error: 'A valid email is required.' });
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({ ok: false, error: 'Password must be 6–128 characters.' });
    }
    const existing = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing && existing.password_hash) return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please log in.' });
    if (existing && !existing.password_hash) {
      // OTP-only account (created by otp/verify, no password yet):
      // let the owner set a password here instead of blocking them.
      db.prepare('UPDATE users SET password_hash = ?, name = ? WHERE id = ?')
        .run(hashPassword(password), (name || '').slice(0, 100), existing.id);
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id);
      return res.status(200).json({ ok: true, token: signToken(user), user: publicUser(user), note: 'Password added to your OTP account.' });
    }
    const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
      .run(email.toLowerCase(), hashPassword(password), (name || '').slice(0, 100));
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({ ok: true, token: signToken(user), user: publicUser(user) });
  });

  // POST /api/auth/login  { email, password }
  router.post('/login', authLimiter, (req, res) => {
    const { email, password } = req.body || {};
    if (!isEmail(email) || typeof password !== 'string' || password.length > 128) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user || !checkPassword(password, user.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Wrong email or password.' });
    }
    db.prepare("UPDATE users SET last_active = datetime('now') WHERE id = ?").run(user.id);
    return res.json({ ok: true, token: signToken(user), user: publicUser(user) });
  });

  // POST /api/auth/otp/send  { email } — creates a real OTP, sends Gmail if configured.
  router.post('/otp/send', otpLimiter, async (req, res) => {
    const { email } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ ok: false, error: 'A valid email is required.' });
    const code = String(crypto.randomInt(100000, 999999));
    const lower = email.toLowerCase();
    db.prepare('DELETE FROM otp_codes WHERE email = ?').run(lower);
    db.prepare("INSERT INTO otp_codes (email, code, expires_at) VALUES (?, ?, datetime('now', '+10 minutes'))").run(lower, code);

    const result = await sendOtpEmail(lower, code);
    if (result.sent) {
      console.log(`[otp] OTP sent by Gmail to ${lower} (valid 10 minutes)`);
      return res.json({ ok: true, emailSent: true, message: 'OTP sent to your Gmail. It is valid for 10 minutes.' });
    }
    // No email configured — honest path: code goes to the server log only.
    console.log(`[otp] OTP for ${lower}: ${code} (valid 10 minutes — email NOT configured, code printed in server log only)`);
    const out = {
      ok: true,
      emailSent: false,
      message: 'OTP created, but Gmail sending is not connected on this server yet. The code is in the server log (Render → Logs) until email is connected.',
    };
    if (DEV_OTP_VISIBLE) out.dev_otp = code; // local testing only, never in production
    return res.json(out);
  });

  // POST /api/auth/otp/verify  { email, otp } — logs in, creating the account if new.
  router.post('/otp/verify', otpLimiter, (req, res) => {
    const { email, otp } = req.body || {};
    if (!isEmail(email) || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ ok: false, error: 'Email and a 6-digit OTP are required.' });
    }
    const row = db.prepare(
      "SELECT * FROM otp_codes WHERE email = ? AND code = ? AND used = 0 AND expires_at > datetime('now') ORDER BY id DESC LIMIT 1"
    ).get(email.toLowerCase(), otp);
    if (!row) return res.status(401).json({ ok: false, error: 'Wrong or expired OTP.' });
    db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(row.id);
    let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) {
      const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, NULL, ?)').run(email.toLowerCase(), '');
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    } else {
      db.prepare("UPDATE users SET last_active = datetime('now') WHERE id = ?").run(user.id);
    }
    return res.json({ ok: true, token: signToken(user), user: publicUser(user), note: 'OTP accounts have no password — set one via signup if you want password login.' });
  });

  // GET /api/auth/me — who am I (needs token)
  router.get('/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({ ok: true, user: publicUser(user), emailConfigured: emailConfigured() });
  });

  return router;
}

module.exports = { authRoutes };
