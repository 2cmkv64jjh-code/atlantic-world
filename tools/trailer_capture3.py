# World-build map shots for the trailer (s1, s2, s3_*). Serve the game on PORT (default 8766) first.
import asyncio, os
from playwright.async_api import async_playwright
OUT='/home/claude/ad/w/'; PORT=os.environ.get('PORT','8766')
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1440,'height':900}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto(f'http://localhost:{PORT}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=100000); await p.wait_for_timeout(2000)
        await p.evaluate("enterExplore(1700)"); await p.wait_for_timeout(9000)
        print(await p.evaluate("JSON.stringify({nations:NATIONS.length, events:EVENTS.length, great:GREAT.length, cities:CITIES.length, battles:BATTLES.length})"))
        await p.evaluate("document.body.classList.add('touring'); ['rail','road','sea','air'].forEach(k=>setLayer(k,1)); ['power','battles','night'].forEach(k=>setLayer(k,0))")
        async def shot(name, lon, lat, d, y, pre=''):
            await p.evaluate(f"(()=>{{{pre}; $('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(6500)
            await p.screenshot(path=OUT+name+'.png')
        await shot('s1', 40, 24, 15000, 1700)
        await shot('s2', 118, 33, 3200, 1900)
        await shot('s3_1750', 75, 20, 7500, 1750)
        await shot('s3_1880', 75, 20, 7500, 1880)
        await shot('s3_1990', 75, 20, 7500, 1990)
        await shot('s3_lens', 137, 36, 2200, 1975, "setLayer('power',1); setLayer('battles',1)")
        print(errs); await br.close()
asyncio.run(main())
