#!/usr/bin/env python3
"""Cache-busting for the GitHub Pages copy (run by publish_pages.sh, on the gh-pages tree only).

Adds ?v=<content hash> to every local <script src> in index.html, so a returning player's
browser fetches a script again exactly when it changed, and adds <meta name="build"> with one
hash over the data files, which engine.js's vq() appends to data fetches (grid, series, borders, people, geo packs).
The claude.ai artifact is served under a new version address on each publish and is not stamped.
"""
import hashlib, os, re, sys

root = sys.argv[1] if len(sys.argv) > 1 else '.'
os.chdir(root)

def h(path):
    with open(path, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]

# the game's own ES modules import each other by plain path: stamp those imports first, so the page's stamps cover them
def stamp_imports():
    mods = sorted(f for f in os.listdir('.') if f.endswith('.js'))
    deps = {f: re.findall(r"from '\./([\w]+\.js)'", open(f, encoding='utf-8').read()) for f in mods}
    leaf_first, seen = [], set()

    def visit(f):  # a module comes after everything it imports, so that each file has one address only
        if f in seen or f not in deps:
            return
        seen.add(f)
        for d in deps[f]:
            visit(d)
        leaf_first.append(f)

    for f in mods:
        visit(f)
    for f in leaf_first:
        t = open(f, encoding='utf-8').read()
        u = re.sub(r"(from '\./)([\w]+\.js)(')", lambda m: m.group(1) + m.group(2) + '?v=' + h(m.group(2)) + m.group(3) if os.path.exists(m.group(2)) else m.group(0), t)
        if u != t:
            open(f, 'w', encoding='utf-8').write(u)

stamp_imports()
html = open('index.html', encoding='utf-8').read()

def stamp(m):
    src = m.group(2)
    if '://' in src or '?' in src or not os.path.exists(src):
        return m.group(0)
    return m.group(1) + src + '?v=' + h(src) + m.group(3)

html, n = re.subn(r'(<script[^>]*\ssrc=")([^"]+)(")', stamp, html)

data = hashlib.sha1()
for d in ['grid.json', 'series.json', 'borders.json', 'people.json']:
    if os.path.exists(d):
        data.update(open(d, 'rb').read())
for dirpath, _, files in sorted(os.walk('geo')):
    for f in sorted(files):
        p = os.path.join(dirpath, f)
        if f.endswith('.json') and os.path.dirname(p) in ('geo', 'geo/core', 'geo/streets') and (f.startswith(('p', 'q', 'pack', 'index', 'plans', 'packidx'))):
            data.update(open(p, 'rb').read())
for f in sorted(os.listdir('art')) if os.path.isdir('art') else []:
    data.update(open(os.path.join('art', f), 'rb').read())
build = data.hexdigest()[:10]
html = re.sub(r'<meta name="build"[^>]*>\n?', '', html)
html = html.replace('<head>', '<head><meta name="build" content="' + build + '">', 1)
open('index.html', 'w', encoding='utf-8').write(html)
print('stamped', n, 'scripts; data build', build)
