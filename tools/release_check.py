# release check: every nation starts and plays a turn, every battle opens, a sample of city views across eras
import asyncio, random
from playwright.async_api import async_playwright
random.seed(7)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width':1280,'height':800}); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto(f'http://localhost:{__import__('os').environ.get('PORT', '8765')}/index.html'); await p.evaluate("localStorage.clear()"); await p.reload()
        await p.wait_for_function("typeof CITIES!=='undefined' && !!window.CityView && !!window.openBattle", timeout=120000); await p.wait_for_timeout(2000)
        nats = await p.evaluate("NATIONS.map(n=>n.id||n.c||n[0])")
        print('nations', len(nats), nats[:5])
        bad = []
        for nid in nats:
            e0 = len(errs)
            try:
                await p.evaluate(f"newGame({nid!r})"); await p.wait_for_timeout(1200)
                await p.evaluate("typeof endTurn==='function' ? endTurn() : null"); await p.wait_for_timeout(1500)
            except Exception as e: bad.append((nid, str(e)[:120]))
            if len(errs) > e0: bad.append((nid, errs[e0][:160]))
        print('NATION PROBLEMS', bad)
        nb = await p.evaluate("BATTLES.length"); bb = []
        for i in range(nb):
            e0 = len(errs)
            ok = await p.evaluate(f"(()=>{{try{{openBattle(BATTLES[{i}][0]); return true}}catch(e){{return String(e)}}}})()"); await p.wait_for_timeout(400)
            await p.evaluate("typeof closePanel==='function' && closePanel()")
            if ok is not True or len(errs) > e0: bb.append((i, ok if ok is not True else errs[e0][:120]))
        print('battles', nb, 'BATTLE PROBLEMS', bb)
        names = await p.evaluate("CITIES.map(c=>c.n)"); samp = random.sample(names, 24); cb = []
        for k, n in enumerate(samp):
            y = [1720, 1790, 1850, 1900, 1950, 2000, 2050][k % 7]; e0 = len(errs)
            try:
                await p.evaluate(f"CityView.open(CITIES.find(c => c.n === {n!r}), {y})"); await p.wait_for_timeout(5000)
                await p.keyboard.press('Escape'); await p.wait_for_timeout(800)
            except Exception as e: cb.append((n, y, str(e)[:120]))
            if len(errs) > e0: cb.append((n, y, errs[e0][:160]))
        print('cities', len(samp), 'CITY PROBLEMS', cb)
        print('ALL ERRORS', len(errs)); await br.close()
asyncio.run(main())
