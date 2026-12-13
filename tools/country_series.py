import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000)
        for code in ['GBR','IRL','FRA','ESP','NLD','SWE','PRT','DNK','NOR','AUT','HUN','CZE','ITA','USA','MEX','CAN','TUR','BEL','CHE','FIN']:
            print(code, await p.evaluate(f"(()=>{{const c=CTAB.indexOf('{code}'); const s=CINFO[c].s; if(!s) return 'none'; return [1700,1750,1800,1850,1900,1950].map(t=>+(sv(s.pop,t)*s.f/1e6).toFixed(2)).join(' ')}})()"))
        await br.close()
asyncio.run(main())
