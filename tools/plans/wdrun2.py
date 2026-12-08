import json, os, subprocess, time, threading
from wdrun_lib import items, process, MAP, idx, todo, log
old = json.load(open('/tmp/oldext.json'))
q = []
for c in todo:
    slug = idx[c]; it = items(c); f = f'wd/geom/{slug}.items.json'
    if os.path.exists(f'wd/geom/{slug}.json') and os.path.exists(f) and json.load(open(f)) == json.loads(json.dumps(it)): continue
    if c in MAP: q.append((c, f'https://download.bbbike.org/osm/bbbike/{MAP[c]}/{MAP[c]}.osm.pbf'))
    elif f'AtlanticWorld-{slug}' in old: q.append((c, 'https://download2.bbbike.org' + old[f'AtlanticWorld-{slug}']))
    else: log('NO EXTRACT', c)
log('queue', len(q))
def worker():
    while q:
        c, url = q.pop(0); pbf = f'dl/wd-{idx[c]}.pbf'
        r = subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, url], capture_output=True, text=True)
        if r.returncode: log('DL FAIL', c, r.stderr[-120:]); continue
        process(c, pbf)
ts = [threading.Thread(target=worker) for _ in range(4)]
for t in ts: t.start()
for t in ts: t.join()
log('ALL DONE')
