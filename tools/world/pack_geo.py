"""Pack per-city build files into the few files the game loads (the artifact holds at most 512 files).
  geo/pack.json        every geo/<slug>.json (base geometry)
  geo/core/p<k>.json   centre buildings, 16 buckets; a city's bucket is the sum of its slug's character codes mod 16
  geo/streets/q<k>.json (gzipped inside) + packidx.json   street plans of the cities named in geo/streets/packed.json (a list of slugs), 40 buckets;
                       cities not in that list keep their own geo/streets/<slug>.json
usage: python3 tools/world/pack_geo.py   (from the game directory; run after any geo/ or geo/core/ file changes)"""
import glob, json, os
pack = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob('geo/*.json')) if not f.endswith(('index.json', 'pack.json'))}
json.dump(pack, open('geo/pack.json', 'w'), separators=(',', ':'), ensure_ascii=False)
B = [dict() for _ in range(16)]
for f in sorted(glob.glob('geo/core/*.json')):
    s = os.path.basename(f)[:-5]
    if s == 'index' or (s[0] == 'p' and s[1:].isdigit()): continue
    B[sum(map(ord, s)) % 16][s] = json.load(open(f))
for k, b in enumerate(B): json.dump(b, open(f'geo/core/p{k}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('base', len(pack), 'core', sum(len(b) for b in B), [round(os.path.getsize(f'geo/core/p{k}.json') / 1e6, 1) for k in range(16)])

# streets: only the slugs listed in geo/streets/packed.json are packed (the first 387 cities are published one file each)
pk = 'geo/streets/packed.json'
if os.path.exists(pk):
    slugs = [s for s in json.load(open(pk)) if os.path.exists(f'geo/streets/{s}.json')]; NB = 40
    Q = [dict() for _ in range(NB)]; idx = {}
    order = sorted(slugs, key=lambda s: -os.path.getsize(f'geo/streets/{s}.json')); size = [0] * NB
    for s in order:   # largest first into the emptiest bucket, so the files come out even
        k = size.index(min(size)); Q[k][s] = json.load(open(f'geo/streets/{s}.json')); size[k] += os.path.getsize(f'geo/streets/{s}.json'); idx[s] = k
    import base64, gzip   # each pack is {"gz": base64 of gzipped JSON}: the artifact holds at most 256 MiB and serves no .gz files; cityview.js unpacks it
    for k, q in enumerate(Q):
        raw = json.dumps(q, separators=(',', ':'), ensure_ascii=False).encode()
        json.dump({'gz': base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()}, open(f'geo/streets/q{k}.json', 'w'))
    json.dump(idx, open('geo/streets/packidx.json', 'w'), separators=(',', ':'))
    print('streets packed', len(idx), [round(x / 1e6, 1) for x in size])
