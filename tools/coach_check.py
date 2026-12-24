# Plays the first-turn guide with real taps (phone and desktop), then checks difficulty, cultural works, victory panel and one save per nation.
import asyncio, os
from playwright.async_api import async_playwright
PORT = os.environ.get('PORT', '8765'); OUT = os.environ.get('OUT', '/tmp/rev/')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for tag, kw in [('ph', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)), ('dt', dict(viewport={'width': 1366, 'height': 768}))]:
            c = await b.new_context(**kw); pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(60000)
            await pg.goto(f'http://localhost:{PORT}/index.html'); await pg.wait_for_function("typeof newGame==='function' && typeof CITIES!=='undefined' && CITIES.length>600", timeout=90000); await pg.wait_for_timeout(5500)
            shot = lambda n: pg.screenshot(path=f'{OUT}{tag}_{n}.png')
            step = lambda: pg.evaluate("document.querySelector('#coach').innerText.replace(/\\n/g,' | ')")
            async def clear():
                for _ in range(12):
                    if not await pg.evaluate("$('#modal').classList.contains('open')"): break
                    await pg.locator('#modal .choices button').last.click(); await pg.wait_for_timeout(300)
            await pg.get_by_text('New Campaign').first.click(); await pg.locator('.diffs button').nth(2).click(); await pg.wait_for_timeout(400); await shot('pick')
            await pg.locator('.nat').first.click(); await pg.wait_for_timeout(2500); await clear(); await pg.wait_for_timeout(500); print(tag, 1, await step()); await shot('coach1')
            await pg.locator('#coach .btn').click(); await pg.wait_for_timeout(700); await pg.locator('.tech.av').first.click(); await pg.evaluate('closePanel()'); print(tag, 2, await step())
            await pg.locator('#coach .btn').click(); await pg.wait_for_timeout(700); await shot('civics'); await pg.locator('.civic button:not([disabled])').last.click(); await pg.evaluate('closePanel()'); print(tag, 3, await step())
            await pg.locator('#coach .btn').click(); await pg.wait_for_timeout(1500); await clear(); print(tag, 4, await step())
            await pg.locator('#coach .btn').click(); await pg.wait_for_timeout(700); await shot('build'); await pg.evaluate('closePanel()'); print(tag, 5, await step())
            await pg.locator('#coach .btn').click(); await pg.wait_for_timeout(9000); await shot('city'); await pg.evaluate('CityView.close()'); await pg.wait_for_timeout(1500); await clear(); print(tag, 6, await step()); await shot('coach6')
            await pg.locator('#coach .btn').click(); await pg.evaluate("state.cul=900;doCult('fair');doCult('arts');doCult('mission');showNation()"); await pg.wait_for_timeout(600); await shot('nation')
            print(tag, 'diff', await pg.evaluate('state.diff'), 'cult', await pg.evaluate('JSON.stringify(state.cult)'), 'coach hidden', await pg.evaluate("$('#coach').style.display"))
            await pg.evaluate("newGame('JPN')"); await pg.wait_for_timeout(500); await clear(); await pg.evaluate('endTurn()'); await clear(); print(tag, 'guide off for later games', await pg.evaluate("$('#coach').style.display"))
            await pg.reload(); await pg.wait_for_function("typeof savedGames==='function' && typeof CITIES!=='undefined' && CITIES.length>600 && $('#start .hero')", timeout=90000); await pg.wait_for_timeout(5500); await shot('start')
            await pg.get_by_text('Saved games').click(); await pg.wait_for_timeout(300); await shot('saves'); print(tag, 'saves', await pg.evaluate("savedGames().map(o=>o.natId+o.year+o.diff).join()"))
            await pg.locator('.nat').first.click(); await pg.wait_for_timeout(1500); print(tag, 'restored', await pg.evaluate('state.nat.id+state.year'), 'ERRS', errs); await c.close()
        await b.close()
asyncio.run(main())
