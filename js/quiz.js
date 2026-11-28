/* AI Campus OS — js/quiz.js
   Flashcards and Quiz — from cards the user creates.
   - The user writes the question (front) and answer (back).
   - Quiz mode shuffles the cards, shows one at a time, and scores
     Got it / Missed it. Missed cards can be retried on their own.
   - Scores are saved as real results with the date. Nothing is faked. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  var quiz = null; // { queue:[card], index, correct, missed:[] }

  function renderCards() {
    var data = store.load();
    var box = el('card-list');
    var count = el('card-count');
    if (count) count.textContent = data.cards.length + ' card(s) saved';
    if (!box) return;
    if (!data.cards.length) {
      box.innerHTML = ui.emptyState({
        art: 'quiz',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>',
        title: 'No flashcards yet',
        text: 'Write your first card below — a question on the front, the answer on the back. Cards come from your own notes, so the quiz tests what you really studied.',
        ctaLabel: '', ctaHref: ''
      });
      return;
    }
    box.innerHTML = data.cards.map(function (c) {
      return '<div class="item anim-fade-up"><div class="ico">Q</div><div class="body">' +
        '<div class="title">' + window.CAMPUS_OS.store.esc(c.front) + '</div>' +
        '<div class="meta">Answer: ' + window.CAMPUS_OS.store.esc(c.back) + '</div></div>' +
        '<button class="btn btn-sm btn-danger-soft" type="button" data-del="' + c.id + '">Delete</button></div>';
    }).join('');
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) { d.cards = d.cards.filter(function (x) { return x.id !== b.getAttribute('data-del'); }); });
        ui.toast('Card deleted.');
        renderCards();
      });
    });
  }

  function renderResults() {
    var data = store.load();
    var box = el('quiz-results');
    if (!box) return;
    if (!data.quizResults.length) {
      box.innerHTML = '<p style="color:var(--muted);">No quiz taken yet. Your scores will appear here with the date.</p>';
      return;
    }
    box.innerHTML = data.quizResults.slice(0, 8).map(function (r) {
      var pct = r.total ? Math.round(r.correct / r.total * 100) : 0;
      return '<div class="kv"><span>' + ui.fmtDateTime(r.date) + ' · ' + r.correct + '/' + r.total + ' correct</span><span>' + pct + '%</span></div>';
    }).join('');
  }

  function showQuizCard() {
    var box = el('quiz-play');
    if (!box || !quiz) return;
    if (quiz.index >= quiz.queue.length) { finishQuiz(); return; }
    var card = quiz.queue[quiz.index];
    box.style.display = 'block';
    box.innerHTML =
      '<p style="color:var(--muted);font-size:13.5px;">Card ' + (quiz.index + 1) + ' of ' + quiz.queue.length + ' &nbsp;·&nbsp; Correct so far: ' + quiz.correct + '</p>' +
      '<div class="flash-card" id="flash-card" role="button" tabindex="0"><span class="q-label">Tap the card to see the answer</span>' +
      '<div class="q-text">' + window.CAMPUS_OS.store.esc(card.front) + '</div>' +
      '<div class="a-text" id="flash-answer" style="display:none;">' + window.CAMPUS_OS.store.esc(card.back) + '</div></div>' +
      '<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">' +
      '<button class="btn btn-primary" type="button" id="quiz-got" disabled>I got it right</button>' +
      '<button class="btn btn-outline" type="button" id="quiz-missed" disabled>I missed it</button></div>';
    var fc = el('flash-card');
    var reveal = function () {
      var a = el('flash-answer');
      if (a) a.style.display = 'block';
      var g = el('quiz-got'), m = el('quiz-missed');
      if (g) g.disabled = false;
      if (m) m.disabled = false;
    };
    if (fc) {
      fc.addEventListener('click', reveal);
      fc.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
    }
    var got = el('quiz-got'), missed = el('quiz-missed');
    if (got) got.addEventListener('click', function () { quiz.correct++; quiz.index++; showQuizCard(); });
    if (missed) missed.addEventListener('click', function () { quiz.missed.push(card); quiz.index++; showQuizCard(); });
  }

  function finishQuiz() {
    var total = quiz.queue.length;
    store.update(function (d) {
      d.quizResults.unshift({ id: store.uid(), date: new Date().toISOString(), total: total, correct: quiz.correct, missed: quiz.missed.length });
      d.quizResults = d.quizResults.slice(0, 20);
    });
    var box = el('quiz-play');
    var missed = quiz.missed;
    var pct = total ? Math.round(quiz.correct / total * 100) : 0;
    if (box) {
      box.innerHTML = '<div class="card" style="text-align:center;"><h3>Quiz finished</h3>' +
        '<p style="font-size:28px;font-weight:750;margin:6px 0;">' + quiz.correct + ' / ' + total + ' correct · ' + pct + '%</p>' +
        '<p style="color:var(--muted);">' + (missed.length ? missed.length + ' card(s) missed. Retry only those, and your score will improve.' : 'Perfect — you got every card right.') + '</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
        (missed.length ? '<button class="btn btn-primary" type="button" id="quiz-retry">Retry missed cards</button>' : '') +
        '<button class="btn btn-outline" type="button" id="quiz-again">Quiz again (all cards)</button></div></div>';
      var rt = el('quiz-retry');
      if (rt) rt.addEventListener('click', function () { startQuiz(missed); });
      var ag = el('quiz-again');
      if (ag) ag.addEventListener('click', function () { startQuiz(null); });
    }
    renderResults();
  }

  function startQuiz(cards) {
    var data = store.load();
    var pool = cards && cards.length ? cards.slice() : data.cards.slice();
    if (!pool.length) { ui.toast('Add at least one flashcard first.', 'err'); return; }
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    quiz = { queue: pool, index: 0, correct: 0, missed: [] };
    showQuizCard();
    var box = el('quiz-play');
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function init() {
    renderCards();
    renderResults();
    var form = el('form-card');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var front = el('card-front').value.trim();
      var back = el('card-back').value.trim();
      if (!front || !back) { ui.toast('Write both the question and the answer.', 'err'); return; }
      store.update(function (d) { d.cards.push({ id: store.uid(), front: front, back: back, createdAt: new Date().toISOString() }); });
      form.reset();
      ui.toast('Flashcard added.', 'ok');
      renderCards();
    });
    var start = el('quiz-start');
    if (start) start.addEventListener('click', function () { startQuiz(null); });
    var fromNotes = el('cards-from-notes');
    if (fromNotes) fromNotes.addEventListener('click', function () {
      var data = store.load();
      var made = 0;
      store.update(function (d) {
        data.notes.forEach(function (n) {
          (n.chapters || []).forEach(function (ch) {
            d.cards.push({ id: store.uid(), front: 'What do you know about: ' + ch.title + '?', back: 'Write your answer from the note "' + n.title + '", then check the note to see if you were right.', createdAt: new Date().toISOString() });
            made++;
          });
        });
      });
      if (made) { ui.toast(made + ' card(s) made from your chapter names.', 'ok'); renderCards(); }
      else ui.toast('No chapters found in your notes yet. Add a note with chapters first.', 'err');
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
