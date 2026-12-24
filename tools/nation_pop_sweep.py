# The population of nations and states against history (millions).
#   python3 tools/nation_pop_sweep.py                       the home population of all 37 nations against the table below; lists what is more than 20% off
#   python3 tools/nation_pop_sweep.py PRU,RUS detail        two of them, with the present-day countries they are made of (people, share of that country)
#   python3 tools/nation_pop_sweep.py states 1700,1914 40   the 40 largest states of those years, colonies included, and the world total
#   python3 tools/nation_pop_sweep.py of Poland:1922,1938   one state (its name on the map or its code, e.g. RUS) through the years
# The table holds censuses and standard estimates for the lands a nation holds on the map in that year, without what lies overseas.
import os, sys
from playwright.sync_api import sync_playwright
REAL = {
 'GBR': {1700: 8.9, 1750: 10.3, 1800: 16.0, 1850: 27.4, 1900: 41.5, 1950: 50.6}, 'FRA': {1700: 20.5, 1750: 24.0, 1800: 33.0, 1850: 36.0, 1900: 38.9, 1950: 41.8},
 'ESP': {1700: 7.7, 1750: 9.4, 1800: 10.9, 1850: 15.0, 1900: 18.6, 1950: 28.0}, 'NLD': {1700: 1.9, 1750: 1.9, 1800: 2.1, 1850: 3.06, 1900: 5.1, 1950: 10.0},
 'PRU': {1700: 1.65, 1750: 3.8, 1800: 9.5, 1820: 11.3, 1850: 16.6, 1875: 42.7, 1900: 56.4, 1910: 64.9, 1925: 63.2, 1935: 66.9},
 'AUT': {1700: 10.0, 1750: 13.0, 1800: 24.0, 1850: 36.4, 1870: 35.8, 1910: 51.4, 1925: 6.6, 1950: 6.9},
 'RUS': {1700: 14.5, 1720: 15.6, 1762: 23.2, 1782: 28.4, 1796: 37.4, 1811: 42.7, 1833: 60.0, 1850: 68.8, 1858: 74.5, 1871: 87.0, 1885: 111.0, 1897: 131.0, 1913: 168.0, 1926: 147.0, 1940: 194.0, 1945: 171.0, 1950: 180.0, 2000: 146.6},
 'SWE': {1700: 2.45, 1750: 2.2, 1800: 3.2, 1850: 4.9, 1900: 7.3, 1950: 7.0}, 'DNK': {1700: 1.4, 1750: 1.8, 1800: 2.4, 1850: 2.3, 1900: 2.45, 1950: 4.3},   # with Norway: Sweden 1814-1905, Denmark before
 'PRT': {1700: 2.0, 1800: 2.9, 1850: 3.7, 1900: 5.4, 1950: 8.4}, 'SAR': {1700: 1.5, 1750: 2.6, 1850: 4.9, 1865: 22.5, 1880: 28.5, 1900: 32.5, 1950: 46.8},
 'TUR': {1700: 25.0, 1800: 25.0, 1850: 30.0, 1900: 27.0, 1925: 13.6, 1950: 20.9}, 'EGY': {1805: 4.3, 1850: 9.0, 1900: 10.2, 1950: 21.0},                    # 1850 with the Sudan
 'USA': {1776: 2.6, 1800: 5.4, 1820: 9.7, 1850: 23.3, 1900: 76.0, 1950: 152.0}, 'CAN': {1872: 3.7, 1902: 5.5, 1952: 14.4}, 'MEX': {1821: 6.6, 1831: 6.9, 1850: 7.7, 1900: 13.6, 1950: 27.9},
 'BRA': {1822: 4.6, 1852: 7.7, 1902: 18.0, 1952: 56.0}, 'ARG': {1816: 0.55, 1851: 1.1, 1871: 1.8, 1896: 4.0, 1911: 7.0, 1951: 17.4}, 'CHL': {1818: 0.85, 1853: 1.45, 1878: 2.1, 1908: 3.2, 1953: 6.4},
 'COL': {1821: 2.1, 1846: 2.0, 1871: 2.8, 1906: 4.3, 1951: 12.0}, 'PER': {1824: 1.45, 1849: 2.0, 1874: 2.7, 1899: 3.8, 1949: 7.5},                           # Colombia 1821 with Venezuela
 'CHN': {1700: 150, 1750: 225, 1800: 335, 1850: 430, 1900: 410, 1950: 550}, 'JPN': {1700: 27.5, 1800: 30.0, 1850: 32.0, 1900: 43.8, 1950: 83.0}, 'KOR': {1700: 11.0, 1800: 13.5, 1900: 15.5, 1950: 20.0},
 'MUG': {1700: 145, 1950: 360}, 'PAK': {1947: 33.0}, 'IDN': {1950: 70.0}, 'VNM': {1700: 4.6, 1800: 6.0, 1850: 8.9, 1955: 13.6},                              # Pakistan without the east, Vietnam 1955 the north
 'THA': {1700: 2.1, 1800: 4.0, 1850: 5.2, 1900: 7.3, 1950: 20.6}, 'MMR': {1700: 3.5, 1800: 4.4, 1850: 4.5, 1950: 17.8},
 'IRN': {1700: 9.0, 1800: 6.0, 1850: 7.5, 1900: 10.0, 1950: 17.1}, 'AFG': {1762: 14.0, 1852: 4.0, 1902: 5.0, 1952: 8.0}, 'SAU': {1932: 2.6, 1952: 3.2},
 'ETH': {1700: 3.0, 1850: 4.6, 1900: 11.3, 1950: 17.7}, 'ZAF': {1910: 5.95, 1950: 13.7}, 'AUS': {1901: 3.8, 1951: 8.4}, 'NZL': {1907: 0.95, 1952: 2.0} }       # Ethiopia before 1880: the north
A = sys.argv[1:]; PORT = os.environ.get('PORT', '8765')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--disable-3d-apis']); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(300000)
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?2d', wait_until='domcontentloaded'); pg.wait_for_function("typeof CITIES!=='undefined' && CITIES && CITIES.length>600 && CITIES[0].pop && typeof newGame==='function'")
    if A and A[0] == 'states':
        top = int(A[2]) if len(A) > 2 else 40
        for y in A[1].split(','):
            L = pg.evaluate("y=>[...politiesAt(y)].filter(x=>x[1].pop>0).sort((a,b)=>b[1].pop-a[1].pop).map(x=>[pdisplay(x[0],y), x[1].pop/1e6])", int(y))
            print(f"\n{y}: world {sum(x[1] for x in L):.0f}, {len(L)} states and peoples\n  " + '; '.join(f'{n} {v:.2f}' for n, v in L[:top]))
    elif A and A[0] == 'of':
        for a in A[1:]:
            st, ys = a.rsplit(':', 1); print('\n' + st)
            for y in ys.split(','):
                t, L = pg.evaluate("""([st,y])=>{let p=G.pnames.indexOf(st); if(p<0) p=G.pnames.findIndex((n,i)=>pdisplay(i,y)===st); if(p<0) return [-1,[]]; const arr=POL[snapIndex(y)], hx=[]; for(const h of LANDH) if(arr[h]===p) hx.push(h); const sh=tilesBy(hx);
                  return [sh.length?aggShares(sh,y).pop/1e6:0, sh.map(e=>[CTAB[e[0]], aggShares([e],y).pop/1e6, e[1].length/PLACE[e[0]].hx.length]).sort((a,b)=>b[1]-a[1]).slice(0,14)]}""", [st, int(y)])
                print(f'  {y}: no state of that name' if t < 0 else f'  {y}: {t:.2f}   ' + ' '.join(f'{c} {v:.2f}({s:.2f})' for c, v, s in L))
    else:
        bad = []; det = 'detail' in A
        for nat in (A[0].split(',') if A and A[0] != 'detail' else REAL):
            r = pg.evaluate("""([id,ys,det])=>{ const n=NATIONS.find(n=>n.id===id); return ys.map(y=>{ const q=nationReal(n,y); let d=''; if(det) d=tilesBy(homeSplit(nationHexesC(n,y),n,y,'').home).map(e=>[CTAB[e[0]], aggShares([e],y).pop/1e6, e[1].length/PLACE[e[0]].hx.length])
              .sort((a,b)=>b[1]-a[1]).slice(0,9).map(x=>x[0]+' '+x[1].toFixed(2)+'('+x[2].toFixed(2)+')').join(' '); return [y,q.pop/1e6,d]; }); }""", [nat, sorted(REAL[nat]), det]); out = []
            for y, v, d in r:
                t = REAL[nat][y]; e = v / t - 1; out.append(f'{y}: {v:.2f}/{t:g} {e * 100:+.0f}%' + (' <<' if abs(e) > .2 else '') + (f'  [{d}]' if det else ''))
                if abs(e) > .2: bad.append(f'{nat} {y} {v:.2f}/{t:g} {e * 100:+.0f}%')
            print(nat, ('\n    ' if det else ' ') + ('\n    ' if det else ' | ').join(out))
        print('MORE THAN 20% OFF:', len(bad), '; '.join(bad))
    print('page errors:', errs); b.close()
