/* AI Campus OS — js/notes.js
   Notes and syllabus PDFs — the user's own files only.
   - A PDF is read on this device with pdf.js (loaded from a CDN).
     If the library cannot load (no internet), the file is still saved
     and the user adds chapter names by hand. Nothing is faked.
   - Chapters are detected from the real text (lines starting with
     Chapter / Unit / Module, or numbered headings). The user can
     edit the list — the detected list is a starting point, not a fact.
   - The extracted text is what the Tutor and Flashcards use. */

(function () {
  var store = window.CAMPUS_OS.store;
  var ui = window.CAMPUS_OS.ui;
  var PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var pdfjsLoaded = false;

  function el(id) { return document.getElementById(id); }

  function loadPdfJs() {
    if (pdfjsLoaded) return Promise.resolve(true);
    if (window.pdfjsLib) { pdfjsLoaded = true; return Promise.resolve(true); }
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = PDFJS_URL;
      s.onload = function () { pdfjsLoaded = true; resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
      setTimeout(function () { resolve(!!window.pdfjsLib); }, 8000);
    });
  }

  function detectChapters(text) {
    var chapters = [];
    var seen = {};
    var lines = text.split(/\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line.length < 3 || line.length > 90) continue;
      if (/^(chapter|unit|module|part)\s+\d+/i.test(line) || /^\d+(\.\d+)?\s+[A-Z][A-Za-z ,&'’\-()]{3,60}$/.test(line)) {
        var key = line.toLowerCase();
        if (!seen[key]) { seen[key] = true; chapters.push({ title: line, text: '' }); }
      }
      if (chapters.length >= 40) break;
    }
    return chapters;
  }

  function extractPdfText(file) {
    return loadPdfJs().then(function (ok) {
      if (!ok || !window.pdfjsLib) return { text: '', chapters: [], read: false };
      return file.arrayBuffer().then(function (buf) {
        return window.pdfjsLib.getDocument({ data: buf }).promise.then(function (pdf) {
          var pages = [];
          var maxPages = Math.min(pdf.numPages, 12);
          var chain = Promise.resolve();
          for (var p = 1; p <= maxPages; p++) {
            (function (pageNo) {
              chain = chain.then(function () {
                return pdf.getPage(pageNo).then(function (page) {
                  return page.getTextContent().then(function (tc) {
                    pages.push(tc.items.map(function (it) { return it.str; }).join(' '));
                  });
                });
              });
            })(p);
          }
          return chain.then(function () {
            var text = pages.join('\n').slice(0, 60000);
            return { text: text, chapters: detectChapters(text), read: true, pages: pdf.numPages };
          });
        });
      }).catch(function () { return { text: '', chapters: [], read: false }; });
    });
  }

  function chapterChips(note) {
    if (!note.chapters || !note.chapters.length) return '<small>No chapters listed yet — add them below.</small>';
    return note.chapters.map(function (c) {
      return '<span class="chapter-chip">' + window.CAMPUS_OS.store.esc(c.title) + '</span>';
    }).join('');
  }

  function render() {
    var data = store.load();
    var box = el('note-list');
    if (!box) return;
    if (!data.notes.length) {
      box.innerHTML = ui.emptyState({
        art: 'notes',
icon: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
        title: 'No notes yet',
        text: 'Upload your own notes or syllabus PDF, or write a note by hand. Your notes stay on this device. The Tutor and Flashcards will use only these notes.',
        ctaLabel: 'Upload a PDF', ctaId: 'empty-upload'
      });
      var b = el('empty-upload');
      if (b) b.addEventListener('click', function () { el('pdf-file').click(); });
      return;
    }
    box.innerHTML = data.notes.map(function (n) {
      return '<div class="item anim-fade-up" style="flex-direction:column;align-items:stretch;"><div style="display:flex;gap:12px;align-items:flex-start;"><div class="ico">N</div><div class="body">' +
        '<div class="title">' + window.CAMPUS_OS.store.esc(n.title) + '</div>' +
        '<div class="meta">' + window.CAMPUS_OS.store.esc(n.source === 'pdf' ? 'PDF · ' + (n.fileName || '') : 'Written note') +
        (n.pages ? ' · ' + n.pages + ' pages in file' : '') + ' · Added ' + ui.fmtDateTime(n.createdAt) + '</div></div>' +
        '<button class="btn btn-sm btn-danger-soft" type="button" data-del="' + n.id + '">Delete</button></div>' +
        '<div style="margin-top:10px;">' + chapterChips(n) + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
        '<a class="btn btn-sm btn-outline" href="tutor.html">Ask the Tutor</a>' +
        '<a class="btn btn-sm btn-outline" href="quiz.html">Make flashcards</a></div></div>';
    }).join('');
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        store.update(function (d) { d.notes = d.notes.filter(function (x) { return x.id !== b.getAttribute('data-del'); }); });
        ui.toast('Note deleted.');
        render();
      });
    });
  }

  function init() {
    render();
    var drop = el('pdf-drop');
    var input = el('pdf-file');
    if (drop && input) {
      drop.addEventListener('click', function () { input.click(); });
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('drag'); });
      drop.addEventListener('dragleave', function () { drop.classList.remove('drag'); });
      drop.addEventListener('drop', function (e) {
        e.preventDefault(); drop.classList.remove('drag');
        if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
      });
      input.addEventListener('change', function () { if (input.files.length) handleFile(input.files[0]); });
    }
    var form = el('form-note');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = el('note-title').value.trim();
      var text = el('note-text').value.trim();
      if (!title) { ui.toast('Please write a title for the note.', 'err'); return; }
      var chapters = text.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l.length > 2 && l.length < 90; }).slice(0, 20).map(function (l) { return { title: l, text: '' }; });
      store.update(function (d) {
        d.notes.push({ id: store.uid(), title: title, source: 'text', fileName: '', size: 0, text: text, chapters: chapters, createdAt: new Date().toISOString() });
      });
      form.reset();
      ui.toast('Note saved.', 'ok');
      render();
    });
  }

  function handleFile(file) {
    if (!file) return;
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      ui.toast('Please choose a PDF file.', 'err');
      return;
    }
    var status = el('pdf-status');
    if (status) { status.style.display = 'block'; status.className = 'alert info'; status.innerHTML = '<b>Reading your PDF…</b> This happens on your device. Large files take a few seconds.'; }
    extractPdfText(file).then(function (out) {
      var title = file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ');
      store.update(function (d) {
        d.notes.push({
          id: store.uid(), title: title, source: 'pdf', fileName: file.name,
          size: file.size, text: out.text || '', chapters: out.chapters || [],
          pages: out.pages || null, createdAt: new Date().toISOString()
        });
      });
      if (status) {
        if (out.read) {
          status.className = 'alert ok';
          status.innerHTML = '<b>PDF added.</b> ' + (out.chapters.length ? 'We found ' + out.chapters.length + ' chapter headings in the text. Check them below and edit if needed.' : 'We could not find clear chapter headings in the text, so no chapters were listed. You can add chapter names by hand in a written note.');
        } else {
          status.className = 'alert warn';
          status.innerHTML = '<b>Note saved, but the text could not be read.</b> The PDF reader needs internet the first time. Add chapter names by hand, or try again when you are online.';
        }
      }
      ui.toast('PDF added.', 'ok');
      render();
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
