# Airports move with the years: Paris (Le Bourget → Orly → CDG), Chicago (Midway → O'Hare), Berlin (Tempelhof → Tegel → BER)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
        for n,y in [('Paris',1945),('Paris',1960),('Paris',1990),('Chicago',1955),('Chicago',1975)]:
            await p.evaluate(f"(()=>{{const c=CITIES.find(x=>x.n==='{n}'); $('#slider').value={y}; setYear({y}); V3.update(); V3.glide(c.x,c.y,380,200);}})()"); await p.wait_for_timeout(3000)
            print(n, y, await p.evaluate(f"(()=>{{const a=airportAt('{n}',{y}); return a.name}})()"))
            await p.screenshot(path=f'/tmp/apt_{n}_{y}.jpg', type='jpeg', quality=70)
        print(await p.evaluate("V3._perf ? JSON.stringify(V3._perf()) : ''"))
        print('errors', errs); await br.close()
asyncio.run(main())
