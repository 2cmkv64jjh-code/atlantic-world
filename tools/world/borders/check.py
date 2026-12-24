# check.py modules... : run the rule files, print every city's owners for the countries given in CC, draw maps with cmap via out.npz
import sys, os, importlib, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
def line(k):
    a = Q[:, k]; o = []; p = None
    for t in range(len(a)):
        if a[t] != p: o.append(f"{NAMES[a[t]] if a[t] >= 0 else '-'} {Y0 + t}"); p = a[t]
    return ' | '.join(o)
def cities(codes):
    for q in CITY.values():
        if q['c'] in codes: print(f"{q['c']} {q['n']}: {line(IX[q['h']])}")
def save(path):
    m = dict(cols=COLS, rows=ROWS, ctab=CTAB, cities=META['gamecities']); m['years'] = list(range(Y0, Y1 + 1)); m['pnames'] = list(NAMES); np.savez_compressed(path, q=Q, land=LAND, meta=np.array(json.dumps(m)))
if __name__ == '__main__':
    mods = [a for a in sys.argv[1:] if not a.startswith('-')]
    for x in mods: importlib.import_module(x)
    print(len(RULES), 'rules,', len(NAMES), 'names,', int((Q[0] < 0).sum()), 'hexes unowned in 1700'); save('/tmp/hist/q.npz')
    cc = os.environ.get('CC'); cc and cities(cc.split(','))
