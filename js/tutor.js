/* AI Campus OS — js/tutor.js
   Built-in Tutor. It answers ONLY from the user's own notes.
   - It searches the words in your notes and shows the matching part.
   - If nothing in your notes matches, it says honestly:
     "I don't know — this is not in your notes yet."
   - It never invents an answer and never uses the internet to guess.
   - Labelled clearly on the screen as the built-in tutor. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;

  function el(id) { return document.getElementById(id); }

  var STOP = ['what', 'whats', 'what\'s', 'how', 'why', 'when', 'where', 'which', 'who', 'whom', 'is', 'are', 'was', 'were', 'the', 'a', 'an', 'and', 'or', 'of', 'in', 'on', 'to', 'for', 'with', 'by', 'from', 'about', 'explain', 'tell', 'me', 'please', 'define', 'meaning', 'means', 'give', 'example', 'notes', 'chapter'];

  function words(s) {
    return (s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && STOP.indexOf(w) === -1; });
  }

  function scoreText(queryWords, text) {
    var hay = ' ' + (text || '').toLowerCase() + ' ';
    var score = 0;
    queryWords.forEach(function (w) {
      var re = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
      var hits = hay.match(re);
      if (hits) score += hits.length;
    });
    return score;
  }

  function answer(question) {
    var data = store.load();
    var qWords = words(question);
    if (!data.notes.length) {
      return { found: false, text: 'You have no notes yet. Add your notes first — on the Notes page — and then ask me. I can only answer from your own notes.' };
    }
    if (!qWords.length) {
      return { found: false, text: 'Please ask with a few clear words, for example: "What is 2\'s complement?"' };
    }
    var best = null, bestScore = 0, bestSource = '';
    data.notes.forEach(function (note) {
      // Check whole note text first.
      var s = scoreText(qWords, note.text || '');
      if (s > bestScore) { bestScore = s; best = (note.text || '').slice(0, 900); bestSource = note.title; }
      // Then each chapter.
      (note.chapters || []).forEach(function (ch) {
        var cs = scoreText(qWords, ch.title + ' ' + (ch.text || ''));
        if (cs > bestScore) { bestScore = cs; best = 'Chapter: ' + ch.title + (ch.text ? '\n' + ch.text.slice(0, 800) : ''); bestSource = note.title; }
        var ts = scoreText(qWords, ch.title);
        if (ts > bestScore) { bestScore = ts; best = 'Chapter: ' + ch.title + '\nThis chapter is in your note "' + note.title + '". The note text does not have more detail about it yet — open the note and add a few lines, and I can explain it better.'; bestSource = note.title; }
      });
    });
    if (!best || bestScore === 0) {
      return { found: false, text: 'I don\'t know — this is not in your notes yet.\n\nI only answer from the notes you added. Add a note about this topic first (Notes page), then ask me again.' };
    }
    return { found: true, text: best, source: bestSource };
  }

  function init() {
    var data = store.load();
    var count = el('tutor-note-count');
    if (count) count.textContent = data.notes.length ? data.notes.length + ' note(s) added — I can answer from these.' : 'No notes added yet — add notes first, then ask me.';
    var form = el('form-tutor');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = el('tutor-q').value.trim();
      var box = el('tutor-answer-box');
      if (!q) { ui.toast('Please write your question first.', 'err'); return; }
      var res = answer(q);
      if (box) {
        box.style.display = 'block';
        box.innerHTML = '<b>Your question:</b> ' + window.CAMPUS_OS.store.esc(q) +
          '<div class="tutor-answer">' + window.CAMPUS_OS.store.esc(res.text) +
          (res.source ? '<div class="src">From your note: ' + window.CAMPUS_OS.store.esc(res.source) + '</div>' : '') + '</div>' +
          (res.found ? '' : '<p style="margin-top:12px;"><a class="btn btn-outline btn-sm" href="notes.html">Go to Notes and add this topic</a></p>');
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    var sugg = document.querySelectorAll('[data-ask]');
    sugg.forEach(function (b) {
      b.addEventListener('click', function () {
        var q = el('tutor-q');
        if (q) { q.value = b.getAttribute('data-ask'); q.focus(); }
      });
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
