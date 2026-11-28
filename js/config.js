/* AI Campus OS — js/config.js
   One job: app-wide constants. No secrets here, ever. */

window.CAMPUS_OS = window.CAMPUS_OS || {};

(function () {
  var DEFAULT_API_BASE = 'https://own-backend-lw05.onrender.com';

  window.CAMPUS_OS.config = {
    appName: 'AI Campus OS',
    appSlug: 'campusos',
    version: '1.2.0',
    defaultApiBase: DEFAULT_API_BASE,
    // Real backend endpoints.
    // Two backends are supported, auto-detected from /api/health:
    //  - NEW dedicated Campus OS backend (server/ folder, app: "ai-campus-os"):
    //    /api/auth/otp/send and /api/auth/otp/verify (real Gmail OTP).
    //  - Legacy own-backend (app: 7 apps, v1.1.0):
    //    /api/auth/otp/request and /api/auth/otp/verify.
    // The app picks the right pair automatically — Aryan only changes
    // the API Base URL in Settings → Developer Only.
    endpoints: {
      health: '/api/health',
      signup: '/api/auth/signup',
      login: '/api/auth/login',
      otpRequest: '/api/auth/otp/request',
      otpVerifyLegacy: '/api/auth/otp/verify',
      otpSend: '/api/auth/otp/send',
      otpVerify: '/api/auth/otp/verify',
      me: '/api/auth/me'
    },
    // The backend only registers 7 apps for data sync; "campusos" is not
    // one of them yet, so data sync will report "not connected" honestly
    // until the backend adds campusos and is redeployed.
    syncAppName: 'campusos',
    storageKeys: {
      store: 'acos_v1_store',
      session: 'acos_v1_session',
      apiBase: 'acos_v1_api_base'
    },
    otpLength: 6,
    otpValidMinutes: 10
  };
})();
