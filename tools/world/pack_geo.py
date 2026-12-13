"""Pack per-city build files into the few files the game loads (the artifact holds at most 512 files).
  geo/pack.json        every geo/<slug>.json (base geometry)
  geo/core/p<k>.json   centre buildings, 16 buckets; a city's bucket is the sum of its slug's character codes mod 16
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
