import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for vp,tag in [({'width':1440,'height':900},'d'),({'width':390,'height':844},'m')]:
            ctx = await br.new_context(viewport=vp, has_touch=(tag=='m'), is_mobile=(tag=='m')); p = await ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.on('console', lambda m: errs.append('C:'+m.text[:150]) if m.type=='error' else None)
            await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
            await p.evaluate("enterExplore(1900)"); await p.wait_for_timeout(9000)
            await p.evaluate("['power','battles','sea','rail','road','air'].forEach(k=>setLayer(k,1))")
            shots=[('eu1900',8,49,2600,1900),('wat1816',4.4,50.6,500,1816),('us1950',-80,40,2200,1950),('eu2040',8,49,2600,2040),('world1750',-30,45,9000,1750)]
            for name,lon,lat,d,y in shots:
                await p.evaluate(f"(()=>{{$('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(3500)
                await p.screenshot(path=f'/tmp/au_{tag}_{name}.jpg', type='jpeg', quality=70)
            print(tag, await p.evaluate("(()=>{const b=document.querySelector('#layers').getBoundingClientRect(), bt=document.querySelector('#bottom').getBoundingClientRect(); return {layers:[b.top|0,b.bottom|0], bottomTop:bt.top|0, h:innerHeight}})()"))
            await p.evaluate("setLayer('night',1)"); await p.wait_for_timeout(2500); await p.screenshot(path=f'/tmp/au_{tag}_night.jpg', type='jpeg', quality=70); await p.evaluate("setLayer('night',0)")
            await p.keyboard.press('t'); await p.wait_for_timeout(2500); await p.screenshot(path=f'/tmp/au_{tag}_2d.jpg', type='jpeg', quality=70)
            print(tag, errs[:6]); await ctx.close()
        await br.close()
asyncio.run(main())
