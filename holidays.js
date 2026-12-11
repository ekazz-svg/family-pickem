// December holiday looks: the moving decorations in the header.
// index.html picks the look (data-holiday on <html>) from holidayTheme in config.js;
// the colors are in holidays.css. Nothing here touches the scores or picks.
(function () {
  'use strict';
  var H = document.documentElement.getAttribute('data-holiday');
  var head = document.querySelector('.masthead');
  var wrap = head && head.querySelector('.wrap');
  if (!wrap) return;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function f1(n) { return Math.round(n * 10) / 10; }

  // Things that drift down the header (snow, confetti, sprinkles…).
  function falling(n, colors, w, h, radius) {
    var out = '';
    for (var i = 0; i < n; i++) {
      out += '<span class="hf-fall" style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + Math.round(rnd(w[0], w[1])) + 'px;height:' +
        Math.round(rnd(h[0], h[1])) + 'px;border-radius:' + radius + ';background:' + pick(colors) + ';animation-duration:' +
        rnd(7, 14).toFixed(1) + 's;animation-delay:-' + rnd(0, 14).toFixed(1) + 's"></span>';
    }
    return out;
  }
  var STAR = 'M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z';
  // Twinkling stars at [left %, top px, size px].
  function stars(spots, color) {
    return spots.map(function (s, i) {
      return '<svg class="hf-tw" viewBox="0 0 24 24" style="left:' + s[0] + '%;top:' + s[1] + 'px;width:' + s[2] + 'px;height:' + s[2] +
        'px;animation-delay:-' + (i * 0.45).toFixed(2) + 's"><path d="' + STAR + '" fill="' + color + '"/></svg>';
    }).join('');
  }
  // One knit stitch (a little V) in a u×u cell.
  function stitch(x, y, u, color, w) {
    return '<path d="M' + f1(x + u * 0.15) + ' ' + f1(y + u * 0.2) + 'L' + f1(x + u * 0.5) + ' ' + f1(y + u * 0.82) + 'L' + f1(x + u * 0.85) + ' ' +
      f1(y + u * 0.2) + '" stroke="' + color + '" stroke-width="' + f1(w || u * 0.32) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  }
  function grid(rows, ox, oy, u, colors, w) {
    var out = '';
    rows.forEach(function (row, r) {
      for (var c = 0; c < row.length; c++) if (colors[row[c]]) out += stitch(ox + c * u, oy + r * u, u, colors[row[c]], w);
    });
    return out;
  }
  var BALL_LACES = '<path d="M63 104 H107 M68 98 v12 M76 98 v12 M84 98 v12 M92 98 v12 M100 98 v12" stroke="#f7f1e4" stroke-width="2.6" stroke-linecap="round"/>';
  var LED = ['#ff5a52', '#ffd34d', '#5fd896', '#6cc0ff', '#ff8fd0'];
  function fb(cx, cy, rx, ry, rot) { // a small brown football with laces
    return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')"><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry +
      '" fill="#8a4b25" stroke="#4a2814" stroke-width="1.2"/><path d="M' + (cx - rx * 0.5) + ' ' + cy + ' H' + (cx + rx * 0.5) + ' M' + (cx - rx * 0.3) + ' ' +
      (cy - 2.5) + ' v5 M' + cx + ' ' + (cy - 2.5) + ' v5 M' + (cx + rx * 0.3) + ' ' + (cy - 2.5) + ' v5" stroke="#fff" stroke-width="1.3"/></g>';
  }
  var VB = function (x, y) { return ' style="transform-box:view-box;transform-origin:' + x + 'px ' + y + 'px"'; };

  var LOOKS = {
    // ── Week before the week before Christmas: First Snow ─────────────
    snow: {
      pill: '<svg viewBox="0 0 24 24" fill="none" stroke="#dff1f7" stroke-width="2.4" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/></svg>First Snow',
      fx: function () {
        var big = [[12, 16, 12, 3], [37, 13, 14, 9], [61, 18, 11, 6], [86, 14, 13, 1]].map(function (b) {
          return '<svg class="hf-bigflake" viewBox="0 0 24 24" style="left:' + b[0] + '%;width:' + b[1] + 'px;height:' + b[1] + 'px;animation-duration:' + b[2] +
            's;animation-delay:-' + b[3] + 's"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
        }).join('');
        var penguin = '<div class="hf-slide"><svg class="hf-hop" viewBox="0 0 40 46">' +
          '<ellipse cx="6" cy="27" rx="3" ry="8" transform="rotate(25 6 27)" fill="#1c2330"/><ellipse cx="34" cy="27" rx="3" ry="8" transform="rotate(-25 34 27)" fill="#1c2330"/>' +
          '<ellipse cx="20" cy="27" rx="13" ry="16" fill="#1c2330"/><ellipse cx="20" cy="30" rx="8.5" ry="12" fill="#fbfdff"/>' +
          '<circle cx="16.5" cy="17" r="1.9" fill="#fff"/><circle cx="23.5" cy="17" r="1.9" fill="#fff"/><circle cx="17.2" cy="17.3" r="1" fill="#111"/><circle cx="24.2" cy="17.3" r="1" fill="#111"/>' +
          '<path d="M17 20 L24 20.5 L20 24 Z" fill="#f29a2e"/><path d="M9 22 h22 M11 23 l-8 4" stroke="#c8312b" stroke-width="3.4" stroke-linecap="round"/>' +
          '<ellipse cx="14" cy="43" rx="5" ry="2.2" fill="#f29a2e"/><ellipse cx="26" cy="43" rx="5" ry="2.2" fill="#f29a2e"/></svg></div>';
        return falling(26, ['#fff'], [3, 6], [3, 6], '50%') + big +
          stars([[48, 60, 10], [55, 104, 7], [62, 56, 12], [70, 84, 8], [79, 52, 11], [93, 66, 7], [44, 120, 6], [86, 108, 8]], '#fff8d6') + penguin;
      },
      edge: function () {
        return '<svg class="hf-drift" viewBox="0 0 760 30" preserveAspectRatio="none"><path class="hol-fill" d="M0 18 C60 6 120 26 190 16 S320 4 400 16 S540 28 620 14 S720 8 760 16 V31 H0 Z"/></svg>';
      },
      mascot: '<svg class="hm-snowman" viewBox="0 0 160 190" overflow="visible">' +
        '<path class="hm-wave"' + VB(56, 98) + ' d="M56 98 L26 82 M34 86 L28 74 M34 86 L22 88" stroke="#6b4a2c" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
        '<path d="M104 96 L126 74 M118 82 L128 84" stroke="#6b4a2c" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
        '<g class="hm-toss" style="transform-box:fill-box;transform-origin:center">' + fb(134, 62, 16, 9.5, -40) + '</g>' +
        '<circle cx="80" cy="150" r="37" fill="#fbfdff" stroke="#c4d6dc" stroke-width="1.4"/><circle cx="80" cy="100" r="27" fill="#fbfdff" stroke="#c4d6dc" stroke-width="1.4"/>' +
        '<circle cx="80" cy="96" r="2.8" fill="#263036"/><circle cx="80" cy="108" r="2.8" fill="#263036"/><circle cx="80" cy="140" r="3" fill="#263036"/><circle cx="80" cy="154" r="3" fill="#263036"/>' +
        '<circle cx="80" cy="57" r="22" fill="#fbfdff" stroke="#c4d6dc" stroke-width="1.4"/>' +
        '<path d="M57 60 C55 40 67 33 80 33 C94 33 105 41 103 60 L95 60 C94 53 89 49 80 49 C71 49 66 53 65 60 Z" fill="#c8312b" stroke="#7e1b17" stroke-width="1.2"/><path d="M80 33.5 V49" stroke="#fff" stroke-width="5"/>' +
        '<circle class="hm-blink" cx="73" cy="62" r="2.4" fill="#1d2326"/><circle class="hm-blink" cx="87" cy="62" r="2.4" fill="#1d2326"/><path d="M80 66 L97 70 L80 71.5 Z" fill="#ef8a2e"/>' +
        '<path d="M62 64 C64 82 96 82 98 64 M72 77 V66 M88 77 V66" stroke="#cfd6da" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
        '<rect x="58" y="76" width="44" height="9" rx="4.5" fill="#c8312b"/><rect x="88" y="80" width="10" height="28" rx="3" fill="#c8312b"/><path d="M88 91 H98 M88 99 H98" stroke="#1f6b45" stroke-width="3"/></svg>',
    },

    // ── Week before Christmas: Ugly Sweater ───────────────────────────
    sweater: {
      pill: '<svg viewBox="0 0 12 13" fill="#f7efe2"><path d="M6 0l2 3H7l3 4H8.5l3 4h-11l3-4H2l3-4H4z"/><rect x="5" y="11" width="2" height="2" fill="#e8c16a"/></svg>Ugly Sweater',
      fx: function () {
        return '<svg class="hf-knit"><defs><pattern id="hk-t" width="10" height="10" patternUnits="userSpaceOnUse">' + stitch(0, 0, 10, 'rgba(255,255,255,.045)', 3) +
          '</pattern></defs><rect width="100%" height="100%" fill="url(#hk-t)"/></svg>' + falling(12, ['#f7efe2', '#e8c16a', '#f7efe2'], [6, 9], [6, 9], '50%');
      },
      edge: function (w) {
        var u = 5, cream = '#f7efe2', tan = '#d9a066';
        var tree = ['...X...', '..XXX..', '.XXXXX.', '..XXX..', '.XXXXX.', 'XXXXXXX', '...T...'];
        var ball = ['..BBB..', '.BWBWB.', 'BWWWWWB', '.BWBWB.', '..BBB..'];
        var motif = grid(tree, u, u, u, { X: cream, T: tan }) + grid(ball, 9 * u, 2 * u, u, { B: tan, W: cream });
        var leds = '';
        for (var i = 0, x = 14; x < w; x += 38, i++) {
          leds += '<circle class="hf-led" cx="' + x + '" cy="6" r="3.8" fill="' + LED[i % 5] + '" style="color:' + LED[i % 5] + ';animation-delay:-' + ((i % 5) * 0.25).toFixed(2) + 's"/>';
        }
        return '<svg class="hf-band"><defs>' +
          '<pattern id="hk-r" width="5" height="5" patternUnits="userSpaceOnUse">' + stitch(0, 0, u, '#9c2230') + '</pattern>' +
          '<pattern id="hk-g" width="5" height="5" patternUnits="userSpaceOnUse">' + stitch(0, 0, u, '#1d5a3a') + '</pattern>' +
          '<pattern id="hk-za" width="20" height="10" patternUnits="userSpaceOnUse">' + stitch(0, 0, u, cream) + stitch(10, 5, u, cream) + '</pattern>' +
          '<pattern id="hk-zb" width="20" height="10" patternUnits="userSpaceOnUse">' + stitch(0, 5, u, cream) + stitch(10, 0, u, cream) + '</pattern>' +
          '<pattern id="hk-d" width="10" height="5" patternUnits="userSpaceOnUse">' + stitch(0, 0, u, '#1d5a3a') + '</pattern>' +
          '<pattern id="hk-m" x="0" y="15" width="80" height="45" patternUnits="userSpaceOnUse">' + motif + '</pattern></defs>' +
          '<rect width="100%" height="75" fill="#86192a"/><rect width="100%" height="75" fill="url(#hk-r)"/><rect width="100%" height="5" fill="url(#hk-d)"/>' +
          '<rect y="5" width="100%" height="10" fill="url(#hk-za)"/><rect y="15" width="100%" height="45" fill="#174a30"/><rect y="15" width="100%" height="45" fill="url(#hk-g)"/>' +
          '<rect y="15" width="100%" height="45" fill="url(#hk-m)"/><rect y="60" width="100%" height="10" fill="url(#hk-zb)"/><rect y="70" width="100%" height="5" fill="url(#hk-d)"/></svg>' +
          '<svg class="hf-leds">' + leds + '</svg>';
      },
      mascot: (function () {
        var U = 11, ring = '', flakes = '';
        var big = grid(['....XXXXX....', '..XXXXXXXXX..', '.XCXXLXLXXCX.', 'XXCXLLLLLXCXX', 'XXCXXLXLXXCXX', '.XCXXXXXXXCX.', '..XXXXXXXXX..', '....XXXXX....'],
          0, 0, U, { X: '#c07a42', C: '#f7efe2', L: '#f7efe2' }, U * 0.5);
        for (var j = 0; j < 16; j++) {
          var a = j * Math.PI / 8;
          ring += '<circle class="hf-led" cx="' + f1(71.5 + 86 * Math.cos(a)) + '" cy="' + f1(44 + 60 * Math.sin(a)) + '" r="3.6" fill="' + LED[j % 5] +
            '" style="color:' + LED[j % 5] + ';animation-delay:-' + (j * 0.12).toFixed(2) + 's"/>';
        }
        [[-34, 4], [156, 72]].forEach(function (o, k) {
          flakes += '<g class="hf-tw" style="animation-delay:-' + k * 0.9 + 's">' +
            grid(['.X.', 'XXX', '.X.'], o[0], o[1], U, { X: '#e8c16a' }, U * 0.3) + '</g>';
        });
        return '<svg class="hm-knitball" viewBox="-44 -22 240 144" overflow="visible">' + ring +
          '<g class="hm-hop" style="transform-box:fill-box;transform-origin:50% 100%">' + big + '</g>' + flakes + '</svg>';
      })(),
    },

    // ── Christmas week: lights ─────────────────────────────────────────
    christmas: {
      pill: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe3a3" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M2 9h20M12 9v12M12 9C9 3 5 5 7 8M12 9c3-6 7-4 5-1"/></svg>Christmas',
      fx: function () {
        return falling(18, ['#fff', '#fff', '#ffe9b8'], [3, 6], [3, 6], '50%') +
          stars([[52, 88, 8], [60, 120, 7], [66, 62, 10], [50, 140, 6], [95, 92, 8]], '#ffe9a8');
      },
      edge: function (w) {
        var span = 260, wire = '', bulbs = '', n = 0, pal = ['#ff5a52', '#ffcc4d', '#5fd896', '#6cc0ff', '#ff8fc8'];
        for (var x0 = -20; x0 < w; x0 += span) {
          var x1 = x0 + span, cx = (x0 + x1) / 2;
          wire += 'M' + x0 + ' 6 Q' + cx + ' 50 ' + x1 + ' 6 ';
          [0.12, 0.27, 0.42, 0.58, 0.73, 0.88].forEach(function (t) {
            var x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
            var y = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 50 + t * t * 6;
            var ang = Math.atan2(2 * (1 - t) * 44 - 2 * t * 44, 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx)) * 90 / Math.PI;
            var col = pal[n % 5];
            bulbs += '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + Math.round(ang) + ')"><rect x="-2.6" y="0" width="5.2" height="5" rx="1" fill="#24382c"/>' +
              '<path class="hf-bulb" d="M0 4 C5 6 5.5 13 0 18 C-5.5 13 -5 6 0 4Z" fill="' + col + '" style="color:' + col + ';animation-delay:' + (n * 0.11).toFixed(2) + 's"/>' +
              '<ellipse cx="-1.6" cy="9" rx="1.1" ry="2.4" fill="#fff" opacity=".55"/></g>';
            n++;
          });
        }
        return '<svg class="hf-lights"><path d="' + wire + '" stroke="#24382c" stroke-width="2" fill="none"/>' + bulbs + '</svg>';
      },
      mascot: (function () {
        var C = '#fdf1d0';
        function deer(ox, nose) {
          return '<g transform="translate(' + ox + ' 0)"><g class="hm-gallop" style="transform-box:fill-box;transform-origin:center">' +
            '<ellipse cx="13" cy="16" rx="9" ry="4.5" fill="' + C + '"/><path d="M6 14 L2 8" stroke="' + C + '" stroke-width="3.4" stroke-linecap="round"/>' +
            '<ellipse cx="2" cy="7" rx="3.4" ry="2.2" fill="' + C + '"/><path d="M3 5 l-1 -4 M3 5 l3 -3 M2 3 l-3 -1" stroke="' + C + '" stroke-width="1.3" stroke-linecap="round"/>' +
            '<path d="M7 19 l-4 5 M10 20 l-1 5 M17 20 l3 5 M20 19 l5 3" stroke="' + C + '" stroke-width="1.8" stroke-linecap="round"/></g>' +
            (nose ? '<circle class="hm-nose" cx="-1" cy="7.4" r="1.9" fill="#ff3b3b"/>' : '') + '</g>';
        }
        var trail = [[128, 10, 0], [138, 18, 0.5], [146, 6, 1], [156, 14, 1.4]].map(function (t) {
          return '<path class="hf-tw" d="M' + t[0] + ' ' + t[1] + ' l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z" fill="#fff3b0" style="animation-delay:-' + t[2] + 's"/>';
        }).join('');
        var sleigh = '<svg class="hm-sleigh" viewBox="-6 -6 170 40" overflow="visible">' + deer(0, true) + deer(30, false) +
          '<path d="M3 10 L66 13" stroke="' + C + '" stroke-width=".9" opacity=".8"/>' +
          '<circle cx="94" cy="7" r="6" fill="#e8343f"/><circle cx="94" cy="0" r="3.4" fill="#f6d4b4"/><path d="M91 -2 L97 -2 L99 -7 Z" fill="#e8343f"/><circle cx="106" cy="5" r="6" fill="#a8743f"/>' +
          '<path d="M66 12 h40 q8 0 10 -8 l3 0 q-2 15 -15 15 h-31 q-7 0 -7 -7z" fill="#c9a24a"/>' +
          '<path d="M64 25 h50 q7 0 7 -6 M74 19 v6 M104 19 v6" stroke="' + C + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' + trail + '</svg>';
        var ball = '<svg class="hm-santaball" viewBox="0 0 180 160"><g transform="rotate(-18 85 100)">' +
          '<ellipse cx="85" cy="104" rx="64" ry="38" fill="#8a4b25" stroke="#4a2814" stroke-width="1.6"/>' +
          '<path d="M38 80 C45 95 45 113 38 128 M132 80 C125 95 125 113 132 128" stroke="#f7f1e4" stroke-width="4.5" fill="none"/>' + BALL_LACES +
          '<g class="hm-tip"' + VB(112, 60) + '><path d="M58 66 C60 38 84 20 110 22 C126 24 138 36 142 52 C132 45 121 44 113 48 C114 55 114 60 113 66 Z" fill="#d42a35" stroke="#7e1218" stroke-width="1.4"/>' +
          '<circle cx="144" cy="56" r="10" fill="#fbf7f0" stroke="#d9cfc0" stroke-width="1.2"/></g>' +
          '<rect x="50" y="58" width="72" height="16" rx="8" fill="#fbf7f0" stroke="#d9cfc0" stroke-width="1.2"/></g></svg>';
        return sleigh + ball;
      })(),
    },

    // ── New Year's week ────────────────────────────────────────────────
    newyear: {
      pill: '<svg viewBox="0 0 24 24"><path d="' + STAR + '" fill="#f3e2b0"/></svg>New Year\'s',
      fx: function (w) {
        var cols = ['#e3c77a', '#e3c77a', '#cfd6e4', '#e89aa8', '#f3e2b0'], conf = '';
        for (var i = 0; i < Math.round(w / 18); i++) {
          var x = rnd(0, w), y = rnd(0, 300), c = pick(cols);
          conf += i % 3 === 0
            ? '<circle cx="' + Math.round(x) + '" cy="' + Math.round(y) + '" r="' + rnd(1.2, 2.4).toFixed(1) + '" fill="' + c + '" opacity=".7"/>'
            : '<rect x="' + Math.round(x) + '" y="' + Math.round(y) + '" width="' + rnd(3, 6).toFixed(1) + '" height="' + rnd(7, 11).toFixed(1) + '" rx="1" fill="' + c +
              '" opacity=".55" transform="rotate(' + Math.round(rnd(0, 180)) + ' ' + Math.round(x) + ' ' + Math.round(y) + ')"/>';
        }
        return '<svg class="hf-confetti">' + conf + '</svg>' + falling(24, ['#e3c77a', '#e89aa8', '#cfd6e4', '#f3e2b0', '#a9c8ff'], [4, 7], [7, 11], '1px');
      },
      edge: function () { return '<div class="hf-goldrule"></div>'; },
      mascot: (function () {
        function burst(cx, cy, rad, col, delay) {
          var rays = '';
          for (var k = 0; k < 14; k++) {
            var a = k * Math.PI / 7, c = Math.cos(a), s = Math.sin(a);
            rays += '<path d="M' + f1(cx + rad * 0.35 * c) + ' ' + f1(cy + rad * 0.35 * s) + ' L' + f1(cx + rad * c) + ' ' + f1(cy + rad * s) + '" stroke="' + col +
              '" stroke-width="2.2" stroke-linecap="round"/><circle cx="' + f1(cx + rad * 1.12 * c) + '" cy="' + f1(cy + rad * 1.12 * s) + '" r="1.8" fill="' + col + '"/>';
          }
          return '<g class="hm-fw" style="transform-box:view-box;transform-origin:' + cx + 'px ' + cy + 'px;animation-delay:-' + delay + 's">' + rays + '</g>';
        }
        var now = new Date();
        var yr = String(now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1);
        var z = yr.indexOf('0');
        var ball = '<svg class="hm-flip" viewBox="0 0 64 104"><ellipse cx="32" cy="52" rx="27" ry="47" fill="none" stroke="#e3c77a" stroke-width="3"/>' +
          '<path d="M32 32 V72 M25 38 h14 M25 46 h14 M25 54 h14 M25 62 h14" stroke="#e3c77a" stroke-width="2.6" stroke-linecap="round"/>' +
          '<path d="M12 22 C22 28 42 28 52 22 M12 82 C22 76 42 76 52 82" stroke="#e3c77a" stroke-width="2.6" fill="none"/></svg>';
        var num = z < 0 ? '<span>' + yr + '</span>' : '<span>' + yr.slice(0, z) + '</span>' + ball + '<span>' + yr.slice(z + 1) + '</span>';
        return '<svg class="hm-fireworks" viewBox="0 0 340 200" overflow="visible">' +
          burst(48, 92, 28, '#f3d98b', 0) + burst(190, 44, 20, '#ff9fb4', 1.1) + burst(318, 64, 22, '#a9c8ff', 1.9) + burst(96, 168, 18, '#f3e2b0', 0.6) + '</svg>' +
          '<div class="hm-year">' + num + '</div>' +
          stars([[62, 70, 12], [97, 76, 9], [74, 200, 10], [90, 188, 12], [60, 172, 8], [84, 60, 7]], '#fff3c4');
      })(),
    },

    // ── Spare: Gingerbread (set holidayTheme: "gingerbread" to use it) ──
    gingerbread: {
      pill: '<svg viewBox="0 0 12 16" fill="none" stroke-linecap="round"><path d="M3 15V5a3 3 0 0 1 6 0" stroke="#fffaf2" stroke-width="3"/><path d="M3 13v-1.5M3 8.5V7M5 2.6l1.4 .2" stroke="#d23b3b" stroke-width="3"/></svg>Gingerbread',
      fx: function () {
        var b = '#c27536', I = '#fffaf2';
        var runner = '<div class="hf-run"><svg viewBox="0 0 34 40" overflow="visible">' +
          '<path class="hm-legA hm-fast"' + VB(14, 26) + ' d="M14 26 L9 37" stroke="' + b + '" stroke-width="6" stroke-linecap="round"/>' +
          '<path class="hm-legB hm-fast"' + VB(20, 26) + ' d="M20 26 L24 37" stroke="' + b + '" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="M12 17 L4 13 M22 17 L30 21" stroke="' + b + '" stroke-width="6" stroke-linecap="round"/><rect x="10" y="14" width="14" height="15" rx="6" fill="' + b + '"/>' +
          '<circle cx="17" cy="9" r="7" fill="' + b + '"/><circle cx="14.5" cy="8.5" r="1.1" fill="' + I + '"/><circle cx="19.5" cy="8.5" r="1.1" fill="' + I + '"/>' +
          '<path d="M14 12 q3 2.4 6 0" stroke="' + I + '" stroke-width="1.2" fill="none"/><circle cx="17" cy="19" r="1.5" fill="#d23b3b"/><circle cx="17" cy="24" r="1.5" fill="#2e9a6e"/></svg></div>';
        return falling(22, ['#ff9ec7', '#7fe0c0', '#ffe27a', '#8fd0ff', '#fffaf2'], [3, 4], [8, 11], '3px') +
          stars([[52, 70, 9], [60, 104, 7], [46, 120, 6], [66, 60, 8]], '#fff4dc') + runner;
      },
      edge: function (w) {
        var scal = 'M-10 10 ', dots = '';
        for (var x = -10; x < w + 20; x += 20) scal += 'q 10 14 20 0 ';
        for (var d = 0, i = 0; d < w + 20; d += 20, i++) dots += '<circle class="hf-tw" cx="' + d + '" cy="3" r="2.2" fill="#fffaf2" style="animation-delay:-' + ((i % 6) * 0.3).toFixed(1) + 's"/>';
        return '<svg class="hf-icing"><path class="hol-fill" d="' + scal + 'V31 H-10 Z"/><path d="' + scal + '" stroke="#fffaf2" stroke-width="4" fill="none" stroke-linecap="round"/>' + dots + '</svg>';
      },
      mascot: (function () {
        var B = '#b8692f', I = '#fffaf2';
        return '<svg class="hm-ginger" viewBox="0 0 170 196" overflow="visible">' +
          '<g class="hm-legA"' + VB(70, 124) + '><path d="M70 124 L52 176" stroke="' + B + '" stroke-width="24" stroke-linecap="round"/>' +
          '<path d="M44 170 h18 M44 175 q4.5 -5 9 0 q4.5 5 9 0" stroke="' + I + '" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>' +
          '<g class="hm-legB"' + VB(100, 124) + '><path d="M100 124 L114 174" stroke="' + B + '" stroke-width="24" stroke-linecap="round"/>' +
          '<path d="M104 168 h18 M104 173 q4.5 -5 9 0 q4.5 5 9 0" stroke="' + I + '" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>' +
          '<g class="hm-armA"' + VB(66, 84) + '><path d="M66 84 L30 62" stroke="' + B + '" stroke-width="26" stroke-linecap="round"/>' +
          '<path d="M24 52 l5 5 -5 5 5 5 M41 52 l-5 5 5 5 -5 5" stroke="' + I + '" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(30 32 60)"/></g>' +
          '<rect x="54" y="66" width="62" height="70" rx="26" fill="' + B + '"/><circle cx="85" cy="44" r="27" fill="' + B + '"/>' +
          '<path d="M60 76 C66 68 76 66 85 66 C94 66 104 68 110 76 M60 30 C66 16 104 16 110 30 M85 18 V30" stroke="' + I + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<circle class="hm-blink" cx="76" cy="42" r="3.6" fill="' + I + '"/><circle class="hm-blink" cx="94" cy="42" r="3.6" fill="' + I + '"/>' +
          '<circle cx="76.6" cy="42.6" r="1.6" fill="#3b1d0c"/><circle cx="94.6" cy="42.6" r="1.6" fill="#3b1d0c"/>' +
          '<path d="M75 54 C80 59 90 59 95 54" stroke="' + I + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<circle cx="85" cy="88" r="5" fill="#d23b3b"/><circle cx="85" cy="104" r="5" fill="#2e9a6e"/><circle cx="85" cy="120" r="5" fill="#d23b3b"/>' +
          '<g class="hm-armB"' + VB(104, 86) + '><path d="M104 86 L134 104" stroke="' + B + '" stroke-width="26" stroke-linecap="round"/>' + fb(146, 106, 17, 10, -30) +
          '<circle cx="134" cy="104" r="9" fill="' + B + '"/></g></svg>';
      })(),
    },
  };

  var look = LOOKS[H];
  if (!look) return;

  var pill = document.querySelector('.holiday-pill');
  if (pill) pill.innerHTML = look.pill.replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
  function layer(cls, parent, first) {
    var el = document.createElement('div');
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    if (first) parent.insertBefore(el, parent.firstChild); else parent.appendChild(el);
    return el;
  }
  var fx = layer('hol-fx', head, true);
  var edge = layer('hol-edge', head);
  layer('hol-mascot', wrap).innerHTML = look.mascot;

  // The full-width layers are drawn for the header's width, and again if it changes.
  var drawnAt = 0;
  function draw() {
    var w = head.clientWidth;
    if (!w || Math.abs(w - drawnAt) < 40) return;
    drawnAt = w;
    fx.innerHTML = look.fx(w);
    edge.innerHTML = look.edge(w);
  }
  draw();
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 200); });
})();
