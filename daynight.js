/* ============================================================
   daynight.js — the only theme switch on the site.
   A small lake scene drawn on a canvas in the top menu. One number
   runs it: p = 0 is day, 1 is night, sunset lies in between, so a
   click half way simply turns the sun around. The choice is kept in
   localStorage (rk_theme) and shared by every page and open tab.
   ============================================================ */
(function () {
  'use strict';
  if (window.__rkDayNight) return;
  window.__rkDayNight = true;

  var KEY = 'rk_theme', root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DURATION = 2300;               // ms for a full sunset or sunrise
  var W = 200, H = 93, HORIZON = 61; // scene units, scaled to the pill

  function stored() {
    try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  var theme = stored();
  function apply(t) {
    if (t === 'light') root.setAttribute('data-theme', 'light');
    else root.removeAttribute('data-theme');
  }
  apply(theme);

  /* ---------- small maths ---------- */
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ramp(a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  // colour at p along a list of [stop, '#rrggbb']
  function track(stops) {
    var s = stops.map(function (x) { return [x[0], hex(x[1])]; });
    return function (p, alpha) {
      var i = 0;
      while (i < s.length - 2 && p > s[i + 1][0]) i++;
      var t = clamp((p - s[i][0]) / (s[i + 1][0] - s[i][0])), a = s[i][1], b = s[i + 1][1];
      return 'rgba(' + Math.round(mix(a[0], b[0], t)) + ',' + Math.round(mix(a[1], b[1], t)) + ',' +
        Math.round(mix(a[2], b[2], t)) + ',' + (alpha == null ? 1 : alpha) + ')';
    };
  }
  var C = {
    skyTop: track([[0, '#6f8aa8'], [.2, '#77658a'], [.4, '#4d1836'], [.62, '#35102a'], [.82, '#130d1b'], [1, '#080a14']]),
    skyMid: track([[0, '#a3b7ca'], [.2, '#d18f8c'], [.4, '#c93a2b'], [.62, '#8c2522'], [.82, '#24131f'], [1, '#0e1120']]),
    skyLow: track([[0, '#e9ecec'], [.2, '#ffcf9c'], [.4, '#ffab3f'], [.62, '#e0641f'], [.82, '#46221f'], [1, '#1a1e33']]),
    seaTop: track([[0, '#a9bac7'], [.2, '#d99c80'], [.4, '#d9571f'], [.62, '#93341a'], [.82, '#241419'], [1, '#12162a']]),
    seaLow: track([[0, '#5f7a90'], [.2, '#6d4b5c'], [.4, '#5a1620'], [.62, '#34101a'], [.82, '#110b14'], [1, '#070812']]),
    hill: track([[0, '#5d7489'], [.2, '#6a4a5c'], [.4, '#5a1a22'], [.62, '#34101a'], [.82, '#120b13'], [1, '#05060d']]),
    sun: track([[0, '#ffffff'], [.2, '#fff0c4'], [.4, '#ffd35c'], [.62, '#ffb03a'], [1, '#ffb03a']]),
    moon: track([[0, '#ffd9a8'], [.72, '#ffd9a8'], [.95, '#ffffff'], [1, '#ffffff']]),
    cloud: track([[0, '#ffffff'], [.2, '#ffd9c4'], [.4, '#ff8a5c'], [.62, '#b0483a'], [1, '#2a1c2a']])
  };
  var STARS = [[22, 20, 1.1], [38, 38, .8], [52, 14, 1.2], [66, 30, .9], [80, 46, .8], [88, 18, 1.3], [102, 34, .9],
    [114, 12, 1], [122, 44, .8], [128, 24, 1.1], [30, 50, .7], [180, 22, .8], [60, 48, .7], [96, 52, .7]];

  var canvas, ctx, button;
  var p = theme === 'light' ? 0 : 1;
  var clock = 0, last = 0, raf = 0, idleUntil = 0, meteor = -1, hovering = false, onScreen = true;

  function size() {
    var r = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    var w = Math.round(button.offsetWidth * r), h = Math.round(button.offsetHeight * r);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    draw();
  }

  function glow(x, y, r, colorAt, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colorAt(a)); g.addColorStop(.45, colorAt(a * .35)); g.addColorStop(1, colorAt(0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // broken streaks of light on the water under the sun or moon
  function reflection(x, half, color, a) {
    if (a <= .01) return;
    for (var i = 0; i < 8; i++) {
      var y = HORIZON + 2.5 + i * 4, w = half * (1 - i * .07) * (.72 + .28 * Math.sin(clock * 2.4 + i * 1.9));
      var dx = Math.sin(clock * 1.7 + i * 1.3) * (1 + i * .35);
      ctx.fillStyle = color(p, a * (1 - i / 9));
      ctx.beginPath(); ctx.ellipse(x + dx, y, w, 1.05, 0, 0, 7); ctx.fill();
    }
  }

  function draw() {
    if (!ctx || !canvas.width) return;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    var g = ctx.createLinearGradient(0, 0, 0, HORIZON);
    g.addColorStop(0, C.skyTop(p)); g.addColorStop(.55, C.skyMid(p)); g.addColorStop(1, C.skyLow(p));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 1);

    var night = ramp(.76, 1, p), i;
    if (night > 0) {
      for (i = 0; i < STARS.length; i++) {
        var s = STARS[i];
        ctx.fillStyle = 'rgba(255,255,255,' + night * (.6 + .4 * Math.sin(clock * 2 + i * 2.1)) + ')';
        ctx.beginPath(); ctx.arc(s[0], s[1], s[2], 0, 7); ctx.fill();
      }
      if (meteor >= 0) {
        var mx = mix(118, 56, meteor), my = mix(8, 36, meteor), ma = Math.sin(Math.PI * meteor) * night;
        var mg = ctx.createLinearGradient(mx, my, mx + 24, my - 11);
        mg.addColorStop(0, 'rgba(255,255,255,' + ma + ')'); mg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = mg; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 24, my - 11); ctx.stroke();
      }
    }

    // sun: drifts to the middle, grows, sinks behind the water
    var sunX = mix(46, 98, ramp(0, .42, p)), sunR = mix(14, 20, ramp(.1, .4, p));
    var sunY = mix(33, 46, ramp(.05, .36, p)) + 42 * ramp(.3, .66, p);
    var sunA = 1 - ramp(.62, .7, p);
    // moon: comes up behind the right-hand hills
    var rise = ramp(.62, 1, p), moonX = mix(126, 154, rise), moonY = mix(84, 33, rise), moonR = 16;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, HORIZON); ctx.clip();
    if (sunA > 0) {
      glow(sunX, sunY, mix(44, 78, ramp(.1, .4, p)), function (a) { return C.sun(p, a); }, .75 * sunA);
      var rays = 1 - ramp(.06, .26, p);
      if (rays > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,' + rays + ')'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (i = 0; i < 8; i++) {
          var an = i * Math.PI / 4 + p * 3 + clock * .12, r1 = sunR + 5, r2 = sunR + 5 + 5.5 * rays;
          ctx.beginPath(); ctx.moveTo(sunX + Math.cos(an) * r1, sunY + Math.sin(an) * r1);
          ctx.lineTo(sunX + Math.cos(an) * r2, sunY + Math.sin(an) * r2); ctx.stroke();
        }
      }
      ctx.fillStyle = C.sun(p, sunA); ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 7); ctx.fill();
    }
    if (rise > 0) {
      glow(moonX, moonY, 46, function (a) { return C.moon(p, a); }, .34 * rise);
      // crescent = outer arc minus an offset circle, as one path (no dark disc over the sky)
      ctx.save(); ctx.translate(moonX, moonY); ctx.rotate(-.55);
      ctx.fillStyle = C.moon(p); ctx.beginPath();
      ctx.arc(0, 0, moonR, -1.18, 1.18, true);
      ctx.arc(9.5, 0, Math.sqrt(Math.pow(moonR * Math.cos(1.18) - 9.5, 2) + Math.pow(moonR * Math.sin(1.18), 2)),
        Math.atan2(moonR * Math.sin(1.18), moonR * Math.cos(1.18) - 9.5),
        Math.atan2(-moonR * Math.sin(1.18), moonR * Math.cos(1.18) - 9.5) + Math.PI * 2, false);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    var drift = p * 14 + Math.sin(clock * .25) * 2, ca = mix(.75, 0, ramp(.45, .85, p));
    if (ca > 0) {
      ctx.fillStyle = C.cloud(p, ca);
      [[112, 22, 26, 2.6], [128, 26, 18, 2], [158, 37, 24, 2.4], [30, 50, 22, 2.6], [82, 14, 14, 1.6], [60, 52, 16, 1.8]].forEach(function (c, n) {
        ctx.beginPath(); ctx.ellipse(c[0] + drift * (n % 2 ? 1 : .6), c[1], c[2], c[3], 0, 0, 7); ctx.fill();
      });
    }
    ctx.restore();

    // hills
    ctx.fillStyle = C.hill(p);
    ctx.beginPath(); ctx.moveTo(0, HORIZON + .5); ctx.lineTo(0, 55); ctx.quadraticCurveTo(16, 50, 30, 55);
    ctx.quadraticCurveTo(44, 53, 56, 58); ctx.lineTo(74, HORIZON + .5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(116, HORIZON + .5); ctx.quadraticCurveTo(136, 56, 150, 55); ctx.lineTo(168, 48);
    ctx.quadraticCurveTo(182, 53, 200, 55); ctx.lineTo(200, HORIZON + .5); ctx.fill();

    // water
    g = ctx.createLinearGradient(0, HORIZON, 0, H);
    g.addColorStop(0, C.seaTop(p)); g.addColorStop(1, C.seaLow(p));
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);
    reflection(sunX, sunR * .95, C.sun, .7 * (1 - ramp(.5, .72, p)));
    reflection(moonX, 12, C.moon, .6 * ramp(.7, .95, p));

    // glass: soft shade under the top edge, bright lip at the bottom
    g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(10,14,28,.34)'); g.addColorStop(.16, 'rgba(10,14,28,0)');
    g.addColorStop(.9, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.2)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- the loop only runs while something moves ---------- */
  function frame(now) {
    raf = 0;
    var dt = Math.min(48, last ? now - last : 16); last = now;
    clock += dt / 1000;
    var goal = theme === 'light' ? 0 : 1;
    if (p !== goal) {
      p = goal > p ? Math.min(1, p + dt / DURATION) : Math.max(0, p - dt / DURATION);
      if (p === 1) meteor = 0;
      idleUntil = now + 900;
    }
    if (meteor >= 0) { meteor += dt / 850; if (meteor >= 1) meteor = -1; }
    draw();
    if (p !== goal || meteor >= 0 || hovering || now < idleUntil) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function wake() { if (!raf && !calm.matches) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ---------- switching ---------- */
  function label() {
    button.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
    button.title = theme === 'dark' ? 'Switch to day' : 'Switch to night';
  }
  function settle(t) { // no show: other tab, back button, reduced motion
    theme = t; apply(t); label(); p = t === 'light' ? 0 : 1; meteor = -1; draw();
  }
  function dusk() {
    if (!document.body.animate) return;
    var d = document.createElement('div');
    d.className = 'dn-dusk'; d.setAttribute('aria-hidden', 'true');
    document.body.appendChild(d);
    var a = d.animate([{ opacity: 0 }, { opacity: .5, offset: .4 }, { opacity: 0 }], { duration: 1700, easing: 'ease-in-out' });
    a.onfinish = a.oncancel = function () { d.remove(); };
  }
  var turn = 0;
  function flip() {
    var next = theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, next); } catch (e) {}
    if (calm.matches) { settle(next); return; }
    theme = next; label(); wake();
    if (!document.startViewTransition || document.hidden) { apply(next); return; }
    var mine = ++turn;
    root.classList.add('dn-switch');
    var vt = document.startViewTransition(function () {
      Array.prototype.forEach.call(document.querySelectorAll('.dn-dusk'), function (d) { d.remove(); });
      apply(next); dusk();
    });
    vt.ready.catch(function () {});
    vt.finished.catch(function () {}).then(function () { if (mine === turn) root.classList.remove('dn-switch'); });
  }

  function build() {
    var nav = document.querySelector('body > nav') || document.querySelector('nav');
    if (!nav || document.getElementById('themeToggle')) return;
    button = document.createElement('button');
    button.type = 'button'; button.id = 'themeToggle'; button.className = 'dn';
    button.setAttribute('role', 'switch'); button.setAttribute('aria-label', 'Night mode');
    canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    button.appendChild(canvas); ctx = canvas.getContext('2d');
    (nav.querySelector('.nav-in') || nav).appendChild(button);
    label(); size();
    button.addEventListener('click', flip);
    button.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; wake(); } });
    button.addEventListener('pointerleave', function () { hovering = false; });
    window.addEventListener('resize', size);
    window.addEventListener('storage', function (e) { if (e.key === KEY && stored() !== theme) settle(stored()); });
    window.addEventListener('pageshow', function (e) { if (e.persisted && stored() !== theme) settle(stored()); });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; }).observe(button);
    // at night a shooting star crosses now and then
    setInterval(function () {
      if (p === 1 && theme === 'dark' && onScreen && !document.hidden && !calm.matches && meteor < 0) { meteor = 0; wake(); }
    }, 9000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
