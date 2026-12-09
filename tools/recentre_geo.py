import json, math, sys, osmium
from shapely.geometry import LineString, MultiLineString, box, Point, Polygon, MultiPolygon
from shapely.ops import linemerge, split, unary_union, polygonize
f, pbf, nlat, nlon = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
g = json.load(open(f)); olat, olon = g['lat'], g['lon']; W = g['W']
kx, ky = math.cos(math.radians(nlat)) * 111320, 110540
dx, dy = (nlon - olon) * kx, (nlat - olat) * ky
sh = lambda a: [round((a[i] - dx) / 10) * 10 if i % 2 == 0 else round((a[i + 0] - dy) / 10) * 10 for i in range(len(a))]
def shift_flat(a): return [round(((a[i] - dx) if i % 2 == 0 else (a[i] - dy)) / 10) * 10 for i in range(len(a))]
g['urban'] = [[shift_flat(r) for r in poly] for poly in g['urban']]
g['roads'] = [r[:2] + shift_flat(r[2:]) for r in g['roads']]
for k in ('lakes', 'rivers'):
    g[k] = [([shift_flat(r) for r in p] if isinstance(p[0], list) else (p[:1] + shift_flat(p[1:]) if len(p) % 2 else shift_flat(p))) for p in g[k]]
# land from the OSM coastline (land lies to the left of a coastline way)
lines = []
class H(osmium.SimpleHandler):
    def way(self, w):
        if w.tags.get('natural') == 'coastline':
            try: lines.append(LineString([((n.lon - nlon) * kx, (n.lat - nlat) * ky) for n in w.nodes]))
            except Exception: pass
H().apply_file(pbf, locations=True)
B = box(-W * 1.05, -W * 1.05, W * 1.05, W * 1.05)
coast = unary_union([l.intersection(B) for l in lines if l.intersects(B)])
pieces = list(polygonize(unary_union([coast, B.exterior])))
land = []
for p in pieces:
    # probe: a point just left of the nearest coastline segment means land
    pt = p.representative_point(); best = None
    for l in lines:
        if l.distance(pt) < 1e9:
            d = l.project(pt); a = l.interpolate(max(0, d - 1)); b = l.interpolate(min(l.length, d + 1)); dist = l.distance(pt)
            if best is None or dist < best[0]: best = (dist, a, b)
    if best is None: continue
    _, a, b = best; cross = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x)
    if cross > 0: land.append(p)
L = unary_union(land).intersection(box(-W, -W, W, W)).simplify(40)
polys = [L] if isinstance(L, Polygon) else list(L.geoms)
g['land'] = [[[round(c / 10) * 10 for xy in pl.exterior.coords for c in xy]] for pl in polys if pl.area > 1e5]
g['lat'], g['lon'] = nlat, nlon
json.dump(g, open(f, 'w'), separators=(',', ':'))
print('shift m', round(dx), round(dy), 'land polys', len(g['land']), 'land km2', round(L.area / 1e6, 1))
