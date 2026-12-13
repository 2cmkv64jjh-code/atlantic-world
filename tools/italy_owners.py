import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000)
        print(await p.evaluate("""(()=>{const out=[]; for(const n of ['Naples','Palermo','Bari','Milan','Brussels','Belgrade','Parma','Florence','Mantua']){const c=CITIES.find(x=>x.n===n); if(!c){out.push(n+' ?');continue;} out.push(n+': '+[1700,1715,1720,1742,1783,1800].map(y=>{const v=POL[snapIndex(y)][c.h]; return y+'='+(v>=0?G.pnames[v]:v)}).join(' '))} out.push(JSON.stringify(G.pnames.filter(n=>/Naples|Sicil|Tuscan|Parma|Modena|Venice|Genoa|Papal/i.test(n)))); return out.join('\\n')})()"""))
        await br.close()
asyncio.run(main())
