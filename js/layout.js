/* AI Campus OS — js/layout.js
   One job: the shared top bar, bottom navigation and login badge
   on every page. Pages declare data-page and data-guide; this file
   fills the rest so no page repeats the same header code. */

(function () {
  var NAV = [
    { href: 'dashboard.html', label: 'Home', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>' },
    { href: 'notices.html', label: 'Notices', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>' },
    { href: 'notes.html', label: 'Notes', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>' },
    { href: 'plan.html', label: 'Plan', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' },
    { href: 'tutor.html', label: 'Tutor', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-2.9-.4-4.1-1L3 20l1-5.4A8.5 8.5 0 1 1 21 11.5z"/></svg>' },
    { href: 'settings.html', label: 'Settings', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.55 1H21a2 2 0 1 1 0 4h-.09c-.69 0-1.31.4-1.51 1z"/></svg>' }
  ];

  function logoSVG(size) {
    return '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M22 9v5"/></svg>';
  }

  function mount() {
    var body = document.body;
    // Soft aurora background (fixed, behind everything, transform/opacity only).
    if (!document.querySelector('.aurora')) {
      var aur = document.createElement('div');
      aur.className = 'aurora';
      aur.setAttribute('aria-hidden', 'true');
      aur.innerHTML = '<i class="a1"></i><i class="a2"></i><i class="a3"></i>';
      body.insertBefore(aur, body.firstChild);
    }
    var page = body.getAttribute('data-page') || '';
    var isWelcome = page === 'welcome';

    // Top bar
    var top = document.createElement('header');
    top.className = 'topbar';
    var session = window.CAMPUS_OS.api.getSession();
    var badge;
    if (session && session.user && session.user.email) {
      badge = '<span class="pill"><span class="dot"></span><span class="pill-email">' + window.CAMPUS_OS.store.esc(session.user.email) + '</span></span>';
    } else {
      badge = '<a class="pill guest" href="' + (isWelcome ? 'pages/auth.html' : 'auth.html') + '"><span class="dot"></span>Guest<span class="pill-long"> — data on this device</span></a>';
    }
    var homeHref = isWelcome ? 'index.html' : '../index.html';
    var prefix = isWelcome ? 'pages/' : '';
    var topnav = '';
    if (!isWelcome && page !== 'auth') {
      topnav = '<nav class="topnav" aria-label="Main navigation">' + NAV.map(function (item) {
        var active = page === item.href.replace('.html', '') ? ' class="active"' : '';
        return '<a href="' + prefix + item.href + '"' + active + '>' + item.label + '</a>';
      }).join('') + '</nav>';
    }
    top.innerHTML = '<div class="topbar-inner">' +
      '<a class="brand" href="' + homeHref + '"><span class="brand-mark">' + logoSVG(21) + '</span><span>AI Campus OS<small>For students of India</small></span></a>' +
      '<span class="topbar-spacer"></span>' + topnav + badge + '</div>';
    body.insertBefore(top, body.firstChild);

    // Bottom nav (not on welcome / auth — those are entry screens)
    if (!isWelcome && page !== 'auth') {
      var nav = document.createElement('nav');
      nav.className = 'bottomnav';
      nav.setAttribute('aria-label', 'Main navigation');
      var inner = '<div class="bottomnav-inner">';
      NAV.forEach(function (item) {
        var active = page === item.href.replace('.html', '') ? ' active' : '';
        inner += '<a class="nav-item' + active + '" href="' + item.href + '">' + item.icon + '<span>' + item.label + '</span></a>';
      });
      nav.innerHTML = inner + '</div>';
      body.appendChild(nav);
    }
  }

  // A small "what to do here" guide bar, placed at the top of <main>.
  function guideBar(text) {
    if (!text) return;
    var main = document.querySelector('main.wrap, main');
    if (!main) return;
    var bar = document.createElement('div');
    bar.className = 'guide anim-fade-up';
    bar.innerHTML = '<span class="g-ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg></span><span><b>What to do here:</b> ' + text + '</span>';
    main.insertBefore(bar, main.firstChild);
  }

  function initLayout() {
    mount();
    guideBar(document.body.getAttribute('data-guide') || '');
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', initLayout); } else { initLayout(); }

  window.CAMPUS_OS.layout = { mount: mount, guideBar: guideBar, logoSVG: logoSVG, NAV: NAV };
})();
