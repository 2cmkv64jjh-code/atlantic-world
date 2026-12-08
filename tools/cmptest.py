import asyncio, json, sys
from playwright.async_api import async_playwright
async def main():
    city, now, then, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    vw = json.loads(sys.argv[5]) if len(sys.argv) > 5 else {'width': 1280, 'height': 800}
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await br.new_context(viewport=vw, has_touch=vw['width'] < 700, is_mobile=vw['width'] < 700, device_scale_factor=2 if vw['width'] < 700 else 1)
        p = await ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and '404' not in m.text and errs.append(m.text[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && CITIES.length && window.CityView", timeout=60000)
        await p.evaluate(f"async()=>{{const c=CITIES.find(x=>x.n=={json.dumps(city)});await CityView.open(c,{now});}}"); await p.wait_for_timeout(1500)
        await p.evaluate(f"CityView.thenNow({then})"); await p.wait_for_selector('.cv-pics', timeout=60000); await p.wait_for_timeout(800)
        await p.screenshot(path=f'{out}-a.png')
        box = await p.evaluate("(()=>{const r=document.querySelector('.cv-pics').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        await p.mouse.move(box[0] + box[2] * 0.5, box[1] + box[3] * 0.4); await p.mouse.down(); await p.mouse.move(box[0] + box[2] * 0.78, box[1] + box[3] * 0.4, steps=5); await p.mouse.up()
        await p.wait_for_timeout(300); await p.screenshot(path=f'{out}-b.png')
        w = await p.evaluate("document.querySelector('.cv-pics .a').style.width"); print('divider at', w, 'errors', errs)
        await br.close()
asyncio.run(main())
