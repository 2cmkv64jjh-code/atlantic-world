import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto(f'http://localhost:{__import__("os").environ.get("PORT", "8765")}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        r = await p.evaluate("""(()=>{ const Y=G.years, out={};
          for (let i=0;i<N;i++){ if(!isLand(i)) continue; for (let k=1;k<Y.length-1;k++){ const a=POL[k-1][i], b=POL[k][i], c=POL[k+1][i]; if (a===c && b!==a && a>=0) { const key=Y[k]+'|'+G.pnames[a]+'|'+(b>=0?G.pnames[b]:'none'); (out[key]=out[key]||[]).push(i);} } }
          const res=Object.entries(out).filter(([k,v])=>v.length>=3).map(([k,v])=>{ const cs=CITIES.filter(c=>v.includes(c.h)).map(c=>c.n).slice(0,4); return [k, v.length, cs.join(',')]; }).sort((a,b)=>b[1]-a[1]);
          return {years:Y.join(','), res}; })()""")
        print(r['years']); 
        for x in r['res'][:60]: print(x)
        await br.close()
asyncio.run(main())
