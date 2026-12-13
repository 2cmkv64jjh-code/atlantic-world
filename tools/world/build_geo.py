"""Base geometry for the 3D city view (coast, lakes, rivers, built-up outline, main roads) from Natural Earth 10 m,
in the same format as the original geo/<city>.json files: metres from the city centre, x east, y north.

usage: python3 build_geo.py <cities.json> <game dir> [Name,Name]     cities.json: [[name, lat, lon, country, pop2025_k, extra], ...]
Needs ne_10m_{land,minor_islands,lakes,urban_areas,roads}.geojson and ne_10m_rivers_lake_centerlines.geojson in NE (env) .
Writes geo/<slug>.json for cities not yet in geo/index.json (or the named ones) and adds them to the index."""
import json, math, os, re, sys, unicodedata
from shapely.geometry import shape, box, Point
from shapely.strtree import STRtree
NE = os.environ.get('NE', '/home/claude/world/ne10')
def load(name, alt=None):
    p = f'{NE}/{name}.geojson'
    if not os.path.exists(p) and alt: p = alt
    fs = json.load(open(p))['features']; gs = []; props = []
    for f in fs:
        if not f['geometry']: continue
        g = shape(f['geometry'])
        if not g.is_valid: g = g.buffer(0)
        parts = list(g.geoms) if hasattr(g, 'geoms') else [g]
        for q in parts: gs.append(q); props.append(f['properties'])
    return gs, props, STRtree(gs)
def slugify(n):
    s = unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def flat(coords, proj, tol=0):
    out = []
    for lon, lat in coords:
        x, y = proj(lon, lat); x, y = round(x / 10) * 10, round(y / 10) * 10
        if len(out) >= 2 and out[-2] == x and out[-1] == y: continue
        out += [x, y]
    return out
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [q for q in getattr(g, 'geoms', []) if q.geom_type == 'LineString']
def main():
    cities = json.load(open(sys.argv[1])); game = sys.argv[2]; only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
    idx = json.load(open(f'{game}/geo/index.json'))
    L = {k: load(k, a) for k, a in [('ne_10m_land', None), ('ne_10m_minor_islands', None), ('ne_10m_lakes', None), ('ne_10m_urban_areas', None), ('ne_10m_roads', None),
                                   ('ne_10m_rivers_lake_centerlines', '/home/claude/world/src/ne_10m_rivers_lake_centerlines.geojson')]}
    made = 0
    for name, lat0, lon0, cty, pop, extra in cities:
        if only is not None:
            if name not in only: continue
        elif name in idx: continue
        if abs(lon0) > 178.5: continue
        kx, ky = math.cos(math.radians(lat0)) * 111320, 110540
        proj = lambda lon, lat: ((lon - lon0) * kx, (lat - lat0) * ky)
        ctr = Point(lon0, lat0)
        # built-up outline: Natural Earth urban polygons within 4 km of the centre
        gs, pr, tr = L['ne_10m_urban_areas']; d4 = 4000 / ky
        urb = [gs[i] for i in tr.query(ctr.buffer(d4)) if gs[i].distance(ctr) < d4]
        area = sum(g.area for g in urb) * kx * ky
        R = min(50000, round(math.sqrt(area / math.pi))) if urb else 0
        Rpop = round(1000 * 1.9 * math.sqrt(max(pop, 20) / 100))          # fallback from population: ~19 km for 10 million
        if R < 0.35 * Rpop: R = Rpop; urb = [] if not urb else urb
        W = min(70000, round(2.8 * R)); Wc = W * 1.05
        bb = box(lon0 - Wc / kx, lat0 - Wc / ky, lon0 + Wc / kx, lat0 + Wc / ky)
        land = []
        for key in ('ne_10m_land', 'ne_10m_minor_islands'):
            gs, pr, tr = L[key]
            for i in tr.query(bb):
                for q in polys(gs[i].intersection(bb)): land.append(q)
        cover = sum(q.area for q in land) / bb.area
        coastal = cover < 0.999
        tol = 25 / ky
        def rings(q):
            q = q.simplify(tol)
            if q.is_empty or q.geom_type != 'Polygon': return None
            rs = [flat(q.exterior.coords, proj)] + [flat(r.coords, proj) for r in q.interiors]
            return [r for r in rs if len(r) >= 8] or None
        out = {'n': name, 'R': R, 'W': W, 'coastal': coastal, 'land': [], 'lakes': [], 'rivers': [], 'urban': [], 'roads': [], 'lat': lat0, 'lon': lon0}
        if coastal: out['land'] = [r for r in (rings(q) for q in land) if r]
        gs, pr, tr = L['ne_10m_lakes']
        for i in tr.query(bb):
            for q in polys(gs[i].intersection(bb)):
                r = rings(q)
                if r: out['lakes'].append(r)
        gs, pr, tr = L['ne_10m_rivers_lake_centerlines']
        for i in tr.query(bb):
            for q in lines(gs[i].intersection(bb)):
                f = flat(q.simplify(tol).coords, proj)
                if len(f) >= 4: out['rivers'].append([float(pr[i].get('strokeweig') or 0.2), int(pr[i].get('scalerank') or 8)] + f)
        gs, pr, tr = L['ne_10m_roads']
        for i in tr.query(bb):
            if (pr[i].get('type') or '') in ('Ferry Route', 'Ferry, seasonal'): continue
            for q in lines(gs[i].intersection(bb)):
                f = flat(q.simplify(tol).coords, proj)
                if len(f) >= 4: out['roads'].append([int(pr[i].get('expressway') or 0), int(pr[i].get('scalerank') or 8)] + f)
        for g in urb:
            r = rings(g.intersection(bb)) if g.intersects(bb) else None
            if r: out['urban'].append(r)
        slug = idx.get(name) or slugify(name)
        if only is None and os.path.exists(f'{game}/geo/{slug}.json'): slug = slug + '-' + cty.lower()
        dest = os.environ.get('OUT') or f'{game}/geo'
        json.dump(out, open(f'{dest}/{slug}.json', 'w'), separators=(',', ':'))
        if not os.environ.get('OUT'): idx[name] = slug
        made += 1
        print(name, slug, 'R', R, 'W', W, 'coastal', coastal, 'land', len(out['land']), 'lakes', len(out['lakes']), 'riv', len(out['rivers']), 'roads', len(out['roads']), 'urban', len(out['urban']), flush=True)
    if not os.environ.get('OUT'): json.dump(idx, open(f'{game}/geo/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('made', made)
main()
