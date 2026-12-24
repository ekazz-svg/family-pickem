// Christmas week, part two: everything below the header. Snow on the cards, hats on
// the standings helmets, the fireplace with a stocking per player, and the elves.
// Loads after christmas.js, which shares its sounds and effects as PICKEM_XMAS.
(function () {
  'use strict';
  var X = window.PICKEM_XMAS; if (!X) return;
  var el = X.el, esc = X.esc, rnd = X.rnd, pick = X.pick, plural = X.plural, names = X.names, Sound = X.Sound, FX = X.FX, L = X.LIGHTS;
  var last = null, main = document.getElementById('main');
  function mid(node) { var r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top }; }

  // ══ The night behind the cards ══════════════════════════════
  // Snow falls behind the cards, never in front, so nothing crosses the scores.
  (function () {
    var R = X.seeded(11), trees = '';
    for (var i = 0; i < 60; i++) {
      var x = i * 34 + R() * 20 - 20, h = 50 + R() * 70, y = 212 - R() * 12, c = ['#0f2f3f', '#123a45', '#0c2838'][i % 3];
      for (var k = 0; k < 3; k++) trees += '<path d="M' + x.toFixed(0) + ' ' + (y - h * (0.42 + k * 0.29)).toFixed(0) + ' l' + (h * (0.3 - k * 0.07)).toFixed(0) + ' ' + (h * 0.42).toFixed(0) + ' h' + (-2 * h * (0.3 - k * 0.07)).toFixed(0) + 'z" fill="' + c + '"/>';
      if (i % 5 === 1) for (k = 0; k < 7; k++) trees += '<circle cx="' + (x + (R() - 0.5) * h * 0.4 * (1 - k / 9)).toFixed(0) + '" cy="' + (y - 5 - k * h * 0.12).toFixed(0) + '" r="2" fill="' + L[k % 5] + '"/>';
    }
    document.body.appendChild(el('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="xm-capg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="8" y2="50"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#cfe1f4"/></linearGradient></svg>'));
    var night = el('<div class="xm-night" aria-hidden="true"><svg viewBox="0 0 2000 240" preserveAspectRatio="xMidYMax slice">' + trees + '<path d="M0 214 C200 190 340 226 560 206 S900 190 1120 212 S1560 190 1740 210 S1920 204 2000 200 V240 H0Z" fill="#e8f2fc"/><path d="M0 226 C260 210 420 236 700 222 S1200 214 1420 228 S1820 214 2000 222 V240 H0Z" fill="#fff"/></svg><canvas></canvas></div>');
    document.body.insertBefore(night, document.body.firstChild);
    if (X.REDUCED) return;
    var cv = night.querySelector('canvas'), c = cv.getContext('2d'), W, H, fl = [], prev = 0, wind = 0, sy = window.scrollY;
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; fl = []; for (var i = 0, n = Math.min(110, W * H / 9000); i < n; i++) fl.push([Math.random() * W, Math.random() * H, rnd(1, 3.4), rnd(0, 6)]); }
    size(); addEventListener('resize', function () { if (Math.abs(innerWidth - W) > 2 || innerHeight > H) size(); });
    addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') wind = (e.clientX / innerWidth - 0.5) * 60; });
    requestAnimationFrame(function tick(t) {
      requestAnimationFrame(tick); if (document.hidden || t - prev < 30) return; var dt = Math.min(0.06, (t - prev) / 1000), ds = window.scrollY - sy; prev = t; sy += ds;
      c.clearRect(0, 0, W, H); c.fillStyle = '#fff'; c.beginPath();
      fl.forEach(function (f) { f[1] += (18 + f[2] * 20) * dt - ds * f[2] * 0.1; f[0] += (wind + Math.sin(t / 900 + f[3]) * 14) * dt * f[2] * 0.6; if (f[1] > H + 4) f[1] -= H + 8; if (f[1] < -4) f[1] += H + 8; if (f[0] > W + 4) f[0] = -4; if (f[0] < -4) f[0] = W + 4; c.moveTo(f[0] + f[2], f[1]); c.arc(f[0], f[1], f[2], 0, 7); });
      c.globalAlpha = 0.85; c.fill();
    });
  })();

  // ══ Snow caps, hats and elves on the page's own cards ═══════
  var KIND = { 'Standings': 'stand', 'Games': 'games', 'Season bragging rights': 'season' };
  function cap(w, seed) { // a lumpy snowdrift with icicles along the bottom
    var R = X.seeded(seed), h = 46, d = 'M0 26', x = 0, y; 
    while (x < w - 1) { var s = 34 + R() * 60; if (w - x - s < 30) s = w - x; var up = 4 + R() * 13; y = x + s > w - 1 ? 26 : 13 + R() * 9; d += ' C' + (x + s * 0.25).toFixed(1) + ' ' + up.toFixed(1) + ' ' + (x + s * 0.75).toFixed(1) + ' ' + up.toFixed(1) + ' ' + (x + s).toFixed(1) + ' ' + y.toFixed(1); x += s; }
    d += ' Q' + (w + 4) + ' 36 ' + (w - 5) + ' 37'; x = w - 5;
    while (x > 6) { s = Math.min(x - 5, 13 + R() * 26); y = R() < 0.42 ? 44 + R() * 11 : 35 + R() * 5; d += ' Q' + (x - s * 0.36).toFixed(1) + ' 34 ' + (x - s / 2).toFixed(1) + ' ' + y.toFixed(1) + ' Q' + (x - s * 0.64).toFixed(1) + ' 34 ' + (x - s).toFixed(1) + ' 35'; x -= s; }
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + ' Q-4 34 0 26Z" fill="url(#xm-capg)"/></svg>';
  }
  var HAT = '<g class="xm-hat"><path d="M15 6 C18 -9 38 -16 52 -7 C47 -7 47 -2 49 6 Z" fill="#d4202f"/><path d="M50 -8 C56 -7 59 -3 60 2" stroke="#d4202f" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="60.500" cy="5" r="4.600" fill="#fff" stroke="#c9d6e4" stroke-width=".8"/><rect x="11" y="2.500" width="42" height="8.500" rx="4.200" fill="#fff" stroke="#c9d6e4" stroke-width=".8"/></g>';
  var ANTLERS = '<g class="xm-hat" fill="none" stroke="#8a5a30" stroke-width="3" stroke-linecap="round"><path d="M25 5 C21 -1 21 -7 17 -11 M22 -3 L15 -3"/><path d="M40 5 C44 -1 44 -7 48 -11 M43 -3 L50 -3"/></g>';
  var ELF = '<svg viewBox="0 0 56 62" aria-hidden="true"><path d="M6 36 C-3 28 -2 24 0 23 C6 24 10 28 13 31Z M50 36 C59 28 58 24 56 23 C50 24 46 28 43 31Z" fill="#f3bf98"/><circle cx="28" cy="38" r="17" fill="#f8cda9"/><path d="M11 32 C10 14 24 6 40 1 C38 9 45 18 45 32 Q28 23 11 32Z" fill="#17694a"/><path d="M9 35 Q28 22 47 35 L46 29 Q28 17 10 29Z" fill="#cf2230"/><circle cx="41" cy="3" r="4.500" fill="#ffd45e"/><circle cx="22" cy="40" r="2.500" fill="#2a1a14"/><circle cx="34" cy="40" r="2.500" fill="#2a1a14"/><circle cx="22.800" cy="39.200" r=".8" fill="#fff"/><circle cx="34.800" cy="39.200" r=".8" fill="#fff"/><circle cx="16.500" cy="45" r="3.200" fill="#f09a86"/><circle cx="39.500" cy="45" r="3.200" fill="#f09a86"/><path d="M22 47 q6 5.500 12 0" stroke="#a5483c" stroke-width="2" fill="#fff" stroke-linecap="round" stroke-linejoin="round"/><circle cx="28" cy="43.500" r="2" fill="#f0a988"/></svg>';
  var SPOTS = { stand: 78, room: 12, games: 84, season: 10, picks: 70 }, found = {}, partying = false;

  function dress() {
    var cards = [].slice.call(main.querySelectorAll('.card'));
    cards.forEach(function (card, i) {
      var h = card.querySelector('h2'), k = KIND[h && h.textContent.trim()] || (card.querySelector('.grid') ? 'picks' : 'other');
      card.dataset.xm = k; snow(card, 31 + i * 17); if (SPOTS[k]) hide(card, k);
    });
    main.querySelectorAll('.stand li').forEach(function (li) { var s = li.querySelector('.helmet'); if (s && !s.querySelector('.xm-hat')) s.insertAdjacentHTML('beforeend', li.classList.contains('first') ? HAT : ANTLERS); });
  }
  function snow(card, seed) { if (card.querySelector(':scope > .xm-cap')) return; var d = el('<div class="xm-cap"></div>'); d.innerHTML = cap(Math.round(card.offsetWidth + 12), seed); card.appendChild(d); }
  function hide(card, k) {
    if (found[k] || card.querySelector(':scope > .xm-elf')) return;
    var b = el('<button type="button" class="xm-elf" data-elf="' + k + '" aria-label="A hiding elf"></button>'); b.innerHTML = ELF; b.style.left = SPOTS[k] + '%'; b.style.animationDelay = '-' + (Object.keys(SPOTS).indexOf(k) * 1.7) + 's'; card.appendChild(b);
  }
  function foundElf(b) {
    var k = b.dataset.elf; if (found[k]) return; found[k] = true; b.classList.add('found'); setTimeout(function () { b.remove(); }, 900);
    var m = mid(b), total = document.querySelectorAll('.xm-elf:not(.found)').length, n = Object.keys(found).length; Sound.giggle(); FX.sparkle(m.x, m.y, 22, ['#ffe27a', '#45d68a', '#ff7f88', '#fff']);
    if (total) X.toast('You found an elf! ' + plural(n, 'elf', 'elves') + ' down, ' + total + ' still hiding.'); else conga();
  }
  function conga() {
    if (partying) return; partying = true; X.toast('You found them all! Elf party!'); X.carol(0);
    if (!X.REDUCED) {
      var body = function (c, i) { return '<svg viewBox="0 0 84 118"><path class="xm-kick" style="transform-box:view-box;transform-origin:36px 88px;animation-delay:-' + i * 0.42 + 's" d="M36 88 V108 H27" stroke="' + c[1] + '" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="xm-kick" style="transform-box:view-box;transform-origin:49px 88px;animation-delay:-' + (i * 0.42 + 0.42) + 's" d="M49 88 V108 H60" stroke="' + c[1] + '" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 68 L10 54 M54 68 L76 52" stroke="' + c[0] + '" stroke-width="9" stroke-linecap="round"/><path d="M27 92 L31 58 H53 L58 92Z" fill="' + c[0] + '"/><rect x="28" y="78" width="29" height="6" fill="#221a1a"/><rect x="38" y="76.500" width="9" height="9" rx="2" fill="#ffcf4a"/><g transform="translate(14 0)">' + ELF.replace(/<\/?svg[^>]*>/g, '') + '</g></svg>'; };
      var line = el('<div class="xm-conga" aria-hidden="true"></div>'); line.innerHTML = [['#17694a', '#cf2230'], ['#cf2230', '#17694a'], ['#2b5fb4', '#e9b949'], ['#e07a1f', '#17694a'], ['#7d49d8', '#e9b949']].map(body).join(''); document.body.appendChild(line);
      for (var i = 0; i < 6; i++) setTimeout(function () { FX.party(rnd(0.1, 0.9) * innerWidth, innerHeight, 34); }, 700 + i * 1500);
      setTimeout(function () { line.remove(); }, 11200);
    }
    setTimeout(function () { found = {}; partying = false; if (last) { dress(); hide(room, 'room'); } }, 14000);
  }

  // ══ By the fire ═════════════════════════════════════════════
  function sock(col, on, wins, coal, open) {
    var out = '', toys = Math.min(3, Math.ceil(wins / 3));
    if (toys > 0) out += '<g transform="rotate(-10 26 14)"><rect x="17" y="-2" width="17" height="20" rx="2" fill="#cf2230"/><path d="M24 -2h3.500v20H24z M17 5h17v3.500H17z" fill="#ffe07a"/><path d="M25.700 -2 C20 -10 15 -5 21 -2 M25.700 -2 C31 -10 36 -5 30 -2" stroke="#ffe07a" stroke-width="2.200" fill="none"/></g>';
    if (toys > 1) out += '<path d="M45 20 V-4 a5.500 5.500 0 0 1 11 0" stroke="#fff" stroke-width="5" fill="none"/><path d="M45 20 V-4 a5.500 5.500 0 0 1 11 0" stroke="#cf2230" stroke-width="5" stroke-dasharray="4.500 4.500" fill="none"/>';
    if (toys > 2) out += '<g transform="rotate(-24 38 0)"><ellipse cx="38" cy="0" rx="11" ry="7" fill="#8a4b25"/><path d="M33 0h10M36 -2v4M40 -2v4" stroke="#fff" stroke-width="1.300"/></g>';
    if (!toys && coal) out += '<path d="M22 14 l4 -9 8 -2 5 5 6 -4 7 6 -1 9z" fill="#2b2f36"/><path d="M27 7l5 2 2 5M42 8l-2 5" stroke="#5b636e" stroke-width="1.200" fill="none"/>';
    return '<svg viewBox="0 -10 72 100" aria-hidden="true">' + out + '<path d="M19 18 H53 V50 C53 56 50 59 46 63 L34 79 C28 87 13 86 10 76 C8 69 13 65 18 60 C20 57 20 53 19.500 49Z" fill="' + col + '"/><path d="M10 76 C8 69 13 65 18 60 C24 62 28 70 27 83 C19 86 12 83 10 76Z M53 42 V50 C53 56 50 59 46 63 C41 58 43 45 53 42Z" fill="' + on + '" opacity=".28"/><path d="M50 13 q8 -9 7 1" stroke="#c79a52" stroke-width="2.600" fill="none"/><rect x="14" y="10" width="44" height="17" rx="7" fill="#fff" stroke="#d3deea"/><text x="36" y="23.300" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="14.500" fill="#1c2438">' + (wins + coal ? wins + '-' + coal : plural(open, 'pick')) + '</text></svg>';
  }
  var ORN = [['ball', '#cf2230'], ['foot'], ['ball', '#ffcb3d'], ['cane'], ['ball', '#58b7ff'], ['star'], ['ball', '#ff83c6'], ['bell'], ['ball', '#8a5be0']];
  function ornament(o) {
    var t = ORN[o[2] % ORN.length], s;
    if (t[0] === 'ball') s = '<path d="M-1.500 -8.500h3v3h-3z" fill="#e2b03c"/><circle r="6.600" fill="' + t[1] + '"/><circle cx="-2.200" cy="-2.400" r="1.700" fill="#fff" opacity=".75"/>';
    else if (t[0] === 'foot') s = '<g transform="rotate(-28)"><ellipse rx="9" ry="5.600" fill="#8a4b25"/><path d="M-4 0h8M-2 -1.800v3.600M1.500 -1.800v3.600" stroke="#fff" stroke-width="1.200"/></g>';
    else if (t[0] === 'cane') s = '<path d="M-3 9 V-4 a4 4 0 0 1 8 0" stroke="#fff" stroke-width="3.800" fill="none"/><path d="M-3 9 V-4 a4 4 0 0 1 8 0" stroke="#cf2230" stroke-width="3.800" stroke-dasharray="3 3" fill="none"/>';
    else if (t[0] === 'star') s = '<path d="M0 -8 L2.300 -2.500 8 -2.300 3.600 1.300 5 7 0 3.800 -5 7 -3.600 1.300 -8 -2.300 -2.300 -2.500Z" fill="#ffe27a"/>';
    else s = '<path d="M-6 5 C-4 2 -5 -6 0 -6.500 C5 -6 4 2 6 5Z" fill="#ffcf4a"/><circle cy="6.500" r="1.800" fill="#b27c14"/>';
    return '<g transform="translate(' + o[0] + ' ' + o[1] + ')"><g class="xm-orn">' + s + '</g></g>';
  }
  var hung = []; try { hung = (JSON.parse(X.store.get('pickem.xmasTree')) || []).filter(function (o) { return Array.isArray(o) && o.length === 3 && o.every(isFinite); }).slice(-60); } catch (e) { hung = []; }

  var UNDER = [[18, 252, 40, 36, '#3f7fd8', '#fff'], [146, 246, 48, 42, '#17694a', '#ffd45e'], [54, 266, 30, 22, '#ffcb3d', '#cf2230'], [128, 268, 28, 20, '#8a5be0', '#fff']].map(function (g) { var x = g[0], y = g[1], w = g[2], h = g[3], m = x + w / 2; return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + g[4] + '"/><path d="M' + m + ' ' + y + 'v' + h + 'M' + x + ' ' + (y + h * 0.4) + 'h' + w + 'M' + m + ' ' + y + 'c-14 -14 -18 -2 0 0c14 -14 18 -2 0 0" stroke="' + g[5] + '" stroke-width="4" fill="none"/>'; }).join('');
  var treeSvg = (function () {
    var t = '', i, lights = '';
    [['#0f4a35', 232, 100, 74], ['#125640', 186, 84, 70], ['#16654b', 142, 68, 64], ['#1b7557', 100, 50, 58]].forEach(function (r) { t += '<path d="M107 ' + (r[1] - r[3]) + ' C' + (107 + r[2] * 0.4) + ' ' + (r[1] - 26) + ' ' + (107 + r[2] * 0.8) + ' ' + (r[1] - 8) + ' ' + (107 + r[2]) + ' ' + r[1] + ' Q' + (107 + r[2] * 0.5) + ' ' + (r[1] + 17) + ' 107 ' + (r[1] + 12) + ' Q' + (107 - r[2] * 0.5) + ' ' + (r[1] + 17) + ' ' + (107 - r[2]) + ' ' + r[1] + ' C' + (107 - r[2] * 0.8) + ' ' + (r[1] - 8) + ' ' + (107 - r[2] * 0.4) + ' ' + (r[1] - 26) + ' 107 ' + (r[1] - r[3]) + 'Z" fill="' + r[0] + '"/>'; });
    [[60, 226], [100, 236], [142, 230], [182, 220], [48, 188], [84, 196], [124, 194], [164, 184], [66, 146], [104, 152], [146, 142], [82, 108], [122, 108], [106, 74]].forEach(function (p, j) { lights += '<circle class="xm-blink" cx="' + p[0] + '" cy="' + p[1] + '" r="3.600" fill="' + L[j % 5] + '" style="animation-delay:-' + (j * 0.31).toFixed(2) + 's"/>'; });
    return '<svg viewBox="0 0 214 290"><path d="M95 236h24v34H95z" fill="#6b4022"/><path d="M80 262h54l-7 26H87z" fill="#cf2230"/><path d="M78 260h58v8H78z" fill="#ffcf4a"/>' + t + '<path d="M72 116 Q108 134 140 108 M54 158 Q108 184 160 148 M36 206 Q108 236 178 196" fill="none" stroke="#f2c14e" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 7"/>' + lights + UNDER + '<g class="xm-hung"></g><g class="xm-star"><circle cx="107" cy="36" r="24" fill="#ffd86a" opacity=".28" class="xm-heat"/><path d="M107 14 L113.500 29.500 130 30.500 117 41 121.500 57 107 48 92.500 57 97 41 84 30.500 100.500 29.500Z" fill="#ffd76e"/></g></svg>';
  })();
  var HEARTH = '<svg viewBox="0 0 330 250" aria-hidden="true"><defs><radialGradient id="xm-gl"><stop offset="0" stop-color="#ffb44a" stop-opacity=".95"/><stop offset="1" stop-color="#ff6a1f" stop-opacity="0"/></radialGradient><pattern id="xm-br" width="38" height="22" patternUnits="userSpaceOnUse"><rect width="38" height="22" fill="#b9a588"/><rect x="1" y="1" width="35" height="8.500" rx="1.500" fill="#efe3cf"/><rect x="-18" y="12" width="35" height="8.500" rx="1.500" fill="#e3d3b9"/><rect x="20" y="12" width="35" height="8.500" rx="1.500" fill="#f6eddd"/></pattern></defs>' +
    '<rect x="20" y="30" width="290" height="214" fill="url(#xm-br)"/><path d="M82 244 V120 C82 84 248 84 248 120 V244Z" fill="#1a0f0d"/><path d="M82 244 V120 C82 84 248 84 248 120 V244" fill="none" stroke="#fffaf0" stroke-width="8"/><ellipse class="xm-heat" cx="165" cy="212" rx="106" ry="74" fill="url(#xm-gl)"/>' +
    '<g class="xm-flames"><path class="xm-flame" d="M118 230 C100 196 126 184 128 158 C146 172 140 186 150 188 C150 164 166 150 164 130 C192 152 184 178 192 184 C200 176 198 166 200 160 C222 186 226 206 212 230Z" fill="#ff6a1f"/><path class="xm-flame b" d="M132 230 C120 206 140 198 142 180 C152 190 150 198 158 198 C158 182 168 172 168 158 C184 174 178 192 186 196 C196 206 204 216 198 230Z" fill="#ffa62b"/><path class="xm-flame c" d="M148 230 C140 214 154 208 156 194 C168 200 164 210 172 206 C178 200 176 196 178 192 C188 208 188 220 182 230Z" fill="#ffe98a"/></g>' +
    '<g><rect x="106" y="224" width="118" height="15" rx="7.500" fill="#5a3420"/><rect x="118" y="214" width="92" height="13" rx="6.500" fill="#734528" transform="rotate(-7 164 220)"/><circle cx="110" cy="231.500" r="6" fill="#c08a56"/><circle cx="220" cy="231.500" r="6" fill="#c08a56"/></g>' +
    '<rect x="4" y="12" width="322" height="22" rx="4" fill="#6b3d20"/><rect x="4" y="12" width="322" height="7" rx="3" fill="#8a5330"/><path d="M8 33 Q46 58 84 34 T165 34 T246 34 T322 33" fill="none" stroke="#1d7d58" stroke-width="12" stroke-linecap="round" stroke-dasharray="5 3"/>' +
    [[26, 43], [46, 47], [66, 43], [102, 27], [124, 25], [146, 28], [184, 42], [206, 46], [228, 42], [262, 27], [284, 26], [304, 29]].map(function (p, i) { return '<circle class="xm-blink" cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + L[i % 5] + '" style="animation-delay:-' + (i * 0.27).toFixed(2) + 's"/>'; }).join('') +
    '<g transform="translate(50 12)"><rect x="-5" y="-26" width="10" height="26" fill="#fff8e6"/><path class="xm-flame c" d="M0 -40 C6 -33 4 -28 0 -27 C-4 -28 -6 -33 0 -40Z" fill="#ffb52e"/></g><g transform="translate(84 12)"><rect x="-5" y="-18" width="10" height="18" fill="#cf2230"/><path class="xm-flame b" d="M0 -32 C6 -25 4 -20 0 -19 C-4 -20 -6 -25 0 -32Z" fill="#ffb52e"/></g></svg>';
  var COOKIE = function (x, y) { return '<g class="xm-ck" transform="translate(' + x + ' ' + y + ')"><ellipse rx="10" ry="6.500" fill="#d39a55"/><circle cx="-3.500" cy="-1.500" r="1.500" fill="#4a2814"/><circle cx="2.500" cy="1.500" r="1.500" fill="#4a2814"/><circle cx="4" cy="-2.500" r="1.300" fill="#4a2814"/></g>'; };
  var WINDOW = '<svg viewBox="0 0 178 186" aria-hidden="true"><rect x="8" y="8" width="162" height="160" rx="5" fill="#f2e7d3"/><clipPath id="xm-wc"><rect x="17" y="17" width="144" height="142"/></clipPath><g clip-path="url(#xm-wc)"><rect x="17" y="17" width="144" height="142" fill="#142c62"/><circle cx="122" cy="56" r="24" fill="#fff3cf"/><g class="xm-shoot"><g transform="translate(40 50) scale(.62)" fill="#0a1534"><path d="M0 8 C-2 2 -10 2 -8 -4 C-2 -2 0 3 4 4 H26 C32 2 34 -6 38 -4 C38 6 32 12 24 12 H8Z"/><circle cx="18" cy="-4" r="7"/><ellipse cx="56" cy="2" rx="8" ry="4"/><path d="M62 0 l5 -8 M66 -8 l-1 -7 M66 -8 l5 -5 M52 5 l-4 7 M60 5 l5 6" stroke="#0a1534" stroke-width="2.200"/><ellipse cx="80" cy="-1" rx="8" ry="4"/><path d="M86 -3 l5 -8 M90 -11 l-1 -7 M90 -11 l5 -5 M76 2 l-4 7 M84 2 l5 6 M32 -2 L78 -4" stroke="#0a1534" stroke-width="2.200"/></g></g><g class="xm-wsnow" fill="#fff">' +
    [0, 1, 2].map(function (k) { return [[26, -60], [48, -30], [70, -52], [92, -16], [112, -44], [134, -24], [152, -56], [38, -8], [82, -72], [126, -68]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + (p[1] + k * 75) + '" r="2"/>'; }).join(''); }).join('') + '</g><path d="M17 136 Q60 118 100 134 T161 128 V159 H17Z" fill="#fff"/></g><path d="M89 17v142M17 88h144" stroke="#f2e7d3" stroke-width="7"/><path d="M2 166h174v13H2z" fill="#fffaf0"/><path d="M0 2 C44 14 40 90 6 128Z M178 2 C134 14 138 90 172 128Z" fill="#e2a93d"/><path d="M-2 0h182v10H-2z" fill="#b67d1d"/></svg>';
  var CAT = '<svg viewBox="0 0 120 62" aria-hidden="true"><path class="xm-tail" d="M96 50 C116 50 118 32 106 28" stroke="#d97f2c" stroke-width="9" fill="none" stroke-linecap="round"/><g class="xm-breath"><path d="M22 58 C14 26 60 14 86 26 C106 36 104 58 92 58Z" fill="#e8913a"/><path d="M58 22 l3 11 M70 21 l1 11 M82 25 l-1 10" stroke="#c06a1c" stroke-width="4" stroke-linecap="round"/></g><ellipse cx="58" cy="56" rx="26" ry="5" fill="#f7d3a6"/><circle cx="28" cy="40" r="17" fill="#ee9b45"/><path d="M14 32 L12 17 L24 25Z M42 32 L45 17 L32 25Z" fill="#e8913a"/><path d="M28 43 l-3 -2.500 h6z" fill="#c2574a"/><path d="M28 43 q-4 5 -8 1 M28 43 q4 5 8 1" stroke="#7a3d12" stroke-width="1.600" fill="none"/><path d="M6 40 l10 1 M6 46 l10 -1 M50 40 l-10 1 M50 46 l-10 -1" stroke="#fff2dd" stroke-width="1.300"/><g class="asleep"><path d="M17 37 q4 4 8 0 M31 37 q4 4 8 0" stroke="#4a2408" stroke-width="2.200" fill="none" stroke-linecap="round"/></g><g class="awake"><ellipse cx="21" cy="36" rx="4.500" ry="5" fill="#d9f0a8"/><ellipse cx="35" cy="36" rx="4.500" ry="5" fill="#d9f0a8"/><ellipse cx="21" cy="36" rx="1.600" ry="4" fill="#1d1408"/><ellipse cx="35" cy="36" rx="1.600" ry="4" fill="#1d1408"/></g><path d="M15 27 C17 12 31 6 42 14 L40 27Z" fill="#cf2230"/><circle cx="45" cy="13" r="4.500" fill="#fff"/><rect x="12" y="23.500" width="31" height="6.500" rx="3.200" fill="#fff"/></svg>';
  var CHAIR = '<svg viewBox="0 0 150 128" aria-hidden="true"><path d="M26 118v10M122 118v10" stroke="#4a2814" stroke-width="8"/><path d="M26 74 C20 14 34 4 75 4 C116 4 130 14 124 74Z" fill="#0f4a35"/><path d="M38 72 C34 24 42 15 75 15 C108 15 116 24 112 72Z" fill="#1b7557"/><g fill="#ffcf4a"><circle cx="58" cy="36" r="2.500"/><circle cx="92" cy="36" r="2.500"/><circle cx="75" cy="52" r="2.500"/></g><rect x="30" y="72" width="90" height="30" rx="9" fill="#23906b"/><path d="M8 66 C8 50 36 50 36 68 V118 H8Z M142 66 C142 50 114 50 114 68 V118 H142Z" fill="#17694a"/><rect x="34" y="98" width="82" height="20" fill="#0f4a35"/><path d="M92 74 C100 64 122 70 122 84 L118 114 H94Z" fill="#cf2230"/><path d="M97 82h20M97 92h20M96 102h20" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/></svg>';

  var room = el('<section class="xm-room" aria-label="By the fire"><div class="xm-wall"><h2>By the fire</h2><p class="xm-sub">A present for every right pick, a lump of coal for every wrong one. Tap a stocking, or anything else in the room.</p><div class="xm-line"></div><div class="xm-note" role="status" hidden></div>' +
    '<div class="xm-floor"><button type="button" class="xm-window" data-r="window" aria-label="Look out the window">' + WINDOW + '</button><button type="button" class="xm-chair" data-r="chair" aria-label="Santa’s armchair">' + CHAIR + '</button><button type="button" class="xm-hearth" data-r="fire" aria-label="Stoke the fire">' + HEARTH + '</button><button type="button" class="xm-cookies" data-r="cookies" aria-label="Cookies and milk for Santa"><svg viewBox="0 0 78 40" aria-hidden="true"><path d="M58 8h17l-2.500 31H60.500z" fill="#e9f3fb"/><path d="M59 16h15l-2 22H61z" fill="#fff"/><ellipse cx="28" cy="35" rx="27" ry="5" fill="#dfe7ef"/><ellipse cx="28" cy="33.500" rx="24" ry="4" fill="#fff"/>' + COOKIE(18, 29) + COOKIE(38, 29) + COOKIE(28, 22) + '</svg></button>' +
    '<button type="button" class="xm-tree" data-r="tree" aria-label="Hang an ornament on the tree">' + treeSvg + '</button><button type="button" class="xm-cat" data-r="cat" aria-label="The cat">' + CAT + '</button></div></div></section>');
  var socks = room.querySelector('.xm-line'), note = room.querySelector('.xm-note'), openSock = '', drawnSocks = '';
  function paintTree() { room.querySelector('.xm-hung').innerHTML = hung.map(ornament).join(''); }
  paintTree();

  function tally(name) { // this week's stocking, straight from the results
    var s = last.stats.filter(function (x) { return x.name === name; })[0], T = window.PICKEM_INTERNALS.teamName, tieOk = (window.PICKEM_CONFIG || {}).tieCountsAsWin !== false;
    function others(g) { return last.sheet.people.filter(function (p) { return g.picks[p] === g.picks[name]; }).length; }
    function rarest(list) { return list.slice().sort(function (a, b) { return others(a) - others(b) || new Date(a.date || 0) - new Date(b.date || 0); })[0]; }
    var mine = last.games.filter(function (g) { return g.picks[name]; }), won = mine.filter(function (g) { return g.state === 'post' && (g.winner === g.picks[name] || (g.tie && tieOk)); }), open = mine.filter(function (g) { return g.state !== 'post'; });
    var b = rarest(won), o = rarest(open), N = last.sheet.people.length;
    function who(g) { var n = others(g); return n === 1 ? 'nobody else picked them' : n === N ? 'everybody picked them' : 'only ' + n + ' of ' + N + ' picked them'; }
    return { s: s, best: b && T(b.picks[name]) + ' (' + who(b).replace(/^only (\d+) of/, '$1 of') + ')', wish: o && T(o.picks[name]) + ' over the ' + T(o.picks[name] === o.home ? o.away : o.home) + ' (' + who(o).replace(/^only (\d+) of/, '$1 of') + ')' };
  }
  function openNote(name) {
    var t = tally(name), s = t.s, bits = []; if (s.w) bits.push(plural(s.w, 'present')); if (s.l) bits.push(plural(s.l, 'lump') + ' of coal'); if (s.open) bits.push(s.open + ' still on the sleigh');
    note.hidden = false; note.innerHTML = '<b>' + esc(name) + '’s stocking</b><p>' + esc(names(bits)) + '.</p>' + (t.best ? '<p>Best present: ' + esc(t.best) + '.</p>' : '') + (t.wish ? '<p>Top of the wish list: ' + esc(t.wish) + '.</p>' : '');
  }
  function fillSocks() {
    var I = window.PICKEM_INTERNALS, key = JSON.stringify(last.stats.map(function (s) { return [s.name, s.w, s.l, s.open]; })); if (key === drawnSocks) return; drawnSocks = key;
    socks.innerHTML = last.stats.map(function (s) { return '<button type="button" class="xm-sock ' + I.kit(s.name) + '" data-sock="' + esc(s.name) + '" aria-pressed="' + (s.name === openSock) + '" aria-label="' + esc(s.name) + '’s stocking: ' + plural(s.w, 'present') + ', ' + s.l + ' coal">' + sock('var(--c)', 'var(--on)', s.w, s.l, s.open) + '<span>' + esc(s.name) + '</span></button>'; }).join('');
    if (openSock) { if (last.stats.some(function (s) { return s.name === openSock; })) openNote(openSock); else { openSock = ''; note.hidden = true; } }
  }

  var TOYS = ['🏈', '🧸', '🪀', '🍬', '🎺', '🦆', '🚂', '🍭', '🪁', '🎁', '🧦', '🍊'], eaten = 0, chair = 0;
  room.addEventListener('click', function (e) {
    var k = e.target.closest('[data-sock]'); 
    if (k) {
      openSock = k.dataset.sock; socks.querySelectorAll('.xm-sock').forEach(function (b) { b.setAttribute('aria-pressed', b === k); }); openNote(openSock);
      k.classList.remove('jig'); void k.offsetWidth; k.classList.add('jig'); var m = mid(k), s = last.stats.filter(function (x) { return x.name === openSock; })[0]; Sound.jingle();
      if (!s.w && s.l) FX.toy(m.x, m.top + 20, '🪨'); else for (var i = 0; i < 3; i++) setTimeout(function () { FX.toy(m.x, m.top + 16, pick(TOYS)); }, i * 130); FX.sparkle(m.x, m.top + 20, 12); return;
    }
    var b = e.target.closest('[data-r]'); if (!b) return; var r = b.dataset.r, c = mid(b);
    if (r === 'fire') { Sound.crackle(); b.classList.add('roar'); clearTimeout(b.t); b.t = setTimeout(function () { b.classList.remove('roar'); }, 1300); for (i = 0; i < 26; i++) FX.add({ x: c.x + rnd(-46, 46), y: c.y + 66, vx: rnd(-50, 50), vy: rnd(-330, -90), g: -30, s: rnd(1.500, 3.600), life: rnd(0.7, 1.7), col: pick(['#ffd76e', '#ff9a2e', '#ff6a1f']) }); }
    if (r === 'cat') { b.classList.add('up'); clearTimeout(b.t); b.t = setTimeout(function () { b.classList.remove('up'); }, 2600); Sound.purr(); for (i = 0; i < 3; i++) FX.toy(c.x - 24, c.top + 10, '❤️'); }
    if (r === 'cookies') { var ck = b.querySelectorAll('.xm-ck'); if (eaten >= ck.length) { eaten = 0; ck.forEach(function (x) { x.style.display = ''; }); Sound.chime(); X.toast('A fresh batch! Santa’s going to need a bigger belt.'); } else { ck[ck.length - 1 - eaten].style.display = 'none'; eaten++; Sound.munch(); for (i = 0; i < 9; i++) FX.add({ x: c.x - 10, y: c.y, vx: rnd(-90, 90), vy: rnd(-170, -30), g: 500, s: rnd(1.500, 3), life: 0.8, col: pick(['#d39a55', '#4a2814']) }); if (eaten === ck.length) X.toast('Those were for Santa! Tap again to bake more.'); } }
    if (r === 'window') { Sound.jingle(); FX.sparkle(c.x, c.y, 26, ['#fff', '#bfe9ff']); X.flyby(false); }
    if (r === 'chair') { Sound.hoho(); X.toast(['Reserved for Santa. He’ll be by after the late game.', 'Still warm. You just missed him!', 'Santa says: naps count as watching football.'][chair++ % 3]); }
    if (r === 'tree') {
      var svg = b.querySelector('svg'), box = svg.getBoundingClientRect(), x = (e.clientX - box.left) / box.width * 214, y = (e.clientY - box.top) / box.height * 290;
      if (!e.detail || y < 66 || y > 236 || Math.abs(x - 107) > 12 + (y - 50) * 0.45) { y = rnd(92, 226); x = 107 + rnd(-1, 1) * (y - 50) * 0.42; } // from the keyboard, or off the branches: somewhere nice
      hung.push([Math.round(x), Math.round(y), hung.length ? (hung[hung.length - 1][2] + 1) % ORN.length : 0]); if (hung.length > 60) hung.shift(); X.store.set('pickem.xmasTree', JSON.stringify(hung));
      paintLast(); Sound.note(Sound.freq(pick(['C5', 'E5', 'G5', 'A5', 'C6']))); FX.sparkle(box.left + x / 214 * box.width, box.top + y / 290 * box.height, 10);
      if (hung.length === 12) { X.toast('What a tree! It’ll look just like this next time you visit.'); FX.party(c.x, c.y, 50); Sound.chime(); }
    }
  });
  function paintLast() { var g = room.querySelector('.xm-hung'); if (g.childNodes.length >= 60) { paintTree(); return; } g.insertAdjacentHTML('beforeend', ornament(hung[hung.length - 1])); }

  // ══ Page-wide taps ══════════════════════════════════════════
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var elf = t.closest('.xm-elf'); if (elf) { foundElf(elf); return; }
    var c = t.closest('.xm-cap'); if (c) { c.classList.remove('shook'); void c.offsetWidth; c.classList.add('shook'); Sound.puff(); FX.puff(e.clientX, e.clientY + 8, 26); return; }
    // Anywhere on the night behind the cards: a snowball.
    if (t === document.documentElement || t === document.body || t === main || t.matches('body > .wrap, footer.site')) FX.snowball(e.clientX, e.clientY);
  });

  // app.js rebuilds the cards after every refresh, so dress them again and put the
  // fireplace (which keeps its own state) back under the standings.
  function update(l) {
    last = l; if (!l || l.fatal || !l.stats) { room.remove(); return; }
    fillSocks(); var first = main.querySelector('.card'); if (first) first.parentNode.insertBefore(room, first.nextSibling);
    dress(); snow(room, 401); hide(room, 'room');
  }
  var width = innerWidth; addEventListener('resize', function () { if (Math.abs(innerWidth - width) < 30 || !last) return; width = innerWidth; document.querySelectorAll('.xm-cap').forEach(function (c) { c.remove(); }); dress(); snow(room, 401); });
  document.addEventListener('pickem:rendered', function (e) { update(e.detail); });
})();
