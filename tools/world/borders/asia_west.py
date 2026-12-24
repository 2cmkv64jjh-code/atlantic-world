# Persia, the Caucasus, Anatolia, the Levant, Iraq, Arabia.
from lib import *
ir = c('IRN')
T(ir, 'IRN 1700')
T(u('IR-29', 'IR-30', 'IR-31'), 'IRN 1700|Khorasan 1750|IRN 1796')                                                    # the last Afsharids at Mashhad
R('TUR', 1724, 1730, u('IR-01', 'IR-02', 'IR-16', 'IR-17', 'IR-24', 'IR-20', 'IR-05')); R('RUS', 1723, 1732, u('IR-19'))  # Persia partitioned after the Afghan invasion
# the Caucasus
ge, am, az = c('GEO'), c('ARM'), c('AZE')
west = u('GE-IM', 'GE-SZ', 'GE-RL', 'GE-AJ', 'GE-AB')
T(ge, 'IRN 1700|TUR 1723|IRN 1735|Kartli-Kakheti 1747|RUS 1801|Georgia 1918|SOV 1921|Georgia 1991')
T(west, 'Imereti 1700|RUS 1804|Georgia 1918|SOV 1921|Georgia 1991')
T(u('GE-AB'), 'Abkhazia 1700|RUS 1810|Georgia 1918|SOV 1921|Georgia 1991')
T(u('GE-AJ'), 'TUR 1700|RUS 1878|Georgia 1918|SOV 1921|Georgia 1991')
T(u('GE-SJ'), 'TUR 1700|RUS 1829|Georgia 1918|SOV 1921|Georgia 1991')
T(am, 'IRN 1700|TUR 1724|IRN 1735|RUS 1828|Armenia 1918|SOV 1920|Armenia 1991')
T(u('AM-LO', 'AM-SH'), 'IRN 1700|TUR 1724|IRN 1735|Kartli-Kakheti 1747|RUS 1801|Armenia 1918|SOV 1920|Armenia 1991')
T(az, 'IRN 1700|TUR 1725|IRN 1735|Azerbaijani khanates 1747|RUS 1813|Azerbaijan 1918|SOV 1920|Azerbaijan 1991')
T(az & lon(47.7) & lat(39.6), 'IRN 1700|RUS 1723|IRN 1735|Azerbaijani khanates 1747|RUS 1806|Azerbaijan 1918|SOV 1920|Azerbaijan 1991')   # Baku, Shirvan, Quba
T(az & lon(0, 47.0) & lat(40.3), 'IRN 1700|TUR 1725|IRN 1735|Azerbaijani khanates 1747|RUS 1804|Azerbaijan 1918|SOV 1920|Azerbaijan 1991')   # Ganja
T(u('AZ-LAN', 'AZ-MAS'), 'IRN 1700|Azerbaijani khanates 1747|RUS 1813|Azerbaijan 1918|SOV 1920|Azerbaijan 1991')
T(u('AZ-SAH'), 'IRN 1700|TUR 1725|IRN 1735|RUS 1828|Azerbaijan 1918|SOV 1920|Azerbaijan 1991')                          # Nakhichevan
# Anatolia
tr = c('TUR')
T(tr, 'TUR 1700')
R('Greece', 1919, 1922, u('TR-35', 'TR-45', 'TR-09', 'TR-10', 'TR-17')); R('Greece', 1920, 1922, u('TR-16', 'TR-22', 'TR-39', 'TR-59', 'TR-64'))   # Smyrna and its hinterland, eastern Thrace
R('FRA', 1919, 1921, u('TR-01', 'TR-80', 'TR-33')); T(u('TR-31'), 'TUR 1700|FRA 1919|TUR 1939')                      # Cilicia; Hatay
T(u('TR-36', 'TR-75', 'TR-76'), 'TUR 1700|RUS 1878|TUR 1918|Armenia 1919|TUR 1920'); T(u('TR-76'), 'IRN 1700|RUS 1828|TUR 1918|Armenia 1919|TUR 1920')
R('EGY', 1833, 1840, u('TR-01', 'TR-80', 'TR-31'))                                                                   # Adana under Ibrahim Pasha
# Syria, Palestine
sy = c('SYR', 'LBN', 'ISR', 'PSX')
T(c('SYR'), 'TUR 1700|EGY 1832|TUR 1840|Arab Kingdom of Syria 1918|FRA 1920|Syria 1946')
T(c('LBN'), 'TUR 1700|EGY 1832|TUR 1840|FRA 1918|Lebanon 1943')
T(c('ISR'), 'TUR 1700|EGY 1832|TUR 1840|GBR 1917|Israel 1948')
T(c('PSX'), 'TUR 1700|EGY 1832|TUR 1840|GBR 1917|Jordan 1948|Israeli-occupied West Bank 1967')
jo = c('JOR')
T(jo, 'TUR 1700|EGY 1832|TUR 1840|Arab Kingdom of Syria 1918|GBR 1920|Jordan 1946')
T(jo & (lon(37.2) | lat(0, 30.6)), '- 1700|TUR 1850|Arab Kingdom of Syria 1918|GBR 1920|Jordan 1946')
T(u('SY-DY', 'SY-HI') & lat(0, 34.6) & lon(38.2), '- 1700|TUR 1865|Arab Kingdom of Syria 1918|FRA 1920|Syria 1946')
# Iraq, Kuwait
iq = c('IRQ')
T(iq, 'TUR 1700|GBR 1917|Iraq 1932')
T(iq & ~(u('IQ-AN', 'IQ-MU', 'IQ-NA')), 'TUR 1700|GBR 1917|Iraq 1932')
T((u('IQ-AN') & lat(0, 33.2)) | (u('IQ-NA') & lat(0, 31.5)) | (u('IQ-MU') & lat(0, 31.0)), '- 1700|TUR 1870|GBR 1917|Iraq 1932')   # the desert of the Bedouin
T(u('IQ-BA'), 'TUR 1700|GBR 1915|Iraq 1932')
T(u('IQ-NI', 'IQ-DA', 'IQ-AR', 'IQ-TS', 'IQ-SU'), 'TUR 1700|GBR 1918|Iraq 1932')
T(c('KWT'), 'Bani Khalid 1700|Kuwait 1752|GBR 1899|Kuwait 1961')
# Arabia
T(u('SA-01', 'SA-05'), '- 1700|SAU 1773|TUR 1818|SAU 1824|Jabal Shammar 1891|SAU 1902')
T(u('SA-01') & lat(0, 21.2), '- 1700|SAU 1790|- 1818|SAU 1912')
T(u('SA-01') & box(45.2, 24.0, 47.4, 25.8), '- 1700|SAU 1744|TUR 1818|SAU 1824|Jabal Shammar 1891|SAU 1902')
T(u('SA-05'), '- 1700|SAU 1775|TUR 1818|SAU 1830|Jabal Shammar 1891|SAU 1906')
T(u('SA-04'), 'Bani Khalid 1700|SAU 1795|TUR 1818|SAU 1830|TUR 1871|SAU 1913')
T(u('SA-04') & lat(0, 23.4), '- 1700|SAU 1927'); T(u('SA-10') & lon(46.0), '- 1700|SAU 1934')
T(u('SA-06', 'SA-08', 'SA-12'), '- 1700|SAU 1790|- 1818|Jabal Shammar 1836|SAU 1921')
T(u('SA-02', 'SA-03', 'SA-07'), 'TUR 1700|SAU 1804|EGY 1812|TUR 1840|Hejaz 1916|SAU 1925')
T(u('SA-02') & lon(42.0), '- 1700|SAU 1800|TUR 1818|- 1840|SAU 1919')
T(u('SA-11', 'SA-14', 'SA-09'), '- 1700|SAU 1802|EGY 1815|- 1840|TUR 1872|Asir 1916|SAU 1930')
T(u('SA-10') & lon(0, 46.0), '- 1700|SAU 1934')
yem = c('YEM')
north = u('YE-AM', 'YE-BA', 'YE-DH', 'YE-HJ', 'YE-HU', 'YE-IB', 'YE-JA', 'YE-MA', 'YE-MW', 'YE-RA', 'YE-SA', 'YE-SD', 'YE-SN', 'YE-TA')
T(yem, 'Hadramaut 1700|GBR 1888|South Yemen 1967|Yemen 1990')
T(north, 'Yemen 1700|TUR 1872|Yemen 1918')
T(u('YE-HU', 'YE-HJ'), 'Yemen 1700|TUR 1849|Yemen 1918')
T(u('YE-JA', 'YE-MA') & lon(45.6), '- 1700|Yemen 1934')
T(u('YE-LA', 'YE-DA', 'YE-AB'), 'Yemen 1700|Lahej 1728|GBR 1880|South Yemen 1967|Yemen 1990')
T(u('YE-AD'), 'Yemen 1700|Lahej 1728|GBR 1839|South Yemen 1967|Yemen 1990')
T(u('YE-MR'), 'Mahra 1700|GBR 1886|South Yemen 1967|Yemen 1990')
T(c('OMN'), 'Oman 1700'); T(u('OM-ZU'), 'Mahra 1700|Oman 1829'); T(u('OM-WU') & lon(0, 57.0), '- 1700|Oman 1840')
T(c('ARE'), 'Qawasim 1700|Trucial States 1820|GBR 1892|United Arab Emirates 1971')
T(c('ARE') & lat(0, 23.5), '- 1700|Trucial States 1820|GBR 1892|United Arab Emirates 1971')
T(c('QAT'), 'Bani Khalid 1700|Bahrain 1783|Qatar 1868|TUR 1871|GBR 1916|Qatar 1971')
T(c('BHR'), 'IRN 1700|Oman 1717|IRN 1736|Bahrain 1783|GBR 1861|Bahrain 1971')
