# Income per person (2011 international dollars) where the series leads astray. Run once after build_series.py: python3 tools/world/incomes.py
# The base is the Maddison Project Database 2020. Before a country's first figure there the series had been carried back along a neighbour's or a region's growth, which led
#   to riches from oil in the pearl-fishing sheikhdoms of 1700 (Qatar 28,000 dollars), to a rich Luxembourg of peasants, and in some forty countries below what a human being needs to live.
# 1. INCOME: figures by hand. Russia follows Broadberry & Korchmina, "Catching-Up and Falling Behind" (Journal of Economic History 2024): as poor in the 1690s as in the 1880s, a peak in the 1760s;
#    the values are drawn through what the paper says in words (3% apart, 914 dollars of 1990 in the 1790s, nine tenths of Italy in the 1760s), not copied from its table of decades.
#    Romania follows Maddison's own estimates of 2010 (the 2020 database has 344 dollars in 1862, half of bare subsistence). The Gulf before oil: a guess at the level of Oman and Bahrain.
# 2. LOW: everything carried back before the first Maddison figure is pressed together so that nobody lives on less than about 650 dollars, or 92% of the first figure where that is lower.
import json, math, os, sys
def pts(s): return [(int(a), float(b)) for a, b in (p.split() for p in s.split(','))]
R = '1700 1200, 1720 1320, 1740 1510, 1760 1670, 1765 1670, 1780 1450, 1795 1285, 1805 1205, 1850 1190, 1885 1214'
def times(s, f): return ', '.join(f'{y} {round(v * f)}' for y, v in pts(s))
INCOME = {  # year value; even growth between; from the last point on the series holds
 'RUS': R, 'UKR': times(R, .92), 'BLR': times(R, .976), 'MDA': '1700 800, 1800 850, 1850 1050, 1885 1214',
 'ROU': '1700 850, 1800 900, 1850 1080, 1870 1490, 1890 1980, 1910 2650, 1915 2700, 1920 1500, 1925 1980, 1930 1850, 1940 1980, 1945 1300, 1950 1890, 1955 2525, 1960 2950, 1965 3820, 1970 4565, 1975 6020, 1980 6620, 1985 6650',
 'KWT': '1700 750, 1850 850, 1900 1100, 1930 1250, 1940 1300, 1945 2200', 'QAT': '1700 750, 1850 900, 1900 1200, 1930 1100, 1940 900, 1945 900, 1950 8000', 'ARE': '1700 700, 1850 850, 1900 1200, 1930 1100, 1945 1000, 1955 1500, 1960 2800, 1965 19000',
 'BRN': '1700 850, 1850 850, 1900 950, 1925 1700', 'LUX': '1700 1850, 1800 2050, 1850 2500, 1870 3500, 1890 4800, 1900 5700, 1915 7300, 1930 9300, 1940 9600, 1945 8000', 'PRI': '1700 800, 1800 950, 1850 1150, 1900 1250, 1930 1950, 1940 2250, 1945 2900',
 'CYP': '1700 950, 1800 1000, 1850 1100, 1880 1250, 1900 1550, 1930 1950, 1940 2200, 1945 2450', 'CYN': '1700 900, 1800 950, 1850 1050, 1880 1200, 1900 1450, 1930 1850, 1940 2150, 1945 2400', 'CUB': '1700 900, 1750 1050, 1800 1350, 1850 1800, 1870 1800, 1885 1750, 1895 1750',
 'BHS': '1700 900, 1800 1100, 1850 1200, 1900 1500, 1930 2600, 1940 3000, 1950 5200, 1960 10500, 1970 19500, 1980 21000, 1990 25000, 2000 29500, 2010 28500, 2020 25500, 2060 45000',
}
SHARE = {'LIE': ('CHE', '1700 .75, 1950 .8, 1980 1.2, 2000 1.5, 2060 1.5'), 'KOS': ('SRB', '1700 .9, 1900 .75, 1950 .5, 1990 .3, 2000 .4, 2010 .55, 2020 .62, 2060 .75')}   # a share of another country's figure
LOW = {**{c: 1950 for c in 'TGO SLE SRB NER SAH MNE MRT MLI MKD LBY GNB GIN GMB DOM HRV TCD CMR BFA BIH AFG GNQ MNG KGZ BTN OMN SDN ERI KHM SDS CAF COD KEN UGA COG RWA TZA BDI PNG AGO SLB ZMB TLS MWI MDG VUT NAM BWA SWZ LSO CPV COM'.split()},
       'ALB': 1870, 'ECU': 1870, 'CIV': 1885, 'HTI': 1945}
NOTE = {'RUS': 'Income per person before 1890 after Broadberry & Korchmina (2024)', 'ROU': 'Income per person before 1990 after Maddison (2010)', 'KWT': 'Income per person before oil (1946): an estimate', 'QAT': 'Income per person before oil (1949): an estimate', 'ARE': 'Income per person before oil (1962): an estimate'}
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'series.json'); s = json.load(open(F, encoding='utf8')); Y = s['years']; C = s['countries']
if s.get('incomes'): sys.exit('already done')
def sig(v): e = 2 - int(math.floor(math.log10(v))); return round(v, e) if e > 0 else float(int(round(v, e)))
def geo(P, y):
    for (a, p), (b, q) in zip(P, P[1:]):
        if a <= y <= b: return p * (q / p) ** ((y - a) / (b - a))
def lin(P, y):
    for (a, p), (b, q) in zip(P, P[1:]):
        if a <= y <= b: return p + (q - p) * (y - a) / (b - a)
for c, y0 in LOW.items():
    g = C[c]['gdp']; j = Y.index(y0); V = g[j]; m = min(g[:j]); T = min(650, .92 * V)
    if m < T: k = math.log(T / V) / math.log(m / V); C[c]['gdp'] = [sig(V * (v / V) ** k) for v in g[:j]] + g[j:]; print(c, [g[Y.index(y)] for y in (1700, 1800, 1900)], '->', [C[c]['gdp'][Y.index(y)] for y in (1700, 1800, 1900)], V)
for c, t in INCOME.items(): P = pts(t); C[c]['gdp'] = [sig(geo(P, y)) if y <= P[-1][0] else v for y, v in zip(Y, C[c]['gdp'])]
for c, (o, t) in SHARE.items(): C[c]['gdp'] = [sig(v * lin(pts(t), y)) for y, v in zip(Y, C[o]['gdp'])]
s['notes'].update({k: v for k, v in NOTE.items()}); s['incomes'] = 1
json.dump(s, open(F + '.new', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); os.replace(F + '.new', F); print(len(INCOME) + len(SHARE), 'series by hand,', len(LOW), 'pressed together')
