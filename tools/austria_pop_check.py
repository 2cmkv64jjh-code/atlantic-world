import asyncio
from playwright.async_api import async_playwright
REAL={1700:9.0,1750:14.0,1800:23.0,1850:36.0,1900:45.2,1910:51.4}
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200])); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        await p.evaluate("localStorage.clear(); newGame('AUT')")
        for y,r in REAL.items():
            v = await p.evaluate(f"playerReal({y}).pop/1e6"); print(y, round(v,1), '/', r)
        print('DW', await p.evaluate("JSON.stringify(polityStats(G.pnames.indexOf('Duchy of Warsaw'),1810))"))
        print(errs); await br.close()
asyncio.run(main())
