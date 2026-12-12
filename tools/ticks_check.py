import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for vp,tag in [({'width':1280,'height':800},'d'),({'width':390,'height':844},'m')]:
            p = await br.new_page(viewport=vp); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000); await p.wait_for_timeout(2500)
            await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
            await p.evaluate("(()=>{const [x,yy]=projectLL(-85,38); setYear(1900); if (window.V3&&V3.active){V3.update(); V3._look(x,yy,4000);} else {cam.x=x;cam.y=yy;draw();}})()"); await p.wait_for_timeout(2500)
            print(tag, await p.evaluate("[document.querySelectorAll('#ticks i').length, document.querySelectorAll('#ticks i.w').length]"))
            await p.screenshot(path=f'/tmp/ticks_{tag}.jpg', type='jpeg', quality=70)
            # click a tick: the Civil War
            await p.evaluate("(()=>{const k=EVENTS.findIndex(e=>e.t==='The Civil War'); jumpEvent(k);})()"); await p.wait_for_timeout(500)
            print(tag, await p.evaluate("[view.year, $('#slider').value, document.querySelector('#panel').innerText.slice(0,60)]"), errs)
            await p.close()
        await br.close()
asyncio.run(main())
