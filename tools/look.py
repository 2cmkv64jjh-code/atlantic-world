"""Screenshots for a visual review: for each city:year, an aerial, a mid view and a street view."""
import asyncio, json, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && CITIES.length && window.CityView", timeout=60000)
        for a in sys.argv[1].split(','):
            n, y = a.split(':'); tag=f"{sys.argv[2]}-{n.replace(' ','_')}-{y}"
            await p.evaluate(f"async()=>{{await CityView.open(CITIES.find(x=>x.n=={json.dumps(n)}),{y})}}")
            await p.evaluate("document.querySelectorAll('.cv-notes,.cv-card').forEach(e=>e.style.display='none')")
            await p.wait_for_timeout(1200); await p.screenshot(path=f"{tag}-a.png")
            await p.evaluate("document.querySelector('#cv-street')?.click()")
            await p.wait_for_timeout(2500); await p.screenshot(path=f"{tag}-s.png")
            await p.evaluate("CityView.close()")
        print('errors', errs); await br.close()
asyncio.run(main())
