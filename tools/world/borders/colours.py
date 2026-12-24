# A colour for every state that has none of its own in the game's tables: neighbours, through all the years they shared a border, must not look alike.
import re, numpy as np
def lab(h):
    v = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); v = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
    X = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]) @ v / np.array([.9505, 1, 1.089]); f = np.where(X > .008856, np.cbrt(X), 7.787 * X + 16 / 116)
    return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])
def rgb(L, a, b):
    y = (L + 16) / 116; f = np.array([y + a / 500, y, y - b / 200]); X = np.where(f > 6 / 29, f ** 3, (f - 16 / 116) / 7.787) * np.array([.9505, 1, 1.089])
    v = np.array([[3.2406, -1.5372, -.4986], [-.9689, 1.8758, .0415], [.0557, -.2040, 1.0570]]) @ X
    if v.min() < -.002 or v.max() > 1.002: return None
    v = np.clip(v, 0, 1); v = np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055); return '#' + ''.join(f'{int(round(q * 255)):02x}' for q in v)
def table(root):   # the colours the game sets by hand
    o = {}
    for f, name in (('content.js', 'POLITY_COLORS'), ('world.js', 'WORLD_COLORS')):
        s = open(f'{root}/{f}').read(); s = s[s.index('const ' + name):]; s = s[:s.index('};')]
        for a, b, h in re.findall(r"(?:'([^']+)'|([A-Za-z]+)) *: *'(#[0-9a-fA-F]{6})'", s): o.setdefault(a or b, h.lower())
    return o
def choose(Q, NAMES, nat, pairs, fixed):
    """Q years x hexes, pairs = (i, j) of neighbouring hexes, nat = peoples without a state, fixed = name -> colour"""
    n = len(NAMES); W = np.zeros((n, n)); st = np.array([q not in nat for q in NAMES])
    for y in range(0, len(Q), 2):
        a, b = Q[y][pairs[0]], Q[y][pairs[1]]; m = (a != b) & (a >= 0) & (b >= 0); a, b = a[m], b[m]; m = st[a] & st[b]; a, b = a[m], b[m]
        k, c = np.unique(np.minimum(a, b).astype(np.int64) * n + np.maximum(a, b), return_counts=True); W[k // n, k % n] += np.sqrt(c)
    W += W.T; cand = []
    for L in (46, 55, 64, 73):
        for C in (24, 36, 48):
            for h in range(0, 360, 12):
                q = rgb(L, C * np.cos(np.radians(h)), C * np.sin(np.radians(h)))
                if q: cand.append(q)
    K = np.array([lab(q) for q in cand]); todo = [k for k in range(n) if st[k] and NAMES[k] not in fixed and W[k].any()]; todo.sort(key=lambda k: -W[k].sum())
    col = {k: lab(fixed[NAMES[k]]) for k in range(n) if NAMES[k] in fixed}; pick = {}
    for it in range(12):
        ch = 0
        for k in todo:
            q = [j for j in np.nonzero(W[k])[0] if j in col]; E = np.zeros(len(K))
            for j in q: E += W[k, j] * np.maximum(0, 46 - np.sqrt(((K - col[j]) ** 2).sum(1))) ** 2
            E += 1e-3 * ((np.arange(len(K)) * 7919 + k * 104729) % 101)   # ties: spread over the palette
            i = int(E.argmin())
            if pick.get(k) != i: pick[k] = i; col[k] = K[i]; ch += 1
        if not ch: break
    return {NAMES[k]: cand[i] for k, i in pick.items()}
