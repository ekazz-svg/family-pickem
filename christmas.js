// Christmas week, turned all the way up.
// Runs only while <html data-holiday="christmas"> is set (holidayTheme in config.js,
// or ?holiday=christmas to preview). What it adds:
//   - the header: Santa's sleigh over the family village. The reindeer are the players
//     in standings order (leaders get the red nose); drop presents down the chimneys.
//   - the light string across the top: every bulb plays a note.
//   - the fireplace: a stocking per player filled from their real wins and losses,
//     a tree to decorate, a cat, cookies.
//   - five hidden elves, snow on every card, hats on the helmets.
// Scores, picks and standings stay on plain solid cards, and nothing moves over them
// unless someone taps something. Colors and layout are in christmas.css.
(function () {
  'use strict';
  var ROOT = document.documentElement;
  if (ROOT.getAttribute('data-holiday') !== 'christmas') return;
  var head = document.querySelector('.masthead');
  var wrap = head && head.querySelector('.wrap');
  if (!wrap) return;

  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var TAU = Math.PI * 2;
  var last = null; // the latest results, from app.js

  // ── Small helpers ──────────────────────────────────────────
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function names(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  // A player's jersey colors, read from the .k0–.k11 classes in index.html.
  var probe = el('<span class="xm-probe"></span>');
  document.body.appendChild(probe);
  function jersey(name) {
    var I = window.PICKEM_INTERNALS;
    probe.className = 'xm-probe ' + (I && last ? I.kit(name) : '');
    var cs = getComputedStyle(probe);
    return { c: cs.getPropertyValue('--c').trim() || '#b3202c', on: cs.getPropertyValue('--on').trim() || '#fff' };
  }
  var LIGHTS = ['#ff5148', '#ffcb3d', '#45d68a', '#58b7ff', '#ff83c6'];

  // ══ Sound ═══════════════════════════════════════════════════
  // All made in the browser. Nothing plays until someone taps something.
  var Sound = (function () {
    var ac = null, out = null, muted = store.get('pickem.xmasMute') === '1', noiseBuf = null;
    function on() {
      if (muted) return false;
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          out = ac.createGain(); out.gain.value = 0.5;
          var comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
          noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
          var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ac.state === 'suspended') ac.resume();
        return true;
      } catch (e) { return false; }
    }
    function tone(type, f, t, dur, vol, to, dest) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(t, dur, vol, type, freq, q) {
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
    }
    // A music-box note: a sine with bright partials that fade faster.
    function bell(f, t, vol, dest) {
      [[1, 1, 1.5], [2, 0.35, 0.9], [3.01, 0.22, 0.5], [5.4, 0.1, 0.22]].forEach(function (p) { tone('sine', f * p[0], t, p[2], vol * p[1], 0, dest); });
    }
    function ho(t, f, dur) { // "ho": a breath, then a deep voice through two "oh" formants
      noise(t, 0.09, 0.1, 'bandpass', 900, 0.8);
      var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.12, t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + dur);
      g.gain.setValueAtTime(0.0001, t + 0.04); g.gain.exponentialRampToValueAtTime(1, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      [[430, 5, 1.1], [820, 7, 0.75], [2500, 9, 0.08]].forEach(function (b) {
        var bp = ac.createBiquadFilter(), bg = ac.createGain(); bp.type = 'bandpass'; bp.frequency.value = b[0]; bp.Q.value = b[1]; bg.gain.value = b[2];
        g.connect(bp); bp.connect(bg); bg.connect(out);
      });
      o.connect(g); o.start(t); o.stop(t + dur + 0.05);
    }
    var api = {
      muted: function () { return muted; },
      setMuted: function (m) { muted = m; store.set('pickem.xmasMute', m ? '1' : '0'); if (m) api.stopSong(); },
      note: function (f) { if (on()) bell(f, ac.currentTime, 0.34); },
      hoho: function () { if (!on()) return; var t = ac.currentTime + 0.02; ho(t, 128, 0.32); ho(t + 0.36, 118, 0.32); ho(t + 0.72, 104, 0.62); },
      jingle: function () { if (!on()) return; for (var i = 0; i < 5; i++) { var t = ac.currentTime + i * 0.11; noise(t, 0.09, 0.09, 'highpass', 7200); tone('sine', 5200 + (i % 2) * 700, t, 0.12, 0.05); tone('sine', 6900, t, 0.1, 0.03); } },
      whistle: function () { if (on()) tone('sine', 1250, ac.currentTime, 0.5, 0.07, 420); },
      chime: function () { if (!on()) return; [784, 988, 1175, 1568].forEach(function (f, i) { bell(f, ac.currentTime + i * 0.075, 0.2); }); },
      boing: function () { if (on()) { tone('triangle', 190, ac.currentTime, 0.16, 0.25, 380); tone('triangle', 380, ac.currentTime + 0.12, 0.2, 0.18, 150); } },
      puff: function () { if (on()) { noise(ac.currentTime, 0.2, 0.28, 'lowpass', 900); } },
      crackle: function () { if (!on()) return; for (var i = 0; i < 9; i++) noise(ac.currentTime + Math.random() * 0.5, 0.03, 0.3, 'bandpass', rnd(900, 3800), 3); },
      giggle: function () { if (!on()) return; for (var i = 0; i < 6; i++) tone('triangle', 900 + (i % 2) * 220 - i * 25, ac.currentTime + i * 0.085, 0.075, 0.16, 1150 + (i % 2) * 180); },
      munch: function () { if (!on()) return; for (var i = 0; i < 3; i++) noise(ac.currentTime + i * 0.13, 0.07, 0.35, 'bandpass', 1700, 1.4); },
      purr: function () { if (!on()) return; for (var i = 0; i < 22; i++) noise(ac.currentTime + i * 0.045, 0.035, 0.22, 'lowpass', 240); tone('sine', 620, ac.currentTime, 0.28, 0.1, 880); },
      boom: function () { if (on()) { noise(ac.currentTime, 0.5, 0.26, 'lowpass', 420); noise(ac.currentTime + 0.12, 0.6, 0.05, 'highpass', 5000); } },
      playSong: null, stopSong: function () {},
    };
    // Carols, all long out of copyright. Each entry is [note, beats].
    var N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    api.freq = function (n) { var m = /^([A-G])(b?)(\d)$/.exec(n); return 440 * Math.pow(2, (N[m[1]] - (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
    function song(s) { return s.trim().split(/\s+/).map(function (x) { var p = x.split(':'); return [p[0], +p[1]]; }); }
    api.SONGS = [
      { name: 'Jingle Bells', bpm: 200, tune: song('E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 ' +
        'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4'),
        bass: song('C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 F3:2 C4:2 C3:2 G3:2 D3:2 A3:2 G3:2 D3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 F3:2 C4:2 C3:2 G3:2 G3:2 D3:2 C3:4') },
      { name: 'Joy to the World', bpm: 116, tune: song('C5:1 B4:.75 A4:.25 G4:1.5 F4:.5 E4:1 D4:1 C4:1.5 G4:.5 A4:1.5 A4:.5 B4:1.5 B4:.5 C5:2.5 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 E4:.5 ' +
        'E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 G4:1.5 F4:.25 E4:.25 D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 F4:1.5 E4:.25 D4:.25 C4:.5 C5:1 A4:.5 G4:.75 F4:.25 E4:.5 F4:.5 E4:1 D4:1 C4:2'),
        bass: song('C3:2 E3:2 G3:2 C3:2 F3:2 G3:2 C3:2 C3:2 C3:2 C3:2 C3:2 C3:2 C3:2 C3:2 G3:2 G3:2 C3:2 C3:2 G3:2 C3:2') },
      { name: 'Deck the Halls', bpm: 184, tune: song('C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 ' +
        'G4:1.5 A4:.5 Bb4:1 G4:1 A4:1.5 Bb4:.5 C5:1 G4:1 A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 E5:1 D5:1 C5:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 A4:1 G4:1 F4:2'),
        bass: song('F3:2 F3:2 F3:2 F3:2 C3:2 F3:2 C3:2 F3:2 F3:2 F3:2 F3:2 F3:2 C3:2 F3:2 C3:2 F3:2 C3:2 C3:2 F3:2 C3:2 F3:2 F3:2 G3:2 C3:2 F3:2 F3:2 F3:2 F3:2 Bb3:2 F3:2 C3:2 F3:2') },
      { name: 'We Wish You a Merry Christmas', bpm: 176, tune: song('C4:1 F4:1 F4:.5 G4:.5 F4:.5 E4:.5 D4:1 D4:1 D4:1 G4:1 G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 C4:1 A4:1 A4:.5 Bb4:.5 A4:.5 G4:.5 F4:1 D4:1 C4:.5 C4:.5 D4:1 G4:1 E4:1 F4:2 ' +
        'C4:1 F4:1 F4:1 F4:1 E4:2 E4:1 F4:1 E4:1 D4:1 C4:2 G4:1 A4:1 G4:1 F4:1 C5:1 C4:1 C4:.5 C4:.5 D4:1 G4:1 E4:1 F4:3'),
        bass: song('C3:1 F3:3 Bb3:3 G3:3 C3:3 A3:3 D3:3 Bb3:1 C3:2 F3:3 F3:3 C3:3 G3:3 C3:3 F3:3 F3:3 Bb3:1 C3:2 F3:3') },
    ];
    var current = null;
    api.stopSong = function () {
      if (!current) return;
      var c = current; current = null; c.timers.forEach(clearTimeout);
      try { c.gain.gain.setTargetAtTime(0, ac.currentTime, 0.06); } catch (e) { /* already closed */ }
      setTimeout(function () { c.gain.disconnect(); }, 500);
      if (c.done) c.done();
    };
    api.playSong = function (i, onNote, done) {
      api.stopSong();
      if (!on()) return false;
      var s = api.SONGS[i], beat = 60 / s.bpm, t0 = ac.currentTime + 0.12, g = ac.createGain(), me = { gain: g, timers: [], done: done };
      g.connect(out); current = me;
      var b = 0;
      s.tune.forEach(function (n) {
        bell(api.freq(n[0]) * 2, t0 + b * beat, 0.27, g); bell(api.freq(n[0]), t0 + b * beat, 0.12, g);
        me.timers.push(setTimeout(onNote, (0.12 + b * beat) * 1000, n[0])); b += n[1];
      });
      var end = b; b = 0;
      s.bass.forEach(function (n) { if (b < end) tone('triangle', api.freq(n[0]), t0 + b * beat, 0.7, 0.13, 0, g); b += n[1]; });
      me.timers.push(setTimeout(function () { if (current === me) api.stopSong(); }, (end * beat + 1) * 1000));
      return true;
    };
    api.playing = function () { return !!current; };
    return api;
  })();

  // ══ The effects layer ═══════════════════════════════════════
  // One full-window canvas for whatever a tap sets off. It never takes taps itself.
  var FX = (function () {
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), parts = [], running = false, prev = 0, W = 0, H = 0;
    cv.className = 'xm-fx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    function size() { var r = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; c.setTransform(r, 0, 0, r, 0, 0); }
    size(); addEventListener('resize', size);
    function add(p) {
      if (REDUCED || !c) return;
      if (parts.length > 900) parts.splice(0, 60);
      parts.push(Object.assign({ vx: 0, vy: 0, g: 0, drag: 0.99, r: 0, vr: 0, s: 5, life: 1, t: 0, k: 'dot', col: '#fff' }, p));
      if (!running) { running = true; prev = 0; requestAnimationFrame(tick); }
    }
    function tick(now) {
      var dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016; prev = now;
      c.clearRect(0, 0, W, H);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i]; p.t += dt;
        if (p.t > p.life) { parts.splice(i, 1); if (p.end) p.end(p); continue; }
        if (p.draw) { p.draw(c, p, dt); continue; }
        var d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = clamp((p.life - p.t) / (p.life * 0.4), 0, 1);
        if (p.k === 'dot') dot(c, 0, 0, p.s, p.col);
        else if (p.k === 'star') star(c, 0, 0, p.s, p.col);
        else if (p.k === 'bit') { c.fillStyle = p.col; c.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); }
        else if (p.k === 'gift') gift(c, p.s, p.col, p.col2);
        else if (p.k === 'cane') { c.scale(p.s / 10, p.s / 10); cane(c, 20); }
        else if (p.k === 'emoji') { c.font = p.s + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.e, 0, 0); }
        c.restore();
      }
      if (parts.length) requestAnimationFrame(tick); else { running = false; c.clearRect(0, 0, W, H); }
    }
    var api = {
      add: add,
      puff: function (x, y, n) { for (var i = 0; i < n; i++) add({ x: x + rnd(-14, 14), y: y + rnd(-5, 5), vx: rnd(-110, 110), vy: rnd(-150, 10), g: 420, s: rnd(2, 6), life: rnd(0.5, 1.1), col: pick(['#fff', '#e3f0fb', '#cfe3f5']) }); },
      sparkle: function (x, y, n, cols) { for (var i = 0; i < n; i++) { var a = rnd(0, TAU), v = rnd(40, 260); add({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, drag: 0.96, k: 'star', s: rnd(3, 8), r: a, vr: rnd(-6, 6), life: rnd(0.6, 1.3), col: pick(cols || ['#ffe27a', '#fff6cf', '#ffcb3d']) }); } },
      party: function (x, y, n) {
        for (var i = 0; i < n; i++) {
          var a = rnd(-Math.PI, 0), v = rnd(180, 760), k = pick(['bit', 'bit', 'bit', 'star', 'gift', 'cane']);
          add({ x: x, y: y, vx: Math.cos(a) * v * 0.8, vy: Math.sin(a) * v, g: 620, drag: 0.985, k: k, s: k === 'gift' ? rnd(12, 20) : k === 'cane' ? rnd(8, 12) : rnd(3, 6), col: pick(['#d4202f', '#1d8a55', '#ffcb3d', '#fff']), col2: '#ffe9a8', r: rnd(0, 6), vr: rnd(-7, 7), life: rnd(1.8, 3.2) });
        }
      },
      firework: function (x, y) {
        var col = pick(LIGHTS), col2 = pick(['#fff', '#ffe9a8']);
        for (var i = 0; i < 64; i++) { var a = i / 64 * TAU, v = (i % 2 ? 330 : 200) * rnd(0.9, 1.1); add({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 110, drag: 0.955, k: i % 4 ? 'dot' : 'star', s: i % 4 ? 2.6 : 6, life: rnd(1, 1.7), col: i % 2 ? col : col2 }); }
      },
      toy: function (x, y, e) { add({ x: x, y: y, vx: rnd(-70, 70), vy: -430, g: 700, drag: 1, k: 'emoji', e: e, s: 38, vr: rnd(-5, 5), life: 1.5 }); },
      width: function () { return W; }, height: function () { return H; },
    };
    // A snowball thrown from the bottom of the window.
    api.snowball = function (x, y) {
      Sound.puff();
      var x0 = W / 2 + (x < W / 2 ? 120 : -120), y0 = H + 20;
      add({ life: 0.34, draw: function (c, p) { var k = p.t / p.life, s = 24 - 15 * k; dot(c, x0 + (x - x0) * k, y0 + (y - y0) * k - Math.sin(k * Math.PI) * 90, s, '#f6fbff'); }, end: function () {
        api.puff(x, y, 22);
        var lumps = []; for (var i = 0; i < 9; i++) lumps.push([rnd(-17, 17), rnd(-15, 15), rnd(5, 13)]);
        add({ life: 2.6, draw: function (c, p) { c.globalAlpha = clamp((p.life - p.t) / 1.2, 0, 0.95); lumps.forEach(function (l) { dot(c, x + l[0], y + l[1] + p.t * 7, l[2], '#f2f9ff'); }); c.globalAlpha = 1; } });
      } });
    };
    return api;
  })();

  // ══ Drawing ═════════════════════════════════════════════════
  var paths = {};
  function pth(d) { return paths[d] || (paths[d] = new Path2D(d)); }
  function fill(c, d, col) { c.fillStyle = col; c.fill(pth(d)); }
  function line(c, d, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(pth(d)); }
  function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, rot, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function box(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); }
  function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, q = i % 2 ? r * 0.36 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function star5(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function glow(c, x, y, r, col, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  function gift(c, s, col, rib) {
    box(c, -s / 2, -s / 2, s, s, s * 0.12, col || '#d4202f'); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-s / 2, s * 0.22, s, s * 0.28);
    c.fillStyle = rib || '#ffe07a'; c.fillRect(-s * 0.1, -s / 2, s * 0.2, s); c.fillRect(-s / 2, -s * 0.12, s, s * 0.2);
    oval(c, -s * 0.2, -s * 0.6, s * 0.22, s * 0.13, 0.5, rib || '#ffe07a'); oval(c, s * 0.2, -s * 0.6, s * 0.22, s * 0.13, -0.5, rib || '#ffe07a'); dot(c, 0, -s * 0.52, s * 0.09, '#fff3c4');
  }
  function striped(c, d, w) { // a candy-cane stroke
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = w; c.stroke(pth(d));
    c.save(); c.setLineDash([w * 0.9, w * 0.9]); c.strokeStyle = '#d4202f'; c.lineWidth = w; c.stroke(pth(d)); c.restore();
  }
  function cane(c, h) { var d = 'M0 0 V' + -h + ' a' + h * 0.24 + ' ' + h * 0.24 + ' 0 0 1 ' + h * 0.48 + ' 0'; line(c, d, 'rgba(20,30,60,.35)', h * 0.24); striped(c, d, h * 0.19); }
  function ball(c, r) { // a football
    oval(c, 0, 0, r, r * 0.62, 0, '#8a4b25'); c.strokeStyle = '#fff'; c.lineWidth = r * 0.13; c.beginPath(); c.moveTo(-r * 0.42, 0); c.lineTo(r * 0.42, 0);
    for (var i = -1; i < 2; i++) { c.moveTo(i * r * 0.26, -r * 0.2); c.lineTo(i * r * 0.26, r * 0.2); } c.stroke();
  }

  // One reindeer, facing right. (0,0) is the middle of the body; about 58 wide.
  function leg(c, x, y, a, b, col) {
    c.save(); c.translate(x, y); c.rotate(-a); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 4.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 8.5); c.stroke();
    c.translate(0, 8.5); c.rotate(-b); c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke(); box(c, -2.2, 8, 5, 3.4, 1, '#33211a'); c.restore();
  }
  var COATS = [['#a9713f', '#d9ae7c', '#7d4f29'], ['#94602f', '#cfa06b', '#6c421d'], ['#b98350', '#e6c094', '#8a5b32'], ['#855636', '#c39a72', '#5f3a22']];
  function deer(c, o) {
    var k = COATS[o.coat % 4], ph = o.ph, s = Math.sin;
    c.save(); c.rotate(-0.06 + 0.05 * s(ph));
    leg(c, 8, 3, 0.7 * s(ph + 0.5) + 0.25, -0.35 - 0.8 * Math.max(0, s(ph + 1.9)), k[2]);
    leg(c, -10, 2, 0.7 * s(ph + 3.1) - 0.1, -0.25 - 0.6 * Math.max(0, s(ph + 4.4)), k[2]);
    line(c, 'M19 -31 C15 -38 14 -44 17 -50 M16 -41 L10 -45 M16.5 -46 L22 -51', '#8d6a45', 2.6);
    oval(c, -20, -7, 5, 3.4, 0.7 + 0.35 * s(ph * 2), k[1]); oval(c, -19, -6.5, 4, 2.4, 0.7, k[0]);
    fill(c, 'M-18 -3 C-19 -12 -8 -13 0 -11 C6 -10 10 -14 14 -12 C19 -8 17 3 11 5.5 C3 9 -6 8 -12 6.5 C-17 5 -18 1 -18 -3Z', k[0]);
    fill(c, 'M-12 6.2 C-6 8 3 8.6 11 5.5 C5 4 -5 2.6 -12 6.2Z', k[1]);
    fill(c, 'M6 -9 C11 -14 13 -20 16 -27 L25 -21 C23 -13 20 -5 14 2 Z', k[0]);
    fill(c, 'M17 -4 C21 -10 23 -15 24.5 -21 L20 -20 C19 -14 17 -9 14 -3Z', k[1]);
    leg(c, 11, 4, 0.7 * s(ph) + 0.25, -0.35 - 0.8 * Math.max(0, s(ph + 1.4)), k[0]);
    leg(c, -13, 3, 0.7 * s(ph + 2.6) - 0.1, -0.25 - 0.6 * Math.max(0, s(ph + 3.9)), k[0]);
    // blanket in the player's jersey color
    fill(c, 'M-12 -13 C-6 -14 2 -12.5 6 -11.5 C8 -5 7 1 4 5.5 C-2 7 -8 6 -12 4.5 C-14 -1 -14 -8 -12 -13Z', '#ffd45e');
    fill(c, 'M-10.6 -13 C-5 -13.6 1 -12.4 4.6 -11.4 C6.2 -5 5.4 -1 2.8 2.8 C-2 4 -7 3.4 -10.6 2 C-12 -2 -12 -8 -10.6 -13Z', o.col);
    // head
    c.save(); c.translate(20, -27); c.rotate(0.05 * s(ph + 1));
    oval(c, -5, -5, 6.4, 2.7, 0.5, k[2]); oval(c, -4.6, -4.8, 4.4, 1.5, 0.5, '#e9b9a4');
    oval(c, 4, 0, 9, 6.6, 0.32, k[0]); oval(c, 10, 3, 5.4, 4.3, 0.2, k[1]);
    line(c, 'M9 6.2 C11 7.4 13 7 14.4 5.6', '#6b4425', 1);
    dot(c, 4.6, -2, 2.1, '#fff'); dot(c, 5.2, -1.8, 1.5, '#1e1411'); dot(c, 5.7, -2.4, 0.55, '#fff');
    line(c, 'M0 -6 C-3 -13 -3 -20 1 -26 M-1.6 -14 L-8 -18 M-1.6 -19 L5 -24', '#c79a68', 2.9);
    if (o.red) { glow(c, 15, 1.4, 20 + 3 * s(o.t * 5), '#ff3a30', 0.85); dot(c, 15, 1.4, 3.7, '#ff2d2d'); dot(c, 14, 0.2, 1.2, '#ffd0cc'); } else { oval(c, 14.6, 1.2, 2.4, 2, 0.2, '#2b1a14'); }
    c.restore();
    // collar and bells
    line(c, 'M9 -14 C13 -11 18 -10 22 -13', '#c81f2d', 4.2); dot(c, 13, -9.6, 1.7, '#ffd45e'); dot(c, 17, -9, 1.7, '#ffd45e'); dot(c, 21, -10.4, 1.7, '#ffd45e');
    c.restore();
  }

  // Santa and the sleigh, facing right. (0,0) is the middle of the sleigh floor.
  function sleigh(c, o) {
    var t = o.t, s = Math.sin, wave = o.ho > 0 ? s(t * 16) * 0.35 - 0.5 : s(t * 2) * 0.05;
    line(c, 'M-46 19 H34 C48 19 56 11 52 3', '#f0bd3c', 3.6); line(c, 'M-30 8 L-33 19 M24 7 L27 19', '#d79d24', 3);
    // the sack, with things sticking out
    c.save(); c.translate(-27, -20);
    c.save(); c.translate(-11, -28); c.rotate(-0.3); gift(c, 17, '#2f9e63', '#fff2c9'); c.restore();
    c.save(); c.translate(9, -30); c.rotate(-0.7); ball(c, 11); c.restore();
    c.save(); c.translate(-1, -25); c.rotate(-0.12); cane(c, 21); c.restore();
    c.save(); c.translate(15, -20); c.rotate(0.3); gift(c, 13, '#3f7fd8', '#fff'); c.restore();
    fill(c, 'M-20 16 C-28 -6 -20 -20 -12 -23 C-4 -26 10 -25 15 -21 C24 -12 26 4 20 17 Z', '#9a6a3c'); fill(c, 'M-20 16 C-28 -6 -20 -20 -12 -23 C-14 -10 -12 4 -8 17 Z', '#82562d');
    line(c, 'M-13 -21 C-5 -17 8 -17 16 -20', '#f0d9a6', 3); c.restore();
    // Santa
    c.save(); c.translate(15, -18 + (o.ho > 0 ? s(t * 26) * 1.2 : 0));
    fill(c, 'M-15 14 C-19 -4 -13 -19 0 -20 C13 -19 18 -5 15 14 Z', '#d9222f'); fill(c, 'M-15 14 C-19 -4 -13 -19 0 -20 C-7 -12 -10 2 -8 14 Z', '#b51823');
    box(c, -17, 3, 34, 6, 1, '#221a1a'); box(c, -1, 2, 9, 8, 1.6, '#ffcf4a'); box(c, 1.4, 4.2, 4.2, 3.6, 0.8, '#221a1a');
    line(c, 'M3 -18 V2', '#fff', 4.4);
    // near arm, waving when he laughs
    c.save(); c.translate(8, -12); c.rotate(wave); line(c, 'M0 0 L17 5', '#c41c29', 9); line(c, 'M16 5 L19 6', '#fff', 9.5); dot(c, 24, 7.4, 5, '#1f7a4c'); c.restore();
    // head
    c.save(); c.translate(3, -29); c.rotate(o.ho > 0 ? -0.16 + s(t * 26) * 0.05 : s(t * 2.2) * 0.04);
    dot(c, 0, 0, 10.4, '#f6c9a5');
    fill(c, 'M-11 -2 C-15 9 -10 20 2 22 C13 21 17 9 11.6 0 C9 4 6 3.4 4 2.4 C-1 5 -6 4 -11 -2Z', '#fff'); fill(c, 'M-11 -2 C-15 9 -10 20 2 22 C-4 17 -8 9 -7 2Z', '#e4ecf4');
    dot(c, 9.6, 0.6, 2.9, '#ef8f7c'); dot(c, 0, -0.4, 2.4, '#f1a48b'); dot(c, 8, -2, 2.7, '#f3ab8c');
    if (o.ho > 0) { oval(c, 6.4, 7.4, 3.2, 3.8, 0, '#8d1e25'); oval(c, 6.6, 9.4, 2, 1.6, 0, '#f07c80'); line(c, 'M1.4 -4 q1.8 -2.4 3.6 0 M8 -4 q1.5 -2.2 3 0', '#33211a', 1.4); }
    else { dot(c, 3.6, -3.6, 1.45, '#33211a'); dot(c, 9, -3.6, 1.45, '#33211a'); line(c, 'M4 6 q3 2 6 -.4', '#c96a5c', 1.4); }
    fill(c, 'M1 3 C3 .6 6 .8 7.4 2.6 C9 .8 12 1 13 3.4 C10 6 8.6 5 7.4 4.2 C5.6 6 3 5.8 1 3Z', '#fff');
    line(c, 'M1 -7.4 L5 -8 M8 -8 L11.4 -7', '#fff', 2.2);
    fill(c, 'M-10.5 -7 C-10 -22 4 -26 12 -8 Z', '#d9222f');
    var fl = s(t * 7) * 3; c.strokeStyle = '#d9222f'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-1, -15); c.quadraticCurveTo(-14, -23, -21, -13 + fl); c.stroke(); dot(c, -24, -10 + fl, 5, '#fff');
    c.save(); c.rotate(0.03); box(c, -13, -11, 27, 6.6, 3.3, '#fff'); c.restore();
    c.restore(); c.restore();
    // sleigh body
    fill(c, 'M-54 -31 C-47 -34 -42 -26 -39 -16 C-24 -11 6 -11 24 -14 C34 -16 37 -26 46 -29 C54 -31 57 -23 52 -16 C46 -2 38 9 22 9 L-26 9 C-42 9 -49 -6 -53 -19 C-55 -25 -58 -29 -54 -31Z', '#c81f2d');
    fill(c, 'M-47 -8 C-24 0 20 0 47 -9 C42 2 35 9 22 9 L-26 9 C-38 9 -44 1 -47 -8Z', '#a01521');
    line(c, 'M-54 -31 C-47 -34 -42 -26 -39 -16 C-24 -11 6 -11 24 -14 C34 -16 37 -26 46 -29 C54 -31 57 -23 52 -16', '#ffcf4a', 3);
    c.font = '800 14px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe28a'; c.fillText(o.text, -3, 0);
    star5(c, -34, -2, 3.4, '#ffcf4a'); star5(c, 29, -3, 3.4, '#ffcf4a');
  }

  // Village pieces. (0,0) is the middle of the base, on the snow.
  var WALLS = ['#c2493c', '#e0a548', '#4f8d83', '#7867ad', '#b8623f', '#4a7ca8', '#c26f8d', '#5f8a4d'];
  var CHIM = { x: 27, top: -116 }; // where presents go in
  function house(c, i, name, col) {
    var w = WALLS[i % WALLS.length];
    box(c, 17, -114, 20, 48, 1, '#8a4335'); c.fillStyle = '#a65a48'; for (var y = 0; y < 5; y++) for (var x = 0; x < 2; x++) c.fillRect(18 + x * 9.6 + (y % 2) * 3, -110 + y * 7, 6.6, 4.6);
    box(c, 14, -118, 26, 7, 2, '#6f3428'); fill(c, 'M13 -115 C12 -124 20 -125 24 -123 C29 -127 42 -124 41 -115 C38 -112 35 -114 32 -113.4 C27 -111 20 -114 13 -115Z', '#fff');
    c.fillStyle = w; c.fillRect(-44, -58, 88, 58); fill(c, 'M-44 -58 L0 -98 L44 -58Z', w);
    c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(-44, -8, 88, 8); c.fillRect(30, -58, 14, 50); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1; for (y = -50; y < -8; y += 8) { c.beginPath(); c.moveTo(-44, y); c.lineTo(44, y); c.stroke(); }
    line(c, 'M-55 -50 L0 -101 L55 -50', '#4a2a20', 9);
    fill(c, 'M-61 -49 C-63 -56 -56 -59 -52 -61 L-6 -104 C-3 -109 4 -109 7 -104 L53 -61 C58 -58 63 -55 61 -49 C56 -44 50 -48 47 -53 C44 -57 39 -56 37 -61 C34 -66 28 -64 26 -70 C23 -76 17 -74 15 -80 C12 -87 6 -86 0 -92 C-5 -86 -11 -87 -14 -80 C-16 -75 -23 -76 -25 -70 C-28 -64 -34 -66 -37 -60 C-40 -55 -44 -57 -47 -52 C-50 -47 -57 -44 -61 -49Z', '#fff');
    fill(c, 'M-61 -49 C-57 -44 -50 -47 -47 -52 C-44 -57 -40 -55 -37 -60 C-34 -66 -28 -64 -25 -70 C-30 -68 -36 -69 -40 -63 C-46 -60 -52 -54 -61 -49Z', '#d8e6f5');
    [-29, 29].forEach(function (x) { box(c, x - 10, -38, 20, 22, 2, '#fff7e6'); box(c, x - 8, -36, 16, 18, 1, '#f3b64c'); c.fillStyle = '#fff7e6'; c.fillRect(x - 0.9, -36, 1.8, 18); c.fillRect(x - 8, -28, 16, 1.8); fill(c, 'M' + (x - 12) + ' -15 c2 -5 22 -5 24 0 z', '#fff'); });
    fill(c, 'M-11 0 V-28 C-11 -38 11 -38 11 -28 V0Z', '#fff7e6'); fill(c, 'M-8.6 0 V-27 C-8.6 -35 8.6 -35 8.6 -27 V0Z', col.c);
    c.strokeStyle = '#1f7a4c'; c.lineWidth = 3.6; c.beginPath(); c.arc(0, -22, 5, 0, TAU); c.stroke(); dot(c, 0, -17, 1.8, '#e3262f'); dot(c, 5.6, -10, 1.3, '#ffd45e');
    fill(c, 'M-52 3 C-48 -7 -36 -8 -30 -4 C-22 -8 -14 -6 -11 -2 C-6 -5 6 -5 11 -2 C16 -7 26 -7 31 -4 C38 -8 49 -6 52 3Z', '#f4f9ff');
    if (name) {
      c.font = '800 15px "Barlow Condensed", sans-serif'; var tw = Math.max(34, c.measureText(name).width + 14);
      box(c, -tw / 2 - 1.5, -59.5, tw + 3, 21, 5, '#fff7e6'); box(c, -tw / 2, -58, tw, 18, 4, col.c); c.fillStyle = col.on; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 0, -48.4);
    } else dot(c, 0, -68, 6, '#f3b64c');
  }
  function pine(c, h, snow, col) {
    c.fillStyle = '#5a3a24'; c.fillRect(-h * 0.035, -h * 0.12, h * 0.07, h * 0.13);
    for (var i = 0; i < 4; i++) {
      var y = -h * (0.1 + i * 0.2), w = h * (0.32 - i * 0.065), t = y - h * 0.32;
      c.fillStyle = col || ['#14513a', '#175d42', '#1b6a4b', '#207755'][i]; c.beginPath(); c.moveTo(0, t); c.quadraticCurveTo(w * 0.35, y - h * 0.08, w, y); c.quadraticCurveTo(w * 0.5, y + h * 0.045, 0, y + h * 0.03); c.quadraticCurveTo(-w * 0.5, y + h * 0.045, -w, y); c.quadraticCurveTo(-w * 0.35, y - h * 0.08, 0, t); c.fill();
      if (snow) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, t); c.quadraticCurveTo(w * 0.3, y - h * 0.12, w * 0.62, y - h * 0.06); c.quadraticCurveTo(w * 0.3, y - h * 0.09, w * 0.16, y - h * 0.045); c.quadraticCurveTo(-w * 0.1, y - h * 0.12, -w * 0.3, y - h * 0.07); c.quadraticCurveTo(-w * 0.2, y - h * 0.14, 0, t); c.fill(); }
    }
  }
  var TREE_LIGHTS = [[-26, -20], [-9, -16], [10, -18], [27, -21], [-19, -41], [0, -38], [19, -42], [-13, -61], [8, -59], [-5, -80], [7, -84]];
  function snowman(c, t, happy) {
    dot(c, 0, -17, 19, '#eef6fd'); dot(c, -4, -20, 16, '#fff'); dot(c, 0, -45, 14, '#eef6fd'); dot(c, -3, -47, 11.5, '#fff');
    var a = happy > 0 ? Math.sin(t * 14) * 0.5 : Math.sin(t * 2) * 0.12;
    c.save(); c.translate(-12, -47); c.rotate(a); line(c, 'M0 0 L-19 -13 M-13 -9 L-14 -16 M-13 -9 L-20 -7', '#6b4a2c', 2.6); c.restore();
    c.save(); c.translate(12, -47); c.rotate(-a); line(c, 'M0 0 L18 -15 M13 -11 L20 -10', '#6b4a2c', 2.6); c.translate(22, -22); c.rotate(-0.6); ball(c, 10); c.restore();
    dot(c, 0, -67, 11.5, '#fff'); [-52, -44, -36].forEach(function (y) { dot(c, 1, y, 1.6, '#26303a'); });
    fill(c, 'M-13 -65 C-14 -82 13 -84 13.5 -66 L9 -65 C8 -72 -7 -72 -8 -65Z', '#1f7a4c'); line(c, 'M0 -79 V-72', '#ffcf4a', 3.4);
    dot(c, -3, -67, 1.6, '#1b2026'); dot(c, 5, -67, 1.6, '#1b2026'); fill(c, 'M1 -64 L15 -61.6 L1 -60Z', '#f08a24'); line(c, 'M-4 -59.6 q4 3.4 8 .6', '#1b2026', 1.3);
    line(c, 'M-11 -57 C-4 -53 5 -53 12 -57 M7 -55 L10 -42', '#d4202f', 5);
  }
  function goalpost(c) { striped(c, 'M0 0 V-46', 6.5); striped(c, 'M-28 -112 V-46 H28 V-112', 5.5); c.fillStyle = '#fff'; dot(c, -28, -112, 4, '#fff'); dot(c, 28, -112, 4, '#fff'); dot(c, 0, -46, 4.4, '#ffcf4a'); fill(c, 'M-15 2 C-10 -7 10 -7 15 2Z', '#fff'); }
  function lamp(c) { line(c, 'M0 0 V-62', '#20303a', 4); fill(c, 'M-7 -62 H7 L9 -80 H-9Z', '#ffe08a'); line(c, 'M-10 -80 H10 L0 -89Z M-7 -62 H7', '#20303a', 3); fill(c, 'M-12 -81 C-8 -92 8 -92 12 -81 C6 -84 -6 -84 -12 -81Z', '#fff'); c.save(); c.translate(0, -52); oval(c, -5, 0, 5.4, 3.2, 0.4, '#d4202f'); oval(c, 5, 0, 5.4, 3.2, -0.4, '#d4202f'); dot(c, 0, 0, 2.2, '#ffcf4a'); c.restore(); fill(c, 'M-10 2 C-7 -5 7 -5 10 2Z', '#fff'); }
  function igloo(c) {
    fill(c, 'M-36 0 C-36 -46 36 -46 36 0Z', '#eaf4fd'); line(c, 'M-34 -11 C-12 -16 12 -16 34 -11 M-27 -23 C-10 -28 10 -28 27 -23 M-18 -12 V-1 M-10 -25 V-14 M22 -12 V-1 M12 -25 V-15 M0 -34 V-27', '#bcd5ec', 1.6);
    fill(c, 'M-13 0 C-13 -26 13 -26 13 0Z', '#cfe2f3'); fill(c, 'M-9 0 C-9 -20 9 -20 9 0Z', '#1b2b4d');
  }
  function penguin(c, t, happy) {
    c.save(); c.translate(0, -Math.abs(Math.sin(t * (happy > 0 ? 12 : 3))) * (happy > 0 ? 12 : 3)); c.rotate(Math.sin(t * 3) * 0.08);
    oval(c, -10, -14, 3, 8, 0.4 + Math.sin(t * 6) * 0.2, '#1c2330'); oval(c, 10, -14, 3, 8, -0.4 - Math.sin(t * 6) * 0.2, '#1c2330'); oval(c, 0, -15, 10.5, 14, 0, '#1c2330'); oval(c, 0, -12, 7, 10.4, 0, '#fff');
    dot(c, -3, -23, 1.9, '#fff'); dot(c, 3, -23, 1.9, '#fff'); dot(c, -2.6, -23, 1, '#111'); dot(c, 3.4, -23, 1, '#111'); fill(c, 'M-2 -20.6 L5 -20 L1 -17.4Z', '#f29a2e'); oval(c, -4, -1, 4, 1.8, 0, '#f29a2e'); oval(c, 4, -1, 4, 1.8, 0, '#f29a2e');
    fill(c, 'M-9 -27 C-7 -38 5 -38 9 -27Z', '#d4202f'); box(c, -10, -29, 20, 4, 2, '#fff'); dot(c, 3, -37, 2.8, '#fff'); c.restore();
  }

  // ══ The header scene ════════════════════════════════════════
  head.classList.add('xm-head');
  var canvas = document.createElement('canvas');
  canvas.className = 'xm-scene'; canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', "Santa's sleigh flying over a snowy village, pulled by reindeer named after the players");
  head.insertBefore(canvas, head.firstChild);
  var hud = el('<div class="xm-hud"><button type="button" class="xm-btn xm-drop" data-xm="drop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v12H3z" fill="#fff"/><path d="M10 9h4v12h-4zM2 7h20v4H2z" fill="#ffcf4a"/><path d="M12 7C8 1 3 3 6 7m6 0c4-6 9-4 6 0" fill="none" stroke="#ffcf4a" stroke-width="2.4"/></svg><span>Drop a present</span></button>' +
    '<button type="button" class="xm-btn xm-alt" data-xm="song"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="6.4" cy="18" r="3.2" fill="currentColor"/><circle cx="17.4" cy="16" r="3.2" fill="currentColor"/></svg><span>Play a carol</span></button>' +
    '<button type="button" class="xm-btn xm-alt xm-mute" data-xm="mute"></button><p class="xm-count"></p></div>');
  head.appendChild(hud);
  var countEl = hud.querySelector('.xm-count');
  var bubble = el('<div class="xm-say" aria-hidden="true"><span></span></div>'); head.appendChild(bubble);
  var icicles = el('<div class="xm-icicles" aria-hidden="true"></div>'); head.parentNode.insertBefore(icicles, head.nextSibling);

  var ctx = canvas.getContext('2d');
  var aurora = document.createElement('canvas'), quiet = { r: 0, t: 0, b: 0 };
  var W = 0, H = 0, S = 1, DPR = 1, ground = 0, wide = false, skyImg, stripImg, sprites = {}, flakes = [], stars = [];
  var CLASSIC = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen'];
  var team = CLASSIC.map(function (n, i) { return { name: n, col: ['#b3202c', '#1f7a4c'][i % 2], on: '#fff', extra: true, hop: 0 }; });
  var town = [], things = [], LOOP = 1, STEP = 214;
  var cam = 0, clock = 0, fly = { y: 0, vy: 0, ho: 0, x: 0, enter: REDUCED ? 1 : 0, dodge: 0 }, gifts = [], bits = [], delivered = 0, won = false, moonWink = 0, meteor = null, pointerY = null, touched = false;

  function sprite(key, w, h, up, draw) { // drawn once at full resolution, then reused
    var s = sprites[key];
    if (!s) { s = sprites[key] = document.createElement('canvas'); s.width = Math.ceil(w * S * DPR); s.height = Math.ceil((h + up) * S * DPR); var c = s.getContext('2d'); c.scale(S * DPR, S * DPR); c.translate(w / 2, up); draw(c); s.w = w; s.h = h + up; s.up = up; }
    return s;
  }
  function put(s) { ctx.drawImage(s, -s.w / 2, -s.up, s.w, s.h); }

  function buildTown(people) {
    town = people.map(function (p, i) { return { x: i * STEP + STEP / 2, name: p.name, col: p.col, i: i, lit: 0, shake: 0 }; });
    var kinds = ['tree', 'snowman', 'goal', 'igloo', 'lamp', 'pines'];
    things = people.map(function (p, i) { return { x: (i + 1) * STEP, kind: kinds[i % kinds.length], happy: 0 }; });
    LOOP = Math.max(1, people.length) * STEP; sprites = {}; delivered = 0; won = false; count();
  }
  buildTown(CLASSIC.concat(CLASSIC.slice(0, 4)).map(function () { return { name: '', col: { c: '#b3202c', on: '#fff' } }; }));

  function size() {
    var r = head.getBoundingClientRect(); if (!r.width) return;
    W = Math.round(r.width); H = Math.round(r.height); DPR = Math.min(2, window.devicePixelRatio || 1); wide = W >= 900; S = wide ? clamp(W / 1100, 0.86, 1.16) : clamp(W / 430, 0.78, 1.1);
    aurora.width = Math.ceil(W / 8) + 1; aurora.height = Math.ceil(H * 0.7 / 4);
    canvas.width = W * DPR; canvas.height = H * DPR; ground = H - (wide ? 74 : 72); sprites = {};
    findQuiet(); paintSky(); var i, c, R = seeded(78);
    stars = []; for (i = 0; i < (wide ? 26 : 13); i++) stars.push({ x: R() * W, y: 40 + R() * (H * 0.5), s: 2 + R() * 4.5, p: R() * 6 });
    stripImg = ['#3dffb0', '#7be0ff', '#c58bff'].map(function (col) { var s = document.createElement('canvas'); s.width = 2; s.height = 128; var x = s.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.72, col); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 2, 128); return s; });
    flakes = []; for (i = 0; i < (wide ? 130 : 62); i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, z: rnd(0.35, 1.25), p: rnd(0, 6) });
    // icicles hanging off the bottom of the header
    var d = 'M0 0 H' + W + ' V8', x = W; R = seeded(5); while (x > 0) { var w = 10 + R() * 18, h = 9 + R() * 21; d += ' Q' + (x - w * 0.4).toFixed(1) + ' 9 ' + (x - w / 2).toFixed(1) + ' ' + h.toFixed(1) + ' Q' + (x - w * 0.6).toFixed(1) + ' 9 ' + (x - w).toFixed(1) + ' 8'; x -= w; }
    icicles.innerHTML = '<svg width="' + W + '" height="34"><defs><linearGradient id="xm-ice" x2="0" y2="1"><stop offset="0" stop-color="#f4faff"/><stop offset=".4" stop-color="#d9ebfa"/><stop offset="1" stop-color="#9cc6ec" stop-opacity=".75"/></linearGradient></defs><path d="' + d + ' Z" fill="url(#xm-ice)"/></svg>';
    if (REDUCED) frame(0);
  }
  function paintSky() {
    skyImg = document.createElement('canvas'); skyImg.width = W; skyImg.height = H; var c = skyImg.getContext('2d'), g = c.createLinearGradient(0, 0, 0, H), R = seeded(77);
    [[0, '#060d26'], [0.35, '#101f4c'], [0.65, '#24407c'], [0.86, '#5b6fa9'], [1, '#a9a3c9']].forEach(function (s) { g.addColorStop(s[0], s[1]); }); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (var i = 0; i < W * H / 3600; i++) { var a = 0.25 + R() * 0.6, x = R() * W, y = R() * H * 0.72, r = 0.4 + R() * 1.1; c.globalAlpha = a; if (!inQuiet(x, y)) dot(c, x, y, r, '#fff'); }
  }

  // The part of the sky behind the headline, so stars and snow stay off the words.
  function findQuiet() { var h = document.getElementById('hero'), a = canvas.getBoundingClientRect(), t = h && h.querySelector('h2'), b = h && h.lastElementChild; if (!t || !b) return; var r = t.getBoundingClientRect(), z = b.getBoundingClientRect(); quiet = { r: Math.max(r.right, z.right) - a.left + 8, l: r.left - a.left - 10, t: r.top - a.top - 34, b: z.bottom - a.top + 8 }; }
  function inQuiet(x, y) { return y > quiet.t && y < quiet.b && x > quiet.l && x < quiet.r; }
  function flyX() { return wide ? W * 0.5 + 84 * S : W > 560 ? W * 0.5 - 130 * S : 62 * S; }
  function flyY() { return ground - (wide ? 236 : W > 560 ? 196 : 190) * S; }
  function cols() { return Math.ceil(team.length / 2); }
  // Where each reindeer runs: pairs, leaders out in front.
  function deerPos(i) {
    var col = cols() - 1 - Math.floor(i / 2), low = i % 2;
    return { x: (92 + col * 50 + (low ? 15 : 0)) * S, y: (low ? 25 : -17) * S + Math.sin(clock * 2.6 + col * 0.7) * 5 * S };
  }

  function hills(par, base, amp, col, seed, extra) {
    var off = cam * par * S; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (var x = 0; x <= W + 12; x += 12) { var u = (x + off) / S; ctx.lineTo(x, base + (Math.sin(u / 97 + seed) * amp + Math.sin(u / 41 + seed * 2.3) * amp * 0.35) * S); }
    ctx.lineTo(W, H); ctx.fill();
    if (extra) for (var k = Math.floor((off / S - 80) / extra.gap), s; (s = k * extra.gap) < (off + W) / S + 80; k++) { ctx.save(); ctx.translate(s * S - off, base + (Math.sin(s / 97 + seed) * amp + Math.sin(s / 41 + seed * 2.3) * amp * 0.35) * S + 4); ctx.scale(S, S); extra.draw(k); ctx.restore(); }
  }
  function eachCopy(x, m, fn) { // every on-screen copy of something in the looping village
    for (var dx = mod(x - cam + m, LOOP) - m; dx * S < W + m * S; dx += LOOP) fn(dx);
  }

  function frame(dt) {
    var c = ctx, i, t = clock;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.drawImage(skyImg, 0, 0, W, H);
    // northern lights
    var u = 8, q = aurora.getContext('2d'); q.globalAlpha = 1; q.clearRect(0, 0, aurora.width, aurora.height); q.globalCompositeOperation = 'lighter';
    for (var l = 0; l < 3; l++) for (var n = 0, x = 0; x < W; n++, x += u) {
      var y = H * (0.12 + l * 0.075) + Math.sin(x / 130 + t * 0.35 + l * 2) * 26 + Math.sin(x / 47 - t * 0.5 + l) * 9, h = 110 + 46 * Math.sin(x / 90 - t * 0.6 + l * 1.7) + (won ? 70 : 0);
      q.globalAlpha = clamp((0.17 + 0.15 * Math.sin(x / 75 + t * 0.8 + l * 2.4) + 0.05 * Math.sin(x / 19 + t * 2)) * (won ? 1.9 : 1), 0, 1); q.drawImage(stripImg[l], n, y / 4, 1, h / 4);
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.drawImage(aurora, 0, 0, aurora.width * u, aurora.height * 4); c.restore();
    stars.forEach(function (s) { if (inQuiet(s.x, s.y)) return; c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + s.p)); star(c, s.x, s.y, s.s, '#fff6d8'); }); c.globalAlpha = 1;
    if (!meteor && dt && Math.random() < dt / 7) meteor = { x: rnd(W * 0.2, W), y: rnd(20, H * 0.25), t: 0 };
    if (meteor) { meteor.t += dt; var m = meteor, mx = m.x - m.t * 420, my = m.y + m.t * 150; c.globalAlpha = clamp(1 - m.t / 0.9, 0, 1); var mg = c.createLinearGradient(mx, my, mx + 90, my - 32); mg.addColorStop(0, '#fff'); mg.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = mg; c.lineWidth = 2.4; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 90, my - 32); c.stroke(); c.globalAlpha = 1; if (m.t > 0.9) meteor = null; }
    drawMoon(c, t);
    hills(0.08, ground - 104 * S, 30, '#33508c', 1.1); hills(0.18, ground - 70 * S, 20, '#4566a4', 4.2, { gap: 34, draw: function (k) { pine(ctx, 34 + mod(k * 17, 22), false, '#27457f'); } });
    hills(0.42, ground - 34 * S, 15, '#8fb0dc', 2.6, { gap: 58, draw: function (k) { if (mod(k, 4) !== 3) put(sprite('p' + mod(k, 3), 70, 6, 100, function (c) { pine(c, 62 + mod(k, 3) * 13, true); })); } });
    hills(1, ground - 4 * S, 4, '#eaf3fc', 0.4);

    // the village
    things.forEach(function (o) {
      if (o.happy > 0) o.happy -= dt;
      eachCopy(o.x, 90, function (dx) {
        c.save(); c.translate(dx * S, ground); c.scale(S, S);
        if (o.kind === 'tree') {
          put(sprite('tree', 90, 6, 130, function (c) { pine(c, 104, true); })); glow(c, 0, -106, 26 + 4 * Math.sin(t * 4), '#ffd86a', 0.8); star5(c, 0, -106, 9, '#ffe27a');
          TREE_LIGHTS.forEach(function (p, j) { var on = Math.sin(t * 4 + j * 1.9) > -0.2; if (on) glow(c, p[0], p[1], 9, LIGHTS[j % 5], 0.8); dot(c, p[0], p[1], 3, on ? LIGHTS[j % 5] : '#5b6b66'); });
        } else if (o.kind === 'snowman') snowman(c, t, o.happy);
        else if (o.kind === 'goal') { if (o.happy > 0) glow(c, 0, -80, 60, '#ffd86a', o.happy / 2); put(sprite('goal', 76, 6, 122, goalpost)); }
        else if (o.kind === 'igloo') { put(sprite('igloo', 84, 6, 50, igloo)); c.translate(46, 0); penguin(c, t, o.happy); }
        else if (o.kind === 'lamp') { glow(c, 0, -71, 58, '#ffd86a', 0.55 + 0.05 * Math.sin(t * 9)); put(sprite('lamp', 40, 6, 100, lamp)); c.save(); c.translate(-24, 2); cane(c, 34); c.restore(); c.save(); c.translate(24, 2); c.scale(-1, 1); cane(c, 34); c.restore(); }
        else { put(sprite('pa', 80, 6, 120, function (c) { pine(c, 92, true); })); c.translate(-34, 5); put(sprite('pb', 70, 6, 90, function (c) { pine(c, 64, true); })); c.translate(66, 2); put(sprite('pc', 60, 6, 80, function (c) { pine(c, 54, true); })); }
        c.restore();
      });
    });
    var aim = aimAt();
    town.forEach(function (o) {
      if (o.lit > 0 && o.lit < 1) o.lit = Math.min(1, o.lit + dt * 1.6);
      if (o.shake > 0) o.shake -= dt;
      eachCopy(o.x, 90, function (dx) {
        c.save(); c.translate(dx * S, ground); c.scale(S, S); if (o.shake > 0) c.rotate(Math.sin(t * 60) * 0.02 * o.shake / 0.4);
        if (!o.lit && aim && Math.abs(aim - dx - CHIM.x) < 17) { glow(c, CHIM.x, CHIM.top - 6, 34, '#ffe27a', 1); }
        put(sprite('h' + o.i, 136, 8, 132, function (c) { house(c, o.i, o.name, o.col); }));
        if (o.lit) {
          c.globalAlpha = o.lit; [-29, 29].forEach(function (x) { glow(c, x, -27, 34, '#ffc14a', 0.75 * o.lit); c.fillStyle = '#ffe9a3'; c.fillRect(x - 8, -36, 7, 8); c.fillRect(x + 1, -36, 7, 8); c.fillRect(x - 8, -26, 7, 8); c.fillRect(x + 1, -26, 7, 8); });
          for (var j = -5; j <= 5; j++) { var bx = j * 10.4, by = -92 + Math.abs(j) * 9.4 - 4, on = mod(j + Math.floor(t * 4), 3) !== 0; if (on) glow(c, bx, by, 9, LIGHTS[mod(j, 5)], 0.9 * o.lit); dot(c, bx, by, 3.2, on ? LIGHTS[mod(j, 5)] : '#6d7785'); }
          c.globalAlpha = 1; if (dt && Math.random() < dt * 1.3) bits.push({ x: o.x + CHIM.x, y: CHIM.top - 6, vx: rnd(-6, 10), vy: -24, t: 0, life: 2.2, k: 'heart', s: rnd(4, 7), col: pick(['#ff6b7d', '#ff9fb4', '#ffd0d8']) });
        } else if (dt && Math.random() < dt * 1.5) bits.push({ x: o.x + CHIM.x, y: CHIM.top - 4, vx: rnd(2, 9), vy: -16, t: 0, life: 2.4, k: 'smoke', s: rnd(3, 5) });
        c.restore();
      });
    });

    drawGifts(c, dt);
    var words = [];
    for (i = bits.length - 1; i >= 0; i--) {
      var b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.g) b.vy += b.g * dt;
      var a = 1 - b.t / b.life, bx2 = b.sky ? b.x - cam : mod(b.x - cam + 90, LOOP) - 90;
      if (b.k === 'text') { words.push(b); continue; }
      c.save(); c.translate(bx2 * S, ground + b.y * S); c.scale(S, S); c.globalAlpha = b.k === 'smoke' ? a * 0.45 : a;
      if (b.k === 'smoke') dot(c, Math.sin(b.t * 2) * 4, 0, b.s + b.t * 5, '#dfe8f5'); else if (b.k === 'star') star(c, 0, 0, b.s * (0.5 + a), b.col); else if (b.k === 'dot') dot(c, 0, 0, b.s, b.col);
      else { c.scale(b.s / 10, b.s / 10); fill(c, 'M0 4 C-10 -4 -7 -13 0 -7 C7 -13 10 -4 0 4Z', b.col); }
      c.restore();
    }
    drawAim(c); drawTeam(c, flyX(), fly.y, S, t, dt);
    words.forEach(function (b) { // "Merry Christmas, …!" in front of the reindeer, and never off the edge
      c.save(); c.scale(S, S); c.font = '800 22px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#0c1a3e'; c.globalAlpha = clamp((b.life - b.t) * 2, 0, 1);
      var half = c.measureText(b.txt).width / 2 + 8, lim = W / S - half, x = lim < half ? W / S / 2 : clamp(mod(b.x - cam + 90, LOOP) - 90, half, lim), y = ground / S + b.y;
      c.strokeText(b.txt, x, y); c.fillStyle = b.col; c.fillText(b.txt, x, y); c.restore();
    });

    // foreground snow, then flakes in front of everything
    hills(1.35, H - 58, 6, '#fbfdff', 3.3); hills(1.5, H - 40, 5, '#f4faff', 1.3);
    c.fillStyle = '#fff'; flakes.forEach(function (f) {
      if (dt) { f.y += (26 + 46 * f.z) * dt; f.x -= (14 + 38 * f.z) * dt + Math.sin(t * 1.5 + f.p) * 0.4; if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W * 1.3; } if (f.x < -5) f.x += W + 10; }
      c.globalAlpha = (0.35 + 0.45 * f.z) * (inQuiet(f.x, f.y) ? 0.22 : 1); c.beginPath(); c.arc(f.x, f.y, 0.9 + f.z * 1.7, 0, TAU); c.fill();
    }); c.globalAlpha = 1;
  }

  function moonAt() { return wide ? { x: W * 0.845, y: 164, r: 48 } : { x: W - 50, y: ground - 252 * S, r: 36 }; }
  function drawMoon(c, t) {
    var m = moonAt(); glow(c, m.x, m.y, m.r * 3.4, '#ffe9b0', 0.5); dot(c, m.x, m.y, m.r, '#fff3cf'); c.save(); c.translate(m.x, m.y); c.scale(m.r / 50, m.r / 50);
    dot(c, -20, -18, 9, '#f3dfa8'); dot(c, 24, 20, 7, '#f3dfa8'); dot(c, 17, -28, 5, '#f3dfa8'); dot(c, -26, 16, 5, '#f3dfa8');
    if (moonWink > 0) { // tap the moon and he wakes up
      dot(c, -14, -6, 4.4, '#5a4a2a'); line(c, 'M8 -6 q7 -6 14 0', '#5a4a2a', 3.4); line(c, 'M-18 12 C-10 26 14 26 22 11', '#5a4a2a', 3.4); dot(c, -26, 8, 6, '#f7b9a0'); dot(c, 29, 7, 6, '#f7b9a0');
      c.rotate(-0.25); fill(c, 'M-34 -36 C-26 -70 20 -76 30 -40Z', '#d4202f'); box(c, -40, -45, 76, 13, 6, '#fff'); dot(c, 4, -72, 8, '#fff');
    } else line(c, 'M-20 -5 q6 5 12 0 M8 -5 q6 5 12 0 M-6 13 q6 5 12 0', '#cdb47a', 2.6);
    c.restore();
  }

  function drawTeam(c, X, Y, k, t, dt) {
    var i, ph = t * 9.5, n = team.length, back = [], order = [];
    for (i = 0; i < n; i++) order.push(i); order.sort(function (a, b) { return a % 2 - b % 2; });
    function at(i) { var p = deerPos(i), d = team[i]; return { x: X + p.x / S * k, y: Y + p.y / S * k - (d.hop > 0 ? Math.sin((1 - d.hop / 0.9) * Math.PI) * 34 * k : 0) }; }
    // reins
    var hx = X + 46 * k, hy = Y - 30 * k; c.lineWidth = 1.6 * k; c.strokeStyle = '#ffd45e';
    [0, 1].forEach(function (row) { c.beginPath(); c.moveTo(hx, hy); for (var q = cols() - 1; q >= 0; q--) { var id = q * 2 + row; if (id >= n) continue; var p = at(id); c.quadraticCurveTo(p.x - 30 * k, p.y - 2 * k, p.x + 6 * k, p.y - 10 * k); } c.stroke(); });
    order.forEach(function (i) {
      var d = team[i], p = at(i); if (dt && d.hop > 0) d.hop -= dt;
      c.save(); c.translate(p.x, p.y); c.scale(k * 0.94, k * 0.94); if (d.hop > 0) c.rotate(-(1 - d.hop / 0.9) * TAU); deer(c, { ph: ph + i * 1.35, coat: i, col: d.col, red: d.red, t: t }); c.restore(); back.push([d, p, i % 2]);
    });
    c.save(); c.translate(X, Y); c.scale(k, k); c.rotate(Math.sin(t * 2.6) * 0.03 - 0.03); sleigh(c, { t: t, ho: fly.ho, text: last && last.sheet && last.sheet.week ? 'WEEK ' + last.sheet.week : 'NORTH POLE' }); c.restore();
    // name tags: above the far row, below the near row
    var fs = Math.max(12.5, 13 * k); c.font = '800 ' + fs + 'px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    back.forEach(function (b) { var d = b[0], y = b[1].y + (b[2] ? 34 : -58) * k, w = c.measureText(d.name).width + 9; box(c, b[1].x + 4 * k - w / 2, y - fs * 0.62, w, fs * 1.24, 4, d.extra ? 'rgba(8,18,48,.6)' : d.col); c.fillStyle = d.extra ? '#dfe8f8' : d.on; c.fillText(d.name, b[1].x + 4 * k, y + 0.5); });
  }

  // ── Dropping presents ───────────────────────────────────────
  var G = 560;
  function bayY() { return (fly.y - ground) / S + 12; } // the back of the sleigh, in village units
  var SPEED = 74, CARRY = 0.72; // village units per second; presents keep most of the sleigh's speed
  // Where a present dropped now would come down, in units from the left edge. Measured against
  // the village as it stands now, so a chimney the dots touch is the chimney it goes down.
  function aimAt() {
    if (REDUCED) return null;
    var drop = CHIM.top - bayY(); if (drop < 5) return null;
    return (flyX() / S - 8) + SPEED * CARRY * Math.sqrt(2 * drop / G);
  }
  function drawAim(c) {
    if (REDUCED || won) return; var x0 = flyX() / S - 8, y0 = bayY(), T = Math.sqrt(2 * (-12 - y0) / G);
    for (var q = 0.12; q < T; q += 0.075) { c.globalAlpha = 0.75; dot(c, (x0 + SPEED * CARRY * q) * S, ground + (y0 + G * q * q / 2) * S, 1.9, '#ffe9a3'); } c.globalAlpha = 1;
  }
  function drop() {
    if (won) { newRound(); if (REDUCED) frame(0); return; }
    if (REDUCED) { handOver(); return; }
    if (gifts.length > 14) return;
    touched = true; Sound.whistle();
    gifts.push({ x: cam + flyX() / S - 8, y: bayY(), vx: SPEED * CARRY, vy: 0, r: 0, vr: rnd(-4, 4), col: pick(['#d4202f', '#1f8f57', '#3f7fd8', '#8a4bd0', '#ef7a1f']), rib: pick(['#ffe07a', '#fff']), rest: 0 });
  }
  // Reduced motion: no flying and no aiming. Each tap brings the next house into view, lit up.
  function handOver() {
    var o = town.filter(function (h) { return !h.lit; })[0]; if (!o) return;
    o.lit = 1; delivered++; cam = mod(o.x - W / S / 2, LOOP); count(); Sound.chime(); frame(0); say('Merry Christmas' + (o.name ? ', ' + o.name : '') + '!');
    if (delivered === town.length) { won = true; setTimeout(finale, 700); }
  }
  function near(list, x, reach) { for (var i = 0; i < list.length; i++) { var d = mod(x - list[i].x + LOOP / 2, LOOP) - LOOP / 2; if (Math.abs(d) < reach) return { o: list[i], d: d }; } return null; }
  function drawGifts(c, dt) {
    for (var i = gifts.length - 1; i >= 0; i--) {
      var g = gifts[i], py = g.y;
      if (!g.rest) {
        g.vy += G * dt; g.y += g.vy * dt; g.x += g.vx * dt; g.r += g.vr * dt;
        var hit = near(town, g.x, 62);
        if (hit && !g.missed) {
          var dc = hit.d - CHIM.x;
          if (Math.abs(dc) < 17 && py <= CHIM.top && g.y >= CHIM.top - 2) { gifts.splice(i, 1); deliver(hit.o); continue; }
          var roof = -100 + Math.abs(hit.d) * 0.9; if (g.y > roof && g.y < -40) { g.vy = -150; g.vx = SPEED * 0.4 + (hit.d < 0 ? -90 : 90); g.vr = hit.d < 0 ? -9 : 9; g.missed = true; hit.o.shake = 0.4; Sound.boing(); }
        }
        var th = near(things, g.x, 30);
        if (th && th.o.kind === 'goal' && py < -46 && g.y >= -46 && Math.abs(th.d) < 27) { th.o.happy = 2; pop(g.x, -96, "IT'S GOOD!", '#ffe27a'); Sound.chime(); sparks(g.x, -60, 18); }
        if (th && th.o.kind === 'snowman' && g.y > -72 && !(th.o.happy > 0)) { th.o.happy = 1.6; pop(g.x, -100, 'Nice catch!', '#bfe9ff'); Sound.giggle(); gifts.splice(i, 1); continue; }
        if (th && th.o.kind === 'igloo' && g.y > -34 && !(th.o.happy > 0)) { th.o.happy = 1.6; pop(g.x, -62, 'Waddle!', '#bfe9ff'); Sound.giggle(); }
        if (g.y >= -7) { g.y = -7; g.rest = 0.001; g.r = Math.round(g.r / (Math.PI / 2)) * Math.PI / 2; Sound.puff(); for (var q = 0; q < 9; q++) bits.push({ x: g.x + rnd(-8, 8), y: -4, vx: rnd(-40, 40), vy: rnd(-90, -20), g: 260, t: 0, life: 0.6, k: 'dot', s: rnd(1.5, 3.4), col: '#fff' }); }
      } else if ((g.rest += dt) > 9) { gifts.splice(i, 1); continue; }
      c.save(); c.translate((mod(g.x - cam + 90, LOOP) - 90) * S, ground + g.y * S); c.scale(S, S); c.rotate(g.r); gift(c, 17, g.col, g.rib); c.restore();
    }
  }
  function sparks(x, y, n) { for (var i = 0; i < n; i++) { var a = rnd(0, TAU), v = rnd(30, 130); bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 160, t: 0, life: rnd(0.6, 1.2), k: 'star', s: rnd(3, 6), col: pick(['#ffe27a', '#fff', '#ff9fb4', '#9fe8c4']) }); } }
  function pop(x, y, txt, col) { bits.push({ x: x, y: y, vx: SPEED * 0.55, vy: -24, t: 0, life: 1.7, k: 'text', txt: txt, col: col }); }
  function deliver(o) {
    sparks(o.x + CHIM.x, CHIM.top, 22); Sound.chime();
    if (o.lit) { pop(o.x, -134, 'Seconds!', '#ffe27a'); return; }
    o.lit = 0.01; delivered++; pop(o.x, -134, o.name ? 'Merry Christmas, ' + o.name + '!' : 'Merry Christmas!', '#ffe27a'); count();
    if (delivered === town.length) { won = true; setTimeout(finale, 700); }
  }
  function newRound() { town.forEach(function (o) { o.lit = 0; }); delivered = 0; won = false; count(); }
  function count() {
    var n = town.length;
    countEl.textContent = won ? 'All ' + n + ' houses delivered! Fly again?' : !delivered ? (REDUCED ? 'Tap to deliver to the next house' : 'Tap when the dots line up with a chimney') : delivered + ' of ' + n + ' houses delivered';
    hud.querySelector('.xm-drop span').textContent = won ? 'Fly again' : 'Drop a present';
  }

  // ── What Santa and the reindeer say ─────────────────────────
  var sayTimer, sayAt = null;
  function say(txt, i) {
    bubble.firstChild.textContent = txt; bubble.classList.add('on'); sayAt = i == null ? 'santa' : i; placeBubble();
    clearTimeout(sayTimer); sayTimer = setTimeout(function () { bubble.classList.remove('on'); sayAt = null; }, 3200);
  }
  function placeBubble() {
    if (sayAt === null) return; var x = flyX() + 18 * S, y = fly.y - 74 * S; if (sayAt !== 'santa') { var p = deerPos(sayAt); x = flyX() + p.x + 14 * S; y = fly.y + p.y - (sayAt % 2 ? 50 : 72) * S; }
    var w = bubble.offsetWidth, left = clamp(x - w / 2, 8, W - w - 8); bubble.style.transform = 'translate(' + left.toFixed(1) + 'px,' + (y - bubble.offsetHeight).toFixed(1) + 'px)'; bubble.style.setProperty('--tip', clamp(x - left, 16, w - 16).toFixed(0) + 'px');
  }
  var line_ = 0;
  function santaLine() {
    var L = ['Ho ho ho!'], ps = team.filter(function (d) { return !d.extra; }).map(function (d) { return d.name; });
    if (last && !last.fatal) {
      var g = last.games || [], left = g.filter(function (x) { return x.state !== 'post'; }).length, live = g.filter(function (x) { return x.state === 'in'; })[0], T = window.PICKEM_INTERNALS.teamName;
      if (ps.length > 3) L.push('Now, ' + ps[0] + '! Now, ' + ps[1] + '! On, ' + ps[2] + ' and ' + ps[3] + '!');
      if (live) L.push('Ho ho ho! ' + T(live.away) + ' ' + live.awayScore + ', ' + T(live.home) + ' ' + live.homeScore + '!');
      L.push(left ? 'Still ' + plural(left, 'game') + ' in my sack!' : 'The sack is empty. What a week!');
      var red = team.filter(function (d) { return d.red; }).map(function (d) { return d.name; });
      if (red.length) L.push(names(red) + (red.length > 1 ? ', with your noses so bright!' : ', with your nose so bright!'));
    }
    L.push('Watch the chimney. Then let go!'); return L[line_++ % L.length];
  }
  function deerLine(d) {
    if (d.extra) return { Dasher: 'Dasher. Fastest hooves up here.', Dancer: 'Dancer. Did you see that spin?', Prancer: 'Prancer. Saving a spot for a player.', Vixen: 'Vixen. Any carrots?', Comet: 'Comet. Not the cleaning kind.', Cupid: 'Cupid. Wrong holiday, great legs.', Donner: 'Donner. Down the chimney, please!', Blitzen: 'Blitzen. I always send six.' }[d.name];
    var s = (last.stats || []).filter(function (x) { return x.name === d.name; })[0]; if (!s) return d.name + '!';
    if (!s.w && !s.l) return d.name + ' is ready to fly!'; return d.name + ' is ' + s.w + '-' + s.l + (d.red ? ', so gets the red nose!' : '!');
  }

  // ── Taps on the scene ───────────────────────────────────────
  canvas.addEventListener('click', function (e) {
    var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = moonAt(), i;
    if (Math.hypot(x - m.x, y - m.y) < m.r + 8) { moonWink = 2.4; Sound.chime(); FX.sparkle(e.clientX, e.clientY, 14); if (REDUCED) frame(0); return; }
    if (Math.abs(x - flyX()) < 52 * S && y > fly.y - 70 * S && y < fly.y + 26 * S) { fly.ho = 1.5; say(santaLine()); Sound.hoho(); drop(); return; }
    for (i = 0; i < team.length; i++) { var p = deerPos(i); if (Math.hypot(x - flyX() - p.x, y - fly.y - p.y + 8 * S) < 27 * S) { team[i].hop = 0.9; Sound.jingle(); say(deerLine(team[i]), i); return; } }
    drop();
  });
  head.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { var r = canvas.getBoundingClientRect(); pointerY = clamp((e.clientY - r.top - flyY()) / 60, -1, 1); } });
  head.addEventListener('pointerleave', function () { pointerY = null; });

  // ── The clock ───────────────────────────────────────────────
  var visible = true, lastT = 0, raf = 0;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) go(); }).observe(head);
  function loop(now) {
    raf = 0; if (!visible || document.hidden || !W) { lastT = 0; return; }
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now; clock += dt; cam = mod(cam + SPEED * dt, LOOP * 1000);
    fly.enter = Math.min(1, fly.enter + dt / 2.2); if (fly.ho > 0) fly.ho -= dt; if (moonWink > 0) moonWink -= dt;
    var e = 1 - Math.pow(1 - fly.enter, 3), want = flyY() + Math.sin(clock * 1.3) * 7 * S + (pointerY || 0) * 16 * S - (1 - e) * 130; fly.y = fly.y ? fly.y + (want - fly.y) * Math.min(1, dt * 5) : want; fly.x = 0;
    if (Math.random() < dt * 26) bits.push({ sky: true, x: cam + flyX() / S - rnd(48, 60), y: (fly.y - ground) / S + rnd(-14, 20), vx: rnd(-10, 14), vy: rnd(4, 26), t: 0, life: rnd(0.7, 1.5), k: 'star', s: rnd(2, 5), col: pick(['#ffe27a', '#fff', '#ffd0a0']) });
    frame(dt); placeBubble(); raf = requestAnimationFrame(loop);
  }
  function go() { if (!raf && !REDUCED) { lastT = 0; raf = requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', go);
  function resize() { size(); if (!fly.y || REDUCED) fly.y = flyY(); if (REDUCED && W) frame(0); }
  resize(); go();
  if ('ResizeObserver' in window) new ResizeObserver(function () { var r = head.getBoundingClientRect(); if (Math.round(r.width) !== W || Math.round(r.height) !== H) resize(); }).observe(head); else addEventListener('resize', resize);
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 15px "Barlow Condensed"')]).then(function () { sprites = {}; if (REDUCED) frame(0); }).catch(function () {});

  // ══ The light string you can play ═══════════════════════════
  var SCALE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'];
  var string = el('<div class="xm-string" aria-hidden="true"></div>'), bulbs = [], tuneAt = 0, told = false;
  head.appendChild(string);
  var TUNE = Sound.SONGS[0].tune.slice(0, 26).map(function (n) { return n[0]; }); // "Jingle bells, jingle bells…"
  function hang() {
    var w = head.clientWidth, n = w < 700 ? 8 : 15; if (bulbs.length === n && string.w === w) return; string.w = w;
    var gap = w / n, wire = 'M-10 4', html = ''; for (var i = 0; i < n; i++) wire += ' Q' + ((i + 0.0) * gap).toFixed(1) + ' ' + (i ? 22 : 10) + ' ' + ((i + 0.5) * gap).toFixed(1) + ' 14'; wire += ' Q' + w + ' 22 ' + (w + 10) + ' 4';
    for (i = 0; i < n; i++) html += '<i class="xm-bulb" data-n="' + i + '" style="left:' + ((i + 0.5) / n * 100).toFixed(2) + '%;--b:' + LIGHTS[i % 5] + ';--d:' + (i * 0.37 % 2.2).toFixed(2) + 's"><b></b></i>';
    string.innerHTML = '<svg width="' + w + '" height="34"><path d="' + wire + '" fill="none" stroke="#0d3b2a" stroke-width="3.4"/><path d="' + wire + '" fill="none" stroke="#2d7a58" stroke-width="1.4" stroke-dasharray="5 6"/></svg>' + html;
    bulbs = [].slice.call(string.querySelectorAll('.xm-bulb')); hint();
  }
  function flash(i) { var b = bulbs[i]; if (!b) return; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
  function bulbFor(note) { var i = SCALE.indexOf(note.replace('b', '')); return i < 0 ? 0 : i % (bulbs.length === 8 && i > 7 ? 7 : 99); }
  function hint() { bulbs.forEach(function (b, i) { b.classList.toggle('next', !Sound.playing() && i === SCALE.indexOf(TUNE[tuneAt])); }); }
  function play(i) {
    Sound.note(Sound.freq(SCALE[i])); flash(i); var r = bulbs[i].getBoundingClientRect(); FX.sparkle(r.left + r.width / 2, r.top + 26, 6, [LIGHTS[i % 5], '#fff']);
    if (SCALE[i] === TUNE[tuneAt]) {
      tuneAt++; if (!told) { told = true; toast('Follow the glowing bulb and you’ll play Jingle Bells.'); }
      if (tuneAt >= TUNE.length) { tuneAt = 0; toast('Bravo! That was Jingle Bells.'); fly.ho = 1.6; Sound.hoho(); team.forEach(function (d, k) { setTimeout(function () { d.hop = 0.9; }, k * 110); }); FX.party(innerWidth / 2, innerHeight * 0.4, 70); }
      hint();
    }
  }
  var held = -1;
  string.addEventListener('pointerdown', function (e) { var b = e.target.closest('.xm-bulb'); if (b) { held = +b.dataset.n; try { e.target.releasePointerCapture(e.pointerId); } catch (x) { /* mouse */ } play(held); } });
  string.addEventListener('pointermove', function (e) { if (held < 0) return; var h = document.elementFromPoint(e.clientX, e.clientY), b = h && h.closest('.xm-bulb'); if (b && +b.dataset.n !== held) { held = +b.dataset.n; play(held); } });
  addEventListener('pointerup', function () { held = -1; }); addEventListener('pointercancel', function () { held = -1; });
  hang(); addEventListener('resize', hang);

  // ── Header buttons ──────────────────────────────────────────
  var songI = 0, songBtn = hud.querySelector('[data-xm="song"]'), muteBtn = hud.querySelector('[data-xm="mute"]');
  function carol(i) {
    var ok = Sound.playSong(i, function (n) { flash(bulbFor(n)); }, function () { songBtn.classList.remove('on'); songBtn.querySelector('span').textContent = 'Play a carol'; hint(); });
    if (ok) { songBtn.classList.add('on'); songBtn.querySelector('span').textContent = 'Stop the music'; hint(); } return ok;
  }
  function paintMute() {
    var m = Sound.muted(); muteBtn.setAttribute('aria-label', m ? 'Turn sounds on' : 'Turn sounds off'); muteBtn.title = m ? 'Sounds are off' : 'Sounds are on';
    muteBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/>' + (m ? '<path d="M16 9l6 6m0-6l-6 6"' : '<path d="M16 8.5q3 3.5 0 7M19 6q5 6 0 12"') + ' fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  }
  paintMute();
  hud.addEventListener('click', function (e) {
    var b = e.target.closest('[data-xm]'); if (!b) return; var k = b.dataset.xm;
    if (k === 'drop') drop();
    if (k === 'mute') { Sound.setMuted(!Sound.muted()); paintMute(); if (!Sound.muted()) Sound.jingle(); }
    if (k === 'song') { if (Sound.playing()) Sound.stopSong(); else { if (Sound.muted()) { Sound.setMuted(false); paintMute(); } if (carol(songI)) toast('Now playing: ' + Sound.SONGS[songI].name); songI = (songI + 1) % Sound.SONGS.length; } }
  });

  var toastEl = el('<div class="xm-toast" role="status"></div>'), toastTimer; document.body.appendChild(toastEl);
  function toast(txt) { toastEl.textContent = txt; toastEl.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 3800); }

  // ══ The big finish ══════════════════════════════════════════
  function flyby(low) { // the whole team, huge, across the window (low: under the finale's words)
    var k = innerWidth < 700 ? 1.5 : 2.3, long = (cols() * 50 + 180) * k, t0 = clock;
    FX.add({ life: 5.2, draw: function (c, p) {
      var q = p.t / p.life, x = -long + q * (innerWidth + long * 1.35), y = innerHeight * (low ? 0.88 - 0.12 * q : 0.62 - 0.3 * q) + Math.sin(p.t * 2.4) * 16; c.save(); c.translate(x, y); c.rotate(-0.09); drawTeam(c, 0, 0, k, t0 + p.t, 0); c.restore();
      if (Math.random() < 0.7) FX.add({ x: x - 50 * k, y: y + rnd(-20, 40), vx: rnd(-90, 0), vy: rnd(10, 90), k: 'star', s: rnd(4, 11), life: rnd(0.8, 1.8), col: pick(['#ffe27a', '#fff', '#ffb0bd']) });
      if (Math.random() < 0.07) FX.add({ x: x - 10, y: y + 30, vx: rnd(60, 160), vy: 0, g: 520, k: 'gift', s: rnd(18, 30), col: pick(['#d4202f', '#1f8f57', '#3f7fd8']), col2: '#ffe07a', vr: rnd(-4, 4), life: 3 });
    } });
  }
  function finale() {
    count(); fly.ho = 2; Sound.hoho();
    var b = el('<div class="xm-finale" role="status"><button type="button" aria-label="Close"><span>Every chimney.<br>Every house.</span><strong>Merry Christmas, family!</strong></button></div>'); document.body.appendChild(b);
    var gone = false, close = function () { if (gone) return; gone = true; b.classList.add('off'); setTimeout(function () { b.remove(); }, 600); }; b.addEventListener('click', close); setTimeout(close, 9000);
    setTimeout(function () { carol(3); }, 1500); if (REDUCED) return;
    flyby(true); FX.party(innerWidth * 0.2, innerHeight, 60); FX.party(innerWidth * 0.8, innerHeight, 60);
    for (var i = 0; i < 12; i++) setTimeout(function () { FX.firework(rnd(0.1, 0.9) * innerWidth, rnd(0.1, 0.45) * innerHeight); if (Math.random() < 0.5) Sound.boom(); }, 500 + i * 520);
  }

  // Shared with the second half of the page (christmas-room.js).
  window.PICKEM_XMAS = {
    REDUCED: REDUCED, Sound: Sound, FX: FX, toast: toast, el: el, esc: esc, rnd: rnd, pick: pick, clamp: clamp, plural: plural, names: names, seeded: seeded, store: store, LIGHTS: LIGHTS, carol: carol, flyby: flyby,
  };

  // ══ When new results come in ════════════════════════════════
  var scores = null, townKey = '';
  function update(l) {
    last = l; if (!l || l.fatal || !l.stats) return;
    // Same order as the standings card.
    var rows = l.stats.map(function (s, i) { return { s: s, p: l.paths[i] }; }).sort(function (a, b) { return b.s.w - a.s.w || b.p.clinched - a.p.clinched || b.s.upNow - a.s.upNow || b.s.max - a.s.max || a.s.name.localeCompare(b.s.name); });
    var top = rows.length ? rows[0].s.w : 0, going = l.games.some(function (g) { return g.state !== 'pre'; });
    team = rows.map(function (r) { var j = jersey(r.s.name); return { name: r.s.name, col: j.c, on: j.on, red: going && r.s.w === top, hop: 0 }; });
    // Not many picks in yet? The usual reindeer fill the empty harnesses.
    for (var i = 0; team.length < 8; i++) team.push({ name: CLASSIC[i], col: ['#b3202c', '#1f7a4c'][i % 2], on: '#fff', extra: true, hop: 0 });
    var folks = (l.sheet.roster && l.sheet.roster.length ? l.sheet.roster : l.sheet.people), key = folks.join('|');
    if (key !== townKey) { townKey = key; buildTown(folks.map(function (n) { return { name: n, col: jersey(n) }; })); }
    // Someone scored since the last refresh: Santa calls it out.
    var now = {}; l.games.forEach(function (g) { now[g.away] = g.awayScore || 0; now[g.home] = g.homeScore || 0; });
    if (scores) { var T = window.PICKEM_INTERNALS.teamName, up = l.games.filter(function (g) { return g.state !== 'pre' && (now[g.away] > (scores[g.away] || 0) || now[g.home] > (scores[g.home] || 0)); })[0]; if (up) { fly.ho = 1.6; say('Ho ho ho! ' + T(up.away) + ' ' + up.awayScore + ', ' + T(up.home) + ' ' + up.homeScore + '!'); sparks(cam + flyX() / S + 120, (fly.y - ground) / S - 20, 30); } }
    scores = now; eve(); if (W) { findQuiet(); paintSky(); } if (REDUCED) { fly.y = flyY(); frame(0); }
  }
  // "Christmas in 5h 42m" in the header, then "Merry Christmas!".
  function eve() {
    var h = document.querySelector('.hero .eyebrow .hol'); if (!h) return; var n = new Date(), d = new Date(n.getFullYear(), 11, 25), left = d - n;
    if (left > 0 && left < 36 * 36e5) { var m = Math.ceil(left / 6e4); h.textContent = 'Christmas in ' + (m >= 60 ? Math.floor(m / 60) + 'h ' : '') + (m % 60) + 'm'; } else if (left <= 0 && left > -864e5) h.textContent = 'Merry Christmas!';
  }
  setInterval(eve, 20000);
  document.addEventListener('pickem:rendered', function (e) { update(e.detail); });
})();
