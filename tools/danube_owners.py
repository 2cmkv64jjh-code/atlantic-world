import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000)
        print(await p.evaluate("""(()=>{const out=[]; for(const n of ['Brașov','Sibiu','Cluj-Napoca','Timișoara','Chernivtsi','Novi Sad','Subotica']){const c=CITIES.find(x=>x.n===n); if(!c){out.push(n+' ?');continue;} out.push(n+' cty='+CTAB[CTY[c.h]]+' ll='+llOf(c.h).map(v=>v.toFixed(2))+' : '+[1700,1720,1783,1815,1878,1905,1914,1920].map(y=>{const v=POL[snapIndex(y)][c.h]; return y+'='+(v>=0?G.pnames[v]:v)}).join(' '))} return out.join('\\n')})()"""))
        await br.close()
asyncio.run(main())
