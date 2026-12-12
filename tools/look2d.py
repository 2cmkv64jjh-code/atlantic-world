import asyncio
from playwright.async_api import async_playwright
SHOTS=[('us1950',1950,-90,38,0.11),('eu1900',1900,8,50,0.14),('ne2020',2020,-75,41,0.45)]
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for vp,tag in [({'width':1440,'height':900},'d'),({'width':390,'height':844},'m')]:
            p = await br.new_page(viewport=vp); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000); await p.wait_for_timeout(3000)
            await p.evaluate("enterExplore(1900); if (window.V3 && V3.active) V3.exit()"); await p.wait_for_timeout(800)
            for n,y,lon,lat,sc in SHOTS:
                await p.evaluate(f"(()=>{{const [x,yy]=projectLL({lon},{lat}); setYear({y}); cam.x=x; cam.y=yy; cam.s={sc}*(innerWidth<700?0.6:1); clampCam(); draw();}})()"); await p.wait_for_timeout(1200)
                await p.screenshot(path=f'/tmp/l2_{tag}_{n}.jpg', type='jpeg', quality=65)
            print(tag, errs); await p.close()
        await br.close()
asyncio.run(main())
