// Tiebreaker race for Monday night (the "number line" look).
// When the week comes down to the combined-score guesses, a race card goes at
// the top of the page: a football slides along the score line, each person who
// is still in it owns the stretch of the line where their guess is closest, and
// the stretch the ball sits in is who's winning. When the game ends, the
// winner's stretch lights up with a small celebration.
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
  var COLORS = ['blue', 'gold', 'red', 'green', 'purple'];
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
    // Only the people the tiebreaker can still matter for.
    var inIt = guessers.filter(function (p) { var x = paths[people.indexOf(p)]; return x && (x.alive || x.clinched); });
    if (inIt.length < 2 && force !== '1') return;
    if (inIt.length < 2) inIt = guessers;
    var rows = inIt.map(function (p) { return { n: p, g: guesses[p], pick: tb.picks && tb.picks[p] }; })
      .sort(function (a, b) { return a.g - b.g || (a.n < b.n ? -1 : 1); });
    rows.forEach(function (r, i) { r.c = COLORS[i % COLORS.length]; });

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

    draw(rows, tb, total, final, lead, stats, people);
  }
  document.addEventListener('pickem:rendered', function (e) { rendered(e.detail); });

  function draw(rows, tb, total, final, lead, stats, people) {
    var main = document.getElementById('main');
    if (!main) return;
    var old = document.getElementById('race');
    if (old) old.remove();

    var gs = rows.map(function (r) { return r.g; });
    var lo = Math.floor((Math.min.apply(null, gs.concat(total != null ? [total] : [])) - 8) / 5) * 5;
    var hi = Math.ceil((Math.max.apply(null, gs.concat(total != null ? [total] : [])) + 8) / 5) * 5;
    lo = Math.max(0, lo);
    var pct = function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); };

    // Each person's stretch of the line.
    var zones = rows.map(function (r, i) {
      var a = i === 0 ? lo : Math.floor((rows[i - 1].g + r.g) / 2) + 0.5;
      var b = i === rows.length - 1 ? hi : Math.floor((r.g + rows[i + 1].g) / 2) + 0.5;
      return { r: r, a: a, b: b };
    });
    var ranges = zones.map(function (z, i) {
      var from = Math.ceil(z.a), to = Math.floor(z.b);
      var txt = i === 0 ? to + ' or less' : i === zones.length - 1 ? from + ' or more' : (from === to ? 'exactly ' + from : to - from === 1 ? from + ' or ' + to : from + ' to ' + to);
      return '<span class="rc-chip rc-' + z.r.c + '"><b>' + esc(z.r.n) + ' ' + z.r.g + '</b> wins at ' + txt + '</span>';
    }).join('');

    var ticks = [];
    for (var v = lo; v <= hi; v += 5) ticks.push('<div class="rc-tick" style="left:' + pct(v) + '%">' + v + '</div>');

    // Stagger name pins that sit close together.
    var level = 0, prev = -99;
    var pins = rows.map(function (r) {
      level = r.g - prev < 4 ? (level + 1) % 2 : 0; prev = r.g;
      var dim = final && lead && r.n !== lead.n ? ' rc-dim' : '';
      return '<div class="rc-pin rc-' + r.c + dim + '" style="left:' + pct(r.g) + '%;top:' + (level ? 26 : 0) + 'px"><span>' + esc(r.n) + ' <b>' + r.g + '</b></span><i style="height:' + (level ? 18 : 44) + 'px"></i></div>';
    }).join('');

    var teams = esc(tb.away) + ' at ' + esc(tb.home);
    var score = tb.state !== 'pre' && tb.awayScore != null ? esc(tb.away) + ' ' + tb.awayScore + ', ' + esc(tb.home) + ' ' + tb.homeScore : '';
    var clock = final ? 'Final' : tb.state === 'pre' ? 'Kickoff 8:15 PM ET' : (tb.detail || 'Live');

    var status;
    if (total == null) status = 'Kickoff is at 8:15 PM ET. Every point moves the ball.';
    else if (final && lead) status = esc(lead.n) + ' wins week ' + esc(RACE_WEEK) + '!';
    else if (lead) {
      var d = Math.abs(lead.g - total);
      status = esc(lead.n) + ' is closest right now' + (d === 0 ? ', right on the number' : ', ' + d + ' away');
    }

    var ball = total == null ? '' :
      '<div class="rc-ball" style="left:' + pct(total) + '%"><svg viewBox="0 0 34 22" aria-hidden="true"><ellipse cx="17" cy="11" rx="16" ry="10" fill="#7a3e1d"/><path d="M10 11h14M13 8v6M17 8v6M21 8v6" stroke="#fff" stroke-width="1.6"/></svg><span>' + total + '</span></div>';

    var rec = '';
    if (final && lead) {
      var s = stats[people.indexOf(lead.n)];
      rec = '<div class="rc-banner rc-bg-' + lead.c + '">🏆 ' + esc(lead.n) + ' wins week ' + esc(RACE_WEEK) +
        '<small>Guessed ' + lead.g + '. The final combined score was ' + total + (s ? '. Finished ' + s.w + '-' + s.l + ' on picks.' : '.') + '</small></div>';
    }

    var html =
      '<section id="race" class="race' + (final ? ' rc-final' : '') + '" aria-label="Tiebreaker race">' +
        '<canvas class="rc-fx" aria-hidden="true"></canvas>' +
        '<div class="rc-head"><h2>Tonight\'s tiebreaker race</h2>' +
          '<p>' + esc(rows.map(function (r) { return r.n; }).join(', ').replace(/, ([^,]*)$/, ' and $1')) + ' are tied on picks. Closest guess at the combined score of ' + teams + ' wins the week.</p></div>' +
        '<div class="rc-score"><span class="rc-clock">' + esc(clock) + '</span>' + (score ? '<span>' + score + '</span>' : '') + '</div>' +
        '<div class="rc-status' + (lead ? ' rc-t-' + lead.c : '') + '">' + status + '</div>' +
        '<div class="rc-line">' +
          zones.map(function (z) {
            var win = final && lead && z.r.n === lead.n ? ' rc-win' : '';
            var now = !final && lead && z.r.n === lead.n && total != null ? ' rc-now' : '';
            return '<div class="rc-zone rc-bg-' + z.r.c + win + now + '" style="left:' + pct(z.a) + '%;width:' + (pct(z.b) - pct(z.a)) + '%"></div>';
          }).join('') +
          '<div class="rc-axis"></div>' + ticks.join('') + pins + ball +
        '</div>' +
        '<div class="rc-chips">' + ranges + '</div>' +
        rec +
      '</section>';
    main.insertAdjacentHTML('afterbegin', html);
    document.title = final && lead ? '🏆 ' + lead.n + ' wins week ' + RACE_WEEK : (total != null ? total + ' · Tiebreaker race' : origTitle);

    var key = final && lead ? lead.n + ':' + total : '';
    if (key && key !== celebrated) { celebrated = key; confetti(lead.c); }
  }

  function confetti(c) {
    if (REDUCED) return;
    var cv = document.querySelector('#race .rc-fx');
    if (!cv) return;
    var w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight, x = cv.getContext('2d');
    var css = getComputedStyle(document.getElementById('race'));
    var main = css.getPropertyValue('--rc-' + c).trim() || '#c98d12';
    var cols = [main, css.getPropertyValue('--rc-gold').trim() || '#c98d12', '#ffffff', main];
    var ps = [], i, n = 0;
    for (i = 0; i < 90; i++) ps.push({ x: w / 2 + (Math.random() - .5) * w * .6, y: h * .4, vx: (Math.random() - .5) * 8, vy: -Math.random() * 9 - 3, s: Math.random() * 6 + 4, r: Math.random() * 6, c: cols[i % 4] });
    (function step() {
      x.clearRect(0, 0, w, h);
      ps.forEach(function (p) { p.vy += .25; p.x += p.vx; p.y += p.vy; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (++n < 130) requestAnimationFrame(step); else x.clearRect(0, 0, w, h);
    })();
  }
})();
