/* AI Campus OS — js/auth.js
   One job: sign up, sign in and OTP, against the REAL backend.
   Rules this file follows, always:
   - No hardcoded OTP, no demo code, no fake approval.
   - The server creates the 6-digit OTP and the server checks it.
     A wrong OTP is rejected by the server and shown as an error here.
   - The backend does not send Gmail yet (code goes to the server log).
     This screen says that plainly instead of pretending an email arrived.
   - Password sign-up / sign-in use the real /api/auth endpoints. */

(function () {
  var api = window.CAMPUS_OS.api;
  var ui = window.CAMPUS_OS.ui;

  var otpEmail = '';
  var otpTimer = null;
  var otpSecondsLeft = 0;

  function $(id) { return document.getElementById(id); }

  function showTab(which) {
    var up = $('tab-signup'), si = $('tab-signin');
    var formUp = $('form-signup'), formIn = $('form-signin');
    if (!up || !si) return;
    up.setAttribute('aria-selected', which === 'signup' ? 'true' : 'false');
    si.setAttribute('aria-selected', which === 'signin' ? 'true' : 'false');
    if (formUp) formUp.style.display = which === 'signup' ? 'block' : 'none';
    if (formIn) formIn.style.display = which === 'signin' ? 'block' : 'none';
  }

  function startOtpCountdown() {
    otpSecondsLeft = 10 * 60;
    var label = $('otp-timer');
    if (otpTimer) clearInterval(otpTimer);
    otpTimer = setInterval(function () {
      otpSecondsLeft -= 1;
      if (otpSecondsLeft <= 0) {
        clearInterval(otpTimer);
        if (label) label.textContent = 'This OTP has expired. Please ask for a new one.';
        return;
      }
      var m = Math.floor(otpSecondsLeft / 60);
      var s = otpSecondsLeft % 60;
      if (label) label.textContent = 'This OTP is valid for ' + m + ':' + String(s).padStart(2, '0') + ' minutes.';
    }, 1000);
  }

  function readOtp() {
    var digits = '';
    for (var i = 1; i <= 6; i++) {
      var box = $('otp-' + i);
      if (box) digits += box.value;
    }
    return digits;
  }

  function wireOtpBoxes() {
    for (var i = 1; i <= 6; i++) {
      (function (n) {
        var box = $('otp-' + n);
        if (!box) return;
        box.addEventListener('input', function () {
          box.value = box.value.replace(/\D/g, '').slice(0, 1);
          if (box.value && n < 6) { var nx = $('otp-' + (n + 1)); if (nx) nx.focus(); }
        });
        box.addEventListener('keydown', function (e) {
          if (e.key === 'Backspace' && !box.value && n > 1) { var pv = $('otp-' + (n - 1)); if (pv) pv.focus(); }
        });
        box.addEventListener('paste', function (e) {
          e.preventDefault();
          var text = (e.clipboardData || window.clipboardData).getData('text') || '';
          text = text.replace(/\D/g, '').slice(0, 6);
          for (var j = 0; j < text.length; j++) {
            var b = $('otp-' + (j + 1));
            if (b) b.value = text[j];
          }
          if (text.length) { var last = $('otp-' + Math.min(text.length, 6)); if (last) last.focus(); }
        });
      })(i);
    }
  }

  function goDashboard() {
    window.location.href = 'dashboard.html';
  }

  function init() {
    if (api.isLoggedIn()) {
      var already = $('already-logged-in');
      if (already) {
        var s = api.getSession();
        already.style.display = 'block';
        already.innerHTML = '<b>You are already signed in</b> as ' + window.CAMPUS_OS.store.esc(s && s.user ? (s.user.email || '') : '') + '. <a href="dashboard.html">Go to your Dashboard</a> or <button type="button" class="btn btn-sm btn-danger-soft" id="btn-logout">Sign out</button>';
        var lo = $('btn-logout');
        if (lo) lo.addEventListener('click', function () { api.logout(); window.location.reload(); });
      }
    }

    // Show the real Gmail status for the configured backend.
    var note = $('otp-email-note');
    if (note) {
      api.detectBackend().then(function (info) {
        if (info.ok && info.isCampusBackend && info.emailConfigured) {
          note.className = 'alert ok';
          note.innerHTML = '<b>Good news:</b> this server sends OTP codes to your Gmail. Check your inbox (and spam folder) after you press "Send OTP". The code is valid for 10 minutes.';
        }
      });
    }

    var tUp = $('tab-signup'), tIn = $('tab-signin');
    if (tUp) tUp.addEventListener('click', function () { showTab('signup'); });
    if (tIn) tIn.addEventListener('click', function () { showTab('signin'); });

    var fUp = $('form-signup');
    if (fUp) fUp.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('su-name').value.trim();
      var email = $('su-email').value.trim();
      var pass = $('su-password').value;
      var box = $('auth-alert');
      ui.hideAlert(box);
      if (!api.isValidEmail(email)) { ui.showAlert(box, 'error', '<b>Check your email.</b> Enter a valid Gmail address, for example name@gmail.com.'); return; }
      if (pass.length < 6) { ui.showAlert(box, 'error', '<b>Password too short.</b> Use at least 6 characters.'); return; }
      var btn = $('su-submit');
      ui.setBusy(btn, true, 'Creating your account…');
      api.signup(email, pass, name).then(function (r) {
        ui.setBusy(btn, false);
        if (r.ok) { ui.toast('Account created. Welcome!', 'ok'); goDashboard(); }
        else ui.showAlert(box, 'error', '<b>Could not create the account.</b> ' + window.CAMPUS_OS.store.esc(r.error || ''));
      });
    });

    var fIn = $('form-signin');
    if (fIn) fIn.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('si-email').value.trim();
      var pass = $('si-password').value;
      var box = $('auth-alert');
      ui.hideAlert(box);
      var btn = $('si-submit');
      ui.setBusy(btn, true, 'Signing you in…');
      api.login(email, pass).then(function (r) {
        ui.setBusy(btn, false);
        if (r.ok) { ui.toast('Welcome back!', 'ok'); goDashboard(); }
        else ui.showAlert(box, 'error', '<b>Could not sign in.</b> ' + window.CAMPUS_OS.store.esc(r.error || ''));
      });
    });

    // --- OTP step 1: ask the server to create a code ---
    var fOtpReq = $('form-otp-request');
    if (fOtpReq) fOtpReq.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('otp-email').value.trim();
      var box = $('otp-alert');
      ui.hideAlert(box);
      if (!api.isValidEmail(email)) { ui.showAlert(box, 'error', '<b>Check your email.</b> Enter a valid Gmail address.'); return; }
      var btn = $('otp-send');
      ui.setBusy(btn, true, 'Asking the server…');
      ui.showAlert(box, 'info', 'Please wait — the server can take up to a minute to wake up the first time.');
      api.requestOtp(email).then(function (r) {
        ui.setBusy(btn, false);
        if (!r.ok) { ui.showAlert(box, 'error', '<b>Could not create an OTP.</b> ' + window.CAMPUS_OS.store.esc(r.error || '')); return; }
        otpEmail = email.toLowerCase();
        $('otp-step-1').style.display = 'none';
        $('otp-step-2').style.display = 'block';
        $('otp-sent-to').textContent = otpEmail;
        startOtpCountdown();
        if (r.emailSent) {
          ui.showAlert($('otp-alert-2'), 'ok', '<b>OTP sent to your Gmail.</b> Check your inbox (and spam folder). The code is valid for 10 minutes.');
        } else {
          ui.showAlert($('otp-alert-2'), 'warn', '<b>Read this before you wait:</b> the backend creates a real 6-digit OTP, but it does <b>not send Gmail yet</b>. Until an email sender is connected, the code is printed in the backend server log (Render &rarr; Logs). When email is connected, the same code will arrive in your Gmail inbox.');
        }
        var first = $('otp-1');
        if (first) first.focus();
      });
    });

    wireOtpBoxes();

    // --- OTP step 2: the SERVER checks the code ---
    var fOtpVer = $('form-otp-verify');
    if (fOtpVer) fOtpVer.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = readOtp();
      var box = $('otp-alert-2');
      ui.hideAlert(box);
      if (!/^\d{6}$/.test(code)) { ui.showAlert(box, 'error', '<b>Enter all 6 digits</b> of the OTP.'); return; }
      var btn = $('otp-verify');
      ui.setBusy(btn, true, 'Checking with the server…');
      api.verifyOtp(otpEmail, code).then(function (r) {
        ui.setBusy(btn, false);
        if (r.ok) { ui.toast('OTP accepted. Welcome!', 'ok'); goDashboard(); }
        else ui.showAlert(box, 'error', '<b>Wrong or expired OTP.</b> ' + window.CAMPUS_OS.store.esc(r.error || '') + ' Check the code and try again, or ask for a new one.');
      });
    });

    var again = $('otp-again');
    if (again) again.addEventListener('click', function () {
      $('otp-step-2').style.display = 'none';
      $('otp-step-1').style.display = 'block';
      ui.hideAlert($('otp-alert-2'));
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
