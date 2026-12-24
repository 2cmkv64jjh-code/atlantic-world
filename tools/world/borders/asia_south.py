# India, Pakistan, Bangladesh, Nepal, Bhutan, Ceylon, Afghanistan. British India is drawn as each part was taken; the large states under
# treaty with the Company (Hyderabad, Mysore, Awadh, the Rajputs, Gwalior, Nagpur...) keep their names until the Crown takes over in 1858.
from lib import *
M = 'Maratha Confederacy'
IN = c('IND')
T(IN, 'MUG 1700|GBR 1818|IND 1947')
# the Deccan
mh = u('IN-MH')
T(mh, f'MUG 1700|{M} 1724|GBR 1818|IND 1947')
T(mh & lon(74.95, 78.3) & lat(17.4, 20.45), 'MUG 1700|Hyderabad 1724|GBR 1858|Hyderabad 1947|IND 1948')               # Marathwada
T(mh & lon(0, 76.3) & lat(20.3), f'MUG 1700|Hyderabad 1724|{M} 1752|GBR 1818|IND 1947')                                # Khandesh
T(mh & lon(76.0, 78.35) & lat(19.7), f'MUG 1700|Hyderabad 1724|{M} 1738|Hyderabad 1804|GBR 1853|IND 1947')             # Berar
T(mh & lon(78.35), f'Gond kingdoms 1700|{M} 1743|Nagpur 1818|GBR 1854|IND 1947')                                       # Nagpur, Chanda
T(mh & poly((72.8, 18.3), (74.2, 18.2), (75.0, 17.2), (74.8, 15.9), (74.0, 15.4), (73.2, 15.6)), f'{M} 1700|GBR 1818|IND 1947')  # Satara, Kolhapur, the southern Konkan
T(city('Pune', r=0), f'MUG 1700|{M} 1708|GBR 1818|IND 1947')
T(mh & lon(0, 73.35) & lat(18.6, 20.2), f'PRT 1700|{M} 1739|GBR 1818|IND 1947')                                         # Bassein and Salsette
T(city('Mumbai'), 'GBR 1700|IND 1947')
T(u('IN-GA'), 'PRT 1700|IND 1961')
ka = u('IN-KA')
T(ka, 'Mysore 1700|GBR 1858|IND 1947')
T(ka & lon(76.0) & lat(15.3), 'MUG 1700|Hyderabad 1724|GBR 1858|Hyderabad 1947|IND 1948')                              # Gulbarga, Bidar, Raichur
T(ka & lon(0, 76.0) & lat(14.5), f'MUG 1700|Hyderabad 1724|{M} 1756|Mysore 1778|{M} 1792|GBR 1818|IND 1947')            # Belgaum, Bijapur, Dharwar
T(ka & lon(76.0) & lat(14.5, 15.3), 'MUG 1700|Hyderabad 1724|Mysore 1778|Hyderabad 1792|GBR 1800|IND 1947')            # Bellary
T(ka & lon(0, 75.7) & lat(12.4, 14.7), 'Keladi 1700|Mysore 1763|GBR 1858|IND 1947')                                    # Ikkeri / Bednore
T(ka & lon(0, 74.95) & lat(12.4, 14.95), 'Keladi 1700|Mysore 1763|GBR 1799|IND 1947')                                  # the Kanara coast
T(u('IN-TG'), 'MUG 1700|Hyderabad 1724|GBR 1858|Hyderabad 1947|IND 1948')
ap = u('IN-AP')
T(ap, 'MUG 1700|Hyderabad 1724|FRA 1753|GBR 1759|IND 1947')                                                            # the Northern Circars
T(ap & lon(0, 79.35) & lat(13.2), 'MUG 1700|Hyderabad 1724|Mysore 1779|Hyderabad 1792|GBR 1800|IND 1947')              # the Ceded Districts
T(ap & lat(0, 15.4) & (lon(79.35) | lat(0, 13.75)), 'MUG 1700|Carnatic 1710|GBR 1801|IND 1947')                        # Nellore, Chittoor
tn = u('IN-TN')
T(tn, 'MUG 1700|Carnatic 1710|GBR 1801|IND 1947')
T(tn & lat(0, 11.0), 'Madurai Nayaks 1700|Carnatic 1736|GBR 1801|IND 1947')
T(tn & lon(78.85) & lat(9.9, 11.35), 'Thanjavur 1700|GBR 1799|IND 1947')
T(tn & lon(0, 78.3) & lat(10.25), 'Mysore 1700|GBR 1799|IND 1947')                                                     # Coimbatore, Salem
T(city('Chennai'), 'GBR 1700|FRA 1746|GBR 1749|IND 1947')
kl = u('IN-KL')
T(kl, 'Calicut 1700|Mysore 1766|GBR 1792|IND 1947')
T(kl & lat(0, 10.0), 'Travancore 1700|GBR 1858|IND 1947')
T(city('Kochi'), 'NLD 1700|GBR 1795|IND 1947')
T(u('IN-PY'), 'FRA 1700|GBR 1761|FRA 1765|GBR 1778|FRA 1785|GBR 1793|FRA 1816|IND 1954')
# the centre
T(u('IN-CT'), f'Gond kingdoms 1700|{M} 1741|Nagpur 1818|GBR 1854|IND 1947')
mp = u('IN-MP')
T(mp, f'MUG 1700|{M} 1732|GBR 1818|IND 1947')
T(mp & lat(0, 22.7) & lon(77.4), f'Gond kingdoms 1700|{M} 1743|Nagpur 1818|GBR 1854|IND 1947')                          # Betul, Chhindwara, Seoni, Balaghat
T(mp & box(78.4, 22.0, 81.8, 23.9), f'Gond kingdoms 1700|{M} 1742|GBR 1818|IND 1947')                                  # Garha-Mandla, Saugor
T(mp & lon(80.8) & lat(23.4), 'MUG 1700|Rewa 1735|GBR 1858|IND 1947')
T(mp & box(78.6, 23.9, 80.8, 25.7), f'Bundelkhand 1700|{M} 1761|Bundelkhand 1792|GBR 1803|IND 1947')
T(mp & (lat(24.7) | (lon(76.6, 78.6) & lat(24.0))) & lon(0, 79.3), f'MUG 1700|{M} 1755|Gwalior 1818|GBR 1858|IND 1947')
T(mp & lon(0, 77.0) & lat(0, 24.0), f'MUG 1700|{M} 1732|Indore 1818|GBR 1858|IND 1947')
T(mp & box(76.9, 22.7, 78.4, 23.9), 'MUG 1700|Bhopal 1723|GBR 1858|IND 1947')
# Rajputana, Gujarat
T(u('IN-RJ'), 'MUG 1700|Rajput States 1740|GBR 1858|IND 1947')
gj = u('IN-GJ')
T(gj, f'MUG 1700|{M} 1753|GBR 1818|IND 1947')
T(gj & lon(0, 71.9) & lat(0, 23.0), f'MUG 1700|{M} 1748|GBR 1820|IND 1947')                                            # Kathiawar, tributary
T(gj & lon(0, 71.3) & lat(22.85), 'Kutch 1700|GBR 1819|IND 1947')
T(gj & box(72.6, 21.6, 73.9, 22.9), f'MUG 1700|{M} 1734|Baroda 1818|GBR 1858|IND 1947')
if 'Surat' in CITY: T(city('Surat'), 'MUG 1700|GBR 1759|IND 1947')
if 'Ahmedabad' in CITY: T(city('Ahmedabad'), f'MUG 1700|{M} 1753|GBR 1818|IND 1947')
# the north
up = u('IN-UP')
T(up, 'MUG 1700|Awadh 1722|GBR 1801|IND 1947')
T(up & (lon(0, 78.35) | (lon(0, 79.1) & lat(0, 27.75))), f'MUG 1700|{M} 1785|GBR 1803|IND 1947')                        # the upper Doab, Agra
T(up & box(78.35, 27.75, 80.35, 30.0), 'MUG 1700|Rohilkhand 1721|Awadh 1774|GBR 1801|IND 1947')
T(up & poly((79.9, 27.3), (80.6, 26.45), (81.2, 25.95), (82.2, 25.95), (83.1, 26.3), (82.7, 27.6), (81.5, 28.4), (80.2, 28.9), (79.8, 28.1)), 'MUG 1700|Awadh 1722|GBR 1856|IND 1947')
T(up & box(82.35, 23.8, 84.8, 26.2), 'MUG 1700|Awadh 1722|GBR 1775|IND 1947')                                          # Benares
T(up & lon(0, 81.4) & lat(0, 25.75), f'Bundelkhand 1700|{M} 1735|GBR 1803|IND 1947')                                    # Jhansi, Banda
T(city('Agra'), f'MUG 1700|Bharatpur 1761|MUG 1774|{M} 1785|GBR 1803|IND 1947')
T(u('IN-UT'), 'Garhwal and Kumaon 1700|Nepal 1790|GBR 1815|IND 1947')
T(u('IN-UT') & lon(0, 79.2), 'Garhwal and Kumaon 1700|Nepal 1804|GBR 1815|IND 1947')
T(u('IN-HR'), f'MUG 1700|{M} 1785|GBR 1803|IND 1947')
T(u('IN-DL'), 'MUG 1700|GBR 1803|IND 1947')
T(city('Delhi', r=1) & (u('IN-HR') | up), 'MUG 1700|GBR 1803|IND 1947')
T(u('IN-HP'), 'MUG 1700|Punjab hill states 1752|Sikh Empire 1809|GBR 1846|IND 1947')
T(u('IN-HP') & lon(76.9) & lat(0, 31.8), 'MUG 1700|Punjab hill states 1752|Nepal 1806|GBR 1815|IND 1947')
pb = u('IN-PB')
T(pb, 'MUG 1700|AFG 1752|Sikh Misls 1765|Sikh Empire 1802|GBR 1849|IND 1947')
T(pb & (lat(0, 30.95) | (lat(0, 31.0) & lon(76.0))), 'MUG 1700|AFG 1752|Sikh Misls 1763|GBR 1809|IND 1947')            # south of the Sutlej: Patiala, Ludhiana
# Kashmir and its neighbours
T(u('IN-JK'), 'MUG 1700|AFG 1753|Sikh Empire 1819|Jammu and Kashmir 1846|GBR 1858|IND 1947')
T(u('PK-JK'), 'MUG 1700|AFG 1753|Sikh Empire 1819|Jammu and Kashmir 1846|GBR 1858|PAK 1947')
T(u('IN-LA'), 'Ladakh 1700|Sikh Empire 1834|Jammu and Kashmir 1846|GBR 1858|IND 1947')
T(u('PK-GB'), 'Gilgit and Baltistan 1700|Sikh Empire 1840|Jammu and Kashmir 1846|GBR 1858|PAK 1947')
# the Punjab west of today's border, the Frontier, Sindh, Baluchistan
pp = u('PK-PB', 'PK-IS')
T(pp, 'MUG 1700|AFG 1752|Sikh Misls 1765|Sikh Empire 1799|GBR 1849|PAK 1947')
T(pp & lon(0, 72.3) & lat(0, 32.6), 'MUG 1700|AFG 1752|Sikh Empire 1818|GBR 1849|PAK 1947')                             # Multan, the Derajat
T(pp & lat(0, 30.0) & lon(70.6), 'MUG 1700|Bahawalpur 1748|GBR 1858|PAK 1947')
kp = u('PK-KP')
T(kp, 'MUG 1700|IRN 1739|AFG 1747|Sikh Empire 1823|GBR 1849|PAK 1947')
T(kp & lat(34.75), 'Chitral and Swat 1700|GBR 1895|PAK 1947')
T(u('PK-TA'), 'MUG 1700|IRN 1739|AFG 1747|GBR 1893|PAK 1947')
sd = u('PK-SD')
T(sd, 'MUG 1700|Sindh 1737|GBR 1843|PAK 1947')
T(city('Karachi'), 'MUG 1700|Sindh 1737|GBR 1839|PAK 1947')
ba = u('PK-BA')
T(ba, 'Kalat 1700|GBR 1876|PAK 1947')
T(ba & lat(30.35) & lon(66.3), 'IRN 1700|Hotaki Dynasty 1709|IRN 1738|AFG 1747|GBR 1879|PAK 1947')
# Bengal and the east
T(u('IN-WB'), 'MUG 1700|Bengal 1717|GBR 1765|IND 1947')
T(u('IN-WB') & lon(88.6) & lat(25.9, 26.75), 'Cooch Behar 1700|GBR 1773|IND 1947')
T(u('IN-WB') & lat(26.75), 'Sikkim 1700|GBR 1835|IND 1947')
T(u('IN-BR', 'IN-JH'), 'MUG 1700|Bengal 1733|GBR 1765|IND 1947')
T(u('IN-OR'), f'MUG 1700|Bengal 1717|{M} 1751|GBR 1803|IND 1947')
T(c('BGD'), 'MUG 1700|Bengal 1717|GBR 1765|PAK 1947|Bangladesh 1971')
T(u('BD-B'), 'MUG 1700|Bengal 1717|GBR 1760|PAK 1947|Bangladesh 1971')
T(city('Kolkata'), 'GBR 1700|IND 1947')
T(u('IN-SK'), 'Sikkim 1700|GBR 1890|Sikkim 1947|IND 1975')
T(u('IN-AS'), 'Ahom Kingdom 1700|MMR 1821|GBR 1826|IND 1947')
T(u('IN-AS') & lon(0, 90.75), 'MUG 1700|Bengal 1717|GBR 1765|IND 1947')
T(u('IN-AS') & lat(0, 25.35), 'Cachar 1700|MMR 1819|GBR 1826|IND 1947')
T(u('IN-ML'), 'Khasi and Jaintia 1700|GBR 1833|IND 1947')
T(u('IN-MN'), 'Manipur 1700|MMR 1819|Manipur 1826|GBR 1891|IND 1947')
T(u('IN-NL'), '- 1700|GBR 1881|IND 1947'); T(u('IN-MZ'), '- 1700|GBR 1890|IND 1947'); T(u('IN-AR'), '- 1700|GBR 1914|IND 1947')
T(u('IN-TR'), 'Tripura 1700|GBR 1871|IND 1947')
T(c('NPL'), 'Nepal 1700'); T(c('BTN'), 'Bhutan 1700')
# Ceylon: the Dutch held the coast, Kandy the interior
T(c('LKA'), 'Kandy 1700|GBR 1815|Sri Lanka 1948')
T(u('LK-11', 'LK-31', 'LK-33', 'LK-43', 'LK-44', 'LK-45', 'LK-53'), 'NLD 1700|GBR 1796|Sri Lanka 1948')
T(u('LK-52'), 'Kandy 1700|NLD 1766|GBR 1796|Sri Lanka 1948')
# Afghanistan
af = c('AFG')
T(af, 'MUG 1700|IRN 1738|AFG 1747')
T(u('AF-KAN', 'AF-HEL', 'AF-ZAB', 'AF-URU', 'AF-FRA', 'AF-NIM'), 'IRN 1700|Hotaki Dynasty 1709|IRN 1738|AFG 1747')
T(u('AF-HER', 'AF-BDG', 'AF-GHO') | (u('AF-FRA') & lat(33.0)), 'IRN 1700|Herat 1717|IRN 1732|AFG 1750|Herat 1826|AFG 1863')
T(u('AF-BAL', 'AF-JOW', 'AF-FYB', 'AF-SAR', 'AF-SAM', 'AF-KDZ', 'AF-TAK', 'AF-BGL'), 'Bukhara 1700|IRN 1737|Bukhara 1747|AFG 1752|Bukhara 1793|AFG 1850')
T(u('AF-BDS'), 'Badakhshan 1700|AFG 1873'); T(u('AF-NUR'), 'Kafiristan 1700|AFG 1896')
T(c('KAS'), 'Ladakh 1700|Sikh Empire 1834|Jammu and Kashmir 1846|GBR 1858|IND 1947')
