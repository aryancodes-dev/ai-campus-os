/* AI Campus OS — js/plan.js
   Study plan from the user's real exam date and subjects.
   Real date maths only. Revision days and mock-test days are placed
   in the last part of the plan. Checking a day off updates progress. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  function buildPlan(examDate, subjects, hoursPerDay) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var exam = new Date(examDate + 'T00:00:00');
    var totalDays = Math.round((exam - today) / 86400000);
    if (totalDays < 1) return { error: 'Your exam date must be in the future.' };
    if (!subjects.length) return { error: 'Add at least one subject first.' };
    var days = [];
    var revisionStart = Math.max(1, Math.floor(totalDays * 0.8));
    for (var i = 0; i < totalDays; i++) {
      var d = new Date(today); d.setDate(d.getDate() + i);
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      var subject = subjects[i % subjects.length];
      var kind = 'Study', topic = subject + ' — study session';
      if (i >= revisionStart) { kind = (i % 3 === 2) ? 'Mock test' : 'Revision'; topic = subject + ' — ' + (kind === 'Mock test' ? 'full mock test' : 'revise all chapters'); }
      days.push({ id: store.uid(), date: iso, topic: topic, subject: subject, kind: kind, done: false });
    }
    return { days: days, totalDays: totalDays, hoursPerDay: hoursPerDay };
  }

  function render() {
    var data = store.load();
    var summary = el('plan-summary');
    var list = el('plan-list');
    if (!summary || !list) return;
    if (data.exam.date) {
      var left = store.daysUntil(data.exam.date);
      summary.innerHTML = '<div class="kv"><span>Exam</span><span>' + window.CAMPUS_OS.store.esc(data.exam.title || 'Your exam') + '</span></div>' +
        '<div class="kv"><span>Exam date</span><span>' + ui.fmtDate(data.exam.date) + '</span></div>' +
        '<div class="kv"><span>Days left</span><span>' + (left === null ? '—' : left) + '</span></div>' +
        '<div class="kv"><span>Subjects</span><span>' + (data.subjects.length ? data.subjects.map(function (s) { return window.CAMPUS_OS.store.esc(s.name); }).join(', ') : 'None yet') + '</span></div>';
        '<div class="kv"><span>Hours a day</span><span>' + (data.exam.hoursPerDay || 3) + ' hours (your daily target)</span></div>';
    } else {
      summary.innerHTML = '<p style="color:var(--muted);">No exam set yet. Add your exam date below and your plan will be built here.</p>';
    }
    if (!data.planDays.length) {
      list.innerHTML = ui.emptyState({
        art: 'plan',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
        title: 'No study plan yet',
        text: 'Tell us your exam date, your subjects, and how many hours you can study each day. We will build a day-by-day plan for you.',
        ctaLabel: '', ctaHref: ''
      });
      return;
    }
    var done = data.planDays.filter(function (d) { return d.done; }).length;
    var pct = Math.round(done / data.planDays.length * 100);
    var groups = {};
    data.planDays.forEach(function (d) { (groups[d.date] = groups[d.date] || []).push(d); });
    var dates = Object.keys(groups).sort();
    var html = '<div class="progress-label"><span>' + done + ' of ' + data.planDays.length + ' days done</span><span>' + pct + '%</span></div>' +
      '<div class="progress"><span style="width:' + pct + '%"></span></div><div style="height:14px"></div>';
    html += dates.slice(0, 30).map(function (date) {
      return groups[date].map(function (d) {
        return '<label class="item" style="cursor:pointer;"><input type="checkbox" data-day="' + d.id + '"' + (d.done ? ' checked' : '') + ' style="width:19px;height:19px;accent-color:#4f46e5;margin-top:2px;">' +
          '<span class="body"><span class="title">' + window.CAMPUS_OS.store.esc(d.topic) + '</span>' +
          '<span class="meta" style="display:block;">' + ui.fmtDate(d.date) + ' · ' + window.CAMPUS_OS.store.esc(d.kind) + '</span></span></label>';
      }).join('');
    }).join('');
    if (dates.length > 30) html += '<p style="color:var(--muted);font-size:13.5px;">Showing the next 30 days. ' + (dates.length - 30) + ' more days are saved in your plan.</p>';
    list.innerHTML = html;
    list.querySelectorAll('[data-day]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        store.update(function (d) {
          var row = d.planDays.find(function (x) { return x.id === cb.getAttribute('data-day'); });
          if (row) row.done = cb.checked;
        });
        render();
      });
    });
  }

  function renderSubjects() {
    var data = store.load();
    var box = el('subject-list');
    if (!box) return;
    if (!data.subjects.length) { box.innerHTML = '<small>No subjects yet. Add your first subject below.</small>'; return; }
    box.innerHTML = data.subjects.map(function (s) {
      return '<span class="tag blue" style="font-size:13.5px;padding:7px 12px;">' + window.CAMPUS_OS.store.esc(s.name) +
        ' <button type="button" data-sub-del="' + s.id + '" style="border:0;background:none;cursor:pointer;color:inherit;font-weight:700;">×</button></span>';
    }).join(' ');
    box.querySelectorAll('[data-sub-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) { d.subjects = d.subjects.filter(function (x) { return x.id !== b.getAttribute('data-sub-del'); }); });
        renderSubjects();
      });
    });
  }

  function init() {
    var data = store.load();
    if (data.exam.date) { var d = el('exam-date'); if (d) d.value = data.exam.date; }
    if (data.exam.hoursPerDay) { var h = el('hours-day'); if (h) h.value = data.exam.hoursPerDay; }
    if (data.exam.title) { var t = el('exam-title'); if (t) t.value = data.exam.title; }
    renderSubjects();
    render();
    var fSub = el('form-subject');
    if (fSub) fSub.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = el('subject-name').value.trim();
      if (!name) return;
      store.update(function (d) { d.subjects.push({ id: store.uid(), name: name, totalClasses: 0, attendedClasses: 0 }); });
      el('subject-name').value = '';
      renderSubjects();
      ui.toast('Subject added.', 'ok');
    });
    var fPlan = el('form-plan');
    if (fPlan) fPlan.addEventListener('submit', function (e) {
      e.preventDefault();
      var date = el('exam-date').value;
      var title = el('exam-title').value.trim() || 'My exam';
      var hours = parseInt(el('hours-day').value, 10) || 3;
      var box = el('plan-alert');
      ui.hideAlert(box);
      var data2 = store.load();
      var built = buildPlan(date, data2.subjects.map(function (s) { return s.name; }), hours);
      if (built.error) { ui.showAlert(box, 'error', '<b>Cannot build the plan.</b> ' + window.CAMPUS_OS.store.esc(built.error)); return; }
      store.update(function (d) {
        d.exam = { date: date, title: title, hoursPerDay: hours };
        d.planDays = built.days;
      });
      ui.showAlert(box, 'ok', '<b>Your plan is ready.</b> ' + built.totalDays + ' days, ' + hours + ' hours a day, with revision and mock tests at the end.');
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
