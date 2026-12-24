"""Land that changes hands and comes straight back: python3 tools/flicker_scan.py [years]
Lists every owner who held three or more tiles for at most [years] (default 3) between two spells of the same other owner, so that a slip in the rules of
tools/world/borders shows up. Real cases (Greek Smyrna 1919-22, the French in Cayenne...) are in the list too: read it, do not empty it."""
import json, os, sys, collections, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); b = json.load(open(ROOT + '/borders.json')); lim = int(sys.argv[1]) if len(sys.argv) > 1 else 3
z = np.load(ROOT + '/tools/world/borders/base.npz'); X, Y = z['px'], z['py']; N = b['names'] + ['nobody']
cur = np.repeat(b['first'][0::2], b['first'][1::2]); hist = [[(b['years'][0], int(o))] for o in cur]
for y, d in zip(b['years'][1:], b['diff']):
    at = 0
    for i in range(0, len(d), 3):
        at += d[i]
        for k in range(at, at + d[i + 1]): hist[k].append((y, d[i + 2]))
        at += d[i + 1]
out = collections.defaultdict(list)
for k, h in enumerate(hist):
    for (y0, a), (y1, o), (y2, c) in zip(h, h[1:], h[2:]):
        if a == c and y2 - y1 <= lim: out[(y1, y2, N[o], N[a])].append(k)
for (y1, y2, o, a), v in sorted(out.items(), key=lambda t: -len(t[1])):
    if len(v) >= 3: print(f'{y1}-{y2} {o} inside {a}: {len(v)} tiles around {X[v].mean():.0f},{Y[v].mean():.0f}')
