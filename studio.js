/* ============================================================
   studio.js — the interaction layer shared by every page.
   Everything here is additive and progressive: the site works
   without it, and it backs off for touch screens, reduced motion
   and keyboard users.
     · nav that hides on scroll down, returns on scroll up
     · scroll progress hairline
     · command palette (Ctrl/⌘ + K, or "/")
     · live Dubai clock in the footer
     · skip link, lazy images, safe external links
   ============================================================ */
(function () {
  'use strict';
  if (window.__rkStudio) return;
  window.__rkStudio = true;

  var root = document.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  function qsa(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function mailLink() { return document.querySelector('a[href^="mailto:"]'); }

  /* ---------- accessibility + hygiene ---------- */
  function hygiene() {
    var main = document.querySelector('main, .page, #main, .hero');
    if (main && !document.querySelector('.st-skip')) {
      if (!main.id) main.id = 'content';
      var skip = el('a', 'st-skip', 'Skip to content');
      skip.href = '#' + main.id;
      document.body.insertBefore(skip, document.body.firstChild);
    }
    qsa('a[target="_blank"]').forEach(function (a) {
      var rel = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
      if (rel.indexOf('noopener') < 0) rel.push('noopener');
      a.setAttribute('rel', rel.join(' '));
      if (!a.getAttribute('aria-label') && a.title && !a.textContent.trim()) a.setAttribute('aria-label', a.title);
    });
    // images far below the fold load lazily; quality and size are untouched
    var fold = window.innerHeight * 1.5;
    qsa('img:not([loading])').forEach(function (img) {
      if (img.getBoundingClientRect().top > fold) img.loading = 'lazy';
      if (!img.hasAttribute('decoding')) img.decoding = 'async';
    });
  }

  /* ---------- scroll: progress + smart nav ---------- */
  function scrollLayer() {
    var nav = document.querySelector('body > nav') || document.querySelector('nav');
    var bar = null;
    if (!document.querySelector('.prog')) {
      bar = el('div', 'st-progress');
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    var lastY = window.scrollY, ticking = false;
    function menuOpen() {
      return document.body.classList.contains('nav-open') || document.body.classList.contains('menu-open') ||
        !!(nav && nav.querySelector('.open, [aria-expanded="true"]'));
    }
    function update() {
      ticking = false;
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      if (nav) {
        nav.classList.toggle('st-scrolled', y > 24);
        if (!menuOpen() && !root.classList.contains('st-pal-open') && y > 240 && y > lastY + 4) nav.classList.add('st-hide');
        else if (y < lastY - 4 || y < 240 || menuOpen()) nav.classList.remove('st-hide');
      }
      lastY = y;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    if (nav) nav.addEventListener('focusin', function () { nav.classList.remove('st-hide'); });
    update();
  }

  /* ---------- grouped menu items ---------- */
  function menuGroups() {
    var groups = qsa('body > nav .nm');
    if (!groups.length) return;
    function isBar(g) { return getComputedStyle(g.querySelector('.nm-sub')).position === 'absolute'; }
    function set(g, open) {
      g.classList.toggle('open', open);
      g.querySelector('.nm-btn').setAttribute('aria-expanded', String(open));
    }
    function closeAll(except) { groups.forEach(function (g) { if (g !== except) set(g, false); }); }
    groups.forEach(function (g) {
      var btn = g.querySelector('.nm-btn'), timer = 0, mouse = false;
      btn.addEventListener('click', function () {
        // hovering already opened it for a mouse, so a click keeps it open; touch and keyboard toggle
        var open = (mouse && isBar(g)) || !g.classList.contains('open');
        mouse = false;
        closeAll(g);
        set(g, open);
      });
      btn.addEventListener('pointerdown', function (e) { mouse = e.pointerType === 'mouse'; });
      g.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !isBar(g)) return;
        clearTimeout(timer);
        closeAll(g);
        set(g, true);
      });
      g.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse' || !isBar(g)) return;
        timer = setTimeout(function () { set(g, false); }, 160);
      });
      g.addEventListener('focusout', function (e) {
        if (isBar(g) && e.relatedTarget && !g.contains(e.relatedTarget)) set(g, false);
      });
      g.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !g.classList.contains('open')) return;
        if (g.contains(document.activeElement)) btn.focus();
        set(g, false);
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nm')) closeAll();
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) closeAll(); });
  }

  /* ---------- editorial eyebrow above each page title ---------- */
  var EYEBROW = {
    'about.html': ['01', 'Who I am'],
    'skills.html': ['02', 'What I do'],
    'experience.html': ['03', 'Where I have worked'],
    'portfolio.html': ['04', 'Selected work'],
    'photography.html': ['05', 'Through the lens'],
    'channel.html': ['06', 'Content'],
    'blog.html': ['07', 'Journal']
  };
  function eyebrow() {
    var here = location.pathname.split('/').pop() || 'index.html';
    var e = EYEBROW[here];
    if (!e) return;
    var h = document.querySelector('.page-title, .portfolio-hero h1, .portfolio-page h1');
    if (!h || (h.previousElementSibling && /label|eyebrow|kicker/.test(h.previousElementSibling.className))) return;
    var p = el('p', 'st-eyebrow', '<span class="st-eb-n">' + e[0] + '</span><span class="st-eb-line"></span><span>' + e[1] + '</span>');
    p.setAttribute('aria-hidden', 'true');
    // in a flex row (portfolio heading row) the eyebrow goes above the row, not beside the title
    var anchor = h;
    var pd = getComputedStyle(h.parentNode);
    if (pd.display.indexOf('flex') > -1 && pd.flexDirection.indexOf('column') < 0) anchor = h.parentNode;
    var ac = getComputedStyle(anchor.parentNode);
    if (ac.textAlign === 'center' || getComputedStyle(anchor).textAlign === 'center' || pd.justifyContent === 'center' || ac.alignItems === 'center') p.classList.add('center');
    anchor.parentNode.insertBefore(p, anchor);
  }

  /* ---------- command palette ---------- */
  var PAGES = [
    ['Home', 'index.html', 'Start here'],
    ['About', 'about.html', 'Who I am'],
    ['Contact', 'about.html#contact', 'Email, socials, availability'],
    ['Skills & certifications', 'skills.html', 'What I do'],
    ['Experience', 'experience.html', 'Where I have worked'],
    ['Portfolio', 'portfolio.html', 'Video, photo, gear'],
    ['Photography', 'photography.html', 'Albums from Nepal to Europe'],
    ['Channels', 'youtube.html', 'YouTube, TikTok, Instagram'],
    ['Nepal History Channel', 'channel.html', 'History & mythology shorts'],
    ['Live Sports', 'sports.html', 'Scores and fixtures'],
    ['Blog', 'blog.html', 'Stories and notes'],
    ['3 Months in Dubai', '3-months-in-dubai.html', 'Blog post'],
    ['Countdown', 'countdown.html', 'Locked']
  ];
  var LINKS = [
    ['YouTube', 'https://www.youtube.com/@RiteshKatwal'],
    ['Instagram', 'https://www.instagram.com/riteshhrk/'],
    ['LinkedIn', 'https://www.linkedin.com/in/riteshkatwal/'],
    ['Facebook', 'https://www.facebook.com/profile.php?id=100063894348763']
  ];
  var ICON = {
    page: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    act: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>'
  };

  function palette() {
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    var wrap = el('div', 'st-pal');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Quick navigation');
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="st-pal-back" data-close></div>' +
      '<div class="st-pal-box">' +
        '<div class="st-pal-head"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input class="st-pal-in" type="text" placeholder="Search pages, links, actions…" aria-label="Search" aria-controls="st-pal-list" autocomplete="off" spellcheck="false">' +
        '<kbd>esc</kbd></div>' +
        '<ul class="st-pal-list" id="st-pal-list" role="listbox"></ul>' +
        '<div class="st-pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span class="st-pal-brand">Ritesh<b>.</b>Katuwal</span></div>' +
      '</div>';
    document.body.appendChild(wrap);
    var input = wrap.querySelector('.st-pal-in');
    var list = wrap.querySelector('.st-pal-list');
    var items = [], active = 0, lastFocus = null;

    function actions() {
      var here = location.pathname.split('/').pop() || 'index.html';
      var out = [];
      PAGES.forEach(function (p) {
        out.push({ g: 'Pages', t: p[0], s: here === p[1] ? 'You are here' : p[2], i: ICON.page, run: function () { location.href = p[1]; } });
      });
      var m = mailLink();
      if (m && navigator.clipboard) {
        out.push({ g: 'Actions', t: 'Copy email address', s: 'To clipboard', i: ICON.act, run: function () {
          navigator.clipboard.writeText(m.href.replace(/^mailto:/, '').split('?')[0]).then(function () { toast('Email copied'); });
        } });
      }
      out.push({ g: 'Actions', t: 'Switch light / dark', s: 'Theme', i: ICON.act, run: function () {
        var b = document.getElementById('themeToggle');
        if (b) b.click();
      } });
      out.push({ g: 'Actions', t: 'Back to top', s: '', i: ICON.act, run: function () { window.scrollTo({ top: 0, behavior: mqReduce.matches ? 'auto' : 'smooth' }); } });
      LINKS.forEach(function (l) {
        out.push({ g: 'Elsewhere', t: l[0], s: l[1].replace(/^https:\/\/(www\.)?/, ''), i: ICON.link, run: function () { window.open(l[1], '_blank', 'noopener'); } });
      });
      return out;
    }

    function render(q) {
      q = (q || '').toLowerCase().trim();
      items = actions().filter(function (a) {
        return !q || (a.t + ' ' + a.s + ' ' + a.g).toLowerCase().indexOf(q) > -1;
      });
      active = 0;
      var html = '', g = '';
      items.forEach(function (a, n) {
        if (a.g !== g) { g = a.g; html += '<li class="st-pal-g" role="presentation">' + g + '</li>'; }
        html += '<li class="st-pal-it" role="option" data-n="' + n + '" id="st-opt-' + n + '"><span class="st-pal-ic">' + a.i + '</span><span class="st-pal-t">' + a.t + '</span><span class="st-pal-s">' + a.s + '</span></li>';
      });
      if (!items.length) html = '<li class="st-pal-empty">Nothing matches “' + q.replace(/[<>&"]/g, '') + '”</li>';
      list.innerHTML = html;
      mark();
    }
    function mark() {
      qsa('.st-pal-it', list).forEach(function (li) {
        var on = +li.dataset.n === active;
        li.classList.toggle('on', on);
        li.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
      });
    }
    function open() {
      if (!wrap.hidden) return;
      lastFocus = document.activeElement;
      wrap.hidden = false;
      input.value = '';
      render('');
      root.classList.add('st-pal-open');
      requestAnimationFrame(function () { wrap.classList.add('on'); input.focus(); });
    }
    function close() {
      if (wrap.hidden) return;
      wrap.classList.remove('on');
      root.classList.remove('st-pal-open');
      setTimeout(function () { wrap.hidden = true; }, 200);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function run(n) {
      var a = items[n];
      if (!a) return;
      close();
      setTimeout(a.run, 60);
    }
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); }
    });
    list.addEventListener('mousemove', function (e) {
      var li = e.target.closest && e.target.closest('.st-pal-it');
      if (li && +li.dataset.n !== active) { active = +li.dataset.n; mark(); }
    });
    list.addEventListener('click', function (e) {
      var li = e.target.closest && e.target.closest('.st-pal-it');
      if (li) run(+li.dataset.n);
    });
    wrap.addEventListener('click', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-close')) close(); });
    document.addEventListener('keydown', function (e) {
      var t = e.target || {};
      var typing = /^(input|textarea|select)$/i.test(t.tagName || '') || t.isContentEditable;
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); wrap.hidden ? open() : close(); }
      else if (e.key === '/' && !typing && wrap.hidden) { e.preventDefault(); open(); }
    });

    // a small search chip in the nav (desktop)
    var nav = document.querySelector('body > nav') || document.querySelector('nav');
    if (nav && !nav.querySelector('.st-kbd')) {
      var chip = el('button', 'st-kbd', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>' + (isMac ? '⌘' : 'Ctrl') + ' K</span>');
      chip.type = 'button';
      chip.setAttribute('aria-label', 'Open quick navigation');
      chip.addEventListener('click', open);
      var links = nav.querySelector('.nav-links, .nlinks, .links');
      if (links && links.parentNode) links.parentNode.insertBefore(chip, links.nextSibling);
      else nav.appendChild(chip);
    }
    window.rkPalette = { open: open, close: close };
  }

  function toast(msg) {
    var t = el('div', 'st-toast');
    t.textContent = msg;
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('on'); });
    setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 400); }, 1800);
  }

  /* ---------- footer: live Dubai time ---------- */
  function footer() {
    qsa('[data-st-clock]').forEach(function (c) {
      var fmt;
      try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }); }
      catch (e) { return; }
      function tick() { c.textContent = fmt.format(new Date()); }
      tick();
      setInterval(tick, 15000);
    });
    qsa('[data-st-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
  }

  function signature() {
    try {
      console.log('%cRitesh.Katuwal', 'font:800 28px system-ui;color:#46dcff');
      console.log('%cLooking under the hood? Press / or Ctrl+K anywhere to jump around.', 'color:#8a93a8;font:13px system-ui');
    } catch (e) {}
  }

  ready(function () {
    root.classList.add('st-ready');
    hygiene();
    scrollLayer();
    menuGroups();
    palette();
    signature();
  });
})();

/* ---------- smooth wheel scrolling on the inner pages (home sets up its own) ----------
   Mouse and trackpad only: phones already scroll smoothly by themselves. */
(function () {
  if (window.Lenis || /countdown/.test(location.pathname)) return;
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches ||
      window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var s = document.createElement('script');
  s.src = 'lenis.min.js?v=1.3.32';
  s.onload = function () {
    var lenis = new window.Lenis({
      lerp: .1,
      autoRaf: true,
      allowNestedScroll: true, // chat, search and match panels keep their own scroll
      virtualScroll: function () { return getComputedStyle(document.body).overflowY !== 'hidden'; } // photo viewer open
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || a.closest('.portfolio-page,.gallery-page')) return;
      var id = a.getAttribute('href').slice(1), to = id && document.getElementById(id);
      if (!to || a.classList.contains('st-skip')) return;
      e.preventDefault();
      history.pushState(null, '', '#' + id);
      lenis.scrollTo(to);
    });
  };
  document.head.appendChild(s);
})();

/* the menu measures its own width, so let it measure again once Figtree is in */
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(function () { window.dispatchEvent(new Event('resize')); });
}
