// Gregg's Week 14 celebration.
// It switches on by itself once the site shows that Gregg has clinched Week 14
// (app.js sends a "pickem:rendered" event after every refresh). Add ?gregg=1 to
// the page address to preview it any time, or ?gregg=0 to keep it off.
(function () {
  'use strict';
  var WEEK = '14';
  var NAME = 'Gregg';
  var params = new URLSearchParams(location.search);
  var force = params.get('gregg');
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var FACTS = [
    'Took the 1-11 Chargers over the Raiders. The Chargers won.',
    'Took the Colts in Philadelphia. Colts 27, Eagles 0.',
    'Took the Bucs in Baltimore. Bucs won 33-32 on a last-second touchdown.',
    'Took the Commanders over the Texans. Commanders won 22-19 in overtime.',
    'Took the Bengals over the Chiefs. Bengals 30, Chiefs 20.',
    'Five upsets picked. Five upsets won.',
  ];

  var started = false, calm = false, rec = '';

  function rendered(last) {
    if (force === '0' || !last || last.fatal) return;
    var isWeek = String(last.sheet && last.sheet.week) === WEEK;
    var path = (last.paths || []).filter(function (p) { return p.name === NAME; })[0];
    var won = isWeek && ((path && path.clinched) || ((last.sheet.weekWinner || []).indexOf(NAME) >= 0));
    if (!won && force !== '1') return;
    var st = (last.stats || []).filter(function (s) { return s.name === NAME; })[0];
    var left = (last.games || []).filter(function (g) { return g.state !== 'post'; }).length;
    rec = st ? (left ? 'Clinched at <b>' + st.w + '-' + st.l + '</b> with ' + left + ' game' + (left > 1 ? 's' : '') + ' to spare' : 'Finished <b>' + st.w + '-' + st.l + '</b>') : '';
    if (!started) { started = true; start(); }
    decorate();
  }
  document.addEventListener('pickem:rendered', function (e) { rendered(e.detail); });

  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

  // ── Start once ─────────────────────────────────────────────
  function start() {
    document.title = '👑 GREGG WINS WEEK 14 👑';
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%91%91%3C/text%3E%3C/svg%3E";
    ticker();
    intro();
    if (!REDUCED) { bouncer(); trail(); }
  }

  function ticker() {
    var items = [
      ['BREAKING: GREGG WINS WEEK 14', 1], ['THE DROUGHT IS OVER', 0], ['ALL HAIL KING GREGG', 1], ['FIVE UPSETS. FIVE HITS.', 0],
      ['COLTS 27, EAGLES 0. GREGG KNEW.', 0], ['BUCS BY ONE ON THE LAST PLAY. GREGG KNEW.', 0], ['COMMANDERS IN OVERTIME. GREGG KNEW.', 0],
      ['THE 1-11 CHARGERS. GREGG KNEW.', 0], ['PLEASE RISE FOR THE CHAMPION', 1], ['EVERYONE ELSE: OUT', 0], ['👑 GREGG 👑 GREGG 👑 GREGG 👑', 1],
    ];
    var one = items.map(function (x) { return '<span' + (x[1] ? ' class="gx-hot"' : '') + '>' + x[0] + '</span>'; }).join('');
    var bar = el('<div class="gx-ticker" role="marquee" aria-label="Gregg wins Week 14"><div class="gx-ticker-inner">' + one + one + '</div></div>');
    document.body.insertBefore(bar, document.body.firstChild);
  }

  // ── The big intro ──────────────────────────────────────────
  function intro() {
    var o = el(
      '<div class="gx-intro" role="dialog" aria-modal="true" aria-label="Gregg wins Week 14">' +
        '<div class="gx-rays"></div><div class="gx-rays gx-rays2"></div>' +
        '<div class="gx-stage">' +
          '<p class="gx-kicker">Breaking news · Breaking news · Breaking news</p>' +
          '<div class="gx-portrait-wrap"><span class="gx-crown" aria-hidden="true">👑</span>' +
            '<img class="gx-portrait" src="assets/gregg.jpg" alt="Gregg, the Week 14 champion">' +
            '<span class="gx-badge-float l" aria-hidden="true">🏆</span><span class="gx-badge-float r" aria-hidden="true">🏈</span></div>' +
          '<h2 class="gx-headline">Gregg wins<br>Week 14</h2>' +
          '<p class="gx-sub">The drought is over</p>' +
          '<p class="gx-record">' + (rec ? rec + ', and hit all five of his upsets.' : 'Hit all five of his upsets.') + '</p>' +
          '<div class="gx-buttons"><button class="gx-btn" data-gx="horn">📯 Sound the Gregg horn</button>' +
          '<button class="gx-btn gx-ghost" data-gx="close">Bow down and enter</button></div>' +
        '</div>' +
      '</div>');
    document.body.appendChild(o);
    document.body.style.overflow = 'hidden';
    var c = canvas(true);
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gx]');
      if (!b) return;
      if (b.dataset.gx === 'horn') { horn(); burst(window.innerWidth / 2, window.innerHeight * 0.4, 90); }
      if (b.dataset.gx === 'close') close();
    });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    function close() {
      if (o.classList.contains('gx-leaving')) return;
      o.classList.add('gx-leaving');
      document.body.style.overflow = '';
      setTimeout(function () { o.remove(); }, 520);
      c.toBack();
      burst(window.innerWidth / 2, window.innerHeight / 3, 140);
    }
    if (REDUCED) return;
    setTimeout(function () { document.body.appendChild(el('<div class="gx-flash"></div>')); }, 900);
    setTimeout(function () { burst(window.innerWidth / 2, window.innerHeight * 0.45, 180); }, 950);
    var fw = 0, iv = setInterval(function () {
      if (++fw > 9 || !o.isConnected) return clearInterval(iv);
      firework(Math.random() * window.innerWidth, window.innerHeight * (0.15 + Math.random() * 0.35));
    }, 650);
    rainFor(9000, 70);
  }

  // ── Confetti, heads and fireworks on one canvas ────────────
  var cv, ctx, parts = [], running = false, raining = 0, rainRate = 0, face = new Image();
  face.src = 'assets/gregg-face.png';
  var EMOJI = ['👑', '🏆', '🏈', '🎉', '⭐', '🍾'];
  var COLORS = ['#ffd54a', '#ffb300', '#fff3b0', '#c4122f', '#ffffff', '#1f8f4e', '#2b6cff'];

  function canvas(front) {
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'gx-canvas';
      document.body.appendChild(cv);
      ctx = cv.getContext('2d');
      if (!ctx) { REDUCED = true; return { toBack: function () {} }; }
      size();
      window.addEventListener('resize', size);
    }
    cv.classList.toggle('gx-behind', !front);
    return { toBack: function () { cv.classList.add('gx-behind'); } };
  }
  function size() { var r = window.devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }

  function add(p) { if (!ctx) return; parts.push(p); if (!running) { running = true; requestAnimationFrame(tick); } }
  function piece(x, y, vx, vy, kind) {
    var k = kind || (Math.random() < 0.12 ? 'head' : Math.random() < 0.3 ? 'emoji' : 'rect');
    return { x: x, y: y, vx: vx, vy: vy, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, k: k, s: k === 'head' ? 34 + Math.random() * 30 : k === 'emoji' ? 22 + Math.random() * 14 : 6 + Math.random() * 6,
      c: COLORS[(Math.random() * COLORS.length) | 0], e: EMOJI[(Math.random() * EMOJI.length) | 0], life: 0, g: 0.18, drag: 0.992, wob: Math.random() * 6 };
  }
  function burst(x, y, n) {
    if (REDUCED) return;
    canvas(!cv || !cv.classList.contains('gx-behind'));
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 10; add(piece(x, y, Math.cos(a) * v, Math.sin(a) * v - 6)); }
  }
  function firework(x, y) {
    var col = COLORS[(Math.random() * COLORS.length) | 0];
    for (var i = 0; i < 70; i++) {
      var a = (i / 70) * Math.PI * 2, v = 3 + Math.random() * 3.5;
      var p = piece(x, y, Math.cos(a) * v, Math.sin(a) * v, 'spark'); p.c = col; p.g = 0.05; p.drag = 0.975; p.s = 3; p.max = 70 + Math.random() * 30; add(p);
    }
  }
  function rainFor(ms, perSec) { if (!ctx) return; raining = Date.now() + ms; rainRate = perSec; if (!running) { running = true; requestAnimationFrame(tick); } }

  var lastT = 0;
  function tick(t) {
    var dt = Math.min(50, t - (lastT || t)); lastT = t;
    var W = innerWidth, H = innerHeight;
    if (Date.now() < raining || (!calm && trickle)) {
      var rate = Date.now() < raining ? rainRate : 0.9;
      var n = rate * dt / 1000; while (n > 0) { if (Math.random() < n) { var p = piece(Math.random() * W, -60, (Math.random() - 0.5) * 2, 1 + Math.random() * 3, Date.now() < raining ? null : (Math.random() < 0.55 ? 'head' : 'emoji')); p.g = 0.06; add(p); } n -= 1; }
    }
    ctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      q.vx *= q.drag; q.vy = q.vy * q.drag + q.g; q.x += q.vx + Math.sin((q.life + q.wob) / 12) * (q.k === 'rect' ? 0.8 : 0.3); q.y += q.vy; q.r += q.vr; q.life++;
      if (q.y > H + 80 || (q.max && q.life > q.max)) { parts.splice(i, 1); continue; }
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r);
      if (q.k === 'head') { if (face.complete) ctx.drawImage(face, -q.s / 2, -q.s / 2, q.s, q.s); }
      else if (q.k === 'emoji') { ctx.font = q.s + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.e, 0, 0); }
      else if (q.k === 'spark') { ctx.globalAlpha = Math.max(0, 1 - q.life / q.max); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(0, 0, q.s, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = q.c; ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); }
      ctx.restore();
    }
    if (parts.length || Date.now() < raining || (!calm && trickle)) requestAnimationFrame(tick);
    else { running = false; lastT = 0; }
  }
  var trickle = false;

  // ── The Gregg horn (made in the browser, no sound file) ────
  var actx;
  function horn() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var now = actx.currentTime;
      [[0, 0.16], [0.22, 0.16], [0.44, 0.9]].forEach(function (b) {
        var g = actx.createGain(), f = actx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 2400;
        g.gain.setValueAtTime(0.0001, now + b[0]); g.gain.exponentialRampToValueAtTime(0.22, now + b[0] + 0.03);
        g.gain.setValueAtTime(0.22, now + b[0] + b[1] - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + b[0] + b[1]);
        g.connect(f); f.connect(actx.destination);
        [415, 523, 622].forEach(function (hz) {
          var o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * 0.96, now + b[0]); o.frequency.linearRampToValueAtTime(hz, now + b[0] + 0.06);
          o.connect(g); o.start(now + b[0]); o.stop(now + b[0] + b[1] + 0.02);
        });
      });
    } catch (e) { /* no sound available */ }
  }

  // ── A Gregg head that bounces around the screen ───────────
  var dvd;
  function bouncer() {
    dvd = el('<button class="gx-dvd" type="button" aria-label="Gregg. Tap for a celebration"></button>');
    document.body.appendChild(dvd);
    var x = 40, y = 120, vx = 2.1, vy = 1.6, hue = 0;
    dvd.addEventListener('click', function () { horn(); var r = dvd.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 80); });
    (function move() {
      if (!dvd.isConnected) return;
      var w = dvd.offsetWidth, W = innerWidth, H = innerHeight;
      x += vx; y += vy;
      if (x <= 0 || x + w >= W) { vx = -vx; x = Math.max(0, Math.min(x, W - w)); hue += 70; }
      if (y <= 40 || y + w >= H) { vy = -vy; y = Math.max(40, Math.min(y, H - w)); hue += 70; }
      dvd.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      dvd.style.filter = 'hue-rotate(' + (hue % 360) + 'deg) saturate(1.2)';
      dvd.style.borderColor = 'hsl(' + ((45 + hue) % 360) + ',100%,60%)';
      requestAnimationFrame(move);
    })();
    trickle = true;
  }

  // Little crowns follow the mouse (not on phones).
  function trail() {
    if (!window.matchMedia('(hover: hover)').matches) return;
    var lastAt = 0;
    document.addEventListener('pointermove', function (e) {
      if (calm || Date.now() - lastAt < 70) return; lastAt = Date.now();
      var s = el('<span class="gx-trail" aria-hidden="true">' + (Math.random() < 0.5 ? '👑' : '✨') + '</span>');
      s.style.left = e.clientX - 10 + 'px'; s.style.top = e.clientY - 10 + 'px';
      document.body.appendChild(s); setTimeout(function () { s.remove(); }, 900);
    });
  }

  // ── Added to the page after every refresh ─────────────────
  var factI = 0, factTimer;
  function decorate() {
    var hero = document.getElementById('hero');
    if (hero && !hero.querySelector('.gx-shrine')) {
      var s = el(
        '<div class="gx-shrine">' +
          '<div class="gx-shrine-pic"><img src="assets/gregg-face.png" alt="Gregg"></div>' +
          '<div><h3>👑 Gregg wins Week 14 👑</h3>' +
          '<p>' + (rec ? rec + '. ' : '') + 'First weekly win in years. Please hold your applause. Actually, don\'t.</p>' +
          '<p class="gx-fact">' + FACTS[factI % FACTS.length] + '</p>' +
          '<div class="gx-row-btns"><button class="gx-btn" type="button" data-gx="replay">🎉 Celebrate again</button>' +
          '<button class="gx-btn gx-ghost" type="button" data-gx="calm">' + (calm ? '🔥 Turn it back up' : '😌 Calm down') + '</button></div></div>' +
        '</div>');
      s.addEventListener('click', function (e) {
        var b = e.target.closest('[data-gx]'); if (!b) return;
        if (b.dataset.gx === 'replay') { horn(); calm = false; burst(innerWidth / 2, innerHeight / 3, 160); rainFor(5000, 60); for (var i = 0; i < 5; i++) setTimeout(function () { firework(Math.random() * innerWidth, innerHeight * (0.15 + Math.random() * 0.3)); }, i * 400); }
        if (b.dataset.gx === 'calm') {
          calm = !calm;
          if (dvd) dvd.style.display = calm ? 'none' : '';
          b.textContent = calm ? '🔥 Turn it back up' : '😌 Calm down';
          if (!calm && !running) { running = true; requestAnimationFrame(tick); }
        }
      });
      hero.insertBefore(s, hero.firstChild);
      clearInterval(factTimer);
      factTimer = setInterval(function () {
        var f = document.querySelector('.gx-fact'); if (!f) return;
        f.style.opacity = 0; setTimeout(function () { factI++; f.textContent = FACTS[factI % FACTS.length]; f.style.opacity = 1; }, 350);
      }, 4200);
    }
    document.querySelectorAll('.stand li, .board tbody tr').forEach(function (tr) {
      var who = tr.querySelector('.who');
      if (who && who.textContent.trim() === NAME && !tr.classList.contains('gx-row')) {
        tr.classList.add('gx-row');
        who.innerHTML = '👑 ' + who.innerHTML + '<span class="gx-champ">Champion</span>';
      }
    });
  }
})();
