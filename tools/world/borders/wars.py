# The great wars year by year, as things stood at the end of each year: who held a place, not who had a claim to it.
from lib import *
from tiles import hx
def P(*pts): return hx(*pts)
def west(line, w):   # the hexes of w west of a front, given north to south as [lat, lon]
    a = np.array(line, float); return w & (PX < np.interp(-PY, -a[:, 0], a[:, 1])) & (PY < a[0, 0]) & (PY > a[-1, 0])
# ===== occupations that lasted a year or more before 1900
R('RUS', 1714, 1721, c('FIN'), only=['SWE'])                                                  # the Great Wrath: Russia governed Finland until the peace of Nystad
R('GBR', 1745, 1749, city('Louisbourg')); R('GBR', 1759, 1760, city('Quebec City'))           # taken from New England, given back at Aix-la-Chapelle; Quebec fell a year before Montreal
R('RUS', 1758, 1762, u('RU-KGD', 'PL-WN'), only=['PRU'])                                      # East Prussia swore allegiance to the Empress Elizabeth
R('GBR', 1762, 1763, city('Havana')); R('GBR', 1762, 1764, city('Manila'))
R('Roman Republic', 1798, 1800, c('ITA'), only=['Papal States'])
# ===== 1914-18
bel = c('BEL') | P((3.2, 50.6), (3.7, 50.2), (3.4, 49.6), (4.2, 49.6), (4.9, 49.6))           # Belgium but for the Yser; Lille, Valenciennes, Saint-Quentin and Laon, Rethel, Sedan
R('DEU', 1914, 1918, bel, only=['BEL', 'FRA'])
# the east. 1914: the Germans at the Rawka, the Russians in Galicia
RU, AU = ['RUS'], ['AUT']
R('DEU', 1914, 1915, box(17.3, 51.0, 20.1, 52.6) | P((18.9, 52.8)), only=RU); R('AUT', 1914, 1915, box(18.5, 50.0, 20.1, 51.0), only=RU)
gal = u('PL-PK', 'UA-46', 'UA-26', 'UA-61', 'UA-77')
R('RUS', 1914, 1915, gal & lon(21.2), only=AU)
# 1915-17: Poland, Lithuania, Courland and the west of White Russia under the Germans, Lublin and Volhynia under the Austrians
F15 = [[58.0, 23.4], [57.1, 23.6], [56.9, 23.9], [56.7, 24.6], [56.2, 26.0], [55.6, 26.3], [55.0, 26.7], [54.5, 26.2], [53.9, 26.5], [53.4, 26.0], [52.8, 26.3], [52.3, 26.6], [51.8, 25.6], [51.2, 25.7], [50.7, 25.9], [50.2, 25.6], [49.9, 25.4]]
occ = west(F15, lon(17, 27)); so = (lat(0, 51.45) & lon(19.7)) | P((19.5, 50.7))
R('DEU', 1915, 1918, occ & ~so, only=RU); R('AUT', 1915, 1918, occ & so, only=RU)
R('RUS', 1915, 1917, P((25.6, 49.6), (25.9, 49.1), (26.2, 48.6)), only=AU)                     # Tarnopol, east of the Strypa
bru = P((24.9, 50.7), (25.7, 50.7), (25.2, 50.2), (25.4, 51.2)); R('RUS', 1916, 1918, bru & c('UKR'), only=['AUT', 'DEU'])      # Brusilov: Lutsk and Dubno,
R('RUS', 1916, 1917, P((25.1, 49.1), (25.5, 48.6), (24.7, 48.6), (25.9, 48.3), (25.0, 48.1), (25.3, 47.6), (26.1, 47.6)), only=AU)   # Stanislau, Kolomea and Bukovina
R('DEU', 1917, 1918, P((24.3, 56.9), (22.6, 58.5)), only=RU)                                   # Riga and the islands
# Romania: Wallachia under the Germans, the Dobruja under the Bulgarians
wal = u('RO-MH', 'RO-GJ', 'RO-DJ', 'RO-OT', 'RO-VL', 'RO-AG', 'RO-TR', 'RO-DB', 'RO-IF', 'RO-PH', 'RO-IL', 'RO-BZ'); RO = ['Romania']
R('DEU', 1916, 1918, wal, only=RO); R('DEU', 1917, 1918, u('RO-BR') | P((27.3, 45.6)), only=RO); R('Bulgaria', 1916, 1918, u('RO-CT', 'RO-TL', 'BG-08', 'BG-19'), only=RO)
# Serbia between Austria and Bulgaria; Montenegro, Albania, eastern Macedonia
SB = ['Serbia']; bg = P((21.7, 44.1), (22.4, 44.1), (22.0, 43.6), (21.6, 43.1), (22.3, 43.1), (21.9, 42.7), (21.2, 42.7), (20.8, 42.2)) | c('MKD')
R('Bulgaria', 1915, 1918, bg, only=SB); R('AUT', 1915, 1918, c('SRB', 'KOS', 'MNE'), only=SB); R('AUT', 1916, 1918, c('MNE', 'SRB'), only=['Montenegro'])
R('AUT', 1916, 1918, c('ALB') & lat(40.6), only=['Albania']); R('ITA', 1916, 1920, u('AL-05'), only=['Albania']); R('FRA', 1916, 1920, P((20.7, 40.3)), only=['Albania'])   # Vlora; Korca
R('Bulgaria', 1916, 1918, P((23.6, 41.2), (24.3, 41.2), (24.0, 40.8)), only=['Greece'])
# Italy after Caporetto; the Russians in Armenia and Pontus
R('AUT', 1917, 1918, u('IT-BL'), only=['ITA'])
R('RUS', 1915, 1918, u('TR-04') | (u('TR-65') & lat(38.2)), only=['TUR'])
R('RUS', 1916, 1918, u('TR-61', 'TR-29', 'TR-69', 'TR-25') | P((39.6, 39.8), (40.3, 39.8), (41.3, 39.3)), only=['TUR'])
# the end of 1918: Alsace and Lorraine French again, Fiume and Lemberg between their neighbours, the Saar under the League
R('FRA', 1918, 1919, u('FR-57', 'FR-67', 'FR-68'), only=['DEU'])
R('West Ukraine', 1918, 1919, u('UA-46', 'UA-26', 'UA-61'), only=AU); R('POL', 1918, 1919, city('Lviv')); R('ITA', 1918, 1920, city('Rijeka'), only=AU)
sar = hx((6.99, 49.24)); R('Saar', 1920, 1935, sar); R('Saar', 1947, 1957, sar)
# ===== Russia 1918-22: the armies of the Whites, the republic of the Far East, the Japanese on Sakhalin
W = 'Russian State'; ru = c('RUS')
R(W, 1918, 1919, (ru & (lon(56.2) | lon(-181, -100))) | (c('KAZ') & lat(48.5) & lon(54)) | c('TKM'), only=RU); R(W, 1919, 1920, ru & (lon(92.5) | lon(-181, -100)), only=RU)
R(W, 1918, 1920, u('RU-ARK', 'RU-MUR') & lat(62.5), only=RU)
don = u('RU-ROS', 'RU-KDA', 'RU-AD', 'RU-STA', 'RU-KC'); R(W, 1918, 1919, don | (u('RU-VGG') & lat(49.0) & lon(0, 43.6)), only=RU)
R(W, 1919, 1920, don | u('RU-KB', 'RU-SE', 'RU-CE', 'RU-IN', 'RU-DA', 'RU-KL') | box(32.4, 44.2, 36.7, 46.2) & ~ru, only=RU + ['Ukraine']); R(W, 1918, 1920, u('UA-43'), only=RU + ['Ukraine'])   # the Crimea
fer = u('RU-BU', 'RU-ZAB', 'RU-AMU', 'RU-PRI', 'RU-YEV') | (u('RU-KHA') & lat(0, 56)); R('Far Eastern Republic', 1920, 1922, fer, only=RU)
R(W, 1921, 1922, u('RU-PRI') & lat(0, 45.5), only=['Far Eastern Republic']); R('JPN', 1920, 1925, u('RU-SAK') & lat(49.9), only=['RUS', 'SOV'])
# ===== Spain 1936-39: the zone of the Nationalists
N = 'Nationalist Spain'; ES = ['ESP']; es = c('ESP')
n36 = u('ES-C', 'ES-LU', 'ES-PO', 'ES-OR', 'ES-LE', 'ES-ZA', 'ES-VA', 'ES-P', 'ES-BU', 'ES-LO', 'ES-SO', 'ES-SG', 'ES-AV', 'ES-SA', 'ES-CC', 'ES-NA', 'ES-VI', 'ES-SS', 'ES-SE', 'ES-CA', 'ES-H', 'ES-PM') | (u('ES-Z') & lon(-9, -0.3)) \
    | (u('ES-BA') & lon(-9, -5.8)) | P((-6.8, 43.1), (-0.6, 42.7), (-0.2, 42.2), (-1.2, 40.7), (-1.5, 40.3), (-4.7, 39.8), (-3.9, 39.8), (-4.0, 40.7), (-4.3, 40.3), (-3.0, 41.2), (-5.2, 37.9), (-4.8, 37.5), (-4.1, 37.5), (-3.7, 37.0), (-3.4, 37.5), (-5.1, 37.0), (-4.4, 37.0)) | ~es
n37 = n36 | u('ES-O', 'ES-S', 'ES-BI', 'ES-MA')
n38 = n37 | u('ES-Z', 'ES-HU', 'ES-TE', 'ES-CS', 'ES-BA') | P((0.3, 40.7), (0.9, 42.7), (0.9, 41.7))
for y, m in ((1936, n36), (1937, n37), (1938, n38)): R(N, y, y + 1, m, only=ES)
# ===== Kuwait, a province of Iraq from August 1990 to February 1991
R('Iraq', 1990, 1991, c('KWT'))
# ===== Ukraine: the Crimea and the Donbas lines of 2014; what Russia held at the end of 2022, of 2025 (Pokrovsk) and of 2026 (Huliaipole), after the maps of DeepState
OC = 'Russian-occupied Ukraine'; UK = ['Ukraine']; crimea = (ISO == 'UA-43') | (UN == 'Crimea')
R(OC, 2014, Y1 + 1, crimea | P((37.8, 48.0), (38.6, 48.1), (38.1, 47.6), (39.4, 48.1), (39.1, 48.6)), only=UK)
R(OC, 2022, Y1 + 1, u('UA-09') | P((37.4, 47.6), (37.7, 47.1), (34.7, 47.1), (35.4, 47.1), (36.2, 47.1), (36.9, 47.1), (34.9, 46.6), (35.7, 46.6), (33.4, 46.6), (34.2, 46.6), (31.9, 46.5), (34.5, 46.1)), only=UK)
R(OC, 2025, Y1 + 1, P((37.1, 48.1)), only=UK); R(OC, 2026, Y1 + 1, P((36.6, 47.6)), only=UK)
