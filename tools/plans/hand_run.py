import json, os, subprocess, threading, time
from hand import HAND
from wdrun_lib import MAP, idx, log
old = json.load(open('/tmp/oldext.json')); os.makedirs('hand_out', exist_ok=True)
q = list(HAND)
def worker():
    while q:
        c = q.pop(0); slug = idx[c]
        if c in MAP: url = f'https://download.bbbike.org/osm/bbbike/{MAP[c]}/{MAP[c]}.osm.pbf'
        elif f'AtlanticWorld-{slug}' in old: url = 'https://download2.bbbike.org' + old[f'AtlanticWorld-{slug}']
        else: log('NO EXTRACT', c); continue
        pbf = f'dl/h-{slug}.pbf'
        if subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, url]).returncode: log('DL FAIL', c); continue
        g = json.load(open(f'/home/claude/game/geo/{slug}.json'))
        args = [f"{n}|{'street' if k in ('street', 'canal') else k}" for n, k, *_ in HAND[c]]
        r = subprocess.run(['python3', 'plan_from_osm.py', pbf, f"{g['lat']},{g['lon']}", *args], capture_output=True, text=True); os.remove(pbf)
        open(f'hand_out/{slug}.txt', 'w').write(r.stdout + r.stderr[-500:]); log(c, r.stdout.count('{'), 'of', len(args))
ts = [threading.Thread(target=worker) for _ in range(4)]
[t.start() for t in ts]; [t.join() for t in ts]; log('ALL DONE')
