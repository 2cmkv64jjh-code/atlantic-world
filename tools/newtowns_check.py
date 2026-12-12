import asyncio
from playwright.async_api import async_playwright
T=['Port St. Lucie','Ciudad Obregón','Los Mochis','Poza Rica','Lázaro Cárdenas','Yellowknife','Timmins','Whitehorse','Stevenage','Telford','Salzgitter','Lelystad','Gdańsk','Gdynia','Latina','Naberezhnye Chelny']
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000)
        for n in T:
            print(await p.evaluate(f"(()=>{{const c=CITIES.find(x=>x.n==={n!r}); if(!c) return {n!r}+' MISSING'; const first=[...Array(361).keys()].map(k=>1700+k).find(y=>cityPop(c,y)>=1); return c.n+' f'+(c.f||'-')+' first≥1k '+first+' | '+[1930,1950,1975,2000,2025].map(y=>y+':'+Math.round(cityPop(c,y))+'k/'+(pcode(polAt(snapIndex(y),c.h))||'-')).join(' ')}})()"))
        print(errs); await br.close()
asyncio.run(main())
