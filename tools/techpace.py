"""Fast campaign (no city visits): play each nation to 2060 choosing the first option on every card, and print the
year each modern tech was reached vs its real year. usage: python3 techpace.py FRA,RUS,MEX [tech,...]"""
import asyncio, sys
from playwright.async_api import async_playwright
NATS = sys.argv[1].split(','); WATCH = (sys.argv[2] if len(sys.argv) > 2 else 'railway,telephone,electricity,radio,flight,television,computer,internet,mobile,www,smartphone,deep_learning,llm').split(',')
JS_RESOLVE = """() => { for (let i = 0; i < 40; i++) { const m = document.querySelector('#modal'); if (!m || !m.classList.contains('open')) return;
  const b = m.querySelector('.choices button'); if (!b) return; const t = b.textContent; if (/Visit/.test(t) && m.querySelectorAll('.choices button').length > 1) m.querySelectorAll('.choices button')[1].click(); else b.click(); } }"""
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for nat in NATS:
            p = await br.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:150]))
            await p.goto(f'http://localhost:{__import__("os").environ.get("PORT", "8765")}/index.html'); await p.wait_for_function("typeof newGame === 'function'", timeout=60000)
            await p.evaluate(f"localStorage.clear(); newGame('{nat}')"); await p.wait_for_timeout(300)
            for _ in range(120):
                await p.evaluate(JS_RESOLVE)
                if await p.evaluate('state.over || state.year >= 2060'): break
                await p.evaluate('endTurn()'); await p.wait_for_timeout(30)
                if await p.evaluate('CityView.active'): await p.evaluate('CityView.close()')
            await p.evaluate(JS_RESOLVE)
            r = await p.evaluate("(w) => w.map(id => { const t = TECHS.find(x => x.id === id), s = state.techs[id]; return id + ' ' + (s ? s.y : '-') + '/' + t.y; })", WATCH)
            print(nat, state := await p.evaluate('state.year'), ' | '.join(r), errs[:2], flush=True); await p.close()
        await br.close()
asyncio.run(main())
