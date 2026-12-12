import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        for y in (1800, 1850, 1870):
          r = await p.evaluate(f"""(()=>{{localStorage.clear(); newGame('PRU'); const t={y}; const sh=sharesOf(effHexes(t)); return sh.map(e=>{{const c=e[0],s=CINFO[c].s; const a=e[1], w=shareAt(e,t), all=countryCityPop(c,t); return [CINFO[c].name||c, +(a).toFixed(3), +w.toFixed(3), s? +(sv(s.pop,t)*s.f*w/1e6).toFixed(2):0, s? +(sv(s.pop,t)*s.f/1e6).toFixed(2):0, e[2].map(x=>x.n+':'+Math.round(cityPop(x,t))).join(','), Math.round(all)]}})}})()""")
          print(y, sum(x[3] for x in r))
          for x in r: print('  ', x)
        await br.close()
asyncio.run(main())
