# python3 build.py  ->  borders.json: who held every land hex in every year in which a border moved, 1700-2026.
#   years    the years with a change; names  every state and people (the old order first, so that saved games keep their numbers); native  the peoples without a state
#   first    the map of 1700 as runs [owner, length, ...] over the land hexes in order; diff[k]  what changed in years[k+1]: [hexes skipped, length, new owner, ...]
#   cities   the tiles of towns that had to move off the tile of their coordinates to stand in their own country
from rules import *
import sys, check
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
# ---- which names are peoples without a state (their land is drawn in a light wash; the country tables have no figures for them)
import americas, oceania, peoples
powers = {'GBR', 'FRA', 'ESP', 'PRT', 'NLD', 'DNK', 'RUS', 'USA', 'CAN', 'MEX', 'AUS', 'NZL', '-'}
am = americas.AMER; au = c('AUS', 'NZL')
inA = {NAMES[k] for k in np.unique(Q[:200][:, am]) if k >= 0}; inO = {NAMES[k] for k in np.unique(Q[:, au]) if k >= 0}
AM_STATES = {'Confederate States', 'Vermont Republic', 'Miskito Kingdom', 'Jesuit missions', 'Chan Santa Cruz', 'Kingdom of Hawaii', 'Oregon Country', 'Federal Republic of Central America', 'Republic of Texas', 'Republic of Yucatán', 'Haiti', 'Dominican Republic', 'Cuba', 'Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama', 'Belize', 'Jamaica', 'Bahamas', 'Barbados', 'Guyana', 'Suriname', 'Trinidad and Tobago'}
nat = {q for q in inA if q not in powers and q not in AM_STATES and not (len(q) == 3 and q.isupper())} | {q for q in inO if q not in powers}
AF_STATES = {'Trarza', 'Brakna', 'Adrar', 'Idaw Aish', 'Shilluk Kingdom', 'Wanga Kingdom', 'Shambaa Kingdom', 'Bamum Kingdom', 'Isaaq Sultanate', 'Warsangali Sultanate', 'Nejd towns', 'Oromo states', 'Busoga', 'Gyaman', 'Gonja', 'Jukun', 'Ovimbundu', 'Bukhara', 'Imbangala',
             'Flores kingdoms', 'Sumbawa kingdoms', 'Songhai', 'Tawana', 'Azande', 'Tswana', 'Sotho', 'Ngoni', 'Wolayta', 'Mangbetu', 'Bemba', 'Luba', 'Harar', 'Yam of Najran', 'Bani Yas', 'Gorontalo', 'Banggai'}
nat |= {r[0] for r in peoples.ANCH} - AF_STATES
nat |= {'Chukchi', 'Koryaks', 'Itelmen', 'Yenisei Kyrgyz', 'Ainu', 'Ainu and Nivkh', 'Turkmens', 'Kyrgyz', 'Kafiristan', 'Batak lands', 'Igorot', 'Formosan peoples', 'Papuans', 'Kanak', 'Chin', 'Central Highlands peoples', 'Tuareg', 'Toubou', 'Igbo', 'Inuit', 'Māori', 'Hawaiian chiefdoms', 'Khasi and Jaintia', 'Ni-Vanuatu', 'Solomon Islanders', 'Ewe', 'Bambara', 'Bambuk', 'Malinke'}
used = {NAMES[k] for k in np.unique(Q) if k >= 0}; nat &= used

# ---- names: the order of the map before this one, then the new ones
old_ = json.load(open(ROOT + '/borders.json'))['names'] if os.path.exists(ROOT + '/borders.json') else list(OLDN)   # a name keeps its number for good: saved games write land that was lost under that number
names = old_ + sorted(used - set(old_)); idx = {q: k for k, q in enumerate(names)}
lut = np.array([idx[q] if q in used else -9 for q in NAMES] + [-1], np.int32)
def main():
    M = lut[Q]; assert M.min() >= -1
    years = [Y0] + [Y0 + k for k in range(1, len(M)) if (M[k] != M[k - 1]).any()]
    def runs(a):
        e = np.r_[np.nonzero(np.diff(a))[0], len(a) - 1]; o = []; p = -1
        for i in e: o += [int(a[i]), int(i - p)]; p = i
        return o
    diff = []
    for y in years[1:]:
        k = y - Y0; a, b_ = M[k - 1], M[k]; x = np.nonzero(a != b_)[0]; o = []; at = 0; i = 0
        while i < len(x):
            j = i
            while j + 1 < len(x) and x[j + 1] == x[j] + 1 and b_[x[j + 1]] == b_[x[i]]: j += 1
            o += [int(x[i] - at), int(j - i + 1), int(b_[x[i]])]; at = int(x[j]) + 1; i = j + 1
        diff.append(o)
    # read it back: every year must come out as the rules have it
    cur = np.repeat(np.array(runs(M[0])[0::2]), runs(M[0])[1::2]); assert (cur == M[0]).all(); t = 0
    for k in range(1, len(M)):
        if t + 1 < len(years) and years[t + 1] == Y0 + k:
            at = 0
            for i in range(0, len(diff[t]), 3): at += diff[t][i]; cur[at:at + diff[t][i + 1]] = diff[t][i + 2]; at += diff[t][i + 1]
            t += 1
        assert (cur == M[k]).all(), Y0 + k
    mv = ROOT + '/tools/world/borders/city_tiles.json'
    import colours
    pr = [(k, j) for k in range(n) for j in nbr(k) if j > k]; cl = colours.choose(Q, NAMES, nat, (np.array([a for a, _ in pr]), np.array([b for _, b in pr])), colours.table(ROOT))
    out = dict(land=int(n), years=years, names=names, native=sorted(idx[q] for q in nat), cities=json.load(open(mv)) if os.path.exists(mv) else {}, colors={str(idx[q]): h for q, h in cl.items()}, first=runs(M[0]), diff=diff)
    json.dump(out, open(ROOT + '/borders.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(len(years), 'maps,', len(used), 'states and peoples in use,', len(names), 'names,', os.path.getsize(ROOT + '/borders.json') // 1024, 'KB')
if __name__ == '__main__': main(); check.save('/tmp/hist/q.npz')
