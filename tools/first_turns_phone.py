import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await br.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True); p = await ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_timeout(8000)
        await p.get_by_text('New Campaign').click(); await p.wait_for_timeout(1500)
        await p.locator('button.nat', has_text='United States').click(); await p.wait_for_timeout(5000)
        await p.get_by_text('Sign and fight').click(); await p.wait_for_timeout(1500)
        for k in range(3):
            await p.get_by_text('End Turn').first.click(); await p.wait_for_timeout(5000)
            vis = await p.evaluate("[...document.querySelectorAll('.overlay, .modal, #modal, #report, .card')].filter(e=>e.offsetParent && getComputedStyle(e).display!=='none').map(e=>e.id+'.'+e.className+': '+e.innerText.replace(/\\s+/g,' ').slice(0,300))")
            print(k, vis)
            await p.screenshot(path=f'/tmp/t_{k}.jpg', type='jpeg', quality=60)
            # close whatever is open by choosing the first historical option or a close button
            for sel in ["text=What really happened", "button:has-text('Continue')", "button:has-text('Not now')", "button:has-text('Close')", "button:has-text('Later')"]:
                el = p.locator(sel).first
                if await el.count() and await el.is_visible(): await el.click(); await p.wait_for_timeout(1200)
            # a neighbour's demand or offer has choices of its own: take the first
            for _ in range(6):
                el = p.locator('#modal.open .choices button').first
                if not (await el.count() and await el.is_visible()): break
                print('  card:', (await p.locator('#modal.open h2').first.inner_text())[:80]); await el.click(); await p.wait_for_timeout(1200)
                el = p.locator("#modal.open button:has-text('Continue')").first
                if await el.count() and await el.is_visible(): await el.click(); await p.wait_for_timeout(1200)
        print(errs); await ctx.close(); await br.close()
asyncio.run(main())
