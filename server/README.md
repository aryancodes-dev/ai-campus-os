<div align="center">

# 🖥️ AI Campus OS — Own Backend

### Fast, secure, and clean. One server, one database file, zero paid services.

![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?style=for-the-badge&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express)
![SQLite](https://img.shields.io/badge/SQLite-built--in-003B57?style=for-the-badge&logo=sqlite)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=for-the-badge&logo=jsonwebtokens)
![Cost](https://img.shields.io/badge/Cost-%E2%82%B90%20FREE-brightgreen?style=for-the-badge)

**JWT login · Gmail OTP · Per-user data for notices, notes, plan, quiz, assignments, attendance.**

[What it is](#-what-is-this) · [Features](#-features) · [API endpoints](#-api-endpoints) · [Run it locally](#-run-it-locally) · [Deploy free on Render](#-deploy-free-on-render) · [Gmail OTP setup](#-gmail-otp-setup) · [Tech stack](#-tech-stack) · [File structure](#-file-structure) · [Privacy](#-privacy) · [Test it](#-test-it)

</div>

---

## ✨ What is this?

This is the **dedicated backend for AI Campus OS** — a separate server, written from scratch, only for this app. It is not shared with any other app, so it stays fast and clean.

It gives the app:

- **Login that is real** — email + password (bcrypt) and 6-digit Gmail OTP (server-checked).
- **Data that is yours** — every row belongs to one user. A user can only ever see their own notices, notes, plan, scores, assignments and attendance.
- **Speed** — SQLite in one file, WAL mode, indexes on every `user_id`, prepared statements everywhere. No slow code, no fake responses.

---

## 🎯 Features

| Feature | How it works |
|---|---|
| 🔐 **Email + password login** | Signup / login, bcrypt hashing, JWT token valid 30 days |
| 📩 **Gmail OTP login** | Real 6-digit code, valid 10 minutes, single use — sent by Gmail when SMTP is connected (see below) |
| 👤 **Profile** | Name, college, course, semester — per user |
| 📢 **Notices** | Add, list, mark done, delete — only yours |
| 📚 **Notes** | Title, source, text, chapters (JSON) — only yours |
| 🗓️ **Exam + subjects + plan** | Exam date, subjects with attendance, day-by-day plan with tick-off |
| 🃏 **Flashcards** | Add, list, delete — only yours |
| 📊 **Quiz scores** | Save a real score; impossible scores (correct > total) are rejected |
| ✅ **Assignments** | Add, list, mark done, delete — only yours |
| 🛡️ **Rate limits** | 20 logins / 15 min, 5 OTPs / 15 min per IP — stops brute force |
| ⚡ **Fast** | Prepared statements, indexes, 1 MB JSON limit, no N+1 queries |
| 🔒 **Per-user isolation** | Every query has `user_id = ?` — tested: user 2 cannot see or delete user 1's data |

---

## 🔌 API endpoints

Base URL (local): `http://localhost:3000` · Live (after deploy): your Render URL.

### Public

| Method & path | Body | What it does |
|---|---|---|
| `GET /api/health` | — | Server alive? Also tells the app if Gmail is configured (`emailConfigured: true/false`) |
| `POST /api/auth/signup` | `{ email, password, name? }` | Create an account → JWT token |
| `POST /api/auth/login` | `{ email, password }` | Sign in → JWT token |
| `POST /api/auth/otp/send` | `{ email }` | Create a real 6-digit OTP; send by Gmail if configured |
| `POST /api/auth/otp/verify` | `{ email, otp }` | Check the OTP on the server → JWT token |
| `GET /api/auth/me` | — | Who is signed in (needs `Authorization: Bearer <token>`) |

All routes below need `Authorization: Bearer <token>`.

### Per-user data

| Method & path | What it does |
|---|---|
| `GET /api/profile` · `PUT /api/profile` | Read / update name, college, course, semester |
| `GET /api/notices` · `POST /api/notices` | List / add a notice |
| `PATCH /api/notices/:id` · `DELETE /api/notices/:id` | Mark done / delete |
| `GET /api/notes` · `POST /api/notes` | List / add a note (chapters as a list) |
| `DELETE /api/notes/:id` | Delete a note |
| `GET /api/exam` · `PUT /api/exam` | Exam title, date, hours per day |
| `GET /api/subjects` · `POST /api/subjects` | List / add a subject |
| `PUT /api/subjects/:id` · `DELETE /api/subjects/:id` | Update attendance / delete |
| `GET /api/plan/days` · `POST /api/plan/days` | List / replace the whole plan |
| `PATCH /api/plan/days/:id` | Tick a plan day done / undone |
| `GET /api/flashcards` · `POST /api/flashcards` | List / add a flashcard |
| `DELETE /api/flashcards/:id` | Delete a flashcard |
| `GET /api/quiz/scores` · `POST /api/quiz/scores` | List / save a real score |
| `GET /api/assignments` · `POST /api/assignments` | List / add an assignment |
| `PATCH /api/assignments/:id` · `DELETE /api/assignments/:id` | Mark done / delete |

Every error is JSON: `{ "ok": false, "error": "clear message" }`. Unknown routes return 404 JSON, never HTML.

---

## 🚀 Run it locally

```bash
cd server
npm install
cp .env.example .env
# Edit .env: set JWT_SECRET (make a long random one).
node server.js
# → http://localhost:3000/api/health
```

Test it (starts the real server on a throwaway database and checks every endpoint):

```bash
npm test
```

---

## 🌐 Deploy free on Render

1. Push this `server/` folder to GitHub (its own repo, or as a folder — Render reads `render.yaml`).
2. In Render: **New → Web Service** → pick the repo → Render reads `render.yaml` and creates the service.
3. In the Render dashboard → **Environment**, add:
   - `JWT_SECRET` — Render generates one from `render.yaml` (or paste your own long random secret).
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — only for real Gmail OTP (see below).
4. Deploy. Your URL will be like `https://ai-campus-os-backend.onrender.com`.
5. In the app: **Settings → Developer Only** → paste that URL as the **API Base URL** → **Save & test connection**.

> Free Render sleeps after ~15 minutes of no use — the first request after that takes 30–60 seconds to wake up. That is normal.

---

## 📩 Gmail OTP setup

Real Gmail sending needs one thing: a **Gmail App Password**. It takes 5 minutes.

1. In your Google account, turn on **2-Step Verification**.
2. Go to **Google Account → Security → App passwords** → create one for **Mail**.
3. Google shows a **16-character password**. Copy it (this is NOT your normal Gmail password).
4. In Render (or `.env` locally), set:
   - `SMTP_HOST=smtp.gmail.com`
   - `SMTP_PORT=465`
   - `SMTP_USER=your-gmail@gmail.com`
   - `SMTP_PASS=your-16-character-app-password`
   - `SMTP_FROM=AI Campus OS <your-gmail@gmail.com>`
5. Redeploy. Now `POST /api/auth/otp/send` sends a real Gmail, and `/api/health` shows `emailConfigured: true`.

**Until you do this, nothing is faked:** the backend still creates a real OTP and checks it, but the code is printed in the server log only (Render → Logs), and the app tells the user exactly that.

---

## 🧰 Tech stack

| Layer | Technology | Why |
|---|---|---|
| Runtime | **Node.js 24** | Modern, fast, free |
| Web framework | **Express 4** | Simple, battle-tested |
| Database | **SQLite** (`node:sqlite`, built into Node) | One single file — no external database to install or pay for |
| Passwords | **bcrypt** (`bcryptjs`) | Industry-standard hashing |
| Login tokens | **JWT** (`jsonwebtoken`) | Stateless, 30-day tokens |
| Email | **nodemailer** | Gmail SMTP, no paid service |
| Config | **dotenv** (`.env`) | Secrets live in `.env`, never in code, never in GitHub |
| Deploy | **Render** (free tier) | One-click deploy with `render.yaml` |

---

## 📁 File structure

```
server/
├── server.js                 ← Entry point only: config, headers, CORS, mounts routes
├── package.json              ← Dependencies + npm scripts (start / test)
├── render.yaml               ← One-click Render deploy (free Web Service)
├── .env.example              ← Copy to .env and fill in your own secrets
├── .gitignore                ← Never commit .env, the database, or node_modules
├── README.md                 ← This file
│
├── src/
│   ├── db.js                 ← SQLite setup: all tables + indexes
│   ├── mailer.js             ← Gmail OTP sending (honest: reports not-configured)
│   ├── validate.js           ← Shared input checks (email, date, numbers)
│   ├── middleware/
│   │   ├── auth.js           ← JWT check + bcrypt hash/check + signToken
│   │   └── rateLimit.js      ← In-memory rate limiter (429 when exceeded)
│   └── routes/
│       ├── auth.js           ← POST signup / login / otp/send / otp/verify, GET /me
│       └── data.js           ← Profile, notices, notes, exam, subjects,
│                                plan days, flashcards, quiz scores, assignments
└── scripts/
    └── test.js               ← Full self-test: starts the real server, checks everything
```

---

## 🔒 Privacy

- Passwords are hashed with bcrypt — never stored in plain text.
- OTP codes live in the database for 10 minutes, single use, then marked used.
- Every data query is scoped to the logged-in user — data from one user can never leak to another.
- No ads, no trackers, no data selling.

---

<div align="center">

**Made by Aryan Kumar Shah** — BCA 1st Year, MAKAUT · Aspiring Software Developer

AI Campus OS Backend · Version 1.0.0

</div>
