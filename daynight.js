/* ============================================================
   daynight.js — the only theme switch on the site.
   A small lake scene drawn on a canvas in the top menu. One number
   runs it: p = 0 is day, 1 is night, sunset lies in between, so a
   click half way simply turns the sun around. The choice is kept in
   localStorage (rk_theme) and shared by every page and open tab.

   There are two scenes side by side, each with its own clock: the
   visitor's place and Nepal (just one for visitors in Nepal). In each
   the sun or moon stands where it is in that sky right now, and clouds,
   rain, snow or fog follow the weather there. Clicking either flips the
   theme. The visitor's place and weather share weather.js's saved copy,
   so no page asks twice. With no network the clocks and sun still work
   and the sky is fair.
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
    return function (p, alpha, grey) {
      var i = 0;
      while (i < s.length - 2 && p > s[i + 1][0]) i++;
      var t = clamp((p - s[i][0]) / (s[i + 1][0] - s[i][0])), a = s[i][1], b = s[i + 1][1];
      var c = [0, 1, 2].map(function (k) {
        var v = mix(a[k], b[k], t);
        return Math.round(grey ? mix(v, mix(grey[k], 22 + k * 3, ramp(.3, .9, p)), grey[3]) : v);
      });
      return 'rgba(' + c.join(',') + ',' + (alpha == null ? 1 : alpha) + ')';
    };
  }
  var C = {
    skyTop: track([[0, '#4f8bc9'], [.2, '#77658a'], [.4, '#4d1836'], [.62, '#35102a'], [.82, '#130d1b'], [1, '#080a14']]),
    skyMid: track([[0, '#93c1e8'], [.2, '#d18f8c'], [.4, '#c93a2b'], [.62, '#8c2522'], [.82, '#24131f'], [1, '#0e1120']]),
    skyLow: track([[0, '#e6f2f7'], [.2, '#ffcf9c'], [.4, '#ffab3f'], [.62, '#e0641f'], [.82, '#46221f'], [1, '#1a1e33']]),
    seaTop: track([[0, '#93bbd6'], [.2, '#d99c80'], [.4, '#d9571f'], [.62, '#93341a'], [.82, '#241419'], [1, '#12162a']]),
    seaLow: track([[0, '#46789f'], [.2, '#6d4b5c'], [.4, '#5a1620'], [.62, '#34101a'], [.82, '#110b14'], [1, '#070812']]),
    hill: track([[0, '#527189'], [.2, '#6a4a5c'], [.4, '#5a1a22'], [.62, '#34101a'], [.82, '#120b13'], [1, '#05060d']]),
    sun: track([[0, '#ffffff'], [.2, '#fff0c4'], [.4, '#ffd35c'], [.62, '#ffb03a'], [1, '#ffb03a']]),
    moon: track([[0, '#ffd9a8'], [.72, '#ffd9a8'], [.95, '#ffffff'], [1, '#ffffff']]),
    cloud: track([[0, '#ffffff'], [.2, '#ffd9c4'], [.4, '#ff8a5c'], [.62, '#b0483a'], [.82, '#4a3a4e'], [1, '#48516f']])
  };
  var STARS = [[22, 20, 1.1], [38, 38, .8], [52, 14, 1.2], [66, 30, .9], [80, 46, .8], [88, 18, 1.3], [102, 34, .9],
    [114, 12, 1], [122, 44, .8], [128, 24, 1.1], [30, 50, .7], [180, 22, .8], [60, 48, .7], [96, 52, .7]];

  /* ---------- where the sun is for this visitor ---------- */
  var PLACE_KEY = 'rk_wx_place_v4', DATA_KEY = 'rk_wx_data_v4'; // shared with weather.js
  var FRESH = 10 * 60 * 1000;
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  zone = { 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon', 'Europe/Kiev': 'Europe/Kyiv' }[zone] || zone;
  var zoneCity = zone.indexOf('/') > 0 && !/^Etc/.test(zone) ? zone.split('/').pop().replace(/_/g, ' ') : '';
  var NEPAL = { lat: 27.7172, lon: 85.324 }, NEPAL_KEY = 'rk_wx_nepal_v1';
  function place() {
    var s = read(PLACE_KEY);
    // a place saved before the visitor travelled to another time zone no longer counts
    return s && isFinite(s.lat) && isFinite(s.lon) && s.lat !== null && s.lon !== null && (!s.timezone || !zone || s.timezone === zone) ? s : null;
  }
  // S is the scene being worked on; each() runs through both
  function scene(nepal) {
    return { nepal: nepal, sky: { sx: 100, sy: 28, low: 0, mx: 154, my: 33 }, aim: null, drift: nepal ? 96 : 0, speed: 1,
      land: nepal || zone === 'Asia/Kathmandu' ? 'peaks' : zone === 'Asia/Dubai' ? 'towers' : 'hills',
      wx: { cover: .3, gloom: 0, rain: 0, snow: 0, fog: 0, storm: 0 } };
  }
  var scenes = zone === 'Asia/Kathmandu' ? [scene(false)] : [scene(false), scene(true)], S = scenes[0];
  function each(fn) { scenes.forEach(function (x) { S = x; fn(x); }); }
  function some(fn) { return scenes.some(fn); }
  function locateSun() {
    var here = S.nepal ? NEPAL : place(), sky = S.sky, now = new Date(), rad = Math.PI / 180;
    // no place yet: the clock's offset gives the longitude, a mild latitude does the rest
    var lat = (here ? +here.lat : 25) * rad, lon = here ? +here.lon : -now.getTimezoneOffset() / 4;
    var d = now.getTime() / 864e5 - 10957.5;
    var g = (357.529 + .98560028 * d) * rad;
    var L = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, tilt = 23.439 * rad;
    var dec = Math.asin(Math.sin(tilt) * Math.sin(L)), ra = Math.atan2(Math.cos(tilt) * Math.sin(L), Math.cos(L)) / rad;
    var ha = (((280.46062 + 360.98564737 * d + lon - ra) % 360) + 540) % 360 - 180; // 0 = solar noon
    var c = (Math.sin(-.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
    var half = Math.acos(Math.max(-.9999, Math.min(.9999, c))) / rad;               // sunrise..noon in degrees
    var f = clamp((ha + half) / (2 * half)), up = Math.abs(ha) < half;
    // day mode after dark keeps the sun low on the side it set (or will rise) on
    sky.sx = mix(36, 164, f); sky.sy = mix(51, 29, Math.sin(Math.PI * f));
    sky.low = 1 - ramp(0, .17, Math.min(f, 1 - f));
    if (up) { sky.mx = 154; sky.my = 33; } else {
      var n = ((ha - half + 360) % 360) / (360 - 2 * half);
      sky.mx = mix(46, 156, n); sky.my = mix(42, 28, Math.sin(Math.PI * n));
    }
  }

  /* ---------- what the weather is there ---------- */
  //            cover = clouds, gloom = greyness of the sky
  var KINDS = {
    clear: { cover: 0, gloom: 0 }, mainly: { cover: .3, gloom: 0 }, partly: { cover: .6, gloom: .1 },
    cloudy: { cover: 1, gloom: .72 }, fog: { cover: .5, gloom: .7, fog: 1 }, drizzle: { cover: 1, gloom: .7, rain: .45 },
    rain: { cover: 1, gloom: .82, rain: 1 }, storm: { cover: 1, gloom: .95, rain: 1, storm: 1 }, snow: { cover: 1, gloom: .6, snow: 1 }
  };
  function kind(code) {
    if (code === 0) return 'clear'; if (code === 1) return 'mainly'; if (code === 2) return 'partly'; if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if (code >= 71 && code <= 77 || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return code >= 61 && code <= 82 ? 'rain' : 'mainly';
  }
  var WORDS = { clear: 'Clear', mainly: 'Fair', partly: 'Few clouds', cloudy: 'Overcast', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', storm: 'Thunder', snow: 'Snow' };
  // light, moderate and heavy rain or snow look it
  function strength(code) {
    return [51, 56, 61, 66, 71, 80, 85].indexOf(code) >= 0 ? .55 : [55, 57, 65, 67, 75, 82, 86, 96, 99].indexOf(code) >= 0 ? 1.35 : 1;
  }
  function aimFor(code) {
    var k = KINDS[kind(code)], out = {};
    PARTS.forEach(function (x) { out[x] = (k[x] || 0) * (x === 'rain' || x === 'snow' ? strength(code) : 1); });
    return out;
  }
  var PARTS = ['cover', 'gloom', 'rain', 'snow', 'fog', 'storm'];
  function useWeather(instant) {
    var saved = read(S.nepal ? NEPAL_KEY : DATA_KEY), cur = saved && saved.wx && saved.wx.current, here = S.nepal ? NEPAL : place();
    // an old report, or one for somewhere else, is worse than none
    if (!cur || typeof cur.weather_code !== 'number' || Date.now() - saved.at > 3 * 36e5 || !here || saved.lat !== here.lat || saved.lon !== here.lon) cur = null;
    S.aim = cur ? aimFor(cur.weather_code) : KINDS.mainly;
    S.word = cur ? WORDS[kind(cur.weather_code)] : '';
    S.speed = cur && cur.wind_speed_10m > 0 ? Math.min(4, .7 + cur.wind_speed_10m / 11) : 1; // clouds go as fast as the wind there
    S.temp = cur && typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) + '°' : '';
    if (instant || calm.matches) PARTS.forEach(function (k) { S.wx[k] = S.aim[k] || 0; });
  }
  function json(url) {
    return fetch(url, { mode: 'cors' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function report(at, key) {
    return json('https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(at.lat) + '&longitude=' + encodeURIComponent(at.lon) +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m' +
      '&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto').then(function (data) {
      write(key, { at: Date.now(), lat: at.lat, lon: at.lon, wx: data });
      refresh();
    });
  }
  function fresh(at, key) {
    var saved = read(key);
    return at && saved && saved.wx && saved.lat === at.lat && saved.lon === at.lon && Date.now() - saved.at < FRESH;
  }
  var asking = {};
  function ask(key, work) {
    if (asking[key]) return;
    asking[key] = true;
    work().catch(function () {}).then(function () { asking[key] = false; });
  }
  function askWeather() {
    if (document.hidden || !window.fetch) return;
    if (scenes.length > 1 && !fresh(NEPAL, NEPAL_KEY)) ask(NEPAL_KEY, function () { return report(NEPAL, NEPAL_KEY); });
    // pages with the weather card already load the visitor's own weather; this covers the others
    if (document.querySelector('script[src^="weather.js"]') || fresh(place(), DATA_KEY)) return;
    ask(DATA_KEY, function () {
      var here = place();
      return (here ? Promise.resolve(here) : findPlace()).then(function (at) { return report(at, DATA_KEY); });
    });
  }
  // the time zone's own city: close enough for clouds, and no permission popup
  function findPlace() {
    if (!zoneCity) return Promise.reject(new Error('no city'));
    var city = zoneCity;
    return json('https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=' + encodeURIComponent(city)).then(function (r) {
      var list = (r && r.results) || [];
      if (!list.length) throw new Error('no city');
      var best = list.filter(function (x) { return x.timezone === zone; })[0] || list[0];
      var at = { city: best.name || city, country: best.country || '', lat: best.latitude, lon: best.longitude, timezone: zone, precise: false };
      write(PLACE_KEY, at);
      return at;
    });
  }
  function refresh() { each(function () { locateSun(); useWeather(false); draw(); }); words(); wake(); }

  var ctx, bar, button;
  var p = theme === 'light' ? 0 : 1;
  var clock = 0, last = 0, raf = 0, idleUntil = 0, meteor = -1, hovering = false, onScreen = true;

  function size() {
    var r = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    each(function () {
      var w = Math.round(S.button.offsetWidth * r), h = Math.round(S.button.offsetHeight * r), c = S.canvas;
      if (!w || !h) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      draw();
    });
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

  function puff(x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.arc(x - r * 1.15, y - r * .42, r * .58, 0, 7); ctx.closePath();
    ctx.moveTo(x, y); ctx.arc(x - r * .2, y - r * .72, r * .9, 0, 7); ctx.closePath();
    ctx.moveTo(x, y); ctx.arc(x + r * .95, y - r * .46, r * .64, 0, 7); ctx.closePath();
    ctx.rect(x - r * 1.5, y - r * .5, r * 2.9, r * .6);
    ctx.fill();
  }
  // x, y, size, and how cloudy it must be before this one shows
  var CLOUDS = [[150, 25, 9, .1], [58, 40, 8, .4], [104, 21, 8, .5], [26, 24, 11, .75], [80, 22, 13, .8], [128, 27, 13, .85], [178, 26, 12, .75], [196, 38, 9, .9], [4, 38, 9, .9]];
  var flash = 0;

  // each place has its own horizon: the Himalaya for Nepal, the skyline for Dubai, low hills elsewhere
  var ROCK = track([[0, '#6b87a6'], [.2, '#80627c'], [.4, '#74283a'], [.62, '#42182a'], [.82, '#1b1424'], [1, '#12172c']]);
  var SNOW = track([[0, '#ffffff'], [.2, '#ffdcc8'], [.4, '#ff9d6e'], [.62, '#b85a4c'], [.82, '#5a4c66'], [1, '#76839f']]);
  var RANGE = [[0, 50], [16, 41], [27, 47], [44, 32], [58, 45], [68, 40], [86, 53], [102, 56], [118, 51], [134, 40], [142, 44], [160, 28], [176, 43], [186, 37], [200, 47]];
  var PEAKS = [[16, 41, .5], [44, 32, 1], [68, 40, .55], [134, 40, .6], [160, 28, 1.15], [186, 37, .7]];
  var TOWERS = [[14, 50, 6], [22, 46, 5], [60, 53, 6], [68, 49, 5], [75, 52, 7], [112, 50, 6], [120, 44, 6], [128, 48, 7], [137, 40, 5], [160, 42, 6], [168, 47, 7], [177, 43, 5], [184, 50, 8]];
  function land(cp, night, dull, grey) {
    var i;
    if (S.land === 'peaks') {
      ctx.fillStyle = ROCK(cp, 1, grey(120, 132, 146));
      ctx.beginPath(); ctx.moveTo(0, HORIZON + .5);
      RANGE.forEach(function (q) { ctx.lineTo(q[0], q[1]); });
      ctx.lineTo(W, HORIZON + .5); ctx.fill();
      ctx.fillStyle = SNOW(cp, 1, grey(226, 231, 237));
      PEAKS.forEach(function (q) {
        var x = q[0], y = q[1], k = q[2];
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 7 * k, y + 7.5 * k); ctx.lineTo(x + 3 * k, y + 6 * k); ctx.lineTo(x + 1 * k, y + 10 * k);
        ctx.lineTo(x - 2.5 * k, y + 6.2 * k); ctx.lineTo(x - 7 * k, y + 8 * k); ctx.fill();
      });
      ctx.fillStyle = C.hill(cp, 1, grey(98, 110, 122));
      ctx.beginPath(); ctx.moveTo(0, HORIZON + .5); ctx.lineTo(0, 56); ctx.quadraticCurveTo(30, 53, 62, 58); ctx.quadraticCurveTo(100, 62, 130, 58);
      ctx.quadraticCurveTo(168, 53, 200, 57); ctx.lineTo(200, HORIZON + .5); ctx.fill();
      return;
    }
    if (S.land === 'towers') {
      ctx.fillStyle = C.hill(cp, 1, grey(98, 110, 122));
      ctx.fillRect(0, 58.5, W, HORIZON - 58);
      TOWERS.forEach(function (q) { ctx.fillRect(q[0], q[1], q[2], HORIZON + .5 - q[1]); });
      // Burj Khalifa, in steps up to the needle
      ctx.beginPath(); ctx.moveTo(143.5, HORIZON); ctx.lineTo(144.5, 47); ctx.lineTo(146, 46); ctx.lineTo(146.6, 34); ctx.lineTo(148, 33); ctx.lineTo(149, 15);
      ctx.lineTo(150, 33); ctx.lineTo(151.4, 34); ctx.lineTo(152, 46); ctx.lineTo(153.5, 47); ctx.lineTo(154.5, HORIZON); ctx.fill();
      // Burj Al Arab, the sail
      ctx.beginPath(); ctx.moveTo(38, HORIZON); ctx.lineTo(38, 32); ctx.quadraticCurveTo(51, 43, 50, HORIZON); ctx.fill();
      if (night > 0) { // lit windows
        ctx.fillStyle = 'rgba(255,214,130,' + .85 * night + ')';
        TOWERS.forEach(function (q, n) { for (i = 0; i < 3; i++) if ((n + i) % 3) ctx.fillRect(q[0] + 1.3 + (n + i) % 2 * 2, q[1] + 2.5 + i * 4, 1.4, 1.4); });
        for (i = 0; i < 5; i++) ctx.fillRect(148.3, 34 + i * 5, 1.4, 1.6);
        for (i = 0; i < 4; i++) ctx.fillRect(40.5 + i % 2 * 3, 42 + i * 4, 1.4, 1.4);
      }
      return;
    }
    ctx.fillStyle = C.hill(cp, 1, grey(98, 110, 122));
    ctx.beginPath(); ctx.moveTo(0, HORIZON + .5); ctx.lineTo(0, 55); ctx.quadraticCurveTo(16, 50, 30, 55);
    ctx.quadraticCurveTo(44, 53, 56, 58); ctx.lineTo(74, HORIZON + .5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(116, HORIZON + .5); ctx.quadraticCurveTo(136, 56, 150, 55); ctx.lineTo(168, 48);
    ctx.quadraticCurveTo(182, 53, 200, 55); ctx.lineTo(200, HORIZON + .5); ctx.fill();
  }
  // a few birds cross a fair sky by day
  function birds(cp, night) {
    var a = (1 - ramp(.1, .3, p)) * (1 - clamp(S.wx.cover * 1.6 - .5));
    if (a <= .02 || calm.matches) return;
    ctx.strokeStyle = C.hill(cp, .85 * a); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (var i = 0; i < 3; i++) {
      var x = (S.drift * 4.2 + i * 13 + i * i * 3) % 330 - 40, y = 17 + i * 5 % 9 + Math.sin(clock * .8 + i) * 2, f = 2.4 * Math.sin(clock * 7 + i * 1.7);
      ctx.beginPath(); ctx.moveTo(x - 4.6, y - f); ctx.quadraticCurveTo(x - 2, y - 1.6, x, y); ctx.quadraticCurveTo(x + 2, y - 1.6, x + 4.6, y - f); ctx.stroke();
    }
  }

  function draw() {
    var canvas = S.canvas, sky = S.sky, wx = S.wx;
    if (!canvas || !canvas.width) return;
    ctx = S.ctx;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    // a low sun borrows the first colours of the sunset; grey weather mutes them, the sunset show stays warm
    var cp = p + .2 * sky.low * (1 - wx.gloom * .6) * (1 - ramp(0, .3, p));
    var dull = wx.gloom * (1 - .7 * ramp(.05, .3, p) * (1 - ramp(.55, .85, p)));
    function grey(r, g, b) { return [r, g, b, dull]; }
    var g = ctx.createLinearGradient(0, 0, 0, HORIZON);
    g.addColorStop(0, C.skyTop(cp, 1, grey(98, 111, 127))); g.addColorStop(.55, C.skyMid(cp, 1, grey(143, 154, 167))); g.addColorStop(1, C.skyLow(cp, 1, grey(198, 205, 212)));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 1);

    var night = ramp(.76, 1, p), open = 1 - clamp(wx.cover * 1.15 - .25), i;
    if (night * open > 0) {
      for (i = 0; i < STARS.length; i++) {
        var s = STARS[i];
        ctx.fillStyle = 'rgba(255,255,255,' + night * open * (.6 + .4 * Math.sin(clock * 2 + i * 2.1)) + ')';
        ctx.beginPath(); ctx.arc(s[0], s[1], s[2], 0, 7); ctx.fill();
      }
      if (meteor >= 0) {
        var mx = mix(118, 56, meteor), my = mix(8, 36, meteor), ma = Math.sin(Math.PI * meteor) * night * open;
        var mg = ctx.createLinearGradient(mx, my, mx + 24, my - 11);
        mg.addColorStop(0, 'rgba(255,255,255,' + ma + ')'); mg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = mg; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 24, my - 11); ctx.stroke();
      }
    }

    // sun: from its real place towards the middle, grows, sinks behind the water
    var veil = 1 - .5 * wx.gloom * (1 - ramp(.05, .3, p));
    var sunX = mix(sky.sx, Math.max(74, Math.min(126, sky.sx)), ramp(0, .42, p)), sunR = mix(14, 20, ramp(.1, .4, p));
    var sunY = mix(sky.sy, 46, ramp(.05, .36, p)) + 42 * ramp(.3, .66, p);
    var sunA = 1 - ramp(.62, .7, p);
    // moon: comes up out of the water to its own place in the night
    var rise = ramp(.62, 1, p), moonX = mix(sky.mx - 28, sky.mx, rise), moonY = mix(84, sky.my, rise), moonR = 16;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, HORIZON); ctx.clip();
    if (sunA > 0) {
      glow(sunX, sunY, mix(44, 78, ramp(.1, .4, p)), function (a) { return C.sun(cp, a); }, .75 * sunA * veil);
      var rays = (1 - ramp(.06, .26, p)) * (1 - clamp(wx.gloom * 1.3)) * (1 - .55 * sky.low);
      if (rays > .02) {
        ctx.strokeStyle = C.sun(cp, rays); ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (i = 0; i < 8; i++) {
          var an = i * Math.PI / 4 + p * 3 + clock * .22, r1 = sunR + 5, r2 = sunR + 5 + (4.6 + 1.6 * Math.sin(clock * 2.2 + i * Math.PI)) * rays;
          ctx.beginPath(); ctx.moveTo(sunX + Math.cos(an) * r1, sunY + Math.sin(an) * r1);
          ctx.lineTo(sunX + Math.cos(an) * r2, sunY + Math.sin(an) * r2); ctx.stroke();
        }
      }
      ctx.fillStyle = C.sun(cp, sunA * veil); ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 7); ctx.fill();
    }
    if (rise > 0) {
      glow(moonX, moonY, 46, function (a) { return C.moon(p, a); }, .34 * rise * (1 - .4 * wx.gloom));
      // crescent = outer arc minus an offset circle, as one path (no dark disc over the sky)
      ctx.save(); ctx.translate(moonX, moonY); ctx.rotate(-.55);
      ctx.fillStyle = C.moon(p, 1 - .2 * wx.gloom); ctx.beginPath();
      ctx.arc(0, 0, moonR, -1.18, 1.18, true);
      ctx.arc(9.5, 0, Math.sqrt(Math.pow(moonR * Math.cos(1.18) - 9.5, 2) + Math.pow(moonR * Math.sin(1.18), 2)),
        Math.atan2(moonR * Math.sin(1.18), moonR * Math.cos(1.18) - 9.5),
        Math.atan2(-moonR * Math.sin(1.18), moonR * Math.cos(1.18) - 9.5) + Math.PI * 2, false);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    CLOUDS.forEach(function (c, n) {
      var a = clamp((wx.cover - c[3]) / .12 + .5) * (wx.cover > c[3] ? 1 : 0);
      if (a <= 0) return;
      var span = W + 70, x = (c[0] + S.drift * (1 + n % 3 * .35) + p * 14 + 35) % span - 35;
      a *= mix(n % 2 ? .82 : .94, .9, wx.gloom) * mix(1, .8, night);
      puff(x, c[1], c[2], C.cloud(cp, a, [204 - n % 3 * 14 - wx.rain * 34, 210 - n % 3 * 14 - wx.rain * 32, 218 - n % 3 * 14 - wx.rain * 30, dull * .9 * (1 - night)]));
    });
    if (night > 0 && wx.cover > .1) { // moonlight on the cloud tops, so night clouds read as clouds
      g = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 90);
      g.addColorStop(0, 'rgba(190,205,240,' + .2 * night * wx.cover + ')'); g.addColorStop(1, 'rgba(190,205,240,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON);
    }
    ctx.restore();

    birds(cp, night);
    land(cp, night, dull, grey);

    // water
    g = ctx.createLinearGradient(0, HORIZON, 0, H);
    g.addColorStop(0, C.seaTop(cp, 1, grey(139, 151, 163))); g.addColorStop(1, C.seaLow(cp, 1, grey(82, 96, 111)));
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);
    reflection(sunX, sunR * .95, function (q, a) { return C.sun(cp, a); }, .7 * (1 - ramp(.5, .72, p)) * (1 - .8 * dull));
    reflection(moonX, 12, C.moon, .6 * ramp(.7, .95, p) * (1 - .5 * wx.gloom));

    if (wx.fog > .02) {
      for (i = 0; i < 4; i++) {
        var fy = 34 + i * 11, fx = Math.sin(clock * .3 + i * 1.7) * 16;
        g = ctx.createLinearGradient(0, fy - 9, 0, fy + 9);
        var fc = night > .5 ? '120,130,155,' : '236,240,244,';
        g.addColorStop(0, 'rgba(' + fc + '0)'); g.addColorStop(.5, 'rgba(' + fc + wx.fog * mix(.72, .34, night) + ')'); g.addColorStop(1, 'rgba(' + fc + '0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(100 + fx, fy, 120, 9, 0, 0, 7); ctx.fill();
      }
    }
    if (wx.rain > .02) {
      ctx.strokeStyle = 'rgba(232,242,255,' + Math.min(.85, .4 + .4 * wx.rain) + ')'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
      for (i = 0; i < 26 * wx.rain; i++) {
        var fall = (clock * (1.25 + i % 4 * .12) + i * .377) % 1, rx = (i * 47.3) % 214 - fall * 9, ry = 28 + fall * 62;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 1.7, ry + 8);
      }
      ctx.stroke();
    }
    if (wx.snow > .02) {
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.95, 1.8 * wx.snow) + ')';
      for (i = 0; i < 22 * wx.snow; i++) {
        var sf = (clock * (.16 + i % 5 * .023) + i * .618 + i * i * .137) % 1;
        ctx.beginPath(); ctx.arc((i * 47.3) % 200 + Math.sin(clock + i) * 4, 22 + sf * 70, 1.7 + i % 3 * .4, 0, 7); ctx.fill();
      }
    }
    if (flash > 0 && wx.storm > .5) {
      ctx.fillStyle = 'rgba(225,232,255,' + .28 * flash + ')'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,248,205,' + flash + ')'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(122, 26); ctx.lineTo(113, 41); ctx.lineTo(121, 41); ctx.lineTo(111, 59); ctx.stroke();
    }

    // glass: soft shade under the top edge, bright lip at the bottom
    g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(10,14,28,.26)'); g.addColorStop(.16, 'rgba(10,14,28,0)');
    g.addColorStop(.9, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.2)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- the loop only runs while something moves ---------- */
  function frame(now) {
    raf = 0;
    var dt = Math.min(70, last ? now - last : 16); last = now;
    clock += dt / 1000;
    var goal = theme === 'light' ? 0 : 1;
    if (p !== goal) {
      p = goal > p ? Math.min(1, p + dt / DURATION) : Math.max(0, p - dt / DURATION);
      if (p === 1 && open()) meteor = 0;
      idleUntil = now + 900;
    }
    var settling = false;
    each(function () { S.drift += dt / 1000 * S.speed * 1.6; });
    each(function () { PARTS.forEach(function (k) {
      var to = S.aim[k] || 0, wx = S.wx;
      if (Math.abs(to - wx[k]) < .004) wx[k] = to;
      else { wx[k] += (to - wx[k]) * Math.min(1, dt / 420); settling = true; }
    }); });
    if (flash > 0) flash = Math.max(0, flash - dt / 420);
    if (meteor >= 0) { meteor += dt / 850; if (meteor >= 1) meteor = -1; }
    each(draw);
    if (p !== goal || meteor >= 0 || hovering || settling || flash > 0 || now < idleUntil) raf = requestAnimationFrame(frame);
    else if (alive() && !slow) slow = setTimeout(function () { slow = 0; if (alive() && !raf) raf = requestAnimationFrame(frame); }, 45);
    else last = 0;
  }
  // rays, water, birds, clouds, rain and snow keep moving, at a gentle rate and only while they can be seen
  var slow = 0;
  function alive() { return onScreen && !document.hidden && !calm.matches; }
  function open() { return some(function (x) { return x.wx.cover < .7; }); }
  function wake() { if (!raf && !calm.matches) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ---------- switching ---------- */
  function label() {
    button.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
    each(function () { S.button.title = theme === 'dark' ? 'Switch to day' : 'Switch to night'; });
  }
  function settle(t) { // no show: other tab, back button, reduced motion
    theme = t; apply(t); label(); p = t === 'light' ? 0 : 1; meteor = -1; each(draw);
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

  /* ---------- the words beside each scene ---------- */
  function two(n) { return n < 10 ? '0' + n : '' + n; }
  function put(node, text) { if (node.textContent !== text) { node.textContent = text; return true; } return false; }
  function tick() {
    var now = new Date(), np = new Date(now.getTime() + 345 * 6e4); // Nepal is UTC+5:45 all year
    each(function () {
      put(S.hm, S.nepal ? two(np.getUTCHours()) + ':' + two(np.getUTCMinutes()) : two(now.getHours()) + ':' + two(now.getMinutes()));
      put(S.sec, ':' + two(now.getSeconds()));
    });
  }
  function words() {
    var here = place(), moved = false;
    each(function () {
      if (put(S.name, S.nepal ? 'Nepal' : (here && here.city) || zoneCity || 'Here')) moved = true;
      if (put(S.deg, S.temp || '')) moved = true;
      if (put(S.word_, S.word || '')) moved = true;
    });
    tick();
    // the weather card (weather.js) opens under the visitor's half
    var card = document.querySelector('nav .wx');
    if (card && card.parentNode !== bar) bar.appendChild(card);
    S = scenes[0]; S.info.disabled = !card || card.hidden;
    if (moved) fit();
  }
  // give up detail step by step until the menu row fits, whatever the city is called
  function fit() {
    var row = bar.parentNode, cs = getComputedStyle(row), kids = row.children;
    var room = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    function need() {
      var sum = 0;
      for (var i = 0; i < kids.length; i++) {
        var k = getComputedStyle(kids[i]);
        if (k.display === 'none' || k.position === 'absolute' || k.position === 'fixed') continue;
        sum += kids[i].offsetWidth + 14;
      }
      return sum;
    }
    for (var step = 0; step <= 4; step++) {
      row.setAttribute('data-sky', step);
      if (need() <= room) break;
    }
    if (step > 4) row.setAttribute('data-sky', 4);
    size();
  }

  function openCard(e) {
    var pill = bar.querySelector('.wx-pill');
    if (!pill) return;
    e.stopPropagation(); // weather.js closes the card on any click outside it
    pill.click();
  }

  function build() {
    var nav = document.querySelector('body > nav') || document.querySelector('nav');
    if (!nav || document.getElementById('themeToggle')) return;
    var row = nav.querySelector('.nav-in') || nav, logo = row.querySelector('.nav-logo, .logo');
    bar = document.createElement('div'); bar.className = 'dn-bar';
    each(function () {
      var part = document.createElement('div'), b = document.createElement('button');
      part.className = 'dn-part';
      b.type = 'button'; b.className = 'dn';
      if (S.nepal) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); } // same switch: one stop is enough for keyboards
      else { b.id = 'themeToggle'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Night mode'); button = b; }
      S.button = b; S.canvas = document.createElement('canvas'); S.canvas.setAttribute('aria-hidden', 'true');
      S.ctx = S.canvas.getContext('2d'); b.appendChild(S.canvas);
      S.info = document.createElement(S.nepal ? 'span' : 'button'); S.info.className = 'dn-info';
      if (!S.nepal) { S.info.type = 'button'; S.info.title = 'Weather'; S.info.disabled = true; S.info.addEventListener('click', openCard); }
      [['name', 'hm', 'sec'], ['deg', 'word_']].forEach(function (names) { // who and when, over what it is like there
        var line = document.createElement('span'); line.className = 'dn-line'; S.info.appendChild(line);
        names.forEach(function (k) { S[k] = document.createElement('span'); S[k].className = 'dn-' + k.replace('_', ''); line.appendChild(S[k]); });
      });
      part.appendChild(b); part.appendChild(S.info); bar.appendChild(part);
      locateSun(); useWeather(true);
      b.addEventListener('click', flip);
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; wake(); } });
      b.addEventListener('pointerleave', function () { hovering = false; });
    });
    row.insertBefore(bar, logo ? logo.nextSibling : row.firstChild);
    label(); words(); fit();
    setInterval(function () { if (!document.hidden && onScreen) tick(); }, 1000);
    window.addEventListener('load', fit); // the menu gains its search chip and ☰ button after us
    setTimeout(fit, 700);
    window.addEventListener('resize', fit);
    window.addEventListener('storage', function (e) { if (e.key === KEY && stored() !== theme) settle(stored()); });
    window.addEventListener('pageshow', function (e) { if (e.persisted && stored() !== theme) settle(stored()); });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; if (alive()) wake(); }).observe(bar);
    // at night a shooting star crosses now and then
    setInterval(function () {
      if (p === 1 && theme === 'dark' && onScreen && !document.hidden && !calm.matches && meteor < 0 && open()) { meteor = 0; wake(); }
      if (some(function (x) { return x.wx.storm > .5; }) && onScreen && !document.hidden && !calm.matches) { flash = 1; wake(); }
    }, 9000);
    // the sun moves on every minute; the weather is asked again once it is ten minutes old
    setInterval(function () { if (!document.hidden) { refresh(); askWeather(); } }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { refresh(); askWeather(); } });
    window.addEventListener('rk:weather', refresh);
    wake(); askWeather();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
