import asyncio, json, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1100,'height':700}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && CITIES.length && window.CityView", timeout=60000)
        for a in sys.argv[1].split(','):
            n, y = a.split(':')
            r = await p.evaluate(f"async()=>{{await CityView.open(CITIES.find(x=>x.n=={json.dumps(n)}),{y});const b=CityView._built();const o=b.notes.filter(t=>/tower|Skyline|skyline/i.test(t));return o}}")
            print(n, y, r, flush=True)
            if len(sys.argv) > 2: await p.wait_for_timeout(1500); await p.screenshot(path=f"{sys.argv[2]}-{n.replace(' ','_')}-{y}.png")
            await p.evaluate("CityView.close()")
        print('errors', errs); await br.close()
asyncio.run(main())
