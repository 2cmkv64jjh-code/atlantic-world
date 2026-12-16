"""Pack per-city build files into the few files the game loads (the artifact holds at most 512 files).
Every pack is {"gz": base64 of gzipped JSON} (the artifact holds at most 256 MiB and serves no .gz files); fetchGzJson in cityview.js unpacks it.
  geo/pack.json        every geo/<slug>.json (base geometry)
  geo/core/p<k>.json   centre buildings, 16 buckets; a city's bucket is the sum of its slug's character codes mod 16
  geo/streets/q<k>.json + packidx.json   street plans of every city in geo/streets/index.json, 80 buckets filled evenly by size.
                       The per-city geo/streets/<slug>.json files are the sources and are no longer published.
usage: python3 tools/world/pack_geo.py   (from the game directory; run after any geo/ or geo/core/ file changes)"""
import base64, glob, gzip, json, os
def dump_gz(obj, path):
    raw = json.dumps(obj, separators=(',', ':'), ensure_ascii=False).encode()
    json.dump({'gz': base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()}, open(path, 'w'))
pack = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob('geo/*.json')) if not f.endswith(('index.json', 'pack.json'))}
dump_gz(pack, 'geo/pack.json')
B = [dict() for _ in range(16)]
for f in sorted(glob.glob('geo/core/*.json')):
    s = os.path.basename(f)[:-5]
    if s == 'index' or (s[0] == 'p' and s[1:].isdigit()): continue
    B[sum(map(ord, s)) % 16][s] = json.load(open(f))
for k, b in enumerate(B): dump_gz(b, f'geo/core/p{k}.json')
print('base', len(pack), 'core', sum(len(b) for b in B), [round(os.path.getsize(f'geo/core/p{k}.json') / 1e6, 1) for k in range(16)])

# streets: every city with a street plan goes into one of NB packs
slugs = [s for s in json.load(open('geo/streets/index.json')) if os.path.exists(f'geo/streets/{s}.json')]; NB = 80
Q = [dict() for _ in range(NB)]; idx = {}
# stable: a city keeps the pack it had (geo/streets/packidx.json), so adding one city changes one pack and the rest need no re-upload
prev = json.load(open('geo/streets/packidx.json')) if os.path.exists('geo/streets/packidx.json') else {}
order = sorted(slugs, key=lambda s: (s not in prev, -os.path.getsize(f'geo/streets/{s}.json'))); size = [0] * NB
for s in order:   # kept cities first; new ones largest first into the emptiest bucket, so the files stay even
    k = prev[s] if s in prev and prev[s] < NB else size.index(min(size))
    Q[k][s] = json.load(open(f'geo/streets/{s}.json')); size[k] += os.path.getsize(f'geo/streets/{s}.json'); idx[s] = k
for k, q in enumerate(Q): dump_gz(q, f'geo/streets/q{k}.json')
json.dump(idx, open('geo/streets/packidx.json', 'w'), separators=(',', ':'))
print('streets packed', len(idx), 'raw MB per pack', round(min(size) / 1e6, 1), '-', round(max(size) / 1e6, 1))
