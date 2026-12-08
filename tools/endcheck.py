import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1200,'height':800}); errs=[]
        p.on('pageerror', lambda e: errs.append(str(e)))
        await p.goto('http://localhost:8765/index.html')
        await p.wait_for_function("typeof NATIONS!=='undefined' && typeof newGame==='function' && typeof CITIES!=='undefined' && CITIES.length", timeout=60000)
        for nat in ['USA','CAN','MEX']:
            await p.evaluate(f"localStorage.clear(); newGame('{nat}'); $('#modal').className='modal'; state.queue=[]")
            lab = await p.evaluate("$('#yearsub').textContent")
            await p.evaluate("state.year = state.year + 5*Math.floor((2059-state.year)/5); state.queue=[]; state.squeue=[]; state.eraSeen=4; refreshHUD()")
            lab2 = await p.evaluate("$('#yearsub').textContent"); y0 = await p.evaluate('state.year')
            await p.evaluate("endTurn()"); await p.wait_for_timeout(300)
            for _ in range(10):
                b = await p.query_selector('#modal .choices button')
                if not b: break
                await b.click(); await p.wait_for_timeout(200)
            r = await p.evaluate("({y: state.year, lab: $('#yearsub').textContent, end: $('#modal').innerText.slice(0,40)})")
            print(nat, '| start:', lab, '| before:', y0, lab2, '| after:', r)
        print('errors', errs); await br.close()
asyncio.run(main())
