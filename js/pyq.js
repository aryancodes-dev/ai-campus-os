/* AI Campus OS — js/pyq.js
   Previous Year Questions — only from papers the USER adds.
   Counts are computed from those papers and nothing else.
   No paper added = no counts, no predictions. That is honest. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  function computeTopicTotals(papers) {
    var totals = {};
    papers.forEach(function (p) {
      (p.topics || []).forEach(function (t) {
        var name = (t.name || '').trim();
        if (!name) return;
        var key = name.toLowerCase();
        if (!totals[key]) totals[key] = { name: name, marks: 0, papers: 0 };
        totals[key].marks += Number(t.marks) || 0;
        totals[key].papers += 1;
      });
    });
    return Object.keys(totals).map(function (k) { return totals[k]; })
      .sort(function (a, b) { return b.marks - a.marks; });
  }

  function render() {
    var data = store.load();
    var papers = data.papers;
    var box = el('paper-list');
    var countsBox = el('topic-counts');
    if (box) {
      if (!papers.length) {
        box.innerHTML = ui.emptyState({
          art: 'pyq',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>',
          title: 'No papers added yet',
          text: 'Add a real previous year paper you have — subject, year, exam, and the topics with their marks. Counts and predictions are made only from the papers you add.',
          ctaLabel: '', ctaHref: ''
        });
      } else {
        box.innerHTML = papers.map(function (p) {
          return '<div class="item anim-fade-up"><div class="ico">P</div><div class="body">' +
            '<div class="title">' + window.CAMPUS_OS.store.esc(p.subject) + ' — ' + window.CAMPUS_OS.store.esc(String(p.year)) + '</div>' +
            '<div class="meta">' + window.CAMPUS_OS.store.esc(p.exam || 'Previous year paper') + ' · ' + (p.topics || []).length + ' topics added</div>' +
            '<div class="tags">' + (p.topics || []).map(function (t) { return '<span class="tag">' + window.CAMPUS_OS.store.esc(t.name) + ' · ' + (Number(t.marks) || 0) + ' marks</span>'; }).join('') + '</div></div>' +
            '<button class="btn btn-sm btn-danger-soft" type="button" data-del="' + p.id + '">Delete</button></div>';
        }).join('');
        box.querySelectorAll('[data-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            store.update(function (d) { d.papers = d.papers.filter(function (x) { return x.id !== b.getAttribute('data-del'); }); });
            ui.toast('Paper deleted.');
            render();
          });
        });
      }
    }
    if (countsBox) {
      if (!papers.length) {
        countsBox.innerHTML = '<p style="color:var(--muted);">No counts yet. Counts appear only after you add at least one real paper.</p>';
      } else {
        var totals = computeTopicTotals(papers);
        var grand = totals.reduce(function (s, t) { return s + t.marks; }, 0);
        countsBox.innerHTML = '<div class="table-scroll"><table class="data"><thead><tr><th>Topic</th><th>Papers</th><th>Total marks</th><th>Share</th></tr></thead><tbody>' +
          totals.map(function (t) {
            return '<tr><td><b>' + window.CAMPUS_OS.store.esc(t.name) + '</b></td><td>' + t.papers + '</td><td>' + t.marks + '</td><td>' + (grand ? Math.round(t.marks / grand * 100) : 0) + '%</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<p style="color:var(--muted);font-size:13px;margin-top:10px;">Based on ' + papers.length + ' paper(s) you added. Topics with the most marks came most often in your papers — study those first. This is not a guarantee of the next exam.</p>';
      }
    }
  }

  function init() {
    render();
    var form = el('form-paper');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var subject = el('paper-subject').value.trim();
      var year = parseInt(el('paper-year').value, 10);
      var exam = el('paper-exam').value.trim();
      var topicsRaw = el('paper-topics').value.trim();
      var box = el('pyq-alert');
      ui.hideAlert(box);
      if (!subject) { ui.showAlert(box, 'error', '<b>Subject is needed.</b> Write the subject of this paper.'); return; }
      if (!year || year < 2000 || year > 2100) { ui.showAlert(box, 'error', '<b>Check the year.</b> Enter the real year of this paper.'); return; }
      var topics = [];
      if (topicsRaw) {
        topicsRaw.split('\n').forEach(function (line) {
          var parts = line.split(':');
          var name = (parts[0] || '').trim();
          var marks = parseInt((parts[1] || '0').trim(), 10);
          if (name) topics.push({ name: name, marks: isNaN(marks) ? 0 : marks });
        });
      }
      if (!topics.length) { ui.showAlert(box, 'error', '<b>Add at least one topic.</b> Write one topic per line, like this: Number System: 15'); return; }
      store.update(function (d) {
        d.papers.push({ id: store.uid(), subject: subject, year: year, exam: exam, topics: topics, createdAt: new Date().toISOString() });
      });
      form.reset();
      ui.toast('Paper added.', 'ok');
      render();
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
