"""Build real city blocks from an OpenStreetMap extract for The Atlantic World's 3D city view.

usage: python3 build_streets.py <extract.osm.pbf> <geo/city.json> <out.json>

Blocks are the spaces enclosed by streets. Each is stored as a rotated rectangle (centre, size, angle)
in metres from the city centre, using the game's projection, so the city view can place its generated
buildings on the real street plan. Two levels:
  f  fine blocks from every street, near the centre
  c  coarse blocks from main streets only, out to the edge of the metro
Each record: x, y, w, h, angle (tenths of a degree), flags (1 = park); fine records add the index of their coarse block.
  h  building heights from OSM height / building:levels: [fine block index, median height m (0 if under 3 tagged), tallest m, tallest's completion year or 0, ...]
  w  street centrelines: [class, x, y, x, y, ...] (1 motorway/trunk, 2 primary, 3 secondary/tertiary, 4 minor)
"""
import json, math, re, sys, time
import osmium
from shapely.geometry import LineString, Point, Polygon, MultiPolygon, box
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree
from shapely.prepared import prep
import shapely.wkb

MAJOR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link'}
MINOR = {'unclassified', 'residential', 'living_street', 'pedestrian', 'road'}
FOOT = {'footway', 'steps', 'path'}  # added with --foot, for cities whose lanes are mapped only as footpaths (Venice)
PARK_TAGS = {('leisure', 'park'), ('leisure', 'garden'), ('landuse', 'recreation_ground'), ('landuse', 'cemetery'), ('landuse', 'forest'), ('natural', 'wood'), ('leisure', 'golf_course')}


FOOT_ON = '--foot' in sys.argv

NOT_TOWERS = {'church', 'cathedral', 'chapel', 'mosque', 'synagogue', 'temple', 'shrine', 'tower', 'bell_tower', 'minaret', 'transformer_tower', 'water_tower', 'monument', 'castle', 'ruins'}


def year_of(tags):
    """year the building was completed, where tagged"""
    for k in ('start_date', 'building:start_date', 'construction_date', 'year_of_construction'):
        m = re.search(r'(1[5-9][0-9][0-9]|20[0-9][0-9])', tags.get(k, ''))
        if m: return int(m.group(1))
    return 0


def height_of(tags):
    """metres from height=, else floors from building:levels (3.2 m a floor); None when untagged"""
    v = tags.get('height')
    if v:
        m = re.match(r'\s*([0-9]+(?:[.,][0-9]+)?)\s*(m|ft|\'|feet)?', v)
        if m:
            h = float(m.group(1).replace(',', '.')) * (0.3048 if m.group(2) in ('ft', "'", 'feet') else 1)
            if 2 <= h <= 900: return h
    v = tags.get('building:levels')
    if v:
        m = re.match(r'\s*([0-9]+)', v)
        if m and 0 < int(m.group(1)) <= 200: return int(m.group(1)) * 3.2 + 1
    return None


def main(pbf, geo_path, out_path):
    t0 = time.time()
    geo = json.load(open(geo_path))
    lat0, lon0 = geo['lat'], geo['lon']
    kx, ky = math.cos(math.radians(lat0)) * 111320, 110540
    proj = lambda lon, lat: ((lon - lon0) * kx, (lat - lat0) * ky)
    R, W = geo['R'], geo['W']
    r_coarse = min(W * 0.95, R * 1.6)          # main streets to the metro edge
    r_fine = min(r_coarse, 9000, max(2500, R * 0.45))  # every street near the centre (capped for huge metros)
    # bounding box in degrees for a fast reject
    dlat, dlon = r_coarse / ky * 1.05, r_coarse / kx * 1.05
    bb = (lon0 - dlon, lat0 - dlat, lon0 + dlon, lat0 + dlat)
    fb = (lon0 - r_fine / kx, lat0 - r_fine / ky, lon0 + r_fine / kx, lat0 + r_fine / ky)

    major, minor, parks, classes, bldg = [], [], [], {}, []
    fab = osmium.geom.WKBFactory()

    class H(osmium.SimpleHandler):
        def way(self, w):
            hw = w.tags.get('highway')
            if hw not in MAJOR and hw not in MINOR and not (FOOT_ON and hw in FOOT): return
            if w.tags.get('area') == 'yes': return
            try: pts = [(n.lon, n.lat) for n in w.nodes]
            except osmium.InvalidLocationError: return
            if len(pts) < 2 or not any(bb[0] <= x <= bb[2] and bb[1] <= y <= bb[3] for x, y in pts): return
            ln = LineString([proj(x, y) for x, y in pts])
            if hw in MAJOR: major.append(ln); classes[id(ln)] = 1 if hw.startswith(('motorway', 'trunk')) else 2 if hw.startswith('primary') else 3
            else: minor.append(ln)

        def area(self, a):
            if 'building' in a.tags or 'building:part' in a.tags:
                if a.tags.get('man_made') or 'tower:type' in a.tags or a.tags.get('amenity') == 'place_of_worship' or a.tags.get('building') in NOT_TOWERS or a.tags.get('historic'): return
                h = height_of(a.tags)
                if h is None: return
                try:
                    pts = [(n.lon, n.lat) for ring in a.outer_rings() for n in ring]
                except Exception: return
                if not pts: return
                lon = sum(p[0] for p in pts) / len(pts); lat = sum(p[1] for p in pts) / len(pts)
                if fb[0] <= lon <= fb[2] and fb[1] <= lat <= fb[3]: bldg.append((*proj(lon, lat), h, year_of(a.tags)))
                return
            if not any((k, a.tags.get(k)) in PARK_TAGS for k in ('leisure', 'landuse', 'natural')): return
            try: g = shapely.wkb.loads(fab.create_multipolygon(a), hex=True)
            except Exception: return
            c = g.representative_point()
            if not (bb[0] <= c.x <= bb[2] and bb[1] <= c.y <= bb[3]): return
            parks.append(g)

    H().apply_file(pbf, locations=True, idx='flex_mem')
    # project the park polygons
    parks = [shapely.transform(g, lambda a: __import__('numpy').column_stack(proj(a[:, 0], a[:, 1]))) for g in parks]
    parks = [p for p in parks if p.area > 4000]
    t1 = time.time()

    def blocks(lines, radius, amin, amax):
        disc = Point(0, 0).buffer(radius, 64)
        ls = [l for l in lines if l.intersects(disc)]
        net = unary_union(ls + [disc.exterior])
        out = []
        for poly in polygonize(net):
            if not poly.is_valid or poly.area < amin or poly.area > amax: continue
            c = poly.centroid
            if math.hypot(c.x, c.y) > radius: continue
            out.append(poly)
        return out

    fine = blocks(major + minor, r_fine, 700, 250_000)
    coarse = blocks(major, r_coarse, 20_000, 30_000_000)
    t2 = time.time()

    park_tree = STRtree(parks) if parks else None
    def park_frac(poly):
        if park_tree is None: return 0
        a = 0
        for i in park_tree.query(poly):
            try: a += poly.intersection(parks[i]).area
            except Exception: pass
        return a / poly.area

    def rect(poly):
        """Rotated rectangle of the block, scaled to the block's own area so odd shapes don't spill into the streets."""
        mrr = poly.minimum_rotated_rectangle
        xs = list(mrr.exterior.coords)[:4]
        e1 = (xs[1][0] - xs[0][0], xs[1][1] - xs[0][1]); e2 = (xs[2][0] - xs[1][0], xs[2][1] - xs[1][1])
        w, h = math.hypot(*e1), math.hypot(*e2)
        if w < 1 or h < 1: return None
        s = math.sqrt(min(1.0, poly.area / (w * h)))
        c = poly.centroid
        ang = math.degrees(math.atan2(e1[1], e1[0]))
        return [round(c.x), round(c.y), round(w * s), round(h * s), round(ang * 10) % 3600]

    ctree = STRtree(coarse) if coarse else None
    def parent(p):
        if ctree is None: return -1
        c = p.representative_point()
        for i in ctree.query(c):
            if coarse[i].contains(c): return int(i)
        return -1

    # building heights per fine block: typical (median) height and the tallest building, where tagged
    import numpy as np
    hstat = {}
    if bldg and fine:
        ftree = STRtree(fine); pts = shapely.points(np.array([(b[0], b[1]) for b in bldg]))
        bi, pi = ftree.query(pts, predicate='within')
        per = {}
        for b, p in zip(bi, pi): per.setdefault(int(p), []).append(bldg[int(b)][2:4])
        for p, hy in per.items():
            hy.sort(); hs = [q[0] for q in hy]
            hstat[p] = (hs[len(hs) // 2] if len(hs) >= 3 else 0, hy[-1][0], hy[-1][1])

    hb = []
    def pack(polys, with_parent):
        out = []
        for k, p in enumerate(polys):
            r = rect(p)
            if not r: continue
            if with_parent and k in hstat:
                med, mx, yr = hstat[k]
                if med or mx >= 40: hb.extend([len(out) // 7, round(med), round(mx), yr])
            out += r + [1 if park_frac(p) > 0.5 else 0] + ([parent(p)] if with_parent else [])
        return out

    # street centrelines, simplified, for road surfaces, traffic and lamps: class 1 motorway/trunk, 2 primary, 3 secondary/tertiary, 4 minor (centre only)
    disc_c, disc_f = Point(0, 0).buffer(r_coarse, 64), Point(0, 0).buffer(r_fine, 64)
    ways = []
    def add_ways(lines, disc, tol, cls_of):
        for l, cls in zip(lines, cls_of):
            g = l.intersection(disc)
            if g.is_empty: continue
            for part in getattr(g, 'geoms', [g]):
                if part.geom_type != 'LineString' or part.length < 25: continue
                q = part.simplify(tol)
                ways.append([cls] + [round(v) for xy in q.coords for v in xy])
    from shapely.ops import linemerge
    for cls in (1, 2, 3):
        ls = [l for l in major if classes[id(l)] == cls]
        if not ls: continue
        u = unary_union(ls)
        m = u if u.geom_type == 'LineString' else linemerge(u)   # a single line cannot be line-merged (newer shapely raises)
        parts = list(getattr(m, 'geoms', [m]))
        add_ways(parts, disc_c, 12, [cls] * len(parts))
    # minor streets show as the gaps between blocks; only main streets are kept as lines

    res = {'f': pack(fine, True), 'c': pack(coarse, False), 'w': ways, 'h': hb, 'rf': round(r_fine), 'rc': round(r_coarse), 'src': 'OpenStreetMap contributors (ODbL), via BBBike'}
    json.dump(res, open(out_path, 'w'), separators=(',', ':'))
    t3 = time.time()
    import os
    print(f"{geo['n']}: {len(bldg)} buildings with heights -> {len(hb)//4} blocks, {len(ways)} street pieces, {len(major)} main + {len(minor)} minor ways, {len(parks)} parks | fine {len(res['f'])//6} blocks (r {r_fine/1000:.1f} km), coarse {len(res['c'])//6} (r {r_coarse/1000:.1f} km) | {os.path.getsize(out_path)/1024:.0f} KB | read {t1-t0:.0f}s, blocks {t2-t1:.0f}s, pack {t3-t2:.0f}s")


if __name__ == '__main__':
    main(*sys.argv[1:4])
