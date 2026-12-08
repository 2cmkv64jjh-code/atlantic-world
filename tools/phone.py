import asyncio, json, sys, time
from playwright.async_api import async_playwright
OUT = sys.argv[1]
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
            user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        p = await ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && CITIES.length && window.CityView", timeout=90000)
        await p.wait_for_timeout(1500); await p.screenshot(path=f'{OUT}-1start.png')
        await p.evaluate("localStorage.clear(); newGame('USA'); document.querySelector('#modal').className='modal'; state.queue=[]"); await p.wait_for_timeout(1000)
        await p.screenshot(path=f'{OUT}-2map.png')
        ov = await p.evaluate("(()=>{const o=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.width>0&&r.right>innerWidth+2&&getComputedStyle(e).position!=='fixed')o.push(e.id||e.className);}return [...new Set(o)].slice(0,10)})()")
        print('overflow on map:', ov)
        t0 = time.time(); await p.evaluate("async()=>{await CityView.open(CITIES.find(x=>x.n==='New York'),2020);}"); await p.wait_for_timeout(2500)
        print('city open s', round(time.time() - t0, 1)); await p.screenshot(path=f'{OUT}-3city.png')
        fps = await p.evaluate("new Promise(r=>{let n=0;const t0=performance.now();function f(){n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r(n/3)}requestAnimationFrame(f)})")
        print('fps (software GL, relative only):', round(fps, 1))
        ov = await p.evaluate("(()=>{const o=[];for(const id of ['cv-card','cv-notes']){const e=document.getElementById(id);const r=e.getBoundingClientRect();o.push([id,Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)])}const b=document.querySelector('.cv-bar').getBoundingClientRect();o.push(['bar',Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]);return o})()")
        print('city panels', ov, 'errors', errs)
        await br.close()
asyncio.run(main())
