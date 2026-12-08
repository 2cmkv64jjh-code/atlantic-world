"""Open each listed city in the 3D city view at several years; record errors, plan notes and screenshots."""
import asyncio, json, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/index.html'
CITIES = sys.argv[1].split(',')
YEARS = [int(y) for y in sys.argv[2].split(',')]
OUT = sys.argv[3]
SHOT = len(sys.argv) > 4 and sys.argv[4] == 'shots'
issues = []

async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        p = await br.new_page(viewport={'width': 1280, 'height': 800})
        cur = {'c': ''}
        p.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and 'status of 404' not in m.text and issues.append((cur['c'], 'console', m.text[:300])))
        p.on('pageerror', lambda e: issues.append((cur['c'], 'pageerror', str(e)[:300])))
        await p.goto(URL)
        await p.wait_for_function("typeof CITIES !== 'undefined' && CITIES.length > 0 && window.CityView", timeout=60000)
        await p.wait_for_timeout(1500)
        for name in CITIES:
            for y in YEARS:
                cur['c'] = f'{name} {y}'
                r = await p.evaluate(f"""async () => {{ const c = CITIES.find(x => x.n === {json.dumps(name)}); if (!c) return {{err: 'no city'}};
                    await CityView.open(c, {y}); const b = CityView._built();
                    const plan = b && b.notes.find(n => n.startsWith('Real plan')); return {{ plan: plan || null, lm: b ? b.landmarks.length : -1 }}; }}""")
                if r.get('err'): issues.append((cur['c'], 'open', r['err'])); continue
                print(f"{name:12} {y}: {r['plan']}", flush=True)
                if SHOT:
                    await p.evaluate('CityView._top(2400)'); await p.wait_for_timeout(900)
                    await p.screenshot(path=f"{OUT}/{name.replace(' ', '_').replace('.', '')}-{y}.png")
                await p.evaluate('CityView.close()')
        await br.close()
    print('ISSUES', json.dumps(issues, indent=1))

asyncio.run(main())
