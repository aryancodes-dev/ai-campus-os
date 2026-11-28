/* AI Campus OS — js/settings.js
   One job: Settings. Profile, data tools, and — at the very bottom,
   as Aryan asked — Developer Only: the backend API base URL and a
   real connection test against /api/health, plus the honest status
   of OTP email and data sync. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;
  var api = window.CAMPUS_OS.api;

  function el(id) { return document.getElementById(id); }

  function refreshSyncNote() {
    var box = el('sync-status');
    if (!box) return;
    box.textContent = 'Checking…';
    api.syncStatus().then(function (s) {
      box.className = 'alert ' + (s.connected ? 'ok' : 'info');
      box.innerHTML = '<b>Sync status:</b> ' + window.CAMPUS_OS.store.esc(s.label);
      var syncRow = el('status-sync');
      if (syncRow) syncRow.textContent = s.connected ? 'Connected — data syncs to your backend' : 'Not connected yet — data stays on this device';
    });
    api.detectBackend().then(function (info) {
      var otpRow = el('status-otp-email');
      if (otpRow) {
        otpRow.textContent = info.ok && info.emailConfigured
          ? 'Connected — OTP arrives by Gmail'
          : 'Not connected yet — code goes to the server log only';
      }
    });
  }

  function init() {
    var data = store.load();
    var session = api.getSession();

    var prof = el('profile-box');
    if (prof) {
      if (session && session.user && session.user.email) {
        prof.innerHTML = '<div class="kv"><span>Signed in as</span><span>' + window.CAMPUS_OS.store.esc(session.user.email) + '</span></div>' +
          '<div class="kv"><span>Sign-in method</span><span>' + window.CAMPUS_OS.store.esc(session.method === 'otp' ? 'OTP (Gmail)' : 'Email + password') + '</span></div>' +
          '<div style="margin-top:14px;"><button class="btn btn-outline btn-sm" type="button" id="btn-signout">Sign out</button></div>';
        var so = el('btn-signout');
        if (so) so.addEventListener('click', function () { api.logout(); window.location.href = 'auth.html'; });
      } else {
        prof.innerHTML = '<p style="color:var(--muted);">You are using the app as a <b>Guest</b>. Your data is saved on this device only. Sign in to keep your account on the backend.</p>' +
          '<a class="btn btn-primary btn-sm" href="auth.html">Sign in / Create account</a>';
      }
    }

    var name = el('profile-name'), college = el('profile-college'), course = el('profile-course'), sem = el('profile-semester');
    if (name) name.value = data.profile.name || '';
    if (college) college.value = data.profile.college || '';
    if (course) course.value = data.profile.course || '';
    if (sem) sem.value = data.profile.semester || '';
    var fProf = el('form-profile');
    if (fProf) fProf.addEventListener('submit', function (e) {
      e.preventDefault();
      store.update(function (d) {
        d.profile.name = el('profile-name').value.trim();
        d.profile.college = el('profile-college').value.trim();
        d.profile.course = el('profile-course').value.trim();
        d.profile.semester = el('profile-semester').value.trim();
      });
      ui.toast('Profile saved.', 'ok');
    });

    var exp = el('btn-export');
    if (exp) exp.addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(store.load(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ai-campus-os-my-data.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      ui.toast('Your data was downloaded as a file.', 'ok');
    });

    var clr = el('btn-clear');
    if (clr) clr.addEventListener('click', function () {
      if (!window.confirm('Delete ALL your data on this device? Notices, notes, papers, cards, assignments and your plan will be gone. This cannot be undone.')) return;
      store.clearAll();
      ui.toast('All on-device data was deleted.');
      window.location.reload();
    });

    // --- Developer Only: always at the very bottom ---
    var baseInput = el('api-base');
    if (baseInput) baseInput.value = api.getApiBase();
    var fApi = el('form-api');
    if (fApi) fApi.addEventListener('submit', function (e) {
      e.preventDefault();
      var url = baseInput.value.trim().replace(/\/+$/, '');
      if (!/^https?:\/\/.+/.test(url)) { ui.showAlert(el('api-alert'), 'error', '<b>That URL does not look right.</b> It must start with https:// — for example https://own-backend-lw05.onrender.com'); return; }
      api.setApiBase(url);
      ui.showAlert(el('api-alert'), 'info', 'Saved. Now testing the connection…');
      api.healthCheck().then(function (r) {
        if (r.ok) ui.showAlert(el('api-alert'), 'ok', '<b>Connected.</b> The server answered /api/health — status alive' + (r.version ? ', version ' + window.CAMPUS_OS.store.esc(r.version) : '') + '.');
        else ui.showAlert(el('api-alert'), 'error', '<b>Could not connect.</b> ' + window.CAMPUS_OS.store.esc(r.error || ''));
        refreshSyncNote();
      });
    });
    var testBtn = el('btn-test-api');
    if (testBtn) testBtn.addEventListener('click', function () {
      ui.showAlert(el('api-alert'), 'info', 'Testing the connection… (the free server can take up to a minute to wake up the first time.)');
      api.healthCheck().then(function (r) {
        if (r.ok) ui.showAlert(el('api-alert'), 'ok', '<b>Connected.</b> The server answered /api/health — status alive' + (r.version ? ', version ' + window.CAMPUS_OS.store.esc(r.version) : '') + '.');
        else ui.showAlert(el('api-alert'), 'error', '<b>Could not connect.</b> ' + window.CAMPUS_OS.store.esc(r.error || ''));
        refreshSyncNote();
      });
    });
    refreshSyncNote();
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
