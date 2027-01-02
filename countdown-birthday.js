/* Birthday countdowns, one per .cd-bday-scene. The date comes from data-month / data-day
   (next one, 00:00 GST, UTC+4). On the day itself the card shows "Happy Birthday".
   data-theme-fx="hearts" swaps balloons and confetti for heart balloons and small hearts.
   Two canvases: back = slow balloons, drifting confetti, twinkles; front = confetti bursts
   (on first view, on tapping the days tile, and every few seconds on the day).
   Everything pauses when the card is off screen or the tab is hidden. */
Array.prototype.forEach.call(document.querySelectorAll('.cd-bday-scene'), function (scene) {
  var GST = 4 * 3600000, MONTH = +scene.dataset.month - 1, DAY = +scene.dataset.day;
  var HEARTS = scene.dataset.themeFx === 'hearts';
  var q = function (k) { return scene.querySelector('[data-b="' + k + '"]'); };
  var el = { d: q('d'), h: q('h'), m: q('m'), s: q('s'), ms: q('ms'), pct: q('pct') };
  var hero = scene.querySelector('.cd-bday-hero');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var last = {};
  var two = function (n) { return String(n).padStart(2, '0'); };

  function bdayUTC(y) { return Date.UTC(y, MONTH, DAY) - GST; }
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
    if (!first && k !== 'ms') pop(el[k]);
  }

  var isToday = false;
  function update(now) {
    var g = new Date(now + GST), y = g.getUTCFullYear();
    var today = g.getUTCMonth() === MONTH && g.getUTCDate() === DAY;
    if (today !== isToday) { isToday = today; scene.classList.toggle('is-today', today); }
    if (today) return;
    var t = bdayUTC(y); if (t <= now) t = bdayUTC(y + 1);
    var prev = bdayUTC(new Date(t + GST).getUTCFullYear() - 1) + 86400000; // end of last birthday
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

  /* ---------- canvases ---------- */
  var back = scene.querySelector('.cd-bday-fx-back'), front = scene.querySelector('.cd-bday-fx-front');
  var bx = back.getContext('2d'), fx = front.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var COLORS = HEARTS ? ['#ff3b5c', '#fb7185', '#e11d48', '#ffb199', '#fda4af', '#fcd9a8']
                      : ['#f472b6', '#fbbf24', '#a78bfa', '#38e1ff', '#fb7185', '#34d399'];
  // heart path centred on 0,0, about 2r wide
  function heart(x, r) {
    x.beginPath(); x.moveTo(0, r * 0.95);
    x.bezierCurveTo(-r * 1.5, -r * 0.05, -r * 0.95, -r * 1.15, 0, -r * 0.45);
    x.bezierCurveTo(r * 0.95, -r * 1.15, r * 1.5, -r * 0.05, 0, r * 0.95);
    x.closePath();
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function resize() {
    var r = scene.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = r.width; H = r.height;
    [back, front].forEach(function (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
    bx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  // Pre-rendered balloon sprites (one per colour) so each frame is just drawImage.
  var sprites = {};
  function balloonSprite(col) {
    if (sprites[col]) return sprites[col];
    var w = 64, h = 84, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    var x = c.getContext('2d'); x.scale(2, 2);
    var gr = x.createRadialGradient(24, 24, 2, 32, 32, 34);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.18, col); gr.addColorStop(1, shade(col));
    x.fillStyle = gr;
    if (HEARTS) { x.save(); x.translate(32, 36); heart(x, 29); x.fill(); x.restore(); }
    else { x.beginPath(); x.ellipse(32, 34, 26, 31, 0, 0, Math.PI * 2); x.fill(); }
    x.beginPath(); x.moveTo(28, 66); x.lineTo(36, 66); x.lineTo(32, 71); x.closePath(); x.fillStyle = shade(col); x.fill();
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.beginPath(); x.ellipse(HEARTS ? 17 : 22, HEARTS ? 25 : 22, HEARTS ? 4 : 5, HEARTS ? 7 : 9, HEARTS ? 0.5 : -0.5, 0, Math.PI * 2); x.fill();
    return (sprites[col] = c);
  }
  function shade(hex) {
    var n = parseInt(hex.slice(1), 16), f = 0.62;
    return 'rgb(' + ((n >> 16) * f | 0) + ',' + ((n >> 8 & 255) * f | 0) + ',' + ((n & 255) * f | 0) + ')';
  }

  var balloons = [], drift = [], twinkles = [], bursts = [];
  function seed() {
    balloons = []; drift = []; twinkles = [];
    var nb = W < 560 ? 4 : 7;
    for (var i = 0; i < nb; i++) balloons.push(newBalloon(true));
    var nd = W < 560 ? 16 : 30;
    for (i = 0; i < nd; i++) drift.push(newDrift(true));
    var nt = W < 560 ? 10 : 18;
    for (i = 0; i < nt; i++) twinkles.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(2, 4.5), ph: rnd(0, 6.28), sp: rnd(1.2, 2.4) });
  }
  function newBalloon(anywhere) {
    var s = rnd(0.55, 1) * Math.min(1, Math.max(0.6, W / 1000));
    return { x: rnd(0.04, 0.96) * W, y: anywhere ? rnd(0, H + 80) : H + rnd(60, 140), s: s, v: rnd(14, 26), ph: rnd(0, 6.28), col: pick(COLORS) };
  }
  function newDrift(anywhere) {
    return { x: rnd(0, W), y: anywhere ? rnd(-20, H) : -12, w: rnd(4, 8), h: rnd(2.5, 4.5), v: rnd(16, 34), sw: rnd(0.6, 1.6), ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-3, 3), col: pick(COLORS) };
  }

  function burst(x, y, n, spread, up) {
    if (reduced.matches) return;
    for (var i = 0; i < n; i++) {
      var a = up + rnd(-spread, spread), sp = rnd(360, 820);
      bursts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: rnd(5, 10), h: rnd(3, 6), rot: rnd(0, 6.28), vr: rnd(-12, 12), col: pick(COLORS), life: 0, max: rnd(1.8, 2.8), round: Math.random() < 0.25 });
    }
    wake();
  }
  function celebrate() {
    var n = W < 560 ? 70 : 120;
    burst(W * 0.02, H * 0.98, n, 0.45, -Math.PI / 3);
    burst(W * 0.98, H * 0.98, n, 0.45, -Math.PI * 2 / 3);
  }

  function drawBack(dt, t) {
    bx.clearRect(0, 0, W, H);
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    // twinkles
    for (var i = 0; i < twinkles.length; i++) {
      var k = twinkles[i], a = Math.max(0, Math.sin(t * k.sp + k.ph));
      if (a < 0.05) continue;
      bx.globalAlpha = a * (light ? 0.55 : 0.8);
      bx.fillStyle = light ? '#f472b6' : '#fde68a';
      var r = k.r * (0.6 + a * 0.6);
      bx.beginPath();
      bx.moveTo(k.x, k.y - r); bx.quadraticCurveTo(k.x, k.y, k.x + r, k.y);
      bx.quadraticCurveTo(k.x, k.y, k.x, k.y + r); bx.quadraticCurveTo(k.x, k.y, k.x - r, k.y);
      bx.quadraticCurveTo(k.x, k.y, k.x, k.y - r); bx.fill();
    }
    // drifting confetti
    for (i = 0; i < drift.length; i++) {
      var c = drift[i];
      c.y += c.v * dt; c.rot += c.vr * dt;
      var cx = c.x + Math.sin(t * c.sw + c.ph) * 14;
      if (c.y > H + 12) drift[i] = newDrift(false);
      bx.globalAlpha = light ? 0.5 : 0.65;
      bx.fillStyle = c.col;
      bx.save(); bx.translate(cx, c.y);
      if (HEARTS) { bx.rotate(Math.sin(t * c.sw + c.ph) * 0.5); heart(bx, c.w * 0.75); bx.fill(); }
      else { bx.rotate(c.rot); bx.scale(1, Math.cos(t * 3 + c.ph)); bx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); }
      bx.restore();
    }
    // balloons with strings
    bx.lineWidth = 1;
    for (i = 0; i < balloons.length; i++) {
      var b = balloons[i];
      b.y -= b.v * dt;
      var sw = Math.sin(t * 0.8 + b.ph) * 10 * b.s, bxp = b.x + sw;
      var bw = 64 * b.s, bh = 84 * b.s;
      if (b.y < -bh - 70 * b.s) balloons[i] = newBalloon(false);
      bx.globalAlpha = light ? 0.42 : 0.5;
      bx.strokeStyle = light ? 'rgba(120,60,100,.5)' : 'rgba(255,220,240,.45)';
      var sx = bxp, sy = b.y + 70 * b.s;
      bx.beginPath(); bx.moveTo(sx, sy);
      bx.quadraticCurveTo(sx - sw * 1.4, sy + 30 * b.s, sx + Math.sin(t + b.ph) * 6, sy + 60 * b.s); bx.stroke();
      bx.save(); bx.translate(bxp, b.y + bh / 2); bx.rotate(sw * 0.004); bx.drawImage(balloonSprite(b.col), -bw / 2, -bh / 2, bw, bh); bx.restore();
    }
    bx.globalAlpha = 1;
  }

  function drawFront(dt) {
    fx.clearRect(0, 0, W, H);
    for (var i = bursts.length - 1; i >= 0; i--) {
      var p = bursts[i];
      p.life += dt;
      if (p.life > p.max || p.y > H + 20) { bursts.splice(i, 1); continue; }
      p.vx *= Math.pow(0.12, dt); p.vy = p.vy * Math.pow(0.2, dt) + 900 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      fx.globalAlpha = Math.min(1, (p.max - p.life) * 2);
      fx.fillStyle = p.col;
      fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot);
      if (HEARTS) { heart(fx, p.w * 0.85); fx.fill(); }
      else if (p.round) { fx.beginPath(); fx.arc(0, 0, p.h * 0.7, 0, 6.283); fx.fill(); }
      else { fx.scale(1, Math.cos(p.rot * 1.7)); fx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      fx.restore();
    }
    fx.globalAlpha = 1;
  }

  /* ---------- loop, only while on screen ---------- */
  var visible = false, raf = 0, lastT = 0, nextParty = 0, greeted = false;
  function frame(ts) {
    raf = 0;
    var dt = Math.min(0.05, lastT ? (ts - lastT) / 1000 : 0.016); lastT = ts;
    update(Date.now());
    if (!reduced.matches) {
      drawBack(dt, ts / 1000);
      if (bursts.length || front._dirty) { drawFront(dt); front._dirty = bursts.length > 0; }
      if (isToday && ts > nextParty) { nextParty = ts + 4500; celebrate(); }
    }
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() { front._dirty = true; if (!raf && visible && !document.hidden) { lastT = 0; raf = requestAnimationFrame(frame); } }

  resize(); seed(); update(Date.now());
  if (window.ResizeObserver) new ResizeObserver(function () { var w = W; resize(); if (Math.abs(w - W) > 40) seed(); }).observe(scene);
  else window.addEventListener('resize', function () { resize(); seed(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) {
        wake();
        if (!greeted && es[0].intersectionRatio > 0.45) { greeted = true; setTimeout(celebrate, 250); }
      }
    }, { threshold: [0, 0.5] }).observe(scene);
  } else { visible = true; wake(); }
  document.addEventListener('visibilitychange', wake);

  if (hero) hero.addEventListener('click', function () {
    hero.classList.remove('cd-pop'); void hero.offsetWidth; hero.classList.add('cd-pop');
    var r = hero.getBoundingClientRect(), s = scene.getBoundingClientRect();
    burst(r.left - s.left + r.width / 2, r.top - s.top + r.height / 2, W < 560 ? 90 : 140, Math.PI, -Math.PI / 2);
  });
});
