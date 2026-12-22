"""What art.py renders: file, scene (kind, light, year, nation, other nation, variant, place to stand), size, supersampling, quality."""

def sc(k, pal, y, cc, foe=None, v='', **o):
    return dict(k=k, pal=pal, y=y, cc=cc, foe=foe, v=v, seed=o.pop('seed', y * 7 + 31), **o)

# the ages behind the title, upright for phones and wide for the rest: name, scene, (upright: share of the wide view, lift), (wide: share, lift)
AGES = [
    ('1700', sc('port', 'dawn', 1700, 'NLD'), (.46, 2), (.80, 1)),
    ('1712', sc('throne', 'gold', 1712, 'CHN', view=0), (.50, .7), (.80, .3)),
    ('1761', sc('caravan', 'gold', 1761, 'EGY'), (.46, 1.5), (.80, .6)),
    ('1776', sc('proclaim', 'gold', 1776, 'USA', view=0), (.42, 3), (.80, 1)),
    ('1805', sc('seafight', 'gold', 1805, 'GBR', 'FRA'), (.42, 4), (.80, 1)),
    ('1851', sc('rail', 'gold', 1851, 'GBR'), (.42, 3), (.80, 1)),
    ('1889', sc('skyline', 'dusk', 1889, 'FRA', cam=[-5, 5.8, 25, 34, 42, -140, 42]), (.44, 2), (.80, 0)),
    ('1950', sc('proclaim', 'clear', 1950, 'IND', view=0), (.42, 3), (.80, 1)),
    ('1969', sc('space', 'night', 1969, 'USA'), (.46, 4), (.80, 1)),
    ('2025', sc('skyline', 'clear', 2025, 'CHN', cam=[-5, 5.8, 25, -14, 40, -140, 42]), (.44, 2), (.80, 0)),
    ('2060', sc('net', 'neon', 2060, 'JPN'), (.46, 3), (.80, 1)),
]
JOBS = {'title': []}
for n, d, (a, u), (b, w) in AGES:
    JOBS['title'].append((f'age_{n}_p.webp', dict(d, tall=a, up=u), 900, 1900, 1.4, .80))
    JOBS['title'].append((f'age_{n}_l.webp', dict(d, tall=b, up=w), 1920, 1080, 1.4, .80))

# one picture for each nation that can be played, in its first year
NATIONS = [
    ('GBR', sc('port', 'gold', 1702, 'GBR')), ('FRA', sc('throne', 'gold', 1701, 'FRA', view=0)), ('ESP', sc('proclaim', 'gold', 1700, 'ESP', view=0)), ('PRT', sc('skyline', 'dawn', 1700, 'PRT')),
    ('NLD', sc('winter', 'cold', 1700, 'NLD')), ('PRU', sc('war', 'gold', 1740, 'PRU', 'AUT', view=3)), ('AUT', sc('concert', 'gold', 1786, 'AUT')), ('SAR', sc('farm', 'gold', 1700, 'SAR')),
    ('DNK', sc('skyline', 'clear', 1700, 'DNK')), ('SWE', sc('war', 'cold', 1709, 'SWE', 'RUS', view=2)), ('RUS', sc('proclaim', 'cold', 1721, 'RUS', view=0)),
    ('TUR', sc('throne', 'gold', 1718, 'TUR', view=0)), ('IRN', sc('proclaim', 'gold', 1722, 'IRN', view=0)), ('EGY', sc('farm', 'gold', 1820, 'EGY', v='cotton')), ('ETH', sc('war', 'gold', 1700, 'ETH', view=2)),
    ('SAU', sc('caravan', 'dawn', 1932, 'SAU')), ('ZAF', sc('mine', 'gold', 1910, 'ZAF', v='gold')), ('AFG', sc('war', 'gold', 1747, 'AFG', 'IRN', view=1)),
    ('CHN', sc('throne', 'gold', 1712, 'CHN', view=0)), ('JPN', sc('gunboats', 'gold', 1853, 'JPN', 'USA')), ('KOR', sc('throne', 'gold', 1724, 'KOR', view=0)), ('MUG', sc('throne', 'gold', 1707, 'MUG', view=0)),
    ('PAK', sc('proclaim', 'clear', 1947, 'PAK', view=0)), ('THA', sc('skyline', 'dawn', 1782, 'THA')), ('VNM', sc('farm', 'gold', 1802, 'VNM')), ('MMR', sc('throne', 'gold', 1752, 'MMR', view=0)), ('IDN', sc('farm', 'dawn', 1945, 'IDN')),
    ('USA', sc('proclaim', 'gold', 1776, 'USA', view=0)), ('CAN', sc('rail', 'gold', 1885, 'CAN')), ('MEX', sc('proclaim', 'gold', 1821, 'MEX', view=0)), ('BRA', sc('port', 'gold', 1822, 'BRA')), ('ARG', sc('war', 'clear', 1816, 'ARG', 'ESP', view=1)),
    ('CHL', sc('seafight', 'gold', 1879, 'CHL', 'PER')), ('COL', sc('war', 'gold', 1821, 'COL', 'ESP', view=2)), ('PER', sc('war', 'clear', 1824, 'PER', 'ESP', view=3)), ('AUS', sc('proclaim', 'gold', 1901, 'AUS', view=0)), ('NZL', sc('farm', 'gold', 1907, 'NZL')),
]
JOBS['nations'] = [(f'_n_{n}.webp', dict(d, tall=.70, up=.3), 480, 300, 2.4, .95) for n, d in NATIONS]

# the stops of the guided flight, in the order of TOUR in tour.js
TOUR = [
    sc('caravan', 'gold', 1700, 'EGY'), sc('throne', 'dusk', 1707, 'MUG', view=0), sc('throne', 'gold', 1750, 'CHN', view=0), sc('mine', 'gold', 1765, 'GBR'), sc('proclaim', 'gold', 1776, 'USA', view=0),
    sc('crowd', 'dusk', 1789, 'FRA', v='bar', view=0), sc('war', 'clear', 1824, 'COL', 'ESP', view=2), sc('rail', 'gold', 1830, 'GBR'), sc('throne', 'gold', 1858, 'GBR', v='lady', view=0), sc('port', 'gold', 1869, 'EGY'),
    sc('hall', 'gold', 1885, 'DEU', 'GBR', view=0), sc('seafight', 'storm', 1905, 'JPN', 'RUS'), sc('trench', 'storm', 1915, 'FRA', 'DEU'), sc('proclaim', 'clear', 1950, 'IND', view=0), sc('skyline', 'clear', 1962, 'USA'),
    sc('boxport', 'clear', 1990, 'CHN'), sc('skyline', 'neon', 2005, 'IND'), sc('skyline', 'clear', 2025, 'CHN'), sc('net', 'neon', 2060, 'JPN'),
]
JOBS['tour'] = [(f'tour_{i:02d}.webp', d, 960, 400, 2.4, .84) for i, d in enumerate(TOUR)]
