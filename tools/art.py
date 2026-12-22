#!/usr/bin/env python3
"""Renders the pictures the title screen, the choice of nation and the guided flight show at once, with the game's own stage.js.

    python3 -m http.server 8765 &          # in the repo root
    python3 tools/art.py title|nations|tour [name ...]

They are kept in art/ as WebP: the same pictures the game would draw itself, made here in good time and at a high quality.
"""
import asyncio, base64, json, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'art')
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']

async def render(jobs, chrome='/usr/bin/google-chrome'):
    """jobs: [file name, scene, width, height, supersampling, quality]"""
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=chrome, args=GL)
        pg = await b.new_page()
        pg.on('pageerror', lambda e: print('error', str(e)[:300]))
        pg.set_default_timeout(200000)
        await pg.goto('http://localhost:8765/tools/art.html')
        await pg.wait_for_function("document.title==='ready'")
        for name, d, w, h, ss, q in jobs:
            u = await pg.evaluate('([d,w,h,s,q])=>shot(d,w,h,s,q)', [d, w, h, ss, q])
            raw = base64.b64decode(u.split(',', 1)[1])
            open(os.path.join(OUT, name), 'wb').write(raw)
            print(name, len(raw) // 1024, 'KB', flush=True)
        await b.close()

if __name__ == '__main__':
    from art_list import JOBS
    what, only = sys.argv[1], sys.argv[2:]
    asyncio.run(render([j for j in JOBS[what] if not only or any(o in j[0] for o in only)]))
    if what == 'nations':  # all of them on one sheet, six across, in the order of the list
        from PIL import Image
        names = [j[0] for j in JOBS['nations']]
        ims = [Image.open(os.path.join(OUT, n)).convert('RGB') for n in names]
        w, h = ims[0].size
        sheet = Image.new('RGB', (w * 6, h * ((len(ims) + 5) // 6)))
        for i, m in enumerate(ims):
            sheet.paste(m, (i % 6 * w, i // 6 * h))
        sheet.save(os.path.join(OUT, 'nations.webp'), quality=80, method=6)
        print('nations.webp', os.path.getsize(os.path.join(OUT, 'nations.webp')) // 1024, 'KB')
