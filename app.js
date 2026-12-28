(() => {
  'use strict';

  const CFG = Object.assign(
    { sheetCsvUrl: '', season: 2026, leagueName: "Family Pick'em", tieCountsAsWin: true },
    window.PICKEM_CONFIG || {}
  );
  const QS = new URLSearchParams(location.search);
  const DEMO = QS.has('demo') || !CFG.sheetCsvUrl;
  const ME_KEY = 'pickem.me';
  // Set in index.html from holidayTheme in config.js.
  const HOLIDAY = document.documentElement.getAttribute('data-holiday') || '';
  const THANKSGIVING = HOLIDAY === 'thanksgiving';
  // The words in front of "Live now" / "Up next" during each holiday look.
  const HOLIDAY_EYEBROW = {
    thanksgiving: 'Thanksgiving week', snow: 'Snow day', sweater: 'Sweaters on',
    christmas: 'Under the tree', newyear: 'Ring it in', gingerbread: 'Fresh baked',
  };
  // The phone's address-bar color for each holiday header.
  const HOLIDAY_BAR = { snow: '#2a4470', sweater: '#a52234', christmas: '#0b1738', newyear: '#1b1f3d', gingerbread: '#8a4b22' };

  // ── Teams ────────────────────────────────────────────────────
  // code: [nickname, city, ...other spellings people might type]
  const TEAMS = {
    ARI: ['Cardinals', 'Arizona', 'Cards', 'AZ'],
    ATL: ['Falcons', 'Atlanta'],
    BAL: ['Ravens', 'Baltimore'],
    BUF: ['Bills', 'Buffalo'],
    CAR: ['Panthers', 'Carolina'],
    CHI: ['Bears', 'Chicago'],
    CIN: ['Bengals', 'Cincinnati', 'Cincy'],
    CLE: ['Browns', 'Cleveland'],
    DAL: ['Cowboys', 'Dallas'],
    DEN: ['Broncos', 'Denver'],
    DET: ['Lions', 'Detroit'],
    GB: ['Packers', 'Green Bay', 'GNB', 'Pack'],
    HOU: ['Texans', 'Houston'],
    IND: ['Colts', 'Indianapolis', 'Indy'],
    JAX: ['Jaguars', 'Jacksonville', 'Jags', 'JAC'],
    KC: ['Chiefs', 'Kansas City', 'KAN'],
    LV: ['Raiders', 'Las Vegas', 'LVR', 'OAK'],
    LAC: ['Chargers', 'LA Chargers', 'Los Angeles Chargers', 'Bolts'],
    LAR: ['Rams', 'LA Rams', 'Los Angeles Rams'],
    MIA: ['Dolphins', 'Miami', 'Fins'],
    MIN: ['Vikings', 'Minnesota', 'Vikes'],
    NE: ['Patriots', 'New England', 'Pats', 'NWE'],
    NO: ['Saints', 'New Orleans', 'NOR'],
    NYG: ['Giants', 'NY Giants', 'New York Giants'],
    NYJ: ['Jets', 'NY Jets', 'New York Jets'],
    PHI: ['Eagles', 'Philadelphia', 'Philly'],
    PIT: ['Steelers', 'Pittsburgh'],
    SF: ['49ers', 'San Francisco', 'Niners', 'SFO'],
    SEA: ['Seahawks', 'Seattle', 'Hawks'],
    TB: ['Buccaneers', 'Tampa Bay', 'Bucs', 'Tampa', 'TAM'],
    TEN: ['Titans', 'Tennessee'],
    WSH: ['Commanders', 'Washington', 'WAS', 'Commies'],
  };
  // Tile colors for each team: [background, text, stripe].
  const TEAM_COLORS = {
    ARI: ['#97233F', '#FFFFFF', '#FFB612'], ATL: ['#A71930', '#FFFFFF', '#000000'],
    BAL: ['#241773', '#FFFFFF', '#9E7C0C'], BUF: ['#00338D', '#FFFFFF', '#C60C30'],
    CAR: ['#0085CA', '#FFFFFF', '#101820'], CHI: ['#0B162A', '#FFFFFF', '#C83803'],
    CIN: ['#FB4F14', '#000000', '#000000'], CLE: ['#311D00', '#FFFFFF', '#FF3C00'],
    DAL: ['#003594', '#FFFFFF', '#869397'], DEN: ['#FB4F14', '#002244', '#002244'],
    DET: ['#0076B6', '#FFFFFF', '#B0B7BC'], GB: ['#203731', '#FFB612', '#FFB612'],
    HOU: ['#03202F', '#FFFFFF', '#A71930'], IND: ['#002C5F', '#FFFFFF', '#A2AAAD'],
    JAX: ['#006778', '#FFFFFF', '#D7A22A'], KC: ['#E31837', '#FFFFFF', '#FFB81C'],
    LV: ['#000000', '#A5ACAF', '#A5ACAF'], LAC: ['#0080C6', '#FFFFFF', '#FFC20E'],
    LAR: ['#003594', '#FFD100', '#FFA300'], MIA: ['#008E97', '#FFFFFF', '#FC4C02'],
    MIN: ['#4F2683', '#FFFFFF', '#FFC62F'], NE: ['#002244', '#FFFFFF', '#C60C30'],
    NO: ['#101820', '#D3BC8D', '#D3BC8D'], NYG: ['#0B2265', '#FFFFFF', '#A71930'],
    NYJ: ['#125740', '#FFFFFF', '#000000'], PHI: ['#004C54', '#FFFFFF', '#A5ACAF'],
    PIT: ['#101820', '#FFB612', '#FFB612'], SF: ['#AA0000', '#FFFFFF', '#B3995D'],
    SEA: ['#002244', '#FFFFFF', '#69BE28'], TB: ['#D50A0A', '#FFFFFF', '#34302B'],
    TEN: ['#0C2340', '#FFFFFF', '#4B92DB'], WSH: ['#5A1414', '#FFB612', '#FFB612'],
  };
  const teamVars = (t) => {
    const c = TEAM_COLORS[t];
    return c ? ` style="--tc:${c[0]};--tt:${c[1]};--ts:${c[2]}"` : '';
  };
  const teamTile = (t) => {
    const c = TEAM_COLORS[t];
    const style = teamVars(t);
    return `<span class="abbr${c ? ' colored' : ''}"${style} aria-hidden="true">${esc(t)}</span>`;
  };
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ALIAS = {};
  for (const [code, names] of Object.entries(TEAMS)) {
    ALIAS[norm(code)] = code;
    names.forEach((n) => (ALIAS[norm(n)] = code));
    ALIAS[norm(names[1] + names[0])] = code; // "Baltimore Ravens"
  }
  function teamCode(text) {
    const k = norm(text);
    if (!k) return null;
    if (ALIAS[k]) return ALIAS[k];
    for (const [code, names] of Object.entries(TEAMS)) {
      if (k.includes(norm(names[0]))) return code; // "Ravens!" or "Balt Ravens"
    }
    // Small typos: "Brocnos", "cowobys"
    let best = null, bestD = 3, tie = false;
    for (const [code, names] of Object.entries(TEAMS)) {
      for (const n of names) {
        const d = editDistance(k, norm(n));
        if (d < bestD) { best = code; bestD = d; tie = false; }
        else if (d === bestD && best !== code) tie = true;
      }
    }
    return best && !tie && bestD <= (k.length > 5 ? 2 : 1) ? best : null;
  }
  // Edit distance where swapping two neighboring letters counts as one typo.
  function editDistance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  const teamName = (c) => (TEAMS[c] ? TEAMS[c][0] : c);

  // ── Helpers ──────────────────────────────────────────────────
  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
  function listNames(arr) {
    if (arr.length <= 1) return arr.join('');
    if (arr.length === 2) return arr.join(' and ');
    return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  }
  // The 4th Thursday of November, in the viewer's time zone.
  function isThanksgiving(iso) {
    const d = iso ? new Date(iso) : null;
    return !!d && !isNaN(d) && d.getMonth() === 10 && d.getDay() === 4 && d.getDate() >= 22;
  }
  // Christmas Day and New Year's Eve/Day games get a tag during those looks.
  function holidayGameTag(iso) {
    const d = iso ? new Date(iso) : null;
    if (!d || isNaN(d)) return '';
    const m = d.getMonth(), day = d.getDate();
    if (HOLIDAY === 'christmas' && m === 11 && day === 25) return '<span aria-hidden="true">🎁</span> Christmas Day';
    if (HOLIDAY === 'newyear' && m === 11 && day === 31) return '<span aria-hidden="true">🎆</span> New Year\'s Eve';
    if (HOLIDAY === 'newyear' && m === 0 && day === 1) return '<span aria-hidden="true">🎆</span> New Year\'s Day';
    return '';
  }
  function kickoffText(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  }
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* ignore */ } },
  };

  function parseCSV(text) {
    const rows = [];
    let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.map((r) => r.map((s) => s.trim()));
  }

  // ── Read the sheet tab ───────────────────────────────────────
  function parseSheet(rows) {
    const settings = {}, warnings = [], people = [], games = [], guesses = {};
    let header = null, ovCol = -1;
    for (const r of rows) {
      const first = r[0] || '';
      const key = first.toLowerCase().replace(/[:\s]+$/, '');
      if (!header) {
        if (key === 'away') {
          header = r;
          r.forEach((h, j) => {
            if (j < 2 || !h) return;
            if (/winner|override|result/i.test(h)) ovCol = j;
            else people.push({ name: h, col: j });
          });
        } else if (first) settings[key] = r[1] || '';
        continue;
      }
      if (r.every((c) => !c)) continue;
      if (/^(tie\s*-?\s*break|mnf)/i.test(first)) {
        people.forEach((p) => {
          const v = parseFloat(String(r[p.col] || '').replace(/[^0-9.]/g, ''));
          if (!isNaN(v)) guesses[p.name] = v;
        });
        continue;
      }
      const away = teamCode(r[0]), home = teamCode(r[1]);
      if (!away || !home || away === home) {
        warnings.push(`Couldn't read the teams in the row “${r[0]} / ${r[1]}”, so that row is skipped.`);
        continue;
      }
      const g = { away, home, picks: {}, override: null };
      if (ovCol >= 0 && r[ovCol]) {
        const o = /^tie[d]?$/i.test(r[ovCol]) ? 'TIE' : teamCode(r[ovCol]);
        if (o === 'TIE' || o === away || o === home) g.override = o;
        else warnings.push(`Winner override “${r[ovCol]}” for ${teamName(away)} @ ${teamName(home)} isn't one of those two teams, so it's ignored.`);
      }
      people.forEach((p) => {
        const raw = r[p.col] || '';
        if (!raw) return;
        const t = teamCode(raw);
        if (t === away || t === home) g.picks[p.name] = t;
        else warnings.push(`${p.name}'s pick “${raw}” for ${teamName(away)} @ ${teamName(home)} isn't one of those two teams, so it isn't counted.`);
      });
      games.push(g);
    }
    if (!header) throw new Error('The sheet tab needs a header row that starts with “Away” in column A.');
    if (!games.length) throw new Error('No games found under the “Away / Home” header row.');
    // The sheet keeps a column for everyone who ever plays. Once picks are in,
    // a column with no picks at all means that person sat the week out, so
    // they're left off this week instead of showing 0 wins. (Before anyone's
    // picks are entered, everyone stays listed.)
    const roster = people.map((p) => p.name);
    const played = people.filter((p) => games.some((g) => g.picks[p.name]));
    if (played.length) people.splice(0, people.length, ...played);
    people.forEach((p) => {
      const missing = games.filter((g) => !g.picks[p.name]);
      if (missing.length && missing.length < games.length)
        warnings.push(`${p.name} has no pick for ${listNames(missing.map((g) => `${teamName(g.away)} @ ${teamName(g.home)}`))}.`);
      else if (missing.length === games.length) warnings.push(`${p.name} has no picks entered yet.`);
    });
    const week = parseInt(settings.week, 10);
    const rule = /same/i.test(settings['tiebreaker rule'] || '') ? 'same' : 'closest';
    const tbTotal = parseFloat(settings['tiebreaker total']);
    const weekWinner = (settings['week winner'] || '').split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean);
    return { week: isNaN(week) ? null : week, rule, weekWinner, provisional: settings.provisional || '', tbTotalOverride: isNaN(tbTotal) ? null : tbTotal, people: people.map((p) => p.name), roster, games, guesses, warnings };
  }

  // ── Live scores (ESPN public scoreboard) ─────────────────────
  function normalizeEspn(json) {
    return (json.events || []).map((ev) => {
      const comp = (ev.competitions || [])[0] || {};
      const cs = comp.competitors || [];
      const a = cs.find((c) => c.homeAway === 'away') || cs[0] || {};
      const h = cs.find((c) => c.homeAway === 'home') || cs[1] || {};
      const st = ((comp.status || ev.status || {}).type) || {};
      // Season record (W-L or W-L-T) as ESPN reports it right now.
      const rec = (c) => {
        const r = (c.records || []).find((x) => x.type === 'total' || x.name === 'overall');
        return r && /^\d+-\d+(-\d+)?$/.test(r.summary || '') ? r.summary : null;
      };
      return {
        away: teamCode(a.team && a.team.abbreviation),
        home: teamCode(h.team && h.team.abbreviation),
        awayScore: Number(a.score) || 0,
        homeScore: Number(h.score) || 0,
        awayRec: rec(a),
        homeRec: rec(h),
        state: st.state === 'post' && st.completed === false ? 'pre' : st.state || 'pre',
        detail: st.shortDetail || st.detail || '',
        date: ev.date || comp.date || null,
      };
    });
  }
  function demoEvents() {
    return window.PICKEM_DEMO.games.map(([away, home, as, hs, state, date, detail]) => ({
      away, home, awayScore: as, homeScore: hs, state, date, detail,
    }));
  }

  function merge(sheet, events, liveOk) {
    const warnings = [];
    const games = sheet.games.map((g, i) => {
      const ev = events.find((e) => (e.away === g.away && e.home === g.home) || (e.away === g.home && e.home === g.away));
      const m = { ...g, idx: i, state: 'pre', awayScore: null, homeScore: null, awayRec: null, homeRec: null, winner: null, tie: false, detail: '', date: null, manual: false };
      if (ev) {
        const flip = ev.away !== g.away;
        m.awayScore = flip ? ev.homeScore : ev.awayScore;
        m.homeScore = flip ? ev.awayScore : ev.homeScore;
        m.awayRec = flip ? ev.homeRec : ev.awayRec;
        m.homeRec = flip ? ev.awayRec : ev.homeRec;
        m.state = ev.state;
        m.detail = ev.detail;
        m.date = ev.date;
        if (m.state === 'post') {
          if (m.awayScore > m.homeScore) m.winner = g.away;
          else if (m.homeScore > m.awayScore) m.winner = g.home;
          else m.tie = true;
        }
      } else if (liveOk) {
        warnings.push(`${teamName(g.away)} @ ${teamName(g.home)} isn't on the NFL schedule for Week ${sheet.week}. Check the teams in that row.`);
      }
      if (g.override) {
        m.winner = g.override === 'TIE' ? null : g.override;
        m.tie = g.override === 'TIE';
        if (m.state !== 'post') { m.state = 'post'; m.manual = true; }
      }
      return m;
    });
    const covered = new Set(games.flatMap((g) => [g.away, g.home]));
    const byes = liveOk && events.length ? Object.keys(TEAMS).filter((c) => !covered.has(c) && !events.some((e) => e.away === c || e.home === c)) : [];
    const missingFromSheet = liveOk ? events.filter((e) => !covered.has(e.away) && !covered.has(e.home)) : [];
    missingFromSheet.forEach((e) => warnings.push(`${teamName(e.away)} @ ${teamName(e.home)} is on this week's schedule but not in the sheet.`));
    return { games, byes, warnings };
  }

  // ── Scoring ──────────────────────────────────────────────────
  function score(people, games) {
    return people.map((name) => {
      const s = { name, w: 0, l: 0, upNow: 0, downNow: 0, open: 0 };
      for (const g of games) {
        const p = g.picks[name];
        if (g.state === 'post') {
          if (!p) continue;
          if ((g.winner && p === g.winner) || (g.tie && CFG.tieCountsAsWin)) s.w++; else s.l++;
        } else {
          if (!p) continue;
          s.open++;
          if (g.state === 'in') {
            const lead = g.awayScore > g.homeScore ? g.away : g.homeScore > g.awayScore ? g.home : null;
            if (lead === p) s.upNow++;
            else if (lead) s.downNow++;
          }
        }
      }
      s.max = s.w + s.open;
      return s;
    });
  }

  // Tries every possible outcome of the games still to finish.
  function analyze(people, games, stats, rule, guesses, tbTotal) {
    const tbIdx = games.length - 1;
    const tb = games[tbIdx];
    const open = games.map((g, i) => i).filter((i) => games[i].state !== 'post').slice(0, 16);
    const n = open.length, N = 1 << n, P = people.length;
    const res = people.map(() => ({ win: 0, maybe: 0, lose: 0, seen: new Array(n).fill(0) }));
    const base = stats.map((s) => s.w);
    const scores = new Array(P);
    for (let s = 0; s < N; s++) {
      for (let p = 0; p < P; p++) scores[p] = base[p];
      let mnfWinner = tb.state === 'post' ? tb.winner : null;
      for (let k = 0; k < n; k++) {
        const g = games[open[k]];
        const w = (s >> k) & 1 ? g.home : g.away;
        if (open[k] === tbIdx) mnfWinner = w;
        for (let p = 0; p < P; p++) if (g.picks[people[p]] === w) scores[p]++;
      }
      let top = -1;
      for (let p = 0; p < P; p++) if (scores[p] > top) top = scores[p];
      let set = [];
      for (let p = 0; p < P; p++) if (scores[p] === top) set.push(p);
      if (set.length > 1 && rule === 'same' && mnfWinner) {
        const f = set.filter((p) => tb.picks[people[p]] === mnfWinner);
        if (f.length) set = f;
      }
      let outcome; // per person: 'win' | 'maybe' | 'lose'
      if (set.length > 1 && tbTotal != null && set.every((p) => guesses[people[p]] != null)) {
        const d = set.map((p) => (guesses[people[p]] != null ? Math.abs(guesses[people[p]] - tbTotal) : Infinity));
        const best = Math.min(...d);
        set = set.filter((p, i) => d[i] === best);
        // Equally close: the guess that didn't go over the final total wins.
        const under = set.filter((p) => guesses[people[p]] <= tbTotal);
        if (under.length) set = under;
        outcome = 'win';
      } else outcome = set.length === 1 ? 'win' : 'maybe';
      for (const p of set) {
        res[p][outcome]++;
        for (let k = 0; k < n; k++) res[p].seen[k] |= (s >> k) & 1 ? 2 : 1;
      }
      for (let p = 0; p < P; p++) if (!set.includes(p)) res[p].lose++;
    }
    return people.map((name, p) => {
      const r = res[p];
      const alive = r.win + r.maybe > 0;
      const needs = [];
      if (alive) r.seen.forEach((v, k) => { const g = games[open[k]]; if (v === 1) needs.push(g.away); if (v === 2) needs.push(g.home); });
      return {
        name,
        alive,
        clinched: alive && r.lose === 0 && r.maybe === 0,
        tbOnly: alive && r.win === 0,
        needs,
        outcomes: N,
        openCount: n,
        shareOfOutcomes: (r.win + r.maybe) / N,
      };
    });
  }

  function scoreWeek(sheet, events, liveOk) {
    const merged = merge(sheet, events, liveOk);
    const tb = merged.games[merged.games.length - 1];
    const tbTotal = sheet.tbTotalOverride != null ? sheet.tbTotalOverride
      : tb.state === 'post' && !tb.manual && tb.awayScore != null ? tb.awayScore + tb.homeScore : null;
    const stats = score(sheet.people, merged.games);
    const paths = analyze(sheet.people, merged.games, stats, sheet.rule, sheet.guesses, tbTotal);
    return { ...merged, stats, paths, tbTotal };
  }

  // One line per week for the season table.
  function summarize(sheet, r) {
    const done = r.games.every((g) => g.state === 'post');
    let winners = [], tied = [];
    if (sheet.weekWinner.length) winners = sheet.weekWinner;
    else if (done) {
      winners = r.paths.filter((p) => p.clinched).map((p) => p.name);
      if (!winners.length) tied = r.paths.filter((p) => p.alive).map((p) => p.name);
    }
    return { week: sheet.week, done, winners, tied, stats: r.stats, provisional: /^y/i.test(sheet.provisional || '') };
  }

  // Finished weeks stored in the repo (listed in config.js). Loaded once.
  let pastCache = null;
  async function loadPast() {
    if (pastCache) return pastCache;
    const out = [];
    for (const path of CFG.pastWeeks || []) {
      try {
        const r = await fetch(path, { cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        out.push(parseSheet(parseCSV(await r.text())));
      } catch { /* a missing week just drops out of the season table */ }
    }
    pastCache = out;
    return out;
  }

  async function fetchWeek(week) {
    const u = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=${week}&dates=${CFG.season}`;
    const r = await fetch(u, { cache: 'no-store' });
    if (!r.ok) throw new Error(`status ${r.status}`);
    return normalizeEspn(await r.json());
  }

  // Scores for a finished week. Weeks whose file already lists every winner
  // don't need ESPN (returns null). Fully final weeks are fetched only once.
  // Returns undefined if ESPN couldn't be reached.
  const finalWeeks = {};
  async function pastWeekEvents(sheet) {
    if (sheet.games.every((g) => g.override)) return null;
    if (finalWeeks[sheet.week]) return finalWeeks[sheet.week];
    try {
      const ev = await fetchWeek(sheet.week);
      if (ev.length && ev.every((e) => e.state === 'post')) finalWeeks[sheet.week] = ev;
      return ev;
    } catch {
      return undefined;
    }
  }

  // ── State ────────────────────────────────────────────────────
  let last = null;
  let me = store.get(ME_KEY) || '';
  let timer = null;

  async function load() {
    const btn = $('#refresh');
    btn.disabled = true;
    btn.classList.add('busy');
    $('#updated').textContent = 'Updating…';
    const errors = [];
    try {
      let csvText;
      if (DEMO) csvText = window.PICKEM_DEMO.csv;
      else {
        const url = CFG.sheetCsvUrl + (CFG.sheetCsvUrl.includes('?') ? '&' : '?') + 't=' + Date.now();
        const r = await fetch(url, { cache: 'no-store' });
        if (!r.ok) throw new Error(`Google Sheet returned ${r.status}`);
        csvText = await r.text();
        if (/^\s*</.test(csvText)) throw new Error('The sheet link returned a web page, not CSV. Re-publish the tab as “Comma-separated values (.csv)”.');
      }
      const sheet = parseSheet(parseCSV(csvText));
      let events = [], liveOk = false;
      if (DEMO) { events = demoEvents(); liveOk = true; }
      else if (sheet.week) {
        try {
          events = await fetchWeek(sheet.week);
          liveOk = true;
        } catch (e) {
          errors.push(`Live scores aren't loading right now (${e.message}). Results entered by hand in the sheet still count.`);
        }
      } else errors.push('Put the week number next to “Week” at the top of the sheet tab so live scores can load.');
      const cur = scoreWeek(sheet, events, liveOk);
      const past = (await loadPast()).filter((p) => p.week !== sheet.week);
      const pastEvents = await Promise.all(past.map(pastWeekEvents));
      const season = past
        .map((p, i) => ({ ...summarize(p, scoreWeek(p, pastEvents[i] || [], !!pastEvents[i])), scoresMissing: pastEvents[i] === undefined }))
        .concat(sheet.week ? [summarize(sheet, cur)] : [])
        .sort((a, b) => a.week - b.week);
      last = { sheet, ...cur, season, errors, warnings: [...sheet.warnings, ...cur.warnings], updated: new Date() };
    } catch (e) {
      if (last) last.errors = [`Couldn't refresh: ${e.message}. Showing the last update.`];
      else last = { fatal: e.message, errors: [] };
    }
    render();
    btn.disabled = false;
    btn.classList.remove('busy');
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (DEMO || !last || last.fatal) return;
    const g = last.games || [];
    const live = g.some((x) => x.state === 'in');
    const soon = g.some((x) => x.state === 'pre' && x.date && new Date(x.date) - Date.now() < 20 * 60e3);
    const allDone = g.length && g.every((x) => x.state === 'post');
    const delay = live || soon ? 60e3 : allDone ? 30 * 60e3 : 5 * 60e3;
    timer = setTimeout(() => { if (!document.hidden) load(); }, delay);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && last && !DEMO && Date.now() - last.updated > 60e3) load();
  });

  // ── Render ───────────────────────────────────────────────────
  function render() {
    $('#league').textContent = CFG.leagueName;
    document.title = CFG.leagueName;
    $('#demo').hidden = !DEMO;
    if (DEMO) $('#demo-text').textContent = window.PICKEM_DEMO.label + '.';
    const errBox = $('#errors');
    if (last.fatal) {
      $('#updated').textContent = 'Try again';
      $('#week').textContent = '';
      $('#hero').innerHTML = `<h2>Couldn't load the picks</h2><p class="sub">${esc(last.fatal)}</p>`;
      $('#main').innerHTML = '';
      errBox.hidden = true;
      return;
    }
    errBox.hidden = !last.errors.length;
    errBox.innerHTML = last.errors.map((e) => `<p>⚠️ ${esc(e)}</p>`).join('');
    $('#week').textContent = last.sheet.week ? `Week ${last.sheet.week}` : '';
    const num = $('#turkey-num');
    if (num) num.textContent = last.sheet.week || '';
    $('#updated').textContent = DEMO ? 'Demo data' : `Updated ${last.updated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;

    const sel = $('#me');
    const opts = ['<option value="">Everyone</option>', ...last.sheet.people.map((p) => `<option${p === me ? ' selected' : ''}>${esc(p)}</option>`)];
    sel.innerHTML = opts.join('');
    if (me && !last.sheet.people.includes(me)) me = '';

    const wasOpen = !!document.querySelector('details.finals[open]');
    $('#hero').innerHTML = renderHero();
    $('#main').innerHTML = [renderBoard(), renderGames(), renderTiebreak(), renderSeason(), renderGrid(), renderWarnings()].join('');
    if (wasOpen) document.querySelector('details.finals')?.setAttribute('open', '');
    document.dispatchEvent(new CustomEvent('pickem:rendered', { detail: last }));
  }

  // Every player has one jersey color, used everywhere on the page. It comes
  // from their column in the sheet, so it stays the same week to week.
  // The colors are .k0 to .k11 in index.html.
  function kit(name) {
    const order = [...last.sheet.roster];
    (last.season || []).forEach((w) => w.stats.forEach((s) => { if (!order.includes(s.name)) order.push(s.name); }));
    return `k${Math.max(0, order.indexOf(name)) % 12}`;
  }
  const HELMET = `<svg class="helmet" viewBox="0 0 64 54" aria-hidden="true" focusable="false">
    <path class="h-mask" d="M37 36H57.5Q61.5 36 60.6 31.5L59.6 27M38.5 44.5H52Q57 44.5 58 36M49 28L51 44.5"/>
    <path class="h-shell" d="M5 31C3.5 14 15 3 32 3C48 3 58.5 12.5 60 27.5L42 28.5C37.5 28.8 36 31.5 36.8 35.5L39.2 46.5C35.5 51 26.5 51.2 21.5 47.5L18 42.5C10.5 42.5 6 38.5 5 31Z"/>
    <path class="h-stripe" d="M7.5 24C10 12.5 19.5 7.5 32 7.5C43 7.5 51.5 12.5 55 21"/>
    <circle class="h-ear" cx="27" cy="33.5" r="3.2"/></svg>`;

  const chip = (name) => `<span class="chip ${kit(name)}${name === me ? ' me' : ''}">${esc(name)}</span>`;

  function renderHero() {
    const { games, stats, paths } = last;
    const done = games.filter((g) => g.state === 'post').length;
    const live = games.filter((g) => g.state === 'in').length;
    const left = games.length - done;
    const top = Math.max(...stats.map((s) => s.w));
    const leaders = stats.filter((s) => s.w === top).map((s) => s.name);
    let headline, sub;
    if (left === 0) {
      const winners = paths.filter((p) => p.clinched).map((p) => p.name);
      const maybes = paths.filter((p) => p.alive && !p.clinched).map((p) => p.name);
      if (winners.length) headline = `🏆 ${listNames(winners)} ${winners.length > 1 ? 'share' : 'wins'} Week ${last.sheet.week || ''}`;
      else headline = `${listNames(maybes)} tied. Tiebreaker needed`;
      sub = `All ${games.length} games are final. ${listNames(leaders)} finished with ${plural(top, 'win')}.`;
    } else if (done === 0 && live === 0) {
      const next = games.filter((g) => g.date).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
      headline = `Week ${last.sheet.week || ''} hasn't started yet`;
      sub = next ? `First game: ${teamName(next.away)} @ ${teamName(next.home)}, ${kickoffText(next.date)}.` : `${games.length} games this week.`;
    } else {
      const clinchedNow = paths.filter((p) => p.clinched).map((p) => p.name);
      headline = clinchedNow.length
        ? `🏆 ${listNames(clinchedNow)} ${clinchedNow.length > 1 ? 'share' : 'wins'} Week ${last.sheet.week || ''}`
        : leaders.length === 1 ? `${leaders[0]} leads with ${plural(top, 'win')}` : `${listNames(leaders)} tied with ${plural(top, 'win')}`;
      const bits = [`${done} of ${games.length} games final`];
      if (live) bits.push(`${plural(live, 'game')} live now`);
      const alive = paths.filter((p) => p.alive).length;
      bits.push(`${plural(alive, 'person', 'people')} can still win`);
      sub = bits.join(' · ') + '.';
      if (live) {
        const proj = stats.map((s) => ({ name: s.name, v: s.w + s.upNow }));
        const pt = Math.max(...proj.map((x) => x.v));
        const pl = proj.filter((x) => x.v === pt).map((x) => x.name);
        if (pl.join() !== leaders.join()) sub += ` If the live scores hold, ${listNames(pl)} would be on top with ${pt}.`;
      }
    }
    const order = [...games].sort((a, b) => (new Date(a.date || 0) - new Date(b.date || 0)) || a.idx - b.idx);
    const segs = order.map((g) => `<span class="seg ${g.state}" title="${esc(g.away)} @ ${esc(g.home)}"></span>`).join('');
    const prog = `${done} of ${games.length} final${live ? ` · ${live} live` : ''}`;
    const eyebrow = left === 0 ? 'Final results' : live ? 'Live now' : done === 0 ? 'Up next' : 'In progress';
    return `<p class="eyebrow">${HOLIDAY_EYEBROW[HOLIDAY] ? `<span class="hol">${HOLIDAY_EYEBROW[HOLIDAY]}</span> · ` : ''}${eyebrow}</p>
      <h2>${esc(headline)}</h2>
      <div class="hero-low"><p class="sub">${esc(sub)}</p>
      <div class="segs" role="img" aria-label="${esc(prog)}">${segs}</div></div>`;
  }

  // What each person needs ("Needs Commanders …") stays hidden until every game
  // before Sunday night is final, so nobody tunes out the early games. Sunday
  // night is the second-to-last game by kickoff (Monday night is last).
  function kickoffOrder() {
    return [...last.games].sort((a, b) => (new Date(a.date || 0) - new Date(b.date || 0)) || a.idx - b.idx);
  }
  function showPaths() {
    const order = kickoffOrder();
    return order.slice(0, Math.max(0, order.length - 2)).every((g) => g.state === 'post');
  }

  function statusCell(path, s) {
    const finished = last.games.every((g) => g.state === 'post');
    if (path.clinched) return `<span class="badge good">🏆 ${finished ? 'Winner' : 'Clinched'}</span>`;
    if (!path.alive) return `<span class="badge out">✕ Out</span>`;
    if (finished) return `<span class="badge alive">⚖️ Tiebreaker</span>`;
    let need = '';
    if (!showPaths()) return `<span class="badge alive"><span class="dot" aria-hidden="true"></span>Still alive</span>`;
    const tbNote = path.tbOnly ? ' + win the tiebreaker' : '';
    if (path.needs.length && path.needs.length <= 4) need = `Needs ${listNames(path.needs.map(teamName))}${tbNote}`;
    else if (path.needs.length) need = `Needs ${path.needs.length} specific results${tbNote}`;
    else if (path.tbOnly) need = 'Needs to win the tiebreaker';
    return `<span class="badge alive"><span class="dot" aria-hidden="true"></span>Still alive</span>${need ? `<span class="need">${esc(need)}</span>` : ''}`;
  }

  // One block per game: wins, then games being won or lost right now, then games
  // still to play. What's left over is misses.
  function winBar(s, total) {
    const later = s.open - s.upNow - s.downNow; // includes tied live games
    const n = [['w', s.w], ['up', s.upNow], ['dn', s.downNow], ['open', later]];
    const blocks = n.map(([c, k]) => `<i class="${c}"></i>`.repeat(k)).join('');
    const miss = '<i></i>'.repeat(Math.max(0, total - s.w - s.open));
    return `<div class="bar" role="img" aria-label="${s.w} of ${total} right so far, ${s.max} at best">${blocks}${miss}</div>`;
  }

  function renderBoard() {
    const { stats, paths, games } = last;
    const anyLive = games.some((g) => g.state === 'in');
    const finished = games.every((g) => g.state === 'post');
    const started = games.some((g) => g.state !== 'pre');
    const rows = stats
      .map((s, i) => ({ s, p: paths[i] }))
      // Once it's over, the winner goes above the people they beat on the tiebreaker.
      .sort((a, b) => b.s.w - a.s.w || b.p.clinched - a.p.clinched || b.s.upNow - a.s.upNow || b.s.max - a.s.max || a.s.name.localeCompare(b.s.name));
    // Ties share a place and the next score down gets the next number (1, 1, 2, 3).
    let rank = 0, prev = null;
    const body = rows.map(({ s, p }) => {
      if (s.w !== prev) { rank++; prev = s.w; }
      const live = s.upNow || s.downNow ? `<span class="live-col">${s.upNow ? `<span class="up">▲ ${s.upNow}<span class="word"> winning</span></span>` : ''}${s.downNow ? `<span class="down">▼ ${s.downNow}<span class="word"> losing</span></span>` : ''}</span>` : '';
      return `<li class="${kit(s.name)}${rank === 1 && started ? ' first' : ''}${s.name === me ? ' me-row' : ''}${p.alive ? '' : ' is-out'}">
        <span class="rk${rank === 1 && started ? ' r1' : ''}">${rank}</span>
        ${HELMET}
        <span class="who">${esc(s.name)}</span>
        <span class="rec"><strong>${s.w}</strong><span>-${s.l}</span></span>
        ${winBar(s, games.length)}
        <div class="stat">${statusCell(p, s)}${live}${finished ? '' : `<span class="best">Best ${s.max}</span>`}</div>
      </li>`;
    }).join('');
    return `<section class="card">
      <h2>Standings</h2>
      <ol class="stand">${body}</ol>
      <p class="foot keys"><span>Each block is one game:</span> <span class="key"><i class="w"></i>right</span> ${anyLive ? '<span class="key"><i class="up"></i>winning now</span> <span class="key"><i class="dn"></i>losing now</span> ' : ''}${finished ? '' : '<span class="key"><i class="open"></i>still to play</span> '}<span class="key"><i></i>missed</span></p>
      ${finished ? '' : `<p class="foot"><b>Best</b> is the most wins still possible. “Still alive” means they can still win the week, checking every possible result of the games left${last.sheet.rule === 'same' ? ', with the tiebreaker rule below' : ''}.${showPaths() ? '' : ' What each person needs to win shows up once the Sunday afternoon games are final.'}</p>`}
    </section>`;
  }

  function gameCard(g) {
    const tbGame = g.idx === last.games.length - 1;
    const pickers = (t) => last.sheet.people.filter((p) => g.picks[p] === t);
    const lead = g.state === 'in' ? (g.awayScore > g.homeScore ? g.away : g.homeScore > g.awayScore ? g.home : null) : null;
    let status;
    if (g.state === 'post') status = g.manual ? 'Final (entered by hand)' : g.detail || 'Final';
    else if (g.state === 'in') status = `<span class="live-dot" aria-hidden="true"></span>LIVE · ${esc(g.detail)}`;
    else status = esc(kickoffText(g.date) || 'Not started');
    const stateOf = (t) => g.state === 'post' && (g.winner === t || (g.tie && CFG.tieCountsAsWin)) ? 'won'
      : g.state === 'post' && g.winner && g.winner !== t ? 'lost' : lead === t ? 'leading' : '';
    const side = (t, sc, rec, where) => {
      const showScore = g.state !== 'pre' && sc != null && !g.manual;
      return `<div class="g-side ${where} ${stateOf(t)}"${teamVars(t)}>
        <span class="g-abbr" aria-hidden="true">${esc(t)}</span>
        <span class="g-name">${esc(teamName(t))}${rec ? ` <span class="trec" title="Season record">${esc(rec)}</span>` : ''}</span>
        ${showScore ? `<span class="score">${sc}</span>` : ''}
      </div>`;
    };
    const picks = (t) => {
      const names = pickers(t), st = stateOf(t);
      return `<div class="pickers ${names.length ? st : ''}"><span class="count">${st === 'won' && names.length ? '<span aria-label="won">✓</span> ' : ''}${names.length ? plural(names.length, 'pick') : 'No picks'}</span>${names.map(chip).join('')}</div>`;
    };
    const turkey = THANKSGIVING && isThanksgiving(g.date);
    const holTag = holidayGameTag(g.date);
    const tags = (turkey ? '<span class="tag turkey"><span aria-hidden="true">🦃</span> Thanksgiving</span>' : '') +
      (holTag ? `<span class="tag hol-tag">${holTag}</span>` : '') + (tbGame ? '<span class="tag">Tiebreaker game</span>' : '');
    return `<article class="game ${g.state}${turkey ? ' turkey' : ''}${holTag ? ' hol-game' : ''}">
      <header><span class="gstatus">${status}</span>${tags ? `<span class="tags">${tags}</span>` : ''}</header>
      <div class="g-teams">${side(g.away, g.awayScore, g.awayRec, 'away')}${side(g.home, g.homeScore, g.homeRec, 'home')}</div>
      <div class="g-picks" style="--a:${Math.max(1, pickers(g.away).length)}fr;--h:${Math.max(1, pickers(g.home).length)}fr">${picks(g.away)}${picks(g.home)}</div>
    </article>`;
  }

  function renderGames() {
    const { games, byes } = last;
    const byTime = (a, b) => (new Date(a.date || 0) - new Date(b.date || 0)) || a.idx - b.idx;
    const live = games.filter((g) => g.state === 'in').sort(byTime);
    const next = games.filter((g) => g.state === 'pre').sort(byTime);
    const fin = games.filter((g) => g.state === 'post').sort((a, b) => byTime(b, a));
    const block = (title, list) => list.length ? `<h3>${title} <span class="muted">${list.length}</span></h3><div class="games${list.length < 3 ? ' few' : ''}">${list.map(gameCard).join('')}</div>` : '';
    // Finished games fold away while anything is still to play, so the live game stays near the top.
    const finals = !fin.length ? '' : live.length || next.length
      ? `<details class="finals"><summary>Final <span class="muted">${fin.length}</span><span class="show">Show</span></summary><div class="games">${fin.map(gameCard).join('')}</div></details>`
      : block('Final', fin);
    return `<section class="card">
      <h2>Games</h2>
      ${block('Live now', live)}${block('Coming up', next)}${finals}
      ${byes.length ? `<p class="foot">On bye: ${esc(listNames(byes.map(teamName)))}.</p>` : ''}
    </section>`;
  }

  function renderTiebreak() {
    const { games, sheet, tbTotal } = last;
    const tb = games[games.length - 1];
    const hasScore = tb.state !== 'pre' && tb.awayScore != null && !tb.manual;
    const total = tbTotal != null ? tbTotal : hasScore ? tb.awayScore + tb.homeScore : null;
    const final = tbTotal != null;
    // Guesses only come from the people the commissioner says are still in the
    // running on Monday morning, so list just them (usually 2 to 4 people).
    const rows = sheet.people
      .filter((p) => sheet.guesses[p] != null)
      .map((p) => ({ p, guess: sheet.guesses[p], pick: tb.picks[p] }))
      .sort((a, b) => a.guess - b.guess);
    const body = rows.map((r) => {
      let off = '<span class="muted">–</span>';
      if (r.guess != null && total != null) {
        const d = Math.abs(r.guess - total);
        off = final ? `${d}` : r.guess < total ? `<span class="muted">passed</span>` : `${r.guess - total} to go`;
      }
      const pickMark = tb.state === 'post' && tb.winner ? (r.pick === tb.winner ? ' <span class="good-ink">✓</span>' : r.pick ? ' <span class="bad-ink">✕</span>' : '') : '';
      return `<tr class="${kit(r.p)}${r.p === me ? ' me-row' : ''}"><td class="who">${HELMET}${esc(r.p)}</td><td class="picked">${r.pick ? teamTile(r.pick) + `<span class="full">${esc(teamName(r.pick))}</span>` + pickMark : '<span class="muted">–</span>'}</td><td class="num guess">${r.guess ?? '<span class="muted">–</span>'}</td><td class="num">${off}</td></tr>`;
    }).join('');
    const ruleText = sheet.rule === 'same'
      ? 'If people are tied on wins, whoever picked the right winner of this game wins. If they picked the same winner, the closest guess at the combined score wins.' + ' If two guesses are equally close, the one that didn’t go over wins.'
      : 'If people are tied on wins, the closest guess at the combined score of this game wins. If two guesses are equally close, the one that didn’t go over wins.';
    let table;
    if (rows.length) table = `<div class="scroll"><table class="board tb">
        <thead><tr><th>Player</th><th>Picked</th><th class="num">Guess</th><th class="num">${final ? 'Off by' : 'Points to go'}</th></tr></thead>
        <tbody>${body}</tbody>
      </table></div>`;
    else {
      const clinched = last.paths.filter((p) => p.clinched).map((p) => p.name);
      const running = last.paths.filter((p) => p.alive && !p.clinched).map((p) => p.name);
      let note;
      if (clinched.length) note = `Not needed this week: ${listNames(clinched)} ${clinched.length > 1 ? 'share' : 'has'} the win on picks alone.`;
      else if (running.length >= 2 && running.length <= 6) note = `Still in the running: ${listNames(running)}. Their guesses go here once they're in on Monday.`;
      else note = 'No guesses yet. On Monday morning, whoever is still in the running sends a guess, and they show up here.';
      table = `<p class="muted">${esc(note)}</p>`;
    }
    return `<section class="card">
      <h2>Tiebreaker: ${esc(teamName(tb.away))} @ ${esc(teamName(tb.home))}</h2>
      <p class="hero-num">${total != null ? `<strong>${total}</strong> <span class="muted">${final ? 'total points (final)' : 'points so far'}</span>` : `<span class="muted">${tb.state === 'pre' ? esc(kickoffText(tb.date) || 'Not started yet') : 'Score not available'}</span>`}</p>
      ${table}
      <p class="foot"><b>Rule:</b> ${esc(ruleText)}</p>
    </section>`;
  }

  function renderGrid() {
    const { games, sheet, stats } = last;
    const anyLive = games.some((g) => g.state === 'in');
    const col = (p) => `${kit(p)}${p === me ? ' me-col' : ''}`;
    const head = sheet.people.map((p) => `<th class="${col(p)}"><span>${esc(p)}</span></th>`).join('');
    const rows = games.map((g) => {
      const lead = g.state === 'in' ? (g.awayScore > g.homeScore ? g.away : g.homeScore > g.awayScore ? g.home : null) : null;
      const cells = sheet.people.map((p) => {
        const t = g.picks[p];
        if (!t) return `<td class="${col(p)}"><span class="muted">–</span></td>`;
        let cls = 'pend', word = 'still to play';
        if (g.state === 'post') { const ok = g.winner === t || (g.tie && CFG.tieCountsAsWin); cls = ok ? 'ok' : 'no'; word = ok ? 'right' : 'wrong'; }
        else if (lead) { cls = lead === t ? 'up' : 'down'; word = lead === t ? 'winning now' : 'losing now'; }
        return `<td class="${col(p)}"><span class="pick ${cls}" title="${word}">${t}<span class="sr"> ${word}</span></span></td>`;
      }).join('');
      // The winner stays dark in the game's own label, so there's no separate column for it.
      const nm = (t) => g.state !== 'post' ? t : g.winner === t || !g.winner ? `<b>${t}</b>` : `<s>${t}</s>`;
      const at = g.state === 'post' && !g.winner ? '<span title="Tied">=</span><span class="sr"> tied </span>' : '<span>@</span>';
      return `<tr class="${g.state}"><th class="gm">${nm(g.away)} ${at} ${nm(g.home)}</th>${cells}</tr>`;
    }).join('');
    const tot = stats.map((s) => `<td class="${col(s.name)}"><strong>${s.w}</strong></td>`).join('');
    return `<section class="card">
      <h2>Everyone's picks${sheet.week ? `: week ${sheet.week}` : ''}</h2>
      <div class="scroll grid-wrap"><table class="grid" style="--n:${sheet.people.length};--w:${sheet.people.length > 8 ? 42 : 30}px">
        <thead><tr><th class="gm"><span class="sr">Game</span></th>${head}</tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><th class="gm">Wins</th>${tot}</tr></tfoot>
      </table></div>
      <p class="foot keys"><span class="key"><b class="pick ok k0">KC</b>right</span> <span class="key"><b class="pick no">KC</b>wrong</span>${anyLive ? ' <span class="key"><b class="pick up k0">KC</b>winning now</span> <span class="key"><b class="pick down">KC</b>losing now</span>' : ''}${games.every((g) => g.state === 'post') ? '' : ' <span class="key"><b class="pick pend">KC</b>still to play</span>'}</p>
      <p class="foot">Wins are counted from the actual scores, not cell colors.</p>
    </section>`;
  }

  // A gold cup with the week number on it and a ribbon in the winner's color.
  const cup = (label, open) => `<svg class="cup${open ? ' ghost' : ''}" viewBox="0 0 60 78" aria-hidden="true" focusable="false">
    <path class="c-handle" d="M14 12H6C4 26 9 34 19 36M46 12H54C56 26 51 34 41 36"/>
    <path class="c-bowl" d="M12 5H48C49 27 44 42 30 46C16 42 11 27 12 5Z"/>
    <path class="c-shine" d="M17.5 9.5C17.5 22 19.5 31 24 37"/>
    <path class="c-rim" d="M10 5.5H50"/>
    <path class="c-stem" d="M27 45H33L34.5 57H25.5Z"/>
    <path class="c-foot" d="M20 57H40L42 63H18Z"/>
    <path class="c-ribbon" d="M14 63H46V75H14Z"/>
    <text x="30" y="${open ? 31 : 30}">${label}</text></svg>`;

  function renderSeason() {
    const weeks = (last.season || []).filter((w) => w.week);
    if (weeks.length < 2) return '';
    const names = [];
    weeks.forEach((w) => w.stats.forEach((s) => { if (!names.includes(s.name)) names.push(s.name); }));
    const rows = names.map((name) => {
      let W = 0, L = 0, trophies = 0, played = 0;
      const wonWeeks = [];
      const cells = weeks.map((w) => {
        const s = w.stats.find((x) => x.name === name);
        const wk = `Week ${w.week}`;
        if (!s || s.w + s.l + s.open === 0) return `<i class="off" title="${wk}: didn’t play"></i>`;
        if (w.scoresMissing) return `<i class="off" title="${wk}: scores didn’t load">?</i>`;
        played++; W += s.w; L += s.l;
        const won = w.winners.includes(name);
        if (won) { trophies++; wonWeeks.push(w.week); }
        const tie = w.tied.includes(name);
        const h = s.w + s.l ? Math.round((s.w / (s.w + s.l)) * 100) : 0;
        const note = won ? ', won the week' : !w.done && !w.winners.length ? ' so far' : tie ? ', tied for first' : '';
        return `<i class="${won ? 'won' : ''}${!w.done && !w.winners.length ? ' now' : ''}${tie ? ' tie' : ''}" style="--h:${h}%" title="${wk}: ${s.w}-${s.l}${note}"></i>`;
      }).join('');
      return { name, W, L, trophies, wonWeeks, played, pct: W + L ? W / (W + L) : 0, cells };
    // Most weeks won first; win % breaks ties (and orders everyone with no wins yet).
    }).sort((a, b) => b.trophies - a.trophies || b.pct - a.pct || b.W - a.W || a.name.localeCompare(b.name));
    const anyTie = weeks.some((w) => w.tied.length);
    const live = weeks.find((w) => !w.done && !w.scoresMissing && w.week === last.sheet.week);
    const missing = weeks.filter((w) => w.scoresMissing).map((w) => w.week);
    const prov = weeks.filter((w) => w.provisional).map((w) => w.week);
    // The trophy case: one shelf section per winner, plus this week's, still up for grabs.
    const shelf = (cls, cups, plate, n) => `<li class="${cls}" style="--n:${n}"><div class="cups">${cups}</div><div class="plate">${plate}</div></li>`;
    const shelves = rows.filter((r) => r.trophies).map((r) =>
      shelf(`${kit(r.name)}${r.name === me ? ' mine' : ''}`, r.wonWeeks.map((w) => cup(w)).join(''),
        `<b>${esc(r.name)}</b><span class="sr"> won week${r.wonWeeks.length > 1 ? 's' : ''} ${listNames(r.wonWeeks.map(String))}</span>`, r.trophies)).join('')
      + (live ? shelf('grabs', cup('?', true), `<b>Week ${live.week}</b>`, 1) : '');
    const body = rows.map((r) => `<tr class="${kit(r.name)}${r.name === me ? ' me-row' : ''}">
        <th class="who" scope="row">${HELMET}${esc(r.name)}</th>
        <td class="weeks"><div class="wks">${r.cells}</div></td>
        <td class="num"><strong>${(r.pct * 100).toFixed(1)}%</strong><span class="wl">${r.W}-${r.L}</span></td></tr>`).join('');
    return `<section class="card">
      <h2>Season bragging rights</h2>
      ${shelves ? `<ul class="case">${shelves}</ul>` : ''}
      <div class="scroll"><table class="board season">
        <thead><tr><th>Player</th><th class="weeks"><span class="ends"><span>Wk ${weeks[0].week}</span><span>Wk ${weeks[weeks.length - 1].week}</span></span></th><th class="num">Win %</th></tr></thead>
        <tbody>${body}</tbody>
      </table></div>
      <p class="foot">Each bar is one week, and taller means more right picks. A solid bar with a gold star won the week, and a dot means they didn't play.${live ? ` Week ${live.week} is still being played.` : ''}${missing.length ? ` Scores for week ${missing.join(', ')} didn't load; refresh to try again.` : ''}${anyTie ? ' A ringed bar tied for first, but the tiebreaker isn’t on record yet.' : ''}${prov.length ? ` Week ${prov.join(', ')} still needs to be double-checked against the sheet.` : ''}</p>
      <p class="foot">Ranked by weeks won. Ties, and everyone without a win yet, are ordered by win %, so missing a week doesn't count against anyone. Every week is re-scored from the official final scores, not the sheet colors.</p>
    </section>`;
  }

  function renderWarnings() {
    if (!last.warnings.length) return '';
    return `<section class="card notes"><h2>Things to check in the sheet</h2><ul>${last.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>`;
  }

  // ── Wire up ──────────────────────────────────────────────────
  $('#refresh').addEventListener('click', load);

  // Light by default; the toggle switches to dark and remembers it on this device.
  const THEME_KEY = 'pickem.theme';
  const ICONS = {
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  };
  function applyTheme(t) {
    const dark = t === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const btn = $('#theme');
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.innerHTML = dark ? ICONS.sun : ICONS.moon;
    btn.setAttribute('aria-label', label);
    btn.title = label;
    $('#theme-color')?.setAttribute('content', HOLIDAY_BAR[HOLIDAY] || (dark ? '#0f281d' : '#17402e'));
  }
  applyTheme(store.get(THEME_KEY) === 'dark' ? 'dark' : 'light');
  $('#theme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    store.set(THEME_KEY, next === 'dark' ? 'dark' : '');
    applyTheme(next);
  });
  $('#me').addEventListener('change', (e) => { me = e.target.value; store.set(ME_KEY, me); if (last) render(); });

  // Exposed for testing in Node, and for race.js (teamTile, teamName, kit).
  window.PICKEM_INTERNALS = { parseCSV, parseSheet, teamCode, merge, score, analyze, demoEvents, teamTile, teamName, kit };
  if (!window.PICKEM_NO_AUTOLOAD) load();
})();
