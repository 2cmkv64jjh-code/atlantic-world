import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000)
        for y in (1783, 1793, 1800, 1807, 1809, 1815):
          r = await p.evaluate(f"""(()=>{{const t={y}; const sh=polityShares(snapIndex(t)); const out={{}}; for(const pid in sh) for(const e of sh[pid]) if(e[0]===23) out[G.pnames[pid]]=[+e[1].toFixed(3), e[2].map(c=>c.n).join(',')]; return [G.years? G.years[snapIndex(t)] : snapIndex(t), out]}})()""")
          print(y, json.dumps(r, ensure_ascii=False))
        await br.close()
asyncio.run(main())
