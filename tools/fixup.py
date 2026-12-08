import json, os, subprocess, sys
import bbextract as B
GAME = __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..')
os.makedirs('dl', exist_ok=True)
d = B.ready_by_name()
for s in sys.argv[1].split(','):
    p = d.get('AtlanticWorld-' + s)
    if not p: print('NOT READY', s, flush=True); continue
    pbf = f'dl/fix-{s}.osm.pbf'
    subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, 'https://download2.bbbike.org' + p])
    mb = os.path.getsize(pbf) / 1e6
    if mb < 0.05: print('EMPTY', s, flush=True); os.remove(pbf); continue
    r = subprocess.run(['python3', __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'build_streets.py'), pbf, f'{GAME}/geo/{s}.json', f'{GAME}/geo/streets/{s}.json'] + (['--foot'] if '--foot' in sys.argv else []), capture_output=True, text=True); os.remove(pbf)
    print(f'{mb:.0f} MB |', (r.stdout or r.stderr[-300:]).strip()[:170], flush=True)
    if r.returncode == 0:
        idx = set(json.load(open(f'{GAME}/geo/streets/index.json'))); idx.add(s); json.dump(sorted(idx), open(f'{GAME}/geo/streets/index.json', 'w'))
