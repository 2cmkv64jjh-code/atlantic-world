# Australia, New Zealand, the Pacific islands: the Aboriginal nations and the Māori keep their land on the map until settlement reached it.
from lib import *
au = c('AUS')
for y0 in (1715, 1700):
    k = OLDY.index(y0)
    for p in np.unique(OLDPOL[k][au]):
        if p >= 0 and OLDN[p] not in ('GBR', 'AUS'): R({'Maya': 'Maia'}.get(OLDN[p], OLDN[p]).replace('Australian aboriginal hunter-gatherers', 'Aboriginal peoples').replace('Tasmanian hunter-gatherers', 'Palawa'), 1700, 1901, (OLDPOL[k] == p) & au)
h = au & (Q[0] < 0)
R('Aboriginal peoples', 1700, 1901, h & ~u('AU-TAS')); R('Palawa', 1700, 1830, u('AU-TAS'))
R('Kaurna', 1700, 1901, city('Adelaide'))
def G(y, w): R('GBR', y, 1901, w & au); R('AUS', 1901, 2013, w & au)
N, V_, QL, SA_, WA_, NT, TA_ = (u('AU-' + q) for q in ('NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT', 'TAS'))
G(1788, city('Sydney', r=1)); G(1813, N & box(149.0, -35.2, 152.5, -32.0)); G(1825, N & lon(147.0)); G(1836, N & lon(143.5) ); G(1850, N | u('AU-ACT')); G(1825, u('AU-ACT'))
G(1803, city('Hobart', r=1)); G(1830, TA_)
G(1835, V_ & box(143.4, -39.0, 146.0, -37.0)); G(1845, V_)
G(1824, city('Brisbane', r=0)); G(1840, QL & lat(-91, -26.5) & lon(150.0)); G(1859, QL & lat(-91, -20.8) & lon(146.0)); G(1866, QL & lon(141.5) & lat(-91, -17.5)); G(1879, QL)
G(1836, city('Adelaide', r=1)); G(1845, SA_ & lat(-91, -33.0) & lon(137.0)); G(1859, SA_ & lat(-91, -29.0) & lon(135.0)); G(1880, SA_)
G(1829, city('Perth', r=1)); G(1850, WA_ & lat(-91, -31.0) & lon(0, 118.5)); G(1868, WA_ & lon(0, 119.0) & lat(-91, -25.0)); G(1883, WA_ & lon(0, 121.5)); G(1886, WA_ & lat(-19.5)); G(1894, WA_ & lat(-91, -28.0)); G(1901, WA_)
G(1869, NT & lat(-14.0) & lon(0, 133.0)); G(1885, NT & lat(-18.0)); G(1890, NT)
nz = c('NZL'); T(nz, 'Māori 1700|GBR 1840|NZL 1907')
T(c('FJI'), 'Fiji 1700|GBR 1874|Fiji 1970'); T(c('SLB'), 'Solomon Islanders 1700|GBR 1893|Solomon Islands 1978'); T(c('VUT'), 'Ni-Vanuatu 1700|GBR 1906|Vanuatu 1980'); T(c('NCL'), 'Kanak 1700|FRA 1853'); T(c('WSM'), 'Samoa 1700|DEU 1899|NZL 1914|Samoa 1962')
T(c('MDV'), 'Maldives 1700|GBR 1887|Maldives 1965'); T(c('ATF'), '- 1700|FRA 1893')
