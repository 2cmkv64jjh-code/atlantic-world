# Europe. The Empire's larger states carry their own names, the small ones 'HRE'; Germany is drawn from its towns.
from lib import *
NAP = 'Cisalpine Republic'
# ---- the west
T(c('GBR'), 'GBR 1700'); T(c('IRL'), 'GBR 1700|Ireland 1922')
fr = c('FRA') & ~u('FR-GF', 'FR-RE')
T(fr, 'FRA 1700')
T(u('FR-54', 'FR-88'), 'Lorraine 1700|FRA 1766'); T(u('FR-57'), 'FRA 1700|DEU 1871|FRA 1919'); T(u('FR-67', 'FR-68'), 'FRA 1700|DEU 1871|FRA 1919')
T(u('FR-73', 'FR-74', 'FR-06'), 'SAR 1700|FRA 1792|SAR 1815|FRA 1860'); T(u('FR-84'), 'Papal States 1700|FRA 1791'); T(u('FR-2B'), 'Genoa 1700|Corsican Republic 1755|FRA 1769')
T(u('FR-RE'), 'FRA 1700'); T(u('FR-GF'), 'FRA 1700')
T(c('ESP'), 'ESP 1700'); T(c('PRT'), 'PRT 1700')
T(c('NLD'), 'NLD 1700|FRA 1810|NLD 1814')
T(c('BEL'), 'ESP 1700|AUT 1714|FRA 1795|NLD 1815|BEL 1830'); T(city('Liège') if 'Liège' in CITY else u('BE-WLG') & lat(50.4), 'HRE 1700|FRA 1795|NLD 1815|BEL 1830')
T(c('CHE'), 'CHE 1700'); T(u('CH-GE'), 'Republic of Geneva 1700|FRA 1798|CHE 1814')
# ---- Germany
de = c('DEU')
END = '|DEU 1871'
P = 'PRU 1700' + END; HZ = 'HRE 1700|Hanseatic Cities 1806|FRA 1811|Hanseatic Cities 1814' + END
SAX = 'Saxony 1700' + END; BAV = 'Bavaria 1700' + END; WUR = 'Württemberg 1700' + END
HAN = 'Hanover 1700|FRA 1803|PRU 1806|Kingdom of Westphalia 1810|Hanover 1814|PRU 1866' + END
WPH = 'PRU 1700|Kingdom of Westphalia 1807|PRU 1814' + END
MRK = 'PRU 1700|Grand Duchy of Berg 1808|PRU 1814' + END
RHN = 'HRE 1700|FRA 1795|PRU 1815' + END
THU = 'HRE 1700|Thuringian States 1806' + END
FRK = 'HRE 1700|Bavaria 1803' + END
MEC = 'HRE 1700|Mecklenburg 1806' + END
V(de, [
    (10.13, 54.32, 'HRE 1700|DNK 1773|PRU 1864' + END), (9.45, 54.78, 'DNK 1700|PRU 1864' + END), (8.9, 54.4, 'DNK 1700|PRU 1864' + END), (9.6, 53.95, 'DNK 1700|PRU 1864' + END),
    (10.69, 53.87, HZ), (9.99, 53.55, HZ), (8.80, 53.08, HZ), (8.6, 53.5, 'SWE 1700|DNK 1712|Hanover 1715|FRA 1803|PRU 1806|FRA 1811|Hanover 1814|PRU 1866' + END), (9.4, 53.4, 'SWE 1700|DNK 1712|Hanover 1715|FRA 1803|PRU 1806|FRA 1811|Hanover 1814|PRU 1866' + END),
    (7.35, 53.42, 'HRE 1700|PRU 1744|NLD 1807|FRA 1810|Hanover 1815|PRU 1866' + END), (8.21, 53.14, 'DNK 1700|Oldenburg 1773|FRA 1811|Oldenburg 1814' + END), (8.05, 52.28, 'HRE 1700|Hanover 1802|FRA 1811|Hanover 1814|PRU 1866' + END), (7.4, 52.7, 'HRE 1700|FRA 1811|Hanover 1815|PRU 1866' + END),
    (9.73, 52.37, HAN), (9.9, 52.85, HAN), (10.4, 53.25, HAN), (9.93, 51.53, 'Hanover 1700|FRA 1803|Kingdom of Westphalia 1807|Hanover 1814|PRU 1866' + END), (10.53, 52.27, 'HRE 1700|Kingdom of Westphalia 1807|Brunswick 1814' + END), (10.79, 52.42, HAN), (10.33, 52.15, 'HRE 1700|Kingdom of Westphalia 1807|Hanover 1814|PRU 1866' + END),
    (12.10, 54.09, MEC), (11.4, 53.63, MEC), (13.1, 53.45, MEC), (13.3, 54.25, 'SWE 1700|DNK 1715|SWE 1721|PRU 1815' + END), (13.9, 53.8, 'SWE 1700|PRU 1720' + END),
    (13.40, 52.52, P), (13.06, 52.40, P), (14.64, 52.15, P), (12.5, 52.6, P), (12.9, 53.1, P), (14.0, 53.1, P), (14.3, 51.76, P), (13.6, 51.7, 'Saxony 1700|PRU 1815' + END),
    (11.63, 52.13, WPH), (11.97, 51.48, WPH), (11.6, 52.6, 'PRU 1700|Kingdom of Westphalia 1807|PRU 1814' + END), (12.24, 51.83, 'HRE 1700|Anhalt 1806' + END), (12.65, 51.87, 'Saxony 1700|PRU 1815' + END), (11.9, 51.15, 'Saxony 1700|PRU 1815' + END),
    (12.37, 51.34, SAX), (13.74, 51.05, SAX), (12.92, 50.83, SAX), (12.2, 50.55, SAX), (14.6, 51.1, 'Saxony 1700|PRU 1815' + END),
    (11.03, 50.98, 'HRE 1700|PRU 1802|FRA 1807|PRU 1814' + END), (11.33, 50.98, THU), (10.7, 50.9, THU), (10.6, 50.5, THU), (11.6, 50.75, THU), (10.8, 51.4, 'HRE 1700|PRU 1802|Kingdom of Westphalia 1807|PRU 1814' + END),
    (9.48, 51.32, 'Hesse-Kassel 1700|Kingdom of Westphalia 1807|Hesse-Kassel 1814|PRU 1866' + END), (9.68, 50.55, 'HRE 1700|Hesse-Kassel 1815|PRU 1866' + END), (8.77, 50.7, 'Hesse-Kassel 1700|Kingdom of Westphalia 1807|Hesse-Kassel 1814|PRU 1866' + END), (8.68, 50.11, 'HRE 1700|Frankfurt 1806|PRU 1866' + END), (8.24, 50.2, 'HRE 1700|Nassau 1806|PRU 1866' + END), (8.65, 49.85, 'Hesse-Darmstadt 1700' + END), (9.0, 50.5, 'Hesse-Darmstadt 1700' + END),
    (8.27, 49.98, 'HRE 1700|FRA 1798|Hesse-Darmstadt 1816' + END), (7.59, 50.36, RHN), (6.64, 49.75, RHN), (6.99, 49.24, 'HRE 1700|FRA 1794|PRU 1815|DEU 1871|FRA 1920|DEU 1935|FRA 1945|DEU 1957'), (6.95, 50.94, RHN), (6.08, 50.78, RHN), (6.6, 50.4, RHN), (7.6, 49.8, RHN), (7.77, 49.44, 'Palatinate 1700|FRA 1795|Bavaria 1816' + END), (8.3, 49.3, 'Palatinate 1700|FRA 1795|Bavaria 1816' + END),
    (6.78, 51.22, 'Palatinate 1700|Bavaria 1777|Grand Duchy of Berg 1806|PRU 1814' + END), (7.2, 51.2, 'Palatinate 1700|Bavaria 1777|Grand Duchy of Berg 1806|PRU 1814' + END), (6.2, 51.75, 'PRU 1700|FRA 1795|PRU 1814' + END), (7.01, 51.46, MRK), (7.8, 51.6, MRK), (7.63, 51.96, 'HRE 1700|PRU 1802|Grand Duchy of Berg 1808|FRA 1811|PRU 1814' + END), (7.2, 52.1, 'HRE 1700|FRA 1811|PRU 1814' + END), (8.53, 52.02, WPH), (8.75, 51.7, 'HRE 1700|PRU 1802|Kingdom of Westphalia 1807|PRU 1814' + END), (8.2, 51.3, 'HRE 1700|Hesse-Darmstadt 1802|PRU 1816' + END), (8.0, 50.9, 'HRE 1700|Grand Duchy of Berg 1806|PRU 1815' + END),
    (8.47, 49.49, 'Palatinate 1700|Bavaria 1777|Baden 1803' + END), (8.40, 49.01, 'Baden 1700' + END), (7.85, 48.0, 'AUT 1700|Baden 1806' + END), (8.1, 48.5, 'Baden 1700' + END), (8.4, 47.9, 'HRE 1700|Baden 1806' + END), (9.18, 48.78, WUR), (9.2, 49.2, WUR), (9.0, 48.4, WUR), (9.9, 48.4, 'HRE 1700|Bavaria 1802|Württemberg 1810' + END), (9.6, 47.85, 'HRE 1700|Württemberg 1806' + END), (10.0, 49.0, 'HRE 1700|Württemberg 1803' + END), (9.5, 49.6, 'HRE 1700|Baden 1806' + END),
    (11.58, 48.14, BAV), (12.1, 49.01, 'HRE 1700|Bavaria 1810' + END), (12.15, 48.5, BAV), (12.5, 48.0, BAV), (11.4, 48.8, BAV), (12.1, 49.5, BAV), (13.4, 48.6, 'HRE 1700|Bavaria 1803' + END), (13.0, 48.9, BAV), (10.90, 48.37, 'HRE 1700|Bavaria 1806' + END), (10.4, 47.8, 'HRE 1700|Bavaria 1803' + END), (11.08, 49.45, 'HRE 1700|Bavaria 1806' + END), (9.93, 49.79, 'HRE 1700|Bavaria 1803|Grand Duchy of Würzburg 1806|Bavaria 1814' + END), (10.9, 49.9, FRK), (11.6, 50.0, 'HRE 1700|PRU 1791|FRA 1807|Bavaria 1810' + END), (10.6, 49.3, 'HRE 1700|PRU 1791|Bavaria 1806' + END), (9.2, 49.95, 'HRE 1700|Bavaria 1814' + END)])
# occupation 1945-49, two states to 1990
east = u('DE-BB', 'DE-BE', 'DE-MV', 'DE-SN', 'DE-ST', 'DE-TH')
usz = u('DE-BY', 'DE-HE', 'DE-HB') | (u('DE-BW') & lat(48.55)); frz = u('DE-RP') | (u('DE-BW') & lat(0, 48.55))
R('SOV', 1945, 1949, east); R('DDR', 1949, 1990, east); R('USA', 1945, 1949, usz); R('FRA', 1945, 1949, frz); R('GBR', 1945, 1949, u('DE-NI', 'DE-NW', 'DE-SH', 'DE-HH'))
for q, z in (('Wolfsburg', 'GBR'), ('Salzgitter', 'GBR'), ('Brunswick', 'GBR'), ('Lübeck', 'GBR'), ('Kassel', 'USA')): R(z, 1945, 1949, city(q)); R('DEU', 1949, 2099, city(q))
# ---- Italy
it = c('ITA')
def I(w, line): T(w, line)
I(it, 'ESP 1700|AUT 1707|Kingdom of the Two Sicilies 1734|Kingdom of Naples 1806|Kingdom of the Two Sicilies 1815|ITA 1861')   # Naples under Joseph Bonaparte and Murat, 1806-15
I(u('IT-TO', 'IT-CN', 'IT-AT', 'IT-VC', 'IT-BI', 'IT-AO') if (ISO == 'IT-AT').any() else u('IT-TO', 'IT-CN', 'IT-BI', 'IT-AO'), 'SAR 1700|FRA 1800|SAR 1814|ITA 1861')
I(u('IT-AL'), 'ESP 1700|SAR 1707|FRA 1800|SAR 1814|ITA 1861'); I(u('IT-VB'), f'ESP 1700|AUT 1707|SAR 1743|{NAP} 1800|SAR 1814|ITA 1861')
I(u('IT-GE', 'IT-IM'), 'Genoa 1700|FRA 1805|SAR 1815|ITA 1861')
I(u('IT-MI', 'IT-PV', 'IT-CO'), f'ESP 1700|AUT 1707|{NAP} 1797|AUT 1814|SAR 1859|ITA 1861'); I(u('IT-BS'), f'Venice 1700|{NAP} 1797|AUT 1814|SAR 1859|ITA 1861')
I(u('IT-MN'), f'Mantua 1700|AUT 1708|{NAP} 1797|AUT 1814|ITA 1866'); I(u('IT-SO'), f'CHE 1700|{NAP} 1797|AUT 1814|SAR 1859|ITA 1861')
I(u('IT-VE', 'IT-VR', 'IT-PD', 'IT-BL') | (it & box(11.0, 45.0, 13.9, 46.6) & ~u('IT-TN', 'IT-BZ', 'IT-TS')), f'Venice 1700|AUT 1797|{NAP} 1805|AUT 1814|ITA 1866')
I(u('IT-TN', 'IT-BZ'), f'AUT 1700|Bavaria 1806|{NAP} 1810|AUT 1814|ITA 1918'); I(u('IT-TS'), 'AUT 1700|FRA 1809|AUT 1814|ITA 1918|Free Territory of Trieste 1947|ITA 1954')
I(u('IT-PR', 'IT-PC'), 'Parma 1700|FRA 1802|Parma 1814|SAR 1859|ITA 1861')
if 'Modena' in CITY: I(city('Modena'), f'Modena 1700|{NAP} 1797|Modena 1814|SAR 1859|ITA 1861')
I(u('IT-BO', 'IT-FC'), f'Papal States 1700|{NAP} 1797|Papal States 1815|SAR 1859|ITA 1861')
I(it & box(10.45, 44.2, 11.15, 45.0) & ~u('IT-MN', 'IT-BO', 'IT-VR'), f'Modena 1700|{NAP} 1797|Modena 1814|SAR 1859|ITA 1861') if (it & box(10.45, 44.2, 11.15, 45.0) & ~u('IT-MN', 'IT-BO', 'IT-VR')).any() else None
I(u('IT-FI', 'IT-AR', 'IT-SI', 'IT-PI', 'IT-LI', 'IT-GR', 'IT-PT'), 'Tuscany 1700|FRA 1808|Tuscany 1814|SAR 1860|ITA 1861')
I(u('IT-PG', 'IT-TR'), 'Papal States 1700|FRA 1809|Papal States 1814|ITA 1860'); I(u('IT-AN', 'IT-PU', 'IT-MC', 'IT-FM'), f'Papal States 1700|{NAP} 1808|Papal States 1815|ITA 1860')
I(u('IT-RM', 'IT-VT', 'IT-LT', 'IT-FR', 'IT-RI'), 'Papal States 1700|FRA 1809|Papal States 1814|ITA 1870')
SIC = u('IT-PA', 'IT-AG', 'IT-CT', 'IT-EN', 'IT-RG', 'IT-SR') | (u('IT-ME'))
I(SIC, 'ESP 1700|SAR 1713|AUT 1720|Kingdom of the Two Sicilies 1735|ITA 1861')
I(u('IT-CA', 'IT-CI', 'IT-NU', 'IT-OG', 'IT-OR', 'IT-OT', 'IT-SS'), 'ESP 1700|AUT 1708|SAR 1720|ITA 1861')
T(c('MLT'), 'Knights of Malta 1700|FRA 1798|GBR 1800|Malta 1964')
# ---- the Habsburg lands
T(c('AUT'), 'AUT 1700|DEU 1938|AUT 1945'); T(u('AT-5'), 'HRE 1700|AUT 1805|Bavaria 1810|AUT 1816|DEU 1938|AUT 1945'); T(u('AT-7', 'AT-8'), 'AUT 1700|Bavaria 1806|AUT 1814|DEU 1938|AUT 1945')
cz = c('CZE')
T(cz, 'AUT 1700|Czechoslovakia 1918|DEU 1939|Czechoslovakia 1945|Czech Republic 1993')
T(u('CZ-KA', 'CZ-US', 'CZ-LI'), 'AUT 1700|Czechoslovakia 1918|DEU 1938|Czechoslovakia 1945|Czech Republic 1993')
sk = c('SVK')
T(sk, 'AUT 1700|Czechoslovakia 1918|Slovakia 1939|Czechoslovakia 1945|Slovakia 1993')
T(u('SK-KI', 'SK-NI') & lat(0, 48.7), 'AUT 1700|Czechoslovakia 1918|Hungary 1938|Czechoslovakia 1945|Slovakia 1993')
T(c('HUN'), 'AUT 1700|Hungary 1918')
T(c('SVN'), 'AUT 1700|Yugoslavia 1918|DEU 1941|Yugoslavia 1945|Slovenia 1991'); T(c('SVN') & lon(0, 15.0), 'AUT 1700|FRA 1809|AUT 1814|Yugoslavia 1918|DEU 1941|Yugoslavia 1945|Slovenia 1991')
T(u('SI-044', 'SI-035'), 'AUT 1700|FRA 1809|AUT 1814|ITA 1918|Yugoslavia 1947|Slovenia 1991')
hr = c('HRV')
T(hr, 'AUT 1700|Yugoslavia 1918|Croatia 1941|Yugoslavia 1945|Croatia 1991')
T(u('HR-04', 'HR-09', 'HR-03') & lat(0, 45.6), 'AUT 1700|FRA 1809|AUT 1814|Yugoslavia 1918|Croatia 1941|Yugoslavia 1945|Croatia 1991')
T(u('HR-08'), 'AUT 1700|FRA 1809|AUT 1814|Yugoslavia 1918|ITA 1941|Yugoslavia 1945|Croatia 1991'); T(city('Rijeka'), 'AUT 1700|FRA 1809|AUT 1814|Free State of Fiume 1920|ITA 1924|Yugoslavia 1947|Croatia 1991')
T(u('HR-13', 'HR-17'), f'Venice 1700|AUT 1797|{NAP} 1806|FRA 1809|AUT 1814|Yugoslavia 1918|ITA 1941|Yugoslavia 1945|Croatia 1991')
if 'Dubrovnik' in CITY: T(city('Dubrovnik'), 'Ragusa 1700|FRA 1808|AUT 1814|Yugoslavia 1918|Croatia 1941|Yugoslavia 1945|Croatia 1991')
bh = c('BIH')
T(bh, 'TUR 1700|AUT 1878|Yugoslavia 1918|Croatia 1941|Yugoslavia 1945|BIH 1992')
# ---- the Balkans
sr = c('SRB')
T(sr, 'TUR 1700|Serbia 1815|Yugoslavia 1918|DEU 1941|Yugoslavia 1945|Serbia 1992')
ns = u('RS-00', 'RS-08', 'RS-11', 'RS-12', 'RS-15', 'RS-17', 'RS-19')
T(ns, 'TUR 1700|AUT 1718|TUR 1739|Serbia 1815|Yugoslavia 1918|DEU 1941|Yugoslavia 1945|Serbia 1992')
T(u('RS-21', 'RS-22', 'RS-24'), 'TUR 1700|Serbia 1878|Yugoslavia 1918|Bulgaria 1941|Yugoslavia 1944|Serbia 1992'); SZ = sr & box(19.5, 42.9, 20.8, 43.4); T(SZ, 'TUR 1700|Serbia 1912|Yugoslavia 1918|DEU 1941|Yugoslavia 1945|Serbia 1992')
T(u('RS-01', 'RS-05', 'RS-06', 'RS-07'), 'AUT 1700|Yugoslavia 1918|Hungary 1941|Yugoslavia 1944|Serbia 1992'); T(u('RS-07'), 'AUT 1700|Yugoslavia 1918|Croatia 1941|Yugoslavia 1944|Serbia 1992')
R('Serbia', 1807, 1813, sr & ~u('RS-21', 'RS-22', 'RS-24') & ~SZ, only=['TUR'])                                  # Karađorđe's Serbia: Belgrade taken in the winter of 1806-07, lost again in October 1813
T(u('RS-02', 'RS-04'), 'TUR 1700|AUT 1718|Yugoslavia 1918|DEU 1941|Yugoslavia 1944|Serbia 1992')
T(c('KOS'), 'TUR 1700|Serbia 1912|Yugoslavia 1918|ITA 1941|Yugoslavia 1945|Serbia 1992|Kosovo 2008')
T(c('MKD'), 'TUR 1700|Serbia 1912|Yugoslavia 1918|Bulgaria 1941|Yugoslavia 1944|Macedonia 1991')
T(c('MNE'), 'TUR 1700|Montenegro 1878|Yugoslavia 1918|ITA 1941|Yugoslavia 1945|Serbia 1992|Montenegro 2006'); T(u('ME-07'), 'Montenegro 1700|Yugoslavia 1918|ITA 1941|Yugoslavia 1945|Serbia 1992|Montenegro 2006')
T(u('ME-14', 'ME-01'), 'TUR 1700|Montenegro 1912|Yugoslavia 1918|ITA 1941|Yugoslavia 1945|Serbia 1992|Montenegro 2006')
T(c('ALB'), 'TUR 1700|Albania 1912|ITA 1939|Albania 1944')
bg = c('BGR')
T(bg, 'TUR 1700|Bulgaria 1878'); T(bg & lat(0, 42.75) & lon(23.9), 'TUR 1700|Bulgaria 1885'); T(u('BG-01', 'BG-09', 'BG-21'), 'TUR 1700|Bulgaria 1912')
T(u('BG-08', 'BG-19'), 'TUR 1700|Bulgaria 1878|Romania 1913|Bulgaria 1940')
ro = c('ROU')
T(ro, 'AUT 1700|Romania 1918')
wal = u('RO-AG', 'RO-BR', 'RO-BZ', 'RO-DB', 'RO-IF', 'RO-IL', 'RO-PH', 'RO-TR'); olt = u('RO-DJ', 'RO-GJ', 'RO-MH', 'RO-OT', 'RO-VL'); mol = u('RO-BC', 'RO-BT', 'RO-GL', 'RO-IS', 'RO-NT', 'RO-VN', 'RO-VS')
T(wal | mol, 'TUR 1700|Romania 1859'); T(olt, 'TUR 1700|AUT 1718|TUR 1739|Romania 1859'); T(u('RO-SV'), 'TUR 1700|AUT 1775|Romania 1918')
T(u('RO-CT', 'RO-TL'), 'TUR 1700|Romania 1878'); T(u('RO-TM', 'RO-CS'), 'TUR 1700|AUT 1718|Romania 1918')
T(u('RO-BH', 'RO-SM', 'RO-SJ', 'RO-MM', 'RO-CJ', 'RO-BN', 'RO-MS', 'RO-HR', 'RO-CV'), 'AUT 1700|Romania 1918|Hungary 1940|Romania 1945')
gr = c('GRC')
T(gr, 'TUR 1700|Greece 1830|DEU 1941|Greece 1944')
T(u('GR-J') | (u('GR-G') & lat(0, 38.35)), 'Venice 1700|TUR 1715|Greece 1828|ITA 1941|Greece 1944'); T(u('GR-H', 'GR-G'), 'TUR 1700|Greece 1830|ITA 1941|Greece 1944') ; T(u('GR-G') & lat(0, 38.35), 'Venice 1700|TUR 1715|Greece 1828|ITA 1941|Greece 1944')
T(u('GR-E'), 'TUR 1700|Greece 1881|ITA 1941|Greece 1944'); T(u('GR-D'), 'TUR 1700|Greece 1913|ITA 1941|Greece 1944'); T(u('GR-B', 'GR-C'), 'TUR 1700|Greece 1912|DEU 1941|Greece 1944')
T(u('GR-A'), 'TUR 1700|Greece 1913|Bulgaria 1941|Greece 1944'); T(u('GR-A') & lon(24.8), 'TUR 1700|Bulgaria 1912|Greece 1920|Bulgaria 1941|Greece 1944')
T(u('GR-M'), 'TUR 1700|Crete 1898|Greece 1913|DEU 1941|Greece 1945'); T(u('GR-K'), 'TUR 1700|Greece 1912|DEU 1941|Greece 1944'); T(u('GR-L'), 'TUR 1700|ITA 1912|Greece 1947')
T(c('CYP'), 'TUR 1700|GBR 1878|Cyprus 1960'); T(c('CYN'), 'TUR 1700|GBR 1878|Cyprus 1960|Turkish Cypriot-administered area 1974')
# ---- Poland, the Baltic, Belarus, Ukraine
pl = c('POL')
WAR = 'POL 1700|PRU 1795|Duchy of Warsaw 1807|RUS 1815|POL 1918|DEU 1939|POL 1945'
GAL = 'POL 1700|AUT 1772|POL 1918|DEU 1939|POL 1945'
WGA = 'POL 1700|AUT 1795|Duchy of Warsaw 1809|RUS 1815|POL 1918|DEU 1939|POL 1945'
T(pl, WAR); T(u('PL-LD') | (u('PL-SL') & lat(50.6)), 'POL 1700|PRU 1793|Duchy of Warsaw 1807|RUS 1815|POL 1918|DEU 1939|POL 1945')
T(u('PL-LU', 'PL-SK') | (u('PL-MZ') & lat(0, 51.7)), WGA); T(u('PL-PK'), GAL); T(u('PL-MA'), GAL); T(u('PL-MA') & lat(50.15), WGA)
T(city('Krakow'), 'POL 1700|AUT 1795|Duchy of Warsaw 1809|Free City of Kraków 1815|AUT 1846|POL 1918|DEU 1939|POL 1945')
T(u('PL-WP', 'PL-KP'), 'POL 1700|PRU 1793|Duchy of Warsaw 1807|PRU 1815|DEU 1871|POL 1919|DEU 1939|POL 1945')
T(u('PL-WP') & lon(17.85), 'POL 1700|PRU 1793|Duchy of Warsaw 1807|RUS 1815|POL 1918|DEU 1939|POL 1945')
T(u('PL-KP') & lat(53.05), 'POL 1700|PRU 1772|DEU 1871|POL 1920|DEU 1939|POL 1945')
T(u('PL-PM'), 'POL 1700|PRU 1772|DEU 1871|POL 1920|DEU 1939|POL 1945'); T(u('PL-PM') & lon(0, 17.6), 'PRU 1700|DEU 1871|POL 1945')
T(city('Gdansk'), 'POL 1700|PRU 1793|Free City of Danzig 1807|PRU 1814|DEU 1871|Free City of Danzig 1920|DEU 1939|POL 1945')
T(u('PL-ZP', 'PL-LB'), 'PRU 1700|DEU 1871|POL 1945'); T(city('Szczecin') if 'Szczecin' in CITY else u('PL-ZP') & lon(0, 14.7), 'SWE 1700|PRU 1720|DEU 1871|POL 1945')
T(u('PL-DS', 'PL-OP') | (u('PL-LB') & lat(0, 51.8)), 'AUT 1700|PRU 1742|DEU 1871|POL 1945'); T(u('PL-SL') & lat(0, 50.6), 'AUT 1700|PRU 1742|DEU 1871|POL 1922|DEU 1939|POL 1945'); T(u('PL-SL') & lat(0, 49.95), 'AUT 1700|POL 1918|DEU 1939|POL 1945')
T(u('PL-WN'), 'PRU 1700|DEU 1871|POL 1945'); T(u('PL-PD'), 'POL 1700|PRU 1795|RUS 1807|POL 1918|SOV 1939|DEU 1941|POL 1945'); T(u('PL-PD') & (lon(0, 22.6) | lat(53.8)), 'POL 1700|PRU 1795|Duchy of Warsaw 1807|RUS 1815|POL 1918|SOV 1939|DEU 1941|POL 1945')
T(u('RU-KGD'), 'PRU 1700|DEU 1871|SOV 1945|RUS 1991')
T(c('EST'), 'SWE 1700|RUS 1710|Estonia 1918|SOV 1940|DEU 1941|SOV 1944|Estonia 1991')
lv = c('LVA')
T(lv, 'SWE 1700|RUS 1710|Latvia 1918|SOV 1940|DEU 1941|SOV 1944|Latvia 1991'); T(lv & (lat(0, 56.75) & lon(0, 25.6) & ~city('Riga')), 'Courland 1700|RUS 1795|Latvia 1918|SOV 1940|DEU 1941|SOV 1944|Latvia 1991')
T(lv & lon(26.3) & lat(0, 57.1), 'POL 1700|RUS 1772|Latvia 1918|SOV 1940|DEU 1941|SOV 1944|Latvia 1991')
lt = c('LTU')
T(lt, 'POL 1700|RUS 1795|Lithuania 1918|SOV 1940|DEU 1941|SOV 1944|Lithuania 1991'); T(u('LT-MR'), 'POL 1700|PRU 1795|Duchy of Warsaw 1807|RUS 1815|Lithuania 1918|SOV 1940|DEU 1941|SOV 1944|Lithuania 1991')
T(u('LT-KL'), 'PRU 1700|DEU 1871|Lithuania 1923|DEU 1939|SOV 1945|Lithuania 1991'); T(u('LT-VL'), 'POL 1700|RUS 1795|Lithuania 1918|POL 1920|Lithuania 1939|SOV 1940|DEU 1941|SOV 1944|Lithuania 1991')
by = c('BLR')
E3 = '|SOV 1939|DEU 1941|SOV 1944|Belarus 1991'
T(by, 'POL 1700|RUS 1793|SOV 1922|DEU 1941|SOV 1944|Belarus 1991'); T(u('BY-VI', 'BY-MA') & lon(28.3) | u('BY-HO') & lon(29.8), 'POL 1700|RUS 1772|SOV 1922|DEU 1941|SOV 1944|Belarus 1991')
T(u('BY-HR', 'BY-BR'), 'POL 1700|RUS 1795|POL 1920' + E3); T(u('BY-VI') & lon(0, 28.0) & lat(0, 55.9), 'POL 1700|RUS 1793|POL 1920' + E3)
ua = c('UKR')
S1 = '|RUS 1920|SOV 1922|DEU 1941|SOV 1944|Ukraine 1991'
T(ua, 'RUS 1700|Ukraine 1918' + S1)
T(u('UA-18', 'UA-05', 'UA-71', 'UA-68') | (u('UA-32') & lon(0, 30.3)) | (u('UA-35') & lat(48.6)), 'POL 1700|RUS 1793|Ukraine 1918' + S1)
T(u('UA-07', 'UA-56'), 'POL 1700|RUS 1795|Ukraine 1918|POL 1920|SOV 1939|DEU 1941|SOV 1944|Ukraine 1991')
T(u('UA-46', 'UA-26', 'UA-61'), 'POL 1700|AUT 1772|POL 1919|SOV 1939|DEU 1941|SOV 1944|Ukraine 1991')
T(u('UA-77'), 'TUR 1700|AUT 1775|Romania 1918|SOV 1940|Romania 1941|SOV 1944|Ukraine 1991'); T(u('UA-21'), 'AUT 1700|Czechoslovakia 1918|Hungary 1939|SOV 1945|Ukraine 1991')
south = u('UA-65', 'UA-48') | (u('UA-23') & lat(0, 47.7)) | (u('UA-35') & lat(0, 48.6)) | (u('UA-14') & lat(0, 47.6)) | (u('UA-12') & lat(0, 47.9))
T(south, 'TUR 1700|RUS 1774|Ukraine 1918' + S1); T((u('UA-65') & lon(33.0)) | (u('UA-23') & lat(0, 47.2)), 'TUR 1700|Crimean Khanate 1774|RUS 1783|Ukraine 1918' + S1)
T(u('UA-48') & lon(0, 32.3), 'TUR 1700|RUS 1792|Ukraine 1918|RUS 1920|SOV 1922|DEU 1941|SOV 1944|Ukraine 1991')
T(u('UA-51'), 'TUR 1700|RUS 1792|Ukraine 1918|RUS 1920|SOV 1922|Romania 1941|SOV 1944|Ukraine 1991'); T(u('UA-51') & lat(0, 46.3) & lon(0, 30.3), 'TUR 1700|RUS 1812|TUR 1856|RUS 1878|Romania 1918|SOV 1940|Romania 1941|SOV 1944|Ukraine 1991')
cr = (ISO == 'UA-43') | (UN == 'Crimea')
T(cr, 'TUR 1700|Crimean Khanate 1774|RUS 1783|SOV 1922|DEU 1942|SOV 1944|Ukraine 1991')
md = c('MDA')
T(md, 'TUR 1700|RUS 1812|Romania 1918|SOV 1940|Romania 1941|SOV 1944|Moldova 1991'); T(u('MD-GRI'), 'TUR 1700|RUS 1792|SOV 1922|Romania 1941|SOV 1944|Moldova 1991')
# ---- the north
T(c('DNK'), 'DNK 1700|DEU 1940|DNK 1945'); T(u('DK-83') & lat(0, 55.3) & lon(0, 9.7), 'DNK 1700|PRU 1864|DEU 1871|DNK 1920|DEU 1940|DNK 1945')
no = c('NOR')
T(no, 'DNK 1700|SWE 1814|Norway 1905|DEU 1940|Norway 1945'); T(u('NO-21'), '- 1700|Norway 1920')
T(c('SWE'), 'SWE 1700')
fi = c('FIN')
T(fi, 'SWE 1700|RUS 1809|Finland 1917'); T(u('FI-02', 'FI-09'), 'SWE 1700|RUS 1743|Finland 1917')
T(c('ISL'), 'DNK 1700|Iceland 1918')
gl = c('GRL')
T(gl, 'Inuit 1700|DNK 1921'); T(gl & lat(0, 73.5) & lon(-60, -46.0), 'Inuit 1700|DNK 1728'); T(gl & lat(0, 61.8), 'Inuit 1700|DNK 1775'); T(gl & lat(65, 67) & lon(-40, -30), 'Inuit 1700|DNK 1894')
# ---- Russia in Europe, the Caucasus slopes
T(u('RU-LEN', 'RU-SPE'), 'SWE 1700|RUS 1703|SOV 1922|RUS 1991'); T(u('RU-LEN') & lon(32.2), 'RUS 1700|SOV 1922|RUS 1991')
kar = (u('RU-LEN') & lat(60.35) & lon(0, 30.4)); T(kar, 'SWE 1700|RUS 1710|Finland 1917|SOV 1940|Finland 1941|SOV 1944|RUS 1991')
T(u('RU-KR') & lat(0, 62.3) & lon(0, 31.2), 'SWE 1700|RUS 1721|Finland 1917|SOV 1940|Finland 1941|SOV 1944|RUS 1991')
T(u('RU-MUR') & lat(68.6) & lon(0, 31.6), 'RUS 1700|Finland 1920|SOV 1944|RUS 1991')
nog = u('RU-KDA') | (u('RU-ROS') & lat(0, 47.0))
T(nog, 'TUR 1700|Crimean Khanate 1774|RUS 1783|SOV 1922|RUS 1991'); T(u('RU-ROS') & lat(46.3, 47.4) & lon(0, 40.2), 'RUS 1700|TUR 1711|RUS 1739|SOV 1922|RUS 1991')
T((u('RU-KDA') & lat(0, 44.9)) | u('RU-AD', 'RU-KC'), 'Circassia 1700|RUS 1864|SOV 1922|RUS 1991')
T(u('RU-STA'), 'Nogai Horde 1700|RUS 1777|SOV 1922|RUS 1991'); T(u('RU-KB', 'RU-SE'), 'Kabarda and Ossetia 1700|RUS 1774|SOV 1922|RUS 1991')
T(u('RU-CE', 'RU-IN', 'RU-DA'), 'Chechnya and Dagestan 1700|Caucasian Imamate 1829|RUS 1859|SOV 1922|RUS 1991')
T(u('RU-DA') & (lon(47.3) | lat(43.4)), 'Chechnya and Dagestan 1700|RUS 1723|IRN 1735|Chechnya and Dagestan 1747|RUS 1813|SOV 1922|RUS 1991')
# ---- the war of 1939-45 in the west and on the eastern front
R('DEU', 1940, 1945, c('NLD', 'BEL')); R('DEU', 1940, 1944, fr & (lat(46.8) | lon(-6, -0.3))); R('DEU', 1940, 1945, u('FR-57', 'FR-67', 'FR-68'))
R('DEU', 1942, 1944, fr & (lat(46.8) | lon(-6, -0.3)))
def front(pts, w):   # the hexes of w west of the line, north to south [lat, lon]
    a = np.array(pts, float); lo = np.interp(-PY, -a[:, 0], a[:, 1]); return w & (PX < lo) & (PY < a[0, 0]) & (PY > a[-1, 0])
ru = c('RUS') & lon(26, 47) & lat(43, 61)
F41 = [[59.95, 29.6], [59.75, 31.2], [59.6, 32.6], [58.5, 31.4], [57.2, 32.6], [56.2, 35.2], [55.6, 35.6], [54.4, 36.2], [53.2, 37.0], [52.0, 37.4], [50.6, 37.6], [49.2, 37.6], [48.4, 38.2], [47.6, 38.6], [47.1, 38.9]]
F42 = [[59.8, 29.6], [59.79, 31.3], [59.45, 32.1], [58.5, 31.6], [57.85, 33.1], [57.6, 33.0], [57.2, 31.8], [56.4, 31.0], [56.3, 34.6], [55.55, 35.1], [55.0, 34.8], [54.2, 34.4], [53.7, 35.3], [53.25, 36.7], [52.95, 37.1], [52.4, 37.4], [51.85, 38.3], [51.65, 39.25], [51.0, 39.5], [50.45, 40.2], [49.9, 41.2], [49.6, 42.8], [49.3, 43.1], [48.7, 44.55], [47.8, 44.7], [46.3, 45.3], [45.0, 44.9], [44.2, 44.9], [43.7, 44.7], [43.45, 42.5]]
F43 = [[59.8, 29.6], [59.79, 30.9], [58.5, 31.3], [57.2, 30.8], [56.0, 30.4], [54.8, 30.8], [53.6, 30.9], [52.4, 30.5]]
R('DEU', 1941, 1942, front(F41, ru | c('UKR')), only=['SOV']); R('DEU', 1942, 1943, front(F42, ru) & ~(lon(37.9, 41.5) & lat(0, 43.9)), only=['SOV']); R('DEU', 1943, 1944, front(F43, ru), only=['SOV'])
R('SOV', 1941, 1942, c('UKR') & lon(38.4)); R('SOV', 1943, 1944, c('UKR') & ((lon(31.6) & lat(47.6)) | (lon(30.2) & lat(50.0))))
R('Finland', 1941, 1944, u('RU-KR') & lon(0, 34.6) & lat(0, 63.2))
R('SOV', 1941, 1942, city('St. Petersburg') if 'St. Petersburg' in CITY else ru & box(30, 59.8, 30.6, 60.1))

# ---- years of war and occupation that last only a little: Germans and Italians in the south of France, Ljubljana, the Zaporozhian steppe under the Sultan
R('DEU', 1943, 1944, fr & (lat(41.9) | lon(-6, 8)) & ~u('FR-2A', 'FR-2B'), only=['FRA']); R('ITA', 1943, 1944, u('FR-2A', 'FR-2B'))
R('ITA', 1941, 1944, city('Ljubljana')); R('DEU', 1944, 1945, city('Ljubljana'))
R('TUR', 1711, 1734, u('UA-12', 'UA-23') & lat(0, 48.8), only=['RUS'])
R('IRN', 1776, 1779, city('Basra')); R('CHN', 1919, 1921, c('MNG'))
