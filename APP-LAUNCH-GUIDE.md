# 📱 AI Campus OS — App Launch Guide

**For Aryan Kumar Shah — how to launch this app, step by step.**

This app is a **Website + PWA** (Progressive Web App). That means one build works
as a website on any phone or computer, and installs like an app from the browser.
There is **no APK file yet** — see "Play Store (later)" below. Do not let anyone
tell you an APK exists for this version.

---

## 1. What you are launching

| Part | Where it lives | What it does |
|---|---|---|
| **Web app (frontend)** | This folder — `index.html`, `pages/`, `css/`, `js/`, `manifest.json`, `sw.js` | Everything the user sees. Works offline for on-device data. |
| **Own backend (server)** | `server/` folder — Node.js + Express + SQLite | Signup / login, 6-digit Gmail OTP, per-user data sync. |
| **Install (PWA)** | `manifest.json` + `sw.js` | Lets a phone install the website as an app icon. No store needed. |

**What is real today:** password signup/login works against the live backend,
OTP codes are created and checked by the server, and the whole app works as a
guest with on-device data. **What is not ready yet:** Gmail OTP email (needs the
Gmail App Password — see `server/README.md → Gmail OTP setup`) and data sync
(needs the `server/` backend deployed — see step 3 below).

---

## 2. Launch on a phone — install as an app (PWA, free, no store)

Do this after the site is live on GitHub Pages (step 4 of the main README).

**Android (Chrome):**
1. Open the live site link on the phone.
2. Tap the browser menu (⋮, top right) → **Install app** (or **Add to Home screen**).
3. Tap **Install**. The "Campus OS" icon appears on the home screen, with the
   192×192 / 512×512 icon from `assets/`.
4. Open it from the icon — it opens full-screen, like a real app, with no
   browser bar. It works offline for your on-device data.

**iPhone (Safari):**
1. Open the live site link in Safari.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Open it from the home screen icon. (iPhone does not use the Chrome
   "Install app" button — Add to Home Screen is the correct way.)

**Desktop (Chrome / Edge):**
1. Open the live site link.
2. Click the **Install** icon in the address bar (or menu → Install).
3. It opens as its own app window.

**How to check the install works:** after installing, turn on Aeroplane Mode
and open the app — the welcome screen, dashboard and your on-device data must
still open. Login and OTP need internet (they always go to the server — the
service worker never caches API calls).

---

## 3. Launch the backend (needed for login sync + real Gmail OTP)

The app works as a guest without this. Login sync and Gmail OTP need it.

1. Push the `server/` folder to GitHub (its own repo, for example
   `ai-campus-os-backend`).
2. In Render: **New → Web Service** → pick that repo → Render reads the
   included `render.yaml` (free plan, `npm install`, `node server.js`).
3. In Render → **Environment**, add:
   - `JWT_SECRET` — Render generates one from `render.yaml`.
   - For real Gmail OTP only: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`,
     `SMTP_USER=your-gmail@gmail.com`, `SMTP_PASS=<your 16-character Gmail App Password>`,
     `SMTP_FROM=AI Campus OS <your-gmail@gmail.com>`.
   - **Never put the App Password in chat, in the code, or in GitHub.**
     It goes only in Render's Environment settings.
4. Deploy. Open `https://<your-service>.onrender.com/api/health` — it must show
   `{"ok":true,"app":"ai-campus-os",...,"emailConfigured":true}` when Gmail is set.
5. In the app, go to **Settings → Developer Only** (at the very bottom),
   paste the new Render URL in **Own Backend API Base URL**, tap
   **Save & test connection**. It must say **Connected**.

---

## 4. Play Store (later — NOT built yet)

**Honest status: there is no APK or AAB file in this version, and no Play Store
listing.** The PWA install in step 2 is the launch for now. To put it on the
Play Store later, all of this is still needed:

1. **A wrapper for the PWA** — the website wrapped as an Android app, using
   Bubblewrap (Trusted Web Activity) or Capacitor. The web code does not
   change; it is wrapped, not rewritten.
2. **A Google Play Console account** — $25 one-time payment, paid by the
   account owner (Aryan), with a Google account.
3. **An app signing key** — created when the first release is made. Keep it
   safe; losing it means you can never update the app.
4. **A privacy policy page** — Play Store requires one for any app with login.
5. **Store listing** — app name, short and full description, screenshots of
   the phone and desktop screens, the 512×512 icon (already in `assets/`),
   and a feature graphic.
6. **Testing track first** — upload to Internal Testing, install on your own
   phone from the Play Store, and check login, OTP and every screen before
   any public release.

Do not upload an "APK" made by any random converter — only the steps above
make a real, safe Play Store app.

---

## 5. Launch checklist (tick before you tell users)

- [ ] Site is live on GitHub Pages and opens on your phone.
- [ ] Install from the browser works (icon on home screen, opens full-screen).
- [ ] Welcome screen, signup, sign in and guest mode all open with no errors.
- [ ] Backend is deployed on Render and `/api/health` shows `ok:true`.
- [ ] Settings → Developer Only → Save & test connection says **Connected**.
- [ ] Gmail App Password is set in Render (only if you want OTP by Gmail).
- [ ] You have tested OTP yourself: right code signs in, wrong code is rejected.
- [ ] No fake data anywhere — a new user starts empty.

**Made by Aryan Kumar Shah · AI Campus OS — For Students of India · Version 1.0.0**
