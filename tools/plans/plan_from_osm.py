"""Pull named streets, parks, squares, canals and lakes from an OSM extract and print them as PLANS items
(geometry only; names and years are added by hand from sources).

usage: python3 plan_from_osm.py city.pbf LAT,LON "Name A|street" "Name B|park" ...
  kinds: street (merged centreline, simplified to a few points), park/lake (centre + semi-axes + bearing of the long axis)
"""
import sys, math, json
import osmium
from shapely.geometry import LineString, MultiLineString, Polygon, MultiPolygon
from shapely.ops import linemerge, unary_union
from shapely import wkb

pbf, (CLAT, CLON), wants = sys.argv[1], map(float, sys.argv[2].split(',')), [a.split('|') for a in sys.argv[3:]]
near = lambda g: math.hypot((g.centroid.x - CLON) * 111.32 * math.cos(math.radians(CLAT)), (g.centroid.y - CLAT) * 110.54) < 8
names = {w[0] for w in wants}
fab = osmium.geom.WKBFactory()


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.lines = {n: [] for n in names}; self.areas = {n: [] for n in names}

    def way(self, w):
        n = next((t for t in (w.tags.get('name'), w.tags.get('name:en'), w.tags.get('name:fr')) if t in names), None)
        if n is None or w.is_closed() and ('leisure' in w.tags or 'natural' in w.tags or 'landuse' in w.tags or 'place' in w.tags or 'area' in w.tags): return
        try:
            g = wkb.loads(fab.create_linestring(w), hex=True)
            if near(g): self.lines[n].append(g)
        except Exception: pass

    def area(self, a):
        n = next((t for t in (a.tags.get('name'), a.tags.get('name:en'), a.tags.get('name:fr')) if t in names), None)
        if n is None: return
        try:
            g = wkb.loads(fab.create_multipolygon(a), hex=True)
            if near(g): self.areas[n].append(g)
        except Exception: pass


h = H(); h.apply_file(pbf, locations=True)
for n, kind in wants:
    if kind in ('park', 'lake', 'square'):
        if not h.areas[n]: print('//', n, 'NOT FOUND (area)'); continue
        g = max(h.areas[n], key=lambda p: p.area) if kind != 'park' else unary_union(h.areas[n])
        g = max(g.geoms, key=lambda p: p.area) if isinstance(g, MultiPolygon) else g
        c = g.centroid; lat0 = c.y; kx = 111320 * math.cos(math.radians(lat0)); ky = 110540
        rr = g.minimum_rotated_rectangle; pts = list(rr.exterior.coords)[:4]
        e = [((pts[i + 1][0] - pts[i][0]) * kx, (pts[i + 1][1] - pts[i][1]) * ky) for i in range(2)]
        L = [math.hypot(*v) for v in e]; li = 0 if L[0] >= L[1] else 1; v = e[li]
        bear = (math.degrees(math.atan2(v[0], v[1])) + 360) % 180
        # semi-axes scaled so the ellipse has the real area
        areaM = g.area * kx * ky; a, b = L[li] / 2, L[1 - li] / 2; s = math.sqrt(areaM / (math.pi * a * b)) if a * b else 1
        print(json.dumps({'k': 'park' if kind == 'square' else kind, 'c': [round(c.y, 4), round(c.x, 4)], 'rx': round(b * s), 'ry': round(a * s), 'rot': round(bear), 'name': n, **({'plaza': 1} if kind == 'square' else {})}, ensure_ascii=False) + ',')
    else:
        if not h.lines[n]: print('//', n, 'NOT FOUND (line)'); continue
        m = linemerge(MultiLineString(h.lines[n]))
        ls = max(m.geoms, key=lambda l: l.length) if isinstance(m, MultiLineString) else m
        tol = ls.length / 25; sl = ls.simplify(tol)
        print(json.dumps({'k': 'blvd', 'pts': [[round(y, 4), round(x, 4)] for x, y in sl.coords], 'name': n, 'lenKm': round(ls.length * 111 * math.cos(math.radians(ls.centroid.y)), 2)}, ensure_ascii=False) + ',')
