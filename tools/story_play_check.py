import asyncio, time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
        await p.evaluate("(()=>{const [x,yy]=projectLL(-85,38); $('#slider').value=1855; setYear(1855); if (window.V3&&V3.active){V3.update(); V3._look(x,yy,4000);} })()"); await p.wait_for_timeout(1500)
        await p.evaluate("window._log=[]; const o=setYear; window.setYear=function(t){_log.push([Math.round(performance.now()), t]); return o(t)}; togglePlay()")
        await p.wait_for_timeout(20000)
        await p.evaluate("togglePlay()")
        print(await p.evaluate("_log.map(x=>x[1]+'@'+x[0]).join(' ')"), await p.evaluate("$('#yearsub').textContent"))
        print(errs); await br.close()
asyncio.run(main())
