import asyncio, random
from playwright.async_api import async_playwright
random.seed(3)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1440,'height':900}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.evaluate("localStorage.clear()"); await p.reload()
        await p.wait_for_function("typeof CITIES!=='undefined' && window.V3", timeout=120000); await p.wait_for_timeout(5000)
        await p.evaluate("newGame('FRA')"); await p.wait_for_timeout(2000)
        k=[0]; log=[]
        async def shot(n):
            k[0]+=1; await p.screenshot(path=f'/tmp/pt/{k[0]:02d}_{n}.png')
        visited=False
        for turn in range(14):
            for j in range(10):
                if await p.evaluate("!!(document.querySelector('#cv')&&document.querySelector('#cv').classList.contains('open'))"):
                    await shot(f't{turn}_city'); await p.click('text=Back to map'); await p.wait_for_timeout(800); log.append(f't{turn} left city; modal open={await p.evaluate("document.querySelector(\'#modal\').classList.contains(\'open\')")}'); continue
                if not await p.evaluate("document.querySelector('#modal').classList.contains('open')"): break
                title = await p.evaluate("(document.querySelector('#modal h2')||{}).textContent||''")
                bs = await p.query_selector_all('#modal .choices button')
                if not bs: bs = await p.query_selector_all('#modal button')
                if turn < 6 or random.random()<.3: await shot(f't{turn}_m{j}')
                pick = 0 if ('Visit' in (await bs[0].text_content()) and not visited) else random.randrange(len(bs))
                if 'Visit' in (await bs[0].text_content()): visited=True
                log.append(f't{turn} {title[:40]} -> {(await bs[pick].text_content())[:40]}')
                await bs[pick].click(); await p.wait_for_timeout(900)
            await p.click('text=End turn'); await p.wait_for_timeout(1800)
        await shot('end_map')
        for fn in ['showResearch','showCivics','showBuild','showNation','showDiplomacy','showWorld']:
            if await p.evaluate(f"typeof {fn}==='function'"):
                await p.evaluate(f"document.querySelector('#modal').className='modal'; {fn}()"); await p.wait_for_timeout(800); await shot(fn)
        print('\n'.join(log)); print('YEAR', await p.evaluate("state.year"), 'ERRS', errs); await br.close()
asyncio.run(main())
