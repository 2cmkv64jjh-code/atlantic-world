import asyncio
from playwright.async_api import async_playwright
REAL={('USA',1776):2.5,('USA',1800):5.3,('USA',1850):23.2,('PRU',1800):9.8,('PRU',1850):16.3,('SAR',1850):4.9,('SAR',1776):3.0,('GBR',1950):50.6,('GBR',1850):27.4,('RUS',1850):None}
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        for w in [0, 0.4, 0.55, 0.65, 0.75]:
            row=[]; err=0
            for (n,y),r in REAL.items():
                v = await p.evaluate(f"(()=>{{window.W_CITY={w}; for (const k in ccityCache) delete ccityCache[k]; localStorage.clear(); newGame('{n}'); return playerReal({y}).pop/1e6}})()")
                row.append(f"{n}{y}:{v:.1f}" + (f"/{r}" if r else '')); 
                if r: err += abs(__import__('math').log(v/r))
            print(w, round(err,2), ' '.join(row))
        await br.close()
asyncio.run(main())
