// src/routes/data.js — all per-user data for AI Campus OS.
// Every route is protected (JWT) and every query is scoped to the
// logged-in user (user_id = req.user.id), so a user only ever sees
// their own rows. No fake data is ever returned: empty tables return
// empty lists, and counts are computed from real rows only.
//
//   GET/PUT  /api/profile            — name, college, course, semester
//   GET/POST /api/notices            — list / add
//   PATCH    /api/notices/:id        — mark done / undone
//   DELETE   /api/notices/:id
//   GET/POST /api/notes              — list / add (chapters as JSON)
//   DELETE   /api/notes/:id
//   GET/PUT  /api/exam               — exam title, date, hours per day
//   GET/POST /api/subjects           — list / add (with attendance)
//   PUT      /api/subjects/:id       — update attendance numbers
//   DELETE   /api/subjects/:id
//   GET      /api/plan/days          — the day-by-day plan
//   POST     /api/plan/days          — replace the whole plan
//   PATCH    /api/plan/days/:id      — tick a day done / undone
//   GET/POST /api/flashcards         — list / add
//   DELETE   /api/flashcards/:id
//   GET/POST /api/quiz/scores        — list / save a real score
//   GET/POST /api/assignments        — list / add
//   PATCH    /api/assignments/:id    — mark done / pending
//   DELETE   /api/assignments/:id
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { cleanStr, isISODate, isInt, parseId } = require('../validate');

function dataRoutes(db) {
  const router = express.Router();
  router.use(requireAuth);

  const pub = (u) => ({
    id: u.id, email: u.email, name: u.name || '', college: u.college || '',
    course: u.course || '', semester: u.semester || '', created_at: u.created_at,
  });

  // ---------- Profile ----------
  router.get('/profile', (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({ ok: true, user: pub(user) });
  });

  router.put('/profile', (req, res) => {
    const { name, college, course, semester } = req.body || {};
    db.prepare('UPDATE users SET name = ?, college = ?, course = ?, semester = ? WHERE id = ?')
      .run(cleanStr(name, 100), cleanStr(college, 120), cleanStr(course, 80), cleanStr(semester, 40), req.user.id);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    return res.json({ ok: true, user: pub(user) });
  });

  // ---------- Notices ----------
  router.get('/notices', (req, res) => {
    const rows = db.prepare('SELECT * FROM notices WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(req.user.id);
    return res.json({ ok: true, count: rows.length, notices: rows });
  });

  router.post('/notices', (req, res) => {
    const { title, details, lastDate, fees, who } = req.body || {};
    if (!cleanStr(title, 200)) return res.status(400).json({ ok: false, error: 'Notice title is required.' });
    if (lastDate && !isISODate(lastDate)) return res.status(400).json({ ok: false, error: 'Last date must be YYYY-MM-DD.' });
    const info = db.prepare(
      'INSERT INTO notices (user_id, title, details, last_date, fees, who) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(req.user.id, cleanStr(title, 200), cleanStr(details, 1000), lastDate || '', cleanStr(fees, 20), cleanStr(who, 120));
    const row = db.prepare('SELECT * FROM notices WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({ ok: true, notice: row });
  });

  router.patch('/notices/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Notice id must be a number.' });
    const done = req.body && req.body.done ? 1 : 0;
    const info = db.prepare('UPDATE notices SET done = ? WHERE id = ? AND user_id = ?').run(done, id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Notice not found.' });
    return res.json({ ok: true, notice: db.prepare('SELECT * FROM notices WHERE id = ?').get(id) });
  });

  router.delete('/notices/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Notice id must be a number.' });
    const info = db.prepare('DELETE FROM notices WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Notice not found.' });
    return res.json({ ok: true, deleted: true });
  });

  // ---------- Notes ----------
  router.get('/notes', (req, res) => {
    const rows = db.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(req.user.id);
    const notes = rows.map((r) => {
      let chapters = [];
      try { chapters = JSON.parse(r.chapters || '[]'); } catch (e) { chapters = []; }
      return Object.assign({}, r, { chapters });
    });
    return res.json({ ok: true, count: notes.length, notes });
  });

  router.post('/notes', (req, res) => {
    const { title, source, fileName, size, text, chapters, pages } = req.body || {};
    if (!cleanStr(title, 200)) return res.status(400).json({ ok: false, error: 'Note title is required.' });
    if (chapters !== undefined && !Array.isArray(chapters)) return res.status(400).json({ ok: false, error: 'chapters must be a list.' });
    if (text !== undefined && typeof text !== 'string') return res.status(400).json({ ok: false, error: 'text must be text.' });
    if (text && text.length > 100000) return res.status(400).json({ ok: false, error: 'Note text is too large (max 100 KB).' });
    const info = db.prepare(
      'INSERT INTO notes (user_id, title, source, file_name, size, text, chapters, pages) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(req.user.id, cleanStr(title, 200), cleanStr(source, 20) || 'text', cleanStr(fileName, 200),
      isInt(size) ? size : 0, (text || '').slice(0, 100000),
      JSON.stringify((chapters || []).slice(0, 100)), pages === null || pages === undefined ? null : Number(pages) || null);
    const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(info.lastInsertRowid);
    let ch = [];
    try { ch = JSON.parse(row.chapters || '[]'); } catch (e) { ch = []; }
    return res.status(201).json({ ok: true, note: Object.assign({}, row, { chapters: ch }) });
  });

  router.delete('/notes/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Note id must be a number.' });
    const info = db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Note not found.' });
    return res.json({ ok: true, deleted: true });
  });

  // ---------- Exam + subjects + plan ----------
  router.get('/exam', (req, res) => {
    const row = db.prepare('SELECT * FROM exam_settings WHERE user_id = ?').get(req.user.id);
    return res.json({ ok: true, exam: row || { title: '', date: '', hours_per_day: 3 } });
  });

  router.put('/exam', (req, res) => {
    const { title, date, hoursPerDay } = req.body || {};
    if (date && !isISODate(date)) return res.status(400).json({ ok: false, error: 'Exam date must be YYYY-MM-DD.' });
    db.prepare(`INSERT INTO exam_settings (user_id, title, date, hours_per_day) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET title = excluded.title, date = excluded.date, hours_per_day = excluded.hours_per_day`)
      .run(req.user.id, cleanStr(title, 120), date || '', isInt(hoursPerDay) ? hoursPerDay : 3);
    return res.json({ ok: true, exam: db.prepare('SELECT * FROM exam_settings WHERE user_id = ?').get(req.user.id) });
  });

  router.get('/subjects', (req, res) => {
    const rows = db.prepare('SELECT * FROM subjects WHERE user_id = ? ORDER BY id').all(req.user.id);
    return res.json({ ok: true, count: rows.length, subjects: rows });
  });

  router.post('/subjects', (req, res) => {
    const { name } = req.body || {};
    if (!cleanStr(name, 80)) return res.status(400).json({ ok: false, error: 'Subject name is required.' });
    const info = db.prepare('INSERT INTO subjects (user_id, name) VALUES (?, ?)').run(req.user.id, cleanStr(name, 80));
    return res.status(201).json({ ok: true, subject: db.prepare('SELECT * FROM subjects WHERE id = ?').get(info.lastInsertRowid) });
  });

  router.put('/subjects/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Subject id must be a number.' });
    const { totalClasses, attendedClasses, name } = req.body || {};
    const row = db.prepare('SELECT * FROM subjects WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!row) return res.status(404).json({ ok: false, error: 'Subject not found.' });
    const total = totalClasses === undefined ? row.total_classes : Number(totalClasses);
    const attended = attendedClasses === undefined ? row.attended_classes : Number(attendedClasses);
    if (!isInt(total) || !isInt(attended) || attended > total) {
      return res.status(400).json({ ok: false, error: 'Attended classes cannot be more than classes held.' });
    }
    db.prepare('UPDATE subjects SET name = ?, total_classes = ?, attended_classes = ? WHERE id = ? AND user_id = ?')
      .run(name ? cleanStr(name, 80) : row.name, total, attended, id, req.user.id);
    return res.json({ ok: true, subject: db.prepare('SELECT * FROM subjects WHERE id = ?').get(id) });
  });

  router.delete('/subjects/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Subject id must be a number.' });
    const info = db.prepare('DELETE FROM subjects WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Subject not found.' });
    return res.json({ ok: true, deleted: true });
  });

  router.get('/plan/days', (req, res) => {
    const rows = db.prepare('SELECT * FROM plan_days WHERE user_id = ? ORDER BY date, id').all(req.user.id);
    return res.json({ ok: true, count: rows.length, days: rows });
  });

  router.post('/plan/days', (req, res) => {
    const { days } = req.body || {};
    if (!Array.isArray(days) || !days.length) return res.status(400).json({ ok: false, error: 'days must be a non-empty list.' });
    if (days.length > 400) return res.status(400).json({ ok: false, error: 'Too many plan days (max 400).' });
    for (const d of days) {
      if (!d || !isISODate(d.date) || !cleanStr(d.topic, 200)) {
        return res.status(400).json({ ok: false, error: 'Every plan day needs a date (YYYY-MM-DD) and a topic.' });
      }
    }
    const insert = db.prepare('INSERT INTO plan_days (user_id, date, topic, subject, kind, done) VALUES (?, ?, ?, ?, ?, ?)');
    try {
      db.exec('BEGIN');
      db.prepare('DELETE FROM plan_days WHERE user_id = ?').run(req.user.id);
      for (const d of days) {
        insert.run(req.user.id, d.date, cleanStr(d.topic, 200), cleanStr(d.subject, 80), cleanStr(d.kind, 20) || 'Study', d.done ? 1 : 0);
      }
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (ignored) { /* already rolled back */ }
      return res.status(500).json({ ok: false, error: 'Could not save the plan. Please try again.' });
    }
    const rows = db.prepare('SELECT * FROM plan_days WHERE user_id = ? ORDER BY date, id').all(req.user.id);
    return res.status(201).json({ ok: true, count: rows.length, days: rows });
  });

  router.patch('/plan/days/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Plan day id must be a number.' });
    const done = req.body && req.body.done ? 1 : 0;
    const info = db.prepare('UPDATE plan_days SET done = ? WHERE id = ? AND user_id = ?').run(done, id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Plan day not found.' });
    return res.json({ ok: true, day: db.prepare('SELECT * FROM plan_days WHERE id = ?').get(id) });
  });

  // ---------- Flashcards ----------
  router.get('/flashcards', (req, res) => {
    const rows = db.prepare('SELECT * FROM flashcards WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(req.user.id);
    return res.json({ ok: true, count: rows.length, flashcards: rows });
  });

  router.post('/flashcards', (req, res) => {
    const { front, back } = req.body || {};
    if (!cleanStr(front, 300) || !cleanStr(back, 2000)) {
      return res.status(400).json({ ok: false, error: 'Both a question and an answer are required.' });
    }
    const info = db.prepare('INSERT INTO flashcards (user_id, front, back) VALUES (?, ?, ?)')
      .run(req.user.id, cleanStr(front, 300), cleanStr(back, 2000));
    return res.status(201).json({ ok: true, flashcard: db.prepare('SELECT * FROM flashcards WHERE id = ?').get(info.lastInsertRowid) });
  });

  router.delete('/flashcards/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Flashcard id must be a number.' });
    const info = db.prepare('DELETE FROM flashcards WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Flashcard not found.' });
    return res.json({ ok: true, deleted: true });
  });

  // ---------- Quiz scores ----------
  router.get('/quiz/scores', (req, res) => {
    const rows = db.prepare('SELECT * FROM quiz_scores WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 20').all(req.user.id);
    return res.json({ ok: true, count: rows.length, scores: rows });
  });

  router.post('/quiz/scores', (req, res) => {
    const { total, correct, missed } = req.body || {};
    if (!isInt(total) || total < 1 || !isInt(correct) || correct > total || (missed !== undefined && !isInt(missed))) {
      return res.status(400).json({ ok: false, error: 'A real score needs total (1+) and correct (0 to total).' });
    }
    const info = db.prepare('INSERT INTO quiz_scores (user_id, total, correct, missed) VALUES (?, ?, ?, ?)')
      .run(req.user.id, total, correct, missed || 0);
    return res.status(201).json({ ok: true, score: db.prepare('SELECT * FROM quiz_scores WHERE id = ?').get(info.lastInsertRowid) });
  });

  // ---------- Assignments ----------
  router.get('/assignments', (req, res) => {
    const rows = db.prepare('SELECT * FROM assignments WHERE user_id = ? ORDER BY due_date, id').all(req.user.id);
    return res.json({ ok: true, count: rows.length, assignments: rows });
  });

  router.post('/assignments', (req, res) => {
    const { title, subject, dueDate } = req.body || {};
    if (!cleanStr(title, 200)) return res.status(400).json({ ok: false, error: 'Assignment title is required.' });
    if (!isISODate(dueDate)) return res.status(400).json({ ok: false, error: 'Last date must be YYYY-MM-DD.' });
    const info = db.prepare('INSERT INTO assignments (user_id, title, subject, due_date) VALUES (?, ?, ?, ?)')
      .run(req.user.id, cleanStr(title, 200), cleanStr(subject, 100), dueDate);
    return res.status(201).json({ ok: true, assignment: db.prepare('SELECT * FROM assignments WHERE id = ?').get(info.lastInsertRowid) });
  });

  router.patch('/assignments/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Assignment id must be a number.' });
    const status = req.body && req.body.status === 'done' ? 'done' : 'pending';
    const info = db.prepare('UPDATE assignments SET status = ? WHERE id = ? AND user_id = ?').run(status, id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Assignment not found.' });
    return res.json({ ok: true, assignment: db.prepare('SELECT * FROM assignments WHERE id = ?').get(id) });
  });

  router.delete('/assignments/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ ok: false, error: 'Assignment id must be a number.' });
    const info = db.prepare('DELETE FROM assignments WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (!info.changes) return res.status(404).json({ ok: false, error: 'Assignment not found.' });
    return res.json({ ok: true, deleted: true });
  });

  return router;
}

module.exports = { dataRoutes };
