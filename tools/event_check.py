import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        p = await br.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto(f'http://localhost:{__import__("os").environ.get("PORT", "8765")}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000); await p.wait_for_timeout(1500)
        r = await p.evaluate("""()=>{ localStorage.removeItem('aw-save'); newGame('GBR'); const bad=[];
          for (let k=0;k<EVENTS.length;k++){ state.queue=[k]; try { nextEvent(); } catch(e){ bad.push(k+' '+EVENTS[k].t+': '+e.message); continue; }
            const m=document.querySelector('#modal'); const n=m.querySelectorAll('.choices button').length; const txt=m.textContent;
            if(n!==EVENTS[k].c.length) bad.push(k+' '+EVENTS[k].t+': buttons '+n); if(/undefined|NaN/.test(txt)) bad.push(k+' '+EVENTS[k].t+': '+txt.match(/.{20}(undefined|NaN).{20}/)?.[0]); }
          state.queue=[]; return bad; }""")
        print('BAD', r); print('ERRS', errs); await br.close()
asyncio.run(main())
