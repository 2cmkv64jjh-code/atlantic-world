#!/usr/bin/env python3
"""Renders the pictures the title screen, the choice of nation and the guided flight show at once, with the game's own stage.js.

    python3 -m http.server 8765 &          # in the repo root
    python3 tools/art.py title|nations|tour|wonders|techs [name ...]

They are kept in art/ as WebP: the same pictures the game would draw itself, made here in good time and at a high quality.
"""
import asyncio, base64, json, os, re, sys
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'art')
N = int(os.environ.get('N', '10'))  # exposures for one picture: soft shadows and clean edges
SS = 1.25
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
            u = await pg.evaluate('([d,w,h,s,q,n])=>shot(d,w,h,s,q,n)', [d, w, h, SS if N > 1 else ss, q, N])
            raw = base64.b64decode(u.split(',', 1)[1])
            open(os.path.join(OUT, name), 'wb').write(raw)
            print(name, len(raw) // 1024, 'KB', flush=True)
        await b.close()

async def wonders(only, chrome='/usr/bin/google-chrome', w=1080, h=600):
    """one picture for every look of every wonder, and all of them small on one sheet"""
    from PIL import Image
    import io
    side = os.path.join(OUT, '..', 'tools', 'wonder_focus.json')
    focus = json.load(open(side)) if os.path.exists(side) else {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=chrome, args=GL)
        pg = await b.new_page()
        pg.on('pageerror', lambda e: print('error', str(e)[:300]))
        pg.set_default_timeout(200000)
        await pg.goto('http://localhost:8765/tools/art.html')
        await pg.wait_for_function("document.title==='ready'")
        keys = await pg.evaluate('WONDER_KEYS')
        for k in keys:
            if only and not any(o == k or o == k.split('.')[0] for o in only):
                continue
            u, f = await pg.evaluate('([k,w,h,s,n])=>shotWonder(k,w,h,s,.82,n)', [k, w, h, SS if N > 1 else 2, N])
            raw = base64.b64decode(u.split(',', 1)[1])
            open(os.path.join(OUT, 'w_' + k.replace('.', '_') + '.webp'), 'wb').write(raw)
            focus[k] = [round(v, 2) for v in f]
            print(k, len(raw) // 1024, 'KB', flush=True)
        await b.close()
    json.dump(focus, open(side, 'w'), indent=0, sort_keys=True)
    # the small ones: 240 by 160, nine across, one for each wonder (its best known look)
    best = {'capitol': 4, 'british_museum': 3, 'cern': 3, 'eiffel': 1, 'empire_state': 1}
    ids = list(dict.fromkeys(k.split('.')[0] for k in keys))
    tw, th, n = 240, 160, 9
    sheet = Image.new('RGB', (tw * n, th * ((len(ids) + n - 1) // n)))
    for i, d in enumerate(ids):
        k = d + ('.%d' % best[d] if d in best else '')
        m = Image.open(os.path.join(OUT, 'w_' + k.replace('.', '_') + '.webp')).convert('RGB')
        cw = round(m.height * tw / th)
        x = min(max(round(m.width * (.5 + focus[k][0] / 2) - cw / 2), 0), m.width - cw)
        sheet.paste(m.crop((x, 0, x + cw, m.height)).resize((tw, th), Image.LANCZOS), (i % n * tw, i // n * th))
    sheet.save(os.path.join(OUT, 'wonders.webp'), quality=80, method=6)
    print('wonders.webp', os.path.getsize(os.path.join(OUT, 'wonders.webp')) // 1024, 'KB')
    # what the game needs to know of them, kept in wonders3d.js
    js = os.path.join(ROOT, 'wonders3d.js')
    t = open(js).read()
    a = t.index("const WART = '")
    z = t.index("';", a) + 2
    line = ' '.join('%s:%g:%g' % (k, *focus[k]) for k in keys)
    open(js, 'w').write(t[:a] + "const WART = '" + line + "';" + t[z:])

async def techs(only, chrome='/usr/bin/google-chrome', w=640, h=384):
    """one picture for every technology, policy and work, and all of them small on two sheets"""
    from PIL import Image
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=chrome, args=GL)
        pg = await b.new_page()
        pg.on('pageerror', lambda e: print('error', str(e)[:300]))
        pg.set_default_timeout(280000)
        await pg.goto('http://localhost:8765/tools/art.html')
        await pg.wait_for_function("document.title==='ready'")
        keys = await pg.evaluate('TECH_KEYS')
        for i, k in enumerate(keys):
            if only and not any(o == k or o == k.split('.')[0] for o in only):
                continue
            if i % 12 == 11:  # a fresh page now and then, or the memory fills up
                await pg.reload()
                await pg.wait_for_function("document.title==='ready'")
            u = await pg.evaluate('([k,w,h])=>shotTech(k,w,h,1.5,.82)', [k, w, h])
            raw = base64.b64decode(u.split(',', 1)[1])
            open(os.path.join(OUT, 't_' + k.replace('.', '_') + '.webp'), 'wb').write(raw)
            print(k, len(raw) // 1024, 'KB', flush=True)
        await b.close()
    # the small ones, 300 by 180, nine across: inventions on one sheet, policies and works on the other
    text = open(os.path.join(ROOT, 'content.js')).read()
    ids = re.findall(r"id:\s*'(\w+)'", text[text.index('const TECHS'):text.index('const CIVICS')])
    first = [k for k in ids if k in keys]
    rest = [k for k in keys if k not in first]
    tw, th, n = 300, 180, 9
    for name, l in (('techs', first), ('works', rest)):
        sheet = Image.new('RGB', (tw * n, th * ((len(l) + n - 1) // n)))
        for i, k in enumerate(l):
            m = Image.open(os.path.join(OUT, 't_' + k.replace('.', '_') + '.webp')).convert('RGB')
            sheet.paste(m.resize((tw, th), Image.LANCZOS), (i % n * tw, i // n * th))
        sheet.save(os.path.join(OUT, name + '.webp'), quality=80, method=6)
        print(name + '.webp', len(l), os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB')
    # what the game needs to know of them, kept in techart.js
    js = os.path.join(ROOT, 'techart.js')
    t = open(js).read()
    for var, l in (('TECH_SHEET', first), ('WORK_SHEET', rest)):
        a = t.index('const %s = \'' % var)
        z = t.index("';", a) + 2
        t = t[:a] + "const %s = '%s';" % (var, ' '.join(l)) + t[z:]
    open(js, 'w').write(t)

if __name__ == '__main__':
    if sys.argv[1] == 'techs':
        asyncio.run(techs(sys.argv[2:]))
        sys.exit()
    if sys.argv[1] == 'wonders':
        asyncio.run(wonders(sys.argv[2:]))
        sys.exit()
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
