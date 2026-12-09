/* New Year countdown: next 1 January, 00:00 GST (UTC+4). On 1 January it shows "Happy New Year".
   Two canvases: back = soft stars and small fireworks now and then; front = a big fireworks show
   (on first view, on tapping the days tile, and every few seconds on the day).
   Everything pauses when the card is off screen or the tab is hidden. */
(function () {
  var scene = document.getElementById('cd-ny');
  if (!scene) return;
  var GST = 4 * 3600000;
  var q = function (k) { return scene.querySelector('[data-n="' + k + '"]'); };
  var el = { d: q('d'), h: q('h'), m: q('m'), s: q('s'), ms: q('ms'), pct: q('pct'), year: q('year'), year2: q('year2') };
  var hero = scene.querySelector('.cd-ny-hero');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var last = {};
  var two = function (n) { return String(n).padStart(2, '0'); };
  function nyUTC(y) { return Date.UTC(y, 0, 1) - GST; }
  function pop(e) {
    if (reduced.matches || !e.animate) return;
    try {
      e.animate([
        { transform: 'translateZ(18px) translateY(-8px) scale(0.96)', opacity: 0.5 },
        { transform: 'translateZ(18px) translateY(0) scale(1)', opacity: 1 }
      ], { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    } catch (x) {}
  }
  function set(k, v, fill) {
    if (last[k] === v) return;
    var first = last[k] === undefined;
    last[k] = v; el[k].textContent = v;
    if (fill != null) el[k].parentElement.style.setProperty('--cd-fill', fill.toFixed(1) + '%');
    if (!first && k !== 'ms' && k !== 'year' && k !== 'year2') pop(el[k]);
  }

  var isToday = false;
  function update(now) {
    var g = new Date(now + GST), y = g.getUTCFullYear();
    var today = g.getUTCMonth() === 0 && g.getUTCDate() === 1;
    if (today !== isToday) { isToday = today; scene.classList.toggle('is-today', today); }
    set('year2', String(y));
    if (today) return;
    var t = nyUTC(y + 1), prev = nyUTC(y);
    set('year', String(y + 1));
    var diff = t - now, s = Math.floor(diff / 1000);
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sc = s % 60;
    set('d', String(d), Math.min(100, d / 365 * 100));
    set('h', two(h), (24 - h) / 24 * 100);
    set('m', two(m), (60 - m) / 60 * 100);
    set('s', two(sc), (60 - sc) / 60 * 100);
    set('ms', String(diff % 1000).padStart(3, '0'));
    var p = Math.max(0, Math.min(1, (now - prev) / (t - prev))) * 100;
    var ps = p.toFixed(8), dot = ps.indexOf('.');
    var html = ps.slice(0, dot + 3) + '<small>' + ps.slice(dot + 3) + '</small>%';
    if (last.pct !== html) { last.pct = html; el.pct.innerHTML = html; }
  }

  /* ---------- fireworks ---------- */
  var back = scene.querySelector('.cd-ny-fx-back'), front = scene.querySelector('.cd-ny-fx-front');
  var bx = back.getContext('2d'), fx = front.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var PALETTES = [['#fde68a', '#fbbf24', '#fff7d6'], ['#a5b4fc', '#818cf8', '#e0e7ff'], ['#f9a8d4', '#f472b6', '#fff'], ['#67e8f9', '#22d3ee', '#ecfeff'], ['#fca5a5', '#fb923c', '#fde68a']];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function light() { return document.documentElement.getAttribute('data-theme') === 'light'; }

  function resize() {
    var r = scene.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = r.width; H = r.height;
    [back, front].forEach(function (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
    bx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  var stars = [];
  function seed() {
    stars = [];
    var n = W < 560 ? 22 : 40;
    for (var i = 0; i < n; i++) stars.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.6, 1.6), ph: rnd(0, 6.28), sp: rnd(0.8, 2.2) });
  }

  // A "layer" holds rockets and sparks for one canvas.
  function Layer(ctx, scale) { this.ctx = ctx; this.scale = scale; this.rockets = []; this.sparks = []; }
  Layer.prototype.launch = function (x, ty, delay) {
    this.rockets.push({ x: x, y: H + 6, px: x, py: H + 6, ty: ty, vx: rnd(-20, 20), vy: -Math.sqrt(2 * 520 * (H + 6 - ty)), wait: delay || 0, pal: pick(PALETTES) });
  };
  Layer.prototype.explode = function (r) {
    var n = Math.round((W < 560 ? 46 : 70) * this.scale), ring = Math.random() < 0.35, sp = rnd(150, 230) * Math.min(1.25, Math.max(0.75, W / 900)) * (0.6 + 0.4 * this.scale);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + rnd(-0.06, 0.06), v = ring ? sp : sp * Math.sqrt(Math.random());
      this.sparks.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.9, 1.5), col: light() ? r.pal[Math.random() < 0.7 ? 1 : 0] : pick(r.pal), tw: Math.random() < 0.3 });
    }
  };
  Layer.prototype.busy = function () { return this.rockets.length || this.sparks.length; };
  Layer.prototype.step = function (dt, alpha) {
    var c = this.ctx, i;
    c.lineCap = 'round';
    for (i = this.rockets.length - 1; i >= 0; i--) {
      var r = this.rockets[i];
      if (r.wait > 0) { r.wait -= dt; continue; }
      r.px = r.x; r.py = r.y;
      r.vy += 520 * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      c.globalAlpha = alpha * 0.9; c.strokeStyle = light() ? r.pal[1] : r.pal[2]; c.lineWidth = 2 * this.scale;
      c.beginPath(); c.moveTo(r.px, r.py + 10); c.lineTo(r.x, r.y); c.stroke();
      if (r.vy >= -30 || r.y <= r.ty) { this.explode(r); this.rockets.splice(i, 1); }
    }
    for (i = this.sparks.length - 1; i >= 0; i--) {
      var p = this.sparks[i];
      p.life += dt;
      if (p.life > p.max) { this.sparks.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
      var drag = Math.pow(0.28, dt);
      p.vx *= drag; p.vy = p.vy * drag + 140 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      var f = 1 - p.life / p.max;
      if (p.tw && Math.random() < 0.35) continue;
      c.globalAlpha = alpha * f;
      c.strokeStyle = p.col; c.lineWidth = (1.2 + 1.6 * f) * this.scale;
      c.beginPath(); c.moveTo(p.px - (p.x - p.px) * 2, p.py - (p.y - p.py) * 2); c.lineTo(p.x, p.y); c.stroke();
    }
    c.globalAlpha = 1;
  };

  var backL = new Layer(bx, 0.7), frontL = new Layer(fx, 1);
  var nextAmbient = 0;

  function show(n) {
    if (reduced.matches) return;
    n = n || (W < 560 ? 3 : 5);
    for (var i = 0; i < n; i++) frontL.launch(W * (0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1))) + rnd(-30, 30), rnd(0.12, 0.38) * H, i * 0.18 + rnd(0, 0.1));
    wake();
  }

  function drawBack(dt, ts) {
    var t = ts / 1000, lt = light();
    bx.clearRect(0, 0, W, H);
    bx.fillStyle = lt ? '#818cf8' : '#fef3c7';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], a = 0.35 + 0.65 * Math.max(0, Math.sin(t * s.sp + s.ph));
      bx.globalAlpha = a * (lt ? 0.45 : 0.7);
      bx.beginPath(); bx.arc(s.x, s.y, s.r, 0, 6.283); bx.fill();
    }
    if (ts > nextAmbient) {
      nextAmbient = ts + rnd(1100, 2300);
      backL.launch(rnd(0.08, 0.92) * W, rnd(0.1, 0.45) * H, 0);
    }
    backL.step(dt, lt ? 0.55 : 0.6);
  }

  var visible = false, raf = 0, lastT = 0, nextParty = 0, greeted = false, frontDirty = false;
  function frame(ts) {
    raf = 0;
    var dt = Math.min(0.05, lastT ? (ts - lastT) / 1000 : 0.016); lastT = ts;
    update(Date.now());
    if (!reduced.matches) {
      drawBack(dt, ts);
      if (frontL.busy() || frontDirty) {
        fx.clearRect(0, 0, W, H);
        frontL.step(dt, 1);
        frontDirty = !!frontL.busy();
      }
      if (isToday && ts > nextParty) { nextParty = ts + 3800; show(); }
    }
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() { frontDirty = true; if (!raf && visible && !document.hidden) { lastT = 0; raf = requestAnimationFrame(frame); } }

  resize(); seed(); update(Date.now());
  if (window.ResizeObserver) new ResizeObserver(function () { var w = W; resize(); if (Math.abs(w - W) > 40) seed(); }).observe(scene);
  else window.addEventListener('resize', function () { resize(); seed(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) {
        wake();
        if (!greeted && es[0].intersectionRatio > 0.45) { greeted = true; setTimeout(function () { show(); }, 250); }
      }
    }, { threshold: [0, 0.5] }).observe(scene);
  } else { visible = true; wake(); }
  document.addEventListener('visibilitychange', wake);

  if (hero) hero.addEventListener('click', function () {
    hero.classList.remove('cd-pop'); void hero.offsetWidth; hero.classList.add('cd-pop');
    show(W < 560 ? 4 : 6);
  });
})();
