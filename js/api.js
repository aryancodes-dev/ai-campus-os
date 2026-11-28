/* AI Campus OS — js/api.js
   One job: talk to Aryan's own backend, honestly.
   - Health check: GET /api/health (works live, verified 2026-11-28).
   - Signup / login: POST /api/auth/signup and /api/auth/login (real, live).
   - OTP: real 6-digit OTP endpoints, auto-detected from /api/health:
     NEW dedicated Campus OS backend → POST /api/auth/otp/send and
     POST /api/auth/otp/verify (real Gmail when SMTP is configured).
     Legacy own-backend → POST /api/auth/otp/request and
     POST /api/auth/otp/verify. The server creates the code and checks
     it. Wrong OTP is rejected by the SERVER — this app never accepts
     any code by itself and has no hardcoded OTP.
   - IMPORTANT, stated honestly: on the legacy backend, Gmail is NOT
     sent — the code is printed in the server log only (Render → Logs).
     On the new backend, Gmail is sent only after Aryan connects SMTP
     (Gmail app password). This app shows the real status on the OTP
     screen and in Settings → Developer Only — it never pretends an
     email was sent.
   - Data sync: the backend only registers 7 apps; "campusos" is not
     one of them, so /api/campusos/data returns 404 "Unknown app".
     syncStatus() reports that honestly. All data stays on the device
     until the backend adds campusos and is redeployed. */

(function () {
  var cfg = window.CAMPUS_OS.config;

  function getApiBase() {
    try {
      var saved = localStorage.getItem(cfg.storageKeys.apiBase);
      if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '');
    } catch (e) {}
    return cfg.defaultApiBase;
  }

  function setApiBase(url) {
    try { localStorage.setItem(cfg.storageKeys.apiBase, url.trim().replace(/\/+$/, '')); } catch (e) {}
  }

  function getToken() {
    try {
      var raw = localStorage.getItem(cfg.storageKeys.session);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.token ? s.token : null;
    } catch (e) { return null; }
  }

  function getSession() {
    try {
      var raw = localStorage.getItem(cfg.storageKeys.session);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setSession(session) {
    try {
      if (session) localStorage.setItem(cfg.storageKeys.session, JSON.stringify(session));
      else localStorage.removeItem(cfg.storageKeys.session);
    } catch (e) {}
  }

  function isLoggedIn() { return !!getToken(); }

  function isValidEmail(email) {
    return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Fetch with a timeout. Render free tier sleeps — first call can take
  // 30–60 seconds to wake the server, so health checks allow 70 seconds.
  function fetchJSON(url, options, timeoutMs) {
    if (typeof fetch !== 'function') {
      return Promise.reject(new Error('This browser cannot reach the server. Please update your browser and try again.'));
    }
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs || 30000);
    var opts = Object.assign({}, options || {}, { signal: controller.signal });
    return fetch(url, opts).then(function (res) {
      clearTimeout(timer);
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { status: res.status, ok: res.ok, body: body };
      });
    }).catch(function (err) {
      clearTimeout(timer);
      if (err && err.name === 'AbortError') throw new Error('The server took too long to answer. It may be waking up — please try again in a minute.');
      throw new Error('Could not reach the server. Check your internet connection and try again.');
    });
  }

  function healthCheck() {
    var base = getApiBase();
    return fetchJSON(base + cfg.endpoints.health, { method: 'GET' }, 70000).then(function (r) {
      if (r.ok && r.body && r.body.ok) {
        return { ok: true, app: r.body.app || 'unknown', version: r.body.version || '', status: r.body.status || 'alive', emailConfigured: r.body.emailConfigured === true, base: base };
      }
      return { ok: false, error: (r.body && r.body.error) || ('Server answered with status ' + r.status), base: base };
    }).catch(function (err) { return { ok: false, error: err.message, base: base }; });
  }

  // Which backend is configured? Cached per base URL. The new dedicated
  // Campus OS backend answers app: "ai-campus-os" on /api/health; the
  // legacy own-backend answers with the 7-app list and no app field.
  var backendInfoCache = { base: null, info: null };
  function detectBackend() {
    var base = getApiBase();
    if (backendInfoCache.base === base && backendInfoCache.info) return Promise.resolve(backendInfoCache.info);
    return healthCheck().then(function (h) {
      var info = { base: base, ok: h.ok, isCampusBackend: h.ok && h.app === 'ai-campus-os', app: h.app || 'unknown', emailConfigured: !!h.emailConfigured, version: h.version || '' };
      backendInfoCache = { base: base, info: info };
      return info;
    });
  }

  function getBackendInfo() { return backendInfoCache.info; }

  function signup(email, password, name) {
    if (!isValidEmail(email)) return Promise.resolve({ ok: false, error: 'Enter a valid Gmail address.' });
    if (!password || password.length < 6) return Promise.resolve({ ok: false, error: 'Password must be at least 6 characters.' });
    return fetchJSON(getApiBase() + cfg.endpoints.signup, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.toLowerCase(), password: password, name: name || '' })
    }).then(function (r) {
      if (r.ok && r.body && r.body.token) {
        setSession({ token: r.body.token, user: r.body.user || { email: email.toLowerCase(), name: name || '' }, method: 'password' });
        return { ok: true, user: r.body.user };
      }
      return { ok: false, error: (r.body && r.body.error) || 'Sign up failed. Please try again.' };
    }).catch(function (err) { return { ok: false, error: err.message }; });
  }

  function login(email, password) {
    if (!isValidEmail(email)) return Promise.resolve({ ok: false, error: 'Enter a valid Gmail address.' });
    if (!password) return Promise.resolve({ ok: false, error: 'Enter your password.' });
    return fetchJSON(getApiBase() + cfg.endpoints.login, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.toLowerCase(), password: password })
    }).then(function (r) {
      if (r.ok && r.body && r.body.token) {
        setSession({ token: r.body.token, user: r.body.user || { email: email.toLowerCase() }, method: 'password' });
        return { ok: true, user: r.body.user };
      }
      return { ok: false, error: (r.body && r.body.error) || 'Wrong email or password.' };
    }).catch(function (err) { return { ok: false, error: err.message }; });
  }

  // Step 1 of OTP: ask the REAL server to create a 6-digit code.
  // The endpoint pair depends on which backend is configured
  // (auto-detected from /api/health): the new Campus OS backend uses
  // /otp/send, the legacy own-backend uses /otp/request.
  function requestOtp(email) {
    if (!isValidEmail(email)) return Promise.resolve({ ok: false, error: 'Enter a valid Gmail address.' });
    return detectBackend().then(function (info) {
      var path = info.isCampusBackend ? cfg.endpoints.otpSend : cfg.endpoints.otpRequest;
      return fetchJSON(getApiBase() + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.toLowerCase() })
      }, 70000).then(function (r) {
        if (r.ok && r.body && r.body.ok) {
          return { ok: true, emailSent: r.body.emailSent === true, message: r.body.message || 'OTP created.' };
        }
        return { ok: false, error: (r.body && r.body.error) || 'Could not create an OTP. Please try again.' };
      });
    }).catch(function (err) { return { ok: false, error: err.message }; });
  }

  // Step 2 of OTP: the SERVER checks the code. This app never decides
  // on its own whether an OTP is right — only the server's answer counts.
  function verifyOtp(email, otp) {
    if (!isValidEmail(email)) return Promise.resolve({ ok: false, error: 'Enter a valid Gmail address.' });
    if (!/^\d{6}$/.test(otp)) return Promise.resolve({ ok: false, error: 'Enter the 6-digit OTP.' });
    return detectBackend().then(function (info) {
      var path = info.isCampusBackend ? cfg.endpoints.otpVerify : cfg.endpoints.otpVerifyLegacy;
      return fetchJSON(getApiBase() + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.toLowerCase(), otp: otp })
      }).then(function (r) {
        if (r.ok && r.body && r.body.token) {
          setSession({ token: r.body.token, user: r.body.user || { email: email.toLowerCase() }, method: 'otp' });
          return { ok: true, user: r.body.user };
        }
        return { ok: false, error: (r.body && r.body.error) || 'Wrong or expired OTP.' };
      });
    }).catch(function (err) { return { ok: false, error: err.message }; });
  }

  function logout() { setSession(null); }

  // Honest sync status.
  // New Campus OS backend: GET /api/notices with the token — 200 means
  // this app's data syncs. Legacy own-backend: /api/campusos/data,
  // which answers 404 "Unknown app" because campusos is not registered
  // there yet. Either way, data stays on the device until sync works.
  function syncStatus() {
    var token = getToken();
    if (!token) return Promise.resolve({ connected: false, reason: 'not-logged-in', label: 'Not logged in — data is saved on this device.' });
    return detectBackend().then(function (info) {
      var path = info.isCampusBackend ? '/api/notices' : '/api/' + cfg.syncAppName + '/data';
      return fetchJSON(getApiBase() + path, {
        method: 'GET',
        headers: { 'Authorization': 'Bearer ' + token }
      }, 30000).then(function (r) {
        if (r.ok) return { connected: true, reason: 'ok', label: 'Connected — your data syncs to your backend.' };
        if (r.status === 404) return { connected: false, reason: 'app-not-registered', label: 'Sync is not connected yet — the backend does not have this app registered. Your data is saved safely on this device.' };
        if (r.status === 401) return { connected: false, reason: 'login-expired', label: 'Your login has expired. Please sign in again.' };
        return { connected: false, reason: 'server-error', label: 'Sync is not available right now (' + r.status + '). Your data is saved on this device.' };
      });
    }).catch(function (err) {
      return { connected: false, reason: 'unreachable', label: 'Could not reach the server. Your data is saved on this device.' };
    });
  }

  window.CAMPUS_OS.api = {
    getApiBase: getApiBase,
    setApiBase: setApiBase,
    getToken: getToken,
    getSession: getSession,
    isLoggedIn: isLoggedIn,
    isValidEmail: isValidEmail,
    healthCheck: healthCheck,
    detectBackend: detectBackend,
    getBackendInfo: getBackendInfo,
    signup: signup,
    login: login,
    requestOtp: requestOtp,
    verifyOtp: verifyOtp,
    logout: logout,
    syncStatus: syncStatus
  };
})();
