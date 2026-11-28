/* AI Campus OS — js/dashboard.js
   One job: the Home dashboard. Every number here is computed from
   the user's own real data. If there is no data yet, the dashboard
   says so plainly and shows the first step — it never invents numbers. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;
  var api = window.CAMPUS_OS.api;

  function el(id) { return document.getElementById(id); }

  function init() {
    var data = store.load();
    var name = (data.profile && data.profile.name) || '';
    var session = api.getSession();
    if (!name && session && session.user && session.user.name) name = session.user.name;
    var greet = el('dash-greeting');
    if (greet) greet.textContent = name ? 'Hello, ' + name + '.' : 'Hello, welcome back.';

    // Exam countdown — only from a real exam date the user saved.
    var examBox = el('exam-strip');
    if (examBox) {
      if (data.exam && data.exam.date) {
        var left = store.daysUntil(data.exam.date);
        var label = left === null ? '' : left < 0 ? Math.abs(left) + ' days ago' : left === 0 ? 'Today' : left + ' days left';
        examBox.innerHTML =
          '<div><div class="big">' + window.CAMPUS_OS.store.esc(label) + '<small>until your exam</small></div></div>' +
          '<div style="flex:1;min-width:200px;"><b>' + window.CAMPUS_OS.store.esc(data.exam.title || 'Your exam') + '</b><br><small>' + ui.fmtDate(data.exam.date) + ' &nbsp;·&nbsp; <a href="plan.html">Change exam date</a></small></div>' +
          '<a class="btn btn-primary btn-sm" href="plan.html">Open my study plan</a>';
      } else {
        examBox.innerHTML =
          '<div style="flex:1;min-width:220px;"><b>No exam date set yet.</b><br><small>Add your exam date and we will count down the days and build your plan.</small></div>' +
          '<a class="btn btn-primary btn-sm" href="plan.html">Set exam date</a>';
      }
    }

    // Stats — all counted from real data, zero is a real zero.
    var pending = data.assignments.filter(function (a) { return a.status !== 'done'; }).length;
    var donePlan = data.planDays.filter(function (d) { return d.done; }).length;
    var planTotal = data.planDays.length;
    var quizAvg = data.quizResults.length
      ? Math.round(data.quizResults.reduce(function (s, r) { return s + (r.total ? r.correct / r.total : 0); }, 0) / data.quizResults.length * 100)
      : null;
    var overall = 0, parts = 0;
    if (planTotal) { overall += Math.round(donePlan / planTotal * 100); parts++; }
    if (quizAvg !== null) { overall += quizAvg; parts++; }
    if (data.assignments.length) { overall += Math.round((data.assignments.length - pending) / data.assignments.length * 100); parts++; }
    var progress = parts ? Math.round(overall / parts) : 0;

    var set = function (id, v) { var n = el(id); if (n) n.textContent = v; };
    set('stat-notices', data.notices.length);
    set('stat-notes', data.notes.length);
    set('stat-pending', pending);
    set('stat-quiz', quizAvg === null ? '—' : quizAvg + '%');
    var bar = el('progress-bar'), barLbl = el('progress-label');
    if (bar) bar.style.width = progress + '%';
    if (barLbl) barLbl.textContent = progress + '% complete';

    // Today's plan — real plan days for today.
    var todayBox = el('today-plan');
    if (todayBox) {
      var today = store.todayISO();
      var todays = data.planDays.filter(function (d) { return d.date === today; });
      if (!todays.length) {
        todayBox.innerHTML = ui.emptyState({
          art: 'plan',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
          title: 'No plan for today yet',
          text: 'Set your exam date and subjects on the Plan page, and your day-by-day study plan will appear here.',
          ctaLabel: 'Make my study plan', ctaHref: 'plan.html'
        });
      } else {
        todayBox.innerHTML = todays.map(function (d) {
          return '<label class="item" style="cursor:pointer;"><input type="checkbox" data-plan-day="' + d.id + '"' + (d.done ? ' checked' : '') + ' style="width:19px;height:19px;accent-color:#4f46e5;margin-top:2px;">' +
            '<span class="body"><span class="title">' + window.CAMPUS_OS.store.esc(d.topic) + '</span>' +
            '<span class="meta" style="display:block;">' + window.CAMPUS_OS.store.esc(d.subject || '') + ' · ' + window.CAMPUS_OS.store.esc(d.kind || 'Study') + '</span></span></label>';
        }).join('');
        todayBox.querySelectorAll('[data-plan-day]').forEach(function (cb) {
          cb.addEventListener('change', function () {
            store.update(function (d2) {
              var row = d2.planDays.find(function (x) { return x.id === cb.getAttribute('data-plan-day'); });
              if (row) row.done = cb.checked;
            });
            init();
          });
        });
      }
    }

    // Latest notices — the 3 newest the user added.
    var nBox = el('latest-notices');
    if (nBox) {
      if (!data.notices.length) {
        nBox.innerHTML = ui.emptyState({
          art: 'notices',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>',
          title: 'No notices yet',
          text: 'When your college gives a notice, add it here and you will never miss a last date.',
          ctaLabel: 'Add your first notice', ctaHref: 'notices.html'
        });
      } else {
        nBox.innerHTML = data.notices.slice(0, 3).map(function (n) {
          return '<div class="item"><div class="ico">!</div><div class="body"><div class="title">' + window.CAMPUS_OS.store.esc(n.title) + '</div>' +
            '<div class="meta">Last date: ' + ui.fmtDate(n.lastDate) + (n.fees ? ' · Fees: ₹' + window.CAMPUS_OS.store.esc(n.fees) : '') + '</div></div></div>';
        }).join('');
      }
    }

    // Sync status, stated honestly.
    var syncBox = el('sync-note');
    if (syncBox) {
      api.syncStatus().then(function (s) {
        syncBox.textContent = s.label;
        syncBox.className = 'pill' + (s.connected ? '' : ' offline');
      });
    }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
