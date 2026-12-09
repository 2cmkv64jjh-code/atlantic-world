"""Real building footprints for a city's core (today's buildings, from OpenStreetMap).

usage: python3 build_core.py city.pbf geo/city.json out.json [max_radius_m] [max_buildings]
out: {"r": radius_m, "src": ..., "b": [[h_dm, flags, x0, y0, dx1, dy1, ...], ...]}
  coordinates in metres from the centre (x east, y north), first point absolute, the rest as deltas;
  h_dm: height in decimetres (0 = unknown); flags: 1 = place of worship, 2 = office/commercial, 4 = historic.
Heights: height=, else building:levels x 3.2 m (+ roof:levels x 2), else the tallest building:part inside it.
"""
import sys, json, math, re
import osmium
from shapely import wkb
from shapely.geometry import Polygon, MultiPolygon, Point
from shapely.strtree import STRtree

pbf, geo_f, out_f = sys.argv[1:4]
RMAX = float(sys.argv[4]) if len(sys.argv) > 4 else 600
NMAX = int(sys.argv[5]) if len(sys.argv) > 5 else 4000
g = json.load(open(geo_f)); lat0, lon0 = g['lat'], g['lon']
R = min(RMAX, max(250, g['R'] * 0.4))
kx, ky = math.cos(math.radians(lat0)) * 111320, 110540
fab = osmium.geom.WKBFactory()
SKIP = {'no', 'roof', 'construction', 'ruins', 'demolished', 'proposed', 'carport', 'hut', 'shed', 'container', 'tent'}
WORSHIP = {'church', 'cathedral', 'chapel', 'mosque', 'synagogue', 'temple', 'basilica', 'shrine'}
OFFICE = {'office', 'commercial', 'retail', 'hotel'}
NUM = re.compile(r'[-+]?\d+(?:[.,]\d+)?')


def num(v):
    if not v: return None
    m = NUM.search(v)
    if not m: return None
    x = float(m.group(0).replace(',', '.'))
    if "'" in v or 'ft' in v: x *= 0.3048
    return x


def height(t):
    h = num(t.get('height'))
    if h and 2 < h < 900: return h
    lv = num(t.get('building:levels'))
    if lv and 0 < lv < 200: return lv * 3.2 + (num(t.get('roof:levels')) or 0) * 2
    return None


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.out = []; self.parts = []

    def area(self, a):
        t = a.tags; b = t.get('building'); part = t.get('building:part')
        if not b and not part: return
        if b in SKIP and not part: return
        try: geom = wkb.loads(fab.create_multipolygon(a), hex=True)
        except Exception: return
        c = geom.centroid; x, y = (c.x - lon0) * kx, (c.y - lat0) * ky
        if math.hypot(x, y) > R: return
        if part and not b:
            h = height(t)
            if h: self.parts.append((geom, h))
            return
        fl = (1 if b in WORSHIP or t.get('amenity') == 'place_of_worship' else 0) | (2 if b in OFFICE else 0) | (4 if 'historic' in t or 'heritage' in t else 0)
        self.out.append((geom, height(t), fl, math.hypot(x, y)))


h = H(); h.apply_file(pbf, locations=True)
if h.parts:
    tree = STRtree([p[0] for p in h.parts])
recs = []
for geom, ht, fl, d in sorted(h.out, key=lambda r: r[3])[:NMAX]:
    poly = max(geom.geoms, key=lambda p: p.area) if isinstance(geom, MultiPolygon) else geom
    ring = [((lo - lon0) * kx, (la - lat0) * ky) for lo, la in poly.exterior.coords]
    P = Polygon(ring).simplify(0.8, preserve_topology=True)
    if P.is_empty or P.area < 25 or P.geom_type != 'Polygon': continue
    if not ht and h.parts:
        cand = [h.parts[i][1] for i in tree.query(geom) if h.parts[i][0].intersects(geom)]
        if cand: ht = max(cand)
    pts = [(round(x), round(y)) for x, y in list(P.exterior.coords)[:-1]]
    ded = [pts[0]]
    for p in pts[1:]:
        if p != ded[-1]: ded.append(p)
    if len(ded) < 3: continue
    flat = [ded[0][0], ded[0][1]]
    for (ax, ay), (bx, by) in zip(ded, ded[1:]): flat += [bx - ax, by - ay]
    recs.append([round(ht * 10) if ht else 0, fl] + flat)
known = sum(1 for r in recs if r[0])
json.dump({'r': round(R), 'src': 'OpenStreetMap contributors (ODbL)', 'b': recs}, open(out_f, 'w'), separators=(',', ':'))
import os
print(f"{g['n']}: {len(recs)} buildings within {round(R)} m ({known} with heights, {len(h.parts)} parts) | {os.path.getsize(out_f) // 1024} KB", flush=True)
