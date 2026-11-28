/* AI Campus OS — js/attendance.js
   Attendance calculator — real maths from the numbers the user types.
   It tells you your percentage now, and how many more classes you
   can miss and still stay at or above 75%. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  function render() {
    var data = store.load();
    var box = el('subject-attendance');
    if (!box) return;
    if (!data.subjects.length) {
      box.innerHTML = ui.emptyState({
        art: 'attendance',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        title: 'No subjects yet',
        text: 'Add your subjects on the Plan page first. Then come back here and enter how many classes were held and how many you attended.',
        ctaLabel: 'Add subjects', ctaHref: 'plan.html'
      });
      return;
    }
    box.innerHTML = data.subjects.map(function (s) {
      var total = Number(s.totalClasses) || 0;
      var attended = Number(s.attendedClasses) || 0;
      var pct = total > 0 ? Math.round(attended / total * 100) : null;
      var canMiss = 0;
      if (total > 0 && pct !== null) {
        var t = total, a = attended;
        while (t > 0 && Math.round(a / (t + 1) * 100) >= 75 && canMiss < 100) { t++; canMiss++; }
      }
      var bar = pct === null ? '' :
        '<div class="progress" style="margin-top:10px;"><span style="width:' + Math.min(pct, 100) + '%;' + (pct < 75 ? 'background:linear-gradient(90deg,#dc2626,#f59e0b);' : '') + '"></span></div>';
      return '<div class="item anim-fade-up" style="flex-direction:column;align-items:stretch;"><div style="display:flex;gap:12px;align-items:flex-start;"><div class="ico">S</div><div class="body">' +
        '<div class="title">' + window.CAMPUS_OS.store.esc(s.name) + '</div>' +
        '<div class="meta">' + (pct === null ? 'No classes entered yet.' : pct + '% attendance · ' + attended + ' of ' + total + ' classes') + '</div>' +
        (pct !== null ? '<div class="meta">' + (pct >= 75 ? 'You are safe. You can miss ' + canMiss + ' more class(es) and still stay at 75%.' : 'Below 75%. Attend the next ' + Math.max(0, Math.ceil((0.75 * total - attended) / 0.25)) + ' class(es) in a row to reach 75%.') + '</div>' : '') +
        '</div></div>' + bar +
        '<div class="input-row" style="margin-top:12px;">' +
        '<div class="field" style="margin:0;"><label for="tot-' + s.id + '">Classes held</label><input class="input" type="number" min="0" id="tot-' + s.id + '" value="' + total + '"></div>' +
        '<div class="field" style="margin:0;"><label for="att-' + s.id + '">Classes attended</label><input class="input" type="number" min="0" id="att-' + s.id + '" value="' + attended + '"></div></div>' +
        '<div style="margin-top:10px;"><button class="btn btn-sm btn-primary" type="button" data-save-att="' + s.id + '">Save attendance</button></div></div>';
    }).join('');
    box.querySelectorAll('[data-save-att]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-save-att');
        var tot = parseInt((el('tot-' + id) || {}).value, 10) || 0;
        var att = parseInt((el('att-' + id) || {}).value, 10) || 0;
        if (att > tot) { ui.toast('Attended classes cannot be more than classes held.', 'err'); return; }
        store.update(function (d) {
          var row = d.subjects.find(function (x) { return x.id === id; });
          if (row) { row.totalClasses = tot; row.attendedClasses = att; }
        });
        ui.toast('Attendance saved.', 'ok');
        render();
      });
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', render); } else { render(); }
})();
