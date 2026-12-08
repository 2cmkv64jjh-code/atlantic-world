"""Merge Wikidata picks (wd/plans.json) with hand features (hand.py + hand_out/*.txt) into JS for PLANS."""
import json, re
from hand import HAND
from wdrun_lib import idx
ALL = json.load(open('wd/plans.json'))
ATL = [{'k': 'park', 'c': [33.7851, -84.3738], 'rx': 380, 'ry': 620, 'rot': 0, 'since': 1904, 'name': 'Piedmont Park', 'ca': 1},
       {'k': 'park', 'c': [33.7603, -84.3931], 'rx': 150, 'ry': 190, 'rot': 0, 'since': 1996, 'name': 'Centennial Olympic Park'}]
ALL['Atlanta'] = ATL
nh = 0
for city, feats in HAND.items():
    try: txt = open(f'hand_out/{idx[city]}.txt').read()
    except FileNotFoundError: continue
    got = {}
    for line in txt.splitlines():
        line = line.strip().rstrip(',')
        if line.startswith('{'): o = json.loads(line); got[o['name']] = o
    cur = ALL.setdefault(city, []); have = {o['name'].lower() for o in cur}
    for osm, kind, year, disp, ca in feats:
        if osm not in got or disp.lower() in have: continue
        g = got[osm]
        if g['k'] == 'blvd':
            o = {'k': 'canal' if kind == 'canal' else 'blvd', 'pts': g['pts'], 'w': 34 if re.search(r'avenue|boulevard|avenida|parkway|paseo|prospekt|проспект|бул|pr\.|corniche|malecón|mall', disp, re.I) else 26}
            if kind != 'canal' and o['w'] == 34: o['tree'] = 1
        else:
            o = {'k': 'park', 'c': g['c'], 'rx': max(15, g['rx']), 'ry': max(15, g['ry']), 'rot': g['rot']}
            if kind == 'square': o['plaza'] = 1
            if o['ry'] > 3500: continue
        o['since'] = max(1700, year); o['name'] = disp
        if ca: o['ca'] = 1
        cur.append(o); have.add(disp.lower()); nh += 1
lines, nf = [], 0
for city, picks in ALL.items():
    if not picks: continue
    picks.sort(key=lambda o: o['since']); nf += len(picks)
    body = ',\n    '.join('{ ' + ', '.join(f'{k}: {json.dumps(v, ensure_ascii=False)}' for k, v in o.items() if k != 'wd') + ' }' for o in picks)
    key = "'" + city + "'" if "'" not in city else json.dumps(city)
    lines.append(f"  {key}: {{ src: 'wd', items: [\n    {body}] }},")
open('wd/plans_final.js', 'w').write('\n'.join(lines) + '\n')
print(len(lines), 'cities,', nf, 'features (', nh, 'hand )')
print('none:', [c for c in json.load(open('wd/todo.json')) if not ALL.get(c['n'])] )
