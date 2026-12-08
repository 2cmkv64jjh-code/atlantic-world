"""Then & Now time-lapse: build the frames, play, scrub, go back; screenshots and errors."""
import asyncio, json, sys
from playwright.async_api import async_playwright
async def main():
    city, now, then, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    vw = json.loads(sys.argv[5]) if len(sys.argv) > 5 else {'width': 1280, 'height': 800}
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await br.new_context(viewport=vw, has_touch=vw['width'] < 700, is_mobile=vw['width'] < 700)
        p = await ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && CITIES.length && window.CityView", timeout=60000)
        await p.evaluate(f"async()=>{{await CityView.open(CITIES.find(x=>x.n=={json.dumps(city)}),{now});}}"); await p.wait_for_timeout(1000)
        await p.evaluate(f"CityView.thenNow({then})"); await p.wait_for_selector('[data-x=lapse]', timeout=60000)
        await p.click('[data-x=lapse]'); await p.wait_for_selector('.cv-lp', timeout=180000)
        n = await p.evaluate("document.querySelector('.cv-lp input').max"); print('frames', int(n) + 1)
        await p.wait_for_timeout(4000); await p.screenshot(path=f'{out}-1.png'); print('at', await p.evaluate("document.querySelector('.lp-yy').textContent"))
        await p.evaluate("(()=>{const r=document.querySelector('.cv-lp input');r.value=r.max;r.dispatchEvent(new Event('input'))})()"); await p.wait_for_timeout(1000)
        await p.screenshot(path=f'{out}-2.png'); print('end', await p.evaluate("document.querySelector('.lp-yy').textContent"))
        await p.click('[data-x=back]'); await p.wait_for_timeout(8000); await p.screenshot(path=f'{out}-3.png'); print('back', await p.evaluate("[document.querySelector('#cv-cmpw').className, !!document.querySelector('.cv-div'), getComputedStyle(document.querySelector('.cv-div')).display, document.querySelector('.cv-div').getBoundingClientRect().width]"))
        await p.evaluate("CityView.close()"); print('errors', errs); await br.close()
asyncio.run(main())
