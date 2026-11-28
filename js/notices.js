/* AI Campus OS — js/notices.js
   Notices the user adds themselves. Nothing here is pre-filled.
   Search filters only the notices the user added. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  function render(filter) {
    var data = store.load();
    var list = data.notices.slice().sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
    if (filter) {
      var q = filter.toLowerCase();
      list = list.filter(function (n) {
        return (n.title + ' ' + (n.details || '') + ' ' + (n.who || '')).toLowerCase().indexOf(q) !== -1;
      });
    }
    var box = el('notice-list');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = ui.emptyState({
        art: 'notices',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>',
        title: filter ? 'No notice matches your search' : 'No notices yet',
        text: filter ? 'Try a different word, or add this notice yourself.' : 'Add your first college notice here — title, last date, fees, and who must act. It will stay here until you delete it.',
        ctaLabel: 'Add a notice', ctaId: 'empty-add'
      });
      var b = el('empty-add');
      if (b) b.addEventListener('click', function () { el('notice-title').focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      return;
    }
    box.innerHTML = list.map(function (n) {
      var left = store.daysUntil(n.lastDate);
      var dueTag = n.lastDate
        ? (left !== null && left < 0 ? '<span class="tag red">Last date passed</span>' : left === 0 ? '<span class="tag amber">Last date is today</span>' : '<span class="tag blue">' + left + ' days left</span>')
        : '';
      return '<div class="item anim-fade-up"><div class="ico">!</div><div class="body">' +
        '<div class="title">' + window.CAMPUS_OS.store.esc(n.title) + '</div>' +
        (n.details ? '<div class="meta">' + window.CAMPUS_OS.store.esc(n.details) + '</div>' : '') +
        '<div class="tags">' + dueTag +
        (n.lastDate ? '<span class="tag">Last date: ' + ui.fmtDate(n.lastDate) + '</span>' : '') +
        (n.fees ? '<span class="tag">Fees: ₹' + window.CAMPUS_OS.store.esc(n.fees) + '</span>' : '') +
        (n.who ? '<span class="tag">Who: ' + window.CAMPUS_OS.store.esc(n.who) + '</span>' : '') +
        (n.done ? '<span class="tag green">Done</span>' : '') + '</div></div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' +
        '<button class="btn btn-sm btn-soft" type="button" data-done="' + n.id + '">' + (n.done ? 'Undo' : 'Mark done') + '</button>' +
        '<button class="btn btn-sm btn-danger-soft" type="button" data-del="' + n.id + '">Delete</button>' +
        '</div></div>';
    }).join('');
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) { d.notices = d.notices.filter(function (x) { return x.id !== b.getAttribute('data-del'); }); });
        ui.toast('Notice deleted.');
        render(el('notice-search').value);
      });
    });
    box.querySelectorAll('[data-done]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) {
          var row = d.notices.find(function (x) { return x.id === b.getAttribute('data-done'); });
          if (row) row.done = !row.done;
        });
        render(el('notice-search').value);
      });
    });
  }

  function init() {
    render('');
    var search = el('notice-search');
    if (search) search.addEventListener('input', function () { render(search.value.trim()); });
    var form = el('form-notice');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = el('notice-title').value.trim();
      if (!title) { ui.toast('Please write the notice title.', 'err'); return; }
      store.update(function (d) {
        d.notices.push({
          id: store.uid(), title: title,
          details: el('notice-details').value.trim(),
          lastDate: el('notice-date').value || '',
          fees: el('notice-fees').value.trim(),
          who: el('notice-who').value.trim(),
          done: false, createdAt: new Date().toISOString()
        });
      });
      form.reset();
      ui.toast('Notice added.', 'ok');
      render('');
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
