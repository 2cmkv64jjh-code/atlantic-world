# Where the people of a country lived: its regions with their population in millions by year, entered by hand from national censuses
# (USA 1790-, Britain 1801-, Germany 1816-, Italy 1861-, Russia 1897-, India 1901-, China 1953-, Brazil 1872- ...) and, before them, from standard estimates.
# Only the proportions matter here; the total of a country is in totals.py or in series.json. Between the years the figures run on evenly.
# G(country, [years], {region: (provinces or mask, [millions])})  -  the last region may take 'rest'
import sys, os, json; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'borders'))
from lib import u, un, c, box, lon, lat, poly, C3, ISO, np
REG = []
def G(cc, years, d):
    left = c(cc); L = []
    for name, (w, v) in d.items():
        m = left.copy() if isinstance(w, str) and w == 'rest' else (u(*[cc2 + '-' + q for q in w.split()]) if isinstance(w, str) else w) & left
        assert len(v) == len(years), (cc, name, len(v), len(years)); assert m.any(), (cc, name); left &= ~m; L.append((name, m, v))
    if left.any(): print('  ', cc, int(left.sum()), 'tiles in no region:', sorted(set(ISO[left]))[:12])
    REG.append((cc, years, L))

def native(y):   # the land that peoples without a state held in that year (borders.json)
    b = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'borders.json'))); own = np.repeat(b['first'][0::2], b['first'][1::2])
    for k, d in zip(b['years'][1:], b['diff']):
        if k > y: break
        at = 0
        for q in range(0, len(d), 3): at += d[q]; own[at:at + d[q + 1]] = d[q + 2]; at += d[q + 1]
    return np.isin(own, b['native'])
IND76 = native(1776)
cc2 = 'US'
# settlers, slaves and the peoples who lived there before them; until 1890 the censuses left most of the latter out
G('USA', [1700, 1750, 1776, 1790, 1800, 1820, 1840, 1860, 1880, 1900, 1920, 1940, 1960, 1980, 2000, 2020, 2060], {
  'Iroquois country, Allegheny': (u(*['US-' + q for q in 'ME NH VT MA RI CT NY NJ PA'.split()]) & IND76, [.035, .032, .030, .09, .27, .95, 1.6, 2.1, 2.7, 3.6, 4.6, 5.2, 6.3, 6.2, 6.2, 6.1, 6.0]),
  'Northeast': ('ME NH VT MA RI CT NY NJ PA',                  [.155, .635, 1.35, 1.91, 2.40, 3.43, 5.17, 8.5, 11.8, 17.4, 25.1, 30.8, 38.4, 42.9, 47.4, 51.5, 54]),
  'Cherokee and Creek country': (u(*['US-' + q for q in 'VA NC SC GA'.split()]) & IND76, [.045, .032, .030, .07, .15, .42, .75, 1.15, 1.75, 2.4, 3.1, 3.6, 4.6, 6.3, 9.0, 11.8, 15]),
  'Atlantic South': ('VA NC SC GA',                            [.120, .39, .97, 1.38, 1.69, 2.03, 2.31, 2.82, 3.7, 4.9, 6.35, 7.7, 10.3, 13.5, 18.3, 23.1, 28]),
  'Gulf and Mississippi': ('FL TN AL MS AR LA TX',             [.22, .13, .12, .16, .26, .90, 2.45, 4.85, 7.55, 11.7, 15.65, 20.5, 28.6, 41.5, 57.0, 73.3, 95]),
  'Maryland, Delaware': ('MD DE DC',                           [.035, .17, .285, .38, .42, .51, .59, .87, 1.26, 1.65, 2.11, 2.75, 4.31, 5.45, 6.65, 7.86, 9.4]),
  'Kentucky, West Virginia': ('KY WV',                         [.014, .010, .018, .13, .30, .70, 1.0, 1.53, 2.27, 3.1, 3.88, 4.75, 4.9, 5.61, 5.85, 6.3, 6.2]),
  'Oklahoma': ('OK',                                           [.012, .012, .012, .012, .012, .02, .06, .08, .12, .79, 2.03, 2.34, 2.33, 3.03, 3.45, 3.96, 4.6]),
  'Midwest': ('OH IN IL MI WI MN IA MO ND SD NE KS',           [.17, .16, .15, .20, .25, 1.0, 3.45, 9.15, 17.4, 26.3, 34.0, 40.1, 51.6, 58.9, 64.4, 69.0, 72]),
  'California': ('CA',                                         [.30, .30, .29, .27, .25, .22, .16, .42, .87, 1.49, 3.43, 6.91, 15.7, 23.7, 33.9, 39.5, 45]),
  'Oregon country': ('WA OR ID',                               [.13, .13, .115, .10, .09, .075, .045, .10, .28, 1.09, 2.57, 3.35, 5.29, 7.71, 10.6, 13.8, 17]),
  'Alaska': ('AK',                                             [.07, .07, .07, .065, .06, .05, .045, .040, .033, .064, .055, .073, .226, .402, .627, .733, .85]),
  'Hawaii': ('HI',                                             [.30, .31, .32, .29, .26, .14, .095, .070, .081, .154, .256, .423, .633, .965, 1.21, 1.455, 1.6]),
  'Mountains and deserts': ('rest',                            [.13, .13, .12, .115, .11, .11, .12, .20, .62, 1.51, 2.9, 3.62, 6.19, 10.4, 16.9, 23.1, 31]) })
cc2 = 'CA'
G('CAN', [1700, 1750, 1800, 1851, 1871, 1901, 1921, 1951, 1981, 2001, 2021], {
  'Atlantic': ('NB NS PE NL',  [.03, .045, .12, .63, .92, 1.11, 1.26, 1.62, 2.23, 2.29, 2.41]),
  'Quebec': ('QC',             [.05, .10, .25, .90, 1.19, 1.65, 2.36, 4.06, 6.44, 7.24, 8.50]),
  'Ontario': ('ON',            [.03, .03, .085, .96, 1.62, 2.18, 2.93, 4.60, 8.63, 11.4, 14.2]),
  'Prairies': ('MB SK AB',     [.05, .05, .05, .045, .05, .42, 1.96, 2.55, 4.23, 5.07, 6.74]),
  'British Columbia': ('BC',   [.10, .10, .09, .055, .037, .18, .52, 1.17, 2.74, 3.91, 5.00]),
  'North': ('rest',            [.03, .03, .03, .02, .02, .03, .012, .025, .07, .093, .118]) })
cc2 = 'RU'
SIB = 'TYU KHM YAN KGN OMS TOM NVS ALT AL KEM KYA KK TY IRK BU ZAB SA AMU KHA YEV PRI SAK MAG KAM CHU'
G('RUS', [1720, 1750, 1800, 1858, 1897, 1926, 1939, 1959, 1989, 2010], {
  'Siberia and Far East': (SIB,                                                 [.50, .75, 1.25, 3.0, 6.1, 12.3, 16.6, 23.6, 33.2, 29.9]),
  'North Caucasus': ('KDA AD STA KC KB SE IN CE DA',                            [1.15, 1.25, 1.5, 2.0, 4.35, 7.0, 8.3, 8.6, 12.3, 15.1]),
  'North': ('ARK NEN KO KR MUR VLG',                                            [.55, .65, .85, 1.3, 2.05, 2.7, 3.9, 4.9, 6.1, 4.8]),
  'Volga and Ural': ('TA BA SAM SAR ULY PNZ MO CU ME KIR UD PER SVE CHE ORE VGG AST KL NIZ', [3.3, 4.8, 8.4, 15.0, 24.2, 30.5, 36.5, 41.6, 51.2, 45.0]),
  'Kaliningrad': ('KGD',                                                        [.20, .25, .33, .60, .80, .95, 1.05, .61, .87, .94]),
  'Centre': ('rest',                                                            [8.7, 10.5, 16.2, 23.2, 30.0, 39.2, 42.1, 38.2, 43.3, 47.2]) })
cc2 = 'UA'
G('UKR', [1720, 1750, 1800, 1850, 1897, 1926, 1959, 2001], {
  'Galicia, Bukovina, Transcarpathia': ('46 61 26 77 21', [1.55, 2.0, 2.6, 3.6, 5.4, 6.3, 5.98, 7.35]),
  'Volhynia': ('07 56',                                   [.45, .55, .80, 1.1, 1.7, 1.9, 1.82, 2.23]),
  'Right bank': ('30 32 18 05 68 71 35',                  [1.2, 1.9, 3.2, 4.8, 8.0, 10.3, 10.9, 11.56]),
  'Left bank': ('74 53 59 63',                            [1.9, 2.4, 3.3, 4.4, 5.9, 8.0, 7.2, 7.08]),
  'South and east': ('rest',                              [.50, .55, .95, 3.1, 7.4, 11.0, 15.95, 20.2]) })
cc2 = 'DE'
G('DEU', [1700, 1750, 1816, 1871, 1910, 1939, 1950, 1990, 2020], {
  'Brandenburg': ('BB BE',      [.45, .72, 1.08, 2.42, 5.6, 6.75, 5.9, 6.0, 6.2]),
  'Mecklenburg, W Pomerania': ('MV', [.30, .42, .68, 1.10, 1.30, 1.41, 2.07, 1.92, 1.61]),
  'Magdeburg, Halle': ('ST',    [.65, .80, 1.10, 1.95, 2.92, 3.43, 3.51, 2.87, 2.18]),
  'Saxony': ('SN',              [.95, 1.10, 1.25, 2.6, 4.9, 5.45, 5.68, 4.76, 4.06]),
  'Thuringia': ('TH',           [.60, .75, 1.0, 1.44, 2.1, 2.45, 2.88, 2.61, 2.12]),
  'North Rhine, Westphalia': ('NW', [1.65, 1.90, 2.4, 4.55, 9.6, 11.94, 13.2, 17.35, 17.93]),
  'Palatinate, Saar': ('RP SL', [.80, .95, 1.25, 2.1, 3.1, 3.87, 3.96, 4.83, 5.08]),
  'Hesse': ('HE',               [.90, 1.05, 1.4, 2.0, 3.12, 3.48, 4.32, 5.76, 6.29]),
  'Baden, Württemberg': ('BW',  [1.40, 1.75, 2.47, 3.34, 4.65, 5.48, 6.43, 9.82, 11.1]),
  'Bavaria': ('BY',             [2.60, 2.80, 3.2, 4.25, 5.95, 7.04, 9.18, 11.45, 13.14]),
  'Hanover, Oldenburg, Brunswick': ('NI HB', [1.35, 1.50, 1.82, 2.75, 4.26, 5.1, 7.36, 8.07, 8.68]),
  'Holstein, Hamburg': ('rest', [.60, .68, .78, 1.29, 2.58, 3.3, 4.2, 4.28, 4.76]) })
cc2 = 'PL'
G('POL', [1700, 1750, 1800, 1850, 1870, 1900, 1935, 1950, 2000], {
  'Lower Silesia': ('DS OP LB', [1.1, 1.3, 1.7, 2.35, 2.75, 3.35, 4.1, 3.07, 5.0]),
  'Upper Silesia': ('SL',       [.35, .40, .55, 1.05, 1.60, 3.4, 4.4, 3.2, 4.76]),
  'Farther Pomerania': ('ZP',   [.17, .22, .35, .65, .82, .95, 1.2, .53, 1.70]),
  'Danzig Pomerania': ('PM',    [.30, .35, .45, .75, .97, 1.15, 1.6, .89, 2.18]),
  'Warmia, Masuria': ('WN',     [.38, .35, .50, .80, .90, .95, 1.0, .69, 1.43]),
  'Greater Poland, Kuyavia': ('WP KP', [1.15, 1.2, 1.5, 2.1, 2.55, 3.2, 4.0, 3.5, 5.42]),
  'Lesser Poland, Galicia': ('MA PK',  [.95, 1.1, 1.45, 1.8, 2.2, 3.6, 4.2, 3.5, 5.33]),
  'Mazovia, Lublin, Łódź': ('rest',    [2.0, 2.5, 2.7, 3.95, 5.1, 8.5, 11.3, 8.8, 12.45]) })
def has(pre, codes):   # only the provinces that own a tile
    k = set(ISO); return u(*[pre + '-' + q for q in codes.split() if pre + '-' + q in k])
G('ITA', [1700, 1750, 1800, 1861, 1901, 1951, 2001], {
  'Piedmont': (has('IT', 'TO CN AT BI VC AO'),                          [1.05, 1.27, 1.45, 2.05, 2.28, 2.6, 3.3]),
  'Alessandria, Novara': (has('IT', 'AL NO VB'),                        [.36, .46, .60, 1.0, 1.12, .97, .95]),
  'Liguria': (has('IT', 'GE IM SV SP'),                                 [.37, .42, .47, .77, 1.08, 1.57, 1.57]),
  'Sardinia': (has('IT', 'CA CI NU OG OR OT SS VS'),                    [.26, .36, .46, .61, .79, 1.28, 1.63]),
  'Lombardy': (has('IT', 'BS CO MI MN PV SO BG CR LO LC VA MB'),        [1.7, 1.95, 2.3, 3.16, 4.31, 6.57, 9.03]),
  'Venetia, Friuli, Trentino': (has('IT', 'BL PD VE VR TN BZ TS TV VI RO UD PN GO'), [2.0, 2.35, 2.7, 3.7, 4.6, 5.88, 6.65]),
  'Emilia, Romagna': (has('IT', 'BO FC PC PR RE MO FE RA RN'),          [1.0, 1.3, 1.65, 2.21, 2.53, 3.54, 3.98]),
  'Tuscany, Umbria, Marche': (has('IT', 'AR FI GR LI PI PT SI LU MS PO PG TR AN MC PU FM AP'), [1.7, 1.95, 2.2, 3.27, 4.24, 5.3, 5.8]),
  'Latium': (has('IT', 'FR LT RI RM VT'),                               [.50, .60, .70, .94, 1.45, 3.34, 5.11]),
  'Sicily': (has('IT', 'AG CT EN ME PA RG SR CL TP'),                   [1.1, 1.3, 1.65, 2.41, 3.53, 4.49, 4.97]),
  'Naples and the south': ('rest',                                      [3.4, 3.75, 4.8, 6.6, 8.5, 11.9, 13.9]) })
G('FRA', [1700, 1800, 1871, 1910, 1950, 2000, 2020], {
  'French Guiana': (has('FR', 'GF'), [.025, .018, .025, .030, .026, .16, .29]),
  'Réunion': (has('FR', 'RE'),       [.001, .065, .18, .174, .25, .71, .86]),
  'Alsace, Moselle': (has('FR', '57 67 68'), [.45, 1.1, 1.55, 1.87, 1.80, 2.76, 2.95]),
  'Savoy, Nice': (has('FR', '73 74 06'),     [.42, .52, .74, .86, .97, 2.0, 2.35]),
  'Corsica': (has('FR', '2A 2B'),            [.12, .16, .26, .29, .20, .26, .34]),
  'Brittany': (has('FR', '22 29 35 56 44'),  [2.0, 2.2, 2.95, 3.27, 3.0, 4.04, 4.8]),
  'Paris basin': (has('FR', '75 77 78 91 92 93 94 95 60 28 45 10 51 89'), [2.6, 3.35, 5.0, 7.7, 9.5, 14.0, 15.4]),
  'Aquitaine, Languedoc, Provence': (has('FR', '04 05 07 09 11 12 13 24 26 30 31 32 33 34 40 46 47 48 64 65 66 81 82 83 84'), [5.3, 6.9, 8.6, 8.3, 8.6, 13.9, 16.6]),
  'Rest of France': ('rest', [10.8, 15.1, 19.2, 19.0, 17.6, 21.2, 21.8]) })
G('ESP', [1700, 1787, 1857, 1900, 1950, 2000], {
  'Catalonia': (has('ES', 'B GI L T'),             [.50, .85, 1.65, 1.97, 3.24, 6.26]),
  'Valencia, Murcia, Balearics': (has('ES', 'A CS V MU PM'), [.72, 1.3, 1.9, 2.48, 3.5, 6.1]),
  'Aragon, Navarre, Basque country': (has('ES', 'HU TE Z NA BI SS VI LO'), [.80, 1.25, 1.76, 2.0, 2.77, 4.1]),
  'Galicia, Asturias, Cantabria': (has('ES', 'C LU OR PO O S'), [1.55, 1.85, 2.5, 2.9, 3.9, 4.34]),
  'Old Castile, León': (has('ES', 'AV BU LE P SA SG SO VA ZA'), [1.35, 1.6, 2.08, 2.30, 2.86, 2.48]),
  'New Castile, Extremadura': (has('ES', 'M AB CR CU GU TO BA CC'), [1.35, 1.65, 2.4, 3.05, 5.3, 8.0]),
  'Andalusia': ('rest', [1.33, 1.88, 2.96, 3.6, 5.75, 7.5]) })
G('SRB', [1700, 1800, 1850, 1900, 1950, 2000], {'Vojvodina': (has('RS', '01 02 03 04 05 06 07'), [.18, .55, .95, 1.43, 1.66, 2.03]), 'Serbia': ('rest', [.75, 1.05, 1.6, 2.7, 4.2, 5.47])})
G('ROU', [1700, 1800, 1860, 1911, 1950, 2000], {
  'Transylvania, Banat': (u(*['RO-' + q for q in 'AB AR BH BN BV CS CJ CV HR HD MM MS SM SJ SB TM'.split()]), [1.25, 2.3, 3.65, 5.25, 5.76, 7.2]),
  'Moldavia': (u(*['RO-' + q for q in 'BT SV IS NT VS BC VN GL'.split()]), [.50, .80, 1.45, 2.4, 3.2, 4.7]),
  'Dobruja': (u('RO-CT', 'RO-TL'), [.08, .10, .15, .38, .50, .97]),
  'Wallachia': ('rest', [.65, 1.3, 2.4, 4.7, 6.4, 9.6]) })
G('GBR', [1700, 1750, 1800, 1821, 1851, 1901, 1951, 2001, 2021], {
  'Northern Ireland': (box(-8.3, 53.9, -5.35, 55.35), [.45, .65, 1.1, 1.38, 1.44, 1.24, 1.37, 1.69, 1.9]),
  'Scotland': ((lat(55.0) & (lon(-9, -2.6) | lat(55.75))), [1.07, 1.26, 1.62, 2.09, 2.89, 4.47, 5.10, 5.06, 5.5]),
  'England and Wales': ('rest', [5.45, 6.1, 9.1, 12.0, 17.93, 32.5, 43.76, 52.4, 59.6]) })
cc2 = 'CN'
G('CHN', [1700, 1776, 1851, 1910, 1953, 2000, 2020], {
  'Manchuria': ('HL JL LN',          [.45, 1.0, 3.5, 18.4, 41.7, 106.6, 98.5]),
  'Inner Mongolia': ('NM',           [1.2, 2.0, 2.6, 3.0, 7.3, 23.8, 24.0]),
  'Xinjiang': ('XJ',                 [.80, .55, 1.6, 2.1, 4.87, 19.3, 25.9]),
  'Tibet, Qinghai': ('XZ QH',        [1.2, 1.25, 1.4, 1.65, 2.95, 7.8, 9.6]),
  'Gansu, Ningxia': ('GS NX',        [5.5, 14.0, 16.5, 5.6, 12.9, 31.2, 32.2]),
  'North': ('HE BJ TJ SX SD HA SN',  [58, 88, 120, 119, 164.8, 343.7, 385.7]),
  'Yangtze': ('JS SH AH ZJ JX HB HN',[60, 131, 181, 142, 178.5, 363.9, 404.6]),
  'Southeast': ('FJ GD HI GX',       [19, 39, 58, 58, 67.5, 173.9, 227.7]),
  'Southwest': ('SC CQ GZ YN',       [8, 30, 58, 78, 98, 192.3, 201.6]) })
cc2 = 'IN'
G('IND', [1700, 1800, 1901, 1951, 2001], {
  'Punjab, Haryana, Delhi': ('PB HR DL', [7.0, 7.6, 12.6, 16.6, 60.2]),
  'Himachal hill states': ('HP',    [1.0, 1.2, 1.92, 2.39, 6.08]),
  'Kashmir, Jammu': ('JK',          [1.1, 1.2, 2.14, 3.17, 9.9]),
  'Ladakh': ('LA',                  [.045, .05, .09, .082, .236]),
  'Rajasthan': ('RJ',               [6.0, 7.0, 10.3, 16.0, 56.5]),
  'Uttar Pradesh': ('UP',           [29.5, 35.3, 48.6, 60.3, 166.2]),
  'Garhwal, Kumaon': ('UT',         [.55, .70, 1.98, 2.95, 8.49]),
  'Bihar': ('BR',                   [13.0, 16.8, 21.2, 29.1, 83.0]),
  'Jharkhand': ('JH',               [3.0, 4.2, 6.1, 9.7, 26.95]),
  'West Bengal': ('WB SK',          [11, 13, 17.0, 26.4, 80.7]),
  'Orissa': ('OR',                  [6.0, 7.0, 10.3, 14.6, 36.8]),
  'Assam': ('AS',                   [1.7, 1.3, 3.29, 8.03, 26.66]),
  'Arunachal, Naga and Lushai hills': ('AR NL MZ', [.30, .35, .48, .75, 3.98]),
  'Manipur, Tripura, Khasi hills': ('MN TR ML', [.50, .55, .79, 1.83, 7.69]),
  'Central India': ('MP',           [7.0, 9.4, 12.7, 18.6, 60.3]),
  'Chhattisgarh': ('CT',            [2.0, 2.6, 4.2, 7.5, 20.8]),
  'Gujarat': ('GJ',                 [6.5, 7.5, 9.1, 16.3, 50.9]),
  'Maharashtra, Goa': ('MH GA',     [12, 14, 19.9, 32.5, 98.2]),
  'Andhra, Telangana': ('AP TG',    [13, 15, 19.1, 31.1, 76.2]),
  'Karnataka': ('KA',               [8.5, 9.5, 13.1, 19.4, 52.9]),
  'Kerala': ('KL',                  [2.5, 3.3, 6.4, 13.5, 31.8]),
  'Tamil Nadu': ('rest',            [10, 13, 19.5, 30.4, 63.4]) })
cc2 = 'PK'
G('PAK', [1700, 1901, 1951, 1998, 2017], {
  'Punjab': ('PB IS',     [5.7, 10.4, 20.6, 74.4, 112]),
  'Gilgit, Baltistan': ('GB', [.10, .16, .18, .87, 1.49]),
  'Sindh': ('SD',         [1.6, 3.4, 6.05, 30.4, 47.9]),
  'Frontier, Azad Kashmir': ('KP TA JK', [1.5, 3.24, 6.82, 23.6, 40.0]),
  'Baluchistan': ('rest', [.40, .80, 1.17, 6.6, 12.3]) })
cc2 = 'BR'
G('BRA', [1700, 1800, 1872, 1900, 1920, 1950, 1980, 2000, 2022], {
  'North': ('AC AM AP PA RO RR TO', [.35, .25, .33, .70, 1.44, 1.84, 5.9, 12.9, 17.4]),
  'Northeast': ('MA PI CE RN PB PE AL SE BA', [.35, 1.5, 4.64, 6.75, 11.25, 17.97, 34.8, 47.7, 54.7]),
  'Southeast': ('MG ES RJ SP',     [.20, 1.25, 4.02, 7.82, 13.65, 22.55, 51.7, 72.4, 84.8]),
  'South': ('PR SC RS',            [.10, .13, .72, 1.80, 3.54, 7.84, 19.0, 25.1, 29.9]),
  'Centre-west': ('rest',          [.20, .20, .22, .37, .76, 1.74, 7.5, 11.6, 16.3]) })
cc2 = 'AR'
G('ARG', [1700, 1800, 1869, 1914, 1947, 2001], {
  'Pampa': ('C B S X E L',   [.07, .18, .94, 5.81, 11.4, 24.1]),
  'Northwest': ('T A Y G K F', [.12, .17, .50, .99, 1.79, 4.46]),
  'Cuyo': ('M J D',          [.05, .07, .18, .51, 1.01, 2.57]),
  'Northeast': ('W H P N',   [.10, .10, .18, .47, 1.32, 3.37]),
  'Patagonia': ('rest',      [.035, .035, .028, .10, .36, 1.74]) })
cc2 = 'AU'
G('AUS', [1700, 1800, 1850, 1901, 1950, 2000, 2021], {
  'New South Wales': ('NSW ACT', [.030, .036, .20, 1.36, 3.26, 6.78, 8.55]),
  'Victoria': ('VIC',            [.015, .015, .085, 1.20, 2.21, 4.74, 6.5]),
  'Queensland': ('QLD',          [.070, .070, .075, .52, 1.19, 3.56, 5.2]),
  'South Australia': ('SA',      [.012, .012, .070, .365, .71, 1.50, 1.78]),
  'Western Australia': ('WA',    [.045, .045, .045, .20, .56, 1.88, 2.68]),
  'Tasmania': ('TAS',            [.003, .003, .069, .172, .28, .47, .56]),
  'Northern Territory': ('rest', [.035, .035, .030, .025, .016, .20, .23]) })
G('IDN', [1700, 1800, 1900, 1930, 1961, 1980, 2000, 2020], {
  'Java': (box(105.0, -8.9, 114.65, -5.8),                    [5.5, 8.0, 28.4, 41.7, 63.0, 91.3, 121.3, 151.6]),
  'Sumatra': (lon(90, 109.2) & ~(lon(108.4, 110) & lat(-1.5, 3)), [2.4, 3.2, 5.6, 8.25, 15.7, 28.0, 43.3, 58.6]),
  'Borneo': (lon(108.4, 119.1) & lat(-4.4, 6),                [.80, .90, 1.5, 2.17, 4.1, 6.72, 11.3, 16.6]),
  'Bali to Timor': (lon(114, 125.3) & lat(-11.5, -7.9),       [1.4, 1.6, 2.7, 3.46, 5.55, 8.49, 11.1, 15.0]),
  'Celebes': (lon(118.6, 125.4) & lat(-6.6, 4.6),             [1.6, 1.8, 3.0, 4.23, 7.08, 10.4, 14.9, 19.9]),
  'Papua': (lon(130.9, 141.2),                                [.35, .40, .45, .50, .76, 1.17, 2.2, 5.4]),
  'Moluccas': ('rest',                                        [.30, .30, .42, .56, .79, 1.41, 2.0, 3.1]) })
cc2 = 'MX'
G('MEX', [1700, 1790, 1850, 1900, 1950, 2000], {
  'North': ('BCN BCS SON CHH COA NLE TAM SIN DUR', [.45, .60, .95, 2.35, 6.9, 21.0]),
  'Yucatán, Chiapas, Tabasco': ('YUC CAM ROO TAB CHP', [.45, .60, .85, .95, 1.94, 9.0]),
  'Centre': ('rest', [3.0, 4.4, 5.9, 10.3, 16.95, 67.5]) })
G('JPN', [1700, 1850, 1880, 1900, 1920, 1950, 2000], {
  'Hokkaido': (lat(41.35), [.025, .09, .20, .98, 2.36, 4.30, 5.68]), 'Honshu to Okinawa': ('rest', [28, 32, 37, 44, 53.6, 79, 121.2]) })
G('EGY', [1700, 1900, 1950, 2000, 2020], {
  'Nile valley and delta': ((lat(30) & lon(29.7, 32.7)) | (lat(23.9, 30) & (lon(29.9, 31.9) & lat(26.8) | lon(31.4, 33.5) & lat(23.9, 26.8))), [5.40, 9.90, 20.45, 66.0, 99.0]),
  'Deserts': ('rest', [.06, .10, .25, 1.2, 2.2]) })
cc2 = 'ZA'
G('ZAF', [1700, 1800, 1850, 1904, 1951, 2001], {
  'Cape': ('WC EC NC', [.35, .50, .95, 2.41, 4.43, 11.8]), 'Natal': ('KZN NL', [.27, .37, .60, 1.11, 2.42, 9.4]),
  'Orange Free State': ('FS', [.10, .13, .17, .39, 1.02, 2.7]), 'Transvaal': ('rest', [.30, .45, .75, 1.27, 4.81, 20.9]) })
G('VNM', [1700, 1820, 1900, 1943, 1976, 2000], {
  'Tonkin': (lat(20.05), [3.3, 3.8, 6.4, 9.9, 21.0, 30.5]), 'Annam': (lat(11.7, 20.05) | (lon(107.6) & lat(11.2)), [1.1, 2.0, 4.2, 7.2, 14.5, 22.5]), 'Cochinchina': ('rest', [.20, .70, 2.9, 4.9, 13.5, 24.6]) })
cc2 = 'MM'
G('MMR', [1700, 1800, 1830, 1852, 1872, 1901, 1941, 1983, 2014], {
  'Pegu, Irrawaddy delta': ('02 05 06 07 13 15', [1.3, 1.0, .95, 1.35, 2.1, 4.9, 8.0, 16.4, 23.4]), 'Arakan': ('16', [.30, .20, .20, .36, .49, .76, 1.15, 2.05, 3.2]),
  'Ava, Mandalay': ('01 03 04', [1.75, 2.5, 2.6, 2.7, 2.8, 3.4, 5.2, 11.7, 16.6]), 'Shan states, Karenni': ('17 12', [.65, .85, .85, .95, 1.0, 1.19, 1.75, 3.9, 6.1]),
  'Chin and Kachin hills': ('rest', [.18, .22, .22, .24, .26, .31, .47, 1.27, 2.17]) })
G('TWN', [1700, 1811, 1905, 1950, 2000], {'East and mountains': (has('TW', 'HUA ILA TTT NAN'), [.08, .10, .25, .90, 1.6]), 'West': ('rest', [.23, 1.95, 2.87, 6.7, 20.7])})
G('SWE', [1700, 1750, 1800, 1850, 1900, 1950, 2000], {
  'Norrland': (lat(60.6), [.13, .18, .25, .43, .90, 1.20, 1.18]), 'South': ('rest', [1.24, 1.60, 2.10, 3.05, 4.24, 5.84, 7.7]) })
G('GRC', [1700, 1830, 1907, 1951, 2001], {
  'Crete': (lat(0, 35.8) & lon(23.3, 26.5), [.12, .16, .31, .46, .60]),
  'Peloponnese, Attica, Cyclades': (lat(0, 39.05) & lon(21.0, 25.8), [.42, .75, 1.95, 3.75, 6.0]),
  'Thessaly': (lat(38.95, 40.05) & lon(21.35, 23.4), [.18, .30, .45, .63, .75]),
  'Ionian islands': (lon(19, 20.95) & lat(37, 39.9), [.15, .20, .25, .23, .21]),
  'Eastern islands': (lat(0, 39.9) & lon(25.2, 29.9), [.17, .28, .42, .48, .39]),
  'Epirus, Macedonia, Thrace': ('rest', [.42, .72, 1.65, 2.35, 3.0]) })
G('DZA', [1700, 1850, 1900, 1950, 2000], {'Tell and high plains': (lat(33.9), [1.62, 3.05, 4.5, 8.1, 27.5]), 'Sahara': ('rest', [.13, .22, .36, .75, 3.2])})
G('LBY', [1700, 1950, 2000], {'Coast': (lat(30.9), [.27, .85, 4.5]), 'Desert': ('rest', [.10, .22, .85])})
cc2 = 'CO'
G('COL', [1700, 1800, 1900, 1950, 2000], {'Llanos and Amazonia': ('ARA CAS VID MET GUA VAU GUV AMA PUT CAQ', [.07, .07, .08, .32, 2.4]), 'Andes and coasts': ('rest', [.73, 1.12, 4.0, 11.2, 37.5])})
cc2 = 'PE'
G('PER', [1700, 1800, 1876, 1940, 1961, 2000], {'Amazonia': ('LOR UCA MDD SAM AMA', [.16, .10, .16, .62, .87, 3.4]), 'Coast and Andes': ('rest', [1.14, 1.17, 2.54, 6.4, 9.5, 22.8])})
cc2 = 'EC'
G('ECU', [1700, 1800, 1900, 1950, 2000], {'Oriente': ('N S Z U D Y', [.05, .05, .06, .05, .55]), 'Coast and Andes': ('rest', [.29, .45, 1.39, 3.45, 11.6])})
cc2 = 'BO'
G('BOL', [1700, 1846, 1900, 1950, 2000], {'Eastern lowlands': ('S B N', [.12, .17, .27, .42, 2.45]), 'Andes': ('rest', [.47, 1.2, 1.54, 2.28, 5.8])})
cc2 = 'CL'
G('CHL', [1700, 1800, 1875, 1907, 1950, 2000], {'Norte Grande': ('TA AN AP', [.010, .012, .050, .235, .29, .90]), 'Patagonia': ('AI MA', [.008, .008, .003, .018, .08, .24]), 'Centre and south': ('rest', [.50, .75, 2.02, 2.95, 5.7, 14.0])})
# Africa, where one present-day country often holds several states of the time: censuses of 1950-62 and of about 2005-2015; before them the same pattern, less the towns and
# the lands opened under colonial rule
cc2 = 'NG'
G('NGA', [1700, 1800, 1900, 1952, 2006], {
  'Hausaland': ('SO KE ZA KT KN JI KD',           [4.2, 4.9, 6.0, 8.36, 35.9]),
  'Bornu, Bauchi, Adamawa': ('BO YO BA GO AD TA', [2.6, 2.7, 2.9, 4.2, 19.0]),
  'Middle Belt': ('NI KW KO BE PL NA FC',         [2.1, 2.2, 2.5, 4.27, 20.4]),
  'Yorubaland': ('LA OG OY OS ON EK',             [2.2, 2.6, 2.9, 4.86, 27.7]),
  'Benin, Niger delta': ('ED DE BY RI',           [1.0, 1.0, 1.3, 2.24, 14.2]),
  'Igboland, Cross River': ('rest',               [2.6, 2.7, 3.8, 6.47, 23.2]) })
cc2 = 'CD'
G('COD', [1700, 1900, 1958, 2015], {
  'Lower Congo, Kwango': ('KN BC BN', [2.5, 2.3, 3.2, 25.3]),
  'Equateur': ('EQ',                  [1.7, 1.75, 1.85, 9.0]),
  'Orientale': ('OR',                 [1.9, 1.95, 2.46, 10.5]),
  'Kivu, Maniema': ('NK SK MA',       [1.35, 1.4, 2.26, 14.8]),
  'Katanga': ('KA',                   [1.1, 1.05, 1.66, 10.5]),
  'Kasai': ('rest',                   [1.65, 1.6, 2.16, 12.0]) })
cc2 = 'SD'
G('SDN', [1700, 1800, 1900, 1956, 2008], {
  'Nubia and the lower Nile': ('NO NR',  [.75, .75, .50, .87, 1.82]),
  'Khartoum, Gezira, Sennar': ('KH GZ NW SI NB', [1.2, 1.25, 1.3, 2.57, 12.7]),
  'Red Sea, Kassala': ('RS KA GD',       [.40, .42, .40, .94, 4.54]),
  'Kordofan': ('KN KS',                  [.65, .75, .85, 1.76, 4.33]),
  'Darfur': ('rest',                     [.80, .90, .85, 1.33, 7.51]) })
cc2 = 'ET'
G('ETH', [1700, 1800, 1900, 1950, 1994, 2007], {
  'Tigray': ('TI',                     [.62, .78, 1.05, 1.5, 3.14, 4.32]),
  'Amhara': ('AM',                     [1.9, 2.4, 3.3, 4.9, 13.83, 17.22]),
  'Shewa, Oromia': ('AA OR',     [1.85, 2.5, 3.85, 6.7, 21.2, 30.2]),
  'South': ('SN',                      [1.22, 1.6, 2.4, 3.57, 10.4, 14.93]),
  'Benishangul, Gambela': ('GA BE',    [.08, .10, .15, .23, .64, 1.09]),
  'Afar, Ogaden': ('rest',             [.33, .42, .55, .80, 4.2, 5.84]) })
cc2 = 'TZ'
G('TZA', [1700, 1900, 1957, 2012], {
  'Coast and islands': ('02 19 25 12 17 15', [.80, 1.2, 2.5, 10.9]),
  'Great Lakes': ('05 13 18 22 27 30 08', [.90, 1.45, 2.7, 13.95]),
  'Kilimanjaro, Masailand': ('01 09 26', [.28, .48, .95, 4.76]),
  'Interior': ('rest', [1.1, 1.5, 2.85, 15.3]) })
cc2 = 'AO'
G('AGO', [1700, 1900, 1960, 2014], {
  'North': ('LUA BGO CNO CUS MAL UIG ZAI CAB', [1.05, 1.15, 2.02, 13.4]),
  'Central highlands': ('BGU HUA BIE', [.62, .95, 1.54, 5.7]),
  'South': ('HUI CNN NAM', [.27, .37, .63, 4.0]),
  'East': ('rest', [.36, .40, .63, 2.7]) })
cc2 = 'MZ'
G('MOZ', [1700, 1900, 1960, 2017], {
  'North': ('A N P', [.85, 1.45, 2.26, 9.89]), 'Zambezi, Sofala': ('Q T B S', [.95, 1.6, 2.61, 12.0]), 'South': ('rest', [.60, 1.05, 1.70, 6.0]) })
cc2 = 'KE'
G('KEN', [1700, 1900, 1962, 2009], {
  'Highlands and Lake Victoria': ('110 200 400 600 700 800', [1.7, 2.5, 7.6, 33.0]), 'Coast': ('300', [.17, .22, .73, 3.33]), 'North-east': ('rest', [.07, .09, .27, 2.31]) })
cc2 = 'TD'
G('TCD', [1700, 1950, 2009], {
  'South': ('LO LR MA MC ME MO TA', [.60, 1.07, 4.8]), 'Sahel': ('BA BG GR HL KA LC SA SI WF OD CB', [1.0, 1.35, 5.9]), 'Sahara': ('rest', [.05, .08, .32]) })
cc2 = 'NE'
G('NER', [1700, 1950, 2012], {'Aïr and the Sahara': ('1', [.045, .06, .49]), 'South': ('rest', [.95, 2.5, 16.6])})
cc2 = 'ML'
G('MLI', [1700, 1950, 2009], {'Timbuktu, Gao': ('6 7 8', [.28, .45, 1.28]), 'South': ('rest', [1.5, 3.2, 13.2])})
cc2 = 'CM'
G('CMR', [1700, 1900, 1976, 2005], {'North': ('AD NO EN', [.75, .95, 2.23, 5.68]), 'West': ('OU NW SW LT', [.70, 1.05, 3.57, 7.28]), 'Forest': ('rest', [.45, .65, 1.86, 4.5])})
cc2 = 'GH'
G('GHA', [1700, 1900, 1960, 2010], {'Northern': ('NP UE UW', [.42, .52, 1.29, 4.23]), 'Asante, Brong': ('AH BA', [.50, .48, 1.70, 7.09]), 'Coast': ('rest', [.70, 1.15, 3.74, 13.34])})
cc2 = 'MG'
G('MDG', [1700, 1900, 1993], {'Highlands and east': ('T F A', [.60, 1.75, 8.2]), 'West and north': ('rest', [.28, .75, 4.0])})
# Asia
cc2 = 'IR'
G('IRN', [1700, 1956, 2006], {
  'Azerbaijan, Caspian': ('01 02 03 11 19 21 27',       [1.9, 6.2, 15.6]),
  'Tehran and the west': ('07 28 26 22 24 16 17 05 20 12', [1.55, 6.4, 24.8]),
  'Isfahan, Fars, Khuzestan': ('04 08 14 18 10 06 25',  [1.65, 3.95, 16.5]),
  'Khorasan': ('29 30 31',                              [.85, 2.0, 7.04]),
  'Kerman, Baluchistan': ('rest',                       [.40, 1.4, 6.46]) })
cc2 = 'AF'
G('AFG', [1700, 1979, 2015], {
  'Kabul and the east': ('KAB PAR LOG WAR NAN LAG KNR NUR PIA PKA KHO GHA BAM', [1.15, 5.9, 12.6]), 'North': ('BAL SAM SAR JOW FYB KDZ BGL TAK BDS', [.68, 3.4, 7.4]),
  'Herat and the west': ('HER BDG GHO FRA', [.40, 1.6, 3.6]), 'Kandahar and the south': ('rest', [.35, 1.5, 3.3]) })
cc2 = 'SA'
G('SAU', [1700, 1932, 1974, 2010], {
  'Hejaz': ('02 03 07', [.55, .90, 2.46, 9.5]), 'Asir, Najran': ('09 10 11 14', [.75, .95, 1.42, 4.2]), 'Hasa': ('04', [.17, .25, .77, 4.1]), 'Nejd': ('rest', [.55, .78, 2.05, 9.4]) })
cc2 = 'YE'
G('YEM', [1700, 1950, 2004], {'Aden, Hadramaut': ('AB AD HD LA MR SH', [.27, .72, 3.1]), 'Highlands, Tihama': ('rest', [1.75, 3.9, 16.6])})
cc2 = 'TH'
G('THA', [1700, 1800, 1919, 1947, 2000], {
  'Lanna': ('50 51 52 53 54 55 56 57 58', [.45, .45, 1.34, 2.0, 5.9]), 'Khorat plateau': ('30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49', [.50, .90, 3.1, 6.2, 20.8]),
  'Malay peninsula': ('80 82 84 85 86 90 92 94 95 96', [.35, .55, 1.2, 2.1, 8.1]), 'Chao Phraya': ('rest', [1.2, 1.9, 3.6, 7.4, 26.1]) })
cc2 = 'MY'
G('MYS', [1700, 1800, 1901, 1957, 2000], {'Sabah': ('12', [.10, .12, .16, .45, 2.66]), 'Sarawak': ('13', [.15, .18, .35, .74, 2.07]), 'Malaya': ('rest', [.25, .40, 1.6, 6.28, 18.6])})
cc2 = 'UZ'
G('UZB', [1700, 1800, 1897, 1959, 2000], {
  'Khiva': ('XO QR', [.33, .42, .70, 1.0, 2.9]), 'Bukhara, Samarkand': ('BU NW SA QA SU JI', [1.2, 1.35, 1.9, 3.4, 11.5]), 'Fergana, Tashkent': ('rest', [.45, .75, 1.5, 4.0, 11.5]) })
G('PHL', [1700, 1800, 1903, 1948, 2000], {
  'Mindanao, Sulu': (has('PH', 'AGN AGS BUK COM DAO DAS DAV LAS LUN MAG MDC MSR NCO SAR SLU SUK SUN SUR ZAN ZAS ZMB'), [.30, .35, .70, 2.94, 18.1]), 'Luzon, Visayas': ('rest', [.95, 1.8, 6.93, 16.3, 58.4]) })
cc2 = 'PG'
G('PNG', [1700, 1966, 2000], {'Papua': ('CPM GPK WPD MBA NPP SHM NCD', [.28, .60, 1.66]), 'New Guinea': ('rest', [.72, 1.58, 3.53])})
# the thinly peopled ends of a few more countries
cc2 = 'NO'
G('NOR', [1700, 1801, 1900, 1950, 2000], {'North': ('18 19 20', [.055, .079, .26, .40, .463]), 'South': ('rest', [.45, .80, 1.98, 2.88, 4.02])})
cc2 = 'FI'
G('FIN', [1700, 1800, 1900, 1950, 2000], {'Lapland': ('10', [.006, .013, .05, .167, .19]), 'South': ('rest', [.39, .82, 2.6, 3.86, 4.98])})
cc2 = 'VE'
G('VEN', [1700, 1800, 1950, 2001], {'Guayana': ('F Y Z', [.08, .06, .16, 1.38]), 'North': ('rest', [.28, .84, 4.87, 21.7])})
cc2 = 'PY'
G('PRY', [1700, 1800, 1950, 2002], {'Chaco': ('15 16 19', [.04, .04, .055, .14]), 'East': ('rest', [.11, .13, 1.28, 5.02])})
