# The yearly political map, 1700-2026, on the game's hexes, and the small language the rule files are written in.
#   T(where, 'MUG 1700|Bengal 1717|GBR 1765|PAK 1947')   a place changes hands: owner and first year, in order. '-' = nobody, '~' = the people of the place, '*' = leave what is there
#   R('CHN', 1720, 1912, where, only=[...], no=[...])      one owner for some years, optionally only over some owners / never over some
# where: c('IND') a present-day country, u('IN-MH') a present-day province, box / poly (lon, lat), city('Pune', 1), clio('Maratha Empire', 1760); combine with | & ~
import json, os, pickle
import numpy as np
D = os.environ.get('BORDERS_DATA', '/tmp/hist')   # only for clio(): Cliopatria's polygons laid on the hexes, a check, not a source
Y0, Y1 = 1700, 2026
# base.npz: every land hex of the grid with its place, its present-day country and province (Natural Earth, public domain), the towns, and the source map of 1700/1715 for the names of peoples
_b = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base.npz')); META = json.loads(str(_b['meta'])); COLS, ROWS, CTAB = META['cols'], META['rows'], META['ctab']
LAND = _b['land']; PX = _b['px']; PY = _b['py']; CT = _b['cty']; n = len(LAND); IX = {int(h): k for k, h in enumerate(LAND)}
OLDPOL = _b['old']; OLDY = META['oldyears']; OLDN = META['oldnames']
ISO = _b['iso_u'][_b['iso']]; UN = _b['un_u'][_b['un']]; C3 = np.array([CTAB[k] if k >= 0 else '' for k in CT])
CITY = {q['n']: q for q in META['cities']}
NAMES, _ni = [], {}
def nm(s):
    if s == '-': return -1
    if s not in _ni: _ni[s] = len(NAMES); NAMES.append(s)
    return _ni[s]
Q = np.full((Y1 - Y0 + 1, n), -1, np.int16)   # the map: owner of every land hex in every year
_nb = {}
def nbr(k):
    if k in _nb: return _nb[k]
    h = int(LAND[k]); r, cc = divmod(h, COLS); o = []
    for dr, dc in (((0, -1), (0, 1), (-1, 0), (-1, 1), (1, 0), (1, 1)) if r & 1 else ((0, -1), (0, 1), (-1, -1), (-1, 0), (1, -1), (1, 0))):
        j = IX.get((r + dr) * COLS + cc + dc)
        if j is not None and 0 <= cc + dc < COLS: o.append(j)
    _nb[k] = o; return o
def c(*codes):
    for q in codes: assert q in CTAB, q
    return np.isin(C3, codes)
def u(*isos):
    m = np.zeros(n, bool)
    for q in isos:
        a = ISO == q
        if not a.any(): print('  no hex in province', q)
        m |= a
    return m
def un(country, *names):   # provinces by name, where the code list has gaps
    m = np.zeros(n, bool)
    for q in names:
        a = (UN == q) & (C3 == country)
        if not a.any(): print('  no province', country, q)
        m |= a
    return m
def box(a, b, cc, d): return (PX >= a) & (PX <= cc) & (PY >= b) & (PY <= d)   # lon0, lat0, lon1, lat1
def lon(a=-181, b=181): return (PX >= a) & (PX < b)
def lat(a=-91, b=91): return (PY >= a) & (PY < b)
def poly(*pts):
    x = np.array([p[0] for p in pts]); y = np.array([p[1] for p in pts]); m = np.zeros(n, bool); j = len(pts) - 1
    for i in range(len(pts)):
        if y[i] != y[j]: m ^= ((y[i] > PY) != (y[j] > PY)) & (PX < (x[j] - x[i]) * (PY - y[i]) / (y[j] - y[i]) + x[i])
        j = i
    return m
def city(*names, r=0):
    m = np.zeros(n, bool)
    for q in names:
        if q not in CITY: print('  no city', q); continue
        k = IX.get(CITY[q]['h'])
        if k is None: print('  city not on land', q); continue
        S = {k}
        for _ in range(r): S |= {j for q2 in S for j in nbr(q2)}
        m[list(S)] = True
    return m
_cl = None
def clio(name, y):
    global _cl
    if _cl is None:
        _cl = {}
        for nn, a, b, ar, mem, h in pickle.load(open(D + '/cliohex.pkl', 'rb')): _cl.setdefault(nn, []).append((a, b, h))
    m = np.zeros(n, bool); ok = 0
    for a, b, h in _cl[name]:
        if a <= y <= b: m[[IX[int(i)] for i in h]] = True; ok = 1
    if not ok: print('  Cliopatria has no', name, y, [(a, b) for a, b, _ in _cl[name]][:8])
    return m
def old(name, y):
    k = max(i for i, v in enumerate(OLDY) if v <= y); p = OLDN.index(name) if name in OLDN else -9; return OLDPOL[k] == p
RULES = []
NATV = np.full(n, -1, np.int16)   # the peoples of a place, for '~' in a timeline
def natives(w): NATV[w] = Q[0][w]
def R(owner, y0, y1, w, only=None, no=None):
    y0, y1 = max(Y0, y0), min(Y1 + 1, y1)
    if y1 <= y0 or not w.any(): return
    a = Q[y0 - Y0:y1 - Y0]; v = nm(owner)
    if only is None and no is None: a[:, w] = v
    else:
        m = np.broadcast_to(w, a.shape).copy()
        if only is not None: m &= np.isin(a, [nm(q) for q in only])
        if no is not None: m &= ~np.isin(a, [nm(q) for q in no])
        a[m] = v
    RULES.append((owner, y0, y1, int(w.sum())))
def T(w, line, only=None, no=None):
    if not w.any(): print('  empty place:', line[:70]); return
    e = [(' '.join(q.split()[:-1]), int(q.split()[-1])) for q in (s.strip() for s in line.split('|'))]
    for k, (o, y) in enumerate(e):
        if k and y <= e[k - 1][1]: print('  years out of order:', line)
        if o == '~':
            y1 = e[k + 1][1] if k + 1 < len(e) else Y1 + 1; Q[max(0, y - Y0):y1 - Y0, w] = NATV[w]
        elif o != '*': R(o, y, e[k + 1][1] if k + 1 < len(e) else Y1 + 1, w, only, no)
def V(w, anchors):
    """A patchwork: every hex of the place w follows the nearest anchor (lon, lat, timeline)."""
    k = np.nonzero(w)[0]; x = np.array([a[0] for a in anchors]); y = np.array([a[1] for a in anchors]); cs = np.cos(np.radians(PY[k]))
    d = ((PX[k][:, None] - x[None]) * cs[:, None]) ** 2 + (PY[k][:, None] - y[None]) ** 2; best = d.argmin(1)
    for j, a in enumerate(anchors):
        m = np.zeros(n, bool); m[k[best == j]] = True
        if m.any(): T(m, a[2])
        else: print('  anchor without a hex:', a[2][:60])
