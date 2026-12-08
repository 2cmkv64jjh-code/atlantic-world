"""Shapes for Wikidata items from an OSM extract: matched by the OSM `wikidata` tag, else by exact name (OSM name or
name:en = the Wikidata label) within 6 km of the city centre.

usage: python3 geom_wd.py city.pbf LAT,LON items.json out.json
  items.json: [{"q": "Q123", "name": "Forsyth Park", "type": "park|square|street|canal"}, ...]
  out.json:   {"Q123": {"area": [lat, lon, rx, ry, rot]} | {"line": [[lat, lon], ...], "km": 1.2}}
"""
import sys, math, json
import osmium
from shapely.geometry import MultiLineString, MultiPolygon
from shapely.ops import linemerge, unary_union
from shapely import wkb

pbf, ctr, items_f, out_f = sys.argv[1:5]
CLAT, CLON = map(float, ctr.split(','))
items = json.load(open(items_f))
byq = {it['q']: it for it in items}
byname = {}
for it in items: byname.setdefault(it['name'].strip().lower(), it['q'])
kx, ky = 111.32 * math.cos(math.radians(CLAT)), 110.54
near = lambda g: math.hypot((g.centroid.x - CLON) * kx, (g.centroid.y - CLAT) * ky) < 7
fab = osmium.geom.WKBFactory()
AREA_KEYS = ('leisure', 'landuse', 'place', 'area', 'natural', 'tourism', 'amenity')


def qid(tags):
    q = tags.get('wikidata')
    if q in byq: return q
    for k in ('name:en', 'name'):
        n = tags.get(k)
        if n and n.strip().lower() in byname: return byname[n.strip().lower()]
    return None


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.lines = {}; self.areas = {}

    def way(self, w):
        q = qid(w.tags)
        if not q or 'highway' not in w.tags and 'waterway' not in w.tags: return
        try:
            g = wkb.loads(fab.create_linestring(w), hex=True)
            if near(g): self.lines.setdefault(q, []).append(g)
        except Exception: pass

    def area(self, a):
        q = qid(a.tags)
        if not q or not any(k in a.tags for k in AREA_KEYS) and 'highway' not in a.tags: return
        try:
            g = wkb.loads(fab.create_multipolygon(a), hex=True)
            if near(g): self.areas.setdefault(q, []).append(g)
        except Exception: pass


h = H(); h.apply_file(pbf, locations=True)
out = {}
for q, it in byq.items():
    if it['type'] in ('park', 'square') and q in h.areas:
        g = unary_union(h.areas[q]); g = max(g.geoms, key=lambda p: p.area) if isinstance(g, MultiPolygon) else g
        c = g.centroid; lat0 = c.y; kxm, kym = 111320 * math.cos(math.radians(lat0)), 110540
        rr = g.minimum_rotated_rectangle; pts = list(rr.exterior.coords)[:4]
        e = [((pts[i + 1][0] - pts[i][0]) * kxm, (pts[i + 1][1] - pts[i][1]) * kym) for i in range(2)]
        L = [math.hypot(*v) for v in e]; li = 0 if L[0] >= L[1] else 1; v = e[li]
        bear = (math.degrees(math.atan2(v[0], v[1])) + 360) % 180
        areaM = g.area * kxm * kym; a, b = L[li] / 2, L[1 - li] / 2
        if a * b <= 0 or areaM < 400: continue
        s = math.sqrt(areaM / (math.pi * a * b))
        out[q] = {'area': [round(c.y, 5), round(c.x, 5), max(15, round(b * s)), max(15, round(a * s)), round(bear)]}
    elif it['type'] in ('street', 'canal') and q in h.lines:
        m = linemerge(MultiLineString(h.lines[q]))
        ls = max(m.geoms, key=lambda l: l.length) if isinstance(m, MultiLineString) else m
        km = ls.length * kx if abs(kx) > 0 else 0
        if km < 0.25: continue
        sl = ls.simplify(ls.length / 20)
        out[q] = {'line': [[round(y, 5), round(x, 5)] for x, y in sl.coords], 'km': round(km, 2)}
json.dump(out, open(out_f, 'w'))
print(len(out), 'of', len(byq))
