{
const D = window.CGL;
const KEY = 'cgl27-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const diff = (a, b) => Math.round((pd(ymd(b)) - pd(ymd(a))) / 864e5);
const fmt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtL = d => d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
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
function target() {
  const c = cfg(), now = new Date();
  const t1 = pd(c.tier1); t1.setHours(9);
  if (now <= t1) return { d: pd(c.tier1), at: t1, name: 'Tier 1' };
  const t2 = pd(c.tier2); t2.setHours(9);
  return { d: pd(c.tier2), at: t2, name: 'Tier 2' };
}
function studyHours(from, to) {
  let h = 0;
  for (let d = new Date(from); d < to; d = addD(d, 1)) h += (d.getDay() === 0 || d.getDay() === 6) ? 5 : 3.5;
  return Math.round(h);
}
function renderBoard() {
  const c = cfg(), td = today(), ph = phaseList(), tg = target();
  const cur = ph.find(p => td >= p.a && td <= p.b) || (td < ph[0].a ? ph[0] : ph[ph.length - 1]);
  const total = diff(ph[0].a, ph[ph.length - 1].b) || 1;
  $('phaseStrip').innerHTML = ph.map(p => `<div class="${p === cur ? 'now' : td > p.b ? 'past' : ''}" style="flex:${Math.max(4, diff(p.a, p.b) / total * 100)} 1 0" title="${esc(p.n)}: ${fmt(p.a)} – ${fmt(p.b)}"></div>`).join('');
  $('tLabel').textContent = `SSC CGL 2027 · ${tg.name} exam`;
  $('examDate').textContent = fmtL(tg.d);
  $('phaseLine').innerHTML = `Phase ${ph.indexOf(cur) + 1} of 5: ${esc(cur.n)}<br><span style="font-size:14px;font-weight:600;color:#a9bbd0">${fmt(cur.a)} – ${fmt(cur.b)}</span>`;
  const t2 = pd(c.tier2);
  $('tier2Line').textContent = tg.name === 'Tier 1' ? `Tier 2: ${fmtL(t2)} (${plural(Math.max(0, diff(td, t2)), 'day')})` : 'Give it everything. This is the exam that decides your rank.';
  $('hrsLeft').textContent = studyHours(td, tg.d).toLocaleString('en-IN');
  const st = pd(c.start), span = Math.max(1, diff(st, pd(c.tier1))), used = Math.min(span, Math.max(0, diff(st, td)));
  $('usedBar').style.width = (used / span * 100) + '%';
  $('usedLabel').textContent = td < st ? `Plan starts ${fmtL(st)}` : `Time used: day ${used + 1} of ${span} (${Math.round(used / span * 100)}%) · streak ${plural(streak(), 'day')}`;
  const k = ymd(td), rec = S.days[k] || { r: [] }, rt = routine();
  $('rtCount').textContent = `${rt.filter((_, i) => rec.r[i]).length} of ${rt.length}`;
  $('routine').innerHTML = rt.map((r, i) => `<label class="pill" title="${esc(r[2])}"><input type="checkbox" data-rt="${i}" ${rec.r[i] ? 'checked' : ''}>${esc(r[1])} <small>${esc(r[0])}</small></label>`).join('');
  $('neverZero').textContent = rec.nz ? '✓ Short day done. Streak kept.' : 'Bad day? Do just 10 maths questions + 10 words to keep your streak.';
  tick();
}
function tick() {
  const ms = Math.max(0, target().at - new Date());
  const p = n => String(n).padStart(2, '0');
  const days = Math.floor(ms / 864e5);
  $('cD').textContent = days;
  $('cW').textContent = Math.floor(days / 7);
  $('cH').textContent = p(Math.floor(ms / 36e5) % 24);
  $('cM').textContent = p(Math.floor(ms / 6e4) % 60);
  $('cS').textContent = p(Math.floor(ms / 1e3) % 60);
}
function watchBtn(t) {
  if (!t.v) {
    const m = today().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    return `<a class="btn yt" href="${ytq('SSC CGL current affairs ' + m)}" target="_blank" rel="noopener"><span class="tri"></span>Watch</a>`;
  }
  return `<a class="btn yt" href="${yt(t.v[0])}" target="_blank" rel="noopener"><span class="tri"></span>Watch lesson</a>`;
}
function moreHtml(t) {
  const vids = t.v ? [`<li>Main video: ${esc(t.v[1])}</li>`, ...(t.x || []).map(x => `<li><a href="${yt(x[0])}" target="_blank" rel="noopener">${esc(x[1])}</a></li>`)] : [];
  vids.push(`<li><a href="${ytq(t.t + ' SSC CGL one shot')}" target="_blank" rel="noopener">More videos on this topic</a></li>`);
  return `<ul>${t.n.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="muted sm">Tier 1: ${esc(t.q)} Qs</p><ul class="vl">${vids.join('')}</ul>`;
}
function lessonCard(tr) {
  const t = current(tr);
  if (!t) return `<article class="lesson"><div><span class="subj">${esc(tr.name)}</span><h3>All topics finished</h3><p class="task">One previous-year section a day, timed.</p></div></article>`;
  const st = status(t), late = st.chip[0] === 'late';
  return `<article class="lesson" id="lessons-${tr.id}">
    <div><span class="subj">${esc(tr.name)} · ${'★'.repeat(t.s)}</span><h3>${esc(t.t)}</h3><p class="task">Today: ${esc(t.p)}</p></div>
    <div class="lcount${late ? ' late' : ''}"><b>${late ? esc(st.chip[1].split(' ')[0]) : st.left}</b><span>${late ? 'days behind' : (st.left === 1 ? 'day left' : 'days left')}</span></div>
    <div class="lact">${watchBtn(t)}<button class="btn" type="button" data-done="${t.key}">✓ Done</button></div>
    <details class="more"><summary>Notes, formulae &amp; finish date (${fmt(t.ed)})</summary>${moreHtml(t)}</details>
  </article>`;
}
function renderLessons() {
  const i = dayIdx();
  $('dayNo').textContent = i < 0 ? `Plan starts ${fmt(pd(cfg().start))}. You can start early.` : `Day ${i + 1} · ${fmtL(today())}`;
  const tr = D.tracks;
  $('lessons').innerHTML = [tr[0], blockTrack(), tr[3]].map(lessonCard).join('');
}
function renderPins() {
  const i = dayIdx();
  const tn = 2 + mod(i, 29);
  const cards = D.decks.flatMap(d => d.c.map(c => [d.n, ...c]));
  const f = cards[mod(i, cards.length)];
  const w = [0, 1].map(k => D.words[mod(i * 2 + k, D.words.length)]);
  $('pins').innerHTML = `
  <div class="pin"><h3>Table of ${tn}</h3><div class="tbl">${Array.from({ length: 10 }, (_, k) => `<span>${tn} × ${k + 1} = <b>${tn * (k + 1)}</b></span>`).join('')}</div>
    <button class="btn sm" type="button" data-drill="tables:${tn}">Test me</button></div>
  <div class="pin"><h3>Formula · ${esc(f[0])}</h3><p class="big">${esc(f[1])}</p><p class="ans">= ${esc(f[2])}</p>
    <a class="btn sm" href="#formulae">All formulae</a></div>
  <div class="pin"><h3>Words</h3>${w.map(x => `<p class="word"><b>${esc(x[0])}</b> ${esc(x[1])}<br><span class="muted">opposite: ${esc(x[2])}</span></p>`).join('')}</div>`;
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
      <span class="when">${dn ? 'Finished ' + fmt(pd(dn)) : 'by ' + fmt(t.ed)}</span></summary>
      <div class="det"><p class="task">${plural(t.d, 'study day')} · ${esc(t.p)}</p>${moreHtml(t)}
      <div class="row">${watchBtn(t)}<button class="btn" type="button" data-toggle="${t.key}">${dn ? 'Mark as not finished' : '✓ Mark finished'}</button></div></div></details>`;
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
  $('stats').innerHTML = [[streak(), 'day streak'], [days, 'days done'], [`${done}/${all.length}`, 'topics finished']]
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
  const nv = v === 'formulae' ? 'practice' : v;
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + nv));
  window.scrollTo(0, 0);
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

/* ---------- install ---------- */
let deferred = null;
const inst = $('installBtn');
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; inst.hidden = false; });
inst.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (err) { } deferred = null; inst.hidden = true; });
window.addEventListener('appinstalled', () => { inst.hidden = true; });
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (err) { } }
}
