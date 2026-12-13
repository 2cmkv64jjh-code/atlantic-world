# Every playable nation's population against standard historical figures (millions; map-covered lands, colonies on the map included)
import asyncio, json
from playwright.async_api import async_playwright
REAL = {
 'FRA': {1700: 21.5, 1800: 29.0, 1850: 36.0, 1900: 43.5},          # 1850+: with Algeria (1850 ~2.5, 1900 ~4.7)
 'ESP': {1700: 13.0, 1800: 18.5},                                   # Spain + New Spain and the Caribbean
 'NLD': {1700: 1.9, 1800: 2.1, 1900: 5.1},
 'SWE': {1700: 2.6, 1800: 3.2, 1900: 5.1},
 'PRT': {1700: 2.0, 1800: 2.9, 1900: 5.4},
 'DNK': {1700: 1.3, 1800: 1.8, 1900: 2.5},
 'TUR': {1700: 24.0, 1800: 25.0, 1900: 24.0},
 'RUS': {1700: 15.5, 1800: 37.0, 1900: 112.0},
 'USA': {1800: 5.3, 1850: 23.2, 1900: 76.0},
 'MEX': {1830: 6.4, 1900: 13.6},
 'CAN': {1870: 3.7, 1900: 5.4},
 'GBR': {1700: 8.9, 1800: 16.0, 1900: 41.5},
 'AUT': {1750: 18.0, 1850: 36.0, 1910: 51.4},
 'PRU': {1750: 4.5, 1850: 16.3},
 'SAR': {1776: 3.0, 1850: 4.9},
}
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200])); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        print('ids', await p.evaluate("NATIONS.map(n=>n.id+':'+n.start).join(' ')"))
        worst = []
        for nat, pts in REAL.items():
            ok = await p.evaluate(f"(()=>{{try{{localStorage.clear(); newGame('{nat}'); return true}}catch(e){{return String(e)}}}})()")
            if ok is not True: print(nat, 'ERR', ok); continue
            row = []
            for y, r in pts.items():
                v = await p.evaluate(f"playerReal({y}).pop/1e6"); row.append(f'{y}:{v:.1f}/{r}'); worst.append((abs(v / r - 1), nat, y, round(v, 1), r))
            print(nat, ' '.join(row))
        print('WORST', sorted(worst, reverse=True)[:8]); print(errs); await br.close()
asyncio.run(main())
