# Tile by tile: places where an old border ran through a modern province, so that the rules by province put a tile on the wrong side of it.
# Found by reading every tile of Europe against its history, and every tile of the world against CShapes 2.0 (1886-2012).
from lib import *
def hx(*pts):
    m = np.zeros(n, bool)
    for x, y in pts:
        d = ((PX - x) * np.cos(np.radians(y))) ** 2 + (PY - y) ** 2; k = int(d.argmin()); m[k] = True
        if d[k] > 0.05: print('  no tile at', x, y, 'nearest', round(float(PX[k]), 2), round(float(PY[k]), 2))
    return m
def S(pts, line, to=Y1 + 1):   # a timeline that holds until the year `to`; what the other rules say after it stays
    e = [(' '.join(q.split()[:-1]), int(q.split()[-1])) for q in line.split('|')]; w = hx(*pts)
    for k, (o, y) in enumerate(e): R(o, y, min(to, e[k + 1][1] if k + 1 < len(e) else to), w)
# ---- Germany before 1871
S([(8.3, 53.4)], 'DNK 1700|Oldenburg 1773|FRA 1811|Oldenburg 1814|DEU 1871', 1900); S([(7.9, 52.8)], 'HRE 1700|Oldenburg 1803|FRA 1811|Oldenburg 1814|DEU 1871', 1900)   # Oldenburg was Danish until 1773; Vechta and Cloppenburg came to it in 1803
S([(10.2, 53.9)], 'DNK 1700|PRU 1864|DEU 1871', 1900)                  # Segeberg, in the royal part of Holstein
S([(12.2, 53.4)], 'HRE 1700|Mecklenburg 1806|DEU 1871', 1900); S([(14.5, 51.2)], 'Saxony 1700|DEU 1871', 1900)          # Plau; Bautzen, which stayed Saxon in 1815
S([(11.0, 51.8)], 'PRU 1700|Kingdom of Westphalia 1807|PRU 1814|DEU 1871', 1900); R('PRU', 1802, 1807, hx((10.3, 52.2)))   # Halberstadt; Hildesheim
R('FRA', 1807, 1811, Q[1790 - Y0] == nm('Hanover'), only=['PRU']); R('FRA', 1807, 1811, hx((9.1, 53.4)), only=['PRU'])   # Hanover after Jena: under the French until Westphalia took it in 1810
# ---- the Alps and Italy
S([(12.9, 48.1)], 'Bavaria 1700|AUT 1779|Bavaria 1810|AUT 1816', 1900)   # the Innviertel
R('FRA', 1809, 1814, hx((13.3, 46.6))); R('FRA', 1810, 1814, hx((7.7, 46.1)))                                          # Villach in the Illyrian Provinces; the Valais
S([(13.9, 41.7)], 'ESP 1700|AUT 1707|Kingdom of the Two Sicilies 1734|Kingdom of Naples 1806|Kingdom of the Two Sicilies 1815|ITA 1861')   # Sora and Cassino
S([(13.2, 42.7)], 'Papal States 1700|FRA 1809|Papal States 1814|ITA 1860'); S([(10.7, 44.1)], 'Modena 1700|Cisalpine Republic 1797|Modena 1814|SAR 1859|ITA 1861')   # Norcia; the Garfagnana and Frignano
# ---- Poland: Royal Prussia and Warmia belonged to the Polish crown until 1772; what stayed German in 1920; Kuyavia, Zamosc, West Galicia
RP = 'POL 1700|PRU 1772|DEU 1871|POL 1945'; WG = 'POL 1700|AUT 1795|Duchy of Warsaw 1809|RUS 1815|POL 1918|DEU 1939|POL 1945'
S([(17.4, 53.9), (19.0, 53.9), (20.6, 53.9), (17.0, 53.4)], RP)         # Schlochau, Stuhm, Allenstein in Warmia, Flatow
S([(19.3, 53.4)], 'POL 1700|PRU 1772|Duchy of Warsaw 1807|PRU 1815|DEU 1871|POL 1920|DEU 1939|POL 1945')               # Neumark and Strasburg in the Corridor
S([(18.1, 52.8)], 'POL 1700|PRU 1773|Duchy of Warsaw 1807|PRU 1815|DEU 1871|POL 1919|DEU 1939|POL 1945'); S([(18.9, 52.8)], 'POL 1700|PRU 1793|Duchy of Warsaw 1807|RUS 1815|POL 1918|DEU 1939|POL 1945')
S([(14.2, 53.9)], 'SWE 1700|PRU 1720|DEU 1871|POL 1945'); S([(18.3, 50.2)], 'AUT 1700|PRU 1742|DEU 1871|POL 1945'); S([(14.9, 51.8)], 'Saxony 1700|PRU 1815|DEU 1871|POL 1945')   # Swinemünde; Ratibor; Sorau in Lusatia
S([(22.4, 52.3), (21.6, 52.3)], WG); S([(23.4, 50.7), (22.6, 50.7)], WG.replace('AUT 1795', 'AUT 1772'))
# ---- the Baltic, Belarus, Ukraine
S([(21.6, 56.2), (24.7, 55.0)], 'POL 1700|RUS 1795|Lithuania 1918|SOV 1940|DEU 1941|SOV 1944|Lithuania 1991')         # Skuodas, north of the Memel land; Širvintos, west of the line of 1920
S([(21.7, 57.3), (22.5, 57.3), (25.6, 56.2)], 'Courland 1700|RUS 1795|Latvia 1918|SOV 1940|DEU 1941|SOV 1944|Latvia 1991')   # Windau, Talsen, Selonia
S([(27.4, 54.5), (26.9, 53.9), (26.4, 53.4), (26.7, 52.8)], 'POL 1700|RUS 1793|POL 1920|SOV 1939|DEU 1941|SOV 1944|Belarus 1991')   # Vilyeyka, Volozhin, Nyasvizh, Kletsk: Polish between the wars
R('POL', 1772, 1793, hx((28.7, 55.0), (28.8, 53.4), (29.6, 53.4), (29.9, 52.8), (30.2, 52.3), (30.5, 51.8)))           # west of the Dnieper and the Drut: the second partition
R('RUS', 1700, 1793, hx((32.2, 50.2), (32.5, 49.6))); R('POL', 1700, 1793, hx((30.9, 49.6)))                          # the Dnieper was the border from 1667
S([(32.3, 48.6), (33.0, 48.6), (31.5, 48.6)], 'RUS 1700|TUR 1711|RUS 1734', 1918)                                      # the Zaporozhian steppe, New Serbia from 1752
S([(26.0, 50.2)], 'POL 1700|RUS 1795|Ukraine 1918|POL 1920|SOV 1939|DEU 1941|SOV 1944|Ukraine 1991')                  # Kremenets, in Volhynia
R('RUS', 1809, 1815, hx((25.6, 49.6), (25.9, 49.1), (25.5, 48.6), (26.2, 48.6)))                                        # the Tarnopol district
R('TUR', 1856, 1859, hx((28.5, 46.1))); R('Romania', 1859, 1878, hx((28.5, 46.1), (28.8, 45.6), (29.6, 45.6))); R('RUS', 1856, 1878, hx((29.3, 46.1)))   # southern Bessarabia between Paris and Berlin
# ---- Finland as it was before 1940; Ingria no larger than it was; Nevel and Sebezh, Polish until 1772
FI = '|Finland 1917|SOV 1940|Finland 1941|SOV 1944|RUS 1991'
S([(29.6, 67.0), (30.5, 67.0), (29.9, 66.3)], 'SWE 1700|RUS 1809' + FI); S([(32.2, 62.8), (31.7, 62.2), (32.5, 62.2), (31.9, 61.6)], 'SWE 1700|RUS 1721' + FI); S([(29.2, 60.3)], 'SWE 1700|RUS 1710' + FI)   # Salla, Kuusamo; Suojärvi, Salmi; Terijoki
S([(28.9, 68.5), (29.9, 68.5)], 'RUS 1700|Finland 1920|SOV 1944|RUS 1991')                                             # the south of Petsamo
R('RUS', 1700, 1703, hx((28.1, 59.1), (30.6, 59.1), (30.1, 58.5), (31.4, 59.1), (32.0, 59.7))); R('POL', 1700, 1772, hx((29.7, 56.2), (28.8, 56.2)))
# ---- the Balkans and Anatolia
S([(21.3, 39.3)], 'TUR 1700|Greece 1881|ITA 1941|Greece 1944'); R('Montenegro', 1878, 1912, hx((19.8, 42.7)))        # Arta; Andrijevica
S([(41.6, 41.2), (42.3, 41.2), (41.9, 40.7)], 'TUR 1700|RUS 1878|TUR 1918|Georgia 1919|TUR 1921')                    # Artvin and Oltu
# ---- Asia
R('FRA', 1893, 1904, hx((106.4, 14.1), (106.0, 13.7))); R('Yemen', 1919, 1934, hx((46.2, 16.6), (45.9, 16.2), (46.2, 15.8), (45.8, 15.4)))   # Stung Treng, on the left bank of the Mekong; Ma'rib
# ---- Africa
R('DEU', 1899, 1914, hx((0.2, 9.6), (0.2, 8.8))); R('GBR', 1890, 1914, hx((0.2, 6.3)))                                # Yendi in German Togo; Peki in the Gold Coast
KM = hx((14.2, 12.1), (13.9, 11.7), (14.5, 11.7), (13.6, 11.3), (13.3, 10.0), (12.0, 8.4), (11.7, 8.0), (12.0, 7.6), (11.3, 7.6), (11.0, 7.2), (11.7, 7.2), (11.3, 6.7))
R('DEU', 1902, 1916, KM); R('GBR', 1960, 1961, KM)                                                                     # Dikwa, Mubi, Gashaka, the Mambilla: German Kamerun, then the British Northern Cameroons until June 1961
R('GBR', 1895, 1925, hx((42.1, 3.9), (41.7, 3.5), (42.4, 3.5), (41.4, 3.1), (42.1, 3.1), (41.1, 2.7), (41.7, 2.7), (42.4, 2.7), (41.4, 2.3), (42.0, 2.3), (41.1, 1.9), (41.4, 1.5), (42.7, 1.5), (42.7, 0.6)))   # Jubaland, west of the Juba
LD = hx((31.0, 3.5), (31.6, 3.5), (31.3, 3.1), (31.0, 2.7), (31.3, 2.3)); LS = c('SDS') & box(30.0, 3.4, 31.75, 5.6)
R('Mahdist State', 1889, 1897, LS); R('BEL', 1897, 1910, LD | LS)                                                      # the Lado Enclave of King Leopold
TW = hx((25.0, -25.9), (25.4, -26.3), (25.0, -26.7)); R('Tswana', 1838, 1885, TW); R('GBR', 1885, 1910, TW)              # Mafeking and Vryburg: British Bechuanaland
R('Transvaal', 1854, 1877, hx((30.4, -27.6))); R('Transvaal', 1881, 1900, hx((30.4, -27.6))); R('Transvaal', 1884, 1900, hx((31.1, -27.6), (30.8, -28.0)))   # Utrecht; Vryheid, the New Republic of 1884
# ---- South America
S([(-67.1, -23.7), (-67.6, -24.1), (-66.9, -24.1), (-68.0, -24.6), (-67.4, -24.6), (-66.7, -24.6), (-67.8, -25.0), (-67.2, -25.0), (-68.3, -25.4), (-67.6, -25.4), (-68.1, -25.9), (-67.4, -25.9), (-67.9, -26.3)], 'ESP 1700|BOL 1825|CHL 1884|ARG 1899')   # the Puna de Atacama
R('PER', 1890, 1930, hx((-72.8, -1.4), (-73.2, -1.8), (-72.5, -1.8), (-71.9, -1.8), (-72.8, -2.2), (-72.2, -2.2), (-71.6, -2.2), (-70.9, -2.2), (-70.3, -2.2), (-69.7, -2.2), (-70.0, -2.6), (-70.0, -3.4)))   # the Putumayo, held by Peru until 1930
