"""Headless play-test of The Atlantic World: plays a full campaign, opens cities, builds City Works,
and records console errors, page errors, NaN/undefined in the UI, and screenshots."""
import asyncio, json, sys, time
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
NAT = sys.argv[2] if len(sys.argv) > 2 else 'GBR'
OUT = sys.argv[3] if len(sys.argv) > 3 else '/home/claude/tests/out'
issues, shots = [], []

def note(kind, msg):
    issues.append({'kind': kind, 'msg': msg[:400]})
    print(f'[{kind}] {msg[:300]}', flush=True)

async def resolve_modals(p, visit=False):
    """Click through events/era cards. Returns list of card titles seen."""
    seen = []
    for _ in range(40):
        open_ = await p.evaluate("document.querySelector('#modal').classList.contains('open')")
        if not open_: break
        title = await p.evaluate("(document.querySelector('#modal h2')||{}).textContent||''")
        seen.append(title)
        btns = await p.query_selector_all('#modal .choices button')
        if not btns:
            # end-game screen or other modal without choices
            txt = await p.evaluate("document.querySelector('#modal').innerText.slice(0,200)")
            seen.append('NO-CHOICES: ' + txt.replace('\n', ' | '))
            break
        target = btns[0]
        if not visit:
            for b in btns:
                t = await b.inner_text()
                if 'Visit' not in t: target = b; break
        await target.click()
        await p.wait_for_timeout(150)
        if visit and await p.evaluate("CityView.active"):
            return seen + ['VISITED']
    return seen

async def scan_text(p, where):
    bad = await p.evaluate("""() => { const t = document.body.innerText; const m = t.match(/.{0,40}(NaN|undefined|Infinity|\\[object Object\\]).{0,40}/g); return m ? m.slice(0,5) : null; }""")
    if bad: note('ui-text', f'{where}: {bad}')

async def city_visit(p, name, year, tag, build_all=False):
    t0 = time.time()
    ok = await p.evaluate(f"""async () => {{ const c = CITIES.find(x => x.n === {json.dumps(name)}); if (!c) return 'no city'; await CityView.open(c, {year}); return 'ok'; }}""")
    if ok != 'ok': note('city', f'{name}: {ok}'); return
    await p.wait_for_timeout(1200)
    dt = time.time() - t0
    if dt > 12: note('slow', f'{name} {year} took {dt:.1f}s to open')
    if build_all:
        res = await p.evaluate("""() => { const out = []; state.prod += 100000; for (const w of WORKS) { const b = document.querySelector(`.wk button[onclick*="'${w.id}'"]`); if (b && !b.disabled) { b.click(); out.push(w.id); } } return out; }""")
        await p.wait_for_timeout(1500)
        print(f'  built in {name}: {res}', flush=True)
    await scan_text(p, f'city {name} {year}')
    info = await p.evaluate("() => { const b = CityView._built(); return b ? { notes: [...new Set(b.notes)].slice(0,12), lm: b.landmarks.length } : null }")
    path = f'{OUT}/{tag}.png'
    await p.screenshot(path=path); shots.append(path)
    print(f'  city {name} {year}: {info}', flush=True)
    await p.evaluate('CityView.close()')
    await p.wait_for_timeout(200)

async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        p = await br.new_page(viewport={'width': 1440, 'height': 900})
        p.on('console', lambda m: m.type in ('error', 'warning') and note('console-' + m.type, m.text))
        p.on('response', lambda r: note('http', f'{r.status} {r.url}') if r.status >= 400 else None); p.on('pageerror', lambda e: note('pageerror', str(e)))
        p.on('requestfailed', lambda r: 'fonts.g' not in r.url and note('reqfail', r.url))
        await p.goto(URL)
        await p.wait_for_function("!document.querySelector('#loading') || document.querySelector('#loading').style.display==='none' || !document.querySelector('#loading').offsetParent", timeout=60000)
        await p.wait_for_timeout(800)
        await p.screenshot(path=f'{OUT}/00-start.png')
        await p.evaluate(f"localStorage.clear(); newGame('{NAT}')")
        await p.wait_for_timeout(500)
        print('started', await p.evaluate('state.year'), flush=True)
        await resolve_modals(p)
        await p.screenshot(path=f'{OUT}/01-campaign.png')
        turns = 0; last_year = None; era_seen = set()
        while turns < 90:
            over = await p.evaluate('state.over || state.year >= 2060')
            if over: break
            y0 = await p.evaluate('state.year')
            await p.evaluate('endTurn()')
            await p.wait_for_timeout(120)
            # era intro → visit the capital once per era
            title = await p.evaluate("document.querySelector('#modal').classList.contains('open') ? (document.querySelector('#modal h2')||{}).textContent : ''")
            if title in ('The Industrial Revolution', 'The Age of Steel & Electricity', 'The Modern Era', 'The Projected Future'):
                btn = await p.query_selector('#modal .choices button')
                if btn and 'Visit' in (await btn.inner_text()):
                    await btn.click()
                    try: await p.wait_for_function('CityView.active', timeout=30000)
                    except Exception: pass
                    await p.wait_for_timeout(800)
                    act = await p.evaluate('CityView.active')
                    if not act: note('era-visit', f'Visit button did not open the city at {title}')
                    else:
                        await p.screenshot(path=f'{OUT}/era-{await p.evaluate("state.year")}.png')
                        await scan_text(p, f'era visit {title}')
                        await p.evaluate('CityView.close()'); await p.wait_for_timeout(200)
                        print('  era visit ok:', title, flush=True)
            seen = await resolve_modals(p, visit=False)
            for t in seen:
                if t in ('The Industrial Revolution', 'The Age of Steel & Electricity', 'The Modern Era', 'The Projected Future') and t not in era_seen:
                    era_seen.add(t)
            y1 = await p.evaluate('state.year')
            if y1 == y0:
                q = await p.evaluate('JSON.stringify({q: state.queue, sq: state.squeue, modal: document.querySelector("#modal").className})')
                note('stuck', f'year did not advance at {y0}: {q}'); await resolve_modals(p);
                if await p.evaluate('state.year') == y0: break
            turns += 1
            await scan_text(p, f'turn {y1}')
            if y1 in (1950, 2060):
                cap = await p.evaluate('capital() ? capital().n : null')
                if cap: await city_visit(p, cap, y1, f'cap-{y1}', build_all=(y1 >= 1945))
        await p.wait_for_timeout(500)
        await p.screenshot(path=f'{OUT}/99-end.png')
        techs = await p.evaluate("Object.entries(state.techs).filter(([k,v])=>!v.pre).map(([k,v])=>k+':'+v.y).join(', ')")
        print('TECHS', techs, flush=True)
        final = await p.evaluate("({year: state.year, over: !!state.over, score: state.score, works: state.works, modal: document.querySelector('#modal').innerText.slice(0,300)})")
        print('FINAL', json.dumps(final)[:800], flush=True)
        await br.close()
    json.dump({'issues': issues, 'shots': shots}, open(f'{OUT}/report.json', 'w'), indent=1)
    print('ISSUES', len(issues))

asyncio.run(main())
