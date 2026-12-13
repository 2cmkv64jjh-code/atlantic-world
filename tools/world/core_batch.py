"""Real centre buildings (geo/core/<slug>.json) for every city that has real streets but no core file yet.
usage (from a scratch dir): python3 core_batch.py   — downloads each BBBike extract named in batch.py's MAP again."""
import json, os, re, subprocess, time
T = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(T, '..', '..')
src = open(os.path.join(T, '..', 'batch.py')).read(); MAP = eval(src[src.index('MAP = {') + 6: src.index('}', src.index('MAP = {')) + 1])
idx = json.load(open(f'{GAME}/geo/index.json')); streets = set(json.load(open(f'{GAME}/geo/streets/index.json')))
cp = f'{GAME}/geo/core/index.json'; core = set(json.load(open(cp)))
os.makedirs('dl', exist_ok=True)
for city, bb in MAP.items():
    slug = idx.get(city)
    if not slug or slug not in streets or slug in core: continue
    pbf = f'dl/core-{bb}.pbf'; t0 = time.time()
    if subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, f'https://download.bbbike.org/osm/bbbike/{bb}/{bb}.osm.pbf']).returncode: print('DL FAIL', city, flush=True); continue
    r = subprocess.run(['python3', os.path.join(T, '..', 'build_core.py'), pbf, f'{GAME}/geo/{slug}.json', f'{GAME}/geo/core/{slug}.json', '1000'], capture_output=True, text=True)
    os.remove(pbf)
    ok = r.returncode == 0 and os.path.exists(f'{GAME}/geo/core/{slug}.json')
    print(f'{time.time()-t0:.0f}s', city, (r.stdout.strip() or r.stderr[-200:])[:160], flush=True)
    if ok: core.add(slug); json.dump(sorted(core), open(cp, 'w'))
print('ALL DONE', len(core))
