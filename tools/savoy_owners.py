import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        print(await p.evaluate("""(()=>{const at=(lon,lat)=>{const [x,y]=projectLL(lon,lat); return pickHex(x,y)}; const out=[];
          for (const [n,lon,lat] of [['Sardinia',9.0,40.0],['Cagliari',9.1,39.25],['Geneva',6.14,46.2],['Nice',7.27,43.7],['Montferrat',8.4,45.0],['Novara',8.62,45.45]]) { const h=at(lon,lat); out.push(n+' cty='+(CTY[h]>=0?CTAB[CTY[h]]:CTY[h])+' '+[1700,1715,1742,1783,1800,1815,1850].map(y=>{const v=POL[snapIndex(y)][h]; return y+'='+(v>=0?G.pnames[v]:v)}).join(' ')); }
          localStorage.clear(); newGame('SAR'); const hs=new Set(effHexes(1776)); out.push('SAR1776 has Sardinia tile: '+hs.has(at(9.0,40.0))+', effHexes '+hs.size);
          return out.join('\\n')})()"""))
        await br.close()
asyncio.run(main())
