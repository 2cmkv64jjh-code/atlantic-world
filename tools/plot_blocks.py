import json, math, sys
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as P
d = json.load(open(sys.argv[1])); lim = float(sys.argv[3]) if len(sys.argv) > 3 else d['rf']
fig, ax = plt.subplots(figsize=(9, 9))
for key, col in (('c', '#c9c2b0'), ('f', '#8a6d4b')):
    a = d[key]
    for i in range(0, len(a), 6):
        x, y, w, h, an, fl = a[i:i+6]; t = math.radians(an / 10); c, s = math.cos(t), math.sin(t)
        pts = [(x + (u * c - v * s), y + (u * s + v * c)) for u, v in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))]
        ax.add_patch(P(pts, closed=True, fc='#5f9a4c' if fl else col, ec='none'))
ax.set_xlim(-lim, lim); ax.set_ylim(-lim, lim); ax.set_aspect('equal'); ax.set_facecolor('#f4f1ea')
plt.savefig(sys.argv[2], dpi=80, bbox_inches='tight')
