// src/middleware/rateLimit.js — small in-memory rate limiter.
// Stops brute force on login and OTP without any dependency.
// Limits are per IP + per route. Exceeding them returns 429.
function makeLimiter({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now - entry.start > windowMs) hits.delete(key);
    }
  }, windowMs).unref();
  return (req, res, next) => {
    const key = req.ip + ':' + req.path;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) {
      entry = { start: now, count: 0 };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ ok: false, error: message || 'Too many tries. Please wait a few minutes and try again.' });
    }
    next();
  };
}

// Login / signup: 20 tries per 15 minutes per IP.
const authLimiter = makeLimiter({ windowMs: 15 * 60 * 1000, max: 20 });
// OTP: 5 codes per 15 minutes per IP (stops OTP spam).
const otpLimiter = makeLimiter({ windowMs: 15 * 60 * 1000, max: 5 });

module.exports = { authLimiter, otpLimiter };
