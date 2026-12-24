# The Americas. Until a crown or a republic really held or was granted the land, the map names the nations who lived there; from 1783 on it
# follows the treaty lines between the powers.
from lib import *
AMER = c('USA', 'CAN', 'MEX', 'GTM', 'BLZ', 'HND', 'SLV', 'NIC', 'CRI', 'PAN', 'CUB', 'HTI', 'DOM', 'PRI', 'JAM', 'BHS', 'BRB', 'TTO', 'GUY', 'SUR', 'VEN', 'COL', 'ECU', 'PER', 'BOL', 'CHL', 'ARG', 'PRY', 'URY', 'BRA', 'FLK') | u('FR-GF')
us, ca = c('USA'), c('CAN')
S = lambda *a: u(*['US-' + q for q in a]); CA_ = lambda *a: u(*['CA-' + q for q in a])
# ---- first the peoples, from the source's own map of 1700 where it names them, else from the anchors
SKIP = {'ESP', 'FRA', 'GBR', 'NLD', 'PRT', 'DNK', 'Belize', 'Essequibo', 'Surinam', 'Cayenne', 'Bahamas', 'Jicarilla', 'Lipan', 'Mescalero', "T'atsaot'ine", 'Tancalba', 'Kawahsu', 'Maiou', 'Subarctic forest hunter-gatherers',
        'Amazon hunter-gatherers', 'Savanna hunter-gatherers', 'Pampas cultures', 'Andean hunter-gatherers', 'Patagonian shellfish and marine mammal hunters', 'Polynesians', 'Eyaq', 'Suspiaq', 'Naskapi Innu', 'Montagnais Innu', 'Comanche'}
REN = {'Obiwa': 'Ojibwe', 'Winebago': 'Ho-Chunk', 'Menomini': 'Menominee', 'Chtimacha': 'Chitimacha', 'Teton': 'Lakota', 'Santee': 'Dakota', 'Yankontai': 'Yanktonai', 'Assiniboin': 'Assiniboine', 'Shoshoni': 'Shoshone', 'Nez Perce': 'Nez Perce', "Yup'ik & Cup'ik": "Yup'ik", 'Athabascan': 'Dene', 'Tenimo': 'Tenino', 'Oto': 'Otoe'}
for y0 in (1715, 1700):
    k = OLDY.index(y0)
    for p in np.unique(OLDPOL[k]):
        if p < 0 or OLDN[p] in SKIP: continue
        w = (OLDPOL[k] == p) & (us | ca)
        if w.any(): R(REN.get(OLDN[p], OLDN[p]), 1700, 1900, w)
hole = (us | ca) & (Q[0] < 0)
V(hole, [(lo, la, f'{q} 1700') for q, lo, la in (
    ('Choctaw', -89.0, 32.4), ('Chickasaw', -88.6, 34.5), ('Muscogee', -85.6, 32.6), ('Muscogee', -84.0, 31.6), ('Cherokee', -84.4, 35.2), ('Tuscarora', -77.6, 35.7), ('Shawnee', -84.0, 38.5), ('Lenape', -75.6, 41.0), ('Seneca', -78.5, 41.6), ('Wyandot', -82.8, 41.2), ('Odawa', -84.8, 44.8), ('Odawa', -82.5, 45.8),
    ('Ojibwe', -90.5, 47.2), ('Ojibwe', -88.0, 49.0), ('Ojibwe', -94.0, 48.0), ('Meskwaki', -89.0, 44.2), ('Dakota', -94.0, 45.5), ('Abenaki', -70.8, 45.2), ('Abenaki', -72.5, 44.0), ('Algonquin', -77.0, 46.3), ('Algonquin', -79.0, 47.5), ('Mississauga', -80.0, 44.2), ('Mississauga', -81.8, 43.2),
    ('Cree', -86.0, 52.0), ('Cree', -96.0, 54.0), ('Cree', -105.0, 54.5), ('Cree', -76.0, 51.5), ('Cree', -112.0, 56.0), ('Innu', -68.0, 52.0), ('Innu', -72.0, 49.5), ('Innu', -62.0, 51.5), ('Innu', -66.0, 55.0), ('Beothuk', -56.0, 48.8), ("Mi'kmaq", -65.0, 46.5),
    ('Inuit', -73.0, 60.5), ('Inuit', -61.0, 57.0), ('Inuit', -92.0, 63.5), ('Inuit', -72.0, 68.0), ('Inuit', -85.0, 72.0), ('Inuit', -100.0, 68.0), ('Inuit', -115.0, 70.0), ('Inuit', -80.0, 78.0), ('Inuit', -95.0, 76.0), ('Inuvialuit', -128.0, 70.0),
    ('Chipewyan', -104.0, 60.0), ('Chipewyan', -98.0, 60.5), ('Dene', -115.0, 62.5), ('Dene', -122.0, 61.0), ('Dene', -110.0, 63.0), ('Dane-zaa', -121.0, 56.5), ("Gwich'in", -135.0, 67.0), ('Tutchone', -137.0, 62.5), ('Kaska', -129.0, 60.0), ('Tahltan', -131.0, 58.0),
    ('Blackfoot', -112.0, 50.0), ('Blackfoot', -114.2, 51.1), ('Blackfoot', -113.0, 52.5), ('Ktunaxa', -115.8, 49.8), ('Interior Salish', -120.5, 50.6), ('Dakelh', -124.0, 53.8), ('Haida', -132.2, 53.4), ('Tlingit', -134.5, 57.6), ('Tlingit', -139.0, 59.8), ('Tsimshian', -129.2, 54.8), ('Heiltsuk', -127.6, 52.2), ("Kwakwaka'wakw", -127.0, 50.7), ('Nuu-chah-nulth', -125.8, 49.3), ('Coast Salish', -122.8, 48.6),
    ('Chinook', -123.4, 46.1), ('Colville', -118.5, 48.4), ('Klamath', -121.8, 42.6), ('Yurok', -123.6, 41.2), ('Wintu', -122.4, 40.4), ('Maidu', -121.0, 39.8), ('Ohlone', -121.8, 37.0), ('Chumash', -120.0, 34.7), ('Tongva', -118.0, 34.0), ('Kumeyaay', -116.6, 33.0), ('Mojave', -114.8, 35.0), ('Quechan', -114.4, 32.9), ("O'odham", -112.2, 32.4),
    ('Hopi', -110.4, 35.9), ('Navajo', -109.0, 36.4), ('Navajo', -108.0, 35.6), ('Apache', -109.6, 33.6), ('Apache', -107.5, 33.0), ('Apache', -105.2, 33.2), ('Apache', -103.5, 31.0), ('Apache', -100.5, 30.0), ('Apache', -104.0, 36.3), ('Apache', -101.5, 33.8), ('Karankawa', -96.5, 28.7), ('Coahuiltecan', -98.5, 28.0), ('Caddo', -94.6, 32.6), ('Quapaw', -91.6, 34.6), ('Osage', -93.0, 37.5), ('Illinois', -89.5, 39.8), ('Miami', -86.0, 40.6), ('Kickapoo', -88.4, 41.2),
    ('Timucua', -82.0, 30.0), ('Calusa', -81.6, 26.8), ('Apalachee', -84.4, 30.4), ('Mobile', -88.0, 31.0), ('Biloxi', -89.2, 30.8), ('Atakapa', -93.0, 30.4), ('Arapaho', -104.5, 40.5), ('Ute', -107.5, 39.0), ('Goshute', -113.5, 40.2), ('Shoshone', -112.0, 42.5), ('Crow', -107.5, 45.5), ('Mandan', -101.2, 47.2), ('Hidatsa', -102.0, 47.6), ('Bitterroot Salish', -113.8, 47.2),
    ('Powhatan', -77.0, 37.3), ('Monacan', -79.5, 37.7), ('Dena\'ina', -151.5, 61.0), ('Ahtna', -145.0, 62.5), ('Tanana', -149.5, 64.5), ('Koyukon', -156.0, 65.0), ('Alutiiq', -153.5, 57.8), ('Unangan', -167.0, 53.7), ('Unangan', -176.0, 52.0), ('Eyak', -145.0, 60.6), ('Inupiat', -160.0, 69.5), ('Hawaiian chiefdoms', -157.5, 20.8), ('Lakota', -103.0, 43.8), ('Plains Apache', -100.5, 37.8), ('Pawnee', -98.5, 41.0))])
C_ = us & box(-105.5, 30.0, -97.5, 37.5) & np.isin(Q[0], [nm('Apache'), nm('Plains Apache')])
R('Comanche', 1720, 1900, C_)                                                                                         # the Comanche take the southern plains
# where peoples moved in those eighty years: who was where, and when
was = lambda *q: (us | ca) & np.isin(Q[0], [nm(x) for x in q])
T(was('Fox'), 'Meskwaki 1700'); T(was('Flathead'), 'Bitterroot Salish 1700'); T(was('Seneca'), 'Iroquois 1700'); T(was("Mi'kma'ki"), "Mi'kmaq 1700"); T(was('Inupiaq'), 'Inupiat 1700')
e_ = was('Erie'); T(e_ & lon(-181, -81.3), 'Iroquois 1700|Wyandot 1738'); T(e_ & lon(-81.3), 'Iroquois 1700|Lenape 1740')   # the Erie were destroyed in 1656; the Ohio country filled again from the 1730s
T(was('Timucua'), 'Timucua 1700|Muscogee 1706'); T(was('Apalachee'), 'Apalachee 1700|Muscogee 1704'); T(was('Yuchi'), 'Yuchi 1700|Cherokee 1714'); T(was('Monacan') & lon(-181, -80.3) & lat(37.0), 'Shawnee 1700'); T((was('Monacan') & lon(-181, -80.0) & lat(0, 37.0)) | (was('Tuscarora') & lon(-181, -79.0)), 'Catawba 1700'); T(city('Columbia'), 'Catawba 1700')
T(was('Wyandot') & lat(0, 41.9), 'Iroquois 1700|Wyandot 1738'); T(city('Memphis'), 'Chickasaw 1700'); T(city('Bakersfield'), 'Yokuts 1700'); T(city('Baton Rouge'), 'Houma 1700'); T(city('Jackson'), 'Choctaw 1700'); T(city('Anchorage'), "Dena'ina 1700")
T(was('Illinois') & lat(38.8), 'Illinois 1700|Kickapoo 1769'); T(was('Illinois') & lat(41.0), 'Illinois 1700|Potawatomi 1769')
k_, l_, a_, c_ = was('Kiowa'), was('Lakota'), was('Arapaho'), was('Cheyenne')
T(k_, 'Apache 1700|Comanche 1730'); T(a_, 'Apache 1700|Comanche 1730|Arapaho 1760'); T(c_, 'Kiowa 1700|Cheyenne 1760')
T(l_ & lon(-102.0), 'Arikara 1700|Lakota 1760'); T(l_ & lon(-181, -102.0), 'Kiowa 1700|Cheyenne 1760|Lakota 1776')
T(us & box(-102.6, 46.6, -100.4, 48.0), 'Mandan and Hidatsa 1700'); T(us & box(-98.6, 46.0, -97.0, 47.2), 'Cheyenne 1700|Yanktonai 1740')
T((us | ca) & lon(100), 'Unangan 1700|RUS 1747|USA 1867')                                                               # Attu, beyond the date line
T(S('HI'), 'Hawaiian chiefdoms 1700|Kingdom of Hawaii 1795|USA 1898')
# ---- the French, the English and the Spaniards to 1763
front = lambda *p: us & lon(-83.4) & (PX > np.interp(PY, [q[0] for q in p], [q[1] for q in p])) & (PY < 45.1) & ~S('ME', 'VT', 'NH', 'FL')   # settled land east of a line of (latitude, longitude)
f1700 = front((31.9, -80.9), (33, -80.3), (34, -79.0), (35, -77.2), (36, -77.1), (37, -77.6), (38, -77.6), (39, -77.1), (40, -75.8), (41, -74.3), (42, -74.1), (42.95, -74.1), (43.1, -71.4), (45, -70.0))
f1732 = front((31.9, -81.4), (33, -81.3), (34, -80.7), (35, -79.2), (36, -78.7), (37, -79.0), (38, -78.5), (39, -78.0), (40.4, -77.1), (41, -75.2), (42, -74.7), (43, -74.4), (43.4, -72.4), (45, -72.0))
f1755 = front((30.7, -82.1), (32, -82.3), (34, -82.5), (35, -82.3), (36, -81.7), (37, -81.0), (38, -79.9), (39, -79.3), (40.2, -78.7), (41, -77.2), (41.7, -75.7), (43, -75.3), (44, -74.3), (45, -73.5))   # the Proclamation Line
ohio68 = S('WV') | (S('PA') & (lat(0, 41.0) | (lat(0, 41.5) & lon(-79.0))))                                                       # the land bought at Fort Stanwix in 1768
R('GBR', 1700, 1776, f1700 & lat(31.9)); R('GBR', 1732, 1776, f1732 & lat(31.4)); R('GBR', 1755, 1776, f1755 & lat(30.75)); R('GBR', 1768, 1776, ohio68)
R('GBR', 1700, 1776, S('NH') & lat(0, 43.7)); R('GBR', 1713, 1776, S('ME') & lat(0, 44.2) & lon(-181, -69.4)); R('GBR', 1763, 1776, S('ME'))
R('FRA', 1754, 1758, city('Pittsburgh')); R('GBR', 1758, 1776, city('Pittsburgh'))
R('GBR', 1763, 1776, S('VT', 'NH') | (S('NY') & lon(-75.2)))
fl = S('FL'); R('ESP', 1700, 1763, fl); R('GBR', 1763, 1783, fl); R('ESP', 1783, 1821, fl); R('USA', 1821, 2099, fl)
gulf = (S('LA') & lat(0, 33.1)) | (S('MS') & (lon(-181, -90.3) | lat(0, 31.0))) | (S('AL') & lat(0, 31.6) & lon(-181, -87.3)) | (S('AR') & lon(-91.8) & lat(0, 34.4))
R('FRA', 1702, 1763, (S('AL') & lat(0, 31.6) & lon(-181, -87.3)) | (S('MS') & lat(0, 31.0))); R('FRA', 1718, 1763, gulf)
stl = u('US-MO', 'US-IL') & box(-91.0, 37.6, -89.4, 39.2); R('FRA', 1703, 1763, stl & S('IL')); R('FRA', 1735, 1763, stl & S('MO'))
R('FRA', 1701, 1760, city('Detroit', r=0)); R('GBR', 1760, 1796, city('Detroit', r=0))
nf = ca & poly((-77.0, 43.9), (-74.9, 44.9), (-71.0, 45.0), (-69.4, 46.6), (-66.0, 47.9), (-64.0, 48.6), (-64.4, 49.4), (-67.5, 49.8), (-70.5, 48.6), (-72.0, 47.6), (-74.2, 46.6), (-75.0, 45.9), (-75.2, 45.2), (-77.0, 44.5))
R('FRA', 1700, 1763, nf); R('GBR', 1760, 1867, nf)
R('FRA', 1700, 1713, CA_('NS')); R('GBR', 1713, 1867, CA_('NS')); R('FRA', 1713, 1758, CA_('NS') & lon(-61.5)); R('FRA', 1720, 1758, CA_('PE')); R('GBR', 1758, 1873, CA_('PE'))
nfld = CA_('NL') & lat(0, 51.8) & lon(-59.7); R('GBR', 1700, 1949, nfld); R('FRA', 1700, 1713, nfld & lat(0, 47.6) & lon(-181, -53.6)); R('FRA', 1700, 1713, nfld & lon(-181, -57.5))
R('GBR', 1763, 1949, CA_('NL') & ~nfld)
bay = ca & ((lat(51.0, 57.6) & lon(-95.0, -78.3) & (CA_('ON') | CA_('MB'))) | (CA_('QC') & lat(50.8, 53.0) & lon(-181, -76.8))) & (lat(52.6) | lon(-84.0)) 
R('FRA', 1700, 1713, bay & CA_('MB')); R('GBR', 1713, 1870, bay); R('GBR', 1700, 1713, bay & ~CA_('MB') & lat(0, 53.5))
# ---- British North America and Canada
R('GBR', 1717, 1870, ca & box(-95.5, 58.0, -93.0, 59.3))                                                             # Prince of Wales Fort, Churchill
def dom(w, a, b): R('GBR', a, b, w); R('CAN', b, 2099, w)
dom(CA_('NB'), 1763, 1867); dom(CA_('NS'), 1758, 1867); dom(CA_('PE'), 1758, 1873)
dom(CA_('QC') & lat(0, 52.0), 1763, 1867); dom(CA_('ON') & lat(0, 48.6) & lon(-85.0), 1783, 1867); dom(CA_('QC') & lat(52.0), 1783, 1870); dom(CA_('ON') & ~(lat(0, 48.6) & lon(-85.0)), 1783, 1870)
dom(nf & CA_('ON', 'QC'), 1760, 1867)
dom(CA_('MB', 'SK') | (CA_('AB') & lat(0, 55.0)), 1783, 1870); dom(CA_('AB') & lat(55.0), 1788, 1870)
dom(CA_('NT') & lat(0, 68.0), 1821, 1870); dom(CA_('NT') & lat(68.0), 1850, 1870); dom(CA_('YT'), 1848, 1870)
dom(CA_('NU') & lat(0, 68.5) & lon(-181, -82.0), 1821, 1870); dom(CA_('NU') & ~(lat(0, 68.5) & lon(-181, -82.0)), 1880, 1880)
dom(CA_('NU') & lat(0, 60.0), 1783, 1870)
bc = CA_('BC'); ORE = 'Oregon Country'
dom(bc & lat(54.5), 1821, 1871); R(ORE, 1818, 1846, bc & lat(0, 54.5)); dom(bc & lat(0, 54.5), 1846, 1871)
R('GBR', 1763, 1949, CA_('NL')); R('CAN', 1949, 2099, CA_('NL')); R('FRA', 1700, 1713, nfld & lat(0, 47.6) & lon(-181, -53.6)); R('FRA', 1700, 1713, nfld & lon(-181, -57.5))
# ---- the United States: the seaboard of 1776, the treaty of 1783, then westward
R('USA', 1776, 2099, (f1755 & lat(30.75)) | ohio68 | (S('KY') & box(-86.0, 37.0, -83.3, 39.0))); R('USA', 1776, 2099, S('ME', 'VT', 'NH') | (S('NY') & lon(-75.2)))
east = S('NY', 'PA', 'WV', 'VA', 'NC', 'SC', 'GA', 'KY', 'TN', 'OH', 'IN', 'IL', 'MI', 'WI', 'AL', 'MS', 'MD', 'NJ', 'CT', 'RI', 'MA', 'DE') | (S('MN') & lon(-93.3) & lat(0, 46.8)) | (S('MN') & lon(-92.6))
R('USA', 1783, 2099, east & ~city('Detroit') & ~(S('MS', 'AL') & lat(0, 32.45))); R('USA', 1796, 2099, city('Detroit', r=0))
wf = (S('MS', 'AL') & lat(0, 31.0)) | (S('LA') & lat(30.2, 31.0) & lon(-91.2)); yz = S('MS', 'AL') & lat(31.0, 32.45)
R('GBR', 1763, 1781, wf | (S('MS') & yz & lon(-181, -90.7)) | (S('AL') & lat(0, 31.6) & lon(-181, -87.3))); R('ESP', 1781, 1813, wf); R('USA', 1813, 2099, wf); R('ESP', 1781, 1798, yz & S('MS') & lon(-181, -90.7)); R('USA', 1798, 2099, yz)
R('USA', 1810, 2099, S('LA') & lat(30.2, 31.0) & lon(-91.2))
no = S('LA') & lat(0, 30.6) & lon(-90.9); lou = S('LA', 'AR', 'MO', 'IA', 'KS', 'NE', 'SD', 'ND', 'WY', 'MT', 'OK', 'CO', 'MN')
north49 = S('ND', 'MN') & lat(47.0) & lon(-98.6) & ~(S('MN') & lon(-92.6))                                            # the Red River of the North, British until 1818
ncl = lou & ~(east | wf) & ~(S('CO') & (lon(-181, -106.0) | lat(0, 38.2))) & ~(S('WY') & lon(-181, -108.9) & lat(0, 42.2)) & ~(S('OK') & lon(-181, -100.0)) & ~(S('MT') & lon(-181, -113.6)) & ~(S('WY') & lon(-181, -110.4)) & ~(S('KS') & lon(-181, -100.0) & lat(0, 38.0))
R('ESP', 1763, 1800, (S('LA') & lat(0, 33.1) & ~wf) | stl & S('MO') | (S('AR') & lon(-91.8) & lat(0, 34.4))); R('ESP', 1783, 1800, ncl); R('FRA', 1800, 1803, ncl); R('USA', 1803, 2099, ncl)
R('GBR', 1783, 1818, north49); R('USA', 1818, 2099, north49)
sab = S('LA') & lon(-181, -93.2) & lat(0, 31.6); R('ESP', 1700, 1819, sab & ~city('New Orleans')); R('USA', 1819, 2099, sab)
# Spain's north, Mexico's north, Texas
nm_ = S('NM') & box(-107.4, 31.7, -104.8, 36.8); tx = S('TX'); R('ESP', 1700, 1821, nm_); R('ESP', 1718, 1821, tx & box(-99.6, 27.8, -96.4, 30.4)); R('ESP', 1716, 1821, tx & lon(-95.6) & lat(30.8, 32.4)); R('ESP', 1700, 1821, tx & lat(0, 32.0) & lon(-181, -105.4)); R('ESP', 1749, 1821, tx & lat(0, 27.8))
R('ESP', 1775, 1821, S('AZ') & lat(31.0, 32.6) & lon(-111.8)); R('ESP', 1769, 1821, S('CA') & (PX < np.interp(PY, [32.4, 34.2, 35.5, 37.0, 38.4], [-116.4, -117.6, -119.8, -121.3, -122.2])) & lat(0, 38.5))
span = (S('CA', 'NV', 'UT', 'AZ', 'NM', 'TX', 'CO', 'WY', 'OK', 'KS') & ~ncl)
R('ESP', 1783, 1821, span); R('MEX', 1821, 1848, span & ~tx); R('USA', 1848, 2099, span & ~tx)
R('MEX', 1821, 1836, tx); R('MEX', 1836, 1848, tx & lon(-181, -104.6) & lat(0, 32.2)); TXR = tx & ~(lon(-181, -104.6) & lat(0, 32.2)); R('Republic of Texas', 1836, 1846, TXR); R('USA', 1846, 2099, TXR); R('USA', 1848, 2099, tx)
R('MEX', 1848, 1854, (S('AZ') & lat(0, 32.9)) | (S('NM') & lat(0, 32.3) & lon(-181, -107.0))); R('USA', 1819, 2099, S('OK') & lon(-181, -100.0) & lat(0, 36.4) & ~span)
R('USA', 1803, 2099, S('OK') & ~span)
pnw = S('OR', 'WA', 'ID') | (S('MT') & lon(-181, -113.6)) | (S('WY') & lon(-181, -110.4) & lat(42.2)); R(ORE, 1818, 1846, pnw); R('USA', 1846, 2099, pnw)
# Alaska
ak = S('AK'); R('RUS', 1825, 1867, ak); R('RUS', 1784, 1867, ak & lat(0, 58.8) & lon(-181, -150.0)); R('RUS', 1799, 1867, ak & lat(0, 60.9) & lon(-150.0)); R('RUS', 1819, 1867, ak & lat(0, 62.0) & lon(-181, -155.0)); R('USA', 1867, 2099, ak)
# ---- Mexico, Central America
mx = c('MEX'); T(mx, 'ESP 1700|MEX 1821')
T(u('MX-ROO') & lat(18.0, 21.0), 'ESP 1700|MEX 1821|Chan Santa Cruz 1850|MEX 1901')
R('Republic of Yucatán', 1841, 1848, u('MX-YUC', 'MX-CAM', 'MX-ROO'))
FR = 'ESP 1700|MEX 1822|Federal Republic of Central America 1823|'
T(c('GTM'), FR + 'Guatemala 1839'); T(c('SLV'), FR + 'El Salvador 1839'); T(c('HND'), FR + 'Honduras 1838'); T(c('NIC'), FR + 'Nicaragua 1838'); T(c('CRI'), FR + 'Costa Rica 1838')
T(u('NI-AN', 'NI-AS'), 'Miskito Kingdom 1700|Nicaragua 1860'); T(u('HN-GD'), 'Miskito Kingdom 1700|Honduras 1860')
T(c('BLZ'), 'Maya 1700|GBR 1763|Belize 1981'); T(c('PAN'), 'ESP 1700|COL 1821|Panama 1903')
# ---- the islands
T(c('CUB'), 'ESP 1700|USA 1898|Cuba 1902'); T(c('PRI'), 'ESP 1700|USA 1898'); T(c('HTI'), 'FRA 1700|Haiti 1804')
T(c('DOM'), 'ESP 1700|FRA 1795|ESP 1809|Haiti 1822|Dominican Republic 1844|ESP 1861|Dominican Republic 1865')
T(c('JAM'), 'GBR 1700|Jamaica 1962'); T(c('BHS'), 'GBR 1700|Bahamas 1973'); T(c('BRB'), 'GBR 1700|Barbados 1966'); T(c('TTO'), 'ESP 1700|GBR 1797|Trinidad and Tobago 1962')
# ---- South America: the peoples of the interior
sa = c('GUY', 'SUR', 'VEN', 'COL', 'ECU', 'PER', 'BOL', 'CHL', 'ARG', 'PRY', 'URY', 'BRA') | u('FR-GF')
V(sa, [(lo, la, f'{q} 1700') for q, lo, la in (
    ('Amazonian peoples', -62.0, -4.0), ('Amazonian peoples', -70.0, -6.0), ('Amazonian peoples', -56.0, -6.0), ('Amazonian peoples', -66.0, 0.0), ('Amazonian peoples', -72.0, -1.0), ('Amazonian peoples', -60.0, -10.0), ('Amazonian peoples', -68.0, -11.0), ('Amazonian peoples', -74.0, -7.0), ('Amazonian peoples', -56.0, 1.0),
    ('Carib and Arawak', -61.0, 6.0), ('Carib and Arawak', -56.0, 4.0), ('Carib and Arawak', -65.0, 5.5), ('Carib and Arawak', -69.0, 5.0), ('Carib and Arawak', -52.5, 2.5), ('Guahibo', -71.0, 4.5), ('Shuar', -77.8, -2.8), ('Wayuu', -72.0, 11.8),
    ('Gê peoples', -48.0, -8.0), ('Gê peoples', -47.0, -14.0), ('Gê peoples', -52.0, -13.0), ('Gê peoples', -43.0, -10.0), ('Gê peoples', -51.0, -19.0), ('Gê peoples', -43.5, -16.5), ('Gê peoples', -44.0, -5.0), ('Kaingang', -52.0, -25.5), ('Bororo', -55.5, -16.0), ('Guaraní', -55.0, -23.0), ('Guaraní', -54.5, -28.5), ('Charrúa', -56.0, -32.0), ('Aimoré', -41.5, -18.5),
    ('Chaco peoples', -61.0, -22.0), ('Chaco peoples', -60.0, -26.0), ('Chiquitano', -61.0, -17.0), ('Moxos', -65.0, -14.5), ('Chiriguano', -63.5, -19.8), ('Mapuche', -72.3, -38.6), ('Mapuche', -70.0, -38.5), ('Pampas peoples', -64.0, -36.5), ('Pampas peoples', -60.5, -37.5), ('Tehuelche', -68.0, -42.0), ('Tehuelche', -69.0, -46.0), ('Tehuelche', -70.0, -50.0), ('Selkʼnam', -68.5, -54.0), ('Kawésqar and Yaghan', -73.5, -48.0), ('Kawésqar and Yaghan', -73.0, -52.5), ('Kawésqar and Yaghan', -69.0, -55.3),
    ('Andean peoples', -76.0, 4.0), ('Andean peoples', -72.0, -14.0), ('Andean peoples', -66.0, -19.0), ('Andean peoples', -66.0, -26.0), ('Andean peoples', -70.5, -31.0), ('Andean peoples', -79.0, -5.0), ('Andean peoples', -78.5, -1.0), ('Andean peoples', -66.0, 9.5), ('Tupi', -39.0, -13.0), ('Tupi', -36.5, -8.5), ('Tupi', -46.5, -23.5), ('Tupi', -41.0, -21.5))])
natives(sa)
def spanish(w, y, line): T(w, line) if y == 1700 else T(w, f'~ 1700|ESP {y}|' + line.split('|', 1)[1])
# Colombia, Venezuela, Ecuador
COLN = 'ESP 1700|COL 1819'; vc = c('COL')
T(vc, COLN); spanish(u('CO-AMA', 'CO-CAQ', 'CO-GUA', 'CO-GUV', 'CO-MET', 'CO-PUT', 'CO-VAU', 'CO-VID', 'CO-CAS', 'CO-ARA'), 1777, COLN); T(u('CO-LAG') & lat(11.3), '~ 1700|COL 1830')
VENZ = 'ESP 1700|COL 1821|VEN 1830'; T(c('VEN'), VENZ); spanish(u('VE-F', 'VE-Z', 'VE-Y') | (u('VE-C') & lon(-69.0)), 1764, VENZ)
T(c('ECU'), 'ESP 1700|COL 1822|ECU 1830'); spanish(u('EC-D', 'EC-S', 'EC-U', 'EC-Y', 'EC-Z', 'EC-N'), 1777, 'ESP 1700|COL 1822|ECU 1830'); T(u('EC-W'), '- 1700|ECU 1832')
# Peru, Bolivia, Chile
T(c('PER'), 'ESP 1700|PER 1821'); T(u('PE-AYA', 'PE-APU', 'PE-CUS', 'PE-PUN', 'PE-JUN', 'PE-HUV', 'PE-ARE', 'PE-MOQ', 'PE-TAC', 'PE-PAS', 'PE-HUC'), 'ESP 1700|PER 1824'); spanish(u('PE-LOR', 'PE-UCA', 'PE-MDD', 'PE-SAM'), 1777, 'ESP 1700|PER 1824')
T(u('PE-TAC'), 'ESP 1700|PER 1824|CHL 1880|PER 1929')
T(c('BOL'), 'ESP 1700|BOL 1825'); spanish(u('BO-N', 'BO-B') | (u('BO-S') & (lat(0, 0) | lat(-16.0) | lat(-91, -19.0))), 1777, 'ESP 1700|BOL 1825'); T(u('BO-B') & lon(-181, -64.0), 'ESP 1700|BOL 1825')
cl = c('CHL')
T(cl, 'ESP 1700|CHL 1818'); T(u('CL-AN'), 'ESP 1700|BOL 1825|CHL 1879'); T(u('CL-TA', 'CL-AP'), 'ESP 1700|PER 1824|CHL 1880')
T(u('CL-AR') | (u('CL-BI') & lat(-91, -37.4)), '~ 1700|CHL 1883'); T(u('CL-LR'), 'ESP 1700|CHL 1820'); T(u('CL-LL'), 'ESP 1700|CHL 1826'); T(u('CL-AI'), '~ 1700|CHL 1881'); T(u('CL-MA'), '~ 1700|CHL 1881'); T(city('Punta Arenas', r=1) & u('CL-MA'), '~ 1700|CHL 1843')
# the Plata
ar = c('ARG'); A = 'ESP 1700|ARG 1810'
T(ar, A); T(u('AR-H', 'AR-P'), '~ 1700|ARG 1884'); T(u('AR-G') & lon(-63.0) & lat(-27.5), '~ 1700|ARG 1884'); T(u('AR-A') & lon(-63.6), '~ 1700|ARG 1862')
T(u('AR-B') & lat(-91, -35.6), '~ 1700|ARG 1879'); T(u('AR-B') & lat(-37.2, -35.6) & lon(-60.6), '~ 1700|ARG 1823'); T(u('AR-B') & lat(-39.4, -37.2) & lon(-62.6), '~ 1700|ARG 1828')
T(u('AR-L', 'AR-Q', 'AR-R'), '~ 1700|ARG 1879'); T(u('AR-X', 'AR-D') & lat(-91, -34.0), '~ 1700|ARG 1870'); T(u('AR-M') & lat(-91, -35.0), '~ 1700|ARG 1870')
T(u('AR-U'), '~ 1700|ARG 1881'); T(u('AR-U') & lon(-65.8), '~ 1700|ARG 1865'); T(u('AR-Z', 'AR-V'), '~ 1700|ARG 1881')
T(u('AR-N'), 'Jesuit missions 1700|ESP 1768|PRY 1811|ARG 1870'); T(u('AR-W') & lat(-28.8) & lon(-57.2), 'Jesuit missions 1700|ESP 1768|ARG 1810')
py = c('PRY'); T(py, 'ESP 1700|PRY 1811'); T(u('PY-15', 'PY-16', 'PY-19'), '~ 1700|PRY 1879'); T(u('PY-19') | (u('PY-16') & lat(-21.5) & lon(-181, -58.6)), '~ 1700|PRY 1935'); T(u('PY-7', 'PY-8'), 'Jesuit missions 1700|ESP 1768|PRY 1811')
uy = c('URY'); T(uy, '~ 1700|ESP 1750|ARG 1815|PRT 1817|BRA 1822|URY 1828'); T(city('Montevideo', r=1) & uy, '~ 1700|ESP 1726|ARG 1815|PRT 1817|BRA 1822|URY 1828')
T(u('UY-CO'), 'PRT 1700|ESP 1777|ARG 1815|PRT 1817|BRA 1822|URY 1828')
# Brazil: the coast, the mines, the rivers, the treaty of 1777
br = c('BRA'); B_ = '|BRA 1822'
T(br, '~ 1700|PRT 1777' + B_)
coastal = br & ((PX > np.interp(PY, [-28, -25.5, -23.5, -21.5, -18, -15, -12, -9, -6.5, -4.5, -2.5], [-49.6, -50.0, -48.2, -43.6, -41.0, -41.0, -40.2, -39.5, -39.8, -41.0, -45.4])))
T(coastal, 'PRT 1700' + B_); T(u('BR-SP') & lon(-48.6), 'PRT 1700' + B_); T(u('BR-MG') & box(-46.0, -21.8, -42.4, -17.8), 'PRT 1700' + B_); T(br & box(-49.4, -1.9, -45.0, 0.2), 'PRT 1700' + B_)
T(br & (np.abs(PY - np.interp(PX, [-60.2, -56, -54.7, -52, -49.5], [-3.2, -2.4, -2.3, -1.6, -1.6])) < .75) & lon(-60.8, -48.0), 'PRT 1700' + B_)      # the lower Amazon
T(u('BR-GO') & lat(-91, -14.5), '~ 1700|PRT 1725' + B_); T(u('BR-DF'), '~ 1700|PRT 1746' + B_); T(u('BR-MG') & ~box(-46.0, -21.8, -42.4, -17.8) & lon(-46.5), '~ 1700|PRT 1720' + B_); T(u('BR-MT') & box(-57.5, -16.8, -54.8, -14.4), '~ 1700|PRT 1719' + B_); T(u('BR-MT') & lon(-181, -58.0) & lat(-91, -13.5), '~ 1700|PRT 1752' + B_)
T(u('BR-BA') & ~coastal, '~ 1700|PRT 1730' + B_); T(u('BR-PI', 'BR-CE', 'BR-PE'), 'PRT 1700' + B_); T(u('BR-MA') & lat(-5.0) & lon(-45.0), 'PRT 1700' + B_)
T(u('BR-RS') & lon(-51.8), '~ 1700|PRT 1737' + B_); T(u('BR-RS') & lon(-181, -53.8), 'Jesuit missions 1700|ESP 1768|PRT 1801' + B_); T(u('BR-RS') & lon(-53.8, -51.8), '~ 1700|PRT 1777' + B_); T(u('BR-SC') & lon(-49.8), 'PRT 1700' + B_)
T(u('BR-AC'), '~ 1700|BOL 1825|BRA 1903'); T(u('BR-AP') & lon(-181, -49.9), '~ 1700|PRT 1777|BRA 1822'); T(u('BR-AP') & lat(2.0), '~ 1700|BRA 1900')
T(u('BR-MS') & lat(-91, -20.4) & lon(-181, -55.0), '~ 1700|PRY 1811|BRA 1870'); T(city('Manaus') if 'Manaus' in CITY else u('BR-AM') & box(-60.6, -3.6, -59.6, -2.8), 'PRT 1700' + B_)
T(u('BR-TO'), '~ 1700|PRT 1740' + B_); T(u('BR-MA') & lat(-91, -4.5) & lon(-44.2), '~ 1700|PRT 1720' + B_); T(u('BR-AP') & box(-51.9, -0.6, -49.9, 1.2), '~ 1700|PRT 1738' + B_)
T(u('BR-RS') & box(-52.9, -33.9, -51.8, -31.3), '~ 1700|PRT 1737|ESP 1763|PRT 1776' + B_)                                  # the town of Rio Grande, 1737; Spanish 1763-76
cn = (u('BO-S') & box(-64.0, -21.0, -62.3, -19.0)) | (u('BO-T') & lon(-63.8)) | (u('BO-H') & lon(-63.9)); T(cn, 'Chiriguano 1700|BOL 1892')
for q in ('Chiriguano', 'Chiquitano'): R('Chaco peoples', 1700, 1935, py, only=[q])
# the Guianas, the Falklands
gy = c('GUY'); T(gy, '~ 1700|GBR 1831|Guyana 1966'); T(gy & lat(5.6), 'NLD 1700|GBR 1796|NLD 1802|GBR 1803|Guyana 1966')
sr = c('SUR'); T(sr, '~ 1700|NLD 1863|Suriname 1975'); T(sr & lat(4.6), 'NLD 1700|GBR 1799|NLD 1802|GBR 1804|NLD 1816|Suriname 1975')
gf = u('FR-GF'); T(gf, '~ 1700|FRA 1777'); T(gf & (lat(4.2) | lon(-52.4)), 'FRA 1700|PRT 1809|FRA 1817')
T(c('FLK'), '- 1700|FRA 1764|ESP 1767|- 1811|ARG 1820|GBR 1833'); T(c('SGS'), '- 1700|GBR 1775')
