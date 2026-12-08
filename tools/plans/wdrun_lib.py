"""For each city without a plan: OSM extract (BBBike ready file or custom extract) -> shapes for its dated Wikidata items."""
import json, os, re, subprocess, time, threading
GAME = '/home/claude/game'; os.makedirs('wd/geom', exist_ok=True); os.makedirs('dl', exist_ok=True)
s = open('batch.py').read(); i = s.index('MAP = {'); j = s.index('}', i); ns = {}; exec(s[i:j + 1], ns); MAP = ns['MAP']
idx = json.load(open(f'{GAME}/geo/index.json')); idx = dict(idx) if isinstance(idx, list) else idx
todo = [c['n'] for c in json.load(open('wd/todo.json'))]
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def year(r):
    ys = []
    for k in ('inc', 'open'):
        v = r.get(k)
        if v: m = re.match(r'(-?\d+)-', v); ys.append(int(m.group(1))) if m else None
    return min(ys) if ys else None
def items(city):
    rows = json.load(open('wd/wd.json')).get(city, []); seen = {}
    for r in rows:
        y = year(r)
        if y is None or y > 2060: continue
        q = r['q']
        if q not in seen or y < seen[q]['year']: seen[q] = {'q': q, 'name': r['name'], 'type': r['type'], 'year': y, 'sl': r['sl'], 'loc': r['loc'], 'area': r['area']}
    return sorted(seen.values(), key=lambda x: -x['sl'])[:30]
def process(city, pbf):
    slug = idx[city]; g = json.load(open(f'{GAME}/geo/{slug}.json')); it = items(city)
    json.dump(it, open(f'wd/geom/{slug}.items.json', 'w'), ensure_ascii=False)
    r = subprocess.run(['python3', 'geom_wd.py', pbf, f"{g['lat']},{g['lon']}", f'wd/geom/{slug}.items.json', f'wd/geom/{slug}.json'], capture_output=True, text=True)
    os.remove(pbf); log('done', city, r.stdout.strip() or r.stderr[-200:])
def have_wd(city):
    try: return city in json.load(open('wd/wd.json'))
    except Exception: return False
