"""Centre buildings for cities whose streets came from a BBBike custom extract (tools/bbrun.py), while the extract is still
on download2.bbbike.org. usage (from a scratch dir): python3 core_custom.py [loop]   — 'loop' keeps checking for 2 hours."""
import json, os, subprocess, sys, time
T = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(T, '..', '..'); sys.path.insert(0, os.path.join(T, '..'))
import bbextract as B
cp = f'{GAME}/geo/core/index.json'; os.makedirs('dl', exist_ok=True); t0 = time.time(); bad = set()
while True:
    streets = set(json.load(open(f'{GAME}/geo/streets/index.json'))); core = set(json.load(open(cp))); ready = B.ready()
    for slug in sorted(streets - core - bad):
        f = B.fname(slug)
        if f not in ready: continue
        pbf = f'dl/core-{slug}.pbf'
        if subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, f'https://download2.bbbike.org/osm/extract/{f}']).returncode: print('DL FAIL', slug, flush=True); bad.add(slug); continue
        r = subprocess.run(['python3', os.path.join(T, '..', 'build_core.py'), pbf, f'{GAME}/geo/{slug}.json', f'{GAME}/geo/core/{slug}.json', '1000'], capture_output=True, text=True)
        os.remove(pbf)
        if r.returncode == 0 and os.path.exists(f'{GAME}/geo/core/{slug}.json'): core.add(slug); json.dump(sorted(core), open(cp, 'w'))
        else: bad.add(slug)
        print(slug, (r.stdout.strip() or r.stderr[-200:])[:140], flush=True)
    if len(sys.argv) < 2 or time.time() - t0 > 7200: break
    time.sleep(120)
print('DONE', len(core))
