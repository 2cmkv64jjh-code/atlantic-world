import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active", timeout=120000); await p.wait_for_timeout(2500)
        await p.evaluate("enterExplore(1960)"); await p.wait_for_timeout(9000)
        await p.evaluate("setLayer('power',1)")
        for tag, lon, lat, d, y in [('uk1960',-1.5,52.5,1100,1960), ('pnw1960',-120,46.5,1300,1960), ('uk2030',-1.5,52.5,1100,2030)]:
            await p.evaluate(f"(()=>{{$('#slider').value={y}; setYear({y}); const [x,z]=projectLL({lon},{lat}); V3.glide(x,z,{d},200);}})()"); await p.wait_for_timeout(3500)
            print(tag, await p.evaluate(f"JSON.stringify(powerCounts({y}))"), await p.evaluate("[...document.querySelectorAll('#layers button')].map(b=>b.innerText.replace(/\\s+/g,' ')).filter(t=>/Power/.test(t)).join('')"))
            await p.screenshot(path=f'/tmp/pw_{tag}.jpg', type='jpeg', quality=70)
        print(errs); await br.close()
asyncio.run(main())
