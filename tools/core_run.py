import json, os, subprocess, threading
from wdrun_lib import MAP, idx, log
old = json.load(open('/tmp/oldext.json'))
cities = [c['n'] for c in json.load(open('wd/cities.json'))]
q = [c for c in cities if not os.path.exists(f"/home/claude/game/geo/core/{idx[c]}.json")]
def worker():
    while q:
        c = q.pop(0); slug = idx[c]
        if c in MAP: url = f'https://download.bbbike.org/osm/bbbike/{MAP[c]}/{MAP[c]}.osm.pbf'
        elif f'AtlanticWorld-{slug}' in old: url = 'https://download2.bbbike.org' + old[f'AtlanticWorld-{slug}']
        else: log('NO EXTRACT', c); continue
        pbf = f'dl/core-{slug}.pbf'
        if subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, url]).returncode: log('DL FAIL', c); continue
        r = subprocess.run(['python3', 'build_core.py', pbf, f'/home/claude/game/geo/{slug}.json', f'/home/claude/game/geo/core/{slug}.json', '1000'], capture_output=True, text=True)
        os.remove(pbf); log(r.stdout.strip() or r.stderr[-200:])
ts = [threading.Thread(target=worker) for _ in range(4)]
[t.start() for t in ts]; [t.join() for t in ts]; log('ALL DONE')
