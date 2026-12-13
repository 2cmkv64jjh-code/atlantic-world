import asyncio, os, time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', proxy={'server': px} if px else None, args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-certificate-errors'])
        ctx = await br.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True); p = await ctx.new_page()
        reqs = {}
        cdp = await ctx.new_cdp_session(p); await cdp.send('Network.enable')
        def on_fin(e): reqs[e['requestId']] = reqs.get(e['requestId'], {}); reqs[e['requestId']]['b'] = e['encodedDataLength']
        def on_resp(e): reqs.setdefault(e['requestId'], {})['u'] = e['response']['url']
        cdp.on('Network.loadingFinished', on_fin); cdp.on('Network.responseReceived', on_resp)
        t0 = time.time()
        await p.goto('https://2cmkv64jjh-code.github.io/atlantic-world/?n=' + str(int(t0)), timeout=180000)
        await p.wait_for_function("typeof CITIES!=='undefined' && document.querySelector('#start') && document.querySelector('#start').innerText.includes('New Campaign')", timeout=180000)
        t1 = time.time() - t0; await p.wait_for_timeout(4000)
        items = sorted([(v.get('b',0), v.get('u','?')) for v in reqs.values()], reverse=True)
        print(f'playable after {t1:.1f}s (unthrottled, via proxy); total {sum(b for b,_ in items)/1e6:.2f} MB in {len(items)} requests')
        for b,u in items[:14]: print(f'{b/1e3:8.0f} KB  {u[-70:]}')
        await br.close()
asyncio.run(main())
