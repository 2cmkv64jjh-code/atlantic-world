# All twelve stills of the trailer from the game as it looks now: python3 tools/trailer_capture5.py [name ...]
# Serve the game on PORT (default 8765) first. Writes JPEGs of 1920 x 1200 (cards: 1560 wide) to OUT.
import asyncio, os, sys
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/art/trailer5/'); PORT = os.environ.get('PORT', '8765'); os.makedirs(OUT, exist_ok=True); WANT = set(sys.argv[1:])
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
def on(*n): return not WANT or any(x in WANT for x in n)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        if on('s1', 's2', 's3_1750', 's3_1880', 's3_1990', 's3_lens', 's6_battle', 's6_battle2'):
            p = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1.3334); p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.set_default_timeout(180000)
            await p.add_init_script('window.V3_KEEP = 1'); await p.goto(f'http://localhost:{PORT}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active"); await p.wait_for_timeout(2000)
            await p.evaluate("enterExplore(1700)"); await p.wait_for_timeout(9000)
            await p.evaluate("document.body.classList.add('touring'); ['rail','road','sea','air'].forEach(k=>setLayer(k,1)); ['power','battles','night'].forEach(k=>setLayer(k,0))")
            async def shot(name, lon, lat, d, y, pre=''):
                if not on(name): return
                await p.evaluate(f"(()=>{{{pre}; $('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(9000)
                await p.screenshot(path=OUT + name + '.jpg', type='jpeg', quality=93); print(name, flush=True)
            await shot('s1', 40, 24, 13500, 1700)
            await shot('s2', 118, 33, 3400, 1900)
            await shot('s3_1750', 78, 22, 7000, 1750)
            await shot('s3_1880', 78, 22, 7000, 1880)
            await shot('s3_1990', 78, 22, 7000, 1990)
            await shot('s3_lens', 137, 36, 2200, 1975, "setLayer('power',1); setLayer('battles',1)")
            if on('s6_battle', 's6_battle2'):
                await p.evaluate("document.body.classList.remove('touring'); setLayer('power',0); setLayer('battles',0); $('#slider').value=1815; setYear(1815); window.BV_FORCE3=1; openBattle('Waterloo')"); await p.wait_for_timeout(28000)
                for n, ph in (('s6_battle', 2), ('s6_battle2', 5)):
                    if on(n): await p.evaluate(f"bvGo({ph})"); await p.wait_for_timeout(14000); await p.screenshot(path=OUT + n + '.jpg', type='jpeg', quality=93); print(n, flush=True)
            await p.close()
        if on('s5_ev', 's5_gp'):
            q = await br.new_page(viewport={'width': 620, 'height': 1000}, device_scale_factor=3); q.on('pageerror', lambda e: errs.append(str(e)[:300])); q.set_default_timeout(120000)
            await q.goto(f'http://localhost:{PORT}/index.html'); await q.wait_for_function("typeof CITIES!=='undefined' && CITIES.length>600"); await q.wait_for_timeout(1500)
            await q.evaluate("(()=>{localStorage.clear(); newGame('GBR'); state.year=1815; setYear(1815); state.queue=[EVENTS.findIndex(e=>e.t==='Congress of Vienna')]; nextEvent();})()"); await q.wait_for_timeout(40000)
            if on('s5_ev'): await q.locator('#modal .card').first.screenshot(path=OUT + 's5_ev.jpg', type='jpeg', quality=93); print('s5_ev', flush=True)
            if on('s5_gp'):
                await q.evaluate("(()=>{state.year=1705; setYear(1705); state.queue=[]; state.gpq=['newton']; showGreat();})()"); await q.wait_for_timeout(9000)
                await q.locator('#modal .card').first.screenshot(path=OUT + 's5_gp.jpg', type='jpeg', quality=93); print('s5_gp', flush=True)
            await q.close()
        print('errors', errs); await br.close()
asyncio.run(main())
