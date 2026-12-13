"""Shared helpers for the world build: projections, source loading, point-in-polygon lookups."""
import json, math, numpy as np, shapely
from shapely.geometry import shape
from shapely.strtree import STRtree
SRC = '/home/claude/world/src'; WORK = '/home/claude/world/work'; GAME = '/home/claude/game'
R0 = 6371.0072
BASE_YEARS = [1700, 1715, 1783, 1800, 1815, 1878, 1900, 1914, 1920, 1930, 1938, 1945, 1960, 1994, 2000, 2010]
def base_file(y): return f'{SRC}/world_{1880 if y == 1878 else y}.geojson'  # the game has always labelled the 1880 map 1878

# ---- old Atlantic grid: Lambert azimuthal equal-area, lat_0=50, lon_0=-45 (sphere)
def laea_inv(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float); d = math.pi / 180; p0 = 50 * d
    rho = np.hypot(x, y); cc = 2 * np.arcsin(np.minimum(1, rho / (2 * R0)))
    with np.errstate(invalid='ignore', divide='ignore'):
        lat = np.arcsin(np.cos(cc) * math.sin(p0) + np.where(rho > 0, y * np.sin(cc) * math.cos(p0) / rho, 0)) / d
    lon = -45 + np.arctan2(x * np.sin(cc), rho * math.cos(p0) * np.cos(cc) - y * math.sin(p0) * np.sin(cc)) / d
    return lon, lat

# ---- new world grid: Equal Earth (Savric, Patterson, Jenny 2018) on the sphere, central meridian 11 E
# so the cut runs down the Bering Strait at 169 W.
LON0 = 11.0; A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796; M = math.sqrt(3) / 2
def ee_fwd(lon, lat):
    lon = np.asarray(lon, float); lat = np.asarray(lat, float)
    l = np.radians(((lon - LON0 + 180) % 360) - 180); th = np.arcsin(M * np.sin(np.radians(lat))); t2 = th * th; t6 = t2 * t2 * t2
    x = l * np.cos(th) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
    y = th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
    return R0 * x, R0 * y
def ee_inv(x, y):
    x = np.asarray(x, float) / R0; y = np.asarray(y, float) / R0; th = y.copy()
    for _ in range(12):
        t2 = th * th; t6 = t2 * t2 * t2
        f = th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - y; df = A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)
        th = th - f / df
    t2 = th * th; t6 = t2 * t2 * t2
    l = M * x * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)) / np.cos(th)
    lat = np.degrees(np.arcsin(np.clip(np.sin(th) / M, -1, 1))); lon = np.degrees(l) + LON0
    return ((lon + 180) % 360) - 180, lat, np.abs(l) <= math.pi + 1e-9

class Layer:
    """Polygons from a GeoJSON file with fast point lookups."""
    def __init__(self, path, keep=None):
        fc = json.load(open(path)); self.props = []; geoms = []
        for f in fc['features']:
            if not f.get('geometry'): continue
            if keep and not keep(f['properties']): continue
            g = shape(f['geometry'])
            if not g.is_valid: g = shapely.make_valid(g)
            if g.is_empty: continue
            for part in (g.geoms if hasattr(g, 'geoms') else [g]):
                if part.geom_type == 'Polygon' and part.area > 0: geoms.append(part); self.props.append(f['properties'])
        self.geoms = geoms; self.tree = STRtree(geoms)
    def at(self, lon, lat):
        """Index of the polygon holding each point (-1 for none; the smallest polygon wins where they overlap)."""
        pts = shapely.points(np.asarray(lon, float), np.asarray(lat, float)); out = np.full(len(pts), -1, np.int32)
        pi, gi = self.tree.query(pts, predicate='within')
        if len(pi):
            area = np.array([g.area for g in self.geoms])[gi]; order = np.argsort(-area)  # write big first, small last
            out[pi[order]] = gi[order]
        return out

def old_grid():
    g = json.load(open(GAME + '/grid.json')) if not __import__('os').path.exists(WORK + '/grid_atlantic.json') else json.load(open(WORK + '/grid_atlantic.json'))
    cols, rows, R = g['cols'], g['rows'], g['R']; N = cols * rows; HW = math.sqrt(3) * R
    r, c = np.divmod(np.arange(N), cols); hx = HW * (c + 0.5 * (r & 1)); hy = 1.5 * R * r + R
    lon, lat = laea_inv(hx + g['X0'], g['Y1'] - (hy - R))
    def unrle(a):
        o = np.empty(N, np.int32); k = 0
        for i in range(0, len(a), 2): o[k:k + a[i + 1]] = a[i]; k += a[i + 1]
        return o
    return g, lon, lat, unrle

# ---- rasters
_el = None; _kg = None
def elev_at(lon, lat):
    global _el
    if _el is None: _el = np.load(WORK + '/elev.npy')
    r = np.clip(np.rint((90 - np.asarray(lat)) * 6).astype(int), 0, 1080); c = np.rint((np.asarray(lon) + 180) * 6).astype(int) % 2160
    return _el[r, c]
def koppen_at(lon, lat):
    global _kg
    if _kg is None: _kg = np.load(WORK + '/koppen.npy')
    r = np.clip(np.floor((90 - np.asarray(lat)) * 2).astype(int), 0, 359); c = np.floor((np.asarray(lon) + 180) * 2).astype(int) % 720
    return _kg[r, c]
def koppen_near(lon, lat):
    """Koeppen class, searching outward up to 1.5 degrees where the cell itself is empty (coasts, islands)."""
    k = koppen_at(lon, lat).copy(); lon = np.asarray(lon); lat = np.asarray(lat)
    for d in (0.5, 1.0, 1.5):
        for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d), (d, d), (-d, d), (d, -d), (-d, -d)):
            m = k == 0
            if not m.any(): return k
            k[m] = koppen_at(lon[m] + dx, np.clip(lat[m] + dy, -89.9, 89.9))
    return k
def relief_at(lon, lat, km=45):
    """Mean height and local relief (max - min) from samples within about `km` of each point."""
    lon = np.asarray(lon); lat = np.asarray(lat); dlat = km / 111.2; hs = []
    for fy in (-1, -0.5, 0, 0.5, 1):
        for fx in (-1, -0.5, 0, 0.5, 1):
            if fx * fx + fy * fy > 1.3: continue
            la = np.clip(lat + fy * dlat, -89.9, 89.9); hs.append(elev_at(lon + fx * dlat / np.maximum(0.2, np.cos(np.radians(la))), la))
    hs = np.array(hs, float); return hs.mean(0), hs.max(0) - hs.min(0), hs[len(hs) // 2]
