'use strict';
// ===================== CAMPAIGN =====================
let state = null;
const FOCUS = {
  balanced: { n: 'Balanced', d: 'No bonus or penalty' },
  growth: { n: 'Growth', g: 0.6, s: 0.9, d: '+0.6% economy/turn, −10% science' },
  science: { n: 'Science', s: 1.3, p: 0.9, d: '+30% science, −10% production' },
  industry: { n: 'Industry', p: 1.3, g: 0.2, stab: -3, d: '+30% production, +0.2% economy, −3 stability' },
  culture: { n: 'Culture', c: 1.5, stab: 4, s: 0.95, d: '+50% culture, +4 stability, −5% science' },
};
const SAVE_KEY = 'atlantic-civ-1700-2060', SLOTS_KEY = SAVE_KEY + ':slots';
// difficulty: c = what everything you build or found costs, g = how much of your good growth counts, foe = how often hostile powers act
const DIFF = {
  relaxed: { n: 'Relaxed', c: 0.75, g: 1.15, foe: 0.5, d: 'Cheaper building, calmer neighbours' },
  standard: { n: 'Standard', c: 1, g: 1, foe: 1, d: 'The game as designed' },
  demanding: { n: 'Demanding', c: 1.3, g: 0.8, foe: 1.7, d: 'Dearer building, slower gains, hostile neighbours' },
};
const diffOf = () => DIFF[state && state.diff] || DIFF.standard;
let pickDiff = 'standard';
const sciFormula = (pop, gdppc, lit) => 5 * Math.pow(Math.max(pop, 1) / 1e6, 0.85) * (lit / 100) * Math.sqrt(Math.max(gdppc, 100) / 1000);
let FRONTIER = null, TECH_COST = {};
function buildFrontier() {
  if (FRONTIER) return; FRONTIER = {};
  for (const y of YRS) { let m = 0; for (const n of NATIONS) { if (y < n.start) continue; const r = nationReal(n, y); if (r.pop > 0) m = Math.max(m, sciFormula(r.pop, r.gdppc, r.lit) * 1.05); } FRONTIER[y] = m; }
  const CF = y => { let s = 0; for (const yy of YRS) { if (yy >= y) break; s += FRONTIER[yy] * Math.min(1, (y - yy) / 5); } return s; };
  const sorted = [...TECHS].sort((a, b) => a.y - b.y); let prev = 1700;
  for (const t of sorted) { const fr = FRONTIER[Math.min(2060, Math.floor(t.y / 5) * 5)]; TECH_COST[t.id] = Math.max(fr * 0.5, CF(t.y) - CF(prev)); prev = t.y; }
}
// Followers: a tech the world already has gets cheaper each year; diffusion speeds up with the era (4.5%/yr for techs
// before 1900, up to 25%/yr for techs from 2000 on). Leaders: each year before the real date costs 8% more.
function techCost(t) { let c = TECH_COST[t.id]; const d = state.year - t.y;
  if (d > 0) { const rate = 0.045 + 0.205 * Math.min(1, Math.max(0, (t.y - 1900) / 100)); c *= Math.max(0.12, 1 - rate * d) * (d > 8 ? Math.pow(0.85, d - 8) : 1); } // long-known technology diffuses: followers catch up within about 15 years
  else if (d < 0) c *= 1 + 0.08 * -d;
  return c; }
function techAvail(t) { return !state.techs[t.id] && t.req.every(r => state.techs[r]); }

function newGame(id, diff) {
  const nat = NATIONS.find(n => n.id === id);
  buildFrontier();
  state = { nat, natId: id, diff: DIFF[diff] ? diff : 'standard', year: nat.start, mE: 1, mP: 1, dLE: 0, dLit: 0, sAdd: 0, pAdd: 0, culBonus: 0, stab: 60, sci: 0, prod: 0, cul: 25,
    techs: {}, research: null, civics: [], wonders: {}, projects: {}, focus: 'balanced', score: 0, base: 0, rivals: {}, hist: [], log: [], evDone: {}, ready: 0, queue: [],
    gains: {}, lost: {}, rel: {}, trade: [], allies: [], army: 0, warCD: 0, sanction: 0, squeue: [], terrVer: 0, works: {}, eraSeen: null };
  TECHS.forEach(t => { if (t.y < nat.start) state.techs[t.id] = { y: t.y, pre: 1 }; });
  WONDERS.forEach(w => { if (w.y < nat.start) state.wonders[w.id] = { who: 'ai', y: w.y }; });
  if (nat.start > 1700) { state.civics = ['central_bank']; state.cul = 40; }
  state.queue = EVENTS.filter(e => e.y === nat.start && eventApplies(e)).map(e => EVENTS.indexOf(e));
  logMsg(`${nat.n} begins its journey in ${nat.start}.`);
  enterCampaign();
}
function restore(o) {
  buildFrontier();
  state = Object.assign({ gains: {}, lost: {}, rel: {}, trade: [], allies: [], army: 0, warCD: 0, sanction: 0, squeue: [], terrVer: 0, works: {}, eraSeen: null }, o); state.nat = NATIONS.find(n => n.id === o.natId); enterCampaign();
}
function saveGame() { try { const o = { ...state }; delete o.nat; const j = JSON.stringify(o); localStorage.setItem(SAVE_KEY, j); localStorage.setItem(SLOTS_KEY + ':' + state.nat.id, j); } catch (e) {} }
function slotOf(id) { try { const s = localStorage.getItem(SLOTS_KEY + ':' + id); if (s) return JSON.parse(s); const l = loadSave(); return l && l.natId === id ? l : null; } catch (e) { return null; } }
function savedGames() { return NATIONS.map(n => slotOf(n.id)).filter(o => o && !o.over); }
function startNation(id) { const o = slotOf(id); if (!o || o.over || !o.hist.length) return newGame(id, pickDiff); const n = NATIONS.find(x => x.id === id);
  $('#modal').className = 'modal open'; $('#modal').innerHTML = `<div class="card ev"><div class="kicker">Saved game</div><h2>${esc(n.n)}</h2><p>You have a game with this nation in <b>${o.year}</b>. Starting again replaces it.</p><div class="choices"><button onclick="$('#modal').className='modal';restore(slotOf('${id}'))"><b>Continue from ${o.year}</b></button><button onclick="$('#modal').className='modal';newGame('${id}',pickDiff)"><b>Start again</b><em>${DIFF[pickDiff].n}</em></button><button onclick="$('#modal').className='modal'"><b>Back</b></button></div></div>`; }
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
// the chronicle: the moments where your timeline left the real one, drawn as a strip from 1700 to 2060
// ambitions: goals every nation can chase; each one met adds legacy
// An ambition is worth 2.5% of the legacy your nation would earn by following history (its own what-ifs 4%), so it weighs the same for New Zealand as for China
let ambCache = null;
function ambPts(own) { if (!state) return 40; if (!ambCache || ambCache.id !== state.nat.id) { let b = 0; for (let y = state.nat.start; y < 2060; y += 5) { const r = nationReal(state.nat, y); if (r.pop) b += turnScore(r, 1 + r.lit / 100 * Math.sqrt(r.pop / 1e6) * 1.5, 0, 60); } ambCache = { id: state.nat.id, b }; } return Math.max(2, Math.round(ambCache.b * (own ? 0.04 : 0.025))); }
const AMBITIONS = [
  {id:'steam', n:'Harness steam', d:'Research the Watt Steam Engine by 1780', chk: t => state.techs.watt_engine && state.techs.watt_engine.y <= 1780 ? 1 : t > 1780 ? -1 : 0},
  {id:'gdp1900', n:'Outgrow history', d:'An economy 10% bigger than the real one in 1900', chk: t => t < 1900 ? 0 : (() => { const s = playerStats(1900); return s.gdp >= 1.1 * s.base.gdp ? 1 : -1; })()},
  {id:'le1950', n:'A healthier nation', d:'Life expectancy 3 years above history in 1950', chk: t => t < 1950 ? 0 : (() => { const s = playerStats(1950); return s.le - s.base.le >= 3 ? 1 : -1; })()},
  {id:'stable', n:'Steady hand', d:'Stability at 50 or more every turn from 1900 to 1950', chk: t => t >= 1900 && t <= 1950 && state.stab < 50 ? -1 : t >= 1950 ? 1 : 0},
  {id:'wonders3', n:'Monument builder', d:'Complete three wonders yourself', chk: t => Object.values(state.wonders).filter(w => w.who === 'player').length >= 3 ? 1 : t >= 2060 ? -1 : 0},
  {id:'pioneer10', n:'Ahead of its time', d:'Ten inventions before their real date', chk: t => Object.values(state.techs).filter(x => x.pioneer).length >= 10 ? 1 : t >= 2060 ? -1 : 0},
  {id:'iron', n:'Iron horse', d:'Lay five railways or motorways of your own by 1900', chk: t => (state.customNet || []).filter(c => c.kind !== 'air' && c.y <= 1900).length >= 5 ? 1 : t > 1900 ? -1 : 0},
  {id:'flag', n:'Flag carrier', d:'Open three international air routes by 1970', chk: t => { const mine = effSet(), abroad = (state.customNet || []).filter(c => c.kind === 'air' && c.y <= 1970 && [c.a, c.b].some(n => { const C = CITIES.find(x => x.n === n); return C && !mine.has(C.h); })); return abroad.length >= 3 ? 1 : t > 1970 ? -1 : 0; }},
  {id:'genius', n:'Patron of genius', d:'Welcome every great person of your nation', chk: t => { if (typeof GREAT === 'undefined') return 0; const mine = GREAT.filter(p => p.y >= state.nat.start && p.who.some(c => state.nat.codes.includes(c)));
    return mine.length && mine.every(p => state.gpDone && state.gpDone[p.id]) ? 1 : t >= 2060 ? -1 : 0; }},
];
// each nation's own what-if goals, judged the first turn on or after their year

const NAT_AMB = {
  GBR: [{n:'Keep the colonies', d:'Hold more land than history in 1790', y:1790, k:'land', x:1.15}, {n:'Workshop of the world', d:'An economy 15% above history in 1870', y:1870, k:'gdp', x:1.15}],
  FRA: [{n:'Napoleon\'s dream', d:'Hold more land than history in 1820', y:1820, k:'land', x:1.15}, {n:'Belle Époque', d:'Richer per person than Britain in 1900', y:1900, k:'pcvs', vs:'GBR'}],
  ESP: [{n:'Hold the empire', d:'Hold more land than history in 1830', y:1830, k:'land', x:1.15}, {n:'Spain is different', d:'Richer per person than France in 1950', y:1950, k:'pcvs', vs:'FRA'}],
  PRU: [{n:'Unite early', d:'Hold more land than history in 1850', y:1850, k:'land', x:1.15}, {n:'Spared the ruin', d:'An economy 10% above history in 1950', y:1950, k:'gdp', x:1.1}],
  AUT: [{n:'Outlast 1918', d:'Hold more land than history in 1925', y:1925, k:'land', x:1.3}, {n:'Danubian prosperity', d:'Richer per person than Germany in 1913', y:1913, k:'pcvs', vs:'PRU'}],
  RUS: [{n:'Catch up with the West', d:'Half Britain\'s income per person in 1913', y:1913, k:'pcvs', vs:'GBR', x:0.5}, {n:'No collapse', d:'An economy 20% above history in 1995', y:1995, k:'gdp', x:1.2}],
  NLD: [{n:'The Golden Age lasts', d:'The richest people of all nations in 1870', y:1870, k:'richest'}, {n:'Keep Belgium', d:'Hold more land than history in 1840', y:1840, k:'land', x:1.04}],
  SWE: [{n:'Baltic empire', d:'Hold more land than history in 1730', y:1730, k:'land', x:1.15}, {n:'Late bloomer', d:'Richer per person than the United States in 1970', y:1970, k:'pcvs', vs:'USA'}],
  PRT: [{n:'Golden age', d:'An economy 10% above history in 1800', y:1800, k:'gdp', x:1.1}, {n:'Overtake Spain', d:'Richer per person than Spain in 1950', y:1950, k:'pcvs', vs:'ESP'}],
  TUR: [{n:'Hold the Balkans', d:'Hold more land than history in 1880', y:1880, k:'land', x:1.05}, {n:'Survive intact', d:'Hold more land than history in 1925', y:1925, k:'land', x:1.3}],
  USA: [{n:'Manifest destiny, early', d:'Hold more land than history in 1830', y:1830, k:'land', x:1.15}, {n:'The American century, early', d:'The largest economy of all nations in 1870', y:1870, k:'largest'}],
  MEX: [{n:'Keep the north', d:'Hold more land than history in 1855', y:1855, k:'land', x:1.3}, {n:'Mexican miracle', d:'Richer per person than Spain in 1970', y:1970, k:'pcvs', vs:'ESP'}],
  CAN: [{n:'Northern tiger', d:'Richer per person than the United States in 1950', y:1950, k:'pcvs', vs:'USA'}, {n:'Peopling the prairies', d:'Population 10% above history in 1950', y:1950, k:'pop', x:1.1}],
  SAR: [{n:'Unite Italy early', d:'Hold more land than history in 1850', y:1850, k:'land', x:2}, {n:'Il sorpasso', d:'Richer per person than Britain in 1987', y:1987, k:'pcvs', vs:'GBR'}],
  DNK: [{n:'Keep Norway', d:'Hold more land than history in 1820', y:1820, k:'land', x:1.3}, {n:'Welfare pioneer', d:'Life expectancy 3 years above history in 1960', y:1960, k:'le', x:3}],
};
function natAmbitions() { return (NAT_AMB[state.nat.id] || []).filter(a => a.y >= state.nat.start).map((a, i) => ({ ...a, id: 'n' + i, nat: 1 })); }
function natAmbCheck(a, t) {
  if (t < a.y) return 0;
  const N = id => NATIONS.find(n => n.id === id), real = nationReal(state.nat, a.y), me = playerStats(t);
  switch (a.k) {
    case 'land': return effSet().size >= a.x * nationHexesC(state.nat, t).length ? 1 : -1;
    case 'gdp': return me.gdp >= a.x * real.gdp ? 1 : -1;
    case 'pop': return me.pop >= a.x * real.pop ? 1 : -1;
    case 'le': return me.le - real.le >= a.x ? 1 : -1;
    case 'pcvs': return me.gdppc >= (a.x || 1) * rivalReal(N(a.vs), t).gdppc ? 1 : -1;
    case 'largest': return NATIONS.every(n => n.id === state.nat.id || t < n.start || rivalReal(n, t).gdp < me.gdp) ? 1 : -1;
    case 'richest': return NATIONS.every(n => n.id === state.nat.id || t < n.start || rivalReal(n, t).gdppc < me.gdppc) ? 1 : -1;
  }
  return 0;
}
function checkAmbitions(t) {
  state.amb = state.amb || {};
  for (const a of [...natAmbitions(), ...AMBITIONS]) { if (state.amb[a.id]) continue; const r = a.nat ? natAmbCheck(a, t) : a.chk(t), pts = ambPts(a.nat);
    if (r > 0) { state.amb[a.id] = 'ok'; state.score += pts; mark(t, 'amb', `${a.n}: ${a.d}`); toast(`🏆 Ambition achieved: ${a.n} (+${pts} legacy)`); sfx('ambition'); logMsg(`Ambition achieved: ${a.n}.`); }
    else if (r < 0) state.amb[a.id] = 'fail'; }
}
function ambitionsHTML() {
  const A = state.amb || {};
  return `<div class="amb">${[...natAmbitions(), ...AMBITIONS].map(a => { const s = A[a.id]; return `<div class="${s || 'open'}${a.nat ? ' natamb' : ''}"><i>${s === 'ok' ? '✓' : s === 'fail' ? '✗' : '○'}</i><b>${esc(a.n)}${a.nat ? ` <em>+${ambPts(1)}</em>` : ''}</b><span>${esc(a.d)}</span></div>`; }).join('')}</div>`;
}
// after a visit from an era card, carry on with the turn's events, great people and decisions
window.addEventListener('cityview-close', () => { if (window._resumeQueue && mode === 'campaign' && state) { window._resumeQueue = false; nextEvent(); } });
function sfx(n) { try { if (window.Sound) Sound.fx(n); } catch (e) {} }
function mark(y, k, t) { if (!state) return; (state.marks = state.marks || []).push({ y, k, t }); }
const MARK_K = { amb: ['Ambitions', '#b99af5', 'star'], div: ['History diverges', '#6fb6e2', 'scales'], war: ['Wars', '#ef6b62', 'swords'], gp: ['Great people', '#f0c95c', 'quill'], won: ['Wonders', '#ffd98a', 'wonder'], tech: ['Pioneer inventions', '#6fcf9c', 'flask'] };
function chronicleSVG(marks, from, to) {
  const small = innerWidth < 760, W = small ? 372 : 640, all = Object.keys(MARK_K), used = all.filter(k => marks.some(m => m.k === k)), lanes = small && used.length ? used : all, L = small ? 12 : 132, LH = small ? 36 : 28, T = 20, B = T + lanes.length * LH, H = B + 18, x = y => L + (y - from) / Math.max(1, to - from) * (W - L - 12), f = v => v.toFixed(1);
  const eras = [[1700, 1780, small ? 'Reason' : 'Enlightenment'], [1780, 1870, 'Industry'], [1870, 1940, small ? 'Empires' : 'Empires & wars'], [1940, 2025, 'Modern'], [2025, 2060, small ? 'Next' : 'Projected']], tint = ['#caa45a', '#b0714a', '#8d5a6a', '#4f7fae', '#4fb3b0'];
  let s = `<div class="chronw"><svg class="chron" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your chronicle"><defs>${tint.map((c, i) => `<linearGradient id="ch${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".20"/><stop offset="1" stop-color="${c}" stop-opacity=".05"/></linearGradient>`).join('')}</defs>`;
  eras.forEach(([a, b, n], i) => { if (b <= from || a >= to) return; const xa = x(Math.max(a, from)), xb = x(Math.min(b, to)); s += `<rect x="${f(xa)}" y="${T - 4}" width="${f(xb - xa)}" height="${B - T + 6}" fill="url(#ch${i})"/>`; if (xb - xa > n.length * (small ? 5.4 : 6.4)) s += `<text x="${f((xa + xb) / 2)}" y="${H - 4}" text-anchor="middle" class="ce" fill="${tint[i]}">${n}</text>`; });
  for (let y = Math.ceil(from / 50) * 50; y <= to; y += 50) { const c = y % 100 === 0; if (!c && (small || to - from > 200)) { s += `<line x1="${f(x(y))}" x2="${f(x(y))}" y1="${T - 7}" y2="${T - 4}" stroke="#d4af37" stroke-opacity=".5"/>`; continue; } s += `<line x1="${f(x(y))}" x2="${f(x(y))}" y1="${T - 4}" y2="${B + 2}" stroke="#d4af37" stroke-opacity=".16"/><text x="${f(Math.max(x(y), 12))}" y="${T - 8}" text-anchor="middle" class="cy">${y}</text>`; }
  lanes.forEach((k, i) => { const yy = T + i * LH + (small ? 23 : 14), [n, col, ic] = MARK_K[k], ms = marks.filter(m => m.k === k).sort((a, b) => a.y - b.y); let px = -99, up = 0;
    s += `<text x="${small ? L + 2 : 4}" y="${small ? yy - 12 : yy + 4}" class="cl">${n} <tspan fill="${col}">${ms.length || ''}</tspan></text><line x1="${L}" x2="${W - 12}" y1="${yy}" y2="${yy}" stroke="${col}" stroke-opacity=".28"/>`;
    for (const m of ms) { const cx = x(Math.min(to, Math.max(from, m.y))); up = cx - px < 12 ? (up ? 0 : 1) : 0; px = cx; const cy = yy - up * 5; s += `<g class="cm" tabindex="0" role="button" data-t="${m.y} · ${esc(m.t).replace(/"/g, '&quot;')}" onclick="chronTell(this)" onkeydown="if(event.key==='Enter')chronTell(this)"><title>${m.y} · ${esc(m.t)}</title><circle cx="${f(cx)}" cy="${f(cy)}" r="8" fill="#101a2c" stroke="${col}" stroke-width="1.300"/>${icon(ic).replace('<svg', `<svg x="${f(cx - 5.4)}" y="${f(cy - 5.4)}" width="10.800" height="10.800" fill="${col}" color="${col}"`)}</g>`; } });
  return s + `</svg><p class="note chron-t">${marks.length ? 'Tap a mark to see what happened.' : 'Wars, wonders, inventions and turning points will be marked here.'}</p></div>`;
}
window.chronTell = g => { const w = g.closest('.chronw'); w.querySelectorAll('.cm.on').forEach(e => e.classList.remove('on')); g.classList.add('on'); w.querySelector('.chron-t').innerHTML = `<b>${g.dataset.t.split(' · ')[0]}</b> ${esc(g.dataset.t.split(' · ').slice(1).join(' · '))}`; };
function logMsg(m) { state.log.unshift(`<b>${state.year}</b> ${m}`); state.log = state.log.slice(0, 80); }

function sumEff(list, key) { return list.reduce((a, e) => a + (e && e[key] || 0), 0); }
function activeCivicEff() { return state.civics.map(id => CIVICS.find(c => c.id === id).eff); }
function ownWonders() { return WONDERS.filter(w => state.wonders[w.id] && state.wonders[w.id].who === 'player'); }
// real resources inside your borders: each working tile of a coalfield, oilfield or wind farm adds production
const RES_KIND = { coal: ['⛏', 0.008], iron: ['⛏', 0.006], oil: ['🛢', 0.008], rig: ['🛢', 0.01], wind: ['🌬', 0.004], owind: ['🌬', 0.005], solar: ['☀', 0.004] };
// your choices move the real dates: research ahead of history opens a site early, and when its real closing year comes you decide
const SITE_TECH = { coal: ['watt_engine', 'railway', 'bessemer'], iron: ['bessemer', 'electricity'], oil: ['automobile', 'assembly', 'jet'], rig: ['jet', 'computer'], wind: ['electricity', 'pc'], owind: ['pc', 'www'], solar: ['transistor', 'solar'] };
function siteGate(kind, y0) { const T = (SITE_TECH[kind] || []).map(id => TECHS.find(x => x.id === id)).filter(x => x && x.y <= y0 && y0 - x.y <= 30); return T.length ? T[T.length - 1] : null; }
function siteSpan(s) { // [opens, closes (0 = still working)] in your timeline
  const [kind, name, , , y0, y1] = s; if (mode !== 'campaign' || !state || !state.techs) return [y0, y1];
  let a = y0; const g = siteGate(kind, y0), d = g && state.techs[g.id]; if (d && d.y < g.y) a = Math.max(d.y, y0 - Math.min(15, g.y - d.y));
  let b = y1; if (y1) { if ((state.dq || []).includes(name)) b = 9999; else if (state.siteKeep && state.siteKeep[name] > 0) b = state.siteKeep[name]; }
  return [a, b];
}
function siteSpanKey() { return mode === 'campaign' && state ? Object.keys(state.techs || {}).length + ':' + (state.customNet || []).length + ':' + JSON.stringify(state.siteKeep || {}) + (state.dq || []).join() : 'x'; }
const SITE_DEC = {
  coal: [{ t: 'Close the pits, as history did', eff: { stab: -3 }, keep: 0, h: 1 }, { t: 'Subsidise them for twenty more years', eff: { e: -0.5, stab: 2 }, keep: 20 }, { t: 'Close them and retrain the miners', eff: { stab: -1, sm: 0.03 }, keep: 0, from: 1960 }],
  oil: [{ t: 'Let the field close, as history did', eff: {}, keep: 0, h: 1 }, { t: 'Drill deeper for twenty more years', eff: { prod: -1 }, keep: 20 }],
  wind: [{ t: 'Decommission it, as history did', eff: {}, keep: 0, h: 1 }, { t: 'Repower it with modern turbines', eff: { prod: -1 }, keep: 35 }] };
SITE_DEC.iron = SITE_DEC.coal.map(c => Object.assign({}, c, { t: c.t.replace('the pits', 'the mines').replace('miners', 'miners') }));
SITE_DEC.rig = SITE_DEC.oil; SITE_DEC.owind = SITE_DEC.solar = SITE_DEC.wind;
function siteByName(n) { if (!window.siteEntries) return null; for (const [, v] of siteEntries()) if (v.s[1] === n) return v.s; return null; }
function showSiteDecision() {
  const n = state.dq[0], s = siteByName(n); if (!s) { state.dq.shift(); return nextEvent(); }
  const [kind, name, , , , y1] = s, r = ownedResources().find(x => x.name === name), opts = SITE_DEC[kind].filter(c => !c.from || state.year >= c.from);
  sfx('event'); $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card ev sited pic">${sceneFor({ oil: 'oil', rig: 'oil', coal: 'mine', iron: 'mine', hydro: 'dam' }[kind] || 'turbines', { coal: 'smog', iron: 'dusk', oil: 'smog', rig: 'dusk' }[kind] || 'clear', state.year, name)}<div class="kind">${RES_KIND[kind][0]} ${KIND_TXT_C[kind]} · ${y1}</div><h2>${esc(name)}</h2>
  <p>In real history the last of ${/coalfield|field|mine|range|basin|region|sands|shale|farm|plant|trough|offshore/i.test(name) && !/^the /i.test(name) ? 'the ' : ''}${esc(name)} closed in <b>${y1}</b>. In your timeline it is still working${r ? `, adding <b>+${(r.prod * 100).toFixed(1)}%</b> production` : ''}. What will you do?</p>
  <div class="choices">${opts.map((c, j) => `<button onclick="chooseSite(${j})"><b>${c.h ? '★ ' : ''}${esc(c.t)}</b><em>${effText(c.eff)}${c.keep ? (state.year + c.keep >= 2060 ? ' · keeps the production to the end of the game' : ' · keeps the production until ' + (state.year + c.keep)) : ' · its production ends'}</em></button>`).join('')}</div></div>`;
}
const KIND_TXT_C = { coal: 'Coal mining', iron: 'Iron-ore mining', oil: 'Oil & gas', rig: 'Offshore oil & gas', wind: 'Wind farm', owind: 'Offshore wind farm', solar: 'Solar power' };
function chooseSite(j) {
  const n = state.dq.shift(), s = siteByName(n), kind = s[0], c = SITE_DEC[kind].filter(c => !c.from || state.year >= c.from)[j];
  state.siteKeep = state.siteKeep || {}; state.siteKeep[n] = c.keep ? state.year + c.keep : -1;
  applyEff(c.eff); logMsg(`${RES_KIND[kind][0]} ${esc(n)}: ${esc(c.t.toLowerCase())}.`);
  if (c.keep) mark(state.year, 'pol', `Kept ${n} working until ${state.year + c.keep}`);
  if (typeof draw === 'function') draw(); saveGame(); refreshHUD(); nextEvent();
}
function ownedResources(t = state.year) {
  if (!window.siteEntries || !state) return []; const mine = new Set(effHexes(t)), by = new Map();
  for (const [i, v] of siteEntries()) { const [kind, name] = v.s, [y0, y1] = siteSpan(v.s); if (t < y0 || (y1 && t > y1) || !mine.has(v.land)) continue;
    const r = by.get(name) || { name, kind, n: 0, y0, y1, land: v.land }; r.n++; by.set(name, r); }
  return [...by.values()].map(r => Object.assign(r, { prod: r.n * RES_KIND[r.kind][1] })).sort((a, b) => b.prod - a.prod);
}
// ---------- transport networks in your timeline ----------
// Each kind of route waits on an invention. Discover it before history did and the routes touching your cities open early
// (by as many years as you are ahead, up to 25). Working routes in your territory add production.
const NET_TECH = { rail: 'railway', hsr: 'pc', road: 'automobile', motorway: 'assembly', trail: null, air: 'flight', jet: 'jet' };
const NET_PROD = { rail: 0.0025, hsr: 0.005, road: 0.0015, motorway: 0.003, trail: 0.0005, air: 0.001, jet: 0.002 };
const NET_ICON = { rail: '🚂', hsr: '🚄', road: '🛣', motorway: '🛣', trail: '🐎', air: '✈', jet: '✈' };
function netRoutes() { if (window._netR) return window._netR; const R2 = [];
  if (typeof RAIL_LINES !== 'undefined') for (const [a, b, y0, k] of RAIL_LINES) R2.push({ a, b, y0, kind: k === 'hsr' ? 'hsr' : 'rail' });
  if (typeof ROADS !== 'undefined') for (const [a, b, y0, y1, k] of ROADS) R2.push({ a, b, y0, y1, kind: k });
  if (typeof AIR_ROUTES !== 'undefined') for (const [a, b, y0] of AIR_ROUTES) R2.push({ a, b, y0, kind: y0 >= 1958 ? 'jet' : 'air' });
  R2.forEach(r => { r.A = CITIES.find(c => c.n === r.a); r.B = CITIES.find(c => c.n === r.b); }); return (window._netR = R2.filter(r => r.A && r.B)); }
let netCache = null;
function allRoutes() { const base = netRoutes(); if (!state || !state.customNet || !state.customNet.length) return base;
  return base.concat(state.customNet.map(c => ({ a: c.a, b: c.b, y0: c.y, kind: c.kind, custom: 1, A: CITIES.find(x => x.n === c.a), B: CITIES.find(x => x.n === c.b) })).filter(r => r.A && r.B)); }
function netOpen(r) { // the year a route opens in your timeline
  if (mode !== 'campaign' || !state || !state.techs || r.custom) return r.y0;
  const key = state.year + ':' + Object.keys(state.techs).length; if (!netCache || netCache.key !== key) netCache = { key, m: new Map(), hx: new Set(effHexes(state.year)) };
  if (netCache.m.has(r)) return netCache.m.get(r);
  let y = r.y0; const id = NET_TECH[r.kind], T = id && TECHS.find(x => x.id === id), d = T && state.techs[id];
  if (d && d.y < T.y && r.y0 >= T.y && (netCache.hx.has(r.A.h) || netCache.hx.has(r.B.h))) y = Math.max(d.y, r.y0 - Math.min(25, T.y - d.y));
  netCache.m.set(r, y); return y;
}
function netOn(r, t) { return t >= netOpen(r) && (!r.y1 || t <= r.y1); }
function ownedNetwork(t = state.year) { const hs = new Set(effHexes(t)); return allRoutes().filter(r => netOn(r, t) && (hs.has(r.A.h) || hs.has(r.B.h))); }
function networkBonus(t) { return Math.min(0.12, ownedNetwork(t).reduce((a, r) => a + NET_PROD[r.kind], 0)); }
window.netOpenByName = (a, b, y0, kind) => { const r = netRoutes().find(x => x.a === a && x.b === b && x.y0 === y0 && (kind ? x.kind === kind : true)); return r ? netOpen(r) : y0; };
function regionSites(hx, t = state.year) { // working sites a region would bring with it
  if (!window.siteEntries) return []; const set = new Set(hx), by = new Map();
  for (const [, v] of siteEntries()) { const [kind, name] = v.s, [y0, y1] = siteSpan(v.s); if (t < y0 || (y1 && t > y1) || !set.has(v.land)) continue;
    const r = by.get(name) || { name, kind, n: 0 }; r.n++; by.set(name, r); }
  return [...by.values()].map(r => Object.assign(r, { prod: r.n * RES_KIND[r.kind][1] })).sort((a, b) => b.prod - a.prod);
}
function theN(n) { return /^the /i.test(n) ? n : 'the ' + n; }
function siteThe(n) { return /coalfield|field|mine|range|basin|region|sands|shale|farm|plant|trough|offshore/i.test(n) ? theN(n) : n; }
function sitesText(list) { return list.map(r => `${RES_KIND[r.kind][0]} ${esc(r.name)} (+${(r.prod * 100).toFixed(1)}%)`).join(' · '); }
function resourceBonus(t) { return Math.min(0.2, ownedResources(t).reduce((a, r) => a + r.prod, 0)); }
function districtBonus(t) {
  const cs = playerCities(t); const b = { cul: 0, sci: 0, prod: 0, g: 0, n: 0 };
  for (const c of cs) for (const [d, y] of c.d) { if (y > t) continue; b.n++;
    if (d === 'CULTURE' || d === 'FAITH') b.cul += 0.5; if (d === 'CAMPUS') { b.sci += 0.03; b.cul += 0.2; } if (d === 'TECH') b.sci += 0.04;
    if (d === 'INDUSTRY' || d === 'MOTOR' || d === 'ENERGY' || d === 'MINING') b.prod += 0.03; if (d === 'FINANCE' || d === 'PORT') b.g += 0.04; if (d === 'AERO' || d === 'PHARMA') b.sci += 0.02; }
  b.sci = Math.min(b.sci, 0.4); b.prod = Math.min(b.prod, 0.4); b.g = Math.min(b.g, 0.3); b.cul = Math.min(b.cul, 12);
  try { b.res = resourceBonus(t); b.prod += b.res; } catch (e) { b.res = 0; }
  try { b.net = networkBonus(t); b.prod += b.net; } catch (e) { b.net = 0; }
  return b;
}
function playerStats(t = state.year) {
  const b = playerReal(t);
  if (!b.pop) return { pop: 0, gdp: 0, gdppc: 0, le: 0, lit: 0, base: b };
  const pop = b.pop * state.mP, gdppc = b.gdppc * state.mE;
  return { pop, gdppc, gdp: pop * gdppc, le: Math.min(95, b.le + state.dLE), lit: Math.min(100, b.lit + state.dLit), base: b };
}
function yields(t = state.year) {
  const st = playerStats(t), civ = activeCivicEff(), won = ownWonders().map(w => w.b), F = FOCUS[state.focus], d = districtBonus(t);
  const stabF = 0.75 + state.stab / 200;
  const sci = sciFormula(st.pop, st.gdppc, st.lit) * (1 + state.sAdd + sumEff(civ, 'sci') + sumEff(won, 'sci') + d.sci) * (F.s || 1) * stabF;
  const prod = (st.gdp + 0.5 * ((st.base.col && st.base.col.gdp) || 0) * state.mE) / 1e9 * 0.05 * Math.max(0.2, 1 + state.pAdd + sumEff(civ, 'prod') + sumEff(won, 'prod') + d.prod) * (F.p || 1) * stabF;
  const cul = Math.max(0, (1 + st.lit / 100 * Math.sqrt(st.pop / 1e6) * 1.5 + sumEff(civ, 'cul') + sumEff(won, 'cul') + d.cul + state.culBonus) * (F.c || 1));
  return { st, sci, prod, cul, d };
}
// Your economy's plain output, before focus, policies, wonders and stability. Prices follow this, so every production bonus really buys more.
function plainProd(t = state.year) { const st = playerStats(t); return Math.max(0.05, (st.gdp + 0.5 * ((st.base.col && st.base.col.gdp) || 0) * state.mE) / 1e9 * 0.05 * 1.25); }
function techLead(t) {
  let ahead = 0, lag = 0;
  for (const x of TECHS) { if (state.techs[x.id] && x.y > t) ahead++; if (!state.techs[x.id] && t - x.y > 25) lag++; }
  return { ahead, lag, g: Math.min(1.5, ahead * 0.3) - Math.min(3, lag * 0.3) };
}
function turnScore(st, cul, wn, stab) { if (!st.pop) return 0; return Math.sqrt(st.gdp / 1e9) * (st.le / 50) * (0.6 + st.lit / 250) * (0.8 + stab / 250) + cul * 0.3 + wn * 1.5; }
function rivalWonders(nat, t) { return WONDERS.filter(w => (!state.wonders[w.id] || state.wonders[w.id].who === 'ai') && w.y <= t && w.by.some(c => nat.codes.includes(c))).length; }
function rivalTurn(nat, t) { const r = rivalReal(nat, t); if (!r.pop) return 0; return turnScore(r, 1 + r.lit / 100 * Math.sqrt(r.pop / 1e6) * 1.5, rivalWonders(nat, t), 60); }
function slots(t) { return 2 + Math.floor((t - 1700) / 90); }
function civicCost(t) { return Math.round(15 * (1 + (t - 1700) / 50)); }
function wonderCost(w) {
  const bn = NATIONS.find(n => n.codes.includes(w.by[0])) || NATIONS[1];
  const r = nationReal(bn, Math.max(bn.start, w.y)); let c = r.gdp / 1e9 * 0.05 * 6;
  // the builder's real economy sets how grand a wonder is; the price is that, eased toward your own size (2 to 12 turns of plain output), plus 12% for each wonder you already have
  const p = plainProd(), own = ownWonders().length; c = p * Math.max(2, Math.min(12, 2.6 * Math.pow(c / p, 0.4))) * (1 + 0.12 * own) * diffOf().c;
  if (state.year > w.y) c *= 0.8; return c;
}
function wonderAvail(w) {
  if (state.wonders[w.id]) return false;
  if (w.tech && !state.techs[w.tech]) return false;
  const mine = w.by.some(c => state.nat.codes.includes(c));
  return mine || state.year < w.y;
}
function projectCost(p) { return p.base * plainProd() * (1 + 0.3 * (state.projects[p.id] || 0)) * diffOf().c; }
function eventApplies(e) { return e.who === 'all' || e.who.includes(state.nat.id) || e.who.some(c => state.nat.codes.includes(c)); }

function capital() { const cs = playerCities(state.year); return cs[0] || null; }
function applyEff(eff, isWar) {
  const f = isWar && state.ready ? 0.5 : 1; const y = yields();
  if (eff.e) state.mE *= 1 + (eff.e < 0 ? eff.e * f : eff.e) / 100;
  if (eff.pop) state.mP *= 1 + (eff.pop < 0 ? eff.pop * f : eff.pop) / 100;
  if (eff.le) state.dLE += eff.le; if (eff.cul) state.cul += eff.cul; if (eff.stab) state.stab = clamp(state.stab + eff.stab, 0, 100);
  if (eff.prod) state.prod += eff.prod * y.prod; if (eff.sci) state.sci += eff.sci * y.sci; if (eff.sm) state.sAdd += eff.sm;
  if (isWar && state.ready && (eff.e < 0 || eff.pop < 0)) { state.ready = 0; logMsg('Military readiness absorbed half the losses.'); }
  state.mE = clamp(state.mE, 0.35, 3); state.mP = clamp(state.mP, 0.5, 1.8);
}
const fmtP = v => Math.abs(v) >= 10 ? v.toFixed(0) : !v ? '0' : v.toFixed(Math.abs(v) >= 0.095 ? 1 : 2); // production, readable for small economies too
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function effText(e) { const o = [], sg = v => (v > 0 ? '+' : '') + v;
  if (e.e) o.push(`${sg(e.e)}% economy`); if (e.pop) o.push(`${sg(e.pop)}% population`); if (e.le) o.push(`${sg(e.le)} yrs life exp.`); if (e.cul) o.push(`${sg(e.cul)} culture`);
  if (e.stab) o.push(`${sg(e.stab)} stability`); if (e.prod) o.push(e.prod < 0 ? `costs ${-e.prod}× turn production` : `+${e.prod}× turn production`); if (e.sm) o.push(`${sg(Math.round(e.sm * 100))}% science`);
  if (e.sci) o.push(`+${e.sci}× turn science`);
  return o.join(' · ') || 'no effect'; }

function endTurn() {
  if (!state || state.queue.length || state.over) return;
  const t = state.year, y = yields(t), lead = techLead(t), civ = activeCivicEff(), won = ownWonders().map(w => w.b), F = FOCUS[state.focus];
  turnBuf = []; const before = { gdp: y.st.gdp, pop: y.st.pop, score: state.score, stab: state.stab };
  try {
  // accumulate
  state.sci += y.sci; state.prod += y.prod; state.cul += y.cul;
  // research
  let guard = 0;
  // a player who never opens Research still progresses: auto-research picks the earliest open tech (unless turned off)
  if (!state.research && state.autoResearch !== false) { const first = TECHS.filter(techAvail).sort((a, b) => a.y - b.y)[0]; if (first) state.research = first.id; }
  while (state.research && guard++ < 10) { const tk = TECHS.find(x => x.id === state.research), c = techCost(tk); if (state.sci < c) break;
    state.sci -= c; completeTech(tk, t + 5); state.research = null;
    const nxt = TECHS.filter(techAvail).sort((a, b) => a.y - b.y)[0]; if (nxt && state.autoResearch !== false) state.research = nxt.id; }
  // rival wonders
  for (const w of WONDERS) if (!state.wonders[w.id] && w.y > t && w.y <= t + 5 && !w.by.some(c => state.nat.codes.includes(c))) { state.wonders[w.id] = { who: 'ai', y: w.y }; toast(`★ ${w.n} completed by ${eraName(w.by[0], w.y)}`); logMsg(`Rivals completed ${w.n}.`); }
  // growth dynamics
  const dip = diplomacyTurnEffects();
  let g = sumEff(civ, 'g') + sumEff(won, 'g') + lead.g + (state.stab - 50) / 50 * 0.8 + (F.g || 0) + y.d.g + dip.g; if (g > 0) g *= diffOf().g;
  state.mE *= 1 + g / 100; state.mE = 1 + (state.mE - 1) * 0.92;
  state.mP *= 1 + (sumEff(civ, 'pop') + sumEff(won, 'pop')) / 100; state.mP = 1 + (state.mP - 1) * 0.97;
  state.dLE += sumEff(civ, 'le') + sumEff(won, 'le'); state.dLit = Math.min(60, state.dLit + sumEff(civ, 'lit'));
  const target = 60 + sumEff(civ, 'stab') + sumEff(won, 'stab') + (F.stab || 0) - Math.max(0, state.civics.length - slots(t)) * 5 + dip.stab;
  state.stab = clamp(state.stab + (target - state.stab) * 0.3, 0, 100);
  if (state.stab < 25 && Math.random() < 0.5) { state.mE *= 0.97; toast('⚠ Unrest! Low stability cost 3% of the economy.'); logMsg('Unrest swept the nation (−3% economy).'); }
  state.mE = clamp(state.mE, 0.35, 3); state.mP = clamp(state.mP, 0.5, 1.8);
  // score
  const ts = turnScore(y.st, y.cul, ownWonders().length, state.stab) + lead.ahead * 0.5; state.score += ts; state.base += rivalTurn(state.nat, t);
  for (const n of NATIONS) if (n.id !== state.nat.id) state.rivals[n.id] = (state.rivals[n.id] || 0) + rivalTurn(n, t);
  state.hist.push({ y: t, gdp: y.st.gdp, rgdp: nationReal(state.nat, t).gdp, pop: y.st.pop, rpop: nationReal(state.nat, t).pop, le: y.st.le, rle: y.st.base.le, score: state.score, base: state.base });
  // advance
  state.year = Math.min(2060, t + 5); // nations starting off the 5-year grid (1776, 1821, 1867) end exactly on 2060
  diplomacyAdvance(t, state.year);
  if (typeof BATTLES !== 'undefined') for (const b of BATTLES) { if (b[1] <= t || b[1] > state.year) continue; const N_ = typeof BATTLE_NATS !== 'undefined' && BATTLE_NATS[b[0]], id = state.nat.id, won = N_ && N_[0].includes(id), lost = N_ && N_[1].includes(id), link = ` <a href="#" onclick="openBattle('${b[0].replace(/'/g, "\\'")}');return false" style="color:#f1d98a">See how it was fought ›</a>`; // the battles of these five years
    if (won) { state.stab = clamp(state.stab + 2, 0, 100); toast(`⚔ <b>Victory at ${esc(b[0])}</b>, ${b[1]}: ${esc(b[4])}. +2 stability.${link}`); }
    else if (lost) { state.stab = clamp(state.stab - 2, 0, 100); toast(`⚔ <b>Defeat at ${esc(b[0])}</b>, ${b[1]}: ${esc(b[4])}. −2 stability.${link}`); }
    else toast(`⚔ <b>${esc(b[0])}</b>, ${b[1]}: ${esc(b[4])}.${link}`); }
  { const hs = new Set(effHexes(state.year)); // cities that appear inside your borders this turn
    for (const cc of CITIES) if (hs.has(cc.h) && cityPop(cc, t) < 1 && cityPop(cc, state.year) >= 1) toast(`🏙 A new city: <b>${esc(cc.n)}</b>${cc.f ? ', founded ' + cc.f : ''}`); }
  { const hs = new Set(effHexes(state.year)), opened = {}; // new railways, roads and air routes in your territory
    for (const r of allRoutes()) { if (r.custom || !(hs.has(r.A.h) || hs.has(r.B.h))) continue; const y = netOpen(r); if (y > t && y <= state.year) (opened[r.kind] = opened[r.kind] || []).push(r.a + '–' + r.b + (y < r.y0 ? ` (${r.y0 - y} yrs early)` : '')); }
    const NM = { rail: 'railway', hsr: 'high-speed line', road: 'highway', motorway: 'motorway', trail: 'road', air: 'air route', jet: 'jet route' };
    for (const [k, list] of Object.entries(opened)) toast(`${NET_ICON[k]} ${list.length > 1 ? list.length + ' new ' + NM[k] + 's' : 'New ' + NM[k]}: ${list.slice(0, 4).map(esc).join(' · ')}${list.length > 4 ? ' …' : ''}`); }
  state.dq = state.dq || []; state.siteKeep = state.siteKeep || {};
  for (const r of ownedResources(t)) { const s = siteByName(r.name); if (s && s[5] && s[5] > t && s[5] <= state.year && !(r.name in state.siteKeep) && !state.dq.includes(r.name)) state.dq.push(r.name); }
  { const was = new Map(ownedResources(t).map(r => [r.name, r])), now = ownedResources(state.year);
    for (const r of now) if (!was.has(r.name)) { { const real = siteByName(r.name)[4]; toast(`${RES_KIND[r.kind][0]} ${esc(r.name)}: ${r.y0 > t ? 'production begins' + (r.y0 < real ? `, ${real - r.y0} years before history` : '') : 'now in your territory'} (+${(r.prod * 100).toFixed(1)}% production)`); if (r.y0 < real && r.y0 > t) mark(r.y0, 'tech', `${r.name} opened ${real - r.y0} years early`); } }
    for (const [n, r] of was) if (!now.some(x => x.name === n)) { const p = polAt(snapIndex(state.year), r.land), who = p >= 0 ? pdisplay(p, state.year) : ''; toast(`${RES_KIND[r.kind][0]} ${esc(n)}: ${r.y1 && r.y1 <= state.year ? 'the last of it closed in ' + r.y1 : 'passes to ' + (who ? esc(who) : 'another power')}`); } }
  checkAmbitions(state.year);
  if (window.rulerChanges) { const code = state.nat.codes[0], ch = rulerChanges(code, t, state.year);
    if (ch.length) logMsg('In real history: ' + ch.map(([yy, n]) => `${esc(n)} (${yy})`).join(', ') + '.'); }
  state.queue = EVENTS.map((e, k) => [e, k]).filter(([e, k]) => e.y > t && e.y <= state.year && !state.evDone[k] && eventApplies(e)).sort((a, b) => a[0].y - b[0].y).map(x => x[1]);
  if (typeof GREAT !== 'undefined') { state.gpDone = state.gpDone || {}; state.gpq = (state.gpq || []).concat(GREAT.filter(p => p.y > t && p.y <= state.year && !state.gpDone[p.id] && p.who.some(c => state.nat.codes.includes(c))).sort((a, b) => a.y - b.y).map(p => p.id)); }
  } finally { const msgs = turnBuf; turnBuf = null; if (msgs && state.year !== t) try { turnReport(t, state.year, before, msgs); } catch (e) { msgs.forEach(toast); } }
  if (window.Sound) Sound.year(state.year); sfx('turn');
  saveGame(); refreshHUD(); nextEvent();
}
function completeTech(tk, t) {
  const pioneer = t <= tk.y;
  state.techs[tk.id] = { y: t, pioneer }; if (pioneer) mark(t, 'tech', `${tk.n} (${tk.y - t} years early)`);
  if (pioneer) { if (tk.t === 'econ') state.mE *= 1.03; if (tk.t === 'health') { state.dLE += 0.8; state.mP *= 1.01; } if (tk.t === 'science') state.sAdd += 0.05; if (tk.t === 'industry') state.pAdd += 0.05; if (tk.t === 'culture') { state.cul += 5; state.culBonus += 1; } }
  sfx('discover'); toast(`⚗ ${tk.n} discovered${pioneer ? ' — Pioneer bonus! (' + (tk.y - t) + ' yrs early)' : ''}`);
  logMsg(`Discovered ${tk.n}${pioneer ? ` ${tk.y - t} years before history` : ''}.`);
}
const ERA_INTRO = [
  ['The Age of Enlightenment', 'Timber, brick and stone towns inside old walls; sailing ships, horse carts and oil lanterns. Most people still farm.'],
  ['The Industrial Revolution', 'Water mills, canals and the first steam engines arrive; brick terraces spread. In the decades ahead come steamships, gas-lit streets and, from the 1830s, railways that change what a city can be.'],
  ['The Age of Steel & Electricity', 'Steel bridges and coal smoke; then electric light, trams and, from the 1880s, the first skyscrapers. By 1900 the motor car arrives.'],
  ['The Modern Era', 'Motorways, glass towers, suburbs and jet airports. Container ports replace the old docks.'],
  ['The Projected Future', 'Beyond today the data turns into projection: clean energy, autonomous transport, green towers — and whatever your choices make of it.'],
];
function eraIdx(y) { return y < 1780 ? 0 : y < 1870 ? 1 : y < 1940 ? 2 : y <= 2025 ? 3 : 4; }
function showEraIntro() {
  const e = eraIdx(state.year), [t, x] = ERA_INTRO[e], cap = capital(); state.eraSeen = e; saveGame();
  sfx('wonder'); if (window.Sound) Sound.year(state.year);
  $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card ev era pic">${sceneFor(['skyline', 'industry', 'rail', 'skyline', 'net'][e], ['dawn', 'smog', 'dusk', 'clear', 'neon'][e], state.year, t)}<div class="kicker">${state.year} · a new age</div><h2>${esc(t)}</h2><p>${esc(x)}</p>${cap ? `<p class="note">Your capital, ${esc(cityName(cap, state.year))}, now has ${fmtPop(cityPop(cap, state.year))} people. Go and see how it has changed — your own research and city works shape what you'll find.</p>` : ''}
  <div class="choices">${cap ? `<button onclick="$('#modal').className='modal';window._resumeQueue=true;CityView.open(capital(),state.year)"><b>🏙 Visit ${esc(cityName(cap, state.year))}</b><em>walk the streets of ${state.year}</em></button>` : ''}<button onclick="nextEvent()"><b>Continue</b></button></div></div>`;
}
function nextEvent() {
  if (!state.queue.length && state.eraSeen != null && eraIdx(state.year) > state.eraSeen) return showEraIntro();
  if (state.eraSeen == null) state.eraSeen = eraIdx(state.year);
  if (!state.queue.length && state.gpq && state.gpq.length) return showGreat();
  if (!state.queue.length && state.dq && state.dq.length) return showSiteDecision();
  if (!state.queue.length) { if (state.squeue && state.squeue.length) return showSpecial(); $('#modal').className = 'modal'; if (state.year >= 2060) return endGame(); return; }
  const k = state.queue[0], e = EVENTS[k];
  { const kk = EV_KINDS.find(([re]) => re.test(e.t)); sfx(kk ? ({ Conflict: 'conflict', Disaster: 'disaster', Society: 'society', Diplomacy: 'diplomacy' })[kk[3]] : 'event'); }
  $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card ev pic">${sceneTag(e.t, e.x, e.y, POLITY_COLORS[state.nat.codes[0]], e.who)}${evBanner(e)}<div class="kicker">${e.y}${e.proj ? ' · projected scenario' : ''}</div><h2>${esc(e.t)}</h2><p>${esc(e.x)}</p>
  <div class="choices">${e.c.map((c, j) => `<button onclick="chooseEvent(${k},${j})"><b>${esc(c.t)}</b>${c.h ? '<span class="hist">★ What really happened</span>' : ''}<em>${c.cede ? `the ${esc(c.cede)} leave your nation with their land and cities · ` : ''}${c.hold ? `${esc(c.hold)} stays in your nation for good · ` : ''}${effText(relEff(e, c))}</em></button>`).join('')}</div>${e.c.some(c => c.h) ? '<p class="note">Economy, population and life-expectancy effects are shown relative to what really happened, which the data already includes.</p>' : ''}</div>`;
  { const n = EVENTS[state.queue[1]]; if (n && window.stagePrep) stagePrep(sceneTag(n.t, n.x, n.y, POLITY_COLORS[state.nat.codes[0]], n.who)); }
}
// A medal with the person's initials and their field's emblem (no likeness: the people are real, the art is not a portrait)
function gpMedal(p, K) {
  const ini = p.n.replace(/^(The|Marquis of) /, '').split(/[\s-]+/).filter(w => /^[A-ZÀ-ÖØ-Þİ]/.test(w)).map(w => w[0]);
  const txt = (ini.length > 2 ? [ini[0], ini[ini.length - 1]] : ini).join('');
  const hue = { sci: '#5fa8d3', art: '#c77dbb', eng: '#d98b2a', heal: '#5fb38a', idea: '#d4af37' }[p.k];
  return `<svg class="gp-medal" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="gpg" cx="40%" cy="35%"><stop offset="0" stop-color="#3a4660"/><stop offset="1" stop-color="#141b29"/></radialGradient></defs>
    <circle cx="50" cy="50" r="47" fill="none" stroke="#d4af37" stroke-width="3"/><circle cx="50" cy="50" r="42" fill="url(#gpg)" stroke="${hue}" stroke-width="2"/>
    ${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return `<circle cx="${(50 + 45 * Math.cos(a)).toFixed(1)}" cy="${(50 + 45 * Math.sin(a)).toFixed(1)}" r="1.1" fill="#d4af37"/>`; }).join('')}
    <text x="50" y="57" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="${txt.length > 1 ? 26 : 32}" font-weight="700" fill="#f3e3a6">${esc(txt)}</text>
    ${icon(ICON_OF[K.i] || 'star').replace('<svg', `<svg x="42" y="67" width="16" height="16" fill="${hue}" color="${hue}"`)}</svg>`;
}
// an ornament across the top of an event card, coloured and marked by what kind of turning point it is
const EV_KINDS = [
  [/War|Invasion|Crisis|Bombardment|Intervention|September 11|Poltava|Partition/i, '#d9534f', 'M-7,-7 L7,7 M7,-7 L-7,7 M-9,-3 L-3,-9 M9,-3 L3,-9', 'Conflict'],
  [/Eruption|Earthquake|Frost|Famine|Plague|Pandemic|Influenza|Flu|Cholera|Summer|Panic|Crash|Depression|Flood|Heat|Drought/i, '#e8913a', 'M0,-9 L8,7 L-8,7 Z M0,-3 L0,2 M0,4.5 L0,5', 'Disaster'],
  [/Revolution|Republic|Constitution|Rights|Spring|Solidarity|Referendum|Death of|Reform|Tanzimat|Unbound|1968|Abolition|Emancipation|Suffrage/i, '#5fa8d3', 'M-8,6 L8,6 M-6,6 L-6,-2 M-2,6 L-2,-2 M2,6 L2,-2 M6,6 L6,-2 M-8,-2 L0,-8 L8,-2 Z', 'Society'],
  [/Treaty|Union|Plan|Euro|Act|Statute|Community|NAFTA|Purchase|Accords|Seaway|Kiel/i, '#5fb38a', 'M-8,0 C-4,-6 4,-6 8,0 C4,6 -4,6 -8,0 Z M-3,0 L3,0', 'Diplomacy'],
];
function evBanner(e) {
  const k = EV_KINDS.find(([re]) => re.test(e.t)) || [null, '#d4af37', 'M0,-8 L2.4,-2.4 L8,-2.4 L3.6,1.2 L5.2,7 L0,3.6 L-5.2,7 L-3.6,1.2 L-8,-2.4 L-2.4,-2.4 Z', 'Turning point'];
  return `<svg class="ev-orn" viewBox="0 0 300 26" aria-label="${k[3]}"><line x1="6" y1="13" x2="128" y2="13" stroke="${k[1]}" stroke-opacity=".55"/><line x1="172" y1="13" x2="294" y2="13" stroke="${k[1]}" stroke-opacity=".55"/>
    <circle cx="6" cy="13" r="2" fill="${k[1]}"/><circle cx="294" cy="13" r="2" fill="${k[1]}"/><circle cx="150" cy="13" r="12" fill="none" stroke="${k[1]}" stroke-width="1.4"/>
    <path d="${k[2]}" transform="translate(150 13)" fill="none" stroke="${k[1]}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="150" y="13" dy="0" fill="none"></text></svg>`;
}
function showGreat() {
  const p = GREAT.find(x => x.id === state.gpq[0]); if (!p) { state.gpq.shift(); return nextEvent(); }
  const K = GREAT_KIND[p.k]; sfx('great');
  $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card ev gp pic">${sceneFor({ sci: 'study', art: /Mozart|Beethoven|Verdi|Tchaikovsky|Rodrigues|Grieg|Sibelius|Chopin/.test(p.n) ? 'concert' : /Monet|Goya|Gaud|Picasso|Gogh|Velasco|Rivera|Kahlo|Hokusai|Repin/.test(p.n) ? 'atelier' : 'study', eng: state.year < 1830 ? 'industry' : 'rail', heal: p.y < 1800 || /Fleming|Koch|Pasteur|Salk/.test(p.n) ? 'study' : 'ward', idea: 'study' }[p.k], { sci: 'gold', art: 'gold', eng: 'dawn', heal: 'cold', idea: 'dusk' }[p.k], p.y, p.n)}<div class="gp-head">${gpMedal(p, K)}<div><div class="kind">${K.i} ${K.t} · ${p.y}</div><h2>${esc(p.n)}</h2><div class="work">${esc(p.w)}</div></div></div>
  <p>A great ${K.t.split(' ')[1].toLowerCase()} has appeared in your nation, in the year they did in real history, and a statue will stand on the government square of your capital. How will you use their gift?</p>
  <div class="choices">${K.c.map((c, j) => `<button onclick="chooseGreat('${p.id}',${j})"><b>${esc(c.t)}</b><em>${effText(c.eff)}</em></button>`).join('')}</div></div>`;
}
function chooseGreat(id, j) {
  const p = GREAT.find(x => x.id === id), c = GREAT_KIND[p.k].c[j];
  state.gpDone[id] = 1; state.gpq = state.gpq.filter(x => x !== id);
  mark(p.y, 'gp', `${p.n}: ${p.w}`);
  applyEff(c.eff); logMsg(`${GREAT_KIND[p.k].i} ${esc(p.n)} (${esc(p.w)}): ${esc(c.t.toLowerCase())}.`);
  saveGame(); refreshHUD(); nextEvent();
}
// Real data already contains what happened, so economy/population/life-expectancy effects are applied relative to the historical choice.
const REL = ['e', 'pop', 'le'];
function relEff(e, c) { const h = e.c.find(x => x.h); if (!h) return c.eff; const o = { ...c.eff }; for (const k of REL) { const v = (c.eff[k] || 0) - (h.eff[k] || 0); if (v) o[k] = +v.toFixed(2); else delete o[k]; } return o; }
// a choice that gives up a region: the tiles leave your nation and go to a new state on the map
const CEDE_REGIONS = { 'Confederate States': ([lon, lat]) => // the eleven states of the Confederacy, without West Virginia, Kentucky, Maryland or the western territories
  (lat < 36.55 && lon > -106.6) || (lat >= 36.55 && lat < 39.4 && lon > -83.7 && lon < -75.2 && !(lat > 38.3 && lon > -77.6) && (lon > -80.0 || lat < 37.4)) };
// a choice that keeps a region history took away: those tiles stay yours for the rest of the game, whatever later borders say
const lerpLon = (pts, lat) => { for (let i = 1; i < pts.length; i++) if (lat <= pts[i][0]) { const [a0, b0] = pts[i - 1], [a1, b1] = pts[i]; return b0 + (b1 - b0) * Math.max(0, Math.min(1, (lat - a0) / (a1 - a0))); } return pts[pts.length - 1][1]; };
const HOLD_REGIONS = {
  'Texas': ([lon, lat]) => lon < -93.5 && lon > (lat <= 32 ? -106.6 : -103.06) && lat < (lon < -100 ? 36.55 : 34.2) && lat > 25.9 + (lon + 97.2) * -0.634, // the Rio Grande, the New Mexico line, the Red River and the panhandle
  'British North America': ([lon]) => lon < -50, // the Thirteen Colonies, Florida and Canada: everything Britain held in America in 1774
  'New Spain': ([lon]) => lon < -50, // Mexico, Central America and the borderlands Spain held in 1820
  'Algeria': ([lon, lat]) => lat < 37.3 && lon > -2.3 && lon < 9,
  'the southern provinces (Belgium)': ([lon, lat]) => lon > 2.5 && lon < 6.5 && lat > 49.4 && lat < 51.5,
  'Norway': ([lon, lat]) => lat > 57.9 && lon > 4 && (lat > 69.1 || lon < lerpLon([[58.9, 11.4], [61, 12.5], [63, 12.2], [65, 14.2], [67, 16.3], [68.4, 18.6], [69.1, 20.6]], lat)) };
function holdRegion(name, y) { const f = HOLD_REGIONS[name]; if (!f) return;
  const hx = [...effHexes(y - 1)].filter(h => isLand(h) && f(llOf(h))); // as the borders stood the year before the event
  for (const h of hx) if (state.gains[h] == null) state.gains[h] = 1; terrChanged(); logMsg(`You keep ${name}: ${hx.length} tiles stay in your nation.`); toast(`${name} stays in your nation · ${hx.length} tiles`); }
function cedeRegion(name) { const pid = G.pnames.indexOf(name), f = CEDE_REGIONS[name]; if (pid < 0 || !f) return;
  const hx = effHexes(state.year).filter(h => isLand(h) && f(llOf(h))); if (!hx.length) return;
  const lostC = CITIES.filter(c => hx.includes(c.h) && cityPop(c, state.year) > 0).sort((a, b) => cityPop(b, state.year) - cityPop(a, state.year)).slice(0, 4).map(c => c.n);
  giveTiles(hx, pid); (state.rel = state.rel || {})[pid] = 15; logMsg(`The ${name} leave: ${hx.length} tiles${lostC.length ? ' incl. ' + lostC.join(', ') : ''}.`); toast(`${name} secede · ${hx.length} tiles leave your nation — Diplomacy lets you win them back`); }
function chooseEvent(k, j) {
  const e = EVENTS[k], c = e.c[j]; state.evDone[k] = 1; state.queue.shift();
  if (!c.h && e.c.some(x => x.h)) mark(e.y, 'div', `${e.t}: ${c.t}`);
  applyEff(relEff(e, c), /War|Invade|Revolution|Revolt/.test(e.t)); logMsg(`${e.t}: ${c.t}${c.h ? '' : ' (history diverges)'}.`);
  if (c.cede) cedeRegion(c.cede); if (c.hold) holdRegion(c.hold, e.y);
  saveGame(); refreshHUD(); nextEvent();
}

// ---------- campaign panels ----------
function showResearch() {
  const y = yields(), byEra = {}; const eras = [[1700, 'Age of Enlightenment'], [1760, 'Industrial Revolution'], [1840, 'Age of Steam & Steel'], [1900, 'Electric Age'], [1945, 'Atomic & Space Age'], [1990, 'Information Age'], [2025, 'Projected Future']];
  TECHS.forEach(t => { let e = eras[0][1]; eras.forEach(([yy, n]) => { if (t.y >= yy) e = n; }); (byEra[e] = byEra[e] || []).push(t); });
  const cur = state.research && TECHS.find(t => t.id === state.research);
  let html = `<div class="kicker">Research · ${state.year}</div><h2 class="title">Technology</h2>
  <div class="sub">⚗ ${y.sci.toFixed(1)} science per turn · ${state.sci.toFixed(1)} stored${cur ? ` · researching <b>${esc(cur.n)}</b> (${Math.max(1, Math.ceil((techCost(cur) - state.sci) / Math.max(0.01, y.sci)))} turns)` : ' · <b class="warn">choose a technology</b>'}</div>
  ${cur ? `<div class="tnow">${techThumb(cur.id)}<div><em>Researching now</em><b>${esc(cur.n)}</b><span>${esc(cur.d)}</span><i class="pg"><i style="width:${Math.min(100, Math.round(state.sci / techCost(cur) * 100))}%"></i></i></div></div>` : ''}<p class="note">Research a technology before its real date for a Pioneer bonus and +0.5% economic growth per turn while you stay ahead. Falling more than 25 years behind costs growth. Techs the world already has get cheaper over time, faster in modern eras; researching far ahead of history costs more.</p>`;
  for (const [, en] of eras) { const ts = byEra[en]; if (!ts) continue; html += `<div class="sec">${en}</div><div class="techs">`;
    for (const t of ts) { const done = state.techs[t.id], av = techAvail(t), c = techCost(t), turns = Math.ceil(Math.max(0, c - (state.research === t.id ? state.sci : 0)) / Math.max(0.01, y.sci));
      const cls = done ? (done.pioneer ? 'done pio' : 'done') : av ? (state.research === t.id ? 'av cur' : 'av') : 'lock';
      html += `<button class="tech tpx ${cls} t-${t.t}" ${av ? `onclick="state.research='${t.id}';coachMark('r');showResearch();refreshHUD()"` : ''}>${techThumb(t.id, 0, `<i class="ic">${iconFor(t.id)}</i>`)}<b>${esc(t.n)}</b><span>${t.proj ? 'projected ' : ''}${t.y}${done ? (done.pre ? ' · known' : ` · yours ${done.y}`) : av ? ` · ${turns} turn${turns === 1 ? '' : 's'}` : ' · needs ' + t.req.filter(r => !state.techs[r]).map(r => TECHS.find(x => x.id === r).n).join(', ')}</span><em>${esc(t.d)}</em></button>`; }
    html += '</div>'; }
  openPanel(html, 'wide');
}
function showCivics() {
  const t = state.year, cost = civicCost(t), sl = slots(t);
  let html = `<div class="kicker">Civics · ${t}</div><h2 class="title">Government & Policy</h2><div class="sub">♪ ${state.cul.toFixed(0)} culture · ${state.civics.length}/${sl} policy slots · adopting costs ${cost} culture</div>`;
  html += `<div class="sec">Active</div><div class="civics">${state.civics.map(id => { const c = CIVICS.find(x => x.id === id); return `<div class="civic on wo">${techThumb(id, t, `<i class="ic">${iconFor(id)}</i>`)}<b>${esc(c.n)}</b><em>${civEffText(c.eff)}</em><span>${esc(c.d)}</span><button onclick="dropCivic('${id}')">Repeal</button></div>`; }).join('') || '<i>No policies yet.</i>'}</div>`;
  const cultHTML = `<div class="sec">Cultural works</div><p class="note">Spend culture as often as you like; each repeat costs more.</p><div class="civics">${CULT.map(w => { const c = cultCost(w), k = (state.cult || {})[w.id] || 0; return `<div class="civic wo">${techThumb(w.id, t, `<i class="ic">${iconFor(w.id)}</i>`)}<b>${esc(w.n)}</b><em>${cultText(w)}</em><span>${esc(w.d)}${k ? ` Done ${k}×.` : ''}</span><button ${state.cul >= c ? '' : 'disabled'} onclick="doCult('${w.id}')">${c} ♪</button></div>`; }).join('')}</div>`;
  if (state.civics.length >= sl) html += cultHTML;
  html += `<div class="sec">Available policies</div><div class="civics">`;
  for (const c of CIVICS) { if (state.civics.includes(c.id)) continue; const unl = t >= c.y, grpTaken = c.grp && state.civics.some(id => CIVICS.find(x => x.id === id).grp === c.grp);
    const can = unl && !grpTaken && state.civics.length < sl && state.cul >= cost;
    html += `<div class="civic wo ${unl ? '' : 'lock'}">${techThumb(c.id, t, `<i class="ic">${iconFor(c.id)}</i>`)}<b>${esc(c.n)}${c.proj ? ' <small>(projected)</small>' : ''}</b><em>${civEffText(c.eff)}</em><span>${esc(c.d)}${unl ? '' : ` Unlocks ${c.y}.`}${grpTaken ? ' Conflicts with your current ' + c.grp + ' policy.' : ''}</span>${unl ? `<button ${can ? '' : 'disabled'} onclick="adoptCivic('${c.id}')">Adopt</button>` : ''}</div>`; }
  html += '</div>'; if (state.civics.length < sl) html += cultHTML;
  openPanel(html, 'wide');
}
// Culture keeps its worth after the policy slots are full: works that cost more each time you repeat them
const CULT = [
  { id: 'fair', n: "World's Fair", base: 2, eff: { e: 2, stab: 2 }, d: 'Trade, crowds and national pride.' },
  { id: 'academy', n: 'Endow an Academy', base: 2, eff: { sm: 0.03 }, d: 'Scholars, journals and prizes.' },
  { id: 'mission', n: 'Cultural Mission', base: 1.5, rel: 12, d: 'Artists and envoys tour every neighbouring power.' },
  { id: 'arts', n: 'Golden Age of the Arts', base: 3, leg: 0.6, d: 'Painters, composers and writers your nation is remembered for.' },
];
function cultCost(w) { return Math.round(civicCost(state.year) * w.base * (1 + 0.5 * ((state.cult || {})[w.id] || 0)) * diffOf().c); }
const cultLegacy = w => Math.max(3, Math.round(w.leg * rivalTurn(state.nat, state.year)));
function cultText(w) { return w.rel ? `+${w.rel} relations with every neighbour` : w.leg ? `+${cultLegacy(w)} legacy` : effText(w.eff); }
function cultDone() { return Object.values(state.cult || {}).reduce((a, b) => a + b, 0); }
function doCult(id) { const w = CULT.find(x => x.id === id), c = cultCost(w); if (state.cul < c) return; state.cul -= c;
  state.cult = state.cult || {}; state.cult[id] = (state.cult[id] || 0) + 1;
  if (w.eff) applyEff(w.eff); if (w.leg) state.score += cultLegacy(w); if (w.rel) for (const n of neighbourPids()) shiftRel(n.pid, w.rel);
  sfx('wonder'); toast(`♪ ${w.n} · ${cultText(w)}`); logMsg(`${w.n}: ${cultText(w)}.`); saveGame(); refreshHUD(); showCivics(); }
function civEffText(e) { const o = [], sg = v => (v > 0 ? '+' : '') + v; if (e.g) o.push(`${sg(e.g)}% econ/turn`); if (e.sci) o.push(`${sg(Math.round(e.sci * 100))}% science`); if (e.prod) o.push(`${sg(Math.round(e.prod * 100))}% production`);
  if (e.cul) o.push(`${sg(e.cul)} culture`); if (e.stab) o.push(`${sg(e.stab)} stability`); if (e.le) o.push(`${sg(e.le)} life exp./turn`); if (e.pop) o.push(`${sg(e.pop)}% pop/turn`); if (e.lit) o.push(`${sg(e.lit)} literacy/turn`); return o.join(' · '); }
function adoptCivic(id) { const cost = civicCost(state.year); if (state.cul < cost) return; state.cul -= cost; state.civics.push(id); logMsg(`Adopted ${CIVICS.find(c => c.id === id).n}.`); saveGame(); showCivics(); refreshHUD(); }
function dropCivic(id) { state.civics = state.civics.filter(x => x !== id); logMsg(`Repealed ${CIVICS.find(c => c.id === id).n}.`); saveGame(); showCivics(); refreshHUD(); }
function showBuild() { coachMark('b');
  const y = yields();
  let html = `<div class="kicker">Production · ${state.year}</div><h2 class="title">Wonders & Projects</h2><div class="sub">⚒ ${fmtP(state.prod)} stored · +${fmtP(y.prod)} per turn</div>
`;
  html += `<div class="sec">National Projects</div><div class="civics">`;
  for (const p of PROJECTS) { const c = projectCost(p); html += `<div class="civic wo">${techThumb(p.id, state.year, `<i class="ic">${iconFor(p.id)}</i>`)}<b>${esc(p.n)}</b><em>${esc(p.d)}</em><span>Completed ${state.projects[p.id] || 0}×${p.id === 'army' ? ` · army strength ${Math.round(state.army || 0)}` : ''}</span><button ${state.prod >= c ? '' : 'disabled'} onclick="buildProject('${p.id}')">Build · ${fmtP(c)} ⚒</button></div>`; }
  html += `</div><div class="sec">World Wonders</div><p class="note">Rivals finish wonders on their real completion dates. Build one first and it's yours, standing in your capital. Wonders from your own nation's history wait for you.</p><div class="civics">`;
  const list = WONDERS.filter(w => !state.wonders[w.id]).sort((a, b) => a.y - b.y);
  for (const w of list) { const av = wonderAvail(w), c = wonderCost(w), mine = w.by.some(x => state.nat.codes.includes(x));
    html += `<div class="civic wo ${av ? '' : 'lock'}"><canvas class="wpic" data-w="${w.id}" data-y="${w.y}" width="264" height="176" aria-hidden="true"></canvas><b>★ ${esc(w.n)}</b><em>${bonusText(w.b)}</em><span>${esc(w.d)} ${mine ? 'Part of your history.' : `Rivals finish it in ${w.y}${w.proj ? ' (projected)' : ''}.`}${w.tech && !state.techs[w.tech] ? ` Needs ${TECHS.find(t => t.id === w.tech).n}.` : ''}</span>
    ${av ? `<button ${state.prod >= c ? '' : 'disabled'} onclick="buildWonder('${w.id}')">Build · ${fmtP(c)} ⚒</button>` : ''}</div>`; }
  { const L = lineOptions(); html += `</div><div class="sec">Railways, motorways & air routes</div><p class="note">Lay your own lines between your cities, or open air routes from them to big cities anywhere. Each adds production like the real network, and trains, traffic and airliners run on it.${networkBonus(state.year) >= 0.12 - 1e-9 ? ' <b>Your network already adds the most it can (+12%)</b>, so new lines now only add to the map.' : ''}</p><div class="civics">`;
    html += L.length ? L.map(o => { const c = lineCost(o.kind, o.A, o.B); return `<div class="civic"><b>${NET_ICON[o.kind]} ${LINE_KIND[o.kind].n}: ${esc(o.A.n)}–${esc(o.B.n)}</b><em>+${(NET_PROD[o.kind] * 100).toFixed(2)}% production</em><span>${Math.round(o.d)} tiles${o.abroad ? ' · international' : ''} · links ${fmtN(cityPop(o.A, state.year) * 1000)} and ${fmtN(cityPop(o.B, state.year) * 1000)} people</span><button ${state.prod >= c ? '' : 'disabled'} onclick="buildLine('${o.kind}','${o.A.n.replace(/'/g, "\\'")}','${o.B.n.replace(/'/g, "\\'")}')">Build · ${fmtP(c)} ⚒</button></div>`; }).join('')
      : `<p class="note">${state.techs.railway ? 'Your main cities are already linked.' : 'Discover the railway to lay lines.'}</p>`;
    html += (state.customNet || []).length ? `<p class="note">Built so far: ${state.customNet.map(c => NET_ICON[c.kind] + ' ' + esc(c.a) + '–' + esc(c.b) + ' (' + c.y + ')').join(' · ')}</p>` : ''; }
  html += `</div><div class="sec">City Works</div><p class="note">Build parks, universities, stations, stadiums and skylines in individual cities — open a city to build there.</p><div class="list"><button onclick="showCities()">🏙 Choose a city<span>${worksBuilt()} works built</span></button>`;
  const owned = WONDERS.filter(w => state.wonders[w.id]);
  html += `</div><div class="sec">Completed wonders</div><div class="list">${owned.map(w => `<button class="wob" onclick="showWonder(WONDERS[${WONDERS.indexOf(w)}])"><canvas class="wpic" data-w="${w.id}" data-y="${state.year}" width="168" height="104" aria-hidden="true"></canvas>★ ${esc(w.n)}<span>${state.wonders[w.id].who === 'player' ? 'yours' : 'rival'} · ${state.wonders[w.id].y}</span></button>`).join('') || '<i>None yet</i>'}</div>`;
  openPanel(html, 'wide');
}
// ---------- lay your own railways and motorways between your cities ----------
const LINE_KIND = { rail: { tech: 'railway', n: 'Railway', k: 0.6 }, motorway: { tech: 'assembly', n: 'Motorway', k: 0.8 }, hsr: { tech: 'pc', n: 'High-speed line', k: 1.2 }, air: { tech: 'flight', n: 'Air route', k: 0.3 } };
function lineCost(kind, A, B) { const hexes = Math.hypot(A.x - B.x, A.y - B.y) / HW; return plainProd() * diffOf().c * LINE_KIND[kind].k * (1 + hexes * (kind === 'air' ? 0.015 : 0.12)); }
function lineOptions() {
  const t = state.year, cs = playerCities(t).filter(c => cityPop(c, t) >= 20).slice(0, 16), have = new Set(allRoutes().filter(r => netOn(r, t)).map(r => r.kind + ':' + [r.a, r.b].sort().join('|'))), out = [];
  for (const kind of Object.keys(LINE_KIND)) { if (!state.techs[LINE_KIND[kind].tech]) continue;
    if (kind === 'air') { // an airline: from one of your big cities to any big city, at home or abroad
      const mine = cs.filter(c => cityPop(c, t) >= 100).slice(0, 8), dest = CITIES.filter(c => cityPop(c, t) >= 300),
        range = t >= 1958 || state.techs.jet && t >= 1952 ? 999 : t >= 1946 || state.techs.jet ? 110 : t >= 1935 ? 40 : 14; // tiles of about 60 km: early airliners hopped, the Atlantic waited for the DC-4 and Constellation
      for (const A of mine) for (const B of dest) { if (A === B) continue; const d = Math.hypot(A.x - B.x, A.y - B.y) / HW; if (d < 5 || d > range || have.has('air:' + [A.n, B.n].sort().join('|')) || out.some(o => o.kind === 'air' && o.A === B && o.B === A)) continue;
        out.push({ kind, A, B, d, v: Math.sqrt(cityPop(A, t) * cityPop(B, t)) * (1 + d / 120) / 40, abroad: !cs.includes(B) }); }
      continue; }
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const A = cs[i], B = cs[j], d = Math.hypot(A.x - B.x, A.y - B.y) / HW;
      if (d > 16 || d < 1.5 || have.has(kind + ':' + [A.n, B.n].sort().join('|'))) continue; if (kind === 'hsr' && (cityPop(A, t) < 500 || cityPop(B, t) < 500)) continue;
      out.push({ kind, A, B, d, v: Math.sqrt(cityPop(A, t) * cityPop(B, t)) / (d + 2) }); } }
  const best = {}; out.sort((a, b) => b.v - a.v); return out.filter(o => { best[o.kind] = (best[o.kind] || 0) + 1; return best[o.kind] <= 3; });
}
function buildLine(kind, a, b) { const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b), c = lineCost(kind, A, B); if (!A || !B || state.prod < c) return;
  state.prod -= c; (state.customNet = state.customNet || []).push({ a, b, kind, y: state.year }); netCache = null; sfx('wonder');
  mark(state.year, 'pol', `${LINE_KIND[kind].n} ${a}–${b}`); logMsg(`${NET_ICON[kind]} You built the ${LINE_KIND[kind].n.toLowerCase()} ${esc(a)}–${esc(b)}.`); toast(`${NET_ICON[kind]} ${LINE_KIND[kind].n} ${esc(a)}–${esc(b)} opens`);
  saveGame(); refreshHUD(); if (typeof draw === 'function') draw(); showBuild(); }
// the finished wonder is shown in all its glory for a few seconds; it never blocks a tap
function wonderSplash(w) { document.querySelectorAll('.wsplash').forEach(n => n.remove()); const d = document.createElement('div'); d.className = 'wsplash'; d.setAttribute('role', 'status'); d.innerHTML = `<canvas class="wpic" data-w="${w.id}" data-y="${state.year}" width="1080" height="540"></canvas><div class="ws-t"><span>${state.year} · World Wonder completed</span><b>${esc(w.n)}</b></div>`; const show = () => { if (d.isConnected) return; document.body.appendChild(d); setTimeout(() => d.classList.add('go'), 4600); setTimeout(() => d.remove(), 5400); }; if (window.wonderReady) { window.wonderReady(w.id, state.year).then(show, show); setTimeout(show, 1500); } else show(); }
function buildWonder(id) { const w = WONDERS.find(x => x.id === id), c = wonderCost(w); if (state.prod < c) return; state.prod -= c; const cap = capital();
  state.wonders[id] = { who: 'player', y: state.year, wx: cap ? cap.x + R * 0.9 : w.x, wy: cap ? cap.y - R * 0.6 : w.yy };
  sfx('wonder'); mark(state.year, 'won', w.n + (state.year < w.y ? ` (${w.y - state.year} years early)` : ''));
  wonderSplash(w); toast(`★ You completed ${w.n}!`); logMsg(`Completed ${theN(w.n)}${state.year < w.y ? `, ${w.y - state.year} years ahead of history` : ''}.`); saveGame(); showBuild(); refreshHUD(); draw(); }
function buildProject(id) { const p = PROJECTS.find(x => x.id === id), c = projectCost(p); if (state.prod < c) return; state.prod -= c; state.projects[id] = (state.projects[id] || 0) + 1;
  if (p.eff.ready) { state.ready = 1; state.army = (state.army || 0) + 0.3 * basePow(yields().st.gdp); } else applyEff(p.eff); toast(`⚒ ${p.n} complete`); logMsg(`Completed ${p.n}.`); saveGame(); showBuild(); refreshHUD(); }
// ---------- city works (built from a city's 3D view) ----------
const fmtPop = k => fmtN(k * 1000);
function worksBuilt() { let n = 0; for (const k in state.works) n += Object.keys(state.works[k]).length; return n; }
function workCost(w) { return w.cost * plainProd() * diffOf().c * (1 + 0.12 * worksBuilt()); }
function workStatus(c, w) {
  const built = state.works[c.n] && state.works[c.n][w.id]; if (built) return { built };
  if (w.tech && !state.techs[w.tech]) return { lock: 'Needs ' + TECHS.find(t => t.id === w.tech).n };
  if (w.minY && state.year < w.minY) return { lock: 'From ' + w.minY };
  if (w.maxY && state.year > w.maxY) return { lock: 'Out of its time' };
  if (w.minPop && cityPop(c, state.year) < w.minPop) return { lock: 'City too small' };
  if (w.coastal && !(c.d || []).some(d => d[0] === 'PORT')) return { lock: 'Needs a harbour city' };
  return { ok: true, cost: workCost(w) };
}
function buildWork(name, id) { const c = CITIES.find(x => x.n === name), w = WORKS.find(x => x.id === id); if (!c || !w || !state) return false;
  const s = workStatus(c, w); if (!s.ok || state.prod < s.cost) return false;
  state.prod -= s.cost; (state.works[c.n] = state.works[c.n] || {})[w.id] = state.year; applyEff(w.eff);
  toast(`🏗 ${w.n} built in ${cityName(c, state.year)}`); logMsg(`Built ${w.n} in ${cityName(c, state.year)}.`); saveGame(); refreshHUD(); return true; }
function showCities() {
  const cs = playerCities(state.year);
  let html = `<div class="kicker">Your cities · ${state.year}</div><h2 class="title">City Works</h2><div class="sub">⚒ ${fmtP(state.prod)} stored</div><p class="note">Open one of your cities to see it in 3D and build there. Works pay off in yields <i>and</i> change how the city looks.</p><div class="list">`;
  for (const c of cs.slice(0, 40)) { const n = state.works[c.n] ? Object.keys(state.works[c.n]).length : 0;
    html += `<button onclick="closePanel&&closePanel();CityView.open(CITIES.find(x=>x.n===${JSON.stringify(c.n).replace(/"/g, '&quot;')}),state.year)"><b class="tw">${window.townTag && window.HAS_GL !== false ? townTag(c, state.year) : '🏙 '}${esc(cityName(c, state.year))}</b><span>${fmtPop(cityPop(c, state.year))}${n ? ' · ' + n + ' works' : ''}</span></button>`; }
  openPanel(html + '</div>');
}
function showNation() {
  const y = yields(), lead = techLead(state.year), st = y.st, H = state.hist;
  const ranks = rankings();
  let html = `<div class="kicker">${state.year} · ${esc(state.nat.n)}</div><h2 class="title own" style="--pc:${POLITY_COLORS[state.nat.codes[0]]}">${typeof flagTag === 'function' ? natFlag(state.nat, state.year) : ''}${esc(eraName(state.nat.codes[0], state.year))}</h2>
  ${statBlock([[fmtN(st.pop), 'People'], [fmt$(st.gdp), 'GDP'], [fmtPc(st.gdppc), 'Per person'], [st.le.toFixed(1), 'Life exp.'], [st.lit.toFixed(0) + '%', 'Literacy'], [state.stab.toFixed(0), 'Stability']])}
  <div class="sub">Compared with real history: economy <b class="${state.mE >= 1 ? 'up' : 'down'}">${state.mE >= 1 ? '+' : ''}${((state.mE - 1) * 100).toFixed(1)}%</b> · population <b class="${state.mP >= 1 ? 'up' : 'down'}">${state.mP >= 1 ? '+' : ''}${((state.mP - 1) * 100).toFixed(1)}%</b> · life expectancy <b class="${state.dLE >= 0 ? 'up' : 'down'}">${state.dLE >= 0 ? '+' : ''}${state.dLE.toFixed(1)} yrs</b></div>
  ${(() => { const r = rulerLine(state.nat.codes[0], state.year); return r ? `<div class="sub">In real history, ${state.year}: <b>${esc(r)}</b></div>` : ''; })()}
  ${state.gpDone && Object.keys(state.gpDone).length ? `<div class="sub">Great people: ${Object.keys(state.gpDone).map(id => { const p = GREAT.find(x => x.id === id); return p ? GREAT_KIND[p.k].i + ' ' + esc(p.n) : ''; }).join(' · ')}</div>` : ''}
  <div class="sub">Technologies ahead of history: <b>${lead.ahead}</b> · more than 25 years behind: <b>${lead.lag}</b> · active districts in your cities: <b>${y.d.n}</b></div>`;
  { const NW = ownedNetwork(); if (NW.length) { const c = k => NW.filter(r => r.kind === k).length, nb = Math.min(0.12, NW.reduce((a, r) => a + NET_PROD[r.kind], 0));
    const rawNB = NW.reduce((a, r) => a + NET_PROD[r.kind], 0); html += `<div class="sec">Transport network · +${(nb * 100).toFixed(1)}% production${rawNB > nb + 1e-9 ? ' (the most a network can add)' : ''}</div>`;
    html += `<div class="res">${[['rail', 'Railways'], ['hsr', 'High-speed lines'], ['motorway', 'Motorways'], ['road', 'Highways'], ['trail', 'Old roads & trails'], ['air', 'Air routes'], ['jet', 'Jet routes']].filter(([k]) => c(k)).map(([k, n]) => `<div><i>${NET_ICON[k]}</i><b>${c(k)} ${n.toLowerCase()}</b><span>+${(c(k) * NET_PROD[k] * 100).toFixed(2)}%${NW.some(r => r.kind === k && netOpen(r) < r.y0) ? ' · some opened early' : ''}</span></div>`).join('')}</div>`; } }
  { const R = ownedResources(); if (R.length) html += `<div class="sec">Resources in your territory · +${(Math.min(0.2, R.reduce((a, r) => a + r.prod, 0)) * 100).toFixed(1)}% production</div><div class="res">${R.map(r => `<div><i>${RES_KIND[r.kind][0]}</i><b>${esc(r.name)}</b><span>${r.n} tile${r.n > 1 ? 's' : ''} · +${(r.prod * 100).toFixed(1)}%${r.y1 ? ' · until ' + r.y1 : ''}</span></div>`).join('')}</div>`; }
  if (H.length > 1) { const yrs = H.map(h => h.y); html += `<div class="sec">GDP: your timeline <span class="k1">━</span> vs real history <span class="k2">┅</span></div>${spark([H.map(h => h.gdp), H.map(h => h.rgdp)], yrs, null, { log: true })}`; }
  html += `<div class="sec">Paths to victory in 2060</div>${victoryHTML()}`;
  html += `<div class="sec">Ambitions · +${ambPts()} legacy each, your nation's own +${ambPts(1)}</div>${ambitionsHTML()}`;
  if ((state.marks || []).length) html += `<div class="sec">Your chronicle so far</div>${chronicleSVG(state.marks, state.nat.start, Math.max(state.year, state.nat.start + 40))}`;
  html += `<div class="sec">Legacy ranking</div><div class="list">${ranks.slice(0, 13).map((r, k) => `<div class="rk ${r.me ? 'me' : ''}"><span><i>${k + 1}</i>${natFlag(r.nat, state.year)}${esc(r.n)}</span><span>${r.s.toFixed(0)}</span></div>`).join('')}</div>
  <div class="sec">Chronicle</div><div class="log">${state.log.slice(0, 25).join('<br>')}</div>`;
  openPanel(html);
}
// targets scale with how long the nation's game is (Britain plays 73 turns, Indonesia 24)
const gameLen = () => (2060 - state.nat.start) / 360, sciAhead = () => Math.max(4, Math.round(25 * gameLen())), culWorks = () => Math.max(6, Math.round(20 * gameLen()));
function victories() { const SCI_AHEAD = sciAhead(), CUL_WORKS = culWorks(); const got = TECHS.filter(t => state.techs[t.id]).length, pio = Object.values(state.techs).filter(x => x.pioneer).length, cw = ownWonders().length + cultDone();
  return { sci: { ok: got === TECHS.length && pio >= SCI_AHEAD, t: `${got}/${TECHS.length} technologies · ${Math.min(pio, SCI_AHEAD)}/${SCI_AHEAD} before history` }, cul: { ok: cw >= CUL_WORKS, t: `${Math.min(cw, CUL_WORKS)}/${CUL_WORKS} wonders and cultural works` } }; }
function victoryHTML() { const V = victories(), me = yields().st.gdp, rk = rankings().findIndex(r => r.me) + 1, bigger = NATIONS.filter(n => n.id !== state.nat.id && state.year >= n.start && rivalReal(n, state.year).gdp > me).length;
  return `<div class="amb">${[['Economic', !bigger, bigger ? `${bigger} ${bigger > 1 ? 'economies are' : 'economy is'} larger than yours` : 'the largest economy in the world'], ['Science', V.sci.ok, V.sci.t], ['Culture', V.cul.ok, V.cul.t], ['Legacy', rk === 1, `#${rk} in legacy; finish first`]].map(([n, ok, t]) => `<div class="${ok ? 'ok' : 'open'}"><i>${ok ? '✓' : '○'}</i><b>${n}</b><span>${t}</span></div>`).join('')}</div>`; }
function rankings() { const r = NATIONS.filter(n => n.id !== state.nat.id).map(n => ({ n: n.n, s: state.rivals[n.id] || 0, nat: n })); r.push({ n: state.nat.n + ' (you)', s: state.score, me: 1, nat: state.nat }); return r.sort((a, b) => b.s - a.s); }
function campaignAdvice() {
  const o = [], y = yields(), lead = techLead(state.year);
  if (!state.research) o.push('Choose something to research — science is piling up unused.');
  if (state.stab < 35) o.push('Stability is dangerously low. Festivals, suffrage or social insurance would calm the streets.');
  if (state.civics.length < slots(state.year) && state.cul >= civicCost(state.year)) o.push('A policy slot is free and we can afford a new civic.');
  if (lead.lag > 2) o.push(`We are badly behind on ${lead.lag} technologies the world has had for 25+ years.`);
  const w = WONDERS.filter(wonderAvail).find(w => state.prod >= wonderCost(w)); if (w) o.push(`We could complete ${theN(w.n)} right now.`);
  const soon = WONDERS.filter(w => wonderAvail(w) && !w.by.some(c => state.nat.codes.includes(c)) && w.y - state.year <= 15)[0]; if (soon) o.push(`Rivals will finish ${theN(soon.n)} by ${soon.y}.`);
  { const prize = neighbourPids().map(n => { const wp = warPlan(n.pid), rs = regionSites(regionOf(n.pid, wp.n, effSet())); return { n, wp, rs, v: rs.reduce((a, r) => a + r.prod, 0) }; }).filter(x => x.v > 0 && x.wp.p >= 0.55 && !(state.allies || []).includes(x.n.pid)).sort((a, b) => b.v - a.v)[0];
    if (prize && !state.warCD) o.push(`${pdisplay(prize.n.pid, state.year)} holds ${siteThe(prize.rs[0].name)} on our border. A war we would likely win (${Math.round(prize.wp.p * 100)}%) could add +${(prize.v * 100).toFixed(1)}% production.`); }
  const threat = neighbourPids().find(n => polPower(n.pid) > myPower() * 1.5 && rel(n.pid) < 30); if (threat) o.push(`${pdisplay(threat.pid, state.year)} is far stronger than us and hostile. Raise an army or seek allies.`);
  if (!o.length) o.push('The realm is in good order. Keep pushing research ahead of history.');
  return o;
}

// ===================== END GAME =====================
// the final mark as a medal in a laurel wreath: gold with rays for the best, then silver, bronze, iron and stone
function gradeMedal(g) {
  const C = { S: ['#fffbe2', '#f8dc80', '#c08a2a', '#4f320a'], A: ['#fff3c9', '#e8c35a', '#a87424', '#4c300c'], B: ['#ffffff', '#d3dae2', '#7f8b9a', '#2a3440'], C: ['#ffe6cb', '#d99c64', '#8c5226', '#3d200c'], D: ['#e6e9ed', '#a3abb5', '#59616c', '#1d232b'], F: ['#d9d2c6', '#9a9285', '#5a544a', '#26231e'] }[g];
  const W = { S: 'Legendary', A: 'Glorious', B: 'Distinguished', C: 'Honourable', D: 'Modest', F: 'Faded' }[g], cx = 130, cy = 92, f = v => v.toFixed(1); let L = '', rays = '';
  for (const s of [1, -1]) for (let k = 0; k < 11; k++) { const th = Math.PI / 2 + s * (.20 + k * .232), x = cx + Math.cos(th) * 64, y = cy + Math.sin(th) * 64, d = (th + s * Math.PI / 2) * 180 / Math.PI, z = 1.06 - k * .034; for (const q of k === 10 ? [0] : [-1, 1]) L += `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(d + q * 34)}) scale(${f(z)} ${f(z * (q || s))})" d="M0 0C5-6.500 13-8.500 23-5.500 17 1.500 8 4 0 0Z" fill="url(#gmL)" stroke="${C[3]}" stroke-opacity=".55" stroke-width=".8"/><path transform="translate(${f(x)} ${f(y)}) rotate(${f(d + q * 34)}) scale(${f(z)} ${f(z * (q || s))})" d="M1 0C8-1.500 14-3 20-5" fill="none" stroke="${C[3]}" stroke-opacity=".38" stroke-width=".8"/>`; }
  if (g === 'S' || g === 'A') for (let k = 0; k < 36; k++) { const a = k / 36 * 6.2832, r1 = g === 'S' ? (k % 2 ? 104 : 122) : (k % 2 ? 94 : 106), w = .034; rays += `<path d="M${f(cx + Math.cos(a - w) * 50)} ${f(cy + Math.sin(a - w) * 50)}L${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)}L${f(cx + Math.cos(a + w) * 50)} ${f(cy + Math.sin(a + w) * 50)}Z"/>`; }
  const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-8 2.300-2.500 8.200-2.300 3.600 1.500 5.200 7.300 0 4-5.200 7.300-3.600 1.500-8.200-2.300-2.300-2.500Z" fill="url(#gmL)" stroke="${C[3]}" stroke-width=".7"/>`;
  return `<svg class="gmedal" viewBox="0 0 260 196" role="img" aria-label="Grade ${g}: ${W}"><defs><linearGradient id="gmL" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${C[0]}"/><stop offset=".45" stop-color="${C[1]}"/><stop offset="1" stop-color="${C[2]}"/></linearGradient><linearGradient id="gmR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C[0]}"/><stop offset=".5" stop-color="${C[2]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient><radialGradient id="gmD" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="${C[0]}"/><stop offset=".42" stop-color="${C[1]}"/><stop offset="1" stop-color="${C[2]}"/></radialGradient><radialGradient id="gmY" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="122"><stop offset=".40" stop-color="${C[1]}" stop-opacity=".55"/><stop offset="1" stop-color="${C[1]}" stop-opacity="0"/></radialGradient><linearGradient id="gmB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c2f33"/><stop offset=".5" stop-color="#7a2026"/><stop offset="1" stop-color="#551318"/></linearGradient></defs>
    <g fill="url(#gmY)">${rays}</g><path d="M${f(cx - 60)} ${cy - 24}A64 64 0 0 0 ${cx} ${cy + 64}A64 64 0 0 0 ${f(cx + 60)} ${cy - 24}" fill="none" stroke="${C[2]}" stroke-width="2.200"/>${L}
    <circle cx="${cx}" cy="${cy + 2}" r="46" fill="#000" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="45" fill="url(#gmR)" stroke="${C[3]}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="38.500" fill="url(#gmD)" stroke="${C[3]}" stroke-opacity=".6" stroke-width="1"/>${Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.2832; return `<circle cx="${f(cx + 41.8 * Math.cos(a))}" cy="${f(cy + 41.8 * Math.sin(a))}" r="1.150" fill="${C[0]}" stroke="${C[3]}" stroke-opacity=".35" stroke-width=".4"/>`; }).join('')}
    <g text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="800" font-size="58"><text x="${cx}" y="${cy + 21.6}" fill="#fff" opacity=".55">${g}</text><text x="${cx}" y="${cy + 20}" fill="${C[3]}">${g}</text></g>${g === 'S' ? star(cx, 15, 1.25) + star(cx - 24, 21, .9) + star(cx + 24, 21, .9) : g === 'A' ? star(cx, 18, 1.1) : ''}
    <path d="M44 160L22 160 32 170.500 22 181 56 181ZM216 160L238 160 228 170.500 238 181 204 181Z" fill="#3f0d11" stroke="${C[2]}" stroke-width=".8"/><path d="M44 153Q130 167 216 153L216 175Q130 189 44 175Z" fill="url(#gmB)" stroke="url(#gmR)" stroke-width="1.400"/><path id="gmP" d="M44 169.500Q130 183.500 216 169.500" fill="none"/><text font-family="Cinzel,Georgia,serif" font-weight="700" font-size="14" letter-spacing="1.6" fill="#ffe9b8" text-anchor="middle"><textPath href="#gmP" startOffset="50%">${W.toUpperCase()}</textPath></text></svg>`;
}
function endGame() {
  state.over = true; saveGame();
  const y = yields(), ranks = rankings(), myRank = ranks.findIndex(r => r.me) + 1;
  const gdps = NATIONS.filter(n => n.id !== state.nat.id).map(n => [n.n, rivalReal(n, 2060).gdp]); const econWin = gdps.every(g => y.st.gdp > g[1]);
  const V = victories(); const sciWin = V.sci.ok, culWin = V.cul.ok; const legWin = myRank === 1;
  const vs = ((state.score / Math.max(1, state.base) - 1) * 100);
  const gk = Math.sqrt(gameLen()), grade = vs >= 100 * gk ? 'S' : vs >= 60 * gk ? 'A' : vs >= 30 * gk ? 'B' : vs >= 5 * gk ? 'C' : vs >= -15 ? 'D' : 'F';
  const H = state.hist, yrs = H.map(h => h.y);
  $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card end pic">${sceneFor('net', 'neon', 2060, state.nat.id)}<div class="kicker">2060 · The End of the Timeline</div><h2>${esc(state.nat.n)}</h2><div class="sub">${diffOf().n}</div>
  <div class="grade">${gradeMedal(grade)}</div><p class="ctr">Legacy <b>${state.score.toFixed(0)}</b> vs. historical baseline <b>${state.base.toFixed(0)}</b> (${vs >= 0 ? '+' : ''}${vs.toFixed(1)}%). Rank <b>#${myRank}</b> of ${ranks.length}.</p>
  <div class="vics">${[['Economic', econWin, 'Largest GDP of all nations in 2060', 'coins'], ['Science', sciWin, `Every technology researched, ${sciAhead()} of them before history`, 'flask'], ['Culture', culWin, `${culWorks()} wonders and cultural works`, 'lyre'], ['Legacy', legWin, 'Highest legacy score', 'cup']].map(([n, ok, d, ic]) => `<div class="vic ${ok ? 'ok' : ''}"><i>${icon(ic)}</i><b>${n}${ok ? ' victory' : ''}</b><span>${d}</span></div>`).join('')}</div>
  <div class="sec">GDP — your timeline vs real history</div>${spark([H.map(h => h.gdp), H.map(h => h.rgdp)], yrs, null, { log: true })}
  <div class="sec">Ambitions</div>${ambitionsHTML()}
  <div class="sec">Your chronicle</div>${chronicleSVG(state.marks || [], state.nat.start, 2060)}
  <div class="sec">Final standings</div><div class="list">${ranks.map((r, k) => `<div class="rk ${r.me ? 'me' : ''}"><span><i>${k + 1}</i>${natFlag(r.nat, state.year)}${esc(r.n)}</span><span>${r.s.toFixed(0)}</span></div>`).join('')}</div>
  <div class="row"><button class="btn gold" onclick="$('#modal').className='modal';enterExplore(2060)">Explore the 2060 map</button><button class="btn" onclick="showStart()">New game</button></div></div>`;
}

// ===================== MODES & HUD =====================
let mode = 'start', playTimer = null;
let toastBuf = [], toastT = 0;
// messages raised in the same moment (three discoveries at the end of a turn) share one card
let turnBuf = null; // while a turn resolves, its news is gathered into one report card
function toast(m) { if (turnBuf) { turnBuf.push(m); return; } toastBuf.push(m); clearTimeout(toastT); toastT = setTimeout(flushToasts, 40); }
function groupNews(ms) { // discoveries merge into one line; everything else keeps its own line
  const disc = ms.filter(m => /^⚗/.test(m)), rest = ms.filter(m => !/^⚗/.test(m)), out = [];
  if (disc.length === 1) out.push(disc[0]); else if (disc.length) out.push(`⚗ <b>${disc.length} discoveries</b>: ` + disc.map(m => m.replace(/^⚗\s*/, '').replace(/ discovered.*$/, '') + (/Pioneer/.test(m) ? ' ★' : '')).join(' · '));
  return out.concat(rest); }
function turnReport(t0, t1, before, msgs) {
  const now = yields(t1).st, d = (a, b) => b && a ? (a / b - 1) * 100 : 0, sg = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
  const cells = [['GDP', fmt$(now.gdp), sg(d(now.gdp, before.gdp)) + '%', now.gdp >= before.gdp],
    ['People', fmtN(now.pop), sg(d(now.pop, before.pop)) + '%', now.pop >= before.pop],
    ['Legacy', Math.round(state.score).toLocaleString('en-US'), '+' + Math.round(state.score - before.score), true],
    ['Stability', Math.round(state.stab), sg(state.stab - before.stab), state.stab >= before.stab - 0.05]];
  const found = typeof foundArt === 'function' ? foundArt(msgs) : '', news = groupNews(found ? msgs.filter(m => !/^⚗/.test(m)) : msgs), shown = news.slice(0, found ? 3 : 4);
  const box = $('#toasts'); while (box.children.length) box.firstChild.remove();
  const el = document.createElement('div'); el.className = 'toast report'; el.setAttribute('role', 'status'); el.title = 'Click to dismiss';
  el.innerHTML = `<div class="rp-h"><b>${t0} → ${t1}</b><span>Turn report</span></div><div class="rp-s">${cells.map(([k, v, dv, up]) => `<div><em>${k}</em><b>${v}</b><i class="${up ? 'up' : 'dn'}">${dv}</i></div>`).join('')}</div>${found}${shown.length ? `<div class="rp-n">${shown.map(m => `<p>${m}</p>`).join('')}${news.length > shown.length ? `<p class="more">+${news.length - shown.length} more in the log</p>` : ''}</div>` : ''}`;
  el.onclick = () => { el.classList.add('out'); setTimeout(() => el.remove(), 500); };
  box.appendChild(el); const life = 5200 + 900 * shown.length + (found ? 1400 : 0); setTimeout(() => el.classList.add('out'), life); setTimeout(() => el.remove(), life + 600); }
function flushToasts() {
  const ms = toastBuf; toastBuf = []; if (!ms.length) return;
  const box = $('#toasts'); while (box.children.length > 1) box.firstChild.remove();
  const el = document.createElement('div'); el.className = 'toast' + (ms.length > 1 ? ' multi' : '');
  if (ms.length > 1) { const g = groupNews(ms); el.innerHTML = g.slice(0, 5).join('<br>') + (g.length > 5 ? `<br><span class="tk">+${g.length - 5} more in the log</span>` : ''); }
  else el.innerHTML = ms[0];
  box.appendChild(el); const life = 3600 + 900 * (ms.length - 1); setTimeout(() => el.classList.add('out'), life); setTimeout(() => el.remove(), life + 600); }
function setLens(l) { view.lens = l; baseKey = ''; document.querySelectorAll('.lens').forEach(b => b.classList.toggle('on', b.dataset.l === l)); $('#legend').dataset.k = ''; draw(); }
function buildLensBar() { $('#lenses').innerHTML = Object.entries(LENSES).map(([k, v]) => `<button class="lens ${k === view.lens ? 'on' : ''}" data-l="${k}" onclick="setLens('${k}')">${v.n}</button>`).join(''); }
function setYear(t) { view.year = t; baseKey = baseKey; $('#yearbig').textContent = Math.round(t); $('#yearsub').textContent = yearSub(t); draw(); }
// the headline under the year: a recent event for the nation you are looking at (yours in a campaign, else whoever holds the middle of the view), then a world event, then any
function viewCodes(t) { if (mode === 'campaign' && state && state.nat) return new Set(state.nat.codes);
  const c = window.V3 && V3.active && V3.center ? V3.center : [cam.x, cam.y], h = pickHex(c[0], c[1]); if (h < 0) return new Set();
  const code = pcode(polAt(snapIndex(t), h)), nat = NATIONS.find(n => n.codes.includes(code)); return new Set(nat ? nat.codes : code ? [code] : []); }
function yearSub(t) { if (t > 2025) return 'projected';
  const codes = viewCodes(t), recent = EVENTS.filter(e => e.y <= t && t - e.y < 8 && !e.proj);
  const score = e => { if (e.who === 'all') return 1; const w = Array.isArray(e.who) ? e.who : [e.who]; return w.some(c => codes.has(c)) ? (w.length <= 6 ? 3 : 2) : 0; };
  const e = recent.filter(e => score(e) > 0).sort((a, b) => score(b) - score(a) || b.y - a.y)[0]; window._subEvent = e || null; const yb = document.getElementById('yearbox'); if (yb) yb.classList.toggle('ev', !!e); return e ? e.t : ''; }
// tap the headline: what that event was and what really happened
function showSubEvent() { const e = window._subEvent; if (!e) return; const real = (e.c || []).find(c => c.h), others = (e.c || []).filter(c => !c.h);
  const who = e.who === 'all' ? 'The whole world' : (Array.isArray(e.who) ? e.who : [e.who]).map(c => { const n = NATIONS.find(n => n.codes.includes(c)); return n ? n.n : eraName(c, e.y); }).join(', ');
  openPanel(`<div class="kicker">${e.y} · ${esc(who)}</div><h2 class="title">${esc(e.t)}</h2><p>${esc(e.x || '')}</p>${real ? `<div class="sec">What happened</div><p>★ ${esc(real.t)}</p>` : ''}${others.length ? `<div class="sec">The other road</div><p>${others.map(c => esc(c.t)).join(' · ')}</p>` : ''}<p class="note">${mode === 'campaign' ? 'In your campaign this choice is yours when the moment comes.' : 'Start a campaign to make this choice yourself.'}</p>`); } // nothing about the place in view: no headline, rather than someone else's
let ticksKey = '';
function drawTicks() { const box = $('#ticks'); if (!box) return; const codes = viewCodes(view.year), key = [...codes].join(','); if (key === ticksKey) return; ticksKey = key; // events of the nation in view, as marks on the timeline
  const evs = EVENTS.map((e, k) => [e, k]).filter(([e]) => !e.proj && (e.who === 'all' || (Array.isArray(e.who) ? e.who : [e.who]).some(c => codes.has(c))));
  box.innerHTML = evs.map(([e, k]) => `<i class="${e.who === 'all' ? 'w' : ''}" style="left:${((e.y - 1700) / 360 * 100).toFixed(2)}%" title="${e.y} · ${esc(e.t)}" onclick="jumpEvent(${k})"></i>`).join(''); }
// explore: fly to a nation's largest city in the year on screen; the headline, timeline marks and story playback then follow it
function fillFlyTo() { const el = $('#flyto'); if (!el || el.options.length > 1) return; el.innerHTML = '<option value="">Fly to…</option>' + NATIONS.map(n => `<option value="${n.id}">${esc(n.n)}</option>`).join(''); }
function flyToNation(id) { const nat = NATIONS.find(n => n.id === id); if (!nat) return; const t = Math.round(view.year), hs = new Set(nationHexesC(nat, Math.max(t, nat.start)));
  const c = CITIES.filter(c => hs.has(c.h)).sort((a, b) => cityPop(b, t) - cityPop(a, t))[0]; if (!c) { toast(`${nat.n} does not exist in ${t}`); return; }
  if (window.V3 && V3.active) V3.glide(c.x, c.y, 3800, 1600); else { cam.x = c.x; cam.y = c.y; cam.s = Math.max(cam.s, 0.22); clampCam(); draw(); }
  ticksKey = ''; setTimeout(() => { $('#yearsub').textContent = yearSub(view.year); drawTicks(); }, 1800); }
setTimeout(fillFlyTo, 0);
function jumpEvent(k) { const e = EVENTS[k]; if (!e) return; if (playTimer) togglePlay(); $('#slider').value = e.y; setYear(e.y); window._subEvent = e; showSubEvent(); }
setInterval(() => { try { if (mode !== 'campaign') { const el = $('#yearsub'), v = yearSub(view.year); if (el && el.textContent !== v) el.textContent = v; drawTicks(); } } catch (e) {} }, 1500); // follows the camera
function enterExplore(t) {
  mode = 'explore'; state = null; rebuildOverride();
  view.player = null; view.playerHexSet = null; view.playerHexes = null; view.highlight = null;
  $('#start').className = 'overlay'; $('#hud-c').style.display = 'none'; $('#hud-e').style.display = 'flex'; $('#topstats').innerHTML = '';
  $('#title-n').textContent = 'Ages of the World'; $('#slider').value = t || 1700; setYear(t || 1700); closePanel(); baseKey = ''; draw();
}
function togglePlay() { if (playTimer) { clearInterval(playTimer); playTimer = null; $('#play').textContent = '▶'; return; }
  let holdUntil = 0; // playback holds for a moment on each event of the nation in view, so the story can be read
  $('#play').textContent = '❚❚'; playTimer = setInterval(() => { if (holdUntil) { if (performance.now() < holdUntil) return; holdUntil = 0; $('#yearbox').classList.remove('flash'); }
    let t = +$('#slider').value + 1; if (t > 2060) { togglePlay(); return; } $('#slider').value = t; setYear(t);
    const codes = viewCodes(t), e = EVENTS.find(e => e.y === t && !e.proj && (Array.isArray(e.who) ? e.who : [e.who]).some(c => codes.has(c)));
    if (e) { window._subEvent = e; $('#yearsub').textContent = e.t; $('#yearbox').classList.add('ev', 'flash'); holdUntil = performance.now() + 2200; sfx('click'); } }, 140); }
function enterCampaign() {
  mode = 'campaign'; $('#start').className = 'overlay'; $('#hud-c').style.display = 'flex'; $('#hud-e').style.display = 'none';
  $('#focus').innerHTML = Object.entries(FOCUS).map(([k, f]) => `<option value="${k}">${f.n} focus</option>`).join(''); $('#focus').value = state.focus;
  refreshHUD(); const cap = capital();
  if (cap) { cam.x = cap.x; cam.y = cap.y + (VW < 760 ? VH * 0.22 : 0) / Math.max(Math.min(VW, VH) / 2600, 0.12); setTimeout(() => window.V3 && V3.sync(), 0); cam.s = Math.max(Math.min(VW, VH) / 2600, 0.12); clampCam(); }
  closePanel(); draw(); nextEvent();
  if (!state.hist.length && !state.queue.length) coachStart(); else drawCoach();
}
function refreshHUD() {
  if (!state) return; view.year = state.year;
  rebuildOverride(); const hx = effHexes(); view.playerHexes = hx; view.playerHexSet = new Set(hx); if (!$('#panel').classList.contains('open')) view.highlight = hx;
  const y = yields(), cur = state.research && TECHS.find(t => t.id === state.research);
  $('#yearbig').textContent = state.year; $('#yearsub').textContent = `Turn ${Math.ceil((state.year - state.nat.start) / 5) + 1} of ${Math.ceil((2060 - state.nat.start) / 5) + 1}${state.year > 2025 ? ' · projected' : ''}`;
  const code = state.nat.codes.length > 1 && state.year >= 1871 ? state.nat.codes[1] : state.nat.codes[0];
  $('#title-n').innerHTML = `${natFlag(state.nat, state.year)}${esc(eraName(code, state.year))}`;
  const pct = cur ? Math.min(100, state.sci / techCost(cur) * 100) : 0;
  const ovs = (y.st.base && y.st.base.col && y.st.base.col.pop) || 0;
  $('#topstats').innerHTML = [
    ['👥', fmtN(y.st.pop), ovs > y.st.pop * 0.02 ? `Home · +${fmtN(ovs)} ${homeYear(state.nat, state.year) ? 'abroad' : 'overseas'}` : 'Population', 'showNation()'], ['💰', fmt$(y.st.gdp), 'GDP', 'showNation()'],
    ['⚗', '+' + y.sci.toFixed(1), cur ? `${cur.n} ${pct.toFixed(0)}%` : 'Choose research!', 'showResearch()', !cur],
    ['⚒', fmtP(state.prod), `+${fmtP(y.prod)}/turn`, 'showBuild()'], ['♪', state.cul.toFixed(0), `+${y.cul.toFixed(1)}/turn`, 'showCivics()'],
    ['☯', state.stab.toFixed(0), 'Stability', 'showNation()'], ['⚔', myPower().toFixed(0), 'Strength', 'showDiplomacy()'], ['🏆', state.score.toFixed(0), state.base > 0 ? `${state.score >= state.base ? '+' : '−'}${Math.abs((state.score / state.base - 1) * 100).toFixed(0)}% vs history` : 'Legacy', 'showNation()']]
    .map(([i, v, l, f, warn]) => `<button class="chip ${warn ? 'warn' : ''}" onclick="${f}"><i>${i}</i><b>${v}</b><span>${esc(l)}</span></button>`).join('');
  baseKey = ''; draw(); drawCoach();
}
// ---------- first game: one small step at a time, pointing at the real buttons ----------
const COACH = [
  { t: 'Choose a technology to research.', d: 'Get it before its real date for a Pioneer bonus.', b: 'Research', f: 'showResearch()', el: '#hud-c .btn:nth-child(1)', ok: () => state.coachSeen.r || state.year > state.nat.start },
  { t: 'Adopt your first policy.', d: 'You have the culture for one already.', b: 'Civics', f: 'showCivics()', el: '#hud-c .btn:nth-child(2)', ok: () => state.civics.length > 0 },
  { t: 'End the turn.', d: 'Five years pass, and history brings events.', b: 'End turn', f: 'endTurn()', el: '#endturn', ok: () => state.year > state.nat.start },
  { t: 'Spend your production.', d: 'Wonders, projects and railways. Rivals finish wonders on their real dates.', b: 'Build', f: 'showBuild()', el: '#hud-c .btn:nth-child(3)', ok: () => state.coachSeen.b },
  { t: 'Walk your capital.', d: 'Every city is a 3D place you can build in.', b: 'Visit', f: 'CityView.open(capital(),state.year)', el: null, ok: () => state.coachSeen.c || window.HAS_GL === false },
];
const coachOff = v => { try { if (v === undefined) return localStorage.getItem('atlantic-coach') === 'off'; localStorage.setItem('atlantic-coach', v ? 'off' : 'on'); } catch (e) {} return false; };
function coachStart(force) { if (!state) return; if (force) coachOff(false); state.coachSeen = coachOff() ? null : {}; drawCoach(); }
function coachMark(k) { if (state && state.coachSeen) { state.coachSeen[k] = 1; drawCoach(); } }
function drawCoach() {
  const el = $('#coach'); if (!el) return; document.querySelectorAll('.coached').forEach(b => b.classList.remove('coached'));
  if (!state || mode !== 'campaign' || !state.coachSeen) { el.style.display = 'none'; return; }
  const i = COACH.findIndex(c => !c.ok()); el.style.display = 'flex';
  if (i < 0) { el.innerHTML = `<div><b>You know the ropes.</b><span>Now beat real history by 2060. 🏆 Legacy shows how you compare; tap it for your paths to victory.</span></div><button class="btn gold" onclick="coachEnd()">Got it</button>`; return; }
  const c = COACH[i]; if (c.el) { const b = document.querySelector(c.el); if (b) b.classList.add('coached'); }
  el.innerHTML = `<div><b><i>${i + 1}/${COACH.length}</i> ${c.t}</b><span>${c.d}</span></div><button class="btn gold" onclick="${c.f}">${c.b}</button><button class="cx" onclick="coachEnd()" aria-label="Skip the guide" title="Skip the guide">✕</button>`;
}
function coachEnd() { coachOff(true); if (state) { state.coachSeen = null; saveGame(); } drawCoach(); }
window.addEventListener('cityview-close', () => coachMark('c'));
// a compass rose for the title screen
const COMPASS = `<svg class="rose" viewBox="-60 -60 120 120" aria-hidden="true"><defs><radialGradient id="rg0"><stop offset="0" stop-color="#2c4a7c"/><stop offset="1" stop-color="#0d1830"/></radialGradient><linearGradient id="rg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffeeb0"/><stop offset="1" stop-color="#b8862c"/></linearGradient></defs><circle r="52" fill="url(#rg0)" stroke="url(#rg1)" stroke-width="3"/><circle r="45" fill="none" stroke="#e8c35a" stroke-opacity=".5"/>${Array.from({ length: 72 }, (_, k) => `<path d="M0,-${k % 6 ? 43 : 40}V-45" stroke="#e8c35a" stroke-opacity="${k % 6 ? .4 : .9}" transform="rotate(${k * 5})"/>`).join('')}<g class="rose-n">${[45, 135, 225, 315].map(a => `<g transform="rotate(${a})"><path d="M0,-30 L5,-5 L0,0Z" fill="#8a6a2c"/><path d="M0,-30 L-5,-5 L0,0Z" fill="#d9b766"/></g>`).join('')}${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0,-50 L8,-8 L0,0Z" fill="${a ? '#a87c2a' : '#a32c22'}"/><path d="M0,-50 L-8,-8 L0,0Z" fill="${a ? '#fbe6a4' : '#ee6a52'}"/></g>`).join('')}<circle r="5" fill="#f7e2a0" stroke="#6b4c16"/></g></svg>`;
// a nation's shield: its map colour and its initial (an emblem of the game, not a historical coat of arms)
function crest(n) { const c = POLITY_COLORS[n.codes[0]] || '#888', l = n.n.replace(/^The /, '')[0]; return `<svg class="crest" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 1.5 37 6v17.500c0 10-7 17-17 21-10-4-17-11-17-21V6z" fill="${c}" stroke="#e8c35a" stroke-width="2"/><path d="M20 3.500 35 7.500v16c0 9-6 15-15 18.700z" fill="#000" opacity=".18"/><path d="M5 7.500 20 3.500l15 4v5.500H5z" fill="#fff" opacity=".20"/><text x="20" y="31.500" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="20" fill="#fff" stroke="#000" stroke-opacity=".35" stroke-width=".8" paint-order="stroke">${l}</text></svg>`; }
// the flag it flew that year; the shield only where there is none
function natFlag(n, y) { return typeof flagTag === 'function' && flagTag(n.codes.length > 1 && y >= 1871 ? n.codes[1] : n.codes[0], y) || crest(n); }
// behind the title the ages go by, one picture after another (made by tools/art.py with the game's own stage)
const AGES = [[1700, 'Ships and spices'], [1712, 'The Dragon Throne'], [1761, 'Across the desert'], [1776, 'A new nation'], [1805, 'War at sea'], [1851, 'The age of steam'], [1889, 'Iron and light'], [1950, 'Old empires, new republics'], [1969, 'To the Moon'], [2025, 'Cities of glass'], [2060, 'What will you make of it?']];
let agesT = 0;
function agesShow() {
  if (document.getElementById('ages') || (navigator.connection && navigator.connection.saveData)) return; const tall = innerHeight > innerWidth, still = matchMedia('(prefers-reduced-motion: reduce)').matches, el = document.createElement('div'); el.id = 'ages'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="ag-sh"></div>'; document.body.insertBefore(el, $('#start')); const cap = document.createElement('div'); cap.className = 'ag-cap'; cap.setAttribute('aria-hidden', 'true'); cap.innerHTML = '<b></b><span></span>'; document.body.appendChild(cap); let k = 0, cur = null, miss = 0; const alive = () => document.getElementById('ages') === el;
  const url = n => { const u = `art/age_${n}_${tall ? 'p' : 'l'}.webp`; return typeof vq === 'function' ? vq(u) : u; }, next = () => { if (!alive()) return; const [y, t] = AGES[k % AGES.length], im = new Image(); im.alt = ''; im.decoding = 'async';
    im.onload = async () => { try { await im.decode(); } catch (e) { } if (!alive()) return; im.className = 'ag k' + k % 3; el.insertBefore(im, el.querySelector('.ag-sh')); void im.offsetWidth; im.classList.add('on'); document.body.classList.add('ages'); cap.classList.remove('on'); setTimeout(() => { cap.querySelector('b').textContent = y; cap.querySelector('span').textContent = t; cap.classList.toggle('on', !!document.querySelector('.home')); }, 900); const old = cur; cur = im; setTimeout(() => { if (old) old.remove(); if (alive()) window.TITLE_COVER = 1; }, 2300); k++; if (!still) { agesT = setTimeout(next, 8000); const pre = new Image(); setTimeout(() => { pre.src = url(AGES[k % AGES.length][0]); }, 3000); } };
    im.onerror = () => { k++; if (++miss < 4) agesT = setTimeout(next, 400); }; im.src = url(y); };
  { const live = window.V3 && V3.active && !still; if (live && window.LD_ART) k = 1; agesT = setTimeout(next, live ? 7000 : window.LD_ART ? 0 : 1300); window.LD_ART = 0; }
}
function agesHide() { clearTimeout(agesT); window.TITLE_COVER = 0; document.body.classList.remove('ages'); document.querySelectorAll('.ag-cap').forEach(n => n.remove()); const el = document.getElementById('ages'); if (el) { el.id = ''; el.className = 'agout'; setTimeout(() => el.remove(), 900); } }
new MutationObserver(() => { if ($('#start').classList.contains('open')) agesShow(); else agesHide(); }).observe($('#start'), { attributes: true, attributeFilter: ['class'] });
// the picture of a nation in the choice of nations: one sheet, six across
const NAT_ART = 'GBR FRA ESP PRT NLD PRU AUT SAR DNK SWE RUS TUR IRN EGY ETH SAU ZAF AFG CHN JPN KOR MUG PAK THA VNM MMR IDN USA CAN MEX BRA ARG CHL COL PER AUS NZL'.split(' ');
function natArt(id) { const k = NAT_ART.indexOf(id); return k < 0 ? '' : `<i class="np"><i style="background-image:url(${typeof vq === 'function' ? vq('art/nations.webp') : 'art/nations.webp'});background-position:${k % 6 * 20}% ${Math.floor(k / 6) / 6 * 100}%" aria-hidden="true"></i></i>`; }
function showStart() {
  mode = 'start'; state = null; rebuildOverride(); view.highlight = null; view.playerHexSet = null; view.playerHexes = null; $('#modal').className = 'modal'; closePanel();
  const sv = loadSave();
  $('#start').className = 'overlay open';
  const firstShow = !window._introDone; window._introDone = true; if (firstShow && !matchMedia('(prefers-reduced-motion: reduce)').matches) { let tries = 0; const go = () => { if (window.V3 && V3.active && V3.intro) V3.intro(); else if (tries++ < 60) setTimeout(go, 100); }; setTimeout(go, 30); }
  $('#start').innerHTML = `<div class="hero${firstShow ? ' intro' : ''}">${COMPASS}<h1>Ages of the World</h1><div class="tag">1700 – 2060 · the whole world, built from real public data</div>
  <div class="row col home"><button class="btn gold big" onclick="showNationPick()">New Campaign</button>${sv && !sv.over ? `<button class="btn big" onclick="restore(loadSave())">Continue · ${esc(NATIONS.find(n => n.id === sv.natId).n)} ${sv.year}</button>` : ''}${savedGames().length > 1 ? `<button class="btn big" onclick="showSaves()">Saved games<span class="btn-sub">${savedGames().length} nations in play</span></button>` : ''}
  <button class="btn big" onclick="startTour()">🎬 Watch history<span class="btn-sub">a two-minute flight, 1700–2060</span></button><button class="btn big" onclick="enterExplore(1700)">Explore the Atlas</button><button class="btn ghost" onclick="showHelp()">How it works & data sources</button><button class="btn ghost" onclick="showFeedback()">💬 Send feedback</button></div></div>`;
  view.year = 1700; baseKey = ''; fitView(); if (!view.is3D) { cam.s = Math.max(cam.s, VH / MAPH * 1.02); [cam.x, cam.y] = projectLL(18, 14); clampCam(); } if (window.V3) V3.sync(); draw();
}
function showSaves() { const L = savedGames().sort((a, b) => b.year - a.year);
  $('#start').innerHTML = `<div class="pick"><h2>Saved games</h2><div class="sub" style="margin:-4px 0 10px">One game is kept for each nation, in this browser.</div><div class="nations">${L.map(o => { const n = NATIONS.find(x => x.id === o.natId), v = o.base > 0 ? (o.score / o.base - 1) * 100 : 0; return `<button class="nat" style="--c:${POLITY_COLORS[n.codes[0]]}" onclick="restore(slotOf('${n.id}'))">${natArt(n.id)}${natFlag(n, o.year)}<b>${esc(n.n)}</b><span class="meta">${o.year} · ${(DIFF[o.diff] || DIFF.standard).n}</span><em>Legacy ${Math.round(o.score)} (${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(0)}% vs history)</em></button>`; }).join('')}</div><button class="btn ghost" onclick="showStart()">← Back</button></div>`; }
function showNationPick() { document.querySelectorAll('.ag-cap').forEach(n => n.classList.remove('on'));
  const REGIONS = [['Europe', ['GBR', 'FRA', 'ESP', 'PRT', 'NLD', 'PRU', 'AUT', 'SAR', 'DNK', 'SWE', 'RUS']], ['The Middle East and Africa', ['TUR', 'IRN', 'EGY', 'ETH', 'SAU', 'ZAF', 'AFG']],
    ['South and East Asia', ['CHN', 'JPN', 'KOR', 'MUG', 'PAK', 'THA', 'VNM', 'MMR', 'IDN']], ['The Americas', ['USA', 'CAN', 'MEX', 'BRA', 'ARG', 'CHL', 'COL', 'PER']], ['Oceania', ['AUS', 'NZL']]];
  const placed = new Set(REGIONS.flatMap(r => r[1])), rest = NATIONS.filter(n => !placed.has(n.id)).map(n => n.id); if (rest.length) REGIONS.push(['More', rest]);
  const saved = {}; for (const o of savedGames()) saved[o.natId] = o.year;
  const card = n => { const r = nationReal(n, n.start);
    return `<button class="nat" style="--c:${POLITY_COLORS[n.codes[0]]}" onclick="startNation('${n.id}')">${natArt(n.id)}${natFlag(n, n.start)}<b>${esc(n.n)}${saved[n.id] ? ` <i class="svd">saved ${saved[n.id]}</i>` : ''}</b><span class="meta">Starts ${n.start} · ${fmtN(r.pop)} people · ${fmt$(r.gdp)} · ${n.diff}</span><em>${esc(n.blurb)}</em></button>`; };
  $('#start').innerHTML = `<div class="pick"><h2>Choose your civilization</h2><div class="sub" style="margin:-4px 0 10px">${NATIONS.length} nations across the world. People and economy are those of the home territory at the start.</div><div class="diffs" role="group" aria-label="Difficulty">${Object.entries(DIFF).map(([k, d]) => `<button class="${k === pickDiff ? 'on' : ''}" aria-pressed="${k === pickDiff}" onclick="pickDiff='${k}';document.querySelectorAll('.diffs button').forEach(b=>{b.classList.toggle('on',b===this);b.setAttribute('aria-pressed',b===this)})"><b>${d.n}</b><span>${d.d}</span></button>`).join('')}</div>${REGIONS.map(([name, ids]) => { const ns = ids.map(id => NATIONS.find(n => n.id === id)).filter(Boolean); return ns.length ? `<h3 class="reg">${name}</h3><div class="nations">${ns.map(card).join('')}</div>` : ''; }).join('')}
  <button class="btn ghost" onclick="showStart()">← Back</button></div>`;
}
function showHelp(brief) {
  const ps = `<div class="kicker">How to play</div><h2 class="title">Guide your nation from ${state ? state.nat.start : 1700} to 2060</h2>
  <p>Each turn is <b>5 years</b>. Your nation's borders, population and economy follow <b>real history</b>, from 1700 data to UN projections. Your choices bend that timeline.</p>
  <ul class="help"><li><b>⚗ Research</b> real inventions. Beat their historical date for a <i>Pioneer</i> bonus.</li><li><b>⚒ Production</b> builds world wonders before rivals finish them on their real dates, plus national projects.</li>
  <li><b>♪ Culture</b> adopts civics like Free Trade, Public Schooling or the Welfare State, and pays for cultural works: World's Fairs, academies, missions and golden ages.</li><li><b>⚔ Diplomacy</b>: wage war, buy border land, sign trade deals and alliances, or fight to keep land that history took from you. Won and lost tiles redraw the map and carry their real population and GDP.</li><li><b>Events</b> pause history at real turning points. ★ marks what actually happened. Choose differently to diverge.</li><li><b>⛏ Resources</b>: real coalfields, iron ranges, oilfields, North Sea platforms and wind and solar farms work from the year they opened. Each one inside your borders adds production, so land you win or lose can carry a coalfield with it. Research ahead of history opens them early, and when a site reaches its real closing year you decide: close it, subsidise it or retrain its workers.</li><li><b>Great people</b> (Newton, Curie, Einstein…) arrive in their real year; choose how to use their gift.</li><li><b>🏆 Ambitions</b>: nine goals for every nation, and for many nations two what-ifs of their own (keep Norway, outlast 1918, il sorpasso…) add legacy. Your <b>chronicle</b> in the nation panel charts where your timeline left the real one.</li>
  <li><b>☯ Stability</b> boosts or drags everything. <b>🏆 Legacy</b> combines GDP, life expectancy, literacy, culture and wonders. Beat your nation's historical baseline and your rivals.</li>
  <li><b>🏗 City works</b>: open one of <i>your</i> cities in 3D and build there — parks, universities, cathedrals, boulevards, stations, stadiums, skylines, metros, airports, solar cities and green arcologies. Each pays off in yields and changes how that city looks for the rest of the game. A new age? You'll be invited to visit your capital and see what changed.</li><li><b>🏙 City view</b>: tap any city to walk into a living 3D model of it in the current year — its real size, districts and wonders, era-appropriate buildings and traffic, day and night. Coastlines, rivers, lakes, built-up area and major roads come from real map data (Natural Earth), all ${CITIES.length} cities have their real streets, and more than 400 have real parks and squares or a full city plan — Manhattan's grid and Central Park, Haussmann's Paris, Vienna's Ringstraße, Amsterdam's canal rings, the Berlin Wall (1961–89). In a campaign, <i>your</i> cities follow <i>your</i> research: discover electricity early and their streets light up decades ahead of history. Scrub the years to watch it grow.</li><li><b>🚂 Railways, roads & air routes</b>: 331 real railways, 315 roads and 76 air routes open on their real dates, and their trains, cars, airliners and ships run on the map. Each network adds production (up to +12%). In the Build panel you can lay your own railways, motorways and high-speed lines, and once you have Flight, open air routes to big cities at home or abroad (range grows with the era).</li>
  <li><b>🎥 Ride along</b> (3D map): follow a real train, car, plane or ship of the current year. The caption names the line and when it opened. Esc stops.</li>
  <li><b>Keeping or losing land</b>: some choices change the map for the rest of the game. Offer the Thirteen Colonies self-government, grant Texas self-rule, or fight on in Algeria, and the land stays yours. Let the South go in 1861, and the Confederacy leaves with its cities; win it back through Diplomacy.</li>
  <li>Tap any tile, city or ★ wonder on the map. Pinch or scroll to zoom: hills, forests and rivers appear up close.</li></ul>`;
  const data = `<div class="sec">Data sources</div><ul class="help small">
  <li><b>Historical borders:</b> drawn for this game year by year from 1700 to 2026. Every change of rule has its own date and is laid on the hexes along today's provinces (Natural Earth), then checked against two research datasets, CShapes 2.0 and Cliopatria. The homelands of the peoples of North America and Australia in 1700 follow aourednik/historical-basemaps. After 2026 the borders stay as they are.</li>
  <li><b>The map:</b> the whole world in the Equal Earth projection, so every hex (about 61 km across) covers the same real area. Coastlines, lakes, glaciers and rivers: Natural Earth. Terrain: Köppen-Geiger climate classes (Rubel & Kottek, observed 1976–2000) with heights and relief from ETOPO1.</li>
  <li><b>Hills and mountains round the cities:</b> Terrain Tiles (Mapzen/Tilezen, AWS Open Data), drawn steeper than life. They contain US 3DEP and global GMTED2010 and SRTM data courtesy of the U.S. Geological Survey, ETOPO1 (NOAA), Copernicus EU-DEM (funded by the European Union), and height models © Commonwealth of Australia (Geoscience Australia) 2017, offene Daten Österreichs (DGM Österreich), Open Government Licence – Canada, INEGI Mexico 2016, LINZ New Zealand (Crown copyright 2011), Kartverket Norway and the UK Environment Agency 2015.</li>
  <li><b>GDP per person:</b> Maddison Project Database 2020 (2011 int$). Where a country's series starts late, it is carried back along a regional trend, never below what people need to live. Russia before 1890 follows Broadberry & Korchmina (2024), Romania before 1990 Maddison (2010); the Gulf states before oil are an estimate. After 2018: a convergence projection (frontier +1.2%/yr).</li>
  <li><b>Population:</b> Gapminder (to 1949) & UN World Population Prospects (to 2100, medium variant), via Our World in Data. Before 1800: Clio-Infra/Maddison growth ratios. Countries beyond the Atlantic: Gapminder for population, income and life expectancy, Maddison for income levels.</li>
  <li><b>Life expectancy:</b> Gapminder/UN/IHME (1800–2016), projected after. <b>Literacy:</b> adults who can read and write, by national censuses and UNESCO; before a country's first count estimates from signatures and church books. After 2020 a projection.</li>
  <li><b>Cities:</b> ${CITIES.length} urban areas compiled from Chandler (1987), Bairoch (1988), national censuses and UN World Urbanization Prospects 2018, with real founding years for towns founded after 1800 (Chicago 1833, Las Vegas 1905, Cancún 1970). 2060 is extrapolated. Districts reflect each city's real economic specialisations.</li>
  <li><b>Transport:</b> railways, roads and air routes with the years they opened, compiled from national railway, highway and airline histories. They are routed over the terrain on the map, so lines are approximate.</li>
  <li><b>What the borders show:</b> who governed a place, not who claimed it. A protectorate has the colour of the power that ran it, the Indian princely states keep their names until 1858, and land without a state carries the name of the people who lived there. The map of a year shows how things stood at its end, so the fronts of both World Wars, of the civil wars in America, Russia and Spain and of the war in Ukraine move from year to year. Where a conquest is still disputed the name says so: Russian-occupied Ukraine, Moroccan-held Western Sahara, the Israeli-occupied West Bank.</li>
  <li><b>Relations between states:</b> follow the wars, treaties and alliances of each period. The dates are history, the points from 0 to 100 are this game's own estimate.</li>
  <li><b>Power stations:</b> WRI Global Power Plant Database v1.3 (CC BY 4.0), stations of 500 MW or more, plus landmark stations with their real opening and closing years (Pearl Street 1882, Niagara 1895, Hoover Dam 1936, Calder Hall 1956…). The database lists plants running around 2019, so earlier plants that closed are mostly missing; lines to cities are schematic.</li>
  <li><b>Battlefields:</b> positions from OpenStreetMap (historic=battlefield, © OpenStreetMap contributors, ODbL) where tagged; dates and notes compiled from histories. <b>Canals:</b> drawn through their real waypoints with opening and closing years.</li>
  <li><b>Sunlight in city views:</b> sun height and direction for the city's latitude, season and hour, using the method of SunCalc (Vladimir Agafonkin).</li>
  <li><b>How many people, and where:</b> for 68 countries the population is corrected by national censuses and standard estimates (Russia by its counts since 1719, with the losses of the World Wars). Every tile carries its own people. For 62 countries the censuses say how many lived in each of their regions; within a region the country people are spread by soil, climate and the towns within reach. A state has what its tiles have, with the income per person of the present-day country. Before the first census these figures are estimates.</li>
  <li>After 2025, everything is a projection, not a prediction.</li></ul>`;
  if (brief) { openPanel(ps + `<button class="btn gold" onclick="closePanel()">Begin</button>`); return; }
  if (mode === 'start') { $('#start').innerHTML = `<div class="pick help-s">${ps}${data}<button class="btn ghost" onclick="showStart()">← Back</button></div>`; return; }
  openPanel(ps + data);
}
function menu() {
  openPanel(`<div class="kicker">Menu</div><h2 class="title">Ages of the World</h2><div class="list">
  ${mode === 'campaign' ? '<button onclick="showNation()">Nation overview<span>stats, ranking, chronicle</span></button><button onclick="toggleAuto()">Auto-research next tech<span>' + (state.autoResearch === false ? 'off' : 'on') + '</span></button><button onclick="closePanel();coachStart(true)">First-turn guide<span>five short steps</span></button>' : ''}
  ${mode !== 'campaign' ? '<button onclick="closePanel();startTour()">🎬 Watch history<span>two-minute flight</span></button>' : ''}<button onclick="Sound.setMusic(!Sound.music);menu()">Music<span>${window.Sound && Sound.music ? 'on · ' + Sound.eraName(state ? state.year : view.year) : 'off'}</span></button><button onclick="Sound.setSfx(!Sound.sfx);menu()">Sound effects<span>${window.Sound && Sound.sfx ? 'on' : 'off'}</span></button><button onclick="showHelp()">How it works & sources<span></span></button><button onclick="closePanel();battleList()">⚔ Battles<span>how ${typeof BATTLE_INFO !== 'undefined' ? Object.keys(BATTLE_INFO).length : 55} battles were fought</span></button><button onclick="showFeedback()">💬 Send feedback<span>for playtesters</span></button><button onclick="showStart()">Main menu<span>${mode === 'campaign' ? 'game is saved' : ''}</span></button></div>`);
}
// ===================== FEEDBACK (for playtesters) =====================
// No account or server: the notes go out through the tester's own email app (or are copied), with the game details filled in
const BUILD = '2026-12-24';
const FB_TO = ['forehandg', 'icloud.com'].join('@'); // where playtest feedback goes (kept in pieces to deter address scrapers)
const RECENT_ERRS = []; window.addEventListener('error', e => { RECENT_ERRS.push(String(e.message || e).slice(0, 160)); if (RECENT_ERRS.length > 5) RECENT_ERRS.shift(); });
window.addEventListener('unhandledrejection', e => { RECENT_ERRS.push('promise: ' + String(e.reason && e.reason.message || e.reason).slice(0, 160)); if (RECENT_ERRS.length > 5) RECENT_ERRS.shift(); });
const FB_TAGS = ['🐞 Bug', '📜 History looks wrong', '🤔 Confusing', '💡 Idea', '❤️ Loved it'];
function fbDetails() { const v = window.V3 && V3.active ? '3D' : '2D', ph = innerWidth < 700 ? 'phone' : 'desktop';
  const where = mode === 'campaign' && state ? `Campaign: ${state.nat.n}, ${state.year} (turn ${Math.ceil((state.year - state.nat.start) / 5) + 1})` : `Viewing ${mode || 'map'}, year ${Math.round(view.year)}`;
  return `${where}\nView: ${v} map, ${ph} ${innerWidth}×${innerHeight}\nBrowser: ${navigator.userAgent.slice(0, 140)}\nBuild: ${BUILD}${RECENT_ERRS.length ? '\nRecent errors: ' + RECENT_ERRS.join(' | ') : ''}`; }
function fbText() { const tags = [...document.querySelectorAll('#fbtags .on')].map(b => b.dataset.t).join(', '), note = ($('#fbnote') || {}).value || '';
  return `${tags ? 'About: ' + tags + '\n\n' : ''}${note.trim() || '(no comments)'}\n\n--- game details ---\n${fbDetails()}`; }
function showFeedback() {
  openPanel(`<div class="kicker">Playtest</div><h2 class="title">Send feedback</h2>
  <p class="dim" style="margin:0 0 10px">What worked, what didn't, what looks historically wrong? Anything helps.</p>
  <div id="fbtags" class="fbtags">${FB_TAGS.map(t => `<button data-t="${t}" onclick="this.classList.toggle('on')">${t}</button>`).join('')}</div>
  <textarea id="fbnote" class="fbnote" rows="6" placeholder="e.g. In 1850 Prussia's border looked wrong near… / The research panel was confusing because… / I loved riding the trains…"></textarea>
  <details class="fbdet"><summary>Included automatically</summary><pre>${esc(fbDetails())}</pre></details>
  <div class="row" style="gap:8px;margin-top:10px"><button class="btn gold" onclick="fbEmail()">✉️ Email it</button><button class="btn" onclick="fbCopy()">📋 Copy</button></div>
  <p class="dim" style="font-size:12px;margin-top:8px">“Email it” opens your email app with everything filled in, ready to send to the game's maker. Or copy it and paste it into a reply or a text.</p>`);
  setTimeout(() => { const n = $('#fbnote'); if (n && innerWidth >= 700) n.focus(); }, 50); }
function fbEmail() { const subj = 'Ages of the World feedback' + (mode === 'campaign' && state ? ` — ${state.nat.n} ${state.year}` : ''); location.href = 'mailto:' + FB_TO + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(fbText()); }
async function fbCopy() { const t = fbText(); try { await navigator.clipboard.writeText(t); toast('📋 Feedback copied — paste it into an email or message'); }
  catch (e) { const n = $('#fbnote'); if (n) { n.value = t; n.select(); } toast('Select the text and copy it'); } }
function toggleAuto() { state.autoResearch = state.autoResearch === false ? true : false; saveGame(); menu(); }

// ===================== BOOT =====================
window.addEventListener('resize', resize);
window.addEventListener('keydown', e => { if (/input|select|textarea/i.test(e.target.tagName) || document.body.classList.contains('cv-open') || window.BV_OPEN) return; /* a city or a battle covers the map: its keys are not meant for the game behind */ if (e.key === 't' || e.key === 'T') { window.toggle3D && toggle3D(); return; } if (e.key === 'Escape') closePanel(); if (e.key === 'Enter' && mode === 'campaign' && !$('#modal').classList.contains('open')) endTurn(); });
// body.mode-start marks the title screen (only the hero itself, not the nation picker or help shown in the same overlay)
function syncStartClass() { const st = document.getElementById('start'); document.body.classList.toggle('mode-start', !!st && st.classList.contains('open') && !!st.querySelector('.hero')); }
new MutationObserver(syncStartClass).observe(document.getElementById('start'), { attributes: true, attributeFilter: ['class'], childList: true });
(async function boot() {
  try { await loadData(); } catch (e) { const m = $('#loading .ld-m') || $('#loading'); m.textContent = 'Could not load the map data. Check the connection and load the page again.'; document.querySelectorAll('.ld-b').forEach(n => n.remove()); return; }
  resize(); fitView(); buildLensBar(); showStart(); { const l = $('#loading'), off = () => { l.classList.add('out'); setTimeout(() => l.remove(), 1200); }; if (window.V3 && V3.active || !window.LD_ART) off(); else { const t0 = Date.now(), w = () => document.body.classList.contains('ages') || Date.now() - t0 > 2500 ? setTimeout(off, 250) : setTimeout(w, 60); w(); } }
  const want3d = (() => { try { return localStorage.getItem('atlantic-3d') !== '0'; } catch (e) { return true; } })();
  const go = () => { if (want3d && window.innerWidth >= 760 && window.toggle3D && !view.is3D) toggle3D(); };
  if (window.V3) go(); else document.addEventListener('v3ready', go, { once: true });
})();

// ===================== MAP LAYERS PANEL =====================
const LAYER_DEF = [['rail', '🛤', 'Railways', n => n ? `${n} lines · trains running` : "first lines 1830"], ['sea', '⚓', 'Sea lanes', n => { const c = window.canalCounts ? canalCounts(Math.round(view.year)) : 0; return `${n} routes${c ? ` · ${c} canal${c > 1 ? 's' : ''}` : ''}`; }], ['road', '🛣', 'Roads', n => n ? `${n} roads, trails & motorways` : 'roads and trails'], ['air', '✈', 'Air routes', n => n ? `${n} air routes` : 'first airline 1919'], ['power', '⚡', 'Power', () => { const c = window.powerCounts ? powerCounts(Math.round(view.year)) : { n: 0 }; return c.n ? `${c.n} stations · ${c.gw >= 1 ? c.gw + ' GW' : c.mw + ' MW'}` : 'first public supply 1881'; }], ['battles', '⚔', 'Battles', () => { const b = window.battleCounts ? battleCounts(Math.round(view.year)) : 0; return b ? `${b} battlefields so far` : 'first: Blenheim 1704'; }], ['night', '🌙', 'Night', () => 'city lights from population & income']];
function drawLayersUI() {
  const box = document.getElementById('layers'); if (!box) return;
  if (!window.V3 || !window.mapLayers || mode === 'start') { box.style.display = 'none'; return; }
  const flat = !V3.active, L = mapLayers(), cnt = window.layerCounts ? layerCounts(Math.round(view.year)) : {}; // the flat map draws railways, roads, canals, power stations and battlefields too
  box.style.display = ''; box.classList.toggle('flat', flat); const html = LAYER_DEF.filter(([k]) => !flat || ['rail', 'road', 'sea', 'power', 'battles'].includes(k)).map(([k, ic, n, sub]) => `<button class="${L[k] ? '' : 'off'}" onclick="setLayer('${k}', ${L[k] ? 0 : 1})" title="${n}"><span class="ic">${ic}</span><b>${n}</b><span>${sub(cnt[k] || 0)}</span></button>`).join('') + (flat ? '' : `<button class="ridebtn${V3.riding ? ' on' : ''}" onclick="V3.riding ? V3.ride(null) : V3.ride('rail')" title="Follow a real train, plane or ship of this year (Esc to stop)"><span class="ic">🎥</span><b>${V3.riding ? 'Stop riding' : 'Ride along'}</b><span>${V3.riding ? 'Esc to stop' : 'follow a train'}</span></button>`); if (box._h !== html) { box._h = html; box.innerHTML = html; }
}
setInterval(() => { try { drawLayersUI(); } catch (e) {} }, 1500); window.addEventListener('ride-change', () => { try { drawLayersUI(); } catch (e) {} });
