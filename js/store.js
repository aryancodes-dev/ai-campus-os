/* AI Campus OS — js/store.js
   One job: the user's own real data, saved on this device.
   Everything starts EMPTY. Nothing is invented. A new user has
   no notices, no notes, no scores — they add their own data.
   When the backend sync is connected later, this same data can sync. */

(function () {
  var KEY = window.CAMPUS_OS.config.storageKeys.store;

  function emptyStore() {
    return {
      version: 1,
      profile: { name: '', college: '', course: '', semester: '' },
      exam: { date: '', title: '', hoursPerDay: 3 },
      subjects: [],       // { id, name, totalClasses, attendedClasses }
      notices: [],        // { id, title, details, lastDate, fees, who, createdAt, done }
      notes: [],          // { id, title, source, fileName, size, chapters:[{title,text}], text, createdAt }
      papers: [],         // { id, subject, year, exam, topics:[{name, marks}], createdAt }
      cards: [],          // { id, front, back, createdAt }
      quizResults: [],    // { id, date, total, correct, missed }
      assignments: [],    // { id, subject, title, dueDate, status, createdAt }
      planDays: [],       // { id, date, topic, subject, kind, done }
      createdAt: new Date().toISOString()
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return emptyStore();
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return emptyStore();
      // Merge with empty shape so old saves never crash on missing lists.
      var base = emptyStore();
      for (var k in base) if (data[k] !== undefined) base[k] = data[k];
      return base;
    } catch (e) {
      return emptyStore();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function uid() {
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var target = new Date(dateStr + 'T00:00:00');
    if (isNaN(target.getTime())) return null;
    return Math.round((target - now) / 86400000);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  window.CAMPUS_OS.store = {
    load: load,
    save: save,
    emptyStore: emptyStore,
    uid: uid,
    todayISO: todayISO,
    daysUntil: daysUntil,
    esc: esc,
    // Update the store in one place: fn(data) mutates, then we save.
    update: function (fn) {
      var data = load();
      fn(data);
      save(data);
      return data;
    },
    clearAll: function () {
      localStorage.removeItem(KEY);
      return emptyStore();
    }
  };
})();
