# City, street and great-person shots for the trailer.
import asyncio
from playwright.async_api import async_playwright
OUT='/home/claude/ad/'
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await br.new_context(viewport={'width':1440,'height':900}, device_scale_factor=2); q = await ctx.new_page(); errs=[]; q.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await q.goto('http://localhost:8765/index.html'); await q.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=100000); await q.wait_for_timeout(1500)
        await q.evaluate("(()=>{localStorage.clear(); newGame('FRA');})()"); await q.wait_for_timeout(2500)
        await q.evaluate("(()=>{state.queue=[]; state.gpq=[GREAT.find(g=>/Curie|Pasteur|Newton/.test(g.n)).id]; showGreat();})()"); await q.wait_for_timeout(800)
        await q.locator('#modal .card').first.screenshot(path=OUT+'s5_gp.png', timeout=8000)
        print('gp ok', errs); await ctx.close()
        p = await br.new_page(viewport={'width':1440,'height':900}); p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=100000); await p.wait_for_timeout(2000)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
        HIDE = "(()=>{const s=document.createElement('style'); s.id='adhide'; s.textContent='.cv-card,.cv-notes,.cv-bar,.cv-walk,.cv-cmpw{visibility:hidden!important}'; document.head.append(s);})()"
        for city, yr, tod in [('Paris',1890,0.40),('New York',1930,0.70)]:
            await p.evaluate(f"CityView.open(CITIES.find(x=>x.n==='{city}'), {yr})"); await p.wait_for_timeout(6000)
            await p.evaluate(f"(()=>{{const a=document.querySelector('#cv-auto'); if(a.checked) a.click(); const t=document.querySelector('#cv-tod'); t.value={tod}; t.dispatchEvent(new Event('input'));}})()")
            await p.evaluate(HIDE); await p.wait_for_timeout(2500); await p.screenshot(path=OUT+f's4_{city[:3]}_over.png')
            await p.evaluate("document.querySelector('#adhide').remove()")
            await p.click('#cv-street'); await p.wait_for_timeout(3500)
            for k in range(3):
                await p.evaluate(HIDE); await p.wait_for_timeout(2500); await p.screenshot(path=OUT+f's4_{city[:3]}_st{k}.png'); await p.evaluate("document.querySelector('#adhide').remove()")
                b = p.locator('#cv-walk button[data-k=n]')
                if await b.count(): await b.click(); await p.wait_for_timeout(3000)
            await p.evaluate("CityView.close()"); await p.wait_for_timeout(800)
        print(errs); await br.close()
asyncio.run(main())
