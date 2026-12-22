# Balance check: plays whole campaigns with four kinds of player and prints how each ends.
# passive = only End Turn, always the historical choice; casual = also adopts civics; builder = civics, wonders, projects, best event choice; warrior = builder + every war it would likely win.
# PORT=8765 python3 tools/balance.py [NAT,NAT] [bots]
import asyncio, os, sys, json
from playwright.async_api import async_playwright
PORT = os.environ.get('PORT', '8765')
BOT = r"""([id, bot, DIFFK]) => { Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);
  window.saveGame = () => {}; newGame(id, DIFFK); const errs = [], tl = []; let guard = 0, wars = 0, idle = 0, turns = 0;
  const val = e => (e.e||0)*1 + (e.pop||0)*.6 + (e.le||0)*2 + (e.stab||0)*.25 + (e.cul||0)*.05 + (e.prod||0)*.6 + (e.sci||0)*.5 + (e.sm||0)*30;
  const cv = e => (e.g||0)*4 + (e.sci||0)*10 + (e.prod||0)*5 + (e.cul||0)*.5 + (e.stab||0)*.15 + (e.le||0)*5 + (e.pop||0)*3 + (e.lit||0)*1.5;
  const clear = () => { let n = 0; while (n++ < 80) {
    if (state.queue.length) { const k = state.queue[0], e = EVENTS[k]; let j = e.c.findIndex(c => c.h); if (j < 0) j = 0;
      if (bot === 'builder' || bot === 'warrior') { let b = -1e9; e.c.forEach((c, i) => { const v = val(relEff(e, c)) - (c.cede ? 50 : 0) + (c.hold ? 5 : 0); if (v > b) { b = v; j = i; } }); } chooseEvent(k, j); continue; }
    if (state.gpq && state.gpq.length) { chooseGreat(state.gpq[0], 0); continue; }
    if (state.dq && state.dq.length) { chooseSite(0); continue; }
    if (state.squeue && state.squeue.length) { state.squeue.shift(); continue; }
    break; } };
  while (!state.over && guard++ < 90) { try { clear(); state.eraSeen = eraIdx(state.year);
    if (bot !== 'passive') { let n = 0; while (state.civics.length < slots(state.year) && state.cul >= civicCost(state.year) && n++ < 5) {
        const c = CIVICS.filter(c => !state.civics.includes(c.id) && c.y <= state.year && !(c.grp && state.civics.some(i => CIVICS.find(x => x.id === i).grp === c.grp))).sort((a, b) => cv(b.eff) - cv(a.eff))[0]; if (!c) break; adoptCivic(c.id); } }
    if (bot === 'builder' || bot === 'warrior') { let n = 0, did = 0; while (n++ < 12) { const w = WONDERS.filter(w => wonderAvail(w) && wonderCost(w) <= state.prod).sort((a, b) => wonderCost(a) - wonderCost(b))[0]; if (!w) break; buildWonder(w.id); did++; }
      n = 0; while (n++ < 6 && state.civics.length >= slots(state.year)) { const w = CULT.filter(w => !w.rel && cultCost(w) <= state.cul).sort((a, b) => cultCost(a) - cultCost(b))[0]; if (!w) break; doCult(w.id); did++; }
      const soon = WONDERS.filter(wonderAvail).length; n = 0; while (n++ < 4) { const p = PROJECTS.filter(p => projectCost(p) <= state.prod * (soon ? .5 : 1)).sort((a, b) => val(b.eff) / b.base - val(a.eff) / a.base)[0]; if (!p) break; buildProject(p.id); did++; } if (!did) idle++; }
    if (bot === 'warrior' && !state.warCD) { const t = neighbourPids().filter(n => !(state.allies || []).includes(n.pid)).map(n => ({ n, p: warPlan(n.pid).p })).filter(x => x.p >= .6).sort((a, b) => b.p - a.p)[0]; if (t) { declareWar(t.n.pid); wars++; } }
    clear(); if (state.over) break; if ([1800, 1900, 1950, 2000].includes(state.year)) tl.push(+(state.mE).toFixed(2)); turns++; endTurn(); } catch (e) { errs.push(state.year + ' ' + e.message); state.queue = []; if (errs.length > 5) break; } }
  const vs = (state.score / Math.max(1, state.base) - 1) * 100, r = rankings(), y = yields();
  return { id, bot, vs: +vs.toFixed(0), grade: (k => vs >= 100 * k ? 'S' : vs >= 60 * k ? 'A' : vs >= 30 * k ? 'B' : vs >= 5 * k ? 'C' : vs >= -15 ? 'D' : 'F')(Math.sqrt(gameLen())), rank: r.findIndex(x => x.me) + 1, mE: +state.mE.toFixed(2), tl, wonders: ownWonders().length, amb: Object.values(state.amb || {}).filter(x => x === 'ok').length, techs: Object.keys(state.techs).length + '/' + TECHS.length, ahead: Object.values(state.techs).filter(x => x.pioneer).length, prodLeft: +(state.prod / Math.max(1, y.prod)).toFixed(1), culLeft: Math.round(state.cul), stab: Math.round(state.stab), idle, turns, wars, errs, win: [y.st.gdp > Math.max(...NATIONS.filter(n => n.id !== id).map(n => rivalReal(n, 2060).gdp)) ? 'E' : '', victories().sci.ok ? 'S' : '', victories().cul.ok ? 'C' : '', r[0].me ? 'L' : ''].join(''), cult: cultDone() }; }"""
async def main():
    nats = sys.argv[1].split(',') if len(sys.argv) > 1 else None; bots = sys.argv[2].split(',') if len(sys.argv) > 2 else ['passive', 'casual', 'builder']
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--disable-3d-apis'])
        p = await b.new_page(viewport={'width': 700, 'height': 700}); await p.goto(f'http://localhost:{PORT}/index.html'); await p.wait_for_function("typeof newGame==='function' && typeof CITIES!=='undefined' && CITIES.length>600", timeout=60000)
        nats = nats or await p.evaluate('NATIONS.map(n=>n.id)')
        for n in nats:
            for bot in bots:
                r = await p.evaluate(BOT, [n, bot, os.environ.get('DIFF', 'standard')]); print(f"{r['id']} {r['bot']:8} {r['grade']} vs{r['vs']:+5}% rank {r['rank']:2} econ x{r['mE']} {r['tl']} won {r['wonders']}+{r['cult']} win {r['win'] or '-'} amb {r['amb']} tech {r['techs']} pioneer {r['ahead']} prod left {r['prodLeft']} cul left {r['culLeft']} stab {r['stab']} idle {r['idle']}/{r['turns']} wars {r['wars']} {r['errs'][:2]}", flush=True)
        await b.close()
asyncio.run(main())
