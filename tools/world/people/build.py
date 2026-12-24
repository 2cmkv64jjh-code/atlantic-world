# people.json: how many people a country had (totals.py) and in which of its regions they lived (regions.py), for engine.js. Run: python3 tools/world/people/build.py
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from regions import REG
from lib import LAND, COLS, ROWS, C3
from totals import TOTAL, FACTOR, points
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'people.json')
S = json.load(open(os.path.join(os.path.dirname(OUT), 'series.json')))
for k in list(TOTAL) + list(FACTOR): assert k in S['countries'], k
grid = np.zeros(COLS * ROWS, int); regs = []
for cc, years, L in REG:
    for name, m, v in L: regs.append([cc, name, years, v]); assert (grid[LAND[m]] == 0).all(), (cc, name); grid[LAND[m]] = len(regs)
runs = []; i = 0
while i < len(grid):
    j = i
    while j < len(grid) and grid[j] == grid[i]: j += 1
    runs += [int(grid[i]), j - i]; i = j
yrs = {}; out = []
for cc, name, years, v in regs: out.append([cc, name, years, v])
o = {'total': {k: points(s) for k, s in TOTAL.items()}, 'factor': {k: points(s) for k, s in FACTOR.items()}, 'regions': out, 'tiles': runs}
json.dump(o, open(OUT + '.new', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); os.replace(OUT + '.new', OUT); print(len(regs), 'regions in', len(REG), 'countries,', len(TOTAL) + len(FACTOR), 'corrected totals,', os.path.getsize(OUT), 'bytes')
# a look at the joints: the corrected figure must meet the series at its end
Y = S['years']
for k, s in TOTAL.items():
    y, v = points(s)[-1]
    if y in Y:
        q = S['countries'][k]['pop'][Y.index(y)] * S['countries'][k]['f'] / 1e6
        if abs(v / q - 1) > .04: print('  joint', k, y, v, 'series', round(q, 2))
