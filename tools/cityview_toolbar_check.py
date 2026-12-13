import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for w in (1440, 1280, 1024, 390):
            p = await br.new_page(viewport={'width':w,'height':900 if w>500 else 844}); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("window.CityView && typeof CITIES!=='undefined'", timeout=120000)
            await p.evaluate("CityView.open(CITIES.find(x=>x.n==='London'), 1900)"); await p.wait_for_timeout(3500)
            print(w, await p.evaluate("(()=>{const b=document.querySelector('#cv-close').getBoundingClientRect(), bar=document.querySelector('.cv-bar').getBoundingClientRect(); return {close:[Math.round(b.left),Math.round(b.right)], bar:[Math.round(bar.left),Math.round(bar.right),Math.round(bar.height)], sw:document.querySelector('.cv-bar').scrollWidth}})()"))
            if w==1440: await p.screenshot(path='/tmp/cvbar.jpg', type='jpeg', quality=70, clip={'x':0,'y':820,'width':1440,'height':80})
            await p.close()
        await br.close()
asyncio.run(main())
