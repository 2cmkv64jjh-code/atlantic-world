"""Turn Wikidata items + OSM shapes (wd/geom/<slug>.items.json, <slug>.json) into PLANS entries (wd/plans.js).
Picks up to 9 features per city, most-linked first, at most 6 parks/squares and 5 streets/canals; since = max(1700, year)."""
import json, os, re
GAME = '/home/claude/game'
idx = json.load(open(f'{GAME}/geo/index.json')); idx = dict(idx) if isinstance(idx, list) else idx
todo = [c['n'] for c in json.load(open('wd/todo.json'))]
TREE = re.compile(r'boulevard|avenue|allee|allée|parkway|promenade|rambla|paseo|prospekt|esplanade|bulvar|alameda|corso|viale|drive', re.I)
BAD = re.compile(r'historic district|cemetery|zoo|zoolog|stadium|airport|interstate|highway|freeway|expressway|motorway|national park|forest|bridge|brücke|brug\b|museum|aquarium|villa|house|conservatory|fluvarium|adventuredome|jungle|cultural cent|playground|school|campus|eco-arts|unité|commons$|water park|pasakų|bearcats|waterway park|experimental garden', re.I)
FIX = json.load(open('wd/fixes.json'))  # name -> year, or null to drop (Wikidata dates that record a renaming, not the building)
def js(o): return json.dumps(o, ensure_ascii=False)
out, stats, ALL = [], {}, {}
for city in todo:
    slug = idx[city]
    if not os.path.exists(f'wd/geom/{slug}.json'): stats[city] = 'no shapes'; continue
    items = json.load(open(f'wd/geom/{slug}.items.json')); geo = json.load(open(f'wd/geom/{slug}.json'))
    picks, np_, ns_, names = [], 0, 0, set()
    for it in items:
        q, nm = it['q'], it['name']
        if q not in geo or BAD.search(nm) or re.fullmatch(r'Q\d+', nm) or nm.lower() in names: continue
        if nm in FIX and FIX[nm] is None: continue
        g = geo[q]; y = max(1700, FIX.get(nm) or it['year'])
        if 'area' not in g and it['type'] == 'street' and it['year'] >= 1950 and nm not in FIX: continue  # late 'inception' of a street is usually a renaming
        if 'area' in g:
            if np_ >= 6: continue
            la, lo, rx, ry, rot = g['area']
            if ry > 3500: continue
            o = {'k': 'park', 'c': [la, lo], 'rx': rx, 'ry': ry, 'rot': rot}
            if it['type'] == 'square': o['plaza'] = 1
            np_ += 1
        else:
            if ns_ >= 5 or g['km'] > 14: continue
            o = {'k': 'canal', 'pts': g['line'], 'w': 30} if it['type'] == 'canal' else {'k': 'blvd', 'pts': g['line'], 'w': 34 if TREE.search(nm) else 26}
            if it['type'] != 'canal' and TREE.search(nm): o['tree'] = 1
            ns_ += 1
        o['since'] = y; o['name'] = nm; o['wd'] = q; picks.append(o); names.add(nm.lower())
        if len(picks) >= 9: break
    stats[city] = len(picks); ALL[city] = picks
    if picks:
        picks.sort(key=lambda o: o['since'])
        body = ',\n    '.join('{ ' + ', '.join(f'{k}: {js(v)}' for k, v in o.items()) + ' }' for o in picks)
        out.append(f"  {js(city).replace(chr(34), chr(39)) if chr(39) not in city else js(city)}: {{ src: 'wd', items: [\n    {body}] }},")
open('wd/plans.js', 'w').write('\n'.join(out) + '\n')
print(sum(1 for v in stats.values() if isinstance(v, int) and v > 0), 'cities with plans;', sum(v for v in stats.values() if isinstance(v, int)), 'features')
print({k: v for k, v in stats.items() if not (isinstance(v, int) and v >= 3)})

json.dump(ALL, open('wd/plans.json', 'w'), ensure_ascii=False)
