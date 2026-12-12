import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
        await p.evaluate("(()=>{const [x,yy]=projectLL(-85,35); setYear(1861); V3.update(); V3._look(x,yy,4000);})()"); await p.wait_for_timeout(3500)
        print(await p.evaluate("[mode, view.year, typeof yearSub, yearSub(view.year), [...viewCodes(view.year)].join(), V3.center, projectLL(-85,35), !!window._subEvent, document.getElementById('yearbox').className, getComputedStyle(document.getElementById('yearbox')).pointerEvents, (()=>{const r=document.getElementById('yearbox').getBoundingClientRect(); const el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return el && (el.id||el.className)})()]"))
        await p.click('#yearbox', force=True); await p.wait_for_timeout(700)
        print(await p.evaluate("[document.querySelector('#panel').className, document.querySelector('#panel').innerText.slice(0,400)]"))
        await p.screenshot(path='/tmp/subev.jpg', type='jpeg', quality=70); print(errs); await br.close()
asyncio.run(main())
