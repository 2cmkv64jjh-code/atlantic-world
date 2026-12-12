import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
        for n,y,d in [('London',1965,450),('Chicago',1975,450)]:
            await p.evaluate(f"(()=>{{const c=CITIES.find(x=>x.n==='{n}'); $('#slider').value={y}; setYear({y}); V3.update(); V3.glide(c.x,c.y,{d},200);}})()"); await p.wait_for_timeout(3000)
            await p.screenshot(path=f'/tmp/apt_{n}.jpg', type='jpeg', quality=70)
        print(await p.evaluate("V3._perf ? JSON.stringify(V3._perf()) : ''"))
        print(errs); await br.close()
asyncio.run(main())
