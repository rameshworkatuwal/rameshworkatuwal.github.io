/* Site-wide countdown strip.
   Appears on every page once the main countdown (1 Oct 2027, 00:00 GST)
   has 30 days or fewer left, and removes itself when it reaches zero. */
(function(){
  var TARGET = Date.parse('2027-10-01T00:00:00+04:00');
  var SHOW_FROM = 31 * 86400000; // "30 days" is shown while less than 31 full days remain
  var DISMISS_KEY = 'cd30-dismissed';

  function remaining(){ return TARGET - Date.now(); }
  function dismissed(){ try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch(e){ return false; } }

  var css = [
    ':root{--cd30-h:0px}',
    'html.cd30-on body{padding-top:var(--cd30-h)}',
    'html.cd30-on body > nav{top:var(--cd30-h)!important}',
    '.cd30{position:fixed;top:0;left:0;right:0;z-index:10050;overflow:hidden;color:#eff2f8;',
      'font-family:"Space Grotesk","Inter",system-ui,sans-serif;',
      'background:radial-gradient(120% 220% at 0% 0%,rgba(70,220,255,.28),transparent 55%),',
      'radial-gradient(120% 220% at 100% 100%,rgba(154,123,255,.32),transparent 55%),#0a0c18;',
      'border-bottom:1px solid rgba(150,175,215,.18);box-shadow:0 14px 40px -24px rgba(0,0,0,.9);',
      'transform:translateY(-100%);transition:transform .7s cubic-bezier(.19,1,.22,1)}',
    '.cd30.in{transform:none}',
    '.cd30-nobtn .cd30-in{justify-content:center;gap:3rem}',
    '.cd30::before{content:"";position:absolute;left:-60px;top:-70px;width:200px;height:200px;border-radius:50%;',
      'background:linear-gradient(140deg,rgba(70,220,255,.22),rgba(154,123,255,.06));pointer-events:none}',
    '.cd30-in{position:relative;display:flex;align-items:center;justify-content:space-between;gap:1.5rem;',
      'max-width:1180px;margin:0 auto;padding:.7rem 3.2rem .7rem 1.5rem}',
    '.cd30-msg{font-weight:700;font-size:clamp(1rem,1.7vw,1.3rem);letter-spacing:-.01em;white-space:nowrap}',
    '.cd30-msg b{background:linear-gradient(90deg,#46dcff,#9a7bff);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.cd30-clock{display:flex;align-items:flex-start;gap:.55rem}',
    '.cd30-unit{display:flex;flex-direction:column;align-items:center;gap:.3rem}',
    '.cd30-digits{display:flex;gap:.28rem}',
    '.cd30-d{position:relative;width:2.1rem;height:2.6rem;border-radius:.45rem;display:grid;place-items:center;',
      'font-size:1.55rem;font-weight:700;font-variant-numeric:tabular-nums;color:#0a0c18;',
      'background:linear-gradient(180deg,#ffffff 0 50%,#eef1f8 50% 100%);',
      'box-shadow:0 6px 16px -8px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.6) inset;perspective:200px}',
    '.cd30-d::after{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(10,12,24,.12)}',
    '.cd30-d.flip span{display:inline-block;animation:cd30flip .5s cubic-bezier(.19,1,.22,1)}',
    '@keyframes cd30flip{0%{transform:rotateX(90deg);opacity:.2}100%{transform:none;opacity:1}}',
    '.cd30-lbl{font-size:.72rem;font-weight:500;letter-spacing:.06em;color:#aab3c8}',
    '.cd30-sep{font-size:1.4rem;font-weight:700;line-height:2.6rem;color:#46dcff}',
    '.cd30-btn{flex:none;display:inline-flex;align-items:center;padding:.8rem 1.5rem;border-radius:999px;',
      'font-weight:700;font-size:.9rem;letter-spacing:.04em;text-transform:uppercase;text-decoration:none;color:#0a0c18;',
      'background:linear-gradient(90deg,#46dcff,#9a7bff);box-shadow:0 10px 30px -12px rgba(70,220,255,.7);',
      'transition:transform .3s cubic-bezier(.19,1,.22,1),box-shadow .3s}',
    '.cd30-btn:hover{transform:translateY(-2px);box-shadow:0 14px 34px -10px rgba(154,123,255,.8)}',
    '.cd30-x{position:absolute;right:.8rem;top:50%;transform:translateY(-50%);width:1.9rem;height:1.9rem;border:0;',
      'border-radius:50%;background:rgba(255,255,255,.08);color:#cdd3e1;font-size:1.1rem;line-height:1;cursor:pointer}',
    '.cd30-x:hover{background:rgba(255,255,255,.16);color:#fff}',
    '@media (max-width:760px){',
      '.cd30-in{flex-wrap:nowrap;justify-content:space-between;gap:.6rem;padding:.5rem 2.6rem .5rem 16px}',
      '.cd30-nobtn .cd30-in{justify-content:center}',
      '.cd30-msg{display:none}',
      '.cd30-clock{gap:.3rem}',
      '.cd30-digits{gap:.18rem}',
      '.cd30-d{width:1.35rem;height:1.75rem;font-size:1rem;border-radius:.3rem}',
      '.cd30-sep{font-size:.95rem;line-height:1.75rem}',
      '.cd30-unit{gap:.15rem}',
      '.cd30-lbl{font-size:.56rem}',
      '.cd30-btn{padding:.55rem .9rem;font-size:.68rem;letter-spacing:.03em}',
      '.cd30-x{right:.5rem;width:1.6rem;height:1.6rem;font-size:.95rem}',
    '}',
    '@media (max-width:480px){.cd30-long{display:none}.cd30-btn{padding:.55rem .85rem}}',
    '@media (prefers-reduced-motion:reduce){.cd30{transition:none}.cd30-d.flip span{animation:none}}'
  ].join('');

  function two(n){ return (n < 10 ? '0' : '') + n; }

  function build(){
    var onCountdown = /countdown\.html$/.test(location.pathname);
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var el = document.createElement('div');
    el.className = 'cd30' + (onCountdown ? ' cd30-nobtn' : ''); el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Countdown');
    var unit = function(key, label){
      return '<div class="cd30-unit"><div class="cd30-digits" data-u="' + key + '">' +
        '<span class="cd30-d"><span>0</span></span><span class="cd30-d"><span>0</span></span></div>' +
        '<span class="cd30-lbl">' + label + '</span></div>';
    };
    el.innerHTML = '<div class="cd30-in">' +
      '<div class="cd30-msg">Countdown · <b>1 Oct 2027</b></div>' +
      '<div class="cd30-clock" role="timer" aria-live="off">' + unit('d','Days') + '<span class="cd30-sep">:</span>' +
        unit('h','Hours') + '<span class="cd30-sep">:</span>' + unit('m','Minutes') + '</div>' +
      (onCountdown ? '' : '<a class="cd30-btn" href="countdown.html">View<span class="cd30-long">&nbsp;countdown</span></a>') +
      '</div><button class="cd30-x" type="button" aria-label="Hide countdown banner">&times;</button>';
    document.body.insertBefore(el, document.body.firstChild);
    return el;
  }

  function init(){
    if (dismissed()) return;
    if (remaining() <= 0 || remaining() >= SHOW_FROM) return;
    var el = build(), root = document.documentElement;
    var cells = {};
    ['d','h','m'].forEach(function(k){ cells[k] = el.querySelectorAll('[data-u="' + k + '"] .cd30-d'); });
    var last = {};

    function setH(){ root.style.setProperty('--cd30-h', el.offsetHeight + 'px'); }
    function paint(){
      var ms = remaining();
      if (ms <= 0) { hide(); return; }
      var t = Math.floor(ms / 60000); // whole minutes left
      var v = { d: two(Math.floor(t / 1440)), h: two(Math.floor(t / 60) % 24), m: two(t % 60) };
      for (var k in v) {
        for (var i = 0; i < 2; i++) {
          var ch = v[k].charAt(i), id = k + i;
          if (last[id] === ch) continue;
          var c = cells[k][i];
          c.firstChild.textContent = ch;
          if (last[id] !== undefined) { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }
          last[id] = ch;
        }
      }
    }
    var timer;
    function hide(){
      clearInterval(timer); el.classList.remove('in');
      root.classList.remove('cd30-on'); root.style.setProperty('--cd30-h', '0px');
      setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, 700);
    }
    el.querySelector('.cd30-x').addEventListener('click', function(){
      try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch(e){}
      hide();
    });
    paint(); setH(); root.classList.add('cd30-on');
    requestAnimationFrame(function(){ el.classList.add('in'); });
    window.addEventListener('resize', setH);
    timer = setInterval(paint, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
