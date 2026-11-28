<div align="center">

# 🎓 AI Campus OS — For Students of India

### Your whole college life, in one calm place.

![Version](https://img.shields.io/badge/Version-1.0.0-4f46e5?style=for-the-badge)
![Web + PWA](https://img.shields.io/badge/Web%20%2B%20PWA-Installable-0d9488?style=for-the-badge)
![Open Source](https://img.shields.io/badge/Open%20Source-MIT-blue?style=for-the-badge)
![No Fake Data](https://img.shields.io/badge/Data-Real%20Only-brightgreen?style=for-the-badge)
![Backend](https://img.shields.io/badge/Backend-Own%20Server-7c3aed?style=for-the-badge)

**Notices · Notes · Study Plan · Previous Year Questions · AI Tutor · Flashcards & Quiz · Assignments · Attendance**

[What it is](#-what-is-this) · [Features](#-features) · [How to use](#-how-to-use) · [Tech stack](#-tech-stack) · [File structure](#-file-structure) · [Backend setup](#-backend-setup) · [Deploy on GitHub Pages](#-deploy-on-github-pages) · [Privacy](#-privacy) · [Contributing](#-contributing)

</div>

---

## ✨ What is this?

**AI Campus OS** is one calm, beautiful place for college students in India. Today a student keeps notices in one place, notes in another, previous year papers in another, and has no plan for the exam. This app brings everything together — in simple English, with clear guidance on every screen, so a first-time user always knows what to do next.

It is built for real life: a BCA student at MAKAUT opens it on a phone, sees the exam countdown, today's plan, pending assignments and the latest notices — and gets on with studying.

> **A promise, kept in the code:** nothing here is fake. A new user starts empty — no notices, no notes, no scores. Every number on the screen is counted from data the user added. The AI Tutor answers only from the user's own notes, and says honestly when it does not know.

---

## ✨ What is new in v1.1 — Amazing level

- **Original campus illustration** on the welcome hero, drawn as SVG by us — no copied images.
- **A picture for every empty state** — Notices, Notes, Plan, PYQ, Tutor, Quiz, Assignments, Attendance — each with its own original illustration, lazy-loaded.
- **Soft aurora background** on every page (transform and opacity only, so the phone never lags) and smoother page transitions, richer cards with a soft sheen, gradient buttons and numbers.
- **Nothing else changed:** same login, same OTP, same backend, same real-only data. The first screen stays light — heavy art loads only when needed.

## ✨ What is new in v1.2 — Made for desktop AND mobile

- **Desktop top navigation:** on a laptop or desktop (1024px and wider) the app now has a proper menu at the top — Home, Notices, Notes, Plan, Tutor, Settings — and the phone-style bottom bar is hidden. Phones keep the bottom bar.
- **Wide screens use the space:** on screens 1400px and wider the content column grows (1180px, then 1260px at 1700px+), so a 1920px desktop no longer shows a narrow strip in the middle.
- **Top bar fixed on small phones:** the brand name no longer wraps to three lines at 390px — the guest pill shortens to just "Guest" and the brand stays on one line. A long login email is cut with … instead of pushing the bar wider.
- **Bigger tap targets on phones:** the guest pill, small buttons and tab buttons are now at least ~40px tall, bottom-nav labels are 12px, and the "See all notices" and "Continue as guest" links have a real tap area.
- **Tutor picture on phones:** it now sits centred above the text instead of floating right and squeezing the question box.
- **Guide wording fixed:** the dashboard guide no longer says progress is "on the right" — it is below the countdown on every screen size.

## 🎯 Features

| Feature | What it does |
|---|---|
| 👋 **Welcome guide** | What the app is, in simple words, and 3 steps to start. |
| 🔐 **Sign up / Sign in** | Gmail + password, checked by Aryan's own backend (bcrypt + JWT). |
| 🔢 **6-digit OTP login** | Real OTP: created and checked by the server (10 minutes, single use). A wrong OTP is rejected by the server. See [honest limits](#️-honest-limits). |
| 🏠 **Dashboard** | Exam countdown, today's plan, pending assignments, latest notices, real progress %. |
| 📢 **Notices** | Add and search college notices — last date, fees, who must act. |
| 📚 **Notes & Syllabus** | Upload your own PDF (read on your device, chapters detected from the real text) or write a note by hand. |
| 🗓️ **AI Study Plan** | Day-by-day plan from your real exam date, with revision and mock tests at the end. |
| 📄 **Previous Year Questions** | Add real papers you have. Topic-wise marks are counted only from your papers. |
| 🤖 **AI Tutor** | Built-in tutor that answers only from your notes — and says "I don't know" when the answer is not there. |
| 🃏 **Flashcards & Quiz** | Make cards from your notes, take a shuffled quiz, see your real score, retry only what you missed. |
| ✅ **Assignments** | Every assignment with its last date. Overdue is counted from today's real date. |
| 📊 **Attendance** | Real percentage per subject, and how many classes you can still miss and stay at 75%. |
| ⚙️ **Settings** | Profile, download your data, delete your data — and **Developer Only** at the very bottom. |
| 📱 **PWA** | Installable from the browser. Works offline for your on-device data. |

---

## 🚀 How to use

### First time (2 minutes)

1. Open the app. Read the welcome screen — it tells you the 3 steps.
2. **Create your account** with your Gmail and a password (6+ characters), or **Continue as guest** to look around first. Guest data stays only on this device.
3. Go to **Plan** → add your subjects → set your exam date → press **Build my plan**.
4. Go to **Notes** → upload a notes PDF or write a note. Go to **Notices** → add your first college notice.
5. Everything else — Tutor, Quiz, PYQ, Attendance — now works from what you added.

### Every day

1. Open **Home** — see today's plan and tick each day off when you finish it.
2. Check **Notices** for anything new from college.
3. Ask the **Tutor** when you are stuck, and take a **Quiz** before the exam.

### Sign in with OTP

1. On the sign-in page, choose **OTP**.
2. Enter your Gmail → **Send OTP to my Gmail**.
3. Enter the 6-digit code → **Verify OTP and sign in**.
4. A wrong or expired code is rejected with a clear error. The code is checked by the server — never by this page alone.

---

## 🧰 Tech stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | **HTML, CSS, JavaScript** (no framework) | Fast, light, works everywhere, easy to read |
| Design | **Custom CSS** — soft indigo/violet, smooth animations | Calm, international-level look; no harsh colours, no blinking |
| PWA | **manifest.json + sw.js** | Installable, offline app shell, fast second open |
| PDF reading | **pdf.js** (CDN, with offline fallback) | Reads the user's own PDF on the device |
| Data | **localStorage** on the device | Private by default; works without an account |
| Auth | **Own backend** — Node.js + Express + SQLite + JWT | One login, owned by Aryan, no paid service |
| Backend | **https://own-backend-lw05.onrender.com** | Live and verified — `/api/health` returns `ok: true` |

---

## 📁 File structure

Every file has **one job**. Nothing is stuffed into one giant HTML file, so the page stays light and never crashes.

```
ai-campus-os/
├── index.html                  ← Welcome / first-time guide (PWA start page)
├── manifest.json               ← PWA: name, icons, colours, install settings
├── APP-LAUNCH-GUIDE.md       ← How to launch the app on a phone, and what Play Store needs later (no APK yet)
├── sw.js                       ← Service worker: caches the app shell (never the API)
├── README.md                   ← This file
│
├── css/
│   ├── base.css                ← Design tokens, layout, buttons, cards, forms, nav
│   ├── animations.css          ← Soft, smooth motion only (respects reduced-motion)
│   └── pages.css               ← Page-specific styling (hero, auth, flashcard…)
│
├── js/
│   ├── config.js               ← App constants, real backend endpoints
│   ├── store.js                ← Your data on this device (starts empty)
│   ├── api.js                  ← Backend calls: health, signup, login, OTP, sync status
│   ├── ui.js                   ← Toasts, empty states, dates, alerts
│   ├── layout.js               ← Shared top bar + bottom nav + guide bar
│   ├── auth.js                 ← Sign up / sign in / OTP state machine
│   ├── dashboard.js            ← Home: countdown, stats, today, progress
│   ├── notices.js              ← Notices: add, search, mark done, delete
│   ├── notes.js                ← PDF upload + chapter detection + written notes
│   ├── plan.js                 ← Exam date + subjects → day-by-day plan
│   ├── pyq.js                  ← Real papers → topic-wise counts
│   ├── tutor.js                ← Built-in tutor: answers only from your notes
│   ├── quiz.js                 ← Flashcards, shuffled quiz, score, retry missed
│   ├── assignments.js          ← Assignments with real due dates
│   ├── attendance.js           ← Real attendance maths (75% rule)
│   └── settings.js             ← Profile, data tools, Developer Only (bottom)
│
├── pages/
│   ├── auth.html               ← Sign up / Sign in / OTP
│   ├── dashboard.html          ← Home
│   ├── notices.html            ← Notices
│   ├── notes.html              ← Notes & syllabus
│   ├── plan.html               ← Study plan
│   ├── pyq.html                ← Previous year questions
│   ├── tutor.html              ← AI tutor
│   ├── quiz.html               ← Flashcards & quiz
│   ├── assignments.html        ← Assignments
│   ├── attendance.html         ← Attendance
│   └── settings.html           ← Settings (Developer Only at the very bottom)
│
└── assets/
    ├── icon.svg                ← Graduation-cap logo
    ├── icon-192.png            ← PWA icon (192×192)
    └── icon-512.png            ← PWA icon (512×512)

└── server/                     ← Dedicated own backend (Node.js + Express)
    ├── server.js               ← Entry point: config, headers, CORS, routes
    ├── package.json            ← Dependencies + npm scripts (start / test)
    ├── render.yaml             ← One-click free deploy on Render
    ├── .env.example            ← Copy to .env (JWT secret, Gmail SMTP)
    ├── README.md               ← Backend docs: API, deploy, Gmail OTP setup
    └── src/
        ├── db.js               ← SQLite tables + indexes (per-user data)
        ├── mailer.js           ← Gmail OTP sending (honest when not configured)
        ├── validate.js         ← Shared input checks
        ├── middleware/         ← JWT auth + bcrypt, rate limiter
        └── routes/             ← auth.js (signup/login/OTP) + data.js (all modules)
```

---

## 🛠️ Backend setup

The app talks to a backend for login and (when connected) data sync. There are **two** backends — the app detects which one is configured and uses the right endpoints automatically.

### 1. Dedicated backend — NEW, recommended (`server/` folder)

A separate server written only for AI Campus OS: JWT login, **real Gmail OTP** (`/api/auth/otp/send` + `/api/auth/otp/verify`), and per-user data for notices, notes, study plan, quiz scores, assignments and attendance. Full docs: [`server/README.md`](server/README.md).

**Deploy it free on Render:** push the `server/` folder to GitHub → Render → New Web Service → it reads `render.yaml` → add `JWT_SECRET` (generated) and, for real Gmail OTP, the `SMTP_*` values (see [Gmail OTP setup](server/README.md#-gmail-otp-setup)).

| Method & path | What it does |
|---|---|
| `GET /api/health` | Server alive? Also reports `app: "ai-campus-os"` and `emailConfigured: true/false` |
| `POST /api/auth/signup` · `POST /api/auth/login` | Email + password → JWT token |
| `POST /api/auth/otp/send` | Create a real 6-digit OTP; send by Gmail if SMTP is connected |
| `POST /api/auth/otp/verify` | Check the OTP on the server → JWT token |
| `GET /api/auth/me` | Who is signed in |
| `GET/PUT /api/profile` · `GET/POST /api/notices` · `GET/POST /api/notes` · `GET/PUT /api/exam` · `GET/POST /api/subjects` · `GET/POST /api/plan/days` · `GET/POST /api/flashcards` · `GET/POST /api/quiz/scores` · `GET/POST /api/assignments` | All per-user data (needs `Authorization: Bearer <token>`) |

### 2. Legacy backend — fallback (already live)

**Live backend:** `https://own-backend-lw05.onrender.com` — `/api/health` returns `{"ok": true, "status": "alive", "version": "1.1.0"}`. This is Aryan's own backend for his 7 other apps. The app uses it by default until the dedicated backend is deployed.

| Method & path | What it does |
|---|---|
| `GET /api/health` | Is the server awake? |
| `POST /api/auth/signup` · `POST /api/auth/login` | Email + password → JWT token |
| `POST /api/auth/otp/request` | Create a real 6-digit OTP (code goes to the server log only — no Gmail yet) |
| `POST /api/auth/otp/verify` | Check the OTP on the server → JWT token |

> **Note:** the legacy backend does **not** have `/api/auth/send-otp` or `/api/auth/verify-otp`, and it has no `campusos` data tables — so OTP email and data sync stay "not connected" there. The dedicated backend fixes both. This app correctly uses the real routes on each backend.

### To use your own backend address

1. Open the app → **Settings** → scroll to the very bottom → **Developer Only**.
2. Paste your backend URL in **Own Backend API Base URL**.
3. Press **Save & test connection** — it calls `/api/health` and shows the real result.

> **Note:** the backend code does **not** have `/api/auth/send-otp` or `/api/auth/verify-otp`. This app correctly uses the real routes `/api/auth/otp/request` and `/api/auth/otp/verify`.

---

## 🌐 Deploy on GitHub Pages

1. Create a repo on GitHub, for example `ai-campus-os`.
2. Upload **all** files and folders from this folder — keep the folder names (`css/`, `js/`, `pages/`, `assets/`).
3. Go to **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` → Folder: `/ (root)` → **Save**.
4. Wait 1–2 minutes. Your app is live at `https://<your-username>.github.io/ai-campus-os/`.
5. Open it on your phone → browser menu → **Install app / Add to Home screen** — it installs as a PWA.
6. Test it: create an account, add one notice, set one exam date. Everything should work with your own data.

---

## 🔒 Privacy

- Your notes, papers, scores and plans are saved **on your device** unless sync is connected.
- Passwords are hashed with bcrypt on the server — never stored in plain text.
- The app never sends your data anywhere except to the backend address shown in Settings → Developer Only.
- No ads, no trackers, no data selling.

---

## ⚠️ Honest limits

These are true today, and the app says them on screen too:

1. **OTP by Gmail needs one setup step.** The new dedicated backend (`server/` folder) can send real Gmail — but only after Aryan adds a Gmail App Password (`SMTP_*` in `.env` / Render). Until then, the backend still creates a real OTP and checks it, but the code is printed in the server log only (Render → Logs), and the app says so on screen. Password sign-in works fully right now. On the legacy backend, Gmail is never sent.
2. **Data sync needs the dedicated backend deployed.** The legacy backend only registers 7 apps; `campusos` is not one of them, so sync there answers 404 "Unknown app". Deploy the `server/` backend, paste its URL in Settings → Developer Only, and sync connects. Until then, your data is saved safely on this device.
3. **PDF reading needs internet the first time** (pdf.js loads from a CDN). If it cannot load, the PDF is still saved and you add chapters by hand.
4. **The Tutor is built-in, not a cloud AI.** It searches your own notes and says honestly when it does not know. It never guesses.
5. **PDF reading reads the first 12 pages** (and up to 60,000 characters of text) for the Tutor. Longer PDFs still save, but the Tutor only knows the part it read — add chapter names by hand for the rest.

---

## 🤝 Contributing

1. Fork the repo, make your change in the right file (one file = one job — keep it that way).
2. Keep the rules: no fake data, no hardcoded codes, simple English in the UI, soft animations only.
3. Test every page on phone width (390px) and desktop before you send it.
4. Open a pull request with what you changed and what you checked.

---

<div align="center">

**Made by Aryan Kumar Shah** — BCA 1st Year, MAKAUT · Aspiring Software Developer

AI Campus OS · Version 1.0.0 · Web + PWA · Open source core

*Your whole college life, in one calm place.*

</div>
