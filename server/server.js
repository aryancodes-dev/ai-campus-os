// server.js — entry point for the AI Campus OS backend.
// Thin on purpose: all logic lives in src/db.js, src/middleware/*
// and src/routes/*.js. API only — the frontend lives on GitHub Pages.
require('dotenv').config();
const express = require('express');
const path = require('path');
const { initDb } = require('./src/db');
const { authRoutes } = require('./src/routes/auth');
const { dataRoutes } = require('./src/routes/data');
const { emailConfigured } = require('./src/mailer');

const app = express();
const PORT = process.env.PORT || 3000;
const db = initDb();

app.use(express.json({ limit: '1mb' }));

// Malformed JSON must return JSON, not Express's default HTML error page.
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'Request body is not valid JSON.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Request body is too large (max 1 MB).' });
  }
  next(err);
});

// Basic security headers (no dependency).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// CORS stays wildcard '*' on purpose: the app runs on GitHub Pages
// (a different origin, and the user may also open it from a custom
// domain), so a fixed allow-list would break it. Auth still protects
// every /api route — CORS alone never grants access.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Health check — Render and the app use this to see if the server is awake.
// It also tells the app honestly whether Gmail sending is configured.
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'ai-campus-os',
    status: 'alive',
    version: '1.0.0',
    uptime: Math.floor(process.uptime()),
    emailConfigured: emailConfigured(),
    time: new Date().toISOString(),
  });
});

// Auth (signup / login / OTP) + all per-user data routes.
app.use('/api/auth', authRoutes(db));
app.use('/api', dataRoutes(db));

// 404 for unknown API routes (keeps the JSON shape consistent).
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Unknown API route.' }));

// Any unexpected error is JSON too — never an HTML error page.
app.use((err, req, res, next) => {
  console.error('[server] unexpected error:', err && err.stack ? err.stack : err);
  res.status(500).json({ ok: false, error: 'Server error. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`\n  AI Campus OS backend is running`);
  console.log(`  → http://localhost:${PORT}/api/health`);
  console.log(`  → Gmail OTP email: ${emailConfigured() ? 'CONFIGURED (SMTP)' : 'NOT configured — OTP codes go to this server log only'}`);
  console.log(`  → Database: ${process.env.DB_PATH || './data/app.db'} (SQLite, single file)\n`);
});
