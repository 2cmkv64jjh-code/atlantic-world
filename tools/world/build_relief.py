"""Real hills and mountains round every city of the game: geo/relief/h<k>.json (read by relief.js).

Source: Terrain Tiles (Mapzen / Tilezen, AWS Open Data), terrarium PNGs: height = R * 256 + G + B / 256 - 32768 metres.
Those tiles are made from SRTM and GMTED2010 (NASA, USGS), ETOPO1 (NOAA), EU-DEM (Copernicus) and national height models.

For each city two sheets of heights are kept, in rings that widen with the distance (the city view squeezes the map the same way):
  near  400 m .. 30 km   111 rings x 240 directions
  far   30 km .. 165 km   26 rings x 480 directions, lowered by the curve of the earth
What is stored is not the height above the sea but how far the ground rises over the floor the town stands on: gentle rises
and tablelands are taken as level ground, hills and mountains stand out.

  python3 build_relief.py <work dir> [slug ...]      download tiles, one .npz per city
  python3 build_relief.py <work dir> --pack          write geo/relief/
"""
import sys, os, io, re, json, math, gzip, base64, time, threading, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
URL = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/%d/%d/%d.png'
NJ, NA, RHO, R0 = 111, 240, 1.04, 400.0
FJ, FA, FRHO, FR0 = 26, 480, 1.07, 30000.0
PACKS = 16


def packed(path):
    o = json.load(open(path))
    return json.loads(gzip.decompress(base64.b64decode(o['gz']))) if 'gz' in o else o


def towns():
    s = open(os.path.join(ROOT, 'cityview.js'), encoding='utf-8').read()
    i = s.index('const TOWN = {'); t = s[i:s.index('};', i)]
    return {(a or q or b): (float(x), float(y)) for a, q, b, x, y in re.findall(r"(?:'([^']+)'|\"([^\"]+)\"|([^\s:,{]+)): \[(-?[\d.]+), (-?[\d.]+)\]", t)}


DIR = [(a, b, math.hypot(a, b)) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]


def clean(H, px, steep):
    """The tiles hold a few towers of false heights (11 750 m at Albany). A real summit can be reached from the valley on one side
    at least by slopes that exist in nature; ground that can not is taken for an error and filled in from round about."""
    P = lambda A: np.pad(A, 1, mode='edge'); sh = lambda Q, a, b: Q[1 + a:Q.shape[0] - 1 + a, 1 + b:Q.shape[1] - 1 + b]; E = H.copy(); g = steep * .55 * px
    for _ in range(14):
        Q = P(E); N = E
        for a, b, d in DIR: N = np.minimum(N, sh(Q, a, b) + g * d)
        if np.abs(N - E).max() < .5: break
        E = N
    ok = H - E < max(15, g * .4)
    if ok.all(): return H
    lim = steep * px
    for _ in range(160):
        Qh, Qo = P(H), np.pad(ok, 1, mode='constant'); new = ok.copy()
        for a, b, d in DIR: new |= sh(Qo, a, b) & (np.abs(sh(Qh, a, b) - H) <= lim * d)
        if (new == ok).all(): break
        ok = new
    if ok.all(): return H
    bad = ndi.binary_dilation(~ok, iterations=2); i = ndi.distance_transform_edt(bad, return_distances=False, return_indices=True); F = H[tuple(i)]; F = np.where(bad, ndi.gaussian_filter(F, 3), H)
    clean.n += int((~ok).sum()); clean.top = max(clean.top, float((H - F).max())); return F.astype(np.float32)


clean.n = 0; clean.top = 0.


class Tiles:
    def __init__(self, work):
        self.dir = os.path.join(work, 'tiles'); self.mem = {}; self.lock = threading.Lock(); self.pool = ThreadPoolExecutor(12); self.bytes = 0

    def get(self, z, x, y):
        k = (z, x, y)
        with self.lock:
            if k in self.mem: return self.mem[k]
        p = '%s/%d_%d_%d.npy' % (self.dir, z, x, y)
        if os.path.exists(p): a = np.load(p)
        else:
            for t in range(6):
                try: b = urllib.request.urlopen(URL % k, timeout=40).read(); break
                except Exception as e:
                    if t == 5: raise
                    time.sleep(1 + 2 * t)
            self.bytes += len(b)
            q = np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32); a = (q[..., 0] * 256 + q[..., 1] + q[..., 2] / 256 - 32768).astype(np.float32)
            if z <= 9: np.save(p, a.astype(np.float16) if False else a)
        with self.lock:
            if len(self.mem) > 700: self.mem.clear()
            self.mem[k] = a
        return a

    def sheet(self, z, lat, lon, half):
        """all tiles that cover +-half metres round a place: (array, x0, y0) in pixels of that zoom"""
        n = 256 * 2 ** z; dla = half / 110540; dlo = half / (111320 * max(.05, math.cos(math.radians(lat))))
        px = lambda lo: (lo + 180) / 360 * n
        py = lambda la: (1 - math.asinh(math.tan(math.radians(max(-84.9, min(84.9, la))))) / math.pi) / 2 * n
        x0, x1 = int(px(lon - dlo) // 256), int(px(lon + dlo) // 256); y0, y1 = int(py(lat + dla) // 256), int(py(lat - dla) // 256)
        y0 = max(0, y0); y1 = min(2 ** z - 1, y1)
        ks = [(z, x % 2 ** z, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]; ts = list(self.pool.map(lambda k: self.get(*k), ks)); w = x1 - x0 + 1
        A = np.vstack([np.hstack(ts[i * w:(i + 1) * w]) for i in range(y1 - y0 + 1)])
        return clean(np.maximum(A, -20), 40075016.7 * math.cos(math.radians(lat)) / n, {11: 2.3, 9: 1.35, 7: .85}[z]), x0 * 256, y0 * 256, n


def sample(S, la, lo):
    A, x0, y0, n = S
    x = (lo + 180) / 360 * n - x0 - .5; y = (1 - np.arcsinh(np.tan(np.radians(la))) / np.pi) / 2 * n - y0 - .5
    return ndi.map_coordinates(A, [y, x], order=1, mode='nearest')


smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def disc(r): y, x = np.mgrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r + .5


def build(T, lat0, lon0, cx, cy, Rc):
    """lat0, lon0: origin of the city's map; cx, cy: its centre from there in metres; Rc: how far the town reaches today"""
    ml = 111320 * math.cos(math.radians(lat0)); ll = lambda x, y: (lat0 + y / 110540, lon0 + x / ml)
    latc, lonc = ll(cx, cy); s11, s9, s7 = T.sheet(11, latc, lonc, 13500), T.sheet(9, latc, lonc, 41500), T.sheet(7, latc, lonc, 172000)
    H = lambda x, y, r: np.where(r < 9000, sample(s11, *ll(np.where(r < 13400, x, cx), np.where(r < 13400, y, cy))), np.where(r < 34000, sample(s9, *ll(np.where(r < 41000, x, cx), np.where(r < 41000, y, cy))), sample(s7, *ll(x, y))))
    # the floor of the land: what the lower part of the neighbourhood lies at
    def floor_(S, half, step, rad, pc):
        n = int(2 * half / step) + 1; a = (np.arange(n) - (n - 1) / 2) * step; X, Y = np.meshgrid(cx + a, cy + a); D = np.maximum(0, sample(S, *ll(X, Y))); D = ndi.uniform_filter(D, 3)
        P = ndi.percentile_filter(D, pc, footprint=disc(int(round(rad / step))), mode='nearest'); P = ndi.gaussian_filter(P, rad / step * .45)
        return lambda x, y: ndi.map_coordinates(P, [(y - cy) / step + (n - 1) / 2, (x - cx) / step + (n - 1) / 2], order=1, mode='nearest'), D, X, Y
    f1, D1, X1, Y1 = floor_(s11, 12000, 240, 1900, 28); f2, *_ = floor_(s9, 40000, 800, 5600, 28)
    r1 = np.hypot(X1 - cx, Y1 - cy); base = float(np.percentile(D1[r1 < 2600], 35))
    def grid(nj, na, rho, r0, mx):
        o = np.zeros((nj, na)); m = np.zeros((nj, na)) - 1e9
        for u in (-.33, 0, .33):
            for v in (-.33, 0, .33):
                r = r0 * rho ** (np.arange(nj)[:, None] + u) * np.ones((1, na)); a = (np.arange(na)[None, :] + v) / na * 2 * np.pi; x = cx + r * np.cos(a); y = cy + r * np.sin(a)
                h = np.maximum(0, H(x, y, r)); o += h / 9; m = np.maximum(m, h)
        r = r0 * rho ** np.arange(nj)[:, None] * np.ones((1, na)); a = np.arange(na)[None, :] / na * 2 * np.pi
        return o * (1 - mx) + m * mx, r, cx + r * np.cos(a), cy + r * np.sin(a)
    h, r, x, y = grid(NJ, NA, RHO, R0, .4)
    rc = max(1500., Rc); w = smooth(.7, 1.6, r / rc); f1v = f1(x, y); f2v = np.maximum(base * .0, f2(x, y)); out_abs = h - base - 150; loc = h - f2v - 40
    n_in = h - np.where(r < 11500, f1v, f2v) - 28; n_out = np.maximum(loc, out_abs) - .0675 * np.maximum(0, r / 1000 - 8) ** 2 * smooth(8, 30, r / 1000)
    near = np.maximum(0, (1 - w) * n_in + w * n_out)
    fh, fr, fx, fy = grid(FJ, FA, FRHO, FR0, .6); far = np.maximum(0, fh - base - 150 - .0675 * (fr / 1000) ** 2)
    # the two sheets meet: near the seam the far one follows the same rule
    k = 1 - smooth(30000, 38000, fr); fl = np.maximum(0, np.maximum(fh - f2(fx, fy) - 40, fh - base - 150) - .0675 * (fr / 1000) ** 2); far = far * (1 - k) + fl * k
    return base, near, far


def code(a, hmax):  # 8 bits, finer steps low down; neighbours predicted, so that level ground costs nothing
    v = np.rint(255 * np.sqrt(np.clip(a / hmax, 0, 1))).astype(np.int32) if hmax else np.zeros(a.shape, np.int32)
    up = np.vstack([np.zeros((1, v.shape[1]), np.int32), v[:-1]]); lf = np.hstack([np.zeros((v.shape[0], 1), np.int32), v[:, :-1]]); ul = np.hstack([np.zeros((v.shape[0], 1), np.int32), up[:, :-1]])
    pr = np.clip(up + lf - ul, 0, 255); d = (v - pr + 128) % 256 - 128; z = np.where(d >= 0, 2 * d, -2 * d - 1); c = 36 + z; c = c + (c >= 92); c = np.where(c >= 127, c + 34, c)
    return ''.join(map(chr, c.ravel()))


# where the tiles still hold false heights after clean(): towers of 540 m in the middle of Reykjavik, a hill in the Pearl River at Guangzhou.
# (town, from, to: metres from the centre, directions in degrees from east by north, or None, nothing there may rise above)
MEND = [('reykjavik', 0, 4600, None, 26), ('reykjavik', 4600, 9100, None, 90), ('anchorage', 0, 9100, None, 9), ('guangzhou', 0, 6600, (110, 355), 9),
        ('palembang', 0, 9100, None, 8), ('jamshedpur', 0, 4700, None, 9), ('cap-haitien', 0, 1900, (5, 88), 120), ('provo', 9000, 15500, (112, 162), 15), ('darwin', 0, 30001, None, 25), ('douala', 9000, 16500, (280, 330), 25),
        ('rostov-on-don', 0, 6500, (200, 340), 8), ('changsha', 0, 1700, None, 12), ('cebu', 0, 9100, (275, 352), 8), ('guayaquil', 2400, 6000, (334, 360), 12), ('guayaquil', 2400, 6000, (0, 14), 12)]
MEND_FAR = [('seoul', 34000, 52000, (212, 252), 0)]


def mend(slug, S, table, r0, rho):
    r = r0 * rho ** np.arange(S.shape[0])[:, None]; a = (np.arange(S.shape[1]) * 360 / S.shape[1])[None, :]
    for s, lo, hi, d, top in table:
        if s == slug: S = np.where((r >= lo) & (r < hi) & (((a >= d[0]) & (a <= d[1])) if d else True), np.minimum(S, top), S)
    return S


def main():
    work = sys.argv[1]; os.makedirs(work + '/tiles', exist_ok=True); os.makedirs(work + '/out', exist_ok=True); idx = json.load(open(ROOT + '/geo/index.json')); pack = packed(ROOT + '/geo/pack.json'); TW = towns()
    if '--pack' in sys.argv:
        P = [{} for _ in range(PACKS)]; n = flat = 0
        for name, slug in idx.items():
            p = work + '/out/' + slug + '.npz'
            if not os.path.exists(p): continue
            q = np.load(p); near, far, base = mend(slug, q['near'], MEND, R0, RHO), mend(slug, q['far'], MEND_FAR, FR0, FRHO), float(q['base']); a, b = float(near.max()), float(far.max()); a = 0 if a < 12 else a; b = 0 if b < 120 else b; n += 1
            if not a and not b: flat += 1
            P[sum(map(ord, slug)) % PACKS][slug] = [round(base), round(a, 1), round(b, 1), [round(float(v), 1) for v in q['c']], code(near, a) if a else '', code(far, b) if b else '']
        os.makedirs(ROOT + '/geo/relief', exist_ok=True); tot = 0
        for k, o in enumerate(P):
            f = ROOT + '/geo/relief/h%d.json' % k
            if os.path.exists(f) and packed(f) == o: tot += os.path.getsize(f); continue  # nothing new in this one
            s = json.dumps({'gz': base64.b64encode(gzip.compress(json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode(), 9)).decode()}); tot += len(s); open(f, 'w').write(s); print('written', f[len(ROOT) + 1:])
        print(n, 'cities,', flat, 'on level ground,', round(tot / 1e6, 2), 'MB'); return
    want = [a for a in sys.argv[2:] if not a.startswith('--')]; T = Tiles(work); t0 = time.time(); done = 0
    todo = [(n, s) for n, s in idx.items() if (not want or s in want) and s in pack and pack[s].get('lat') is not None and (want or not os.path.exists(work + '/out/' + s + '.npz'))]
    todo.sort(key=lambda q: (round(pack[q[1]]['lat'] / 6), pack[q[1]]['lon']))  # neighbours share tiles
    for name, slug in todo:
        g = pack[slug]; la, lo = g['lat'], g['lon']; t = TW.get(name); cx = (t[1] - lo) * math.cos(math.radians(la)) * 111320 if t else 0.; cy = (t[0] - la) * 110540 if t else 0.
        clean.n = 0; clean.top = 0.
        try: base, near, far = build(T, la, lo, cx, cy, g['R'])
        except Exception as e: print('FAILED', name, repr(e)[:200], flush=True); continue
        np.savez_compressed(work + '/out/' + slug + '.npz', near=near.astype(np.float32), far=far.astype(np.float32), base=base, c=[cx, cy]); done += 1
        if clean.top > 150: print('  cleaned', name, clean.n, 'points, up to %d m' % clean.top, flush=True)
        if want or done % 20 == 0: print(done, '/', len(todo), name, 'floor %d m' % base, 'near %d far %d' % (near.max(), far.max()), '%.0f MB %.0f s' % (T.bytes / 1e6, time.time() - t0), flush=True)
    print('READY', done, flush=True)


if __name__ == '__main__': main()
