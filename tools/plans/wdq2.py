"""Wikidata: dated parks, squares, streets and canals near each city centre (batched; the query service allows ~1 request/min)."""
import json, time, urllib.parse, urllib.request, sys
idx = json.load(open('/home/claude/game/geo/index.json')); idx = dict(idx) if isinstance(idx, list) else idx
todo = json.load(open('todo.json'))
TYPES = {'Q22698': 'park', 'Q22746': 'park', 'Q1107656': 'park', 'Q167346': 'park', 'Q174782': 'square', 'Q79007': 'street', 'Q7543083': 'street', 'Q54114': 'street', 'Q12284': 'canal'}
def sparql(q):
    u = 'https://query.wikidata.org/sparql'
    r = urllib.request.Request(u, data=urllib.parse.urlencode({'query': q, 'format': 'json'}).encode(), headers={'User-Agent': 'AtlanticWorldGame/1.0 (educational map game; plan builder)', 'Accept': 'application/sparql-results+json'})
    return json.load(urllib.request.urlopen(r, timeout=120))['results']['bindings']
out = json.load(open('wd.json')) if len(sys.argv) > 1 else {}
thin = [c for c in todo if len(out.get(c['n'], [])) < 5]
batch = thin
print('thin', len(thin), flush=True)
for i in range(0, len(batch), 6):
    grp = batch[i:i + 6]; vals = []
    for c in grp:
        g = json.load(open(f"/home/claude/game/geo/{idx[c['n']]}.json")); vals.append(f'("{c["n"]}" "Point({g["lon"]} {g["lat"]})"^^geo:wktLiteral)')
    q = f'''SELECT ?cn ?item ?itemLabel ?type ?loc ?inc ?open ?sl ?area WHERE {{
      VALUES (?cn ?ctr) {{ {' '.join(vals)} }}
      SERVICE wikibase:around {{ ?item wdt:P625 ?loc. bd:serviceParam wikibase:center ?ctr; wikibase:radius "8". }}
      VALUES ?type {{ {' '.join('wd:' + t for t in ['Q22698', 'Q174782', 'Q79007', 'Q12284'])} }}
      ?item wdt:P31/wdt:P279* ?type.
      OPTIONAL {{ ?item wdt:P571 ?inc. }} OPTIONAL {{ ?item wdt:P1619 ?open. }} OPTIONAL {{ ?item wdt:P2046 ?area. }}
      FILTER(BOUND(?inc) || BOUND(?open))
      ?item wikibase:sitelinks ?sl.
      SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul,fr,de,es,it,ru". }} }}'''
    for attempt in range(4):
        try: rows = sparql(q); break
        except Exception as e: print('retry', e, flush=True); time.sleep(70)
    else: rows = []
    old = {c['n']: {r['q'] for r in out.get(c['n'], [])} for c in grp}
    for r in rows:
        v = lambda k: r[k]['value'] if k in r else None
        if v('item').rsplit('/', 1)[1] in old[v('cn')]: continue
        old[v('cn')].add(v('item').rsplit('/', 1)[1])
        out.setdefault(v('cn'), []).append({'q': v('item').rsplit('/', 1)[1], 'name': v('itemLabel'), 'type': {'Q22698': 'park', 'Q174782': 'square', 'Q79007': 'street', 'Q12284': 'canal'}[v('type').rsplit('/', 1)[1]], 'loc': v('loc'), 'inc': v('inc'), 'open': v('open'), 'sl': int(v('sl')), 'area': v('area')})
    json.dump(out, open('wd.json', 'w'), ensure_ascii=False, indent=0)
    print(i, [(c['n'], len(out[c['n']])) for c in grp], flush=True); time.sleep(65)
print('done')
