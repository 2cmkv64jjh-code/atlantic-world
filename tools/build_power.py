# Builds power.js: power stations for the map's power layer.
# Source: WRI Global Power Plant Database v1.3 (CC BY 4.0), stations of 500 MW or more with a commissioning year, on the map's extent,
# plus hand-checked landmark stations with their real opening (and closing) years. The WRI list only holds plants operating around 2019,
# and its "commissioning year" is often the capacity-weighted average year of a plant's units, so landmark entries replace WRI rows by name.
import csv, json, sys, math

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gppd/gppd.csv'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'power.js'
FUEL = {'Coal': 'C', 'Gas': 'G', 'Oil': 'O', 'Nuclear': 'N', 'Hydro': 'H', 'Wind': 'W', 'Solar': 'S', 'Biomass': 'B', 'Petcoke': 'O', 'Geothermal': 'B', 'Waste': 'B', 'Cogeneration': 'G', 'Storage': 'H', 'Other': 'B', 'Wave and Tidal': 'H'}

# [lat, lon, MW, fuel, first year, last year or 0, name]
LANDMARKS = [
  [51.186, -0.612, 1, 'H', 1881, 1884, 'Godalming (first public electricity supply)'],
  # early and since-closed stations the WRI list cannot hold (compiled; positions to about a kilometre)
  [40.746, -73.972, 120, 'C', 1901, 2005, 'Waterside, New York'],
  [41.853, -87.645, 180, 'C', 1903, 2012, 'Fisk Street, Chicago'],
  [51.478, -0.181, 50, 'C', 1905, 2002, 'Lots Road, London (Underground)'],
  [46.570, -72.750, 200, 'H', 1901, 0, 'Shawinigan'],
  [20.220, -97.990, 110, 'H', 1905, 0, 'Necaxa'],
  [58.280, 12.270, 80, 'H', 1910, 0, 'Olidan, Trollhättan'],
  [59.870, 8.490, 108, 'H', 1911, 0, 'Vemork, Rjukan'],
  [40.396, -91.374, 142, 'H', 1913, 0, 'Keokuk Dam'],
  [66.960, 19.810, 50, 'H', 1915, 0, 'Porjus'],
  [51.720, 12.390, 180, 'C', 1915, 1992, 'Zschornewitz (lignite)'],
  [40.796, -73.911, 600, 'C', 1921, 1968, 'Hell Gate, New York'],
  [48.930, 2.300, 350, 'C', 1922, 1985, 'Gennevilliers, Paris'],
  [47.630, 11.340, 124, 'H', 1924, 0, 'Walchensee'],
  [51.520, 0.110, 600, 'C', 1925, 1981, 'Barking'],
  [39.660, -76.170, 548, 'H', 1928, 0, 'Conowingo Dam'],
  [52.706, -8.612, 86, 'H', 1929, 0, 'Ardnacrusha (Shannon Scheme)'],
  [52.630, -2.510, 200, 'C', 1932, 1969, 'Ironbridge A'],
  [51.460, 0.390, 1400, 'C', 1956, 2013, 'Tilbury'],
  [44.140, 4.700, 80, 'N', 1959, 1984, 'Marcoule'],
  [52.760, -1.930, 1000, 'C', 1961, 2016, 'Rugeley'],
  [51.690, -2.490, 276, 'N', 1962, 1989, 'Berkeley'],
  [51.740, 0.900, 242, 'N', 1962, 2002, 'Bradwell'],
  [51.210, -3.130, 500, 'N', 1965, 2000, 'Hinkley Point A'],
  [53.720, -1.280, 2000, 'C', 1966, 2016, 'Ferrybridge C'],
  [55.970, -2.970, 1200, 'C', 1967, 2013, 'Cockenzie'],
  [53.710, -1.130, 2000, 'C', 1967, 2018, 'Eggborough'],
  [52.630, -2.510, 1000, 'C', 1969, 2015, 'Ironbridge B'],
  [51.620, -1.260, 2000, 'C', 1970, 2013, 'Didcot A'],
  [51.420, 0.600, 2000, 'C', 1970, 2012, 'Kingsnorth'],
  [56.050, -3.680, 2400, 'C', 1970, 2016, 'Longannet'],
  [40.707, -74.004, 1, 'C', 1882, 1890, 'Pearl Street Station (Edison)'],
  [51.517, -0.105, 1, 'C', 1882, 1886, 'Holborn Viaduct (Edison)'],
  [51.480, -0.020, 30, 'C', 1891, 1983, 'Deptford (Ferranti)'],
  [49.070, 9.150, 1, 'H', 1891, 0, 'Lauffen (Lauffen–Frankfurt line)'],
  [43.080, -79.030, 37, 'H', 1895, 1961, 'Adams Power Plant, Niagara Falls'],
  [47.560, 7.800, 17, 'H', 1898, 2010, 'Rheinfelden'],
  [43.140, -79.040, 417, 'H', 1922, 0, 'Sir Adam Beck I, Niagara'],
  [34.800, -87.630, 663, 'H', 1925, 0, 'Wilson Dam'],
  [59.910, 32.330, 86, 'H', 1926, 0, 'Volkhov'],
  [52.490, 13.490, 270, 'C', 1926, 2017, 'Klingenberg, Berlin'],
  [47.870, 35.090, 1569, 'H', 1932, 0, 'DniproHES (Dnieper)'],
  [51.482, -0.145, 509, 'C', 1933, 1983, 'Battersea'],
  [36.016, -114.737, 2080, 'H', 1936, 0, 'Hoover Dam'],
  [36.220, -84.090, 131, 'H', 1936, 0, 'Norris Dam (TVA)'],
  [45.640, -121.940, 1093, 'H', 1938, 0, 'Bonneville Dam'],
  [47.957, -118.980, 6809, 'H', 1942, 0, 'Grand Coulee Dam'],
  [51.508, -0.099, 300, 'O', 1952, 1981, 'Bankside (now Tate Modern)'],
  [55.080, 36.570, 5, 'N', 1954, 2002, 'Obninsk (first nuclear power to a grid)'],
  [54.420, -3.500, 196, 'N', 1956, 2003, 'Calder Hall'],
  [40.620, -80.430, 60, 'N', 1957, 1982, 'Shippingport'],
  [40.150, -76.720, 880, 'N', 1974, 2019, 'Three Mile Island'],
  [51.390, 30.100, 4000, 'N', 1977, 2000, 'Chernobyl'],
  [47.900, 7.560, 1760, 'N', 1977, 2020, 'Fessenheim'],
  [52.860, -1.250, 2000, 'C', 1968, 2024, 'Ratcliffe-on-Soar (Britain\'s last coal station)'],
  [53.880, 1.790, 1218, 'W', 2019, 0, 'Hornsea One (offshore wind)'],
]
DROP = ['conowingo', 'keokuk', 'shawinigan', 'hoover dam', 'grand coulee', 'wilson dam', 'dnieper', 'dniprohes', 'chernobyl', 'fessenheim', 'three mile island', 'bonneville', 'ratcliffe', 'norris', 'sir adam beck']

def main():
  rows, out = list(csv.DictReader(open(SRC, encoding='utf-8'))), []
  for r in rows:
    try: lat, lon, mw = float(r['latitude']), float(r['longitude']), float(r['capacity_mw'] or 0)
    except ValueError: continue
    old = -170 <= lon <= 60 and 5 <= lat <= 75   # the first map's extent keeps its 500 MW floor; the rest of the world starts at 800 MW to keep the file small
    if not (-56 <= lat <= 84) or mw < (500 if old else 800) or not r['commissioning_year']: continue
    if any(d in r['name'].lower() for d in DROP): continue
    f, y0, y1 = FUEL.get(r['primary_fuel'], 'B'), max(1880, int(float(r['commissioning_year']))), 0
    if r['country'] == 'GBR' and f == 'C': y1 = 2025          # Britain closed its last coal station in 2024
    if r['country'] == 'DEU' and f == 'N': y1 = 2023          # Germany shut its last reactors in April 2023
    if r['country'] == 'DEU' and f == 'C': y1 = 2038          # German coal exit, set in law for 2038 at the latest
    out.append([round(lat, 3), round(lon, 3), round(mw), f, y0, y1, r['name']])
  out += LANDMARKS
  out.sort(key=lambda e: (e[4], -e[2]))
  js = ('// Power stations for the power layer: [lat, lon, MW, fuel C/G/O/N/H/W/S/B, first year, last year (0 = still running), name].\n'
        '// Source: WRI Global Power Plant Database v1.3 (CC BY 4.0), stations of 500 MW or more, plus hand-checked landmark stations\n'
        '// with their real opening and closing years. Built by tools/build_power.py.\n'
        'const POWER = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
  open(OUT, 'w', encoding='utf-8').write(js)
  from collections import Counter
  print(len(out), 'stations,', round(len(js) / 1024), 'KB;', Counter(e[3] for e in out))

main()
