import asyncio
from playwright.async_api import async_playwright
V=[(1950,-90,38),(1950,30,40),(1950,2,47),(1950,-100,22),(1861,-85,35),(1861,10,50),(2016,-3,53),(2016,-75,45),(2010,-4,40)]
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(500)
        for y,lon,lat in V:
            r = await p.evaluate(f"(()=>{{const [x,yy]=projectLL({lon},{lat}); setYear({y}); V3.update(); V3._look(x,yy,4000); return [...viewCodes({y})].join(',')+' → '+yearSub({y})}})()")
            print(y, lon, lat, r)
        await p.evaluate("V3.exit()"); await p.wait_for_timeout(500)
        r = await p.evaluate("(()=>{const [x,yy]=projectLL(30,40); cam.x=x; cam.y=yy; setYear(1950); return '2D: '+[...viewCodes(1950)].join(',')+' → '+yearSub(1950)})()"); print(r)
        print(errs); await br.close()
asyncio.run(main())
