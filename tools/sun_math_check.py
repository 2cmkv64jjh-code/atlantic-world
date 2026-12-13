import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof sunPos==='function' && typeof CITIES!=='undefined'", timeout=120000)
        # maths check: noon altitude = 90 - |lat - dec|
        print(await p.evaluate("""(()=>{const r=180/Math.PI, f=(lat,doy,h)=>{const s=sunPos(lat,doy,h); return (s.alt*r).toFixed(1)+'°/'+(s.az*r).toFixed(0)+'°'};
          return 'London noon Jun21 '+f(51.5,172,12)+' (expect ~62°, az 0=south) | Dec21 '+f(51.5,355,12)+' (~15°) | Mexico City Jun21 '+f(19.4,172,12)+' (~86°) | Oslo Dec21 15h '+f(59.9,355,15)+' (below 0) | London Jun21 9h '+f(51.5,172,9)+' (east = negative az) | dir noon '+sunDir(51.5,172,12).map(v=>v.toFixed(2))})()"""))
        print(errs); await br.close()
asyncio.run(main())
