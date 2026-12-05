{
const D = window.CGL;
const KEY = 'cgl27-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const diff = (a, b) => Math.round((pd(ymd(b)) - pd(ymd(a))) / 864e5);
const fmt = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtY = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const mod = (a, m) => ((a % m) + m) % m;
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const yt = id => `https://www.youtube.com/watch?v=${id}`;
const ytq = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function fill(s) { s = (s && typeof s === 'object') ? s : {}; for (const k of ['done', 'days', 'best', 'set']) s[k] = s[k] && typeof s[k] === 'object' ? s[k] : {}; for (const k of ['ck', 'mk']) s[k] = Array.isArray(s[k]) ? s[k] : []; return s; }
let S = fill(load());
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
const cfg = () => ({ start: S.set.start || D.defaults.start, tier1: S.set.tier1 || D.defaults.tier1, tier2: S.set.tier2 || D.defaults.tier2 });
const dayIdx = () => diff(pd(cfg().start), today());
const dayRec = k => (S.days[k] = S.days[k] || { r: [], nz: false, drill: 0 });
const sunday = () => today().getDay() === 0;

/* ---------- schedule ---------- */
function sched(tr) {
  const st = pd(cfg().start); let k = 0;
  const par = tr.cadence === 'odd' ? 1 : tr.cadence === 'even' ? 0 : null;
  const at = i => par === null ? addD(st, i) : addD(st, 2 * i + par);
  return tr.topics.map(t => { const a = k; k += t.d; return { ...t, sd: at(a), ed: at(k - 1), key: tr.id + ':' + t.id, tr }; });
}
const current = tr => sched(tr).find(t => !S.done[t.key]);
function status(t) {
  const td = today();
  if (td < t.sd) return { dayOf: 1, left: t.d, txt: `On the plan from ${fmt(t.sd)}. You are ahead.`, chip: ['ok', 'Ahead'] };
  const step = t.tr.cadence === 'daily' ? 1 : 2;
  const dayOf = Math.min(t.d, Math.floor(diff(t.sd, td) / step) + 1);
  if (td <= t.ed) { const left = diff(td, t.ed) + 1; return { dayOf, left, txt: `${left === 1 ? 'day' : 'days'} left · finish by ${fmt(t.ed)}`, chip: ['ok', 'On track'] }; }
  const late = diff(t.ed, td);
  return { dayOf: t.d, left: 0, txt: `planned finish was ${fmt(t.ed)}`, chip: ['late', `${plural(late, 'day')} behind`] };
}

/* ---------- routine ---------- */
function routine() {
  const b2 = blockTrack();
  return sunday() ? [
    ['15 min', 'Warm-up', '10 easy reasoning questions'],
    ['2–2.5 h', 'Mock test', 'One full Tier 1 mock with a timer'],
    ['45 min', 'Analysis', 'Every wrong answer into the mistakes notebook'],
    ['10 min', 'Sunday check-in', 'Fill it in on the Progress page'],
    ['20 min', 'Night revision', 'Formula flashcards + vocabulary']
  ] : [
    ['15 min', 'Warm-up', '10 easy reasoning questions for a quick win'],
    ['55 min', 'Block 1 · Maths', 'One concept video, then 20 questions'],
    ['10 min', 'Break', 'Walk, water, no phone scrolling'],
    ['50 min', `Block 2 · ${b2.name}`, b2.id === 'english' ? 'Grammar rule + 15 questions' : '15–20 questions on today’s topic'],
    ['30 min', 'Block 3 · GK', 'One topic + current affairs'],
    ['20 min', 'Night revision', 'Flashcards + mistakes notebook']
  ];
}
const blockTrack = () => D.tracks.find(t => t.id === (mod(Math.max(0, dayIdx()), 2) === 0 ? 'english' : 'reasoning'));
function level(k) {
  const r = S.days[k]; if (!r) return 0;
  const n = k === ymd(today()) ? routine().length : (r.n || 6);
  if (r.r.filter(Boolean).length >= n) return 2;
  return (r.nz || r.drill > 0 || r.r.some(Boolean)) ? 1 : 0;
}
function streak() {
  let d = today(), n = 0;
  if (!level(ymd(d))) d = addD(d, -1);
  while (level(ymd(d))) { n++; d = addD(d, -1); }
  return n;
}

/* ---------- today ---------- */
function phaseList() {
  const c = cfg(); const v = x => pd(x === 'tier1' ? c.tier1 : x === 'tier2' ? c.tier2 : x);
  return D.phases.map(p => ({ ...p, a: v(p.from), b: v(p.to) }));
}
function renderBoard() {
  const c = cfg(), td = today(), ph = phaseList();
  const t1 = pd(c.tier1), t2 = pd(c.tier2);
  const cur = ph.find(p => td >= p.a && td <= p.b) || (td < ph[0].a ? ph[0] : ph[ph.length - 1]);
  const total = diff(ph[0].a, ph[ph.length - 1].b) || 1;
  $('phaseStrip').innerHTML = ph.map(p => {
    const w = Math.max(6, diff(p.a, p.b) / total * 100);
    const cls = p === cur ? 'now' : td > p.b ? 'past' : '';
    const mark = p === cur && td >= p.a ? `<i style="left:${Math.min(98, diff(p.a, td) / Math.max(1, diff(p.a, p.b)) * 100)}%"></i>` : '';
    return `<div class="${cls}" style="flex:${w} 1 0" title="${esc(p.n)}: ${fmtY(p.a)} – ${fmtY(p.b)}">${mark}${esc(p.n)}</div>`;
  }).join('');
  const pleft = Math.max(0, diff(td, cur.b));
  $('phaseWhat').innerHTML = `<b>Phase ${ph.indexOf(cur) + 1}: ${esc(cur.n)}</b> (${fmt(cur.a)} – ${fmt(cur.b)}, ${plural(pleft, 'day')} left). ${esc(cur.what)}`;
  const tier2Days = Math.max(0, diff(td, t2));
  $('subline').innerHTML = `<span>Tier 1: <b>${fmtY(t1)}</b></span><span>Tier 2 in <b>${plural(tier2Days, 'day')}</b></span><span>Streak: <b>${plural(streak(), 'day')}</b></span>`;
  $('topicCd').innerHTML = [D.tracks[0], blockTrack(), D.tracks[3]].map(tr => {
    const t = current(tr); if (!t) return '';
    const st = status(t);
    return `<a href="#lessons-${tr.id}"><span><small>${esc(tr.name)} · topic countdown</small><b>${esc(t.t)}</b></span><em>${st.left}<small>${st.left === 1 ? 'day' : 'days'} left</small></em></a>`;
  }).join('');
  const k = ymd(td), rec = S.days[k] || { r: [] };
  $('rtTitle').textContent = sunday() ? 'Sunday routine: mock day' : `Today’s routine · ${fmt(td)}`;
  $('routine').innerHTML = routine().map((r, i) => `<div class="rt"><label><input type="checkbox" data-rt="${i}" ${rec.r[i] ? 'checked' : ''}><span><b>${esc(r[1])} <small>· ${esc(r[0])}</small></b><small>${esc(r[2])}</small></span></label></div>`).join('');
  $('neverZero').textContent = rec.nz ? 'Never-zero done: 10 maths questions + 10 words. Streak kept.' : 'Bad day? Do 30 minutes: 10 maths questions + 10 words';
  tick();
}
function tick() {
  const c = cfg(), now = new Date();
  let tgt = pd(c.tier1), lab = 'SSC CGL 2027 Tier 1 (estimated) starts in';
  tgt.setHours(9);
  if (now > tgt) { tgt = pd(c.tier2); tgt.setHours(9); lab = 'SSC CGL 2027 Tier 2 (estimated) starts in'; }
  const ms = Math.max(0, tgt - now);
  if ($('tLabel').textContent !== lab) $('tLabel').textContent = lab;
  const p = n => String(n).padStart(2, '0');
  $('cD').textContent = Math.floor(ms / 864e5);
  $('cH').textContent = p(Math.floor(ms / 36e5) % 24);
  $('cM').textContent = p(Math.floor(ms / 6e4) % 60);
  $('cS').textContent = p(Math.floor(ms / 1e3) % 60);
}
function vidHtml(t) {
  const more = ytq(t.t + ' SSC CGL one shot');
  if (!t.v) {
    const m = today().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    return `<div class="vids"><a class="btn yt" href="${ytq('SSC CGL current affairs ' + m)}" target="_blank" rel="noopener"><span class="tri"></span>Watch: current affairs ${esc(m)}</a></div>`;
  }
  return `<div class="vids"><a class="btn yt" href="${yt(t.v[0])}" target="_blank" rel="noopener"><span class="tri"></span>Watch the lesson</a>
    <span class="muted" style="font-size:14px">${esc(t.v[1])}</span>
    ${(t.x || []).map(x => `<a class="alt" href="${yt(x[0])}" target="_blank" rel="noopener">▸ Also: ${esc(x[1])}</a>`).join('')}
    <a class="alt" href="${more}" target="_blank" rel="noopener">▸ More videos on this topic</a></div>`;
}
function lessonCard(tr) {
  const t = current(tr);
  if (!t) return `<article class="card"><div class="lab"><span>${esc(tr.name)} · ${esc(tr.block)}</span></div><h3>Every ${esc(tr.name)} topic finished</h3><p>Now: one previous-year section a day, timed, and redo the mistakes notebook.</p></article>`;
  const st = status(t), list = sched(tr), idx = list.findIndex(x => x.key === t.key);
  return `<article class="card" id="lessons-${tr.id}">
    <div class="lab"><span>${esc(tr.name)} · ${esc(tr.block)}</span><span class="stars" title="Priority">${'★'.repeat(t.s)}</span></div>
    <div><h3>${esc(t.t)}</h3><div class="muted" style="font-size:14px;margin-top:4px">Topic ${idx + 1} of ${list.length} · Tier 1: ${esc(t.q)} Qs</div></div>
    <div><div class="cd"><b>${st.left ? st.left : '0'}</b><span>${esc(st.txt)}</span> <span class="chip ${st.chip[0]}">${esc(st.chip[1])}</span></div>
      <div class="bar" style="margin-top:8px" role="img" aria-label="Day ${st.dayOf} of ${t.d}"><i style="width:${st.dayOf / t.d * 100}%"></i></div>
      <div class="muted" style="font-size:13.5px;margin-top:4px">Study day ${st.dayOf} of ${t.d}</div></div>
    ${vidHtml(t)}
    <ul>${t.n.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="task"><b>Today’s practice:</b> ${esc(t.p)}</div>
    <div class="row"><button class="btn sm" type="button" data-done="${t.key}">✓ Topic finished, next one</button></div>
  </article>`;
}
function renderLessons() {
  const i = dayIdx(), td = today();
  $('dayNo').textContent = i < 0 ? `Plan starts ${fmt(pd(cfg().start))} (in ${plural(-i, 'day')}). Starting early is fine: day 1 lessons below.` : `Day ${i + 1} of your plan · ${fmt(td)}`;
  const tr = D.tracks;
  $('lessons').innerHTML = [tr[0], blockTrack(), tr[3]].map(lessonCard).join('');
}
function renderPins() {
  const i = dayIdx();
  const tn = 2 + mod(i, 29);
  const sqA = 1 + 5 * mod(i, 10), cuA = 1 + 5 * mod(i, 6);
  const fn = 2 + mod(i, 19);
  const cards = D.decks.flatMap(d => d.c.map(c => [d.n, ...c]));
  const f = cards[mod(i, cards.length)];
  const w = [0, 1, 2, 3].map(k => D.words[mod(i * 4 + k, D.words.length)]);
  const g = [0, 1].map(k => D.facts[mod(i * 2 + k, D.facts.length)]);
  const fr = []; for (let k = 1; k < Math.min(fn, 5); k++) fr.push(`${k}/${fn} = ${(k * 100 / fn).toFixed(2).replace(/\.?0+$/, '')}%`);
  $('pins').innerHTML = `
  <div class="pin"><h3>Table of the day: ${tn}</h3><div class="tbl">${Array.from({ length: 10 }, (_, k) => `<span>${tn} × ${k + 1} = <b>${tn * (k + 1)}</b></span>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-drill="tables:${tn}">Drill table ${tn}</button></div></div>
  <div class="pin"><h3>Squares & cubes of the day</h3>
    <div class="sq">${Array.from({ length: 5 }, (_, k) => `<div>${sqA + k}²<b>${(sqA + k) ** 2}</b></div>`).join('')}</div>
    <div class="sq" style="margin-top:6px">${Array.from({ length: 5 }, (_, k) => `<div>${cuA + k}³<b>${(cuA + k) ** 3}</b></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-drill="squares:50">Drill squares</button><button class="btn sm" type="button" data-drill="cubes:30">Drill cubes</button></div></div>
  <div class="pin"><h3>Fraction of the day</h3><div class="big">1/${fn} = ${(100 / fn).toFixed(2).replace(/\.?0+$/, '')}%</div>
    <p class="muted" style="margin:8px 0 0">${fr.slice(1).map(esc).join(' · ') || 'Half of anything is 50%.'}</p>
    <div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-drill="frac:basic">Drill fraction table</button></div></div>
  <div class="pin"><h3>Formula of the day · ${esc(f[0])}</h3><div class="big" style="font-size:clamp(22px,3vw,30px)">${esc(f[1])}</div><p style="margin:6px 0 0;font-weight:800">= ${esc(f[2])}</p>
    <div class="row" style="margin-top:12px"><a class="btn sm" href="#formulae">All formula sheets</a></div></div>
  <div class="pin"><h3>Words of the day</h3>${w.map(x => `<p style="margin:4px 0"><b>${esc(x[0])}</b>: ${esc(x[1])} <span class="muted">(opposite: ${esc(x[2])})</span></p>`).join('')}
    <p class="muted" style="margin:8px 0 0;font-size:14px">Your plan says 20 words a day: add 16 more from your vocab book.</p></div>
  <div class="pin"><h3>GK facts of the day</h3>${g.map(x => `<p style="margin:4px 0">${esc(x)}</p>`).join('')}</div>`;
}

/* ---------- syllabus ---------- */
let trackSel = 'maths';
function renderSyllabus() {
  const all = D.tracks.flatMap(sched), done = all.filter(t => S.done[t.key]).length;
  $('sylCount').textContent = `${done} of ${all.length} topics finished`;
  $('trackTabs').innerHTML = D.tracks.map(t => { const s = sched(t), n = s.filter(x => S.done[x.key]).length; return `<button type="button" data-track="${t.id}" aria-pressed="${t.id === trackSel}">${esc(t.name)} ${n}/${s.length}</button>`; }).join('');
  const tr = D.tracks.find(t => t.id === trackSel), cur = current(tr);
  $('trackList').innerHTML = sched(tr).map((t, i) => {
    const dn = S.done[t.key], isCur = t === cur || (cur && t.key === cur.key);
    return `<details class="top" ${isCur ? 'open' : ''}><summary><span class="dot ${dn ? 'done' : isCur ? 'cur' : ''}">${dn ? '✓' : i + 1}</span>
      <span><b>${esc(t.t)}</b> <span class="stars">${'★'.repeat(t.s)}</span></span>
      <span class="when">${dn ? 'Finished ' + fmt(pd(dn)) : (t.d > 1 ? fmt(t.sd) + ' – ' : '') + fmt(t.ed)}</span></summary>
      <div class="det"><div class="muted" style="font-size:14px">${plural(t.d, 'study day')} · Tier 1: ${esc(t.q)} Qs</div>${vidHtml(t)}
      <ul>${t.n.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="task"><b>Practice:</b> ${esc(t.p)}</div>
      <div class="row"><button class="btn sm" type="button" data-toggle="${t.key}">${dn ? 'Mark as not finished' : '✓ Mark finished'}</button></div></div></details>`;
  }).join('');
}

/* ---------- practice ---------- */
const SETS = {
  tables: { n: 'Tables', opt: ['Table of', [['r20', 'All 2–20'], ['r30', 'All 12–30'], ...Array.from({ length: 29 }, (_, k) => [String(k + 2), String(k + 2)])], 'r20'],
    gen(o) { const a = o === 'r20' ? rand(2, 20) : o === 'r30' ? rand(12, 30) : +o; const b = rand(o.startsWith('r') ? 2 : 1, 10); return { q: `${a} × ${b}`, a: a * b }; },
    learn(o) { const a = o.startsWith('r') ? 2 + mod(dayIdx(), 29) : +o; return { title: `Table of ${a}`, cells: Array.from({ length: 10 }, (_, k) => [`${a} × ${k + 1}`, a * (k + 1)]) }; } },
  squares: { n: 'Squares', opt: ['Range', [['30', '1–30'], ['50', '1–50']], '30'],
    gen(o) { const n = rand(o === '50' ? 11 : 1, +o); return { q: `${n}²`, a: n * n }; },
    learn(o) { return { title: `Squares 1–${o}`, cells: Array.from({ length: +o }, (_, k) => [`${k + 1}²`, (k + 1) ** 2]) }; } },
  cubes: { n: 'Cubes', opt: ['Range', [['15', '1–15'], ['30', '1–30']], '15'],
    gen(o) { const n = rand(1, +o); return { q: `${n}³`, a: n ** 3 }; },
    learn(o) { return { title: `Cubes 1–${o}`, cells: Array.from({ length: +o }, (_, k) => [`${k + 1}³`, (k + 1) ** 3]) }; } },
  sqrt: { n: '√ Square roots', opt: ['Range', [['30', 'up to 30²'], ['50', 'up to 50²']], '30'],
    gen(o) { const n = rand(2, +o); return { q: `√${n * n}`, a: n }; },
    learn(o) { return { title: `Square roots`, cells: Array.from({ length: +o }, (_, k) => [`√${(k + 1) ** 2}`, k + 1]) }; } },
  cbrt: { n: '∛ Cube roots', opt: ['Range', [['15', 'up to 15³'], ['30', 'up to 30³']], '15'],
    gen(o) { const n = rand(2, +o); return { q: `∛${n ** 3}`, a: n }; },
    learn(o) { return { title: `Cube roots`, cells: Array.from({ length: +o }, (_, k) => [`∛${(k + 1) ** 3}`, k + 1]) }; } },
  frac: { n: 'Fraction → %', opt: ['Type', [['basic', '1/2 to 1/20'], ['mixed', 'k/n (like 3/8)']], 'basic'],
    gen(o) { let n, k = 1; if (o === 'basic') n = rand(2, 20); else { n = rand(3, 12); do { k = rand(2, n - 1); } while (gcd(k, n) !== 1); } return { q: `${k}/${n}`, a: +(k * 100 / n).toFixed(2), unit: '%' }; },
    learn() { return { title: 'Fraction → percent', cells: Array.from({ length: 19 }, (_, k) => [`1/${k + 2}`, (100 / (k + 2)).toFixed(2).replace(/\.?0+$/, '') + '%']) }; } }
};
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
let pset = 'tables', popt = { }, Q = null, timer = null;
const optOf = s => popt[s] || SETS[s].opt[2];
function renderSetPanel() {
  $('setTabs').innerHTML = Object.entries(SETS).map(([k, s]) => `<button type="button" data-set="${k}" aria-pressed="${k === pset}">${esc(s.n)}</button>`).join('');
  const s = SETS[pset];
  $('setOpts').innerHTML = `<label class="f">${esc(s.opt[0])}<select id="optSel">${s.opt[1].map(o => `<option value="${o[0]}" ${o[0] === optOf(pset) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  const b = S.best[pset + ':' + optOf(pset)];
  $('bestLine').textContent = b ? `Best: ${b.s}/10 in ${b.t} s` : 'No test taken for this set yet.';
}
function renderLearn() {
  stopTimer(); Q = null;
  const L = SETS[pset].learn(optOf(pset));
  $('qbox').innerHTML = `<div class="qmeta"><span>Learn mode</span><span>${esc(L.title)}</span></div><div class="grid">${L.cells.map(c => `<div>${esc(c[0])}<b>${esc(c[1])}</b></div>`).join('')}</div>
    <div class="row" style="justify-content:center"><button class="btn yel" type="button" data-act="start">I’ve read it. Test me</button></div>`;
}
function startTest() {
  stopTimer();
  const s = SETS[pset], o = optOf(pset), seen = new Set(), list = [];
  for (let g = 0; list.length < 10 && g < 200; g++) { const x = s.gen(o); if (!seen.has(x.q) || g > 150) { seen.add(x.q); list.push(x); } }
  Q = { list, i: 0, ok: 0, wrong: [], t0: Date.now(), lock: false };
  timer = setInterval(() => { const e = $('qTime'); if (e && Q) e.textContent = Math.floor((Date.now() - Q.t0) / 1000) + ' s'; }, 250);
  renderQ();
}
function stopTimer() { if (timer) clearInterval(timer); timer = null; }
function renderQ() {
  const x = Q.list[Q.i];
  $('qbox').innerHTML = `<div class="qmeta"><span>Question ${Q.i + 1} of 10 · ${Q.ok} right</span><span id="qTime">0 s</span></div>
    <div class="q">${esc(x.q)}${x.unit ? ' = ?%' : ''}</div>
    <form id="qForm"><input id="qIn" inputmode="decimal" autocomplete="off" aria-label="Your answer"></form>
    <div class="fb" id="qFb"></div>
    <div class="row" style="justify-content:center"><button class="btn yel" type="button" data-act="check">Check</button><button class="btn chalk" type="button" data-act="skip">Skip</button></div>`;
  const inp = $('qIn'); inp.focus({ preventScroll: true });
}
function check(skip) {
  if (!Q || Q.lock) return;
  const x = Q.list[Q.i], v = parseFloat(($('qIn').value || '').replace(/[%,\s]/g, ''));
  const right = !skip && !isNaN(v) && Math.abs(v - x.a) <= (x.unit ? 0.06 : 0.001);
  const fb = $('qFb'); Q.lock = true;
  if (right) { Q.ok++; fb.className = 'fb ok'; fb.textContent = 'Correct'; }
  else { Q.wrong.push(x); fb.className = 'fb no'; fb.textContent = `Answer: ${x.q} = ${x.a}${x.unit || ''}`; }
  setTimeout(() => { Q.lock = false; Q.i++; Q.i < 10 ? renderQ() : finish(); }, right ? 550 : 1500);
}
function finish() {
  stopTimer();
  const t = Math.round((Date.now() - Q.t0) / 1000), k = pset + ':' + optOf(pset), b = S.best[k];
  if (!b || Q.ok > b.s || (Q.ok === b.s && t < b.t)) S.best[k] = { s: Q.ok, t };
  const r = dayRec(ymd(today())); r.drill = (r.drill || 0) + 1; save();
  $('qbox').innerHTML = `<div class="qmeta"><span>Test finished</span><span>${t} s</span></div>
    <div class="q">${Q.ok}/10</div>
    <p style="text-align:center;margin:0">${Q.ok === 10 ? (t <= 60 ? 'Perfect and fast. Move to a harder range tomorrow.' : 'Perfect. Now try to finish in under 60 seconds.') : 'Write the ones you missed 3 times, then try again.'}</p>
    ${Q.wrong.length ? `<div class="grid">${Q.wrong.map(x => `<div>${esc(x.q)}<b>${esc(x.a + (x.unit || ''))}</b></div>`).join('')}</div>` : ''}
    <div class="row" style="justify-content:center"><button class="btn yel" type="button" data-act="start">Test again</button><button class="btn chalk" type="button" data-act="learn">Learn chart</button></div>`;
  Q = null; renderSetPanel(); renderBoard();
}

/* ---------- formulae ---------- */
let deck = 'alg', fmode = 'sheet', card = 0, shown = false, order = null;
function renderDeck() {
  $('deckTabs').innerHTML = D.decks.map(d => `<button type="button" data-deck="${d.id}" aria-pressed="${d.id === deck}">${esc(d.n)}</button>`).join('');
  document.querySelectorAll('#modeTabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === fmode));
  const d = D.decks.find(x => x.id === deck);
  if (fmode === 'sheet') {
    $('deckBody').innerHTML = `<div class="scroll"><table><thead><tr><th>Formula</th><th>Equals</th></tr></thead><tbody>${d.c.map(c => `<tr><td><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted">Fraction-percent table and squares/cubes charts are in <a href="#practice">Daily practice</a> → Learn chart.</p>`;
    return;
  }
  order = order && order.length === d.c.length ? order : d.c.map((_, i) => i);
  const c = d.c[order[card % d.c.length]];
  $('deckBody').innerHTML = `<button class="flash" type="button" data-act="flip"><span><span class="front">${esc(c[0])}</span>${shown ? `<span class="back" style="display:block">${esc(c[1])}</span>` : '<small>Say the answer out loud, then tap to check</small>'}</span></button>
    <div class="row" style="justify-content:space-between;margin-top:12px"><span class="muted">Card ${card % d.c.length + 1} of ${d.c.length}</span>
    <span class="row"><button class="btn sm" type="button" data-act="prev">Previous</button><button class="btn sm" type="button" data-act="shuffle">Shuffle</button><button class="btn sm yel" type="button" data-act="next">Next</button></span></div>`;
}

/* ---------- progress ---------- */
function renderProgress() {
  const c = cfg(), st = pd(c.start), t1 = pd(c.tier1), td = today();
  const all = D.tracks.flatMap(sched), done = all.filter(t => S.done[t.key]).length;
  const days = Object.keys(S.days).filter(k => level(k) > 0).length;
  const tests = Object.values(S.days).reduce((a, r) => a + (r.drill || 0), 0);
  $('stats').innerHTML = [[streak(), 'day streak'], [days, 'days coloured in'], [`${done}/${all.length}`, 'topics finished'], [tests, 'practice tests taken'], [Math.max(0, diff(td, t1)), 'days to Tier 1']]
    .map(s => `<div class="stat"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('');
  const n = Math.max(1, diff(st, t1) + 1), cells = [];
  for (let i = 0; i < n; i++) {
    const d = addD(st, i), k = ymd(d), l = level(k);
    const cls = l === 2 ? 'f' : l === 1 ? 'h' : d < td ? 'x' : '';
    cells.push(`<i class="${cls}${k === ymd(td) ? ' t' : ''}" title="${fmtY(d)}"></i>`);
  }
  $('wall').innerHTML = cells.join('');
  $('sStart').value = c.start; $('sT1').value = c.tier1; $('sT2').value = c.tier2;
  $('ckLog').innerHTML = S.ck.map((x, i) => `<div><button type="button" data-delck="${i}" aria-label="Delete">✕</button><b>${esc(fmtY(pd(x.d)))}</b> · ${esc(x.days)}/7 days<br>Mock: ${esc(x.mock)}<br>Weak: ${esc(x.weak)}<br>In the way: ${esc(x.way)}<br>Goals: ${esc(x.goals)}</div>`).join('') || '<p class="muted">No check-ins yet. Do one every Sunday.</p>';
  $('mkLog').innerHTML = S.mk.map((x, i) => `<div><button type="button" data-delmk="${i}" aria-label="Delete">✕</button><b>${esc(x.topic || 'General')}</b> <span class="muted">· ${esc(fmtY(pd(x.d)))}</span><br>${esc(x.what)}<br><span style="color:var(--ok);font-weight:700">Right method:</span> ${esc(x.fix)}</div>`).join('') || '<p class="muted">Every wrong answer goes here with the right method. This is your best revision material.</p>';
}

/* ---------- router & events ---------- */
const VIEWS = ['today', 'syllabus', 'practice', 'formulae', 'progress'];
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  document.querySelectorAll('section[data-view]').forEach(s => s.classList.toggle('on', s.dataset.view === v));
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + v));
  if (v === 'today') { renderBoard(); renderLessons(); renderPins(); }
  if (v === 'syllabus') renderSyllabus();
  if (v === 'practice') { renderSetPanel(); if (!Q) renderLearn(); }
  if (v === 'formulae') renderDeck();
  if (v === 'progress') renderProgress();
}
function renderAll() { route(); }

document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-act]'); if (!b) return;
  const ds = b.dataset;
  if (ds.done) { S.done[ds.done] = ymd(today()); save(); renderLessons(); renderBoard(); }
  else if (ds.toggle) { if (S.done[ds.toggle]) delete S.done[ds.toggle]; else S.done[ds.toggle] = ymd(today()); save(); renderSyllabus(); }
  else if (ds.track) { trackSel = ds.track; renderSyllabus(); }
  else if (ds.drill) { const [s, o] = ds.drill.split(':'); pset = s; popt[s] = o; Q = null; location.hash = '#practice'; renderSetPanel(); startTest(); }
  else if (ds.set) { pset = ds.set; Q = null; renderSetPanel(); renderLearn(); }
  else if (ds.deck) { deck = ds.deck; card = 0; shown = false; order = null; renderDeck(); }
  else if (ds.m) { fmode = ds.m; shown = false; renderDeck(); }
  else if (ds.delck) { S.ck.splice(+ds.delck, 1); save(); renderProgress(); }
  else if (ds.delmk) { S.mk.splice(+ds.delmk, 1); save(); renderProgress(); }
  else if (ds.act) {
    const a = ds.act, d = D.decks.find(x => x.id === deck);
    if (a === 'start') startTest(); else if (a === 'learn') renderLearn();
    else if (a === 'check') check(false); else if (a === 'skip') check(true);
    else if (a === 'flip') { shown = !shown; renderDeck(); }
    else if (a === 'next') { card = (card + 1) % d.c.length; shown = false; renderDeck(); }
    else if (a === 'prev') { card = (card - 1 + d.c.length) % d.c.length; shown = false; renderDeck(); }
    else if (a === 'shuffle') { order = d.c.map((_, i) => i).sort(() => Math.random() - .5); card = 0; shown = false; renderDeck(); }
  }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'qForm') { e.preventDefault(); check(false); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.rt !== undefined) { const k = ymd(today()), r = dayRec(k); r.r[+t.dataset.rt] = t.checked; r.n = routine().length; save(); renderBoard(); }
  else if (t.id === 'optSel') { popt[pset] = t.value; Q = null; renderSetPanel(); renderLearn(); }
  else if (['sStart', 'sT1', 'sT2'].includes(t.id) && t.value) { S.set[{ sStart: 'start', sT1: 'tier1', sT2: 'tier2' }[t.id]] = t.value; save(); renderProgress(); }
});
document.addEventListener('keydown', e => {
  if (location.hash !== '#formulae' || fmode !== 'cards' || e.target.closest('input,textarea,select')) return;
  const d = D.decks.find(x => x.id === deck);
  if (e.key === 'ArrowRight') { card = (card + 1) % d.c.length; shown = false; renderDeck(); }
  if (e.key === 'ArrowLeft') { card = (card - 1 + d.c.length) % d.c.length; shown = false; renderDeck(); }
  if (e.key === ' ') { e.preventDefault(); shown = !shown; renderDeck(); }
});
$('neverZero').addEventListener('click', () => { const r = dayRec(ymd(today())); r.nz = !r.nz; save(); renderBoard(); });
$('ckForm').addEventListener('submit', e => {
  e.preventDefault();
  S.ck.unshift({ d: ymd(today()), days: $('ckDays').value || '0', mock: $('ckMock').value, weak: $('ckWeak').value, way: $('ckWay').value, goals: $('ckGoals').value });
  const r = dayRec(ymd(today())); if (sunday()) r.r[3] = true;
  save(); e.target.reset(); renderProgress();
});
$('mkForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!$('mkWhat').value.trim()) return;
  S.mk.unshift({ d: ymd(today()), topic: $('mkTopic').value, what: $('mkWhat').value, fix: $('mkFix').value });
  save(); e.target.reset(); renderProgress();
});
$('startTest').addEventListener('click', startTest);
$('learnBtn').addEventListener('click', renderLearn);
$('bkCopy').addEventListener('click', () => {
  const txt = JSON.stringify(S); $('bkText').value = txt;
  const ok = () => { $('bkMsg').textContent = 'Copied. Paste it into the Backup box on your other device.'; };
  try { navigator.clipboard.writeText(txt).then(ok, () => { $('bkText').select(); $('bkMsg').textContent = 'Select the text above and copy it.'; }); } catch (err) { $('bkText').select(); $('bkMsg').textContent = 'Select the text above and copy it.'; }
});
$('bkLoad').addEventListener('click', () => {
  try { const o = JSON.parse($('bkText').value); if (!o || typeof o !== 'object' || !o.days) throw 0; S = fill(o); save(); $('bkMsg').textContent = 'Restored.'; renderProgress(); }
  catch (err) { $('bkMsg').textContent = 'That text is not a backup from this app.'; }
});
window.addEventListener('hashchange', route);
setInterval(() => { if (document.querySelector('[data-view=today]').classList.contains('on')) tick(); }, 1000);
route();
}
