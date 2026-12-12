import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for vp,tag in [({'width':1440,'height':900},'d'),({'width':390,'height':844},'m')]:
            ctx = await br.new_context(viewport=vp, has_touch=(tag=='m'), is_mobile=(tag=='m'), permissions=['clipboard-read','clipboard-write']); p = await ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await p.goto('http://localhost:8765/index.html'); await p.wait_for_timeout(8000)
            await p.get_by_text('New Campaign').click(); await p.wait_for_timeout(1200)
            await p.locator('button.nat', has_text='France').click(); await p.wait_for_timeout(4000)
            ev = p.locator("text=What really happened").first
            if await ev.count() and await ev.is_visible(): await ev.click(); await p.wait_for_timeout(1000)
            await p.evaluate("menu()"); await p.wait_for_timeout(600)
            await p.get_by_text('Send feedback').first.click(); await p.wait_for_timeout(800)
            await p.locator('#fbtags button').nth(1).click(); await p.fill('#fbnote', 'Test note: Lyon label overlapped Geneva in 1700.')
            await p.screenshot(path=f'/tmp/fb_{tag}.jpg', type='jpeg', quality=65)
            print(tag, repr(await p.evaluate("fbText()"))[:400])
            href = await p.evaluate("(()=>{let h=''; const d=Object.getOwnPropertyDescriptor(Location.prototype,'href'); return encodeURIComponent('x').length})()")
            await p.get_by_text('Copy').first.click(); await p.wait_for_timeout(500)
            print('clip', (await p.evaluate("navigator.clipboard.readText()"))[:60])
            print(errs); await ctx.close()
        await br.close()
asyncio.run(main())
