"""Wikidata: dated parks, gardens and squares near each city centre, with coordinates and area (no OSM shapes needed).
Writes wd.json {city: [items]}; resumable. usage: python3 wdpts.py"""
import json, os, subprocess, time
todo = json.load(open('todo.json'))
out = json.load(open('wd.json')) if os.path.exists('wd.json') else {}
TYPES = {'Q22698': 'park', 'Q22746': 'park', 'Q1107656': 'park', 'Q167346': 'park', 'Q174782': 'square', 'Q1251403': 'park', 'Q2063507': 'park'}
def sparql(q):
    r = subprocess.run(['curl', '-sS', '-m', '120', '-A', 'AtlanticWorldGame/1.0 (educational history map game; github.com/2cmkv64jjh-code/atlantic-world)',
                        '-H', 'Accept: application/sparql-results+json', '--data-urlencode', 'query=' + q, 'https://query.wikidata.org/sparql'], capture_output=True, text=True)
    return json.loads(r.stdout)['results']['bindings']
batch = [c for c in todo if c['n'] not in out]
for i in range(0, len(batch), 8):
    grp = batch[i:i + 8]
    vals = ' '.join(f'("{c["n"]}" "Point({c["lon"]} {c["lat"]})"^^geo:wktLiteral)' for c in grp)
    q = f'''SELECT ?cn ?item ?itemLabel ?type ?loc ?inc ?open ?area ?sl WHERE {{
      VALUES (?cn ?ctr) {{ {vals} }}
      SERVICE wikibase:around {{ ?item wdt:P625 ?loc. bd:serviceParam wikibase:center ?ctr; wikibase:radius "5". }}
      VALUES ?type {{ {' '.join('wd:' + t for t in TYPES)} }}
      ?item wdt:P31 ?type.
      OPTIONAL {{ ?item wdt:P571 ?inc. }} OPTIONAL {{ ?item wdt:P1619 ?open. }}
      FILTER(BOUND(?inc) || BOUND(?open))
      OPTIONAL {{ ?item wdt:P2046 ?area. }}
      OPTIONAL {{ ?item wikibase:sitelinks ?sl. }}
      SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,fr,es,de,pt,it,ru,zh,ja,ar". }} }}'''
    for attempt in range(4):
        try: rows = sparql(q); break
        except Exception as e: print('retry', e, flush=True); time.sleep(30)
    else: print('FAILED batch', [c['n'] for c in grp]); continue
    for c in grp: out.setdefault(c['n'], [])
    for r in rows:
        v = lambda k: r[k]['value'] if k in r else None
        lon, lat = map(float, v('loc')[6:-1].split())
        out[v('cn')].append({'q': v('item').rsplit('/', 1)[1], 'name': v('itemLabel'), 'type': TYPES[v('type').rsplit('/', 1)[1]], 'lat': lat, 'lon': lon,
                             'inc': v('inc'), 'open': v('open'), 'area': v('area'), 'sl': int(v('sl') or 0)})
    json.dump(out, open('wd.json', 'w'), ensure_ascii=False)
    print(i + len(grp), '/', len(batch), sum(len(out[c['n']]) for c in grp), 'rows', flush=True)
    time.sleep(6)
print('done', len(out))
