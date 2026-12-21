# Retake of the trailer's map stills (s1, s2, s3_*) with era city names, and the Waterloo stills with placed unit labels.
# Serve the game on PORT (default 8766) first. Writes PNGs to OUT, then convert to WebP and upload to the trailer.
import asyncio, os
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/home/claude/ad/w4/'); PORT = os.environ.get('PORT', '8766'); os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width': 1440, 'height': 900}); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto(f'http://localhost:{PORT}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=100000); await p.wait_for_timeout(2000)
        await p.evaluate("enterExplore(1700)"); await p.wait_for_timeout(9000)
        await p.evaluate("document.body.classList.add('touring'); ['rail','road','sea','air'].forEach(k=>setLayer(k,1)); ['power','battles','night'].forEach(k=>setLayer(k,0))")
        async def shot(name, lon, lat, d, y, pre=''):
            await p.evaluate(f"(()=>{{{pre}; $('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(6500)
            await p.screenshot(path=OUT + name + '.png')
        await shot('s1', 40, 24, 15000, 1700)
        await shot('s2', 118, 33, 3200, 1900)
        await shot('s3_1750', 75, 20, 7500, 1750)
        await shot('s3_1880', 75, 20, 7500, 1880)
        await shot('s3_1990', 75, 20, 7500, 1990)
        await p.evaluate("document.body.classList.remove('touring'); $('#slider').value=1815; setYear(1815)"); await p.wait_for_timeout(2000)
        await p.evaluate("openBattle('Waterloo')"); await p.wait_for_timeout(1500)
        await p.evaluate("bvGo(2)"); await p.wait_for_timeout(3600); await p.screenshot(path=OUT + 's6_battle.png')
        await p.evaluate("bvGo(5)"); await p.wait_for_timeout(3600); await p.screenshot(path=OUT + 's6_battle2.png')
        print('errors', errs); await br.close()
asyncio.run(main())
