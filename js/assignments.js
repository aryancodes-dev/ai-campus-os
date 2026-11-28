/* AI Campus OS — js/assignments.js
   Assignment Tracker — assignments the user adds, with real due
   dates. Overdue is computed from today's real date. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  function render() {
    var data = store.load();
    var list = data.assignments.slice().sort(function (a, b) { return (a.dueDate || '').localeCompare(b.dueDate || ''); });
    var box = el('assignment-list');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = ui.emptyState({
        art: 'assignments',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>',
        title: 'No assignments yet',
        text: 'When your teacher gives an assignment, add it here with its last date. We will remind you which one is due first.',
        ctaLabel: '', ctaHref: ''
      });
      return;
    }
    box.innerHTML = list.map(function (a) {
      var left = store.daysUntil(a.dueDate);
      var tag = a.status === 'done' ? '<span class="tag green">Done</span>'
        : left !== null && left < 0 ? '<span class="tag red">Overdue by ' + Math.abs(left) + ' day(s)</span>'
        : left === 0 ? '<span class="tag amber">Due today</span>'
        : '<span class="tag blue">' + left + ' day(s) left</span>';
      return '<div class="item anim-fade-up"><div class="ico">A</div><div class="body">' +
        '<div class="title">' + window.CAMPUS_OS.store.esc(a.title) + '</div>' +
        '<div class="meta">' + window.CAMPUS_OS.store.esc(a.subject || '') + ' · Due ' + ui.fmtDate(a.dueDate) + '</div>' +
        '<div class="tags">' + tag + '</div></div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' +
        '<button class="btn btn-sm btn-soft" type="button" data-done="' + a.id + '">' + (a.status === 'done' ? 'Undo' : 'Mark done') + '</button>' +
        '<button class="btn btn-sm btn-danger-soft" type="button" data-del="' + a.id + '">Delete</button>' +
        '</div></div>';
    }).join('');
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) { d.assignments = d.assignments.filter(function (x) { return x.id !== b.getAttribute('data-del'); }); });
        ui.toast('Assignment deleted.');
        render();
      });
    });
    box.querySelectorAll('[data-done]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) {
          var row = d.assignments.find(function (x) { return x.id === b.getAttribute('data-done'); });
          if (row) row.status = row.status === 'done' ? 'pending' : 'done';
        });
        render();
      });
    });
  }

  function init() {
    render();
    var form = el('form-assignment');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = el('asg-title').value.trim();
      var subject = el('asg-subject').value.trim();
      var due = el('asg-due').value;
      if (!title) { ui.toast('Please write the assignment title.', 'err'); return; }
      if (!due) { ui.toast('Please pick the last date.', 'err'); return; }
      store.update(function (d) {
        d.assignments.push({ id: store.uid(), title: title, subject: subject, dueDate: due, status: 'pending', createdAt: new Date().toISOString() });
      });
      form.reset();
      ui.toast('Assignment added.', 'ok');
      render();
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
