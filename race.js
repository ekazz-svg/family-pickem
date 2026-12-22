// Tiebreaker race for Monday night.
// When the week comes down to the combined-score guesses, a race card goes at
// the top of the page: a football field where the yard lines are the combined
// score. Each person who is still in it owns the stretch of field where their
// guess is closest, and whoever's stretch the ball is on is winning. When the
// game ends the card turns the winner's color, with a small celebration.
// It turns on by itself for RACE_WEEK. Preview any time with ?race=1, and add
// &total=38 (and &final=1) to try a score. ?race=0 keeps it off.
(function () {
  'use strict';
  var RACE_WEEK = '15';
  var q = new URLSearchParams(location.search);
  var force = q.get('race');
  var fakeTotal = q.has('total') ? parseFloat(q.get('total')) : null;
  var fakeFinal = q.get('final') === '1';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLORS = ['blue', 'gold', 'red', 'purple', 'silver'];
  var celebrated = '';
  var origTitle = document.title;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Closest guess wins; equally close goes to the guess that didn't go over (same rule as app.js).
  function leader(rows, t) {
    return rows.slice().sort(function (a, b) {
      return Math.abs(a.g - t) - Math.abs(b.g - t) || (a.g <= t ? 0 : 1) - (b.g <= t ? 0 : 1);
    })[0];
  }

  function rendered(last) {
    if (force === '0' || !last || last.fatal || !last.sheet) return;
    var on = String(last.sheet.week) === RACE_WEEK || force === '1';
    var guesses = last.sheet.guesses || {};
    var games = last.games || [];
    var tb = games[games.length - 1];
    if (!on || !tb) return;
    var paths = last.paths || [];
    var stats = last.stats || [];
    var people = last.sheet.people || [];
    var guessers = people.filter(function (p) { return guesses[p] != null; });
    if (guessers.length < 2) return;
    // Only the people the tiebreaker can still matter for. Once the game is
    // final only the winner can still win, so then it's everyone who finished
    // tied for the most wins (otherwise the card would vanish at the final whistle).
    var most = Math.max.apply(null, stats.map(function (s) { return s.w; }));
    var inIt = guessers.filter(function (p) {
      var i = people.indexOf(p), x = paths[i];
      return last.tbTotal != null ? stats[i] && stats[i].w === most : x && (x.alive || x.clinched);
    });
    if (inIt.length < 2 && force !== '1') return;
    if (inIt.length < 2) inIt = guessers;
    var rows = inIt.map(function (p) { return { n: p, g: guesses[p], pick: tb.picks && tb.picks[p] }; })
      .sort(function (a, b) { return a.g - b.g || (a.n < b.n ? -1 : 1); });
    // Same jersey color each person has in the rest of the page (.k0 to .k11 in index.html).
    var kit = window.PICKEM_INTERNALS && window.PICKEM_INTERNALS.kit;
    rows.forEach(function (r, i) { r.c = kit ? kit(r.n) : COLORS[i % COLORS.length]; });

    var live = tb.state !== 'pre' && tb.awayScore != null && !tb.manual;
    var total = last.tbTotal != null ? last.tbTotal : live ? tb.awayScore + tb.homeScore : null;
    var final = last.tbTotal != null;
    if (fakeTotal != null && !isNaN(fakeTotal)) { total = fakeTotal; final = fakeFinal; }

    // Winner on a final: the site's own result if it has one, else the closest guess.
    var lead = total != null ? leader(rows, total) : null;
    if (final) {
      var champ = paths.filter(function (x) { return x.clinched; }).map(function (x) { return x.name; });
      var w = rows.filter(function (r) { return champ.indexOf(r.n) >= 0; })[0];
      if (w && fakeTotal == null) lead = w;
    }

    draw(rows, tb, total, final, lead, stats, people, last.sheet.week);
  }
  document.addEventListener('pickem:rendered', function (e) { rendered(e.detail); });

  // Small pieces borrowed from app.js (team names and color tiles).
  function ui(fn, code) {
    var x = window.PICKEM_INTERNALS && window.PICKEM_INTERNALS[fn];
    return x ? x(code) : esc(code);
  }
  function points(n) { return n + ' more point' + (n === 1 ? '' : 's'); }

  // Kickoff clock: "1 hr 28 min", refreshed on its own between score updates.
  function countdown(iso) {
    var ms = iso ? new Date(iso) - Date.now() : NaN;
    if (isNaN(ms)) return '';
    if (ms <= 0) return 'Any minute';
    var m = Math.ceil(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d) return d + (d === 1 ? ' day ' : ' days ') + (h % 24) + ' hr';
    return (h ? h + ' hr ' : '') + (h && !(m % 60) ? '' : (m % 60) + ' min');
  }
  function kickoff(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d)) return 'Kickoff tonight'; // scores didn't load, so no date from ESPN
    return 'Kickoff ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET';
  }
  setInterval(function () {
    var c = document.querySelector('#race [data-kick]');
    if (c) c.textContent = countdown(c.getAttribute('data-kick'));
  }, 15e3);

  // A jersey with the person's name on the back and their guess as the number.
  function jersey(r) {
    var name = String(r.n).toUpperCase();
    return '<svg class="rc-jersey" viewBox="0 0 120 112" aria-hidden="true">' +
      '<path class="rc-j-body" d="M41 6C48 12 72 12 79 6C86 9 95 9 102 14C109 18 112 26 114 36L119 55L98 61L93 50C92 70 92 88 94 107Q60 112 26 107C28 88 28 70 27 50L22 61L1 55L6 36C8 26 11 18 18 14C25 9 34 9 41 6Z"/>' +
      '<path class="rc-j-seam" d="M33 9C27 20 26 35 27 50M87 9C93 20 94 35 93 50"/>' +
      '<path class="rc-j-trim" d="M4 44L26.5 51.5M2.8 49L24.6 56.2M116 44L93.5 51.5M117.2 49L95.4 56.2"/>' +
      '<path class="rc-j-collar" d="M41 6.5C48 13.5 72 13.5 79 6.5"/>' +
      '<text class="rc-j-name" x="60" y="34"' + (name.length > 8 ? ' textLength="62" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(name) + '</text>' +
      '<text class="rc-j-num" x="60" y="90">' + r.g + '</text></svg>';
  }

  var BALL = '<svg viewBox="0 0 44 28" aria-hidden="true"><path d="M2 14C9 3.5 16 1.5 22 1.5S35 3.5 42 14C35 24.5 28 26.5 22 26.5S9 24.5 2 14Z" fill="#8a4520" stroke="#3f1c0a" stroke-width="1.5"/>' +
    '<path d="M6 9.6C14 4.6 30 4.6 38 9.6" stroke="#fff" stroke-opacity=".28" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M9.5 6.2Q12.6 14 9.5 21.8M34.5 6.2Q31.4 14 34.5 21.8" stroke="#fff" stroke-width="2.2" fill="none"/>' +
    '<path d="M15 14H29M18 11v6M22 11v6M26 11v6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';

  var shown = null; // the total the ball is sitting on, so a new score rolls it from there

  function draw(rows, tb, total, final, lead, stats, people, week) {
    var main = document.getElementById('main');
    if (!main) return;
    var old = document.getElementById('race');
    if (old) old.remove();

    var gs = rows.map(function (r) { return r.g; }).concat(total != null ? [total] : []);
    var lo = Math.max(0, Math.floor((Math.min.apply(null, gs) - 8) / 5) * 5);
    var hi = Math.ceil((Math.max.apply(null, gs) + 8) / 5) * 5;
    var edge = Math.max(2, (hi - lo) * .085), d0 = lo - edge, d1 = hi + edge; // room for the ball at either end
    var pct = function (v) { return Math.max(0, Math.min(100, (v - d0) / (d1 - d0) * 100)); };

    // Each person's stretch of the field.
    var zones = rows.map(function (r, i) {
      var a = i === 0 ? d0 : Math.floor((rows[i - 1].g + r.g) / 2) + 0.5;
      var b = i === rows.length - 1 ? d1 : Math.floor((r.g + rows[i + 1].g) / 2) + 0.5;
      var from = Math.ceil(a), to = Math.floor(b);
      var txt = i === 0 ? to + ' or less' : i === rows.length - 1 ? from + ' or more'
        : from === to ? 'exactly ' + from : to - from === 1 ? from + ' or ' + to : from + ' to ' + to;
      return { r: r, a: a, b: b, from: from, to: to, last: i === rows.length - 1, txt: txt };
    });
    var at = lead ? rows.indexOf(lead) : -1;
    // Points only go up. If everyone here has the same wins and the same pick
    // tonight, a stretch the ball has already rolled past can't come back.
    var wins = function (r) { var s = stats[people.indexOf(r.n)]; return s ? s.w : null; };
    var level = rows.every(function (r) { return r.pick && r.pick === rows[0].pick && wins(r) === wins(rows[0]); });
    var gone = function (z) { return total != null && (final ? z.r !== lead : level && !z.last && total > z.to); };

    // ── Words at the top: one headline that changes with the game ──
    var names = rows.map(function (r) { return r.n; }).join(', ').replace(/, ([^,]*)$/, ' and $1');
    var title = 'Tonight\'s tiebreaker race', sub;
    if (total == null || !lead) sub = esc(names) + ' are tied on picks. Closest guess at the combined score wins the week.';
    else if (final) {
      var s = stats[people.indexOf(lead.n)];
      title = '🏆 ' + esc(lead.n) + ' wins week ' + esc(week);
      sub = 'Guessed ' + lead.g + '. The final combined score was ' + total + (s ? '. Finished ' + s.w + '-' + s.l + ' on picks.' : '.');
    } else {
      var next = zones[at + 1];
      title = '<span class="rc-lead">' + esc(lead.n) + '</span> is winning' + (lead.g === total ? ', right on the number' : '');
      sub = next ? esc(next.r.n) + ' takes over at ' + next.from + '. That\'s ' + points(next.from - total) + '.'
        : 'The combined score is past everyone else\'s number.';
    }

    // ── Scoreboard over the field ──
    var hasScore = tb.state !== 'pre' && tb.awayScore != null && !tb.manual;
    var team = function (code, pts, cls) {
      return '<div class="rc-team ' + cls + '">' + ui('teamTile', code) + '<span class="rc-tn">' + ui('teamName', code) + '</span>' +
        (hasScore ? '<b>' + pts + '</b>' : '') + '</div>';
    };
    var mid = total != null
      ? '<b class="rc-total">' + total + '</b><span>combined' + (final ? ', final' : tb.state === 'in' && tb.detail ? ' · ' + esc(tb.detail) : '') + '</span>'
      : '<b class="rc-count"' + (tb.date ? ' data-kick="' + esc(tb.date) + '"' : '') + '>' + (countdown(tb.date) || '8:15 PM ET') + '</b><span>' + kickoff(tb.date) + '</span>';

    // ── The field: mowed stripes, a line every 5, hash marks every point ──
    var turf = '', v, x, busy = (hi - lo) / 5 > 6; // busy: number only the 10s
    zones.forEach(function (z, i) {
      var on = i === at && total != null;
      turf += '<rect class="rc-wash rc-' + z.r.c + (on ? ' rc-on' : total != null ? ' rc-off' : '') + '" fill="url(#rc-g-' + z.r.c + ')" x="' + pct(z.a) + '%" width="' + (pct(z.b) - pct(z.a)) + '%" height="100%"/>';
    });
    for (v = lo - 5; v <= hi; v += 10) if (v + 5 > 0) turf += '<rect class="rc-mow" x="' + pct(v) + '%" width="' + (pct(v + 5) - pct(v)) + '%" height="100%"/>';
    for (v = Math.max(0, Math.ceil(d0)); v <= d1; v++) {
      x = pct(v) + '%';
      if (v % 5) turf += '<line class="rc-hash" x1="' + x + '" x2="' + x + '" y1="34%" y2="39%"/><line class="rc-hash" x1="' + x + '" x2="' + x + '" y1="61%" y2="66%"/>';
      else {
        // Numbers are split around the line, the way they're painted on a real field.
        var t = v < lo || v > hi || (busy && v % 10) ? '' : String(v), a = t.slice(0, -1), b = t.slice(-1);
        turf += '<line class="rc-yard" x1="' + x + '" x2="' + x + '" y1="0" y2="100%"/>' +
          (a ? '<text class="rc-yn" text-anchor="end" x="' + x + '" dx="-3" y="93%">' + a + '</text>' : '') +
          (b ? '<text class="rc-yn" x="' + x + '" dx="3" y="93%">' + b + '</text>' : '');
      }
    }
    var defs = '<defs>' + rows.map(function (r) {
      return '<linearGradient id="rc-g-' + r.c + '" class="rc-' + r.c + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rc-s0"/><stop offset=".8" class="rc-s1"/></linearGradient>';
    }).join('') + '</defs>';
    var bands = zones.map(function (z, i) {
      return '<i class="rc-band rc-' + z.r.c + (gone(z) ? ' rc-gone' : '') + '" style="left:' + pct(z.a) + '%;width:' + (pct(z.b) - pct(z.a)) + '%"></i>';
    }).join('');
    var flags = zones.map(function (z) {
      return '<div class="rc-flag rc-' + z.r.c + (gone(z) ? ' rc-gone' : '') + '" style="left:' + pct(z.r.g) + '%"><i></i><span>' + esc(z.r.n) + ' <b>' + z.r.g + '</b></span></div>';
    }).join('');
    var from = shown == null ? lo : shown;
    var ball = total == null ? '' : '<div class="rc-ball" style="left:' + pct(REDUCED ? total : from) + '%"><i></i>' + BALL + '<b>' + total + '</b></div>';

    var me = '';
    try { me = localStorage.getItem('pickem.me') || ''; } catch (e) { /* private browsing */ }
    var kit = zones.map(function (z, i) {
      var win = i === at && total != null, out = gone(z);
      return '<li class="rc-' + z.r.c + (win ? ' rc-win' : '') + (out ? ' rc-gone' : '') + '">' + jersey(z.r) +
        '<span class="rc-says"><span class="rc-sr">' + esc(z.r.n) + ' guessed ' + z.r.g + ': </span>' +
        (final && win ? 'Winner' : z.r.n === me ? (out ? 'you needed' : 'you win at') : out ? 'needed' : 'wins at') + ' </span>' +
        '<strong>' + (final && win ? (z.r.g === total ? 'Nailed it' : 'Off by ' + Math.abs(z.r.g - total)) : z.txt) + '</strong></li>';
    }).join('');

    var html =
      '<section id="race" class="race' + (final ? ' rc-final' : '') + (lead ? ' rc-' + lead.c : '') + (busy ? ' rc-busy' : '') + '" aria-label="Tiebreaker race">' +
        '<canvas class="rc-fx" aria-hidden="true"></canvas>' +
        '<div class="rc-head"><h2>' + title + '</h2><p>' + sub + '</p></div>' +
        '<div class="rc-stadium">' +
          '<div class="rc-board">' + team(tb.away, tb.awayScore, 'rc-away') + '<div class="rc-mid">' + mid + '</div>' + team(tb.home, tb.homeScore, 'rc-home') + '</div>' +
          '<div class="rc-flags" aria-hidden="true">' + flags + '</div>' +
          '<div class="rc-bands" aria-hidden="true">' + bands + '</div>' +
          '<div class="rc-turf" aria-hidden="true"><svg width="100%" height="100%">' + defs + turf + '</svg>' + ball + '</div>' +
        '</div>' +
        '<ul class="rc-kit" style="--n:' + rows.length + ';--m:' + (rows.length < 4 ? rows.length : rows.length === 4 ? 2 : 3) + '">' + kit + '</ul>' +
      '</section>';
    main.insertAdjacentHTML('afterbegin', html);
    plant();
    if (total != null && !REDUCED) {
      var bl = document.querySelector('#race .rc-ball');
      bl.getBoundingClientRect(); // lock in the starting spot so the roll plays
      bl.style.left = pct(total) + '%';
      if (from !== total) bl.classList.add('rc-roll');
    }
    shown = total;
    document.title = final && lead ? '🏆 ' + lead.n + ' wins week ' + week : (total != null ? total + ' · Tiebreaker race' : origTitle);

    var key = final && lead ? lead.n + ':' + total : '';
    if (key && key !== celebrated) { celebrated = key; confetti(); }
  }

  // Plant the name flags so no name or pole covers another one, however close
  // the guesses are. Each flag can fly left or right of its pole, at one of
  // three heights; try every combination and keep the lowest that fits.
  var ROW = 30;
  function plant() {
    var box = document.querySelector('#race .rc-flags');
    if (!box) return;
    var W = box.clientWidth, els = [].slice.call(box.children);
    var f = els.map(function (e) { return { x: parseFloat(e.style.left) / 100 * W, w: e.querySelector('span').offsetWidth }; });
    var n = f.length, best = null, bestCost = Infinity, N = Math.pow(6, n);
    for (var c = 0; c < N; c++) {
      var k = c, cost = 0, set = [];
      for (var i = 0; i < n; i++) {
        var o = k % 6; k = Math.floor(k / 6);
        var left = o % 2, up = o >> 1, a = left ? f[i].x - f[i].w : f[i].x, b = a + f[i].w;
        if (a < 4 || b > W - 4) cost += 500;
        cost += up * 10 + left;
        set.push({ a: a, b: b, up: up, left: left });
      }
      for (i = 0; i < n && cost < bestCost; i++) for (var j = 0; j < n; j++) {
        if (i === j) continue;
        var p = set[i], q = set[j];
        if (i < j && p.up === q.up && p.a < q.b + 4 && q.a < p.b + 4) cost += 1000; // name over name
        if (q.up >= p.up && f[j].x > p.a - 3 && f[j].x < p.b + 3 && !(f[j].x === f[i].x)) cost += 1000; // pole through name
      }
      if (cost < bestCost) { bestCost = cost; best = set; }
    }
    var top = Math.max.apply(null, best.map(function (s) { return s.up; }));
    box.style.height = (top + 1) * ROW + 12 + 'px';
    els.forEach(function (e, i) {
      e.classList.toggle('rc-left', !!best[i].left);
      e.style.top = (top - best[i].up) * ROW + 4 + 'px';
    });
  }
  window.addEventListener('resize', plant);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(plant);

  function confetti() {
    if (REDUCED) return;
    var cv = document.querySelector('#race .rc-fx');
    if (!cv) return;
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight, x = cv.getContext('2d');
    cv.width = w * dpr; cv.height = h * dpr; x.scale(dpr, dpr);
    var main = getComputedStyle(document.getElementById('race')).getPropertyValue('--c').trim() || '#f2b01e';
    var cols = [main, '#f2b01e', '#ffffff', main];
    var ps = [], i, n = 0;
    for (i = 0; i < 130; i++) ps.push({ x: w / 2 + (Math.random() - .5) * w * .6, y: h * .25, vx: (Math.random() - .5) * 8, vy: -Math.random() * 9 - 3, s: Math.random() * 6 + 4, r: Math.random() * 6, c: cols[i % 4] });
    (function step() {
      x.clearRect(0, 0, w, h);
      ps.forEach(function (p) { p.vy += .25; p.x += p.vx; p.y += p.vy; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (++n < 130) requestAnimationFrame(step); else x.clearRect(0, 0, w, h);
    })();
  }
})();
