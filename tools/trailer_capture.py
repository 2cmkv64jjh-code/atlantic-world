# Captures the real game screens for the trailer. Re-run after the game changes.
import asyncio
from playwright.async_api import async_playwright
OUT='/home/claude/ad/'
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1440,'height':900}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=100000); await p.wait_for_timeout(2000)
        await p.evaluate("enterExplore(1700)"); await p.wait_for_timeout(9000)
        await p.evaluate("document.body.classList.add('touring'); ['rail','road','sea','air'].forEach(k=>setLayer(k,1)); ['power','battles','night'].forEach(k=>setLayer(k,0))")
        async def shot(name, lon, lat, d, y, pre=''):
            await p.evaluate(f"(()=>{{{pre}; $('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(3800)
            await p.screenshot(path=OUT+name+'.png')
        await shot('s1', -32, 44, 8200, 1700)
        await shot('s2', 6, 49.5, 1500, 1900)
        await shot('s3_1750', -20, 46, 5200, 1750)
        await shot('s3_1880', -20, 46, 5200, 1880)
        await shot('s3_1990', -20, 46, 5200, 1990)
        await shot('s3_lens', 1, 51.5, 1500, 1975, "setLayer('power',1); setLayer('battles',1)")
        await p.evaluate("setLayer('power',0); setLayer('battles',0); document.body.classList.remove('touring')")
        # battle scene
        await p.evaluate("(()=>{openBattle('Waterloo'); bvPlay(); _bv.go(2,true);})()"); await p.wait_for_timeout(3600); await p.screenshot(path=OUT+'s6_battle.png')
        await p.evaluate("(()=>{_bv.go(5,true);})()"); await p.wait_for_timeout(3600); await p.screenshot(path=OUT+'s6_battle2.png'); await p.evaluate("closeBattle()")
        # street level
        await p.evaluate("CityView.open(CITIES.find(x=>x.n==='Paris'), 1890)"); await p.wait_for_timeout(5000)
        await p.evaluate("(()=>{const a=document.querySelector('#cv-auto'); if(a.checked) a.click(); const t=document.querySelector('#cv-tod'); t.value=0.42; t.dispatchEvent(new Event('input'));})()")
        await p.screenshot(path=OUT+'s4_over.png')
        await p.click('#cv-street'); await p.wait_for_timeout(3000); await p.click('#cv-walk button[data-k=n]'); await p.wait_for_timeout(6500)
        await p.evaluate("document.querySelector('#cv-walk').style.visibility='hidden'"); await p.wait_for_timeout(300); await p.screenshot(path=OUT+'s4.png')
        await p.evaluate("CityView.close()"); await p.wait_for_timeout(600)
        print(errs); await p.close()
        # UI cards at 2x
        ctx = await br.new_context(viewport={'width':1440,'height':900}, device_scale_factor=2); q = await ctx.new_page(); await q.goto('http://localhost:8765/index.html'); await q.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=100000); await q.wait_for_timeout(1500)
        await q.evaluate("(()=>{localStorage.clear(); newGame('FRA');})()"); await q.wait_for_timeout(2500)
        await q.evaluate("(()=>{const i=EVENTS.findIndex(e=>/Treaties of Tilsit|Waterloo|Congress of Vienna/.test(e.t)); state.queue=[i]; state.gpq=[]; state.eraSeen=eraIdx(state.year); nextEvent();})()"); await q.wait_for_timeout(800)
        print(await q.evaluate("document.querySelector('#modal').className + ' | ' + (document.querySelector('#modal .card')||{}).className"))
        c = q.locator('#modal .card').first
        if await c.count(): await c.screenshot(path=OUT+'s5_ev.png')
        await q.evaluate("(()=>{state.gpq=[GREAT.find(g=>/Curie|Pasteur|Newton/.test(g.n)).id]; showGreat();})()"); await q.wait_for_timeout(800)
        await q.locator('#modal .card').first.screenshot(path=OUT+'s5_gp.png')
        await br.close()
asyncio.run(main())
