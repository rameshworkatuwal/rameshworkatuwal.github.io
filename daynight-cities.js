/* ============================================================
   daynight-cities.js — the city that stands in each menu sky.
   daynight.js draws sky, sun, clouds and weather; this file draws
   what is on the ground, in the same 200 x 93 units. Nepal is a
   Kathmandu square. Visitors get their own city when it is in CITIES
   below, by time zone, and a general waterfront city otherwise.
   To add a city: draw its landmark in L, then list it in CITIES.
   ============================================================ */
(function () {
  'use strict';
  var W = 200, H = 93, SHORE = 65, SQUARE = 75;
  var c, e; // the canvas context and the moment being drawn

  /* ---------- colour: one daytime hex, the rest follows the hour and the weather ---------- */
  var made = {}, madeFor = '', lit = false; // lit: floodlit at night, for the landmarks
  function tone(hex, a) {
    var id = hex + (a == null ? '' : a) + (lit ? '*' : '');
    if (made[id]) return made[id];
    var n = parseInt(hex.slice(1), 16), day = [n >> 16, n >> 8 & 255, n & 255], lum = day[0] * .3 + day[1] * .5 + day[2] * .2;
    var red = Math.min(1, e.cp / .42), dark = e.ramp(.42, .95, e.cp), dusk = [92, 26, 34], night = [26, 31, 56], grey = [lum * .86, lum * .9, lum * .96];
    return made[id] = 'rgba(' + day.map(function (v, k) {
      v += (grey[k] - v) * e.dull * .5 * (1 - dark);
      v += (v * .34 + dusk[k] * .6 - v) * red;
      return Math.round(v + (day[k] * (lit ? .52 : .2) + night[k] * (lit ? .5 : .62) - v) * dark);
    }).join(',') + ',' + (a == null ? 1 : a) + ')';
  }
  function box(x, y, w, h, hex) { c.fillStyle = tone(hex); c.fillRect(x, y, w, h); }
  function shape(hex, pts) {
    c.fillStyle = tone(hex); c.beginPath();
    for (var i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.fill();
  }
  function disc(x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function line(hex, w, pts) {
    c.strokeStyle = tone(hex); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    for (var i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  // things that light up after dark; k makes each one flicker on its own
  function lamp(x, y, w, h, k, rgb) {
    if (e.night <= .02) return;
    c.fillStyle = 'rgba(' + (rgb || '255,208,120') + ',' + e.night * (.82 + .18 * Math.sin(e.t * 1.3 + k * 2.3)) + ')';
    c.fillRect(x, y, w, h);
  }
  function windows(x, y, w, h, k) {
    if (e.night <= .02) return;
    for (var r = 0, yy = y + 3; yy < y + h - 3; yy += 5, r++)
      for (var q = 0, xx = x + 1.6; xx < x + w - 2; xx += 4, q++)
        // now and then somebody turns a light on or off
        if ((r * 7 + q * 5 + k * 3 + Math.floor(e.t / 5 + r * .37 + q * .61)) % 5 > 1) lamp(xx, yy, 2.2, 2.6, r + q + k);
  }
  function beacon(x, y) { // red light on a high tip
    var on = e.night * (Math.sin(e.t * 3.2) > 0 ? 1 : .15);
    if (on > .02) { disc(x, y, 3.6, 'rgba(255,60,60,' + .3 * on + ')'); disc(x, y, 1.6, 'rgba(255,96,86,' + on + ')'); }
  }

  /* ---------- Nepal ---------- */
  var RIDGE = [0, 48, 16, 38, 27, 45, 44, 30, 58, 43, 70, 37, 86, 46, 100, 36, 114, 47, 134, 34, 144, 42, 162, 27, 178, 42, 188, 34, 200, 44];
  var CAPS = [[16, 38, .7], [44, 30, 1.2], [70, 37, .7], [100, 36, .8], [134, 34, .8], [162, 27, 1.35], [188, 34, .8]];
  var FLAGS = ['#2f7fe0', '#ffffff', '#e5443b', '#2fa35a', '#f6c22d'];
  function himalaya() {
    shape('#7d97b4', RIDGE.concat([200, 66, 0, 66]));
    CAPS.forEach(function (q) {
      var x = q[0], y = q[1], k = q[2];
      shape('#ffffff', [x, y, x + 8 * k, y + 8.5 * k, x + 3 * k, y + 6.5 * k, x + k, y + 11 * k, x - 2.5 * k, y + 6.5 * k, x - 8 * k, y + 9 * k]);
    });
    c.fillStyle = tone('#5f9468'); c.beginPath(); c.moveTo(0, 57); c.quadraticCurveTo(40, 49, 90, 57); c.quadraticCurveTo(150, 49, 200, 56); c.lineTo(200, 78); c.lineTo(0, 78); c.fill();
  }
  function house(x, y, w, hex, k) {
    box(x, y, w, SQUARE - y, hex);
    box(x - 1, y - 1.6, w + 2, 2.4, '#8a4a34');
    if (e.night < .5) for (var yy = y + 4; yy < SQUARE - 4; yy += 6) for (var xx = x + 2; xx < x + w - 2.4; xx += 4.6) box(xx, yy, 2.2, 3, '#4c3a3c');
    windows(x, y, w, SQUARE - y, k);
  }
  // a tiered temple like Nyatapola: brick steps, red walls, wide tiled roofs, gold on top
  function pagoda(x, tiers, s) {
    var y = SQUARE, i, w = (10 + tiers * 2.6) * s;
    for (i = 0; i < 3; i++) { box(x - w - 5 * s + i * 3 * s, y - 3 * s, 2 * (w + 5 * s - i * 3 * s), 3.2 * s, i % 2 ? '#b96a4a' : '#a4573d'); y -= 3 * s; }
    for (i = 0; i < tiers; i++) {
      var k = 1 - i / (tiers + .7), wall = w * .62 * k + 1.5 * s, eave = w * k + 3.5 * s, tall = (i ? 4.4 : 7) * s, roof = 5.6 * s;
      box(x - wall, y - tall, wall * 2, tall + .6, '#a5382c');
      if (!i) box(x - 1.8 * s, y - 5.4 * s, 3.6 * s, 5.6 * s, '#5b2a1c');
      lamp(x - wall + 1.4, y - tall + 1.4, wall * 2 - 2.8, tall - 2, i, '255,176,84');
      y -= tall;
      shape('#6b3427', [x - eave, y + 1.4 * s, x - eave - 1.2 * s, y - .2 * s, x - wall * .62, y - roof, x + wall * .62, y - roof, x + eave + 1.2 * s, y - .2 * s, x + eave, y + 1.4 * s]);
      box(x - eave, y + .3 * s, eave * 2, 1.3 * s, '#e0a83c');
      y -= roof - .4;
    }
    shape('#ffcf4a', [x - 2.6 * s, y + .6, x, y - 7.5 * s, x + 2.6 * s, y + .6]);
  }
  // the great stupa: white dome, the watching eyes, thirteen gold steps
  function stupa(x) {
    var g = SQUARE;
    box(x - 31, g - 4, 62, 4.4, '#e9e4da'); box(x - 26, g - 8, 52, 4.4, '#f6f2ea');
    c.fillStyle = tone('#ffffff'); c.beginPath(); c.moveTo(x - 22, g - 8); c.bezierCurveTo(x - 23, g - 29, x + 23, g - 29, x + 22, g - 8); c.fill();
    c.strokeStyle = tone('#f0b63a'); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 19, g - 14); c.quadraticCurveTo(x, g - 8, x + 19, g - 14); c.stroke();
    if (e.night > .02) { // floodlit from below
      var u = c.createRadialGradient(x, g - 7, 2, x, g - 10, 24);
      u.addColorStop(0, 'rgba(255,214,140,' + .62 * e.night + ')'); u.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = u; c.beginPath(); c.moveTo(x - 22, g - 8); c.bezierCurveTo(x - 23, g - 29, x + 23, g - 29, x + 22, g - 8); c.fill();
    }
    box(x - 7.5, g - 33, 15, 10, '#f5bd35'); lamp(x - 7.5, g - 33, 15, 10, 1, '255,196,70');
    var blink = !e.still && e.t % 6 < .16 ? .3 : 1; // the eyes blink
    [-3.5, 3.5].forEach(function (d) {
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + d, g - 28, 2.7, 1.8 * blink, 0, 0, 7); c.fill();
      c.fillStyle = '#1d2c63'; c.beginPath(); c.ellipse(x + d, g - 28, 1.3, 1.5 * blink, 0, 0, 7); c.fill();
    });
    box(x - 9, g - 34.6, 18, 2, '#c8871f');
    shape('#f2b02c', [x - 6, g - 34.4, x - 1.4, g - 47, x + 1.4, g - 47, x + 6, g - 34.4]);
    for (var i = 0; i < 4; i++) box(x - 5 + i * 1.1, g - 37 - i * 2.9, 10 - i * 2.2, .9, '#b06f14');
    shape('#ffd75e', [x - 4, g - 46.6, x + 4, g - 46.6, x, g - 52]);
  }
  // prayer flags sway on a line from a to b
  function flags(ax, ay, bx, by, n, k) {
    function at(t) { return [ax + (bx - ax) * t, ay + (by - ay) * t + Math.sin(Math.PI * t) * (5 + .9 * Math.sin(e.t * 1.6 + k))]; }
    c.strokeStyle = tone('#fff6e0', .8); c.lineWidth = .7; c.beginPath();
    for (var i = 0; i <= 12; i++) c.lineTo.apply(c, at(i / 12));
    c.stroke();
    for (i = 0; i < n; i++) {
      var q = at((i + .5) / n), f = Math.sin(e.t * 5 * Math.min(1.6, .7 + e.wind * .3) - i * .9 + k) * 1.5;
      shape(FLAGS[i % 5], [q[0] - 1.9, q[1], q[0] + 1.9, q[1], q[0] + 1.9 + f, q[1] + 4.6, q[0] - 1.9 + f, q[1] + 4.6 - f * .3]);
    }
  }
  function tempo(x, y, hex, dir) { // the three-wheeler
    box(x - 6, y - 8, 12, 6.6, hex); box(x - 6.8, y - 9.4, 13.6, 2, '#f7f3e8');
    box(x - 4, y - 7, 3.6, 3, '#cfe6f2'); box(x + .8, y - 7, 3.6, 3, '#cfe6f2');
    disc(x - 3.6, y - .8, 1.7, tone('#22252c')); disc(x + 3.6, y - .8, 1.7, tone('#22252c'));
    lamp(x + dir * 6 - .8, y - 4.4, 1.8, 1.8, 1, '255,240,190');
    beam(x + dir * 6.5, y - 3.4, dir);
  }
  function beam(x, y, dir) {
    if (e.night <= .02) return;
    var g = c.createLinearGradient(x, 0, x + dir * 15, 0);
    g.addColorStop(0, 'rgba(255,236,180,' + .5 * e.night + ')'); g.addColorStop(1, 'rgba(255,236,180,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x, y - .6); c.lineTo(x + dir * 15, y - 2.4); c.lineTo(x + dir * 15, y + 4); c.lineTo(x, y + .8); c.fill();
  }
  function along(speed, from) { return ((e.t * speed + from) % (W + 50)) - 25; } // left to right, then again
  function kathmandu() {
    himalaya();
    house(-3, 57, 12, '#e39a5b', 1); house(9, 62, 10, '#d8c49a', 2); house(70, 59, 12, '#e8b95a', 3);
    // Dharahara, the white tower
    box(91, 34, 7, 42, '#f7f4ec'); box(90, 45, 9, 1.6, '#c9bfae'); box(89.6, 33, 9.8, 2, '#c9bfae'); box(91.8, 28, 5.4, 5.4, '#f7f4ec');
    shape('#e0a83c', [91, 28.4, 94.5, 20, 98, 28.4]); [38, 49, 57, 65].forEach(function (y, i) { box(93.6, y, 1.9, 3, '#5a4a48'); lamp(93.4, y, 2.3, 3.2, i); });
    house(82, 64, 10, '#c96f52', 4); house(98, 61, 13, '#79a7b8', 5); house(110, 65, 11, '#e2a37a', 6); house(183, 60, 11, '#d98a56', 7); house(193, 64, 10, '#cfd6c0', 8);
    lit = true;
    pagoda(43, 4, .98);
    stupa(149);
    flags(149, SQUARE - 50, 111, SQUARE - 10, 8, 0); flags(149, SQUARE - 50, 187, SQUARE - 10, 8, 2);
    lit = false;
    // the brick square, wet when it rains
    box(0, SQUARE, W, H - SQUARE, '#b5775a'); box(0, SQUARE, W, 1.2, '#d79a78');
    box(0, 81, W, 12, '#6d6a72');
    for (var i = 0; i < 9; i++) box(i * 24 + 3, 88.6, 11, 1, '#e8e2d2');
    if (e.wet) { c.fillStyle = 'rgba(214,232,250,' + .16 * e.wet + ')'; c.fillRect(0, SQUARE, W, H - SQUARE); }
    tempo(along(13, 60), 87.4, '#2f9e63', 1);
    tempo(W - along(10, 170), 92, '#e0523f', -1);
  }

  /* ---------- landmarks of other cities; each stands on SHORE at x ---------- */
  var L = {
    block: function (x, h, w, hex, k) { box(x, SHORE - h, w, h + .5, hex); c.fillStyle = tone('#ffffff', .16); c.fillRect(x, SHORE - h, w * .3, h); windows(x, SHORE - h, w, h, k || x); },
    burj: function (x) { // Burj Khalifa
      var s = [[9, 0, 17], [7, 14, 14], [5.2, 26, 13], [3.4, 37, 10], [1.8, 45, 7]];
      s.forEach(function (q, i) { box(x - q[0], SHORE - q[1] - q[2], q[0] * 2, q[2] + .5, i % 2 ? '#87aac2' : '#6d93ae'); c.fillStyle = tone('#ffffff', .35); c.fillRect(x - q[0], SHORE - q[1] - q[2], q[0] * .5, q[2]); });
      line('#dbe7ef', 1.3, [x, SHORE - 50, x, SHORE - 60]);
      for (var i = 0; i < 10; i++) { // the light show that climbs it at night
        var up = .45 + .55 * Math.max(0, Math.sin(e.t * 2.4 - i * .6)), w = i < 3 ? 5.6 : i < 5 ? 4 : i < 7 ? 2.6 : 1.4;
        if (e.night > .02) { c.fillStyle = 'rgba(' + (i % 2 ? '120,220,255,' : '255,220,150,') + e.night * up + ')'; c.fillRect(x - w, SHORE - 5 - i * 5, w * 2, 2); }
      }
      beacon(x, SHORE - 60);
    },
    sail: function (x) { // Burj Al Arab
      c.fillStyle = tone('#f8fbfd'); c.beginPath(); c.moveTo(x - 8, SHORE); c.lineTo(x - 8, SHORE - 37); c.quadraticCurveTo(x + 14, SHORE - 25, x + 12, SHORE); c.fill();
      c.strokeStyle = tone('#5f9cc4'); c.lineWidth = 1.2; [10, 18, 26].forEach(function (h) { c.beginPath(); c.moveTo(x - 7, SHORE - h - 1); c.lineTo(x + 11 - h * .28, SHORE - h + 1); c.stroke(); });
      line('#7fb2d2', 2, [x - 8.6, SHORE, x - 8.6, SHORE - 43]);
      if (e.night > .02) { var hue = Math.floor(e.t * 24) % 360; c.fillStyle = 'hsla(' + hue + ',85%,66%,' + .62 * e.night + ')'; c.beginPath(); c.moveTo(x - 7, SHORE); c.lineTo(x - 7, SHORE - 35); c.quadraticCurveTo(x + 13, SHORE - 24, x + 11, SHORE); c.fill(); }
      box(x - 14, SHORE - 1.6, 32, 2.2, '#e9d3a0');
    },
    frame: function (x) { // Dubai Frame
      c.strokeStyle = tone('#e6b23f'); c.lineWidth = 3; c.strokeRect(x - 8, SHORE - 27, 16, 28);
      if (e.night > .02) { c.strokeStyle = 'rgba(255,205,96,' + .85 * e.night + ')'; c.lineWidth = 1.4; c.strokeRect(x - 8, SHORE - 27, 16, 28); }
    },
    palm: function (x) {
      line('#8a6a45', 1.6, [x, SHORE, x + .8, SHORE - 11]);
      for (var i = 0; i < 5; i++) { var a = Math.PI * (1.02 + i * .24) + .07 * Math.sin(e.t * 1.8 + x); line('#3f8f58', 1.7, [x + .8, SHORE - 11, x + .8 + Math.cos(a) * 5.4, SHORE - 11 + Math.sin(a) * 4 + 1]); }
    },
    eiffel: function (x) {
      c.fillStyle = tone('#8b6f58'); c.beginPath(); c.moveTo(x - 17, SHORE + .5); c.quadraticCurveTo(x - 4, SHORE - 20, x - 1, SHORE - 50); c.lineTo(x + 1, SHORE - 50); c.quadraticCurveTo(x + 4, SHORE - 20, x + 17, SHORE + .5);
      c.lineTo(x + 10, SHORE + .5); c.quadraticCurveTo(x, SHORE - 15, x - 10, SHORE + .5); c.fill();
      box(x - 9.5, SHORE - 15, 19, 2.4, '#6f5644'); box(x - 5.5, SHORE - 27, 11, 2, '#6f5644'); line('#8b6f58', 1.2, [x, SHORE - 50, x, SHORE - 55]);
      for (var i = 0; i < 16; i++) { var h = 4 + i * 2.9, w = 14 * Math.pow(1 - h / 54, 1.7); lamp(x - w + (i % 2 ? w * 2 : 0) - .8, SHORE - h, 1.8, 1.8, Math.floor(e.t * 5) * i, '255,214,110'); }
      beacon(x, SHORE - 55);
    },
    bigben: function (x) {
      box(x - 5, SHORE - 38, 10, 38.5, '#d2a862'); box(x - 6, SHORE - 40, 12, 11, '#e0ba78'); shape('#5d6f63', [x - 6, SHORE - 40, x, SHORE - 54, x + 6, SHORE - 40]);
      disc(x, SHORE - 34.5, 3.9, e.night > .5 ? '#fff3c4' : tone('#fffdf2')); line('#2a2a30', 1, [x, SHORE - 34.5, x, SHORE - 37.3]); line('#2a2a30', 1, [x, SHORE - 34.5, x + 2, SHORE - 33.6]);
      box(x + 5, SHORE - 15, 34, 15.5, '#caa05a'); for (var i = 0; i < 5; i++) { shape('#b58c4a', [x + 6 + i * 7, SHORE - 15, x + 8 + i * 7, SHORE - 20, x + 10 + i * 7, SHORE - 15]); lamp(x + 7 + i * 6.6, SHORE - 10, 2.6, 5, i); }
    },
    wheel: function (x, r) { // a big wheel that really turns
      r = r || 19; var y = SHORE - r - 3, i, a;
      line('#dfe8ef', 1.8, [x - 8, SHORE, x, y, x + 8, SHORE]);
      c.strokeStyle = tone('#eef4f8'); c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
      for (i = 0; i < 10; i++) {
        a = i * Math.PI / 5 + e.t * .22; line('#eef4f8', .6, [x, y, x + Math.cos(a) * r, y + Math.sin(a) * r]);
        disc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.9, e.night > .3 ? 'rgba(' + (i % 2 ? '110,220,255,' : '255,120,190,') + e.night + ')' : tone('#4f86b5'));
      }
    },
    empire: function (x) {
      box(x - 9, SHORE - 20, 18, 20.5, '#b9ab98'); box(x - 6.5, SHORE - 38, 13, 18.5, '#c8bba8'); box(x - 4, SHORE - 45, 8, 7.5, '#b9ab98'); line('#d8d2c6', 1.8, [x, SHORE - 45, x, SHORE - 56]);
      windows(x - 9, SHORE - 20, 18, 20, 3); windows(x - 6.5, SHORE - 38, 13, 19, 8); beacon(x, SHORE - 56);
    },
    liberty: function (x) {
      box(x - 6, SHORE - 11, 12, 11.5, '#c9b48e'); shape('#69b39c', [x - 4.5, SHORE - 11, x - 2.4, SHORE - 27, x + 2.4, SHORE - 27, x + 4.5, SHORE - 11]);
      disc(x, SHORE - 29, 2.5, tone('#69b39c')); line('#69b39c', 1.8, [x + 2, SHORE - 25, x + 5, SHORE - 36]); line('#69b39c', 1, [x - 3.4, SHORE - 32, x, SHORE - 30, x + 2, SHORE - 33.5]);
      disc(x + 5.2, SHORE - 38, 2, 'rgba(255,196,70,' + (.8 + .2 * Math.sin(e.t * 6)) + ')');
    },
    opera: function (x) { // Sydney Opera House
      box(x - 24, SHORE - 4, 50, 4.6, '#c9a98a');
      [[-20, 13, 17], [-11, 17, 23], [1, 15, 18], [13, 11, 13]].forEach(function (q) { c.fillStyle = tone('#ffffff'); c.beginPath(); c.moveTo(x + q[0], SHORE - 4); c.quadraticCurveTo(x + q[0] + 1, SHORE - 4 - q[2] * .8, x + q[0] + q[1] * .8, SHORE - 4 - q[2]); c.quadraticCurveTo(x + q[0] + q[1] * .7, SHORE - 8, x + q[0] + q[1], SHORE - 4); c.fill(); c.strokeStyle = tone('#b9c6d0'); c.lineWidth = .8; c.stroke(); });
      if (e.night > .02) { c.fillStyle = 'rgba(255,190,240,' + .22 * e.night + ')'; c.fillRect(x - 20, SHORE - 14, 40, 10); }
    },
    arch: function (x) { // Harbour Bridge
      c.strokeStyle = tone('#5d6b78'); c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 36, SHORE - 5); c.quadraticCurveTo(x, SHORE - 47, x + 36, SHORE - 5); c.stroke();
      line('#5d6b78', 2.2, [x - 42, SHORE - 9, x + 42, SHORE - 9]);
      for (var i = -3; i < 4; i++) { line('#5d6b78', .9, [x + i * 9, SHORE - 9, x + i * 9, SHORE - 26 + i * i * 2.1]); lamp(x + i * 9 - .9, SHORE - 11, 1.8, 1.8, i + 4); }
      box(x - 40, SHORE - 17, 6, 17.5, '#d8c6a4'); box(x + 34, SHORE - 17, 6, 17.5, '#d8c6a4');
    },
    petronas: function (x) {
      [-9, 9].forEach(function (d, i) {
        var q = x + d; box(q - 5.6, SHORE - 34, 11.2, 34.5, '#b3c4cf'); box(q - 4, SHORE - 43, 8, 9.4, '#c7d5de'); box(q - 2.2, SHORE - 49, 4.4, 6.4, '#b3c4cf'); line('#e2ebf0', 1.4, [q, SHORE - 49, q, SHORE - 58]);
        for (var k = 0; k < 7; k++) { box(q - 5.6, SHORE - 5 - k * 5, 11.2, .9, '#8ea3b1'); lamp(q - 4.6, SHORE - 9 - k * 5, 9.2, 2.6, k + i, '235,242,255'); }
        beacon(q, SHORE - 58);
      });
      box(x - 5, SHORE - 22, 10, 2.4, '#8ea3b1');
    },
    fuji: function (x) { shape('#7f95b5', [x - 46, SHORE + .5, x - 8, SHORE - 34, x + 8, SHORE - 34, x + 46, SHORE + .5]); shape('#ffffff', [x - 8, SHORE - 34, x + 8, SHORE - 34, x + 18, SHORE - 24, x + 9, SHORE - 26, x + 4, SHORE - 21, x - 3, SHORE - 26, x - 9, SHORE - 21, x - 18, SHORE - 24]); },
    tokyo: function (x) {
      c.fillStyle = tone('#ee5a36'); c.beginPath(); c.moveTo(x - 12, SHORE + .5); c.quadraticCurveTo(x - 3, SHORE - 18, x - 1, SHORE - 46); c.lineTo(x + 1, SHORE - 46); c.quadraticCurveTo(x + 3, SHORE - 18, x + 12, SHORE + .5); c.lineTo(x + 7, SHORE + .5); c.quadraticCurveTo(x, SHORE - 12, x - 7, SHORE + .5); c.fill();
      box(x - 6.4, SHORE - 21, 12.8, 4.4, '#ffffff'); box(x - 3.2, SHORE - 34, 6.4, 3, '#ffffff'); line('#ffffff', 1.4, [x, SHORE - 46, x, SHORE - 54]);
      for (var i = 0; i < 9; i++) lamp(x - 6 * Math.pow(1 - i / 10, 1.6) - .8, SHORE - 5 - i * 4.4, 12 * Math.pow(1 - i / 10, 1.6) + 1.6, 1.4, i, '255,150,80');
      beacon(x, SHORE - 54);
    },
    namsan: function (x) {
      c.fillStyle = tone('#5f9468'); c.beginPath(); c.moveTo(x - 40, SHORE + .5); c.quadraticCurveTo(x, SHORE - 36, x + 40, SHORE + .5); c.fill();
      box(x - 1.8, SHORE - 40, 3.6, 24, '#f2f2ee'); box(x - 6, SHORE - 42, 12, 6, '#dfe4e8'); lamp(x - 6, SHORE - 41, 12, 3.6, 2, '110,200,255'); line('#e8584a', 1.6, [x, SHORE - 42, x, SHORE - 57]); beacon(x, SHORE - 57);
    },
    taj: function (x) {
      box(x - 32, SHORE - 5, 64, 5.5, '#e6d6bd'); box(x - 17, SHORE - 21, 34, 16.4, '#f6e9d6');
      [-28, 28].forEach(function (d) { box(x + d - 1.6, SHORE - 34, 3.2, 29.4, '#f6e9d6'); disc(x + d, SHORE - 35, 2.6, tone('#e6d6bd')); });
      c.fillStyle = tone('#fbf0df'); c.beginPath(); c.moveTo(x - 8, SHORE - 21); c.bezierCurveTo(x - 16, SHORE - 34, x - 3, SHORE - 38, x, SHORE - 46); c.bezierCurveTo(x + 3, SHORE - 38, x + 16, SHORE - 34, x + 8, SHORE - 21); c.fill();
      line('#e0b040', 1.2, [x, SHORE - 46, x, SHORE - 50]); [-13, 13].forEach(function (d) { disc(x + d, SHORE - 22.5, 4, tone('#ecdcc4')); });
      c.fillStyle = tone('#a7a4b2'); c.beginPath(); c.moveTo(x - 5, SHORE - 5); c.lineTo(x - 5, SHORE - 14); c.quadraticCurveTo(x, SHORE - 21, x + 5, SHORE - 14); c.lineTo(x + 5, SHORE - 5); c.fill();
      lamp(x - 4.4, SHORE - 14, 8.8, 9, 1); [-12, 12].forEach(function (d) { box(x + d - 2, SHORE - 13, 4, 6, '#a7a4b2'); lamp(x + d - 2, SHORE - 13, 4, 6, d); });
    },
    marina: function (x) { // Marina Bay Sands
      [-17, -2, 13].forEach(function (d, i) { shape('#c9d6df', [x + d - 2, SHORE + .5, x + d + 1, SHORE - 33, x + d + 7, SHORE - 33, x + d + 9, SHORE + .5]); windows(x + d, SHORE - 33, 8, 33, i); });
      c.fillStyle = tone('#eef3f6'); c.beginPath(); c.moveTo(x - 24, SHORE - 37); c.lineTo(x + 30, SHORE - 38); c.quadraticCurveTo(x + 24, SHORE - 32, x + 14, SHORE - 32); c.lineTo(x - 17, SHORE - 32); c.fill();
      lamp(x - 20, SHORE - 34.4, 42, 1.6, 2, '130,220,255');
    },
    kingdom: function (x) { // Kingdom Centre, Riyadh
      c.fillStyle = tone('#a9c6d8'); c.beginPath(); c.moveTo(x - 11, SHORE + .5); c.quadraticCurveTo(x - 11, SHORE - 34, x - 6.5, SHORE - 54); c.quadraticCurveTo(x, SHORE - 22, x + 6.5, SHORE - 54); c.quadraticCurveTo(x + 11, SHORE - 34, x + 11, SHORE + .5); c.fill();
      box(x - 7.6, SHORE - 53, 15.2, 2.6, '#dfeaf1'); windows(x - 8, SHORE - 30, 16, 30, 4); lamp(x - 7.6, SHORE - 53, 15.2, 2.6, 1, '170,120,255');
    },
    faisal: function (x) { shape('#c8b596', [x - 8, SHORE + .5, x - 1, SHORE - 44, x + 1, SHORE - 44, x + 8, SHORE + .5]); disc(x, SHORE - 34, 4, tone('#f0c04a')); if (e.night) disc(x, SHORE - 34, 4, 'rgba(255,205,90,' + e.night + ')'); windows(x - 5, SHORE - 26, 10, 26, 2); },
    doha: function (x) { // the round tower and the twisted ones of West Bay
      c.fillStyle = tone('#9fb7c4'); c.beginPath(); c.moveTo(x - 6, SHORE + .5); c.lineTo(x - 6, SHORE - 34); c.quadraticCurveTo(x - 5, SHORE - 44, x, SHORE - 46); c.quadraticCurveTo(x + 5, SHORE - 44, x + 6, SHORE - 34); c.lineTo(x + 6, SHORE + .5); c.fill(); line('#dfeaf1', 1.2, [x, SHORE - 46, x, SHORE - 52]);
      for (var i = 0; i < 8; i++) lamp(x - 5, SHORE - 6 - i * 4.6, 10, 2, i, '255,150,60'); beacon(x, SHORE - 52);
      shape('#7fa3ba', [x + 13, SHORE + .5, x + 17, SHORE - 20, x + 12, SHORE - 40, x + 22, SHORE - 36, x + 20, SHORE - 20, x + 25, SHORE + .5]); windows(x + 15, SHORE - 34, 7, 34, 5);
    },
    drops: function (x) { // Kuwait Towers
      line('#e8eef2', 2.6, [x, SHORE, x, SHORE - 54]); disc(x, SHORE - 28, 8, tone('#3f9fc0')); disc(x, SHORE - 42, 4.6, tone('#3f9fc0'));
      line('#e8eef2', 2.4, [x + 17, SHORE, x + 17, SHORE - 42]); disc(x + 17, SHORE - 23, 6.6, tone('#48aecb')); line('#e8eef2', 1.8, [x - 13, SHORE, x - 13, SHORE - 34]);
      lamp(x - 6, SHORE - 29, 12, 1.8, 1, '130,235,255'); lamp(x + 12, SHORE - 24, 10, 1.8, 2, '130,235,255'); beacon(x, SHORE - 54);
    },
    bank: function (x) { // Bank of China, Hong Kong
      shape('#8fb1c6', [x - 9, SHORE + .5, x - 9, SHORE - 34, x, SHORE - 48, x + 9, SHORE - 40, x + 9, SHORE + .5]); line('#f2f7fa', 1.2, [x - 9, SHORE - 2, x + 9, SHORE - 20, x - 9, SHORE - 34]); line('#f2f7fa', 1.2, [x + 9, SHORE - 2, x - 9, SHORE - 20, x + 9, SHORE - 38]);
      line('#f2f7fa', 1, [x - 2, SHORE - 46, x - 2, SHORE - 56]); line('#f2f7fa', 1, [x + 2, SHORE - 46, x + 2, SHORE - 56]); windows(x - 9, SHORE - 34, 18, 34, 6); beacon(x, SHORE - 56);
    }
  };

  /* ---------- on the water and along the shore ---------- */
  function boat(x, y, kind) {
    y += Math.sin(e.t * 1.7) * .7;
    if (kind === 'dhow') { line('#7b5233', 1.2, [x, y - 2, x, y - 16]); shape('#fff6e2', [x + 1, y - 15, x + 11, y - 4, x + 1, y - 3.4]); shape('#f0dfbf', [x - 1, y - 13, x - 7, y - 4, x - 1, y - 3.6]); shape('#8a5a36', [x - 11, y - 4, x + 14, y - 4, x + 9, y + 1, x - 7, y + 1]); }
    else if (kind === 'sail') { line('#e9eef2', 1, [x, y - 2, x, y - 17]); shape('#ffffff', [x + 1, y - 16, x + 9, y - 4, x + 1, y - 4]); shape('#ff7a59', [x - 1, y - 14, x - 6, y - 4, x - 1, y - 4]); shape('#ffffff', [x - 9, y - 3, x + 11, y - 3, x + 7, y + 1, x - 6, y + 1]); }
    else { shape('#ffffff', [x - 14, y - 4, x + 15, y - 4, x + 10, y + 1, x - 11, y + 1]); box(x - 9, y - 8, 16, 4.2, '#f2d34f'); box(x - 7, y - 7, 12, 1.8, '#3a5568'); }
    lamp(x - 6, y - 3.4, 11, 1.4, 3);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 26, y + 1.6, 16, 1); c.fillRect(x - 20, y + 3.8, 26, .9);
  }
  function train(x) { // runs on the raised line along the shore
    for (var i = 0; i < 4; i++) { box(x - i * 11.5, SHORE - 8.6, 10.6, 5, i ? '#eef3f7' : '#dfe8ee'); box(x - i * 11.5, SHORE - 5, 10.6, 1.2, '#2f8fd0'); box(x - i * 11.5 + 1.4, SHORE - 7.6, 7.8, 1.8, '#3b5268'); lamp(x - i * 11.5 + 1.4, SHORE - 7.6, 7.8, 1.8, i); }
  }
  // back = pale far buildings [x, height, width]; marks = landmarks in front, in order; boat; train
  var FAR = [[2, 14, 9], [13, 20, 8], [23, 12, 9], [34, 18, 8], [56, 21, 9], [67, 15, 10], [79, 24, 8], [89, 16, 9], [100, 21, 8], [110, 13, 10], [122, 19, 8], [132, 15, 9], [158, 20, 9], [169, 14, 9], [180, 22, 8], [190, 15, 10]];
  var GLASS = ['#8fabc0', '#a4bccd', '#7f9db5', '#b3c3cc'];
  var CITIES = {
    'Asia/Dubai': { marks: [['sail', 34], ['block', 58, 28, 9, '#7fa6bf'], ['block', 69, 36, 8, '#9dbccd'], ['frame', 92], ['block', 108, 22, 10, '#c3b08c'], ['block', 160, 30, 9, '#8fb0c5'], ['block', 171, 39, 8, '#74a0bb'], ['block', 182, 24, 10, '#b7c8d2'], ['burj', 139], ['palm', 13], ['palm', 122], ['palm', 196]], boat: 'dhow', train: true, sand: true },
    'Asia/Qatar': { marks: [['block', 36, 30, 9, '#8fb0c5'], ['block', 48, 22, 10, '#b7c8d2'], ['doha', 74], ['block', 116, 32, 9, '#7fa6bf'], ['block', 130, 40, 8, '#9dbccd'], ['block', 150, 26, 11, '#74a0bb'], ['palm', 14], ['palm', 184]], boat: 'dhow', sand: true },
    'Asia/Riyadh': { marks: [['block', 30, 24, 10, '#c3b08c'], ['faisal', 64], ['block', 84, 20, 10, '#d3c19c'], ['kingdom', 134], ['block', 162, 26, 9, '#b7a583'], ['palm', 14], ['palm', 108], ['palm', 186]], sand: true, train: true },
    'Asia/Kuwait': { marks: [['block', 26, 30, 9, '#8fb0c5'], ['block', 40, 22, 10, '#c3b08c'], ['drops', 126], ['palm', 72], ['palm', 176]], boat: 'dhow', sand: true },
    'Asia/Kolkata': { marks: [['taj', 100], ['palm', 28], ['palm', 42], ['palm', 160], ['palm', 174]], bare: true, boat: 'dhow' },
    'Asia/Kuala_Lumpur': { marks: [['block', 30, 26, 10, '#8fb0c5'], ['block', 60, 32, 9, '#a4bccd'], ['petronas', 116], ['block', 158, 28, 10, '#7f9db5'], ['palm', 16], ['palm', 86], ['palm', 188]], train: true },
    'Asia/Singapore': { marks: [['block', 14, 30, 9, '#8fabc0'], ['block', 26, 38, 8, '#a4bccd'], ['block', 38, 28, 9, '#7f9db5'], ['wheel', 72, 16], ['marina', 134], ['palm', 188]], boat: 'ferry' },
    'Asia/Hong_Kong': { marks: [['block', 14, 34, 9, '#a4bccd'], ['block', 28, 42, 8, '#7f9db5'], ['bank', 62], ['block', 80, 30, 9, '#c3cbd0'], ['block', 122, 50, 10, '#8fabc0'], ['block', 142, 34, 9, '#b7a58e'], ['block', 164, 40, 9, '#7f9db5']], boat: 'sail' },
    'Asia/Tokyo': { marks: [['fuji', 58], ['block', 14, 18, 10, '#a4bccd'], ['block', 96, 26, 10, '#c3cbd0'], ['tokyo', 134], ['block', 156, 32, 9, '#8fabc0'], ['block', 170, 24, 10, '#b3c3cc']], bare: true, train: true },
    'Asia/Seoul': { marks: [['namsan', 126], ['block', 16, 28, 9, '#a4bccd'], ['block', 34, 44, 9, '#7f9db5'], ['block', 58, 26, 11, '#c3cbd0'], ['block', 178, 26, 10, '#8fabc0']], train: true },
    'Australia/Sydney': { marks: [['arch', 58], ['opera', 142]], boat: 'ferry' },
    'Europe/London': { marks: [['bigben', 48], ['wheel', 138, 21], ['block', 172, 24, 10, '#a99c8c']], boat: 'ferry' },
    'Europe/Paris': { marks: [['block', 14, 14, 18, '#e2d3b8'], ['block', 40, 16, 16, '#d8c6a6'], ['eiffel', 108], ['block', 146, 15, 18, '#e2d3b8'], ['block', 170, 17, 16, '#d8c6a6']], bare: true, boat: 'ferry' },
    'America/New_York': { marks: [['liberty', 28], ['block', 58, 30, 10, '#a08d7c'], ['block', 72, 40, 9, '#8fabc0'], ['empire', 108], ['block', 126, 32, 10, '#b08a72'], ['block', 142, 46, 8, '#7f9db5'], ['block', 158, 28, 11, '#c0ad98'], ['block', 176, 36, 9, '#9aa9b5']], boat: 'ferry' }
  };
  var ANY = { marks: [['block', 16, 24, 10, '#c98f6b'], ['block', 32, 34, 10, '#7f9db5'], ['block', 48, 26, 11, '#d9b77a'], ['wheel', 90, 17], ['block', 122, 36, 10, '#8fabc0'], ['block', 138, 26, 12, '#c98f6b'], ['block', 156, 42, 9, '#6f94ad'], ['block', 172, 22, 12, '#dcc59b']], boat: 'sail', train: true };

  function city(at) {
    if (!at.bare) FAR.forEach(function (q, i) { box(q[0], SHORE - q[1], q[2], q[1] + .5, GLASS[i % 4]); c.fillStyle = tone('#dce8f0', .3); c.fillRect(q[0], SHORE - q[1], q[2], q[1]); windows(q[0], SHORE - q[1], q[2], q[1], i); });
    else { c.fillStyle = tone('#7aa37c'); c.beginPath(); c.moveTo(0, SHORE + .5); c.lineTo(0, SHORE - 8); c.quadraticCurveTo(50, SHORE - 14, 100, SHORE - 7); c.quadraticCurveTo(150, SHORE - 13, 200, SHORE - 7); c.lineTo(200, SHORE + .5); c.fill(); }
    at.marks.forEach(function (m) { lit = m[0] !== 'block' && m[0] !== 'palm' && m[0] !== 'fuji'; L[m[0]].apply(null, m.slice(1)); });
    lit = false;
    if (at.train) { box(0, SHORE - 3.8, W, 1.6, '#c8cfd4'); for (var i = 0; i < 9; i++) box(8 + i * 24, SHORE - 3, 1.8, 3.4, '#aab4bb'); train(((e.t * 26 + 110) % 420) - 10); }
    box(0, SHORE - .4, W, 3, at.sand ? '#ecd6a4' : '#8f9aa0');
  }
  function water(at) {
    if (e.night > .02) for (var i = 0; i < 12; i++) { // city lights on the water
      c.fillStyle = 'rgba(' + ['255,205,120,', '120,210,255,', '255,150,120,'][i % 3] + e.night * (.2 + .16 * Math.sin(e.t * 2 + i * 1.7)) + ')';
      c.fillRect(8 + i * 16.6 + Math.sin(e.t * 1.4 + i), SHORE + 3, 2.4, 9 + i * 5 % 8);
    }
    if (at.boat) boat(along(5, 78), 85, at.boat);
  }

  window.__rkCity = {
    // m: cp (time of day), night, dull, wet, wind, t (seconds), still, ramp(), sea() to paint the water
    draw: function (ctx, zone, m) {
      c = ctx; e = m;
      var now = m.cp.toFixed(3) + '|' + m.dull.toFixed(2);
      if (now !== madeFor) { made = {}; madeFor = now; }
      ctx.save(); ctx.lineJoin = 'round';
      if (zone === 'Asia/Kathmandu') kathmandu();
      else { var at = CITIES.hasOwnProperty(zone) ? CITIES[zone] : ANY; m.sea(); city(at); water(at); }
      ctx.restore();
    },
    zones: Object.keys(CITIES)
  };
})();
