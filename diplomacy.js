'use strict';
// ===================== TERRITORY, DIPLOMACY & WAR =====================
// The player's territory = historical borders (of the year) + tiles won − tiles lost.
// Wars, purchases and contested treaties redraw the map; population and GDP follow the tiles.

// ---------- effective territory ----------
let effCache = { k: '', hx: [], set: new Set() };
function effHexes(t = state.year) {
  const key = state.natId + ':' + t + ':' + (state.terrVer || 0);
  if (effCache.k === key) return effCache.hx;
  const s = new Set(nationHexesC(state.nat, t));
  for (const h in state.gains) s.add(+h);
  for (const h in state.lost) s.delete(+h);
  const hx = [...s]; effCache = { k: key, hx, set: s }; return hx;
}
function effSet(t = state.year) { effHexes(t); return effCache.set; }
function playerCities(t = state.year) { const s = effSet(t); return CITIES.filter(c => s.has(c.h) && cityPop(c, t) > 0).sort((a, b) => cityPop(b, t) - cityPop(a, t)); }
function sharesOf(hexes) { const m = {}, hs = hexes instanceof Set ? hexes : new Set(hexes); for (const i of hs) { const c = CTY[i]; if (c >= 0) m[c] = (m[c] || 0) + 1; } const cin = {}; for (const c of CITIES) if (hs.has(c.h) && CTY[c.h] >= 0) (cin[CTY[c.h]] = cin[CTY[c.h]] || []).push(c); return Object.entries(m).map(([c, n]) => [+c, n / CINFO[c].n, cin[c] || []]); }
function playerReal(t = state.year) { const hx = effHexes(t); return realOfHexes(hx, state.nat, t, 'p' + (state.terrVer || 0), () => aggShares(sharesOf(hx), t)); }
function myPid(t = state.year) {
  const si = snapIndex(t), cnt = {};
  for (const i of nationHexesC(state.nat, t)) { const p = POL[si][i]; if (p >= 0) cnt[p] = (cnt[p] || 0) + 1; }
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  if (best && state.nat.codes.includes(G.pnames[+best[0]])) return +best[0];
  for (const c of state.nat.codes) { const k = G.pnames.indexOf(c); if (k >= 0) return k; }
  return -1;
}
function isPlayerPid(p) { return !!(state && state.nat && p >= 0 && (state.nat.codes.includes(G.pnames[p]) || p === myPid())); }
function terrChanged() { state.terrVer = (state.terrVer || 0) + 1; effCache.k = ''; rebuildOverride(); }
let ovSig = '';
function rebuildOverride() {
  if (!state) { if (view.override) { view.override = null; view.ovVer++; } ovSig = ''; return; }
  const me = myPid(), sig = me + '|' + Object.keys(state.gains).join(',') + '|' + Object.entries(state.lost).join(',');
  if (sig === ovSig) return; ovSig = sig;
  const m = new Map();
  for (const h in state.gains) m.set(+h, me);
  for (const h in state.lost) m.set(+h, state.lost[h]);
  view.override = m; view.ovVer++;
}

// ---------- power ----------
const basePow = gdp => 10 * Math.sqrt(Math.max(gdp, 1e8) / 1e9);
function myPower() {
  const st = playerStats(), lead = techLead(state.year);
  let p = basePow(st.gdp) * (1 + 0.03 * lead.ahead) * (0.8 + state.stab / 250) + (state.army || 0);
  for (const a of state.allies || []) { const s = polityStats(a, state.year); if (s) p += 0.25 * basePow(s.gdp); }
  return p;
}
function polPower(pid, t = state.year) { const s = polityStats(pid, t); return s && s.gdp ? basePow(s.gdp) : 1; }
function odds(a, b) { return Math.max(0.05, Math.min(0.95, a * a / (a * a + b * b))); }
function baseRel(pid, t = state.year) { const b = relBase(state.nat.codes[0], G.pnames[pid] || '', t); return (state.allies || []).includes(+pid) ? Math.max(72, b) : (state.trade || []).includes(+pid) ? Math.max(64, b) : b; } // where history puts it (relations.js); a pact lifts it
function rel(pid) { if (state.rel[pid] == null) state.rel[pid] = baseRel(pid); return state.rel[pid]; }
function relWord(r) { return r >= 75 ? 'Friendly' : r >= 55 ? 'Cordial' : r >= 40 ? 'Neutral' : r >= 25 ? 'Wary' : 'Hostile'; }

// ---------- neighbours & regions ----------
// land on the map that is no state to deal with: occupied, shared, or run by the League and the United Nations
const NO_STATE = new Set(['Russian-occupied Ukraine', 'Moroccan-held Western Sahara', 'Israeli-occupied West Bank', 'Turkish Cypriot-administered area', 'Oregon Country', 'Saar', 'Free Territory of Trieste', 'Tangier International Zone']);
const HELD_BY = { 'Moroccan-held Western Sahara': 'Morocco', 'Russian-occupied Ukraine': 'Russia', 'Israeli-occupied West Bank': 'Israel' }; // who speaks for it on a card
function neighbourPids() {
  const si = snapIndex(state.year), mine = effSet(), cnt = {};
  for (const i of mine) for (const j of neighbors(i)) { if (mine.has(j) || !isLand(j)) continue; const p = polAt(si, j); if (p < 0 || NATIVE.has(p) || isPlayerPid(p) || NO_STATE.has(G.pnames[p])) continue; cnt[p] = (cnt[p] || 0) + 1; }
  return Object.entries(cnt).map(([p, n]) => ({ pid: +p, border: n })).filter(x => { const s = polityStats(x.pid, state.year); return s && s.pop > 0; }).sort((a, b) => b.border - a.border);
}
function regionOf(pid, n, fromSet) { // BFS into pid's tiles starting from tiles touching fromSet
  const si = snapIndex(state.year), seen = new Set(), out = [], q = [];
  for (const i of fromSet) for (const j of neighbors(i)) if (!seen.has(j) && isLand(j) && polAt(si, j) === pid && !fromSet.has(j)) { seen.add(j); q.push(j); }
  while (q.length && out.length < n) { const i = q.shift(); out.push(i); for (const j of neighbors(i)) if (!seen.has(j) && isLand(j) && polAt(si, j) === pid && !fromSet.has(j)) { seen.add(j); q.push(j); } }
  return out;
}
function polityTiles(pid) { const si = snapIndex(state.year); let n = 0; for (let i = 0; i < N; i++) if (polAt(si, i) === pid) n++; return n; }
function warPlan(pid) {
  const mp = myPower(), rough = regionOf(pid, 40, effSet()), hilly = rough.filter(i => TER[i] >= 11 && TER[i] <= 12).length / Math.max(1, rough.length);
  const ep = polPower(pid) * (1 + 0.3 * hilly) * (1 + 0.3 * (state.aggr || 0)), ratio = mp / ep, total = polityTiles(pid);
  let n = Math.round(Math.max(3, Math.min(15, 2 + 5 * ratio)));
  let annex = ratio > 2.5 && total <= 12;
  if (!polityShares(snapIndex(state.year))[pid]) { n = Math.max(n, Math.ceil(total * 0.35)); if (ratio > 1.2 && total <= 260) annex = true; } // a breakaway state of this game: a war to bring it back is fought for whole regions
  if (annex) n = total;
  return { mp, ep, ratio, p: odds(mp, ep), n: Math.min(n, total), annex, total };
}
function purchasePlan(pid) {
  const hx = regionOf(pid, 4, effSet()), s = aggShares(sharesOf(hx), state.year);
  return { hx, cost: Math.max(plainProd() * 1.5, s.gdp / 1e9 * 0.05 * 10) * diffOf().c, pop: s.pop };
}
function regionText(hx) { const t = state.year, c = CITIES.filter(x => hx.includes(x.h) && cityPop(x, t) > 0); const rs = typeof regionSites === 'function' ? regionSites(hx) : []; return `${hx.length} tiles${c.length ? ' incl. ' + c.map(x => x.n).join(', ') : ''}${rs.length ? ', with ' + sitesText(rs) : ''}`; }

// ---------- actions ----------
function giveTiles(hx, toPid, fromPid) { const si = snapIndex(state.year);
  for (const h of hx) { if (toPid === 'me') { const o = fromPid != null ? fromPid : polAt(si, h); delete state.lost[h]; state.gains[h] = o >= 0 && !isPlayerPid(o) ? o : 1; } else { delete state.gains[h]; state.lost[h] = toPid; } } terrChanged(); }
function shiftRel(pid, d, others) { state.rel[pid] = Math.max(0, Math.min(100, rel(pid) + d)); if (others) for (const n of neighbourPids()) if (n.pid !== pid) state.rel[n.pid] = Math.max(0, rel(n.pid) + others); }
function declareWar(pid) {
  if (state.warCD > 0) return;
  const wp = warPlan(pid), name = pdisplay(pid, state.year), win = Math.random() < wp.p;
  state.warCD = 2; state.sanction = 3 + Math.round(state.aggr || 0); state.aggr = (state.aggr || 0) + 1; shiftRel(pid, -45, -12); state.allies = (state.allies || []).filter(a => a !== pid); state.trade = (state.trade || []).filter(a => a !== pid);
  let msg;
  if (win) { const hx = wp.annex ? (() => { const si = snapIndex(state.year), o = []; for (let i = 0; i < N; i++) if (polAt(si, i) === pid) o.push(i); return o; })() : regionOf(pid, wp.n, effSet());
    giveTiles(hx, 'me'); state.army = (state.army || 0) * 0.6; state.mE *= 0.98; state.stab = Math.max(0, state.stab - 4); state.wars = (state.wars || 0) + 1;
    msg = `<b>Victory.</b> ${wp.annex ? `${esc(name)} is annexed` : `You take ${regionText(hx)}`}. War costs: −2% economy, −4 stability. Neighbours grow wary and trade partners impose sanctions for 3 turns.`;
    if (typeof sfx === 'function') sfx('war');
    mark(state.year, 'war', `War with ${name}: won ${hx.length} tiles`);
    logMsg(`War with ${name}: won ${hx.length} tiles${wp.annex ? ' (annexed)' : ''}.`); view.highlight = hx;
  } else { const lossHx = (() => { const si = snapIndex(state.year), theirs = new Set(); for (let i = 0; i < N; i++) if (polAt(si, i) === pid) theirs.add(i); const mine = effSet(), q = []; for (const i of mine) if (neighbors(i).some(j => theirs.has(j))) q.push(i); return q.slice(0, Math.min(4, Math.max(0, q.length - 1))); })();
    if (lossHx.length) giveTiles(lossHx, pid); state.army = 0; state.mE *= 0.96; state.stab = Math.max(0, state.stab - 10);
    msg = `<b>Defeat.</b> Your army is broken${lossHx.length ? ` and you cede ${regionText(lossHx)}` : ''}. −4% economy, −10 stability.`;
    if (typeof sfx === 'function') sfx('war');
    mark(state.year, 'war', `War with ${name}: defeated`);
    logMsg(`War with ${name}: defeated${lossHx.length ? `, lost ${lossHx.length} tiles` : ''}.`); }
  afterAction(`⚔ War with ${esc(name)}`, msg);
}
function buyLand(pid) {
  const pp = purchasePlan(pid), name = pdisplay(pid, state.year); if (state.prod < pp.cost || rel(pid) < 40 || !pp.hx.length) return;
  state.prod -= pp.cost; pp.hx.forEach(h => (state.bought = state.bought || {})[h] = 1); giveTiles(pp.hx, 'me'); shiftRel(pid, 5); logMsg(`Bought ${pp.hx.length} tiles from ${name}.`); view.highlight = pp.hx;
  afterAction(`💰 Purchase from ${esc(name)}`, `${esc(name)} sells you ${regionText(pp.hx)} for ${fmtP(pp.cost)} ⚒.`);
}
function signTrade(pid) { const c = Math.round(civicCost(state.year) * 0.6); if (state.cul < c || rel(pid) < 45 || (state.trade || []).length >= 3) return;
  state.cul -= c; (state.trade = state.trade || []).push(pid); shiftRel(pid, 10); logMsg(`Trade agreement with ${pdisplay(pid, state.year)}.`); afterAction('🤝 Trade agreement', `Signed with ${esc(pdisplay(pid, state.year))}: +0.3% economic growth per turn while it lasts.`); }
function signAlliance(pid) { const c = civicCost(state.year); if (state.cul < c || rel(pid) < 60 || (state.allies || []).length >= 2) return;
  state.cul -= c; (state.allies = state.allies || []).push(pid); shiftRel(pid, 10); logMsg(`Alliance with ${pdisplay(pid, state.year)}.`); afterAction('🛡 Alliance', `${esc(pdisplay(pid, state.year))} is now your ally: +3 stability, and a quarter of its strength joins your wars.`); }
function endPact(kind, pid) { state[kind] = (state[kind] || []).filter(a => a !== pid); shiftRel(pid, -8); saveGame(); refreshHUD(); showDiplomacy(); }
function afterAction(title, msg) { saveGame(); refreshHUD(); $('#modal').className = 'modal open'; $('#modal').innerHTML = `<div class="card pic">${sceneFor(/War|Victory|Defeat|Invasion|front/i.test(title + msg) ? 'war' : 'hall', /War|Victory|Defeat|Invasion|front/i.test(title + msg) ? 'storm' : 'gold', state.year, title, POLITY_COLORS[state.nat.codes[0]])}<h2>${title}</h2><p>${msg}</p><div class="row"><button class="btn gold" onclick="$('#modal').className='modal';showDiplomacy()">Continue</button></div></div>`; }
function confirmWar(pid) {
  const wp = warPlan(pid), name = pdisplay(pid, state.year);
  $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card pic">${sceneFor('war', 'dusk', state.year, name, POLITY_COLORS[state.nat.codes[0]])}<div class="kicker">${state.year}</div><h2>Declare war on ${esc(name)}?</h2>
  <p>Your strength <b>${wp.mp.toFixed(0)}</b> vs theirs <b>${wp.ep.toFixed(0)}</b>. Chance of victory: <b>${Math.round(wp.p * 100)}%</b>.</p>
  <p>Win: ${wp.annex ? '<b>annex them entirely</b>' : `take about <b>${wp.n}</b> border tiles`}. Lose: your army is destroyed and you may cede land. Either way: −2% to −4% economy, stability falls, neighbours turn wary and sanctions follow.</p>
  <p class="note">This is your timeline, not history: the real borders no longer apply to the tiles that change hands.</p>
  <div class="row"><button class="btn gold" onclick="$('#modal').className='modal';declareWar(${pid})">⚔ Declare war</button><button class="btn" onclick="$('#modal').className='modal'">Cancel</button></div></div>`;
}
function previewRegion(hx) { view.highlight = hx; if (hx.length) { let x = 0, y = 0; hx.forEach(i => { x += HX[i]; y += HY[i]; }); flyTo(x / hx.length, y / hx.length, Math.max(cam.s, 0.14)); } draw(); }

// ---------- panel ----------
function showDiplomacy() {
  if (!state) return;
  const nb = neighbourPids(), mp = myPower(), tc = Math.round(civicCost(state.year) * 0.6), ac = civicCost(state.year);
  let html = `<div class="kicker">Diplomacy · ${state.year}</div><h2 class="title">Neighbours & Borders</h2>
  <div class="sub">⚔ Your strength <b>${mp.toFixed(0)}</b> (army ${Math.round(state.army || 0)}) · ⚒ ${fmtP(state.prod)} · ♪ ${state.cul.toFixed(0)}${state.warCD > 0 ? ` · <span class="warn">army recovering: ${state.warCD} turn${state.warCD > 1 ? 's' : ''}</span>` : ''}${state.sanction > 0 ? ` · <span class="warn">sanctions ${state.sanction} turns</span>` : ''}</div>
  <div class="sub">Tiles won: <b>${Object.keys(state.gains).length}</b> · lost: <b>${Object.keys(state.lost).length}</b> · allies ${(state.allies || []).length}/2 · trade partners ${(state.trade || []).length}/3</div>
  ${(state.aggr || 0) > 0.5 ? `<p class="warn">⚠ Your aggression has neighbours forming coalitions: enemy strength +${Math.round(state.aggr * 30)}%.</p>` : ''}<p class="note">Strength comes from your economy, technology lead, stability, army (raise one under ⚒ Build) and allies. Conquered land adds its people and GDP, but occupation strains stability and growth, and unstable empires face uprisings. Each war makes the next one harder as coalitions form.</p><p class="note">Relations start as they were in history and follow it; your wars, pacts and gifts of land move them.</p>`;
  if (!nb.length) html += '<p>No neighbouring states border your territory right now.</p>';
  for (const { pid, border } of nb) {
    const st = polityStats(pid, state.year), wp = warPlan(pid), pp = purchasePlan(pid), r = rel(pid), ally = (state.allies || []).includes(pid), tr = (state.trade || []).includes(pid);
    html += `<div class="dip" style="--c:${pcolor(pid)}"><div class="dip-h"><b>${typeof flagTag === 'function' ? flagTag(pcode(pid), state.year) : ''}${esc(pdisplay(pid, state.year))}</b><span>${ally ? '🛡 Ally · ' : ''}${tr ? '🤝 Trade · ' : ''}${relWord(r)} (${Math.round(r)})</span></div>
    <div class="dip-s">${fmtN(st.pop)} people · ${fmt$(st.gdp)} · strength ${wp.ep.toFixed(0)} · ${border} border tiles</div>
    ${(() => { const ws = typeof regionSites === 'function' ? regionSites(regionOf(pid, wp.n, effSet())) : [], bs = typeof regionSites === 'function' ? regionSites(pp.hx) : [];
      return ws.length || bs.length ? `<div class="dip-r">${ws.length ? `<span>⚔ A war could take ${sitesText(ws)}</span>` : ''}${bs.length ? `<span>💰 For sale: ${sitesText(bs)}</span>` : ''}</div>` : ''; })()}
    <div class="dip-a">
      <button ${state.warCD > 0 || ally ? 'disabled' : ''} onclick="confirmWar(${pid})">⚔ War · ${Math.round(wp.p * 100)}%</button>
      <button ${state.prod >= pp.cost && r >= 40 && pp.hx.length ? '' : 'disabled'} onclick="buyLand(${pid})" title="${r < 40 ? 'Relations too poor' : ''}">💰 Buy ${pp.hx.length} tiles · ${fmtP(pp.cost)}⚒</button>
      ${tr ? `<button onclick="endPact('trade',${pid})">End trade</button>` : `<button ${state.cul >= tc && r >= 45 && (state.trade || []).length < 3 ? '' : 'disabled'} onclick="signTrade(${pid})">🤝 Trade · ${tc}♪</button>`}
      ${ally ? `<button onclick="endPact('allies',${pid})">End alliance</button>` : `<button ${state.cul >= ac && r >= 60 && (state.allies || []).length < 2 ? '' : 'disabled'} onclick="signAlliance(${pid})">🛡 Ally · ${ac}♪</button>`}
      <button class="ghost" onclick="previewRegion(regionOf(${pid}, ${wp.n}, effSet()))">👁 Show front</button></div></div>`;
  }
  openPanel(html, 'wide');
}

// ---------- per-turn ----------
function diplomacyTurnEffects() { // returns econ growth % and stability shift for this turn
  const g = 0.3 * (state.trade || []).length - (state.sanction > 0 ? 0.6 : 0);
  const ng = Object.keys(state.gains).length;
  const stab = 3 * (state.allies || []).length - Math.min(35, ng * 0.15);
  return { g: g - Math.min(2.5, ng * 0.006), stab };
}
function diplomacyAdvance(t, t2) { // after the year moved from t to t2
  state.army = (state.army || 0) * 0.85; state.aggr = (state.aggr || 0) * 0.8;
  // occupied land rises up when the state is unstable
  const gk = Object.keys(state.gains); if (gk.length >= 8 && state.stab < 40 && Math.random() < 0.35) { const k = Math.ceil(gk.length * (0.08 + Math.random() * 0.12)); gk.sort(() => Math.random() - 0.5).slice(0, k).forEach(h => delete state.gains[h]); toast(`🔥 Uprising! ${k} occupied tiles break away`); logMsg(`Uprising: ${k} occupied tiles broke away.`); } if (state.warCD > 0) state.warCD--; if (state.sanction > 0) state.sanction--;
  // relations move as they did in history; what your own deeds added or cost fades by 3 points a turn
  for (const k in state.rel) { const b = baseRel(k, t2), r = Math.max(0, Math.min(100, state.rel[k] + b - baseRel(k, t))), d = b - r; state.rel[k] = r + (Math.abs(d) < 3 ? d : Math.sign(d) * 3); }
  terrChanged();
  // history redraws borders: do we accept losses?
  const prev = new Set(nationHexesC(state.nat, t)), next = new Set(nationHexesC(state.nat, t2)), si2 = snapIndex(t2), groups = {};
  if (snapIndex(t) !== si2) for (const h of prev) { if (next.has(h) || state.lost[h] != null || state.gains[h] || !isLand(h)) continue; const p = POL[si2][h]; if (p < 0 || NATIVE.has(p) || state.nat.codes.includes(G.pnames[p])) continue; (groups[p] = groups[p] || []).push(h); }
  for (const p in groups) if (groups[p].length >= 6) state.squeue.push({ k: 'hold', pid: +p, hx: groups[p] });
  // a strong, hostile neighbour may invade, but not in the first turn of a game
  if (t2 < 2060 && t > state.nat.start) { const mp = myPower(); for (const { pid } of neighbourPids()) { if ((state.allies || []).includes(pid)) continue; const ep = polPower(pid, t2);
    if (ep > mp * 1.5 && rel(pid) < 25 && Math.random() < 0.15 * diffOf().foe) { state.squeue.push({ k: 'invade', pid }); break; } } }
  if (t2 < 2060) aiInitiatives();
}

// ===================== RIVALS SEE YOUR WARS =====================
function rivalHexes(nat, t) {
  const s = new Set(nationHexesC(nat, t)), codes = new Set(nat.codes);
  for (const h in state.gains) s.delete(+h);
  for (const h in state.lost) if (codes.has(G.pnames[state.lost[h]])) s.add(+h);
  return s;
}
function rivalReal(nat, t) {
  if (!state || (!Object.keys(state.gains).length && !Object.keys(state.lost).length)) return nationReal(nat, t);
  { const hx = rivalHexes(nat, t); return realOfHexes(hx, nat, t, 'r' + (state.terrVer || 0) + ':' + Object.keys(state.gains).length + ':' + Object.keys(state.lost).length, () => aggShares(sharesOf(hx), t)); }
}
function rivalDelta(nat) { // tiles won/lost by this rival vs history, in its dealings with you
  const codes = new Set(nat.codes); let lost = 0, won = 0;
  for (const h in state.gains) if (codes.has(G.pnames[state.gains[h]])) lost++;
  for (const h in state.lost) if (codes.has(G.pnames[state.lost[h]])) won++;
  return { lost, won };
}

// ===================== AI INITIATIVES =====================
function aiInitiatives() {
  if (state.squeue.length) return; // one crisis at a time
  const nb = neighbourPids().sort(() => Math.random() - 0.5), mp = myPower(), R = Math.random;
  // revanche: a former owner wants its land back
  const owners = {}; for (const h in state.gains) { const o = state.gains[h]; if (o !== 1 && o >= 0 && !(state.bought || {})[h]) (owners[o] = owners[o] || []).push(+h); }
  for (const o in owners) { if (owners[o].length < 3 || (state.allies || []).includes(+o)) continue; const s = polityStats(+o, state.year); if (!s || !s.pop) continue;
    if (polPower(+o) > mp * 0.7 && R() < 0.12 * diffOf().foe) { state.squeue.push({ k: 'revanche', pid: +o, hx: owners[o].slice(0, 10) }); return; } }
  // an ally is attacked
  if ((state.allies || []).length && R() < 0.10) { const ally = state.allies[Math.floor(R() * state.allies.length)], foe = nb.filter(n => n.pid !== ally && !(state.allies || []).includes(n.pid)).sort((a, b) => relBase(G.pnames[ally], G.pnames[a.pid], state.year) - relBase(G.pnames[ally], G.pnames[b.pid], state.year))[0]; // your ally's own worst enemy among your neighbours
    if (foe && relBase(G.pnames[ally], G.pnames[foe.pid], state.year) < 40 && polityStats(ally, state.year)) { state.squeue.push({ k: 'callToArms', pid: ally, foe: foe.pid }); return; } }
  for (const { pid } of nb) {
    const r = rel(pid), ep = polPower(pid), ally = (state.allies || []).includes(pid), tr = (state.trade || []).includes(pid);
    if (!ally && ep > mp * 1.3 && r < 40 && state.year > state.nat.start + 5 && R() < 0.08 * diffOf().foe) { const hx = frontierTiles(pid, few(3, .1)); if (hx.length) { state.squeue.push({ k: 'ultimatum', pid, hx }); return; } }
    if (!tr && r >= 50 && (state.trade || []).length < 3 && R() < 0.09) { state.squeue.push({ k: 'tradeOffer', pid }); return; }
    if (!ally && r >= 62 && (state.allies || []).length < 2 && R() < 0.08) { state.squeue.push({ k: 'allyOffer', pid }); return; }
    if (r >= 55 && R() < (state.year < 1920 ? 0.015 : 0.003) /* states sold land until the First World War, hardly ever since */) { const pp = purchasePlan(pid); if (pp.hx.length >= 2) { state.squeue.push({ k: 'landOffer', pid, hx: pp.hx, price: pp.cost * 0.85 }); return; } }
  }
}
function frontierTiles(pid, n) { const si = snapIndex(state.year), mine = effSet(), q = []; for (const i of mine) if (neighbors(i).some(j => polAt(si, j) === pid)) q.push(i); return q.slice(0, Math.min(n, Math.max(0, mine.size - 1))); }
function few(n, k) { return Math.max(1, Math.min(n, Math.ceil(effSet().size * k))); } // a small country never loses more than its share in one blow
function battle(pid, extra = 0) { return Math.random() < odds(myPower() + extra, polPower(pid)); }
function specialDef(e) {
  const name = esc(HELD_BY[G.pnames[e.pid]] || pdisplay(e.pid, state.year)), mp = myPower(), ep = polPower(e.pid), p = odds(mp, ep), pc = Math.round(p * 100);
  const done = (msg, log) => { toast(msg); logMsg(log || msg); };
  switch (e.k) {
    case 'hold': { const hp = odds(mp, ep * (1 + e.hx.length / 120)), hpc = Math.round(hp * 100), more = state.squeue.filter(q => q.k === 'hold' && q !== e).length; // the end of an empire can bring a dozen of these in one turn
      return { kick: 'border change', title: `${name} claims your land`, text: `In real history, ${regionText(e.hx)} passed from your nation to ${name} around this time (wars, treaties or independence).`, ch: [
      { t: 'Accept the new border', hist: 1, em: 'The tiles leave your nation', fn: () => logMsg(`Accepted the new border with ${pdisplay(e.pid, state.year)}.`) },
      { t: 'Fight to hold it', em: `${hpc}% chance (large regions are harder to hold) · win: keep the land, −2% economy, −4 stability · lose: −3% economy, −8 stability`, fn: () => {
        if (Math.random() < hp) { giveTiles(e.hx, 'me', e.pid); state.mE *= 0.98; state.stab = Math.max(0, state.stab - 4); shiftRel(e.pid, -30); done(`⚔ You held ${e.hx.length} tiles against ${name}`, `Held ${e.hx.length} tiles against ${name} (history diverges).`); }
        else { state.mE *= 0.97; state.stab = Math.max(0, state.stab - 8); state.army = 0; done(`⚔ ${name} took the disputed land`); } } },
      ...(more > 1 ? [{ t: `Accept all ${more + 1} new borders`, em: `This one and the ${more} others that history draws around ${state.year}`, fn: () => { state.squeue = state.squeue.filter(q => q.k !== 'hold'); logMsg(`Accepted ${more + 1} new borders.`); } }] : [])] }; }
    case 'invade': return { kick: 'invasion', title: `${name} invades!`, text: `A stronger, hostile neighbour attacks your border. Strength ${mp.toFixed(0)} vs ${ep.toFixed(0)}.`, ch: [
      { t: 'Defend the frontier', em: `${pc}% chance · lose: cede border tiles, −8 stability`, fn: () => {
        if (battle(e.pid)) { shiftRel(e.pid, -10); state.stab = Math.min(100, state.stab + 3); done(`🛡 Invasion by ${name} repelled`); }
        else { const hx = frontierTiles(e.pid, few(7, .15)); giveTiles(hx, e.pid); state.stab = Math.max(0, state.stab - 8); state.army = 0; done(`${name} seized ${hx.length} tiles`); } } },
      { t: 'Sue for peace', em: 'Cede a few border tiles, −3 stability, relations improve', fn: () => { const hx = frontierTiles(e.pid, few(3, .08)); giveTiles(hx, e.pid); state.stab = Math.max(0, state.stab - 3); shiftRel(e.pid, 15); done(`Ceded ${hx.length} tiles to ${name} for peace`); } }] };
    case 'revanche': return { kick: 'war of reconquest', title: `${name} wants its land back`, text: `${name} has rebuilt its strength and marches to recover ${regionText(e.hx)} that you took. Strength ${mp.toFixed(0)} vs ${ep.toFixed(0)}.`, ch: [
      { t: 'Defend your conquests', em: `${pc}% chance · win: +3 stability, they back off · lose: they retake the land and more, −8 stability`, fn: () => {
        if (battle(e.pid)) { state.stab = Math.min(100, state.stab + 3); shiftRel(e.pid, -10); done(`🛡 ${name}'s reconquest failed`); }
        else { e.hx.forEach(h => delete state.gains[h]); const extra = frontierTiles(e.pid, 2); if (extra.length) giveTiles(extra, e.pid); else terrChanged(); state.stab = Math.max(0, state.stab - 8); state.army = 0; done(`${name} retook ${e.hx.length + extra.length} tiles`); } } },
      { t: 'Return half for a treaty', em: 'Give back half the land, relations +20, +2 stability', fn: () => { e.hx.slice(0, Math.ceil(e.hx.length / 2)).forEach(h => delete state.gains[h]); terrChanged(); shiftRel(e.pid, 20); state.stab = Math.min(100, state.stab + 2); done(`Returned land to ${name} by treaty`); } }] };
    case 'ultimatum': return { kick: 'ultimatum', title: `${name} issues an ultimatum`, text: `${name} demands ${regionText(e.hx)} along your border, or war. Strength ${mp.toFixed(0)} vs ${ep.toFixed(0)}.`, ch: [
      { t: 'Cede the land', em: 'Lose the tiles, relations +15', fn: () => { giveTiles(e.hx, e.pid); shiftRel(e.pid, 15); done(`Ceded ${e.hx.length} tiles to ${name}`); } },
      { t: 'Refuse — let them come', em: `${pc}% chance · win: +4 stability, they lose face · lose: cede twice as much, −8 stability`, fn: () => {
        if (battle(e.pid)) { state.stab = Math.min(100, state.stab + 4); shiftRel(e.pid, -15); done(`🛡 ${name} backed down after a failed attack`); }
        else { const hx = frontierTiles(e.pid, e.hx.length * 2); giveTiles(hx, e.pid); state.stab = Math.max(0, state.stab - 8); state.army = 0; done(`${name} took ${hx.length} tiles by force`); } } }] };
    case 'tradeOffer': return { kick: 'diplomacy', title: `${name} proposes a trade agreement`, text: `Merchants in ${name} want open markets with your nation.`, ch: [
      { t: 'Sign it', em: '+0.3% economic growth per turn, relations +8 (free)', fn: () => { if ((state.trade || []).length < 3) (state.trade = state.trade || []).push(e.pid); shiftRel(e.pid, 8); done(`🤝 Trade agreement with ${name}`); } },
      { t: 'Decline', em: 'Relations −5', fn: () => { shiftRel(e.pid, -5); logMsg(`Declined trade with ${pdisplay(e.pid, state.year)}.`); } }] };
    case 'allyOffer': return { kick: 'diplomacy', title: `${name} proposes an alliance`, text: `${name} offers a defensive alliance. Allies add a quarter of their strength to your wars, but may call you to theirs.`, ch: [
      { t: 'Accept', em: '+3 stability per ally, relations +10 (free)', fn: () => { if ((state.allies || []).length < 2) (state.allies = state.allies || []).push(e.pid); shiftRel(e.pid, 10); done(`🛡 Alliance with ${name}`); } },
      { t: 'Decline', em: 'Relations −5', fn: () => { shiftRel(e.pid, -5); logMsg(`Declined an alliance with ${pdisplay(e.pid, state.year)}.`); } }] };
    case 'landOffer': return { kick: 'diplomacy', title: `${name} offers land for sale`, text: `Short of money, ${name} offers ${regionText(e.hx)} for ${fmtP(e.price)} ⚒ — below the usual price. You have ${fmtP(state.prod)} ⚒.`, ch: [
      { t: `Buy it (${fmtP(e.price)} ⚒)`, em: state.prod >= e.price ? 'The tiles join your nation, relations +5' : 'Not enough production — this will fail', fn: () => { if (state.prod < e.price) { logMsg(`Could not afford land from ${pdisplay(e.pid, state.year)}.`); return; } state.prod -= e.price; e.hx.forEach(h => (state.bought = state.bought || {})[h] = 1); giveTiles(e.hx, 'me', e.pid); shiftRel(e.pid, 5); done(`💰 Bought ${e.hx.length} tiles from ${name}`); } },
      { t: 'Decline', em: 'No change', fn: () => logMsg(`Declined to buy land from ${pdisplay(e.pid, state.year)}.`) }] };
    case 'callToArms': { const foe = esc(pdisplay(e.foe, state.year)), ap = polPower(e.pid), cp = Math.round(odds(mp + 0.5 * ap, polPower(e.foe)) * 100);
      return { kick: 'call to arms', title: `${name} calls you to war`, text: `Your ally ${name} is at war with ${foe} and asks you to honour the alliance.`, ch: [
        { t: 'Join the war', em: `${cp}% chance · win: take border land from ${foe}, ally relations +15 · lose: −2% economy, army lost · either way −3 stability`, fn: () => {
          state.stab = Math.max(0, state.stab - 3); shiftRel(e.foe, -30);
          if (battle(e.foe, 0.5 * ap)) { const hx = regionOf(e.foe, 4, effSet()); giveTiles(hx, 'me', e.foe); shiftRel(e.pid, 15); done(`⚔ Victory alongside ${name}: +${hx.length} tiles`); }
          else { state.mE *= 0.98; state.army = 0; shiftRel(e.pid, 5); done(`⚔ Defeated alongside ${name}`); } } },
        { t: 'Stay out', em: 'Ally relations −25; the alliance may break', fn: () => { shiftRel(e.pid, -25); if (rel(e.pid) < 50) { state.allies = state.allies.filter(a => a !== e.pid); done(`${name} ended the alliance`); } else logMsg(`Stayed out of ${pdisplay(e.pid, state.year)}'s war.`); } }] }; }
  }
}
function showSpecial() {
  const e = state.squeue[0], d = specialDef(e);
  $('#modal').className = 'modal open';
  $('#modal').innerHTML = `<div class="card ev pic">${sceneTag(d.title + ' ' + d.kick, d.text, state.year, POLITY_COLORS[state.nat.codes[0]], state.nat.codes)}<div class="kicker">${state.year} · ${d.kick}</div><h2>${d.title}</h2><p>${d.text}</p>
  <div class="choices">${d.ch.map((c, j) => `<button onclick="resolveSpecial(${j})"><b>${c.t}</b>${c.hist ? '<span class="hist">★ What really happened</span>' : ''}<em>${c.em}</em></button>`).join('')}</div>
  ${e.hx ? `<button class="btn ghost" onclick="previewRegion(${JSON.stringify(e.hx)})">👁 Show the land on the map</button>` : ''}</div>`;
}
function resolveSpecial(j) {
  const e = state.squeue.shift(), d = specialDef(e), c = d.ch[Math.min(j, d.ch.length - 1)];
  c.fn(); saveGame(); refreshHUD(); nextEvent();
}

// ===================== WORLD PANEL =====================
let wSort = 's', wDir = -1;
function showWorld() {
  if (!state) return;
  const t = state.year, me = yields().st, nbs = new Set(neighbourPids().map(n => n.pid));
  const rows = NATIONS.filter(n => n.id !== state.nat.id && t >= n.start).map(n => { const r = rivalReal(n, t), h = nationReal(n, t), d = rivalDelta(n), code = n.codes.find(c => G.pnames.includes(c)), pid = G.pnames.indexOf(code);
    return { id: n.id, fl: natFlag(n, t), n: n.n, gdp: r.gdp, pop: r.pop, pw: basePow(r.gdp), dg: h.gdp ? (r.gdp / h.gdp - 1) * 100 : 0, s: state.rivals[n.id] || 0, rel: nbs.has(pid) ? rel(pid) : null, d, col: POLITY_COLORS[n.codes[0]] }; }).filter(r => r.pop > 0);
  rows.push({ id: state.nat.id, fl: natFlag(state.nat, t), n: state.nat.n + ' (you)', gdp: me.gdp, pop: me.pop, pw: myPower(), dg: (me.gdp / Math.max(1, nationReal(state.nat, t).gdp) - 1) * 100, s: state.score, rel: null, d: null, me: 1, col: POLITY_COLORS[state.nat.codes[0]] });
  rows.sort((a, b) => wDir * ((a[wSort] ?? -1) - (b[wSort] ?? -1)));
  const H = (k, l) => `<th onclick="wSort==='${k}'?wDir*=-1:(wSort='${k}',wDir=-1);showWorld()" class="${wSort === k ? 'on' : ''}">${l}</th>`;
  openPanel(`<div class="kicker">The World · ${t}${t > 2025 ? ' (projected)' : ''}</div><h2 class="title">Great Powers</h2>
  <p class="note">Rivals follow real history, minus the land you took from them and plus the land they took from you. "vs history" compares each power's GDP with what really happened.</p>
  <div class="tbl"><table><thead><tr><th>Nation</th>${H('gdp', 'GDP')}${H('pop', 'People')}${H('pw', 'Strength')}${H('dg', 'vs history')}${H('s', 'Legacy')}<th>Relations</th></tr></thead><tbody>
  ${rows.map(r => `<tr class="${r.me ? 'me' : ''}" onclick="worldHL('${r.id}')"><td><span class="dot" style="background:${r.col}"></span> ${r.fl}${esc(r.n)}</td><td>${fmt$(r.gdp)}</td><td>${fmtN(r.pop)}</td><td>${r.pw.toFixed(0)}</td>
    <td class="${r.dg > 0.5 ? 'up' : r.dg < -0.5 ? 'down' : ''}">${Math.abs(r.dg) < 0.5 ? '—' : (r.dg > 0 ? '+' : '') + r.dg.toFixed(0) + '%'}</td><td>${r.s.toFixed(0)}</td><td>${r.rel == null ? (r.me ? '' : '<span class="note">not a neighbour</span>') : relWord(r.rel) + ' (' + Math.round(r.rel) + ')'}</td></tr>`).join('')}</tbody></table></div>
  <div class="sec">News</div><div class="log">${state.log.slice(0, 30).join('<br>')}</div>`, 'wide');
}
function worldHL(id) {
  const n = NATIONS.find(x => x.id === id); if (!n) return;
  const hx = id === state.nat.id ? effHexes() : [...rivalHexes(n, state.year)];
  previewRegion(hx);
}
