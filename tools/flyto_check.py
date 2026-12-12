import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for vp,tag in [({'width':1280,'height':800},'d'),({'width':390,'height':844},'m')]:
            p = await br.new_page(viewport=vp); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000); await p.wait_for_timeout(2500)
            await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
            print(tag, 'options', await p.evaluate("$('#flyto').options.length"))
            for nid,y in [('MEX',1850),('SWE',1905),('USA',1790)]:
                await p.evaluate(f"(()=>{{$('#slider').value={y}; setYear({y});}})()")
                await p.select_option('#flyto', nid); await p.wait_for_timeout(4500)
                print(tag, nid, y, await p.evaluate(f"[[...viewCodes({y})].join(), $('#yearsub').textContent, document.querySelectorAll('#ticks i').length, $('#flyto').value]"))
            await p.screenshot(path=f'/tmp/flyto_{tag}.jpg', type='jpeg', quality=65)
            print(errs); await p.close()
        await br.close()
asyncio.run(main())
