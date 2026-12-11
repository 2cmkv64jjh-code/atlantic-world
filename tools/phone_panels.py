import asyncio
from playwright.async_api import async_playwright
PANELS = ['showResearch()','showCivics()','showBuild()','showDiplomacy()','showNation()','showWorld()','showCities()','showAdvisors()','showHelp()','showCity(CITIES.find(c=>c.n==="Chicago"))','showStart()','showNationPick()']
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await br.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True)
        p = await ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.on('console', lambda m: m.type=='error' and errs.append(m.text[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000); await p.wait_for_timeout(2500)
        await p.screenshot(path='/tmp/ph/00_load.jpg', type='jpeg', quality=60)
        await p.evaluate("localStorage.clear(); newGame('USA')"); await p.wait_for_timeout(500)
        await p.evaluate("(()=>{state.year=1900; for (const t of TECHS) if (t.y<=1900) state.techs[t.id]=1; state.prod=300; state.cul=200; state.queue=[]; document.querySelector('#modal').className='modal'; setYear(1900); draw();})()"); await p.wait_for_timeout(800)
        await p.screenshot(path='/tmp/ph/01_map.jpg', type='jpeg', quality=60)
        for i,f in enumerate(PANELS):
            try: await p.evaluate(f)
            except Exception as e: print('ERR', f, str(e)[:150]); continue
            await p.wait_for_timeout(700)
            ov = await p.evaluate("""(()=>{const W=innerWidth, bad=[]; for (const el of document.querySelectorAll('#panel *, #modal *')) { const r=el.getBoundingClientRect(); if (r.width>0 && el.offsetParent && (r.right>W+1 || r.left<-1) && getComputedStyle(el).position!=='fixed') bad.push((el.className||el.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right)); } return [...new Set(bad)].slice(0,6)})()""")
            print(f, 'overflow:', ov)
            await p.screenshot(path=f'/tmp/ph/{i+2:02d}_{f.split("(")[0]}.jpg', type='jpeg', quality=60)
            await p.evaluate("(()=>{try{closePanel()}catch(e){}; const m=document.querySelector('#modal'); if(m) m.className='modal';})()"); await p.wait_for_timeout(300)
        print(errs); await br.close()
asyncio.run(main())
