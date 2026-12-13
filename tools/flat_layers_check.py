import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        # phone, flat map
        ctx = await br.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True); p = await ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3", timeout=100000); await p.wait_for_timeout(1500)
        await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(2500)
        await p.evaluate("['power','battles','sea'].forEach(k=>setLayer(k,1))")
        await p.evaluate("(()=>{$('#slider').value=1916; setYear(1916); const [x,z]=projectLL(4,50); cam.s=0.9; cam.x=x; cam.y=z; draw(); drawLayersUI();})()"); await p.wait_for_timeout(2500)
        await p.screenshot(path='/tmp/a2_m.jpg', type='jpeg', quality=75)
        print('m', await p.evaluate("(()=>{const b=document.querySelector('#layers'); const r=b.getBoundingClientRect(); return [getComputedStyle(b).display, r.top|0, r.bottom|0, b.children.length]})()"), errs)
        await ctx.close()
        p = await br.new_page(viewport={'width':1440,'height':900}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=100000); await p.wait_for_timeout(2000)
        await p.evaluate("enterExplore(1816)"); await p.wait_for_timeout(9000); await p.evaluate("['power','battles','sea'].forEach(k=>setLayer(k,1))")
        for name,lon,lat,d,y in [('wat',4.4,50.6,500,1816),('eu',8,49,2600,1916)]:
            await p.evaluate(f"(()=>{{$('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(3500)
            await p.screenshot(path=f'/tmp/a2_d_{name}.jpg', type='jpeg', quality=72)
        await p.keyboard.press('t'); await p.wait_for_timeout(2500); await p.screenshot(path='/tmp/a2_d_2d.jpg', type='jpeg', quality=72)
        print('d', errs); await br.close()
asyncio.run(main())
