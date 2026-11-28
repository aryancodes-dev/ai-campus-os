// scripts/test.js — self-test for this backend. No fake responses:
// it starts the real server on a test port with a throwaway database
// and checks every endpoint with real HTTP calls.
// Run:  npm test        (needs the dependencies installed first)
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = 3210;
const BASE = 'http://localhost:' + PORT;
const DB = path.join(__dirname, '..', 'data', 'test-app.db');

let pass = 0, fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra ? ' — ' + extra : '')); }
}

async function req(method, p, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(BASE + p, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* not JSON */ }
  return { status: res.status, ok: res.ok, data };
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function main() {
  // Clean test database.
  for (const suffix of ['', '-shm', '-wal']) {
    try { fs.unlinkSync(DB + suffix); } catch (e) { /* not there */ }
  }
  const env = Object.assign({}, process.env, {
    PORT: String(PORT), DB_PATH: DB, JWT_SECRET: 'test-secret-for-local-test-only',
    DEV_OTP_VISIBLE: 'false',
  });
  const server = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  server.stdout.on('data', (d) => { log += d.toString(); });
  server.stderr.on('data', (d) => { log += d.toString(); });

  try {
    // Wait for the server to answer /api/health.
    let healthy = false;
    for (let i = 0; i < 30; i++) {
      try {
        const r = await req('GET', '/api/health');
        if (r.ok && r.data.app === 'ai-campus-os') { healthy = true; break; }
      } catch (e) { /* not up yet */ }
      await sleep(500);
    }
    check('health answers with app=ai-campus-os', healthy);
    const h = await req('GET', '/api/health');
    check('health says email is not configured (no SMTP in test)', h.data.emailConfigured === false);

    // Auth: signup + login.
    const bad = await req('POST', '/api/auth/signup', { email: 'not-an-email', password: 'x' });
    check('signup rejects a bad email (400)', bad.status === 400);
    const short = await req('POST', '/api/auth/signup', { email: 'a@b.com', password: '123' });
    check('signup rejects a short password (400)', short.status === 400);
    const su = await req('POST', '/api/auth/signup', { email: 'student@test.in', password: 'pass1234', name: 'Test Student' });
    check('signup works and returns a token', su.status === 201 && !!su.data.token);
    const dup = await req('POST', '/api/auth/signup', { email: 'student@test.in', password: 'pass1234' });
    check('duplicate signup is rejected (409)', dup.status === 409);
    const wrong = await req('POST', '/api/auth/login', { email: 'student@test.in', password: 'nope1234' });
    check('login with wrong password is rejected (401)', wrong.status === 401);
    const login = await req('POST', '/api/auth/login', { email: 'student@test.in', password: 'pass1234' });
    check('login with right password works', login.ok && !!login.data.token);
    const token = login.data.token;
    const noAuth = await req('GET', '/api/notices');
    check('data route without a token is rejected (401)', noAuth.status === 401);

    // OTP: real server-side flow. No SMTP here, so the code is in the log.
    const otpReq = await req('POST', '/api/auth/otp/send', { email: 'otp@test.in' });
    check('otp/send answers ok with emailSent=false (no SMTP)', otpReq.ok && otpReq.data.emailSent === false);
    check('otp/send never returns the 6-digit code in the answer', !/\b\d{6}\b/.test(JSON.stringify(otpReq.data || {})));
    await sleep(300);
    const m = log.match(/\[otp\] OTP for otp@test\.in: (\d{6})/);
    check('server log contains the real 6-digit OTP', !!m);
    const code = m ? m[1] : '000000';
    const badOtp = await req('POST', '/api/auth/otp/verify', { email: 'otp@test.in', otp: '000000' });
    check('wrong OTP is rejected (401)', badOtp.status === 401);
    const goodOtp = await req('POST', '/api/auth/otp/verify', { email: 'otp@test.in', otp: code });
    check('right OTP is accepted and returns a token', goodOtp.ok && !!goodOtp.data.token);
    const reuse = await req('POST', '/api/auth/otp/verify', { email: 'otp@test.in', otp: code });
    check('same OTP cannot be used twice (401)', reuse.status === 401);
    const setPass = await req('POST', '/api/auth/signup', { email: 'otp@test.in', password: 'newpass123', name: 'OTP Student' });
    check('OTP-only account can set a password via signup (200)', setPass.status === 200 && !!setPass.data.token);
    const loginOtpUser = await req('POST', '/api/auth/login', { email: 'otp@test.in', password: 'newpass123' });
    check('OTP-only user can now log in with the new password', loginOtpUser.ok && !!loginOtpUser.data.token);
    const badFormat = await req('POST', '/api/auth/otp/verify', { email: 'otp@test.in', otp: '123' });
    check('short OTP is rejected (400)', badFormat.status === 400);

    // Profile.
    const me = await req('GET', '/api/auth/me', undefined, token);
    check('/me returns the signed-in user', me.ok && me.data.user.email === 'student@test.in');
    const prof = await req('PUT', '/api/profile', { name: 'Test Student', college: 'PITM', course: 'BCA', semester: '1st' }, token);
    check('profile update works', prof.ok && prof.data.user.college === 'PITM');

    // Notices CRUD.
    const n0 = await req('GET', '/api/notices', undefined, token);
    check('notices start empty (no fake data)', n0.ok && n0.data.count === 0);
    const n1 = await req('POST', '/api/notices', { title: 'Exam form', details: 'Fill it', lastDate: '2026-12-20', fees: '500', who: 'BCA 1st sem' }, token);
    check('notice can be added', n1.status === 201 && !!n1.data.notice.id);
    const nBad = await req('POST', '/api/notices', { title: '' }, token);
    check('notice without a title is rejected (400)', nBad.status === 400);
    const n2 = await req('GET', '/api/notices', undefined, token);
    check('notice list shows the added notice', n2.data.count === 1 && n2.data.notices[0].title === 'Exam form');
    const n3 = await req('PATCH', '/api/notices/' + n1.data.notice.id, { done: true }, token);
    check('notice can be marked done', n3.ok && n3.data.notice.done === 1);
    const n4 = await req('DELETE', '/api/notices/' + n1.data.notice.id, undefined, token);
    check('notice can be deleted', n4.ok);

    // Notes.
    const note = await req('POST', '/api/notes', { title: 'COA Ch 8', source: 'text', text: 'CPU basics.', chapters: [{ title: 'Intro', text: '' }] }, token);
    check('note can be added with chapters', note.status === 201);
    const notes = await req('GET', '/api/notes', undefined, token);
    check('notes list returns chapters as a list', notes.ok && notes.data.notes[0].chapters.length === 1);

    // Exam, subjects, plan days.
    const ex = await req('PUT', '/api/exam', { title: 'End Sem', date: '2026-12-15', hoursPerDay: 3 }, token);
    check('exam settings save', ex.ok && ex.data.exam.date === '2026-12-15');
    const sub = await req('POST', '/api/subjects', { name: 'Maths' }, token);
    check('subject can be added', sub.status === 201);
    const att = await req('PUT', '/api/subjects/' + sub.data.subject.id, { totalClasses: 20, attendedClasses: 16 }, token);
    check('attendance numbers save', att.ok && att.data.subject.attended_classes === 16);
    const attBad = await req('PUT', '/api/subjects/' + sub.data.subject.id, { totalClasses: 10, attendedClasses: 11 }, token);
    check('attended > held is rejected (400)', attBad.status === 400);
    const days = await req('POST', '/api/plan/days', { days: [{ date: '2026-12-01', topic: 'Maths — study', subject: 'Maths', kind: 'Study' }] }, token);
    check('plan days can be saved', days.status === 201 && days.data.count === 1);
    const dayDone = await req('PATCH', '/api/plan/days/' + days.data.days[0].id, { done: true }, token);
    check('plan day can be ticked done', dayDone.ok && dayDone.data.day.done === 1);

    // Flashcards + quiz scores.
    const card = await req('POST', '/api/flashcards', { front: 'Q?', back: 'A.' }, token);
    check('flashcard can be added', card.status === 201);
    const score = await req('POST', '/api/quiz/scores', { total: 10, correct: 7, missed: 3 }, token);
    check('quiz score can be saved', score.status === 201);
    const scoreBad = await req('POST', '/api/quiz/scores', { total: 10, correct: 11 }, token);
    check('impossible score (correct > total) is rejected (400)', scoreBad.status === 400);
    const scores = await req('GET', '/api/quiz/scores', undefined, token);
    check('quiz scores list works', scores.ok && scores.data.count === 1);

    // Assignments.
    const asg = await req('POST', '/api/assignments', { title: 'C lab', subject: 'C', dueDate: '2026-12-10' }, token);
    check('assignment can be added', asg.status === 201);
    const asgDone = await req('PATCH', '/api/assignments/' + asg.data.assignment.id, { status: 'done' }, token);
    check('assignment can be marked done', asgDone.ok && asgDone.data.assignment.status === 'done');

    // Per-user isolation: a second user sees none of the first user's data.
    const su2 = await req('POST', '/api/auth/signup', { email: 'other@test.in', password: 'pass1234' });
    const token2 = su2.data.token;
    const other = await req('GET', '/api/notices', undefined, token2);
    check('second user sees zero notices (isolation)', other.ok && other.data.count === 0);
    const steal = await req('DELETE', '/api/notes/' + note.data.note.id, undefined, token2);
    check('second user cannot delete the first user\'s note (404)', steal.status === 404);
    const badRoute = await req('GET', '/api/nope', undefined, token);
    check('unknown route is a JSON 404, not HTML', badRoute.status === 404 && badRoute.data.error === 'Unknown API route.');
    const badJson = await fetch(BASE + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
    check('malformed JSON gets a JSON 400', badJson.status === 400);
  } finally {
    server.kill();
    await sleep(500);
    for (const suffix of ['', '-shm', '-wal']) {
      try { fs.unlinkSync(DB + suffix); } catch (e) { /* ignore */ }
    }
  }

  console.log('\n==== BACKEND TEST: ' + pass + ' passed, ' + fail + ' failed ====');
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
