"""Adds every country of the world to series.json (population, GDP per person, life expectancy, literacy, 1700-2060).

The hundred countries of the Atlantic game keep their series unchanged. New countries follow the same recipe:
  population      Gapminder (1800-2100, UN medium projection after 2020); before 1800 the Maddison 1700/1820 ratio
                  where Maddison has one, else a regional growth rate.
  GDP per person  Maddison Project 2020 (2011 int$) for 1820-2018, gaps bridged with the shape of Gapminder's series;
                  projections follow Gapminder's growth path from the last Maddison year; before the first Maddison
                  year the Gapminder shape, scaled.
  life expectancy Gapminder (1800-2100); held at the 1800 value before 1800.
  literacy        regional historical anchors (UNESCO 1957 survey, Buringh & van Zanden) joined to Gapminder/World Bank
                  adult literacy after 1975.
Usage: python3 build_series.py /home/claude/world/out"""
import sys, json, csv, math, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wgeo import SRC, WORK
OUT = sys.argv[1]; ser = json.load(open(OUT + '/series.json')); grid = json.load(open(OUT + '/grid.json')); YRS = ser['years']
D = SRC + '/gmf/countries_etc_datapoints/'
def gm(n):
    d = collections.defaultdict(dict)
    for r in csv.DictReader(open(D + f'ddf--datapoints--{n}--by--country--time.csv')): d[r['country']][int(r['time'])] = float(r[n])
    return d
POP, GDP, LEX = gm('pop'), gm('gdp_pcap'), gm('lex')
LIT = collections.defaultdict(dict)
for r in csv.DictReader(open(SRC + '/gm/countries-etc-datapoints/ddf--datapoints--literacy_rate_adult_total_percent_of_people_ages_15_and_above--by--geo--time.csv')):
    LIT[r['geo']][int(r['time'])] = float(r['literacy_rate_adult_total_percent_of_people_ages_15_and_above'])
MG = collections.defaultdict(dict); MP = collections.defaultdict(dict)
for r in csv.DictReader(open(SRC + '/maddison.csv')):
    if r['GDP per capita']: MG[r['Entity']][int(r['Year'])] = float(r['GDP per capita'])
    if r['Population']: MP[r['Entity']][int(r['Year'])] = float(r['Population'])
adm = json.load(open(SRC + '/ne_50m_admin_0_countries.geojson'))
NAME = {f['properties']['ADM0_A3']: f['properties']['NAME_LONG'] for f in adm['features']}
ISO = {f['properties']['ADM0_A3']: f['properties']['ISO_A3_EH'] for f in adm['features']}
REG = {f['properties']['ADM0_A3']: (f['properties']['CONTINENT'], f['properties']['SUBREGION']) for f in adm['features']}
MAD_ALIAS = {"Côte d'Ivoire": "Cote d'Ivoire", 'Dem. Rep. Korea': 'North Korea', 'Republic of Korea': 'South Korea', 'Lao PDR': 'Laos', 'Democratic Republic of the Congo': 'Democratic Republic of Congo',
             'Republic of the Congo': 'Congo', 'Kingdom of eSwatini': 'Eswatini', 'Brunei Darussalam': 'Brunei', 'Timor-Leste': 'Timor', 'Russian Federation': 'Russia', 'Czech Republic': 'Czechia'}
# territories with no series of their own: (donor for per-person values, people in 2020)
DONOR = {'FRO': ('dnk', 52e3), 'KAS': ('ind', 0), 'SOL': ('som', 4.5e6), 'NCL': ('fji', 272e3), 'ATF': ('fra', 0), 'FLK': ('gbr', 3.5e3), 'SGS': ('gbr', 0)}
SPLIT = {'SOM': 0.72}   # Somalia's series covers Somaliland too: leave it the rest
# yearly growth of population in the 1700s where Maddison gives no 1700 figure
GROW = {'Africa': 0.0014, 'Asia': 0.0025, 'South America': 0.004, 'North America': 0.004, 'Oceania': 0.0005, 'Europe': 0.004}
def interp(d, y, log=True):
    ks = sorted(d)
    if y <= ks[0]: return d[ks[0]]
    if y >= ks[-1]: return d[ks[-1]]
    for a, b in zip(ks, ks[1:]):
        if a <= y <= b:
            t = (y - a) / (b - a)
            return math.exp(math.log(max(d[a], 1e-9)) * (1 - t) + math.log(max(d[b], 1e-9)) * t) if log else d[a] * (1 - t) + d[b] * t
def sig(v, n=3):
    if v == 0: return 0
    e = n - 1 - int(math.floor(math.log10(abs(v)))); return round(v, e) if e > 0 else float(int(round(v, e)))
def lit_series(code, le):
    """Adult literacy: anchors by region for 1700/1800/1900/1950, then data."""
    cont, sub = REG.get(code, ('Asia', ''))
    A = {'Eastern Asia': (12, 15, 25, 55), 'South-Eastern Asia': (5, 7, 15, 40), 'Southern Asia': (4, 5, 7, 18), 'Western Asia': (4, 5, 9, 25), 'Central Asia': (2, 3, 8, 70),
         'Northern Africa': (3, 4, 7, 15), 'South America': (6, 9, 30, 62), 'Central America': (6, 9, 25, 55), 'Caribbean': (6, 9, 35, 70), 'Australia and New Zealand': (0, 2, 92, 98),
         'Melanesia': (0, 1, 5, 20), 'Polynesia': (0, 5, 60, 90)}.get(sub, (1, 2, 4, 12) if cont == 'Africa' else (5, 8, 20, 50))
    SP = {'JPN': (20, 30, 75, 97), 'KOR': (10, 12, 20, 40), 'PRK': (10, 12, 20, 45), 'CHN': (12, 15, 20, 35), 'ARG': (6, 12, 52, 88), 'URY': (6, 12, 58, 90), 'CHL': (6, 12, 42, 80), 'LKA': (8, 10, 26, 65),
          'THA': (8, 10, 18, 52), 'MMR': (10, 12, 25, 50), 'PHL': (5, 10, 40, 62), 'ZAF': (1, 3, 20, 45), 'ETH': (2, 3, 3, 5), 'BRA': (3, 6, 35, 49), 'ISR': (10, 12, 30, 85), 'MNG': (2, 2, 3, 40), 'NZL': (0, 2, 93, 98), 'AUS': (0, 2, 92, 98)}
    a = dict(zip((1700, 1800, 1900, 1950), SP.get(code, A)))
    obs = {y: v for y, v in LIT.get((ISO.get(code) or code).lower(), {}).items() if y >= 1975}
    if obs:
        y0 = min(obs); a[y0] = obs[y0]; a.update(obs)
        if a[1950] > a[y0]: a[1950] = a[y0] * 0.6
    else: a[2000] = min(99, a[1950] + (99 - a[1950]) * 0.7)
    last = max(a); a[2060] = max(a[last], min(99.5, a[last] + (99.5 - a[last]) * 0.8))
    out = [round(min(99.5, max(0, interp(a, y, log=False))), 1) for y in YRS]
    for i in range(1, len(out)): out[i] = max(out[i], out[i - 1]) if YRS[i] > 1950 else out[i]
    return out
ratios = []
for code in grid['ctab']:
    k = (ISO.get(code) or code).lower(); m = MG.get(MAD_ALIAS.get(NAME.get(code), NAME.get(code)))
    if m and k in GDP and 2000 in m and 2000 in GDP[k]: ratios.append(m[2000] / GDP[k][2000])
K = sorted(ratios)[len(ratios) // 2]; print('Maddison / Gapminder GDP level, median', round(K, 3))
added = []; notes = ser.setdefault('notes', {})
for c in ser['countries'].values(): c['f'] = 1          # every country now lies wholly on the map
for code in grid['ctab']:
    if code in ser['countries']: continue
    k = (ISO.get(code) or code).lower()
    if k == '-99': k = code.lower()
    k = {'sds': 'ssd', 'psx': 'pse', 'sah': 'esh'}.get(k, k); anchor = None
    if code in DONOR: k, anchor = DONOR[code]
    if k not in POP or k not in GDP or k not in LEX: print('skip (no data)', code, NAME.get(code)); continue
    name = NAME.get(code, code); mname = MAD_ALIAS.get(name, name) if code not in DONOR else None; cont = REG.get(code, ('Asia', ''))[0]
    # population
    p = dict(POP[k]); f = SPLIT.get(code, 1) * (anchor / p[2020] if anchor is not None else 1); mp = MP.get(mname, {})
    if 1700 in mp and 1820 in mp and mp[1820] > 0: p1700 = interp(p, 1820) * mp[1700] / mp[1820]; pn = 'Maddison 1700/1820 ratio'
    else: p1700 = p[1800] / (1 + GROW.get(cont, 0.002)) ** 100; pn = f'{GROW.get(cont, 0.002) * 100:.2f}%/yr before 1800 (regional)'
    if code in ('AUS', 'NZL', 'PNG', 'FJI', 'SLB', 'VUT', 'WSM', 'NCL'): p1700 = p[1800]; pn = 'held at the 1800 figure before 1800'
    p[1700] = p1700; pop = [sig(interp(p, y) * f) for y in YRS]
    # GDP per person
    g = dict(GDP[k]); m = {y: v for y, v in MG.get(mname, {}).items() if 1700 <= y <= 2018}
    if len(m) >= 5:
        ys = sorted(m); first, last = ys[0], ys[-1]; out = {}
        for y in YRS:
            if y < first: out[y] = m[first] * interp(g, max(1800, y)) / interp(g, max(1800, first))
            elif y > last: out[y] = m[last] * interp(g, y) / interp(g, last)
            else:
                a = max(v for v in ys if v <= y); b = min(v for v in ys if v >= y)
                if a == b or b - a <= 10: out[y] = interp(m, y)
                else: t = (y - a) / (b - a); sh = interp(g, max(1800, y)) / math.exp(math.log(interp(g, max(1800, a))) * (1 - t) + math.log(interp(g, max(1800, b))) * t); out[y] = interp(m, y) * sh
        if code == 'ZAF':                      # Maddison's early figure is the Cape Colony's settlers, not the whole country
            for y in YRS:
                if y < 1820: out[y] = out[1820]
        gdp = [sig(out[y]) for y in YRS]; gn = f'Maddison from {first}'
    else: gdp = [sig(interp(g, max(1800, y)) * K) for y in YRS]; gn = 'Gapminder income scaled to 2011 int$ (no Maddison series)'
    le = [round(interp(LEX[k], max(1800, y), log=False), 1) for y in YRS]
    ser['countries'][code] = dict(n=name, pop=pop, gdp=gdp, le=le, lit=lit_series(code, le), f=1); notes[code] = f'population: {pn}; GDP per person: {gn}'; added.append(code)
json.dump(ser, open(OUT + '/series.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('added', len(added), 'countries; total', len(ser['countries']))
tot = lambda y: sum(c['pop'][YRS.index(y)] for c in ser['countries'].values()) / 1e9
print('world population, billions:', {y: round(tot(y), 2) for y in (1700, 1800, 1900, 1950, 2000, 2020, 2060)})
for c in ('CHN', 'IND', 'JPN', 'BRA', 'ETH', 'AUS', 'IDN', 'ZAF'):
    s = ser['countries'][c]; print(c, [(y, round(s['pop'][YRS.index(y)] / 1e6, 1), s['gdp'][YRS.index(y)], s['le'][YRS.index(y)], s['lit'][YRS.index(y)]) for y in (1700, 1800, 1900, 1950, 2000, 2060)])
