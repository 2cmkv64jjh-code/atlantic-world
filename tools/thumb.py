# The gallery picture thumb.jpg (1200 x 630): Europe in 1880 on the 3D map, with the name of the game. LABELS=1 keeps the towns' labels. Serve the game on PORT (default 8765) first.
import asyncio, os
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', 'thumb.jpg'); LAB = ':not(#labels3d)' if os.environ.get('LABELS') else ''; PORT = os.environ.get('PORT', '8765'); LON, LAT, D, Y = (float(v) for v in os.environ.get('AT', '11,46,4300,1880').split(','))
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        p = await br.new_page(viewport={'width': 1200, 'height': 630}); p.set_default_timeout(180000); await p.add_init_script('window.V3_KEEP = 1')
        await p.goto(f'http://localhost:{PORT}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && window.V3 && V3.active"); await p.wait_for_timeout(2000)
        await p.evaluate("enterExplore(1700)"); await p.wait_for_timeout(6000)
        await p.add_style_tag(content="body>*:not(#gl)" + LAB + ":not(#thumbT){visibility:hidden!important} #thumbT{position:fixed;left:0;right:0;bottom:0;padding:120px 46px 34px;z-index:99;background:linear-gradient(0deg,rgba(7,12,22,.90),rgba(7,12,22,.55) 55%,transparent);font-family:Cinzel,serif;color:#f3d489;text-shadow:0 2px 14px #000} #thumbT b{display:block;font-size:66px;line-height:1.05;letter-spacing:.02em} #thumbT i{font:600 24px Inter,sans-serif;color:#e8e2d0;letter-spacing:.04em}")
        await p.evaluate("([lon,lat,d,y])=>{['rail','road','sea','air'].forEach(k=>setLayer(k,1)); ['power','battles','night'].forEach(k=>setLayer(k,0)); $('#slider').value=y; setYear(y); const [x,z]=projectLL(lon,lat); V3.glide(x,z,d,200); const t=document.createElement('div'); t.id='thumbT'; t.innerHTML='<b>Ages of the World</b><i>1700–2060 · a strategy game on the real map</i>'; document.body.appendChild(t); }", [LON, LAT, D, Y])
        await p.wait_for_timeout(12000); await p.screenshot(path=OUT, type='jpeg', quality=88); await br.close(); print(OUT)
asyncio.run(main())
