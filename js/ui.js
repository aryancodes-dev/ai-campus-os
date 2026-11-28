/* AI Campus OS — js/ui.js
   One job: small shared UI helpers — toasts, empty states, dates. */

(function () {
  function toast(msg, type) {
    var wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s ease'; }, 3200);
    setTimeout(function () { el.remove(); }, 3600);
  }

  var ART = { notices: 'empty-notices.svg', notes: 'empty-notes.svg', plan: 'empty-plan.svg', pyq: 'empty-pyq.svg', tutor: 'empty-tutor.svg', quiz: 'empty-quiz.svg', assignments: 'empty-assignments.svg', attendance: 'empty-attendance.svg' };

  function emptyState(opts) {
    // opts: { icon (svg string), art (key into ART above), title, text, ctaLabel, ctaHref or ctaOnClick, note }
    var artHtml = '';
    if (opts.art && ART[opts.art]) {
      artHtml = '<img class="empty-art" src="../assets/illustrations/' + ART[opts.art] + '" alt="" loading="lazy" decoding="async">';
    }
    var cta = '';
    if (opts.ctaLabel && opts.ctaHref) {
      cta = '<a class="btn btn-primary" href="' + opts.ctaHref + '">' + opts.ctaLabel + '</a>';
    } else if (opts.ctaLabel && opts.ctaId) {
      cta = '<button class="btn btn-primary" type="button" id="' + opts.ctaId + '">' + opts.ctaLabel + '</button>';
    }
    return '<div class="empty anim-fade-up">' +
      artHtml +
      (artHtml ? '' : '<div class="e-ico">' + (opts.icon || '') + '</div>') +
      '<h3>' + opts.title + '</h3>' +
      '<p>' + opts.text + '</p>' + cta +
      (opts.note ? '<p style="margin-top:14px;font-size:13px;">' + opts.note + '</p>' : '') +
      '</div>';
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function fmtDateTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' +
      d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }

  function showAlert(box, type, html) {
    if (!box) return;
    box.className = 'alert ' + type;
    box.innerHTML = html;
    box.style.display = 'block';
  }

  function hideAlert(box) {
    if (!box) return;
    box.style.display = 'none';
    box.innerHTML = '';
  }

  function setBusy(btn, busy, label) {
    if (!btn) return;
    btn.disabled = !!busy;
    if (busy) {
      btn.dataset.label = btn.innerHTML;
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> ' + (label || 'Please wait…');
    } else if (btn.dataset.label) {
      btn.innerHTML = btn.dataset.label;
    }
  }

  window.CAMPUS_OS.ui = {
    toast: toast,
    emptyState: emptyState,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    showAlert: showAlert,
    hideAlert: hideAlert,
    setBusy: setBusy
  };
})();
