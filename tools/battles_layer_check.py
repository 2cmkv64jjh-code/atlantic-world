import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1815)"); await p.wait_for_timeout(9000)
        await p.evaluate("setLayer('battles',1); setLayer('sea',1)")
        for tag, lon, lat, d, y in [('be1815',4.0,50.4,900,1815), ('us1863',-76.5,40.5,1500,1863)]:
            await p.evaluate(f"(()=>{{$('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(3500)
            print(tag, await p.evaluate("[...document.querySelectorAll('#layers button')].map(b=>b.innerText.replace(/\\s+/g,' ')).filter(t=>/Battles|Sea/.test(t)).join(' | ')"))
            await p.screenshot(path=f'/tmp/bt_{tag}.jpg', type='jpeg', quality=70)
        print(await p.evaluate("JSON.stringify(V3._perf(30))"))
        print(errs); await br.close()
asyncio.run(main())
