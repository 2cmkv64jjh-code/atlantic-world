"""Builds the whole-world hex grid (grid.json) and moves the cities in series.json onto it.

Sources (all public): Natural Earth 1:50m land, lakes, glaciers and countries and 1:10m rivers; ETOPO1 heights at
10 arc-minutes; Koeppen-Geiger climate classes observed 1976-2000 at half a degree (Rubel & Kottek 2010);
aourednik/historical-basemaps for the sixteen border snapshots.
Projection: Equal Earth on the sphere, central meridian 11 E. Hexes keep the old size (R = 35 km), so every hex is
the same real area anywhere on the map.
Usage: python3 build_grid.py [outdir]"""
import sys, json, math, collections, os, re
import numpy as np, shapely
from shapely.geometry import shape, LineString
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wgeo import *
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/world/out'; os.makedirs(OUT, exist_ok=True)
R = 35.0; HW = math.sqrt(3) * R; LAT_N, LAT_S = 84.0, -56.5
XMAX = float(ee_fwd(LON0 + 180 - 1e-9, 0)[0]); Y1 = float(ee_fwd(LON0, LAT_N)[1]); Y0 = float(ee_fwd(LON0, LAT_S)[1])
X0 = -XMAX; COLS = int(math.ceil(2 * XMAX / HW)); ROWS = int(math.ceil((Y1 - Y0) / (1.5 * R))) + 1; N = COLS * ROWS
rr, cc = np.divmod(np.arange(N), COLS); HX = HW * (cc + 0.5 * (rr & 1)); HY = 1.5 * R * rr + R
PX = HX + X0; PY = Y1 - (HY - R)                      # projected km of each hex centre
lon, lat, ok = ee_inv(PX, PY); print('grid', COLS, ROWS, N, 'inside outline', int(ok.sum()))
def nbrs(i):
    r, c = divmod(i, COLS); d = [(0, -1), (0, 1), (-1, 0), (-1, 1), (1, 0), (1, 1)] if r & 1 else [(0, -1), (0, 1), (-1, -1), (-1, 0), (1, -1), (1, 0)]
    return [(r + a) * COLS + (c + b) % COLS for a, b in d if 0 <= r + a < ROWS]
NB = None
def hash2(a, b): return (np.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1.0
def noise(lo, la, s):                                   # smooth value noise, cell size s degrees
    x, y = lo / s, la / s; x0, y0 = np.floor(x), np.floor(y); fx, fy = x - x0, y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    return (hash2(x0, y0) * (1 - fx) + hash2(x0 + 1, y0) * fx) * (1 - fy) + (hash2(x0, y0 + 1) * (1 - fx) + hash2(x0 + 1, y0 + 1) * fx) * fy

# ---- seven sample points per hex: the centre and six at 0.6 R
ang = np.radians(np.arange(6) * 60 + 30); SX = np.concatenate([[0], 0.6 * R * np.cos(ang)]); SY = np.concatenate([[0], 0.6 * R * np.sin(ang)])
slon = np.empty((7, N)); slat = np.empty((7, N)); sok = np.empty((7, N), bool)
for k in range(7): slon[k], slat[k], sok[k] = ee_inv(PX + SX[k], PY + SY[k])
def sample(layer):
    idx = np.empty((7, N), np.int32)
    for k in range(7): idx[k] = np.where(sok[k], layer.at(slon[k], slat[k]), -1)
    return idx
def majority(idx, need=1):
    """Per hex: the centre's polygon if it has one, else the most common among the ring when at least `need` samples hit."""
    out = idx[0].copy(); miss = np.nonzero(out < 0)[0]; ring = idx[1:, miss]
    for j, i in enumerate(miss):
        v = ring[:, j]; v = v[v >= 0]
        if len(v) >= need: out[i] = collections.Counter(v.tolist()).most_common(1)[0][0]
    return out

# ---- land, lakes, ice
land_l = Layer(SRC + '/ne_50m_land.geojson'); li = sample(land_l) >= 0
score = 2 * li[0].astype(int) + li[1:].sum(0); land = (score >= 4) & ok
lake_l = Layer(SRC + '/ne_50m_lakes.geojson'); lk = sample(lake_l) >= 0; lake = land & ((2 * lk[0].astype(int) + lk[1:].sum(0)) >= 5)
ice_l = Layer(SRC + '/ne_50m_glaciated_areas.geojson'); ic = sample(ice_l) >= 0; glacier = (2 * ic[0].astype(int) + ic[1:].sum(0)) >= 5
print('land', int(land.sum()), 'lake', int(lake.sum()), 'glacier', int((glacier & land).sum()))

# ---- terrain from climate, height and relief
mean, rel, ctr = relief_at(lon, lat); kg = koppen_near(lon, lat)
T = np.zeros(N, np.uint8); L = land & ~lake
n1 = noise(lon, lat, 2.2); n2 = noise(lon + 40, lat - 17, 0.9); nz = 0.65 * n1 + 0.35 * n2
tropical_forest = ((lon > 92) & (lon < 127) & (lat > -11) & (lat < 28)) | ((lon > -93) & (lon < -77) & (lat > 7) & (lat < 19)) | ((lon > 72) & (lon < 78) & (lat > 8) & (lat < 20))
is_in = lambda codes: np.isin(kg, codes)
T[L] = 3                                                                       # plains by default
temperate = is_in([31, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 45, 46, 49, 50])
fp = 0.30 + 0.35 * (rel > 250) + 0.35 * (is_in([42, 50]) & (lat > 56)) - 0.22 * is_in([34, 35, 36]) - 0.12 * is_in([37]) + 0.15 * is_in([31, 33])
T[L & temperate & (nz < fp)] = 5                                               # forest
T[L & is_in([26, 27])] = 4                                                     # steppe
T[L & is_in([13, 14])] = 4                                                     # savanna
T[L & is_in([13, 14]) & tropical_forest & (nz < 0.62)] = 7                     # monsoon forest of south-east Asia and Central America
T[L & is_in([13, 14]) & ~tropical_forest & (rel < 200) & (nz > 0.72) & (np.abs(lat) < 24) & (lon > 68) & (lon < 92)] = 3   # the farmed plains of India
T[L & is_in([11, 12])] = 7                                                     # rainforest
T[L & is_in([21, 22])] = 8                                                     # desert
T[L & is_in([43, 44, 47, 48, 51, 52])] = 6                                     # boreal forest
T[L & is_in([62])] = 9                                                         # tundra
hills = L & (((rel >= 750) & (mean >= 300)) | ((mean >= 1800) & (rel >= 450)))
mtn = L & (((rel >= 1500) & (mean >= 900)) | ((mean >= 3400) & (rel >= 900)))
T[hills & (T != 10)] = 11; T[mtn] = 12
T[L & (is_in([61]) | glacier)] = 10                                            # ice sheets and glaciers
T[L & (kg == 0) & (lat > 60)] = 9
WET = [(-81.6, -80.3, 25.2, 26.6), (-91.8, -89.2, 29.1, 30.4), (24.5, 30, 51.2, 52.6), (72, 83, 56.5, 59.8), (29, 32, 6.3, 9.6), (-58.6, -55.4, -20, -16.2),
       (22, 24, -20, -18.6), (88.6, 90.6, 21.5, 22.6), (46, 48.2, 30.4, 32), (-92, -80, 51.5, 56), (-5.2, -3, 14, 16.2), (-60.5, -57, -32, -27.5),
       (28, 30.5, 44.8, 45.6), (104.2, 106.5, 9, 10.6), (139, 141.5, -8.6, -6.5), (-62.5, -60.5, 8.4, 9.8)]   # Everglades, Mississippi delta, Pripyat, Vasyugan, Sudd, Pantanal, Okavango, Sundarbans, Mesopotamian marshes, Hudson Bay lowlands, Inner Niger delta, Ibera/Parana, Danube delta, Mekong delta, southern New Guinea, Orinoco delta
for a, b, c, d in WET:
    ex = np.minimum(np.minimum(lon - a, b - lon) / max(0.3, (b - a) * 0.25), np.minimum(lat - c, d - lat) / max(0.3, (d - c) * 0.25))   # 0 at the box edge, 1 well inside
    T[L & (ex > 0) & (rel < 220) & (n2 < 0.35 + 0.6 * np.clip(ex, 0, 1))] = 13
T[lake] = 2
if True:                                                                       # coast: sea hexes that touch land
    landish = land.copy(); sea = np.nonzero(~land)[0]
    r_, c_ = rr, cc
    for dr, dco, dce in ((0, -1, -1), (0, 1, 1), (-1, 0, -1), (-1, 1, 0), (1, 0, -1), (1, 1, 0)):   # (row step, col step on odd rows, on even rows)
        r2 = r_ + dr; c2 = (c_ + np.where(r_ & 1, dco, dce)) % COLS; v = (r2 >= 0) & (r2 < ROWS)
        j = np.where(v, r2 * COLS + c2, 0); T[(~land) & v & land[j] & ok] = 1
T[~ok] = 0
names = ['Ocean', 'Coast', 'Lake', 'Plains', 'Grassland', 'Forest', 'Boreal', 'Jungle', 'Desert', 'Tundra', 'Ice', 'Hills', 'Mountains', 'Marsh']
print({names[k]: int(v) for k, v in zip(*np.unique(T, return_counts=True))})
elev = np.where(land, np.clip(np.rint(mean / 10), 0, 900), 0).astype(int)

# ---- today's countries
adm = Layer(SRC + '/ne_50m_admin_0_countries.geojson'); og, olon, olat, unrle = old_grid()
ci = majority(sample(adm)); ctab = list(og['ctab']); cidx = np.full(N, -1, np.int32)
for i in np.nonzero(land & (ci >= 0))[0]:
    code = adm.props[ci[i]]['ADM0_A3']
    if code == 'ATA': continue
    if code not in ctab: ctab.append(code)
    cidx[i] = ctab.index(code)
# city-states and small islands too small for a 61 km hex still get one, at their capital
FORCE = {'SGP': (103.82, 1.35), 'HKG': (114.17, 22.32), 'BHR': (50.55, 26.07), 'MLT': (14.45, 35.9), 'CPV': (-23.52, 14.93), 'COM': (43.25, -11.7), 'BRB': (-59.55, 13.17),
         'MDV': (73.51, 4.17), 'STP': (6.73, 0.34), 'MAC': None}
forced = {}
for code, ll in FORCE.items():
    if not ll: continue
    x, yv = ee_fwd(ll[0], ll[1]); d = (PX - float(x)) ** 2 + (PY - float(yv)) ** 2; near = np.argsort(d)[:7]
    cand = [i for i in near if not land[i]] or [near[0]]                     # prefer a sea hex, so no neighbour loses land
    i = int(cand[0]); land[i] = True; T[i] = 3; elev[i] = max(elev[i], 1)
    if code not in ctab: ctab.append(code)
    cidx[i] = ctab.index(code); forced[i] = ll
print('countries', len(ctab), 'land without country', int((land & (cidx < 0)).sum()))

# ---- borders through time
pnames = list(og['pnames']); polity = []; report = collections.Counter()
emp_all = collections.defaultdict(collections.Counter); per_year = {}
layers = {y: Layer(base_file(y), keep=lambda p: p.get('NAME')) for y in BASE_YEARS}
for s, y in enumerate(BASE_YEARS):                                             # how the old map named each source polity
    Ly = layers[y]; old = unrle(og['polity'][s]); at = Ly.at(olon, olat); emp = collections.defaultdict(collections.Counter)
    for i in np.nonzero((at >= 0) & (old >= 0))[0]: emp[Ly.props[at[i]]['NAME']][og['pnames'][old[i]]] += 1
    per_year[y] = {k: v.most_common(1)[0][0] for k, v in emp.items() if v.most_common(1)[0][1] >= 0.6 * sum(v.values())}
    for k, v in per_year[y].items(): emp_all[k][v] += 1
code_of = {k: v.most_common(1)[0][0] for k, v in emp_all.items()}; is_code = lambda v: bool(re.fullmatch(r'[A-Z]{3}', v or ''))
# The same state under its different source names gets one code, so it keeps one colour and one name table (ERA_NAMES in world.js).
ALIAS = [(r'Portuguese Brazil|Viceroyalty of Brazil', 'PRT'), (r'Dutch Brazil', 'NLD'), (r'Ethiopia \\(Italy\\)', 'ITA'), (r"^(Qing|Manchu Empire|China$|Chinese warlords|Post-Ming|Republic of China|People's Republic of China)", 'CHN'), (r'Japan|Tokugawa', 'JPN'),
         (r"Korea, Democratic|North Korea", 'PRK'), (r'^Korea|Joseon|Chosen|South Korea', 'KOR'), (r'^India$', 'IND'), (r'^Mughal', 'MUG'), (r'^Pakistan', 'PAK'),
         (r'Brazil', 'BRA'), (r'^Argentin|United Provinces of (the )?R[ií]o', 'ARG'), (r'^Australia$', 'AUS'), (r'^New Zealand$', 'NZL'), (r'^Egypt', 'EGY'),
         (r'Ethiopia|Abyssinia', 'ETH'), (r'Siam|Thailand|Rattanakosin|Ayutthaya', 'THA'), (r'Burma|^Ava$|Konbaung|Myanmar|Toungoo|Taungoo', 'MMR'),
         (r'^Republic of Viet', None), (r'Dai Viet|Đại Việt|Annam|^Viet|Tonkin|Nguy[eễ]n|Tr[iị]nh', 'VNM'), (r'Afghanistan|Durrani', 'AFG'), (r'^Peru$', 'PER'), (r'^Chile$', 'CHL'),
         (r'^Colombia$|Gran Colombia|United States of Colombia|Granadine Confederation|Republic of New Granada', 'COL'), (r'^Venezuela', 'VEN'), (r'^Bolivia', 'BOL'),
         (r'^Ecuador', 'ECU'), (r'^Paraguay', 'PRY'), (r'^Uruguay', 'URY'), (r'South Africa', 'ZAF'), (r'^Indonesia$', 'IDN'), (r'Saudi Arabia|Nejd', 'SAU'),
         (r'Dutch East Indies|Netherlands Indies', 'NLD'), (r'British East India Company|British Raj|^British ', 'GBR'), (r'French Indo|^French ', 'FRA'), (r'Belgian Congo', 'BEL'),
         (r'\((UK|United Kingdom|Britain)\)', 'GBR'), (r'\(France\)', 'FRA'), (r'\(Portugal\)', 'PRT'), (r'\(Spain\)', 'ESP'), (r'\(Italy\)', 'ITA'), (r'\(Belgium\)', 'BEL'),
         (r'\(Netherlands\)', 'NLD'), (r'\(Germany\)', 'DEU'), (r'\(Japan\)', 'JPN'), (r'\((USA|US)\)', 'USA'), (r'\(Denmark\)', 'DNK'), (r'\(Australia\)', 'AUS')]
OVER = {'United Kingdom': 'GBR', 'United Kingdom of Great Britain and Ireland': 'GBR', 'England': 'GBR', 'Great Britain': 'GBR', 'England and Ireland': 'GBR', 'France': 'FRA', 'Netherlands': 'NLD',
        'Dutch Republic': 'NLD', 'Portugal': 'PRT', 'Spain': 'ESP', 'Belgium': 'BEL', 'Germany': 'DEU', 'Italy': 'ITA', 'Japan': 'JPN', 'Empire of Japan': 'JPN', 'Imperial Japan': 'JPN',
        'United States': 'USA', 'United States of America': 'USA', 'Denmark': 'DNK', 'Russia': 'RUS', 'Russian Empire': 'RUS', 'USSR': 'RUS', 'Ottoman Empire': 'TUR', 'Australia': 'AUS'}
alias_hits = collections.defaultdict(set)
def alias(nm):
    for rx, code in ALIAS:
        if re.search(rx, nm, re.I): alias_hits[code].add(nm); return code or nm
    return None
for s, y in enumerate(BASE_YEARS):
    Ly = layers[y]; pi = majority(sample(Ly), need=3); arr = np.full(N, -1, np.int32); cache = {}
    for i in np.nonzero(land & (pi >= 0))[0]:
        g = pi[i]
        if g not in cache:
            p = Ly.props[g]; nm = p['NAME']; sub = p.get('SUBJECTO')
            pc = per_year[y].get(nm); name = (pc if is_code(pc) else None) or alias(nm) or pc or ((OVER.get(sub) or (code_of.get(sub) if is_code(code_of.get(sub)) else None)) if sub and sub != nm else None) or code_of.get(nm) or nm
            if name not in pnames: pnames.append(name)
            cache[g] = pnames.index(name)
        arr[i] = cache[g]
        if not is_code(pnames[arr[i]]): report[pnames[arr[i]]] += 1
    for i, ll in forced.items():                                               # a forced hex follows whoever held its capital that year
        g = int(Ly.at([ll[0]], [ll[1]])[0])
        if g >= 0:
            p = Ly.props[g]; nm = p['NAME']; sub = p.get('SUBJECTO'); pc = per_year[y].get(nm); name = (pc if is_code(pc) else None) or alias(nm) or pc or (OVER.get(sub) if sub and sub != nm else None) or code_of.get(nm) or nm
            if name not in pnames: pnames.append(name)
            arr[i] = pnames.index(name)
        else:
            nb = [arr[j] for j in nbrs(i) if arr[j] >= 0]; arr[i] = collections.Counter(nb).most_common(1)[0][0] if nb else -1
    polity.append(arr); print(y, 'claimed land', int((arr >= 0).sum()), 'of', int(land.sum()))
def rle(a):
    out = []; a = a.tolist(); k = 0
    while k < len(a):
        j = k
        while j < len(a) and a[j] == a[k]: j += 1
        out += [a[k], j - k]; k = j
    return out

# ---- rivers
rivers = []; fc = json.load(open(SRC + '/ne_10m_rivers_lake_centerlines.geojson'))
for f in fc['features']:
    if not f.get('geometry'): continue
    sr = f['properties'].get('scalerank', 9)
    if sr > 6: continue
    g = shape(f['geometry'])
    for line in (g.geoms if hasattr(g, 'geoms') else [g]):
        xy = np.array(line.coords)[:, :2]
        if xy[:, 1].max() < LAT_S or xy[:, 1].min() > LAT_N: continue
        x, yv = ee_fwd(xy[:, 0], xy[:, 1]); cut = np.nonzero(np.abs(np.diff(x)) > 3000)[0] + 1
        for seg in np.split(np.arange(len(x)), cut):
            if len(seg) < 2: continue
            ls = LineString(np.c_[x[seg], yv[seg]]).simplify(6)
            if ls.length < 60: continue
            pts = np.array(ls.coords); rank = int(min(6, max(1, sr - (1 if sr > 3 else 0))))
            rivers.append([rank] + [int(round(v)) for p in pts for v in (p[0] - X0, Y1 - p[1])])
print('rivers', len(rivers), 'numbers', sum(len(r) for r in rivers))

grid = dict(cols=COLS, rows=ROWS, R=R, X0=round(X0, 3), Y1=round(Y1, 3), proj='+proj=eqearth +lon_0=11 +R=6371007.2', world=1,
            terrain=''.join(chr(97 + int(t)) for t in T), country=rle(cidx), ctab=ctab, cname=og.get('cname'), rivers=rivers, elev=elev.tolist())
# The snapshots of who held what (polity, pnames above) are no longer part of the game: borders.json has a map for every year, made from dated rules in tools/world/borders.
# They stay in debug.npz; the names of the peoples of 1700 were taken from them (tools/world/borders/base.npz).
json.dump(grid, open(OUT + '/grid.json', 'w'), separators=(',', ':'), ensure_ascii=False)

# ---- cities move to the new projection
ser = json.load(open(WORK + '/series_atlantic.json'))
for c in ser['cities']:
    lo, la = laea_inv(c['x'] + og['X0'], og['Y1'] - c['y']); x, yv = ee_fwd(lo, la); gx = float(x) - X0; gy = Y1 - float(yv)
    r0 = int(round(gy / (1.5 * R))); best = None
    for r in range(max(0, r0 - 1), min(ROWS, r0 + 2)):
        c0 = int(round(gx / HW - 0.5 * (r & 1)))
        for q in range(c0 - 1, c0 + 2):
            i = r * COLS + q % COLS; d = (HX[i] - gx) ** 2 + (HY[i] - R - gy) ** 2
            if best is None or d < best[0]: best = (d, i)
    c['x'] = int(round(gx)); c['y'] = int(round(gy)); c['h'] = int(best[1])
json.dump(ser, open(OUT + '/series.json', 'w'), separators=(',', ':'), ensure_ascii=False)
np.savez(OUT + '/debug.npz', T=T, lon=lon, lat=lat, land=land, cidx=cidx, pol=np.array(polity), mean=mean, rel=rel, kg=kg)
json.dump(report.most_common(400), open(OUT + '/unmapped_polities.json', 'w'), ensure_ascii=False)
print('sizes', {f: os.path.getsize(OUT + '/' + f) for f in ('grid.json', 'series.json')}, 'pnames', len(pnames))
print('alias hits', {k: sorted(v) for k, v in alias_hits.items()})
