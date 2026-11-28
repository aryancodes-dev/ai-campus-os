// src/db.js — SQLite database (built-in node:sqlite, no native build).
// One database file. Every data table has a user_id column and every
// query is scoped to the logged-in user, so a user can ONLY ever see
// their own rows. Fast by design: WAL mode + indexes on user_id,
// prepared statements everywhere, no N+1 queries.
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'app.db');

function initDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      name TEXT DEFAULT '',
      college TEXT DEFAULT '',
      course TEXT DEFAULT '',
      semester TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      last_active TEXT
    );
    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      details TEXT DEFAULT '',
      last_date TEXT DEFAULT '',
      fees TEXT DEFAULT '',
      who TEXT DEFAULT '',
      done INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      source TEXT DEFAULT 'text',
      file_name TEXT DEFAULT '',
      size INTEGER DEFAULT 0,
      text TEXT DEFAULT '',
      chapters TEXT DEFAULT '[]',
      pages INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      total_classes INTEGER DEFAULT 0,
      attended_classes INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS exam_settings (
      user_id INTEGER PRIMARY KEY REFERENCES users(id),
      title TEXT DEFAULT '',
      date TEXT DEFAULT '',
      hours_per_day INTEGER DEFAULT 3
    );
    CREATE TABLE IF NOT EXISTS plan_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      topic TEXT NOT NULL,
      subject TEXT DEFAULT '',
      kind TEXT DEFAULT 'Study',
      done INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS flashcards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS quiz_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      total INTEGER NOT NULL,
      correct INTEGER NOT NULL,
      missed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      subject TEXT DEFAULT '',
      due_date TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_notices_user ON notices(user_id);
    CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);
    CREATE INDEX IF NOT EXISTS idx_subjects_user ON subjects(user_id);
    CREATE INDEX IF NOT EXISTS idx_plan_user_date ON plan_days(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_cards_user ON flashcards(user_id);
    CREATE INDEX IF NOT EXISTS idx_scores_user ON quiz_scores(user_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_user ON assignments(user_id);
    CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email, code);
  `);
  return db;
}

module.exports = { initDb, DB_PATH };
