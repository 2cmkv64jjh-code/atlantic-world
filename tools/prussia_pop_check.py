import asyncio
from playwright.async_api import async_playwright
REAL={1740:2.4,1750:4.1,1786:5.4,1800:9.8,1806:10.0,1810:4.9,1816:10.3,1850:16.3,1870:24.6}
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200])); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        await p.evaluate("localStorage.clear(); newGame('PRU')")
        for y,r in REAL.items():
            v = await p.evaluate(f"playerReal({y}).pop/1e6"); print(y, round(v,1), '/', r)
        print('DW', await p.evaluate("JSON.stringify(polityStats(G.pnames.indexOf('Duchy of Warsaw'),1810))"))
        print(errs); await br.close()
asyncio.run(main())
