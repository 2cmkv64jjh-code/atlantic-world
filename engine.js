'use strict';
// ===================== DATA =====================
let G, S;                 // grid, series
let N, COLS, ROWS, R, HW; // hex count etc
let TER, CTY, POL = [];   // terrain codes, country idx per hex, polity idx per snapshot
let HX, HY;               // hex centers km
let CITIES, CTAB, CINFO, CHEX = {};
let NATIVE = new Set();
const YRS0 = 1700, YSTEP = 5;
const TER_NAMES = ['Ocean','Coast','Lake','Plains','Grassland','Forest','Boreal Forest','Jungle','Desert','Tundra','Ice','Hills','Mountains','Marsh'];
const TER_COL = ['#16314f','#24597e','#3a7db0','#a2ad5c','#bdb764','#4f7a3a','#3d5f42','#2f6b35','#d8c38a','#a7a991','#e6edf2','#8f8a58','#8a8072','#617b5b'];
const TER_YIELD = ['','','','Food 2 · Prod 1','Food 2','Food 1 · Prod 2','Food 1 · Prod 2','Food 2 · Prod 1','Prod 1','Food 1','—','Food 1 · Prod 2','Prod 3','Food 2'];

function unrle(a) { const o = new Int16Array(N); let k = 0; for (let i = 0; i < a.length; i += 2) { o.fill(a[i], k, k + a[i + 1]); k += a[i + 1]; } return o; }

// data URL with the build stamp, if the page has one (GitHub Pages copy; tools/stamp_build.py)
window.vq = u => { const m = document.querySelector('meta[name="build"]'); return m ? u + (u.includes('?') ? '&' : '?') + 'v=' + m.content : u; };
// ---- who held every land tile in every year in which a border moved, 1700-2026 (borders.json; made and explained in tools/world/borders): the map of 1700, then
// what changed. The map of a year is unrolled when it is first asked for; the last few dozen are kept.
let LANDH; // every land tile, in order
function loadBorders(b) {
  LANDH = new Int32Array(b.land); let k = 0; for (let i = 0; i < N; i++) if (TER[i] >= 3) { if (k < b.land) LANDH[k] = i; k++; } if (k !== b.land) throw new Error(`borders.json was made for ${b.land} land tiles, the grid has ${k}`);
  G.years = b.years; G.pnames = b.names; NATIVE = new Set(b.native);
  const first = new Int16Array(N).fill(-1); for (let q = 0, i = 0; q < b.first.length; q += 2) for (let e = i + b.first[q + 1]; i < e; i++) first[LANDH[i]] = b.first[q];
  const keep = new Map([[0, first]]); let last = 0, map = first;
  const unroll = si => { let a = keep.get(si); if (a) return a; let k = si; while (!keep.has(k)) k--; a = keep.get(k).slice(); // from the nearest earlier map still kept
    while (k < si) { const d = b.diff[k++]; for (let q = 0, i = 0; q < d.length; q += 3) { i += d[q]; for (let e = i + d[q + 1]; i < e; i++) a[LANDH[i]] = d[q + 2]; } }
    if (keep.size > 48) for (const o of keep.keys()) if (o) { keep.delete(o); break; } keep.set(si, a); return a; };
  POL = []; POL.colors = b.colors; b.years.forEach((y, si) => Object.defineProperty(POL, si, { enumerable: true, get: () => { if (si !== last) { map = unroll(si); last = si; } return map; } }));
}
async function loadData() {
  const [g, s, b, pe] = await Promise.all(['grid.json', 'series.json', 'borders.json', 'people.json'].map(f => fetch(vq(f)).then(r => r.json())));
  G = g; S = s; COLS = g.cols; ROWS = g.rows; N = COLS * ROWS; R = g.R; HW = Math.sqrt(3) * R;
  HEXAREA = 2.598 * R * R; TER = new Uint8Array(N); for (let i = 0; i < N; i++) TER[i] = g.terrain.charCodeAt(i) - 97;
  CTY = unrle(g.country); CTAB = g.ctab;
  HX = new Float32Array(N); HY = new Float32Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; HX[i] = HW * (c + 0.5 * (r & 1)); HY[i] = 1.5 * R * r + R; }
  // country hex counts
  CITIES = S.cities;
  if (typeof FOUNDED !== 'undefined') for (const c of CITIES) if (FOUNDED[c.n]) c.f = FOUNDED[c.n];
  { const POPFIX = { Sofia: { 1: 18, 2: 20 }, 'Ruhr (Essen)': { 3: 110 } }; /* the Ruhr towns (Essen, Dortmund, Duisburg, Bochum) held about 100k in 1850; the boom came after */ for (const c of CITIES) if (POPFIX[c.n]) for (const k in POPFIX[c.n]) c.p[k] = POPFIX[c.n][k]; } // the source has Sofia at 46k in 1800, then 20k in 1850: it was a small Ottoman town of about 20k throughout
  if (typeof EXTRA_CITIES !== 'undefined') { // more cities of the Americas: placed on the nearest free hex
    const have = new Set(CITIES.map(c => c.n)), used = new Set(CITIES.map(c => c.h));
    for (const [n, c, lat, lon, p, d] of EXTRA_CITIES) { if (have.has(n)) continue; const [x, y] = projectLL(lon, lat); let h = pickHex(x, y);
      if (h < 0 || Math.hypot(HX[h] - x, HY[h] - y) > R * 2) continue;
      if (used.has(h)) { const alt = neighbors(h).filter(j => !used.has(j) && TER[j] >= 3).sort((a, b) => Math.hypot(HX[a] - x, HY[a] - y) - Math.hypot(HX[b] - x, HY[b] - y))[0]; if (alt === undefined) continue; h = alt; }
      used.add(h); have.add(n); CITIES.push({ n, c, x, y: y - R, h, p, d, extra: 1, f: typeof FOUNDED !== 'undefined' ? FOUNDED[n] : undefined }); } }
  { // a border city whose tile belongs to the neighbouring country (Buffalo, El Paso, Tijuana, Geneva, Malmö…), or that shares a tile: move it to the nearest free tile of its own country
    const AT = b.cities; for (const c of CITIES) if (AT[c.n] != null) c.h = AT[c.n]; // the few whose tile was chosen by hand or by an older border
    const used = new Map(); for (const c of CITIES) if (!used.has(c.h)) used.set(c.h, c);
    for (const c of CITIES) { const want = CTAB.indexOf(c.c), dup = used.get(c.h) !== c; if (AT[c.n] != null || !dup && (want < 0 || CTY[c.h] === want)) continue;
      const ring = new Set([c.h]); let frontier = [c.h]; for (let d = 0; d < 3; d++) { const nx = []; for (const h of frontier) for (const j of neighbors(h)) if (!ring.has(j)) { ring.add(j); nx.push(j); } frontier = nx; }
      const ok = [...ring].filter(j => !used.has(j) && (want < 0 ? TER[j] >= 3 : CTY[j] === want)).sort((a, b) => Math.hypot(HX[a] - HX[c.h], HY[a] - HY[c.h]) - Math.hypot(HX[b] - HX[c.h], HY[b] - HY[c.h]));
      if (!ok.length) continue; if (!dup) used.delete(c.h); c.h = ok[0]; used.set(c.h, c); } }
  CITIES.forEach((c, k) => { c.k = k; c.y += R; CHEX[c.h] = c;
    if (TER[c.h] < 3) { // city sits on a coast/lake tile: make it land, of the country of most of its land neighbours
      const m = {}; for (const j of neighbors(c.h)) if (TER[j] >= 3 && CTY[j] >= 0) m[CTY[j]] = (m[CTY[j]] || 0) + 1; TER[c.h] = 3;
      if (CTY[c.h] < 0) { const e = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; CTY[c.h] = e ? +e[0] : -1; } } });
  { const c = CITIES.find(x => x.n === 'Copenhagen'), ci = CTAB.indexOf('DNK'); if (c && ci >= 0) CTY[c.h] = ci; } // a coarse tile puts it on the wrong side of the strait
  loadBorders(b);
  // The population series is corrected where it runs away from censuses and standard estimates (people.json, made by tools/world/people):
  // total: millions by year, growing evenly between the points; factor: [year, factor] points on the series, linear between. After the last point the series holds.
  for (const code in { ...pe.total, ...pe.factor }) { const d = S.countries[code], B = pe.total[code], F = pe.factor[code]; if (!d || !d.pop || d._fixed) continue; d._fixed = 1; const L = B || F;
    d.pop = d.pop.map((v, i) => { const y = YRS0 + i * YSTEP; if (y >= L[L.length - 1][0]) return v; let k = 1; while (L[k][0] <= y) k++; const [a, p] = L[k - 1], [z, q] = L[k], u = (y - a) / (z - a); return B ? p * Math.pow(q / p, u) * 1e6 / d.f : v * (p + (q - p) * u); }); }
  CINFO = CTAB.map(code => ({ code, n: 0, s: S.countries[code] }));
  for (let i = 0; i < N; i++) if (CTY[i] >= 0) CINFO[CTY[i]].n++;
  loadPeople(pe);
  WONDERS.forEach(w => { const [x, y] = projectLL(w.lon, w.lat); w.x = x; w.yy = y; w.h = pickHex(x, y); });
  CITIES.forEach(c => c.pop = t => cityPop(c, t));
}

// Lambert azimuthal equal-area (sphere) matching +proj=laea +lat_0=50 +lon_0=-45
// Equal Earth (Savric, Patterson, Jenny 2018) on the sphere, central meridian 11 E: the whole world at equal area,
// cut down the Bering Strait. Must match tools/world/wgeo.py.
const EE = { A1: 1.340264, A2: -0.081106, A3: 0.000893, A4: 0.003796, M: Math.sqrt(3) / 2, L0: 11, R0: 6371.0072 };
function eeFwd(lon, lat) {
  const d = Math.PI / 180, l = ((((lon - EE.L0 + 180) % 360) + 360) % 360 - 180) * d, th = Math.asin(EE.M * Math.sin(lat * d)), t2 = th * th, t6 = t2 * t2 * t2;
  return [EE.R0 * l * Math.cos(th) / (EE.M * (EE.A1 + 3 * EE.A2 * t2 + t6 * (7 * EE.A3 + 9 * EE.A4 * t2))), EE.R0 * th * (EE.A1 + EE.A2 * t2 + t6 * (EE.A3 + EE.A4 * t2))];
}
function eeInv(x, y) {
  x /= EE.R0; y /= EE.R0; let th = y;
  for (let k = 0; k < 12; k++) { const t2 = th * th, t6 = t2 * t2 * t2, f = th * (EE.A1 + EE.A2 * t2 + t6 * (EE.A3 + EE.A4 * t2)) - y, df = EE.A1 + 3 * EE.A2 * t2 + t6 * (7 * EE.A3 + 9 * EE.A4 * t2); th -= f / df; if (Math.abs(f) < 1e-12) break; }
  const t2 = th * th, t6 = t2 * t2 * t2, l = EE.M * x * (EE.A1 + 3 * EE.A2 * t2 + t6 * (7 * EE.A3 + 9 * EE.A4 * t2)) / Math.cos(th), d = 180 / Math.PI;
  return [((l * d + EE.L0 + 540) % 360) - 180, Math.asin(Math.max(-1, Math.min(1, Math.sin(th) / EE.M))) * d, Math.abs(l) <= Math.PI + 1e-9];
}
function projectLL(lon, lat) { const [x, y] = eeFwd(lon, lat); return [x - G.X0, G.Y1 - y + R]; }
function pickHex(x, y) {
  const r0 = Math.round((y - R) / (1.5 * R)); let best = -1, bd = 1e18;
  for (let r = r0 - 1; r <= r0 + 1; r++) { if (r < 0 || r >= ROWS) continue; const c0 = Math.round(x / HW - 0.5 * (r & 1));
    for (let c = c0 - 1; c <= c0 + 1; c++) { if (c < 0 || c >= COLS) continue; const i = r * COLS + c, dd = (HX[i] - x) ** 2 + (HY[i] - y) ** 2; if (dd < bd) { bd = dd; best = i; } } }
  return best;
}
function neighbors(i) {
  const r = (i / COLS) | 0, c = i % COLS, o = [];
  const d = (r & 1) ? [[0,-1],[0,1],[-1,0],[-1,1],[1,0],[1,1]] : [[0,-1],[0,1],[-1,-1],[-1,0],[1,-1],[1,0]];
  for (const [dr, dc] of d) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) o.push(rr * COLS + cc); }
  return o;
}
const isLand = i => TER[i] >= 3;

// ---------- time series ----------
function sv(arr, t) { const f = Math.max(0, Math.min(arr.length - 1, (t - YRS0) / YSTEP)), i = Math.floor(f), u = f - i; return i + 1 < arr.length ? arr[i] * (1 - u) + arr[i + 1] * u : arr[i]; }
function cval(code, key, t) { const s = S.countries[code]; return s ? sv(s[key], t) : null; }
// names cities really had: [until year, name], oldest first; after the last entry the game's modern name
const HISTNAMES = {"St. Petersburg":[[1914,"St. Petersburg"],[1924,"Petrograd"],[1991,"Leningrad"]],"Volgograd":[[1925,"Tsaritsyn"],[1961,"Stalingrad"]],"Nizhny Novgorod":[[1932,"Nizhny Novgorod"],[1990,"Gorky"]],"Samara":[[1935,"Samara"],[1991,"Kuybyshev"]],"Istanbul":[[1930,"Constantinople"]],"Izmir":[[1930,"Smyrna"]],"Thessaloniki":[[1912,"Salonica"]],"Mumbai":[[1995,"Bombay"]],"Chennai":[[1996,"Madras"]],"Kolkata":[[2001,"Calcutta"]],"Bengaluru":[[2014,"Bangalore"]],"Pune":[[1978,"Poona"]],"Kanpur":[[1948,"Cawnpore"]],"Varanasi":[[1956,"Benares"]],"Kochi":[[1996,"Cochin"]],"Ho Chi Minh City":[[1976,"Saigon"]],"Jakarta":[[1942,"Batavia"]],"Yangon":[[1989,"Rangoon"]],"Tokyo":[[1868,"Edo"]],"Seoul":[[1910,"Hanseong"],[1945,"Keijō"]],"Hanoi":[[1831,"Thăng Long"]],"Ulaanbaatar":[[1924,"Urga"]],"Almaty":[[1921,"Verny"],[1993,"Alma-Ata"]],"Bishkek":[[1926,"Pishpek"],[1991,"Frunze"]],"Dushanbe":[[1929,"Dushanbe"],[1961,"Stalinabad"]],"Tbilisi":[[1936,"Tiflis"]],"Donetsk":[[1924,"Yuzovka"],[1961,"Stalino"]],"Dnipro":[[1926,"Yekaterinoslav"],[2016,"Dnipropetrovsk"]],"Lviv":[[1772,"Lwów"],[1918,"Lemberg"],[1945,"Lwów"],[1991,"Lvov"]],"Gdansk":[[1945,"Danzig"]],"Wrocław":[[1945,"Breslau"]],"Szczecin":[[1945,"Stettin"]],"Bratislava":[[1919,"Pressburg"]],"Oslo":[[1925,"Christiania"]],"Tallinn":[[1918,"Reval"]],"Vilnius":[[1795,"Wilno"],[1920,"Vilna"],[1939,"Wilno"]],"Königsberg":[[1946,"Königsberg"],[9999,"Kaliningrad"]],"Kinshasa":[[1881,"Kinshasa"],[1966,"Léopoldville"]],"Lubumbashi":[[1966,"Élisabethville"]],"Maputo":[[1976,"Lourenço Marques"]],"Harare":[[1982,"Salisbury"]],"Toronto":[[1834,"York"]],"Ottawa":[[1855,"Bytown"]],"Makassar":[[1971,"Makassar"],[1999,"Ujung Pandang"]],"Kharkiv":[[1991,"Kharkov"]],"Kyiv":[[1991,"Kiev"]],"Odesa":[[1991,"Odessa"]],"Beijing":[[1928,"Peking"],[1949,"Peiping"]],"Guangzhou":[[1949,"Canton"]],"Taipei":[[1895,"Taipei"],[1945,"Taihoku"]],"Mbuji-Mayi":[[1966,"Bakwanga"]],"Dhaka":[[1982,"Dacca"]],"Mykolaiv":[[1991,"Nikolayev"]],"Chemnitz":[[1953,"Chemnitz"],[1990,"Karl-Marx-Stadt"]],"Novosibirsk":[[1926,"Novonikolayevsk"]],"Zaporizhzhia":[[1921,"Aleksandrovsk"],[1991,"Zaporozhye"]],"Chișinău":[[1812,"Chișinău"],[1918,"Kishinev"],[1940,"Chișinău"],[1991,"Kishinev"]],"Shenyang":[[1945,"Mukden"],[1949,"Shenyang"]],"Dalian":[[1905,"Dalny"],[1945,"Dairen"]],"Nanjing":[[1949,"Nanking"]],"Chongqing":[[1949,"Chungking"]],"Xi'an":[[1949,"Sian"]],"Tianjin":[[1949,"Tientsin"]],"Qingdao":[[1949,"Tsingtao"]],"Xiamen":[[1949,"Amoy"]],"Fuzhou":[[1949,"Foochow"]],"Suzhou":[[1949,"Soochow"]],"Hangzhou":[[1949,"Hangchow"]],"Wuhan":[[1927,"Hankow"]],"Ürümqi":[[1954,"Tihwa"]],"Pyongyang":[[1910,"Pyongyang"],[1945,"Heijō"]],"Busan":[[1910,"Busan"],[1945,"Fusan"]],"Daegu":[[1910,"Daegu"],[1945,"Taikyū"]],"Kaohsiung":[[1895,"Takau"],[1945,"Takao"]],"Ljubljana":[[1918,"Laibach"]],"Zagreb":[[1918,"Agram"]],"Rijeka":[[1945,"Fiume"]],"Timișoara":[[1919,"Temesvár"]],"Cluj-Napoca":[[1919,"Kolozsvár"],[1974,"Cluj"]],"Oradea":[[1919,"Nagyvárad"]],"Sibiu":[[1919,"Hermannstadt"]],"Brașov":[[1919,"Kronstadt"],[1950,"Brașov"],[1960,"Orașul Stalin"]],"Uzhhorod":[[1919,"Ungvár"],[1938,"Užhorod"],[1945,"Ungvár"],[1991,"Uzhgorod"]],"Chernivtsi":[[1775,"Cernăuți"],[1918,"Czernowitz"],[1940,"Cernăuți"],[1991,"Chernovtsy"]],"Vinnytsia":[[1991,"Vinnitsa"]],"Poznań":[[1793,"Poznań"],[1807,"Posen"],[1815,"Poznań"],[1919,"Posen"],[1939,"Poznań"],[1945,"Posen"]],"Łódź":[[1940,"Łódź"],[1945,"Litzmannstadt"]],"Helsinki":[[1917,"Helsingfors"]],"Turku":[[1917,"Åbo"]],"Astana":[[1961,"Akmolinsk"],[1992,"Tselinograd"],[1998,"Akmola"],[2019,"Astana"],[2022,"Nur-Sultan"]],"Ashgabat":[[1919,"Askhabad"],[1927,"Poltoratsk"],[1992,"Ashkhabad"]],"Antananarivo":[[1896,"Antananarivo"],[1975,"Tananarive"]],"Togliatti":[[1964,"Stavropol"]],"Naberezhnye Chelny":[[1982,"Naberezhnye Chelny"],[1988,"Brezhnev"]],"Severodvinsk":[[1938,"Sudostroy"],[1957,"Molotovsk"]],"Yerevan":[[1936,"Erivan"]],"Banda Aceh":[[1963,"Kutaraja"]],"Ankara":[[1930,"Angora"]],"Trabzon":[[1923,"Trebizond"]],"Plovdiv":[[1878,"Philippopolis"]],"Constanța":[[1878,"Küstendje"]],"Kitchener":[[1916,"Berlin"]],"Thunder Bay":[[1970,"Fort William"]],"Cap-Haïtien":[[1804,"Cap-Français"],[1811,"Cap-Haïtien"],[1820,"Cap-Henry"]],"Santo Domingo":[[1936,"Santo Domingo"],[1961,"Ciudad Trujillo"]],"Da Nang":[[1954,"Tourane"]],"Tel Aviv":[[1909,"Jaffa"]],"Islamabad":[[1961,"Rawalpindi"]]};
// more names, checked for the year each was given up (24 Dec 2026)
Object.assign(HISTNAMES, {
  // North America
  'San Francisco': [[1847, 'Yerba Buena']], 'Atlanta': [[1843, 'Terminus'], [1845, 'Marthasville']], 'Cincinnati': [[1790, 'Losantiville']], 'Nashville': [[1784, 'Nashborough']], 'Knoxville': [[1791, "White's Fort"]], 'Charleston': [[1783, 'Charles Town']],
  'Harrisburg': [[1785, "Harris's Ferry"]], 'Allentown': [[1838, 'Northampton']], 'Salt Lake City': [[1868, 'Great Salt Lake City']], 'Spokane': [[1891, 'Spokane Falls']], 'Kansas City': [[1853, 'Town of Kansas'], [1889, 'City of Kansas']], 'Greenville': [[1831, 'Pleasantburg']],
  'Pittsburgh': [[1758, 'Fort Duquesne']], 'Detroit': [[1760, 'Fort Pontchartrain'], [1796, 'Fort Detroit']], 'Buffalo': [[1810, 'New Amsterdam']], 'Rochester': [[1822, 'Rochesterville']], 'St. Augustine': [[1763, 'San Agustín'], [1784, 'St. Augustine'], [1821, 'San Agustín']],
  'Chattanooga': [[1838, "Ross's Landing"]], 'El Paso': [[1849, "Ponce's Ranch"], [1859, 'Franklin']], 'Des Moines': [[1857, 'Fort Des Moines']], 'Orlando': [[1857, 'Jernigan']], 'Tampa': [[1849, 'Fort Brooke']], 'Washington': [[1791, 'Georgetown']],
  'Winnipeg': [[1822, 'Fort Douglas'], [1873, 'Fort Garry']], 'Victoria': [[1852, 'Fort Victoria']], 'Calgary': [[1876, 'Fort Brisebois'], [1884, 'Fort Calgary']], 'Edmonton': [[1892, 'Fort Edmonton']], 'Vancouver': [[1886, 'Granville']], 'Kitchener': [[1833, 'Ebytown'], [1916, 'Berlin']], 'Saint John': [[1783, 'Portland Point'], [1785, 'Parrtown']],
  'Ciudad Juárez': [[1888, 'El Paso del Norte']], 'Morelia': [[1828, 'Valladolid']], 'Oaxaca': [[1821, 'Antequera']], 'Villahermosa': [[1916, 'San Juan Bautista']], 'Hermosillo': [[1828, 'Pitic']], 'Chihuahua': [[1718, 'San Francisco de Cuéllar'], [1823, 'San Felipe el Real']], 'Tuxtla Gutiérrez': [[1848, 'Tuxtla']],
  'Nuevo Laredo': [[1848, 'Laredo']], 'Ciudad Obregón': [[1928, 'Cajeme']], 'Lázaro Cárdenas': [[1970, 'Melchor Ocampo']], 'Saltillo': [[1827, 'Saltillo'], [1831, 'Leona Vicario']],
  // the Caribbean, Central and South America
  'Camagüey': [[1903, 'Puerto Príncipe']], 'Colón': [[1890, 'Aspinwall']], 'Port-au-Prince': [[1793, 'Port-au-Prince'], [1804, 'Port-Républicain']], 'Georgetown': [[1784, 'Longchamps'], [1812, 'Stabroek']], 'Bogotá': [[1819, 'Santa Fe de Bogotá'], [1991, 'Bogotá'], [2000, 'Santafé de Bogotá']],
  'Ouro Preto': [[1823, 'Vila Rica']], 'Belo Horizonte': [[1890, 'Curral del Rei'], [1897, 'Belo Horizonte'], [1901, 'Cidade de Minas']], 'Manaus': [[1856, 'Barra do Rio Negro']], 'Porto Alegre': [[1773, 'Porto dos Casais']], 'Punta Arenas': [[1927, 'Punta Arenas'], [1938, 'Magallanes']],
  // Europe and Russia
  'Budapest': [[1873, 'Buda and Pest']], 'Varna': [[1949, 'Varna'], [1956, 'Stalin']], 'Split': [[1918, 'Spalato']], 'Eisenhüttenstadt': [[1953, 'Fürstenberg (Oder)'], [1961, 'Stalinstadt']], 'Wolfsburg': [[1945, 'Stadt des KdF-Wagens']], 'Salzgitter': [[1951, 'Watenstedt-Salzgitter']], 'Wuppertal': [[1930, 'Elberfeld and Barmen']],
  'Strasbourg': [[1871, 'Strasbourg'], [1918, 'Strassburg'], [1940, 'Strasbourg'], [1944, 'Strassburg']], 'Gdynia': [[1939, 'Gdynia'], [1945, 'Gotenhafen']], 'Trondheim': [[1930, 'Trondhjem'], [1931, 'Nidaros']], 'Latina': [[1945, 'Littoria']], 'Murmansk': [[1917, 'Romanov-on-Murman']], 'Khabarovsk': [[1893, 'Khabarovka']],
  'St. Petersburg': [[1703, 'Nyen'], [1914, 'St. Petersburg'], [1924, 'Petrograd'], [1991, 'Leningrad']],
  // Asia; Chinese towns by the postal spelling of the time, as above
  'Yangon': [[1755, 'Dagon'], [1989, 'Rangoon']], 'Singapore': [[1942, 'Singapore'], [1945, 'Syonan-to']], 'Hue': [[1802, 'Phú Xuân']], 'Changchun': [[1932, 'Changchun'], [1945, 'Hsinking']], 'Kunming': [[1922, 'Yunnanfu']], 'Chengdu': [[1949, 'Chengtu']], 'Jinan': [[1949, 'Tsinan']], 'Ningbo': [[1949, 'Ningpo']],
  'Wenzhou': [[1949, 'Wenchow']], 'Yangzhou': [[1949, 'Yangchow']], 'Jingdezhen': [[1949, 'Kingtehchen']], 'Zhengzhou': [[1949, 'Chengchow']], 'Hefei': [[1912, 'Luchow'], [1949, 'Hofei']], 'Guiyang': [[1949, 'Kweiyang']], 'Lanzhou': [[1949, 'Lanchow']], 'Baotou': [[1949, 'Paotow']], 'Shijiazhuang': [[1949, 'Shihkiachwang']],
  'Tainan': [[1887, 'Taiwanfu']], 'Jamshedpur': [[1919, 'Sakchi']], 'Murshidabad': [[1704, 'Makhsudabad']], 'Mysore': [[2014, 'Mysore'], [9999, 'Mysuru']], 'Pondicherry': [[2006, 'Pondicherry'], [9999, 'Puducherry']], 'Visakhapatnam': [[1947, 'Vizagapatam']], 'Chittagong': [[1760, 'Islamabad'], [2018, 'Chittagong'], [9999, 'Chattogram']],
  // Africa and Australia
  'Kimberley': [[1873, 'New Rush']], 'Durban': [[1835, 'Port Natal']], 'Port Louis': [[1806, 'Port Louis'], [1810, 'Port Napoléon']], 'Monrovia': [[1824, 'Christopolis']], 'Douala': [[1884, 'Douala'], [1907, 'Kamerunstadt']], 'Darwin': [[1911, 'Palmerston']], 'Hobart': [[1881, 'Hobart Town']], 'Brisbane': [[1834, 'Moreton Bay']],
});
function cityName(c, y) { const h = HISTNAMES[c.n]; if (h && y != null) for (const [u, nm] of h) if (y < u) return nm; return c.n; }
function cityPop(c, t) {
  const Y = [1700, 1750, 1800, 1850, 1900, 1950, 2000, 2025, 2060];
  if (t <= 1700) return c.p[0];
  for (let k = 0; k < 8; k++) if (t <= Y[k + 1]) { const a = c.p[k], b = c.p[k + 1], u = (t - Y[k]) / (Y[k + 1] - Y[k]);
    if (a <= 0) { if (c.f && c.f >= Y[k] && c.f < Y[k + 1]) return t < c.f ? 0 : Math.max(0.3, b * Math.pow((t - c.f) / (Y[k + 1] - c.f), 1.15)); // a boomtown grows fast from its founding
      return u > 0.85 ? b * Math.pow((u - 0.85) / 0.15, 1.15) : 0; } // a newly founded town grows to its first recorded size
    return Math.exp(Math.log(a) * (1 - u) + Math.log(Math.max(b, 0.1)) * u); }
  return c.p[8];
}
let SNAP = null; // for every year from 1700, the number of the map in force
function snapIndex(t) { if (!SNAP || SNAP.of !== G.years) { const Y = G.years, o = new Uint16Array(Y[Y.length - 1] - YRS0 + 1); for (let i = 0, k = 0; i < o.length; i++) { while (k + 1 < Y.length && Y[k + 1] <= YRS0 + i) k++; o[i] = k; } o.of = Y; SNAP = o; }
  const i = Math.floor(t) - YRS0; return i <= 0 ? 0 : SNAP[i < SNAP.length ? i : SNAP.length - 1]; }

// ---------- where the people lived ----------
// Every land tile carries a share of the people of its present-day country. The towns of the game stand on their own tiles with their people of the year. The rest,
// the country people, are spread by soil and climate and by the towns within reach: land without a town for hundreds of miles is all but empty (Siberia, the
// American West before 1850). For 34 countries the censuses say how many lived in each great region; there the spread only decides within a region (tools/world/people).
const RURAL = { ep: 0.0081, al: 0.563, sg: 110.0, g0: 12.0, ka: 0.8, soil: [0.0, 0.0, 0.0, 1.0, 0.96, 1.221, 0.245, 0.14, 0.201, 0.029, 0.0, 0.497, 0.741, 0.658], reach: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.49, 1.0, 0.74, 1.49, 1.0, 1.0, 0.69, 1.0] }; // soil and reach by terrain, fitted to 109 known shares
let PLACE = null, LOCX = null, REGN = null, REGT = null; // country -> its tiles, towns and regions; tile -> its place in that list
function loadPeople(pe) { REGN = pe.regions; REGT = new Uint16Array(N); let i = 0; for (let k = 0; k < pe.tiles.length; k += 2) { if (pe.tiles[k]) REGT.fill(pe.tiles[k], i, i + pe.tiles[k + 1]); i += pe.tiles[k + 1]; }
  PLACE = {}; LOCX = new Int32Array(N).fill(-1); const n = {}; for (const h of LANDH) { const c = CTY[h]; if (c < 0) continue; const L = PLACE[c] || (PLACE[c] = { c, hx: [] }); LOCX[h] = L.hx.length; L.hx.push(h); }
  for (const x of CITIES) { const L = PLACE[CTY[x.h]]; if (L) (L.own = L.own || []).push(x); } }
function placeOf(c) { const L = PLACE[c]; if (!L || L.at) return L; // on first use: the towns within reach of every tile, and its region
  const n = L.hx.length, at = new Int32Array(n + 1), who = [], K = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const h of L.hx) { x0 = Math.min(x0, HX[h]); x1 = Math.max(x1, HX[h]); y0 = Math.min(y0, HY[h]); y1 = Math.max(y1, HY[h]); }
  const far = RURAL.sg * 8, near = CITIES.filter(q => HX[q.h] > x0 - far && HX[q.h] < x1 + far && HY[q.h] > y0 - far && HY[q.h] < y1 + far);
  L.hx.forEach((h, k) => { const sg = RURAL.sg * RURAL.reach[TER[h]], cut = sg * 5.5; for (const q of near) { const dx = HX[h] - HX[q.h], dy = HY[h] - HY[q.h]; if (dx > cut || dx < -cut || dy > cut || dy < -cut) continue; const d = Math.sqrt(dx * dx + dy * dy); if (d < cut) { who.push(q.k); K.push(Math.exp(-d / sg)); } } at[k + 1] = who.length; });
  L.at = at; L.who = Uint16Array.from(who); L.K = Float32Array.from(K); L.own = L.own || [];
  const code = CTAB[c], R_ = []; REGN.forEach((r, i) => { if (r[0] === code) R_.push(i + 1); });
  if (R_.length) { L.reg = Uint8Array.from(L.hx, h => R_.indexOf(REGT[h]) + 1); L.defs = R_.map(i => REGN[i - 1]);
    for (let k = 0; k < n; k++) if (!L.reg[k]) { let bd = 1e18, b = 1; for (let m = 0; m < n; m++) if (REGT[L.hx[m]] && L.reg[m]) { const dx = HX[L.hx[m]] - HX[L.hx[k]], dy = HY[L.hx[m]] - HY[L.hx[k]], d = dx * dx + dy * dy; if (d < bd) { bd = d; b = L.reg[m]; } } L.reg[k] = b; } } // a tile the map made into land for a port
  L.raw = {}; L.ppl = new Map(); return L; }
function ruralAt(L, dec) { let w = L.raw[dec]; if (w) return w; const n = L.hx.length, q = L.q || (L.q = {}); w = new Float32Array(n);
  const m = new Float32Array(CITIES.length); for (const k of new Set(L.who)) m[k] = Math.pow(Math.max(cityPop(CITIES[k], dec), .001), RURAL.al);
  for (let k = 0; k < n; k++) { let g = 0; for (let j = L.at[k]; j < L.at[k + 1]; j++) g += m[L.who[j]] * L.K[j]; g /= RURAL.g0; w[k] = RURAL.soil[TER[L.hx[k]]] * (RURAL.ep + g / (1 + g) * (1 + RURAL.ka * Math.log(1 + g))) + 1e-9; }
  return (L.raw[dec] = w); }
function regAt(d, t) { const Y = d[2], V = d[3]; if (t <= Y[0]) return V[0]; for (let k = 1; k < Y.length; k++) if (t <= Y[k]) return V[k - 1] * Math.pow(V[k] / V[k - 1], (t - Y[k - 1]) / (Y[k] - Y[k - 1])); return V[V.length - 1]; }
// thousands of people on every tile of a country in year t, in the order of PLACE[c].hx
function peopleOf(c, t) { const L = placeOf(c), s = CINFO[c].s; if (!L || !s) return null; let o = L.ppl.get(t); if (o) return o;
  const n = L.hx.length, P = sv(s.pop, t) * s.f / 1000, w = ruralAt(L, Math.round(t / 10) * 10); o = new Float32Array(n);
  let U = 0; for (const x of L.own) U += cityPop(x, t); const kk = U > 0 ? Math.min(1, .85 * P / U) : 0; for (const x of L.own) o[LOCX[x.h]] += cityPop(x, t) * kk; const rest = P - U * kk;
  if (!L.reg) { let W = 0; for (let k = 0; k < n; k++) W += w[k]; const f = rest / W; for (let k = 0; k < n; k++) o[k] += w[k] * f; }
  else { const m = L.defs.length, T = L.defs.map(d => regAt(d, t)), sum = T.reduce((a, b) => a + b, 0), ur = new Float64Array(m), W = new Float64Array(m); for (let k = 0; k < n; k++) { ur[L.reg[k] - 1] += o[k]; W[L.reg[k] - 1] += w[k]; }
    const ru = T.map((v, i) => { const g = v / sum * P; return W[i] > 0 ? Math.max(g - ur[i], .12 * g) : 0; }), S_ = ru.reduce((a, b) => a + b, 0); for (let k = 0; k < n; k++) { const i = L.reg[k] - 1; o[k] += w[k] / W[i] * ru[i] * rest / S_; } }
  if (L.ppl.size > 24) L.ppl.delete(L.ppl.keys().next().value); L.ppl.set(t, o); return o; }
// a set of tiles as [country, its tiles there]; the figures of such a set in a year
function tilesBy(hexes) { const m = new Map(); for (const h of hexes) { const c = CTY[h]; if (c < 0 || LOCX[h] < 0) continue; const a = m.get(c); if (a) a.push(h); else m.set(c, [h]); } return [...m]; }
function aggShares(shares, t) {
  let pop = 0, gdp = 0, le = 0, lit = 0;
  for (const [c, hx] of shares) { const s = CINFO[c].s, o = s && peopleOf(c, t); if (!o) continue; let p = 0; if (hx.length === o.length) p = sv(s.pop, t) * s.f; else { for (const h of hx) p += o[LOCX[h]]; p *= 1000; } pop += p; gdp += p * sv(s.gdp, t); le += p * sv(s.le, t); lit += p * sv(s.lit, t); }
  return pop > 0 ? { pop, gdp, gdppc: gdp / pop, le: le / pop, lit: lit / pop } : { pop: 0, gdp: 0, gdppc: 0, le: 0, lit: 0 };
}
// all states and peoples of a year at once: Map(number of the state -> its figures)
const polCache = new Map();
function politiesAt(t) { let M = polCache.get(t); if (M) return M; const arr = POL[snapIndex(t)], A = new Map();
  for (const cc in PLACE) { const c = +cc, s = CINFO[c].s, L = PLACE[c], o = s && peopleOf(c, t); if (!o) continue; const g = sv(s.gdp, t), le = sv(s.le, t), li = sv(s.lit, t); let lp = -9, a = null;
    for (let k = 0; k < o.length; k++) { const p = arr[L.hx[k]]; if (p < 0) continue; if (p !== lp) { a = A.get(p); if (!a) A.set(p, a = [0, 0, 0, 0]); lp = p; } const v = o[k]; a[0] += v; a[1] += v * g; a[2] += v * le; a[3] += v * li; } }
  M = new Map(); for (const [p, a] of A) M.set(p, a[0] > 0 ? { pop: a[0] * 1000, gdp: a[1] * 1000, gdppc: a[1] / a[0], le: a[2] / a[0], lit: a[3] / a[0] } : { pop: 0, gdp: 0, gdppc: 0, le: 0, lit: 0 });
  if (polCache.size > 40) polCache.delete(polCache.keys().next().value); polCache.set(t, M); return M; }
function polityStats(p, t) { const r = politiesAt(t).get(+p); if (r) return r;
  // a state that exists only in this game (e.g. the Confederate States if you let the South go): measured from the land it holds
  if (typeof state !== 'undefined' && state && state.lost) { const hx = []; for (const h in state.lost) if (state.lost[h] === p) hx.push(+h); if (hx.length) return aggShares(tilesBy(hx), t); }
  return null; }
// one state through the years, without counting all the others
function polityOver(p, years, key) { return years.map(y => { const arr = POL[snapIndex(y)], hx = []; for (const i of LANDH) if (arr[i] === p) hx.push(i); return hx.length ? aggShares(tilesBy(hx), y)[key] : null; }); }
function pcode(p) { return G.pnames[p]; }
function eraName(code, t) { const e = ERA_NAMES[code]; if (!e) return code; let n = e[0][1]; e.forEach(([y, nm]) => { if (t >= y) n = nm; }); return n; }
function pdisplay(p, t) { const c = pcode(p); return ERA_NAMES[c] ? eraName(c, t) : c; }
function hashCol(str, native) { let h = 0; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return native ? `hsl(${25 + h % 30},${18 + h % 14}%,${38 + (h >> 4) % 16}%)` : `hsl(${h % 360},${45 + (h >> 3) % 25}%,${48 + (h >> 6) % 14}%)`; }
const pcolCache = {};
function pcolor(p) { if (pcolCache[p]) return pcolCache[p]; const c = pcode(p); return (pcolCache[p] = POLITY_COLORS[c] || POL.colors[p] || hashCol(c, NATIVE.has(p))); }

// ---- the land of a nation: every tile the map gives to its names, and to rebels who held a part of it for a time (nat.rebels: the Confederate States, the Taiping). Where a nation was ruled or occupied by others for a while, it is measured by the land of the year named here
const LAND_OF_YEAR = { PRU: [[1758, 1762, 1757], [1945, 1949, 1949]], SWE: [[1714, 1721, 1713]], FRA: [[1914, 1918, 1913], [1940, 1945, 1939]], RUS: [[1941, 1945, 1940]], CHN: [[1937, 1945, 1936]], SAR: [[1917, 1918, 1916]], AUT: [[1938, 1945, 1937]], NLD: [[1810, 1814, 1809], [1940, 1945, 1939]], DNK: [[1940, 1945, 1939]], ETH: [[1936, 1941, 1935]], KOR: [[1910, 1945, 1909]], VNM: [[1884, 1945, 1883]],
  MMR: [[1886, 1948, 1948]], MUG: [[1803, 1858, 1802]] }; // the last Mughals kept only Delhi under the Company; from 1858 to 1947 the nation is the India that Britain ruled
function landYear(nat, t) { let y = Math.max(t, nat.start); for (const [a, b, m] of LAND_OF_YEAR[nat.id] || []) if (y >= a && y < b) y = m; return y; }
const isRaj = (nat, y) => nat.id === 'MUG' && y >= 1858 && y < 1947;
function nationHexes(nat, t) {
  const y = landYear(nat, t), codes = new Set(isRaj(nat, y) ? ['GBR'] : nat.codes.concat(nat.rebels || [])), pid = new Set(G.pnames.map((n, k) => codes.has(n) ? k : -1).filter(k => k >= 0));
  const raj = isRaj(nat, y) && new Set(['IND', 'PAK', 'BGD'].map(c => CTAB.indexOf(c))), scan = s => { const arr = POL[s], o = []; for (const i of LANDH) if (pid.has(arr[i]) && (!raj || raj.has(CTY[i]))) o.push(i); return o; };
  const si = snapIndex(y); let res = scan(si); for (let d = 1; !res.length && d < G.years.length; d++) { if (si + d < G.years.length) res = scan(si + d); if (!res.length && si - d >= 0) res = scan(si - d); } // no land at all: the nearest year that has some
  return res;
}
const llCache = {};
function llOf(i) { // lon/lat of a hex centre
  if (llCache[i]) return llCache[i];
  const [lon, lat] = eeInv(HX[i] + G.X0, G.Y1 - (HY[i] - R)); return (llCache[i] = [lon, lat]);
}
const natHexCache = {};
function nationHexesC(nat, t) { const y = landYear(nat, t), key = nat.id + ':' + snapIndex(y) + (isRaj(nat, y) ? 'r' : ''); return natHexCache[key] || (natHexCache[key] = nationHexes(nat, t)); }
const natShareCache = {};
function nationShares(nat, t) { const hx = nationHexesC(nat, t), key = nat.id + ':' + snapIndex(landYear(nat, t)) + ':' + hx.length; return natShareCache[key] || (natShareCache[key] = tilesBy(hx)); }
// ---- home and overseas. A nation's people, income per person, life expectancy and literacy are those of its home
// territory: the land joined to its capital, allowing a hop over one sea tile (so Japan's islands, Britain and Ireland,
// Denmark's islands count as one). Colonies beyond the sea are kept apart in `col`, so that British India does not
// turn Britain into a poor and illiterate country on paper. Land empires (Russia, the Qing, the Ottomans) are all home.
const NAT_CAPITAL = { GBR: 'London', FRA: 'Paris', ESP: 'Madrid', PRT: 'Lisbon', NLD: 'Amsterdam', DNK: 'Copenhagen', SWE: 'Stockholm', RUS: 'Moscow', TUR: 'Istanbul', AUT: 'Vienna', PRU: 'Berlin', SAR: 'Turin',
  USA: 'Washington', MEX: 'Mexico City', CAN: 'Ottawa', CHN: 'Beijing', JPN: 'Tokyo', MUG: 'Delhi', IRN: 'Tehran', KOR: 'Seoul', THA: 'Bangkok', ETH: 'Addis Ababa', EGY: 'Cairo', BRA: 'Rio de Janeiro', ARG: 'Buenos Aires', AUS: 'Sydney' };
const HOME_ALSO = { DNK: ['NOR'] };   // the twin kingdom: Norway was home, not a colony
// Land held only by arms, for the years of a great war: it is counted with the lands abroad, not with the people of the home country
const HOME_OF_YEAR = { FRA: [[1945, 1949, 1939]], PRU: [[1914, 1918, 1913], [1939, 1945, 1938]], AUT: [[1914, 1918, 1913]], SAR: [[1939, 1945, 1938]], RUS: [[1914, 1918, 1913]] };
function homeYear(nat, t) { for (const [a, b, m] of HOME_OF_YEAR[nat.id] || []) if (t >= a && t < b) return m; return 0; }
const homeCache = new Map();
function homeSplit(hx, nat, t, ver = '') {
  const key = nat.id + ':' + snapIndex(t) + ':' + hx.length + ':' + ver; let r = homeCache.get(key); if (r) return r;
  const S0 = hx instanceof Set ? hx : new Set(hx), hy = homeYear(nat, t), H = hy ? new Set(nationHexesC(nat, hy)) : null, occ = H ? new Set(nationHexesC(nat, t).filter(i => !H.has(i))) : null;
  const S = occ && occ.size ? new Set([...S0].filter(i => !occ.has(i))) : S0; let start = -1;
  const cap = CITIES.find(c => c.n === NAT_CAPITAL[nat.id]); if (cap && S.has(cap.h)) start = cap.h;
  if (start < 0) { let best = -1; for (const c of CITIES) if (S.has(c.h)) { const p = cityPop(c, t); if (p > best) { best = p; start = c.h; } } }
  if (start < 0) { r = { home: [...S0], over: [] }; homeCache.set(key, r); return r; }
  const seen = new Set([start]), q = [start], also = new Set((HOME_ALSO[nat.id] || []).map(c => CTAB.indexOf(c)));
  if (cap && start === cap.h && CTY[start] >= 0) also.add(CTY[start]);   // every island of the capital's own country is home (Indonesia, the Philippines, Hawaii), however far by sea
  if (also.size) for (const i of S) if (also.has(CTY[i]) && !seen.has(i)) { seen.add(i); q.push(i); }
  for (let k = 0; k < q.length; k++) for (const j of neighbors(q[k])) {
    if (S.has(j)) { if (!seen.has(j)) { seen.add(j); q.push(j); } }
    else if (TER[j] <= 2) for (const m of neighbors(j)) if (S.has(m) && !seen.has(m)) { seen.add(m); q.push(m); } }
  r = { home: q, over: [...S0].filter(i => !seen.has(i)) }; if (homeCache.size > 400) homeCache.clear(); homeCache.set(key, r); return r;
}
function realOfHexes(hx, nat, t, ver, whole) {
  const sp = homeSplit(hx, nat, t, ver); if (!sp.over.length) return whole();
  const h = aggShares(tilesBy(sp.home), t), o = aggShares(tilesBy(sp.over), t); h.col = { pop: o.pop, gdp: o.gdp }; return h;
}
function nationReal(nat, t) { return realOfHexes(nationHexesC(nat, t), nat, t, '', () => aggShares(nationShares(nat, t), t)); }
function nationCities(nat, t) { const hs = new Set(nationHexesC(nat, t)); return CITIES.filter(c => hs.has(c.h) && cityPop(c, t) > 0).sort((a, b) => cityPop(b, t) - cityPop(a, t)); }

// ===================== FORMAT =====================
const fmtN = v => v >= 999.5e6 ? (v / 1e9).toFixed(v >= 1e10 ? 1 : 2) + 'B' : v >= 999500 ? (v / 1e6).toFixed(v >= 1e8 ? 0 : v >= 1e7 ? 1 : 2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v >= 1e5 ? 0 : 1) + 'K' : Math.round(v) + '';
const fmt$ = v => '$' + (v >= 1e12 ? (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? (v / 1e9).toFixed(v >= 1e11 ? 0 : 1) + 'B' : (v / 1e6).toFixed(0) + 'M');
const fmtPc = v => '$' + Math.round(v).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = s => document.querySelector(s);

// ===================== RENDER =====================
const cv = document.getElementById('map'), ctx = cv.getContext('2d');
let DPR = 1, VW = 0, VH = 0;
const cam = { x: 6000, y: 3600, s: 0.1 };
let MAPW, MAPH;
const base = document.createElement('canvas'), bctx = base.getContext('2d');
let BS = 0.25; // base canvas px per km
let baseKey = '';
const view = { lens: 'political', year: 1700, sel: null, highlight: null, player: null, override: null, ovVer: 0 };
// territory changed by the player's wars & treaties overrides the historical snapshot for the current year
let polSi = -1, polMap = null;
function polAt(si, i) { const o = view.override; if (o && si === snapIndex(view.year)) { const v = o.get(i); if (v !== undefined) return v; } if (si !== polSi) { polMap = POL[si]; polSi = si; } return polMap[i]; }

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2); VW = cv.clientWidth; VH = cv.clientHeight;
  cv.width = VW * DPR; cv.height = VH * DPR; draw();
}
function fitView(region) {
  MAPW = HW * (COLS + 0.5); MAPH = 1.5 * R * ROWS + R;
  let b = region || [0, 0, MAPW, MAPH * 0.86];
  cam.s = Math.min(VW / (b[2] - b[0]), VH / (b[3] - b[1])) * 0.98; cam.x = (b[0] + b[2]) / 2; cam.y = (b[1] + b[3]) / 2; clampCam();
}
function clampCam() { const minS = Math.min(VW / MAPW, VH / MAPH) * 0.9; cam.s = Math.max(minS, Math.min(cam.s, 1.6)); cam.x = Math.max(0, Math.min(MAPW, cam.x)); cam.y = Math.max(0, Math.min(MAPH, cam.y)); }

// colour scales
function lerpCol(stops, u) { u = Math.max(0, Math.min(1, u || 0)); const n = stops.length - 1, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, a = stops[k], b = stops[k + 1];
  return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`; }
const SC_GOLD = [[40, 38, 48], [92, 66, 120], [190, 90, 90], [240, 170, 70], [255, 240, 170]];
const SC_TEAL = [[45, 30, 40], [120, 50, 60], [200, 140, 70], [120, 190, 120], [80, 210, 220]];
const SC_BLUE = [[50, 35, 30], [140, 90, 50], [200, 180, 110], [90, 170, 200], [180, 230, 255]];
const SC_INFERNO = [[0, 0, 4], [87, 16, 110], [188, 55, 84], [249, 142, 9], [252, 255, 164]];
const SC_INCOME = [[38, 24, 10], [105, 66, 24], [178, 120, 42], [232, 186, 86], [255, 246, 204]];
const SC_VIRIDIS = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
const SC_CIVIDIS = [[0, 32, 77], [65, 77, 108], [124, 123, 120], [187, 175, 113], [255, 234, 70]];
const SC_DIVERGE = [[178, 45, 45], [222, 140, 110], [232, 229, 210], [120, 190, 125], [25, 130, 85]];
const LENSES = {
  political: { n: 'Political' }, terrain: { n: 'Terrain' },
  population: { n: 'Population', ic: '👥', unit: 'people per km²', scale: SC_INFERNO, v: (i, t) => hexDensity(i, t), tr: v => Math.log10(Math.max(v, 0.1) / 0.3) / Math.log10(3000 / 0.3), legend: ['0.3', '3', '30', '300', '3000'], src: 'Gapminder & UN WPP via Our World in Data, national censuses; cities: Chandler, Bairoch, UN WUP' },
  prosperity: { n: 'Prosperity', ic: '$', unit: 'GDP per person (2011 $)', scale: SC_INCOME, v: (i, t) => hexC(i, 'gdp', t), tr: v => Math.log10(v / 400) / Math.log10(250), legend: ['$400', '$2K', '$10K', '$40K', '$100K'], src: 'Maddison Project Database 2020' },
  growth: { n: 'Economic growth', ic: '↗', unit: 'GDP per person, % a year over 20 years', scale: SC_DIVERGE, v: (i, t) => { const a = hexC(i, 'gdp', Math.max(1700, t - 20)), b = hexC(i, 'gdp', t); return a && b && t - 20 >= 1700 ? (Math.pow(b / a, 1 / 20) - 1) * 100 : null; }, tr: v => (v + 2) / 8, legend: ['−2%', '0%', '+2%', '+4%', '+6%'], src: 'Maddison Project Database 2020' },
  popgrowth: { n: 'Population growth', ic: '⇡', unit: 'people, % a year over 20 years', scale: SC_DIVERGE, v: (i, t) => { const a = hexDensity(i, Math.max(1700, t - 20)), b = hexDensity(i, t); return a && b && t - 20 >= 1700 ? (Math.pow(b / a, 1 / 20) - 1) * 100 : null; }, tr: v => (v + 1) / 4, legend: ['−1%', '0%', '+1%', '+2%', '+3%'], src: 'Gapminder & UN WPP via Our World in Data' },
  output: { n: 'Economic density', ic: '⚒', unit: 'GDP per km² (2011 $)', scale: SC_INFERNO, v: (i, t) => { const d = hexDensity(i, t), g = hexC(i, 'gdp', t); return d && g ? d * g : null; }, tr: v => Math.log10(Math.max(v, 1) / 1e3) / Math.log10(1e5), legend: ['$1K', '$10K', '$100K', '$1M', '$100M'], src: 'Maddison 2020 × population density' },
  health: { n: 'Life expectancy', ic: '✚', unit: 'years at birth', scale: SC_VIRIDIS, v: (i, t) => hexC(i, 'le', t), tr: v => (v - 25) / 60, legend: ['25', '40', '55', '70', '85'], src: 'Gapminder, UN WPP & IHME via Our World in Data' },
  literacy: { n: 'Literacy', ic: '✒', unit: '% of adults', scale: SC_CIVIDIS, v: (i, t) => hexC(i, 'lit', t), tr: v => v / 100, legend: ['0%', '25%', '50%', '75%', '100%'], src: 'National censuses and UNESCO; before the first count estimates from signatures and church books' },
  elevation: { n: 'Elevation', ic: '▲', unit: 'metres (approx.)', scale: [[34, 92, 60], [120, 150, 80], [190, 165, 110], [150, 110, 80], [245, 245, 250]], v: (i) => G.elev[i] * 10, tr: v => Math.sqrt(v / 3500), legend: ['0', '220', '900', '2000', '3500'], src: 'Natural Earth relief, generalised to the hex grid' },
};
// what a country's series says of a tile; nothing where a people without a state lived, whom those series do not count
function hexC(i, key, t) { const c = CTY[i]; if (c < 0 || !CINFO[c].s) return null; const p = polAt(snapIndex(t), i); return p < 0 || NATIVE.has(p) ? null : sv(CINFO[c].s[key], t); }
let HEXAREA = 1;
function hexDensity(i, t) { const c = CTY[i]; if (c < 0 || !CINFO[c].s || LOCX[i] < 0) return null; return peopleOf(c, t)[LOCX[i]] * 1000 / HEXAREA; }

function hexPath(g, x, y, r) { g.moveTo(x + r * 0.866, y - r * 0.5); g.lineTo(x + r * 0.866, y + r * 0.5); g.lineTo(x, y + r); g.lineTo(x - r * 0.866, y + r * 0.5); g.lineTo(x - r * 0.866, y - r * 0.5); g.lineTo(x, y - r); g.closePath(); }
function noise(i) { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.min(255, r * f) | 0; g = Math.min(255, g * f) | 0; b = Math.min(255, b * f) | 0; return `rgb(${r},${g},${b})`; }
function mix(h1, h2, u) { const p = s => s.startsWith('#') ? [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)] : s.match(/\d+(\.\d+)?/g).map(Number);
  let a = p(h1), b = h2.startsWith('hsl') ? hsl2rgb(h2) : p(h2); return `rgb(${a[0] * (1 - u) + b[0] * u | 0},${a[1] * (1 - u) + b[1] * u | 0},${a[2] * (1 - u) + b[2] * u | 0})`; }
function hsl2rgb(s) { let [h, sat, l] = s.match(/[\d.]+/g).map(Number); sat /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
const terCache = [];
function terColor(i) { if (terCache[i]) return terCache[i]; const t = TER[i]; const f = 0.92 + noise(i) * 0.16; return (terCache[i] = shade(TER_COL[t], t < 3 ? 1 : f)); }

function hexFill(i, si, t) {
  const tr = TER[i];
  if (tr < 3) return terColor(i);
  const L = view.lens;
  if (L === 'terrain') return terColor(i);
  if (L === 'political') {
    const p = polAt(si, i);
    if (CTY[i] < 0 && p < 0) return shade(TER_COL[tr], 0.55);
    if (p < 0) return mix(terColor(i), '#777064', 0.25);
    return mix(terColor(i), pcolor(p), NATIVE.has(p) ? 0.28 : 0.42);
  }
  const lz = LENSES[L], v = lz.v(i, t);
  if (v == null) return shade(TER_COL[tr], 0.45);
  return lerpCol(lz.scale, lz.tr(v));
}

function polOf(i, si) { return isLand(i) ? polAt(si, i) : -2; }
function renderHexes(g, scale, ox, oy, i0, i1, rowsRange, colsRange, detail) {
  const t = view.year, si = snapIndex(t), r = R * scale;
  const [ra, rb] = rowsRange, [ca, cb] = colsRange;
  for (let rr = ra; rr <= rb; rr++) for (let cc = ca; cc <= cb; cc++) {
    const i = rr * COLS + cc, x = HX[i] * scale - ox, y = HY[i] * scale - oy;
    g.fillStyle = hexFill(i, si, t); g.beginPath(); hexPath(g, x, y, r + 0.6); g.fill();
  }
  // grid lines + decorations when zoomed
  if (detail) {
    g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.10)';
    for (let rr = ra; rr <= rb; rr++) for (let cc = ca; cc <= cb; cc++) { const i = rr * COLS + cc; if (TER[i] < 2 && TER[i] === 0) continue; g.beginPath(); hexPath(g, HX[i] * scale - ox, HY[i] * scale - oy, r); g.stroke(); }
    if (view.lens === 'political' || view.lens === 'terrain') for (let rr = ra; rr <= rb; rr++) for (let cc = ca; cc <= cb; cc++) { const i = rr * COLS + cc; decorate(g, i, HX[i] * scale - ox, HY[i] * scale - oy, r); }
  }
  // borders
  if (view.lens !== 'terrain') {
    const lw = Math.max(1.2, r * 0.16);
    for (let rr = ra; rr <= rb; rr++) for (let cc = ca; cc <= cb; cc++) {
      const i = rr * COLS + cc; if (!isLand(i)) continue; const p = polAt(si, i); if (p < 0) continue;
      const x = HX[i] * scale - ox, y = HY[i] * scale - oy;
      for (const j of neighbors(i)) { const q = polOf(j, si); if (q === p) continue;
        const a = Math.atan2(HY[j] - HY[i], HX[j] - HX[i]);
        const inset = view.lens === 'political' ? lw * 0.5 : 0;
        const cx = x + Math.cos(a) * -inset, cy = y + Math.sin(a) * -inset;
        g.strokeStyle = view.lens === 'political' ? (NATIVE.has(p) ? 'rgba(80,60,40,0.55)' : shade(pcolor(p).startsWith('#') ? pcolor(p) : rgbHex(pcolor(p)), 1.05)) : 'rgba(20,15,10,0.5)';
        g.lineWidth = view.lens === 'political' ? (NATIVE.has(p) ? lw * 0.5 : lw) : Math.max(0.6, lw * 0.35);
        g.beginPath(); g.moveTo(cx + Math.cos(a - Math.PI / 6) * r, cy + Math.sin(a - Math.PI / 6) * r); g.lineTo(cx + Math.cos(a + Math.PI / 6) * r, cy + Math.sin(a + Math.PI / 6) * r); g.stroke();
      }
    }
  }
}
function rgbHex(s) { const v = s.startsWith('hsl') ? hsl2rgb(s) : s.match(/\d+/g).map(Number); return '#' + v.map(x => (x | 0).toString(16).padStart(2, '0')).join(''); }
function decorate(g, i, x, y, r) {
  const t = TER[i]; if (r < 7) return;
  if (t === 12) { g.fillStyle = 'rgba(70,60,52,0.85)'; g.beginPath(); g.moveTo(x - r * .55, y + r * .35); g.lineTo(x - r * .1, y - r * .45); g.lineTo(x + r * .35, y + r * .35); g.fill();
    g.fillStyle = 'rgba(240,240,245,0.9)'; g.beginPath(); g.moveTo(x - r * .24, y - r * .2); g.lineTo(x - r * .1, y - r * .45); g.lineTo(x + r * .04, y - r * .2); g.fill();
    g.fillStyle = 'rgba(90,80,70,0.8)'; g.beginPath(); g.moveTo(x + r * .05, y + r * .35); g.lineTo(x + r * .35, y - r * .1); g.lineTo(x + r * .62, y + r * .35); g.fill(); }
  else if (t === 11) { g.strokeStyle = 'rgba(70,60,40,0.5)'; g.lineWidth = Math.max(1, r * .07); g.beginPath(); g.arc(x - r * .2, y + r * .2, r * .28, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(x + r * .25, y + r * .1, r * .22, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  else if (t === 5 || t === 6 || t === 7) { g.fillStyle = t === 6 ? 'rgba(25,55,35,0.75)' : 'rgba(30,70,30,0.7)'; const n = noise(i * 3);
    for (const [dx, dy] of [[-.3, .1], [.15, -.15], [.3, .25], [-.05, .35]]) { const tx = x + dx * r + (n - .5) * r * .2, ty = y + dy * r; g.beginPath();
      if (t === 6) { g.moveTo(tx, ty - r * .25); g.lineTo(tx + r * .12, ty + r * .08); g.lineTo(tx - r * .12, ty + r * .08); } else g.arc(tx, ty, r * .13, 0, 7); g.fill(); } }
  else if (t === 8) { g.fillStyle = 'rgba(150,120,70,0.35)'; g.beginPath(); g.ellipse(x, y + r * .15, r * .4, r * .1, 0, 0, 7); g.fill(); }
  else if (t === 13) { g.strokeStyle = 'rgba(60,110,130,0.6)'; g.lineWidth = Math.max(1, r * .06); for (const dy of [-.15, .1, .32]) { g.beginPath(); g.moveTo(x - r * .35, y + dy * r); g.lineTo(x + r * .35, y + dy * r); g.stroke(); } }
  else if (t === 3 && view.lens === 'terrain' && noise(i * 7) < .4) { g.strokeStyle = 'rgba(110,100,40,0.35)'; g.lineWidth = Math.max(1, r * .05); for (const dx of [-.25, 0, .25]) { g.beginPath(); g.moveTo(x + dx * r, y - r * .3); g.lineTo(x + dx * r, y + r * .3); g.stroke(); } }
}
function drawRivers(g, scale, ox, oy) {
  g.strokeStyle = 'rgba(70,140,200,0.85)'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const rv of G.rivers) { g.lineWidth = Math.max(0.6, (7 - rv[0]) * 0.35 * Math.max(1, scale * 3)); g.beginPath();
    for (let k = 1; k < rv.length; k += 2) { const x = rv[k] * scale - ox, y = (rv[k + 1] + R) * scale - oy; k === 1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
}
function renderBase() {
  const key = view.lens + ':' + (view.lens === 'political' || view.lens === 'terrain' ? snapIndex(view.year) : Math.round(view.year)) + ':' + view.ovVer;
  if (key === baseKey) return; baseKey = key;
  const W0 = Math.min(3072, 4096); BS = W0 / MAPW; base.width = W0; base.height = Math.ceil(MAPH * BS);
  bctx.fillStyle = TER_COL[0]; bctx.fillRect(0, 0, base.width, base.height);
  renderHexes(bctx, BS, 0, 0, 0, N, [0, ROWS - 1], [0, COLS - 1], false);
  drawRivers(bctx, BS, 0, 0);
}
let drawPending = false;
// the map's look ages with the year: engraved sepia in the 1700s, ink-and-colour atlas in the 1800s, clean modern cartography, a cool projected-future tint after 2025
function eraStyle(y) { const sep = Math.max(0, Math.min(0.15, (1850 - y) / 1000)), fut = Math.max(0, Math.min(1, (y - 2025) / 30));
  const b = document.body.style; b.setProperty('--map-filter', `sepia(${sep.toFixed(3)}) saturate(${(1 - sep * 0.35 + fut * 0.1).toFixed(3)}) contrast(${(1 + fut * 0.06).toFixed(3)})`);
  b.setProperty('--vig', (0.08 + sep * 0.8).toFixed(3)); b.setProperty('--fut', (fut * 0.5).toFixed(3)); }
function draw() { eraStyle(view.year); if (view.is3D && window.V3) { V3.update(); return; } if (drawPending) return; drawPending = true; requestAnimationFrame(() => { drawPending = false; drawNow(); }); }
function drawNow() {
  if (!G) return; if (view.is3D && window.V3) { V3.update(); return; }
  const g = ctx; g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const s = cam.s, ox = cam.x * s - VW / 2, oy = cam.y * s - VH / 2, card = window.MapGL && MapGL.paint(s, ox, oy); // painted by the graphics card where there is one (mapgl.js)
  if (card) { g.clearRect(0, 0, VW, VH); MapGL.globe(g, s, ox, oy); MapGL.rivers(g, s, ox, oy); } else { g.fillStyle = '#113456'; g.fillRect(0, 0, VW, VH); }
  if (card) { /* the ground lies on the canvas beneath */ }
  else if (s <= BS * 1.15) { renderBase(); g.imageSmoothingEnabled = true; g.drawImage(base, -ox, -oy, base.width / BS * s, base.height / BS * s); }
  else {
    const ra = Math.max(0, Math.floor((oy / s - 2 * R) / (1.5 * R))), rb = Math.min(ROWS - 1, Math.ceil(((oy + VH) / s) / (1.5 * R)) + 1);
    const ca = Math.max(0, Math.floor(ox / s / HW) - 1), cb = Math.min(COLS - 1, Math.ceil((ox + VW) / s / HW) + 1);
    g.fillStyle = TER_COL[0]; g.fillRect(0, 0, VW, VH);
    renderHexes(g, s, ox, oy, 0, 0, [ra, rb], [ca, cb], true);
    if (!window.MAP_ART) drawRivers(g, s, ox, oy);
  }
  // highlight set (explorer / player)
  const hl = view.highlight;
  if (hl && hl.length && !card) { g.strokeStyle = 'rgba(255,230,140,0.95)'; g.lineWidth = 2; const r = R * s;
    const set = new Set(hl); for (const i of hl) { const x = HX[i] * s - ox, y = HY[i] * s - oy; if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) continue;
      for (const j of neighbors(i)) if (!set.has(j)) { const a = Math.atan2(HY[j] - HY[i], HX[j] - HX[i]); g.beginPath(); g.moveTo(x + Math.cos(a - Math.PI / 6) * r, y + Math.sin(a - Math.PI / 6) * r); g.lineTo(x + Math.cos(a + Math.PI / 6) * r, y + Math.sin(a + Math.PI / 6) * r); g.stroke(); } } }
  // railways and roads (shared with the 3D map); drawn once you zoom in a little
  if (window.netPaths && R * s >= 2.2 && (view.lens === 'political' || view.lens === 'terrain')) { try {
    const NP = netPaths(), L = window.mapLayers ? mapLayers() : { rail: 1, road: 1 }, t = view.year, line = (P) => { g.beginPath(); P.pts.forEach(([x, z], k) => { const px = x * s - ox, py = z * s - oy; k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (L.road) for (const r of NP.roads) { if (!NP.roadOn(r, t)) continue; g.strokeStyle = r.kind === 'motorway' ? 'rgba(70,74,82,.85)' : r.kind === 'road' ? 'rgba(120,118,112,.8)' : 'rgba(160,128,80,.75)';
      g.lineWidth = Math.max(1, R * s * (r.kind === 'motorway' ? .16 : .09)); g.setLineDash(r.kind === 'trail' ? [3, 3] : []); line(r); }
    g.setLineDash([]);
    if (L.rail) for (const r of NP.rails) { if (t < r.y0) continue; g.strokeStyle = r.hsr ? 'rgba(235,238,244,.95)' : 'rgba(45,38,34,.9)'; g.lineWidth = Math.max(1.2, R * s * .09); line(r);
      if (!r.hsr && R * s >= 6) { g.strokeStyle = 'rgba(220,210,190,.7)'; g.lineWidth = Math.max(.6, R * s * .03); g.setLineDash([2, 4]); line(r); g.setLineDash([]); } }
  } catch (err) {} }
  // canals, power stations and battlefields (the same data as the 3D map's layers)
  battleLabels.length = 0;
  if (view.lens === 'political' || view.lens === 'terrain') { try { const L = window.mapLayers ? mapLayers() : {}, t = view.year, zs = R * s, P2 = (lo, la) => { const [x, z] = projectLL(lo, la); return [x * s - ox, z * s - oy]; };
    if (L.sea && typeof CANALS !== 'undefined' && zs >= 2.2) { g.lineCap = 'round'; g.lineJoin = 'round'; for (const c of CANALS) { if (t < c[1] || (c[2] && t >= c[2])) continue;
        g.beginPath(); c[3].forEach(([la, lo], k) => { const [px, py] = P2(lo, la); k ? g.lineTo(px, py) : g.moveTo(px, py); });
        g.strokeStyle = 'rgba(16,40,70,.9)'; g.lineWidth = Math.max(2.2, zs * .17); g.stroke(); g.strokeStyle = '#6cc0ff'; g.lineWidth = Math.max(1.1, zs * .09); g.stroke(); } }
    if (L.power && typeof POWER !== 'undefined' && zs >= 2.2) { const PC = { C: '#3b3d42', N: '#f2efe6', G: '#c5c9cf', O: '#9a7a52', B: '#8a9c55', H: '#6fb5e8', W: '#ffffff', S: '#ffd84d' };
      for (const e of POWER) { if (t < e[4] || (e[5] && t >= e[5])) continue; const [px, py] = P2(e[1], e[0]); if (px < -8 || py < -8 || px > VW + 8 || py > VH + 8) continue;
        const r = Math.max(1.6, Math.min(6, zs * .12 * (0.7 + 0.3 * Math.log10(Math.max(10, e[2]) / 100)))); g.beginPath(); g.arc(px, py, r + 1.2, 0, 6.2832); g.fillStyle = 'rgba(255,216,77,.9)'; g.fill(); g.beginPath(); g.arc(px, py, r, 0, 6.2832); g.fillStyle = PC[e[3]] || '#999'; g.fill(); } }
    if (L.battles && typeof BATTLES !== 'undefined') { const lab = zs >= 5.5; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const b of BATTLES) { if (t < b[1]) continue; const [px, py] = P2(b[3], b[2]); if (px < -20 || py < -20 || px > VW + 20 || py > VH + 20) continue; const fresh = t - b[1] < 3, r = Math.max(3.2, Math.min(8, zs * .22));
        if (fresh) { g.beginPath(); g.arc(px, py, r * 2.1, 0, 6.2832); g.strokeStyle = 'rgba(255,100,70,.8)'; g.lineWidth = 1.6; g.stroke(); }
        g.beginPath(); g.moveTo(px, py - r); g.lineTo(px + r, py); g.lineTo(px, py + r); g.lineTo(px - r, py); g.closePath(); g.fillStyle = '#a3261d'; g.fill(); g.strokeStyle = '#ffe1d4'; g.lineWidth = 1; g.stroke();
        g.strokeStyle = '#ffe1d4'; g.lineWidth = Math.max(.9, r * .16); g.beginPath(); g.moveTo(px - r * .42, py - r * .42); g.lineTo(px + r * .42, py + r * .42); g.moveTo(px + r * .42, py - r * .42); g.lineTo(px - r * .42, py + r * .42); g.stroke(); // crossed swords
        if (lab) battleLabels.push([`${b[0]} ${b[1]}`, px, py, r, b[1]]); } }
  } catch (err) {} }
  if (window.NAMES) try { NAMES.draw(g, s, ox, oy); } catch (e) { console.warn('names:', e.message); window.NAMES = null; } // the nations' names across their land (names.js)
  // real mines, oilfields, wind and solar farms (the 3D map draws them as models)
  if (window.siteEntries && R * s >= 8 && (view.lens === 'political' || view.lens === 'terrain')) {
    const z = Math.min(11, R * s * .42), IC = { coal: 'pick', iron: 'pick', oil: 'barrel', rig: 'barrel', wind: 'turbine', owind: 'turbine', solar: 'sun' };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${Math.round(z * 1.15)}px system-ui,"Apple Color Emoji","Segoe UI Emoji"`;
    for (const [i, v] of siteEntries()) { const [kind] = v.s, [y0, y1] = typeof siteSpan === 'function' ? siteSpan(v.s) : [v.s[4], v.s[5]]; if (view.year < y0 || (y1 && view.year > y1)) continue;
      const x = HX[i] * s - ox, y = HY[i] * s - oy; if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) continue;
      g.fillStyle = 'rgba(14,20,32,.78)'; g.strokeStyle = 'rgba(212,175,55,.8)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill(); g.stroke();
      drawIcon(g, IC[kind], x, y, z * 1.25, '#f6dc9a'); }
    g.textBaseline = 'alphabetic'; }
  // wonders: a little portrait of each (drawn together with the towns, nearest last) beside its town once there is room, a gold medallion before that
  const t = view.year, wl = [], perHex = {}, rs = R * s; flatWonders.length = 0;
  for (const w of (drawNow.wo ||= [...WONDERS].sort((a, b) => b.y - a.y))) { const own = wonderOwner(w, t); if (!own || (w.until && t >= w.until) || s < .085) continue; const L = wonderXY(w); let x = L[0] * s - ox, y = L[1] * s - oy; if (x < -60 || y < -60 || x > VW + 60 || y > VH + 60) continue;
    const sp = rs >= 7 && window.wonderSprite ? wonderSprite(w.id, t) : null, n = perHex[w.h] = (perHex[w.h] || 0) + 1, big = Math.max(26, Math.min(104, rs * 1.9)), town = CHEX[pickHex(...L)]; if (town && rs >= 7) { const a = [2.75, .38, 1.57, -2.6, -.5][(n - 1) % 5]; x += Math.cos(a) * rs * 1.02; y += Math.sin(a) * rs * .7 + rs * .16; }
    if (sp && sp !== 1) flatWonders.push([y, () => { g.fillStyle = 'rgba(20,16,8,.28)'; g.beginPath(); g.ellipse(x + big * .04, y + big * .20, big * .36, big * .11, 0, 0, 7); g.fill(); if (own === 'player') { g.strokeStyle = 'rgba(255,214,110,.95)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y + big * .19, big * .42, big * .15, 0, 0, 7); g.stroke(); } g.drawImage(sp, x - big / 2, y - big * .74, big, big); }]);
    else { const z = Math.max(5, Math.min(9, s * 42)); g.beginPath(); g.arc(x, y, z + 1.4, 0, 7); g.fillStyle = '#1a1206'; g.fill(); const gr = g.createRadialGradient(x - z * .3, y - z * .4, z * .1, x, y, z); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(.5, own === 'player' ? '#ffd166' : '#e3bd62'); gr.addColorStop(1, '#a8761c'); g.beginPath(); g.arc(x, y, z, 0, 7); g.fillStyle = gr; g.fill(); if (z > 5.5) drawIcon(g, 'wonder', x, y, z * 1.35, '#2a1a06'); }
    if (s > 0.26) wl.push([w.n, x, y + (sp && sp !== 1 ? big * .26 : 12)]); }
  drawCities(g, s, ox, oy, t);
  if (wl.length) { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '600 10px Cinzel,Georgia,serif'; for (const [n, x, y] of wl) { const w = g.measureText(n).width + 10; if (cityBoxes.some(b => x - w / 2 < b[0] + b[2] && x + w / 2 > b[0] && y - 2 < b[1] + 16 && y + 14 > b[1])) continue; cityBoxes.push([x - w / 2, y, w]); g.lineWidth = 3; g.strokeStyle = 'rgba(24,16,4,.85)'; g.lineJoin = 'round'; g.strokeText(n, x, y + 10); g.fillStyle = '#ffe9a8'; g.fillText(n, x, y + 10); } }
  if (battleLabels.length) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 10px Cinzel, Georgia, serif'; battleLabels.sort((a, b) => b[4] - a[4]);
    for (const [txt, px, py, r] of battleLabels) { const w = g.measureText(txt).width + 12; let done = false;
      for (const dy of [r + 3, -r - 17, r + 19]) { const bx = px - w / 2, by = py + dy; if (cityBoxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + 16 && by + 14 > b[1])) continue;
        cityBoxes.push([bx, by, w]); g.fillStyle = 'rgba(35,14,12,.9)'; roundRect(g, bx, by, w, 14, 3); g.fill(); g.strokeStyle = 'rgba(224,106,74,.6)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#ffd9c9'; g.fillText(txt, px, by + 7.5); done = true; break; } } }
  // selection
  if (view.sel != null && !card) { const i = view.sel, x = HX[i] * s - ox, y = HY[i] * s - oy; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); hexPath(g, x, y, R * s); g.stroke(); }
  drawMiniLegend();
}
function uiBoxes() { // the on-screen interface, so map names are never drawn underneath it (shared with the 3D labels' rule)
  const out = []; for (const el of document.querySelectorAll('#layers button, #top > *, .side, #ride, .lens, #bottom > :not(#lenses), .zoom, #toasts > *, #start > * > *')) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } return out; }
const battleLabels = [], flatWonders = []; let cityBoxes = [];
function drawCities(g, s, ox, oy, t) {
  for (const w of flatWonders) w[1](); const list = []; for (const c of CITIES) { const p = cityPop(c, t); if (p >= 1) list.push([c, p]); }
  list.sort((a, b) => b[1] - a[1]);
  const placed = []; cityBoxes = placed; const showN = s < 0.06 ? 14 : s < 0.1 ? 30 : s < 0.2 ? 70 : 200;
  const vis = [], si = snapIndex(t), cr = g.canvas.getBoundingClientRect(), ui = uiBoxes().map(b => [b[0] - cr.left, b[1] - cr.top, b[2] - cr.left, b[3] - cr.top]);
  for (const [c, p] of list) { // dots first, smallest on top of nothing: every name is drawn after every dot
    const x = c.x * s - ox, y = c.y * s - oy; if (x < -60 || y < -30 || x > VW + 60 || y > VH + 30) continue;
    const rad = Math.max(2.5, Math.min(9, 1.6 + Math.log10(p) * 1.9)) * (s > 0.25 ? 1.3 : s < 0.07 ? 0.55 : s < 0.12 ? 0.72 : 1); // smaller dots when zoomed out, so the map is not a wall of dots
    const isPlayer = view.playerHexSet && view.playerHexSet.has(c.h);
    g.fillStyle = isPlayer ? '#ffd166' : '#fff6dc'; g.strokeStyle = '#2a1f12'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.stroke(); vis.push([c, p, x, y, rad]); }
  let k = 0;
  for (const [c, p, x, y, rad] of vis) {
    if (k++ >= showN) break;
    const label = c.n, pl = fmtN(p * 1000); g.font = '600 11px Cinzel,Georgia,serif';
    const w1 = g.measureText(label.toUpperCase()).width; g.font = '600 10px Inter,system-ui'; const w2 = g.measureText(pl).width;
    const bw = w1 + w2 + 16, bx = x - bw / 2, by = y - rad - 19;
    if (placed.some(b => bx < b[0] + b[2] && bx + bw > b[0] && by < b[1] + 16 && by + 16 > b[1])) continue;
    if (ui.some(r => bx < r[2] && bx + bw > r[0] && by < r[3] && by + 15 > r[1])) continue;
    placed.push([bx, by, bw]);
    const pp = polAt(si, c.h);
    g.fillStyle = 'rgba(14,22,36,0.92)'; roundRect(g, bx, by, bw, 15, 3); g.fill();
    g.fillStyle = pp >= 0 ? pcolor(pp) : '#888'; g.fillRect(bx, by, 3, 15);
    g.font = '600 11px Cinzel,Georgia,serif'; g.fillStyle = '#f5e7c0'; g.textAlign = 'left'; g.fillText(label.toUpperCase(), bx + 7, by + 11.5);
    g.font = '600 10px Inter,system-ui'; g.fillStyle = '#9fd3ff'; g.fillText(pl, bx + 11 + w1, by + 11.5);
  }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawMiniLegend() {
  const el = $('#legend'); const lz = LENSES[view.lens];
  if (!lz || !lz.scale) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const key = view.lens; if (el.dataset.k === key) return; el.dataset.k = key;
  const grad = [0, .25, .5, .75, 1].map(u => lerpCol(lz.scale, u)).join(',');
  el.innerHTML = `<div class="lg-h"><span class="lg-ic">${lz.ic || '◈'}</span><div><div class="lg-t">${lz.n}</div><div class="lg-u">${lz.unit}</div></div></div><div class="lg-bar" style="background:linear-gradient(90deg,${grad})"></div><div class="lg-l">${lz.legend.map(x => `<span>${x}</span>`).join('')}</div>${/^(prosperity|growth|output|health|literacy)$/.test(key) ? '<div class="lg-s"><i class="lg-n"></i>Peoples without a state: no figures</div>' : ''}${lz.src ? `<div class="lg-s">${lz.src}</div>` : ''}`;
}

// ===================== INPUT =====================
const ptrs = new Map(); let panStart = null, moved = 0, pinch = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
  if (ptrs.size === 1) panStart = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: cam.s, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, cx: cam.x, cy: cam.y }; } });
cv.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const ns = pinch.s * d / pinch.d;
    const r = cv.getBoundingClientRect(), mx = pinch.mx - r.left, my = pinch.my - r.top; const wx = pinch.cx + (mx - VW / 2) / pinch.s, wy = pinch.cy + (my - VH / 2) / pinch.s;
    cam.s = ns; clampCam(); const nmx = (a[0] + b[0]) / 2 - r.left, nmy = (a[1] + b[1]) / 2 - r.top; cam.x = wx - (nmx - VW / 2) / cam.s; cam.y = wy - (nmy - VH / 2) / cam.s; clampCam(); moved = 99; draw(); return; }
  if (panStart) { const dx = e.clientX - panStart.x, dy = e.clientY - panStart.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved > 4) { cam.x = panStart.cx - dx / cam.s; cam.y = panStart.cy - dy / cam.s; clampCam(); draw(); } } });
function ptrUp(e) { const wasTap = ptrs.size === 1 && moved < 6; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 1) { const [p] = [...ptrs.values()]; panStart = { x: p[0], y: p[1], cx: cam.x, cy: cam.y }; } else panStart = null;
  if (wasTap && e.type === 'pointerup') { const r = cv.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top); } }
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
// smooth wheel zoom: each notch sets a target scale, and the map eases to it around the point under the cursor
let zoom2 = null;
cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY, s0 = zoom2 ? zoom2.s : cam.s;
  const go = !zoom2; zoom2 = { s: s0 * Math.exp(-Math.max(-300, Math.min(300, dy)) * 0.0016), mx, my }; if (go) requestAnimationFrame(zoomStep); }, { passive: false });
function zoomStep() {
  if (!zoom2) return; const { mx, my, s: want } = zoom2, wx = cam.x + (mx - VW / 2) / cam.s, wy = cam.y + (my - VH / 2) / cam.s, before = cam.s;
  cam.s += (want - cam.s) * 0.28; clampCam(); cam.x = wx - (mx - VW / 2) / cam.s; cam.y = wy - (my - VH / 2) / cam.s; clampCam(); drawNow();
  if (Math.abs(cam.s - want) / want < 0.004 || Math.abs(cam.s - before) / before < 1e-4) { zoom2 = null; return; } // arrived, or held at the zoom limit
  requestAnimationFrame(zoomStep); }
function zoomBy(f) { cam.s *= f; clampCam(); draw(); }
function onTap(mx, my) {
  const wx = cam.x + (mx - VW / 2) / cam.s, wy = cam.y + (my - VH / 2) / cam.s;
  // city hit?
  let best = null, bd = 1e9; for (const c of CITIES) { if (cityPop(c, view.year) < 1) continue; const d = Math.hypot((c.x - wx) * cam.s, (c.y - wy) * cam.s); if (d < 14 && d < bd) { bd = d; best = c; } }
  for (const w of WONDERS) { if (!wonderOwner(w, view.year)) continue; const L = wonderXY(w), d = Math.hypot((L[0] - wx) * cam.s, (L[1] - wy) * cam.s); if (d < 12 && d < bd) { bd = d; best = { wonder: w }; } }
  if (window.mapLayers && mapLayers().battles && typeof BATTLES !== 'undefined' && window.openBattle) { let bb = null, bdd = 16; for (const b of BATTLES) { if (view.year < b[1]) continue; const [bx, by] = projectLL(b[3], b[2]), d = Math.hypot((bx - wx) * cam.s, (by - wy) * cam.s); if (d < bdd && d < bd) { bdd = d; bb = b; } } if (bb) { openBattle(bb[0]); return; } } // a battlefield marker
  if (best && best.wonder) { view.sel = pickHex(...wonderXY(best.wonder)); showWonder(best.wonder); draw(); return; }
  if (best) { view.sel = best.h; showCity(best); draw(); return; }
  const i = window.MapGL && MapGL.on ? MapGL.pick(wx, wy) : pickHex(wx, wy); if (i < 0) return; view.sel = i; showHex(i); draw();
}
function flyTo(x, y, s) { if (view.is3D && window.V3) return V3.flyTo(x, y); const sx = cam.x, sy = cam.y, ss = cam.s, t0 = performance.now(), dur = 600;
  (function step(now) { const u = Math.min(1, (now - t0) / dur), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; cam.x = sx + (x - sx) * e; cam.y = sy + (y - sy) * e; cam.s = ss + ((s || ss) - ss) * e; clampCam(); drawNow(); if (u < 1) requestAnimationFrame(step); })(t0); }

// ===================== PANELS =====================
// a painted strip heads the main panels, in the look of the year
const PANEL_ART = { Research: ['study', 'gold'], Civics: ['house', 'gold'], Production: ['industry', 'dusk'], Diplomacy: ['hall', 'gold'], 'Your cities': ['skyline', 'dawn'], 'Council of Advisors': ['throne', 'gold'], 'The World': ['port', 'dawn'], 'City View': ['skyline', 'clear'], Explorer: ['port', 'clear'], Menu: ['skyline', 'dusk'], 'How to play': ['rail', 'gold'], Playtest: ['school', 'gold'], Battles: ['war', 'storm'] };
function panelArt(html) { const m = /<div class="kicker">([^<·]*)/.exec(html.slice(0, 400)), k = m && m[1].trim().replace(/^\d+ battles$/, 'Battles'), a = PANEL_ART[k] || (k && PANEL_ART[k.replace(/ \d+$/, '')]) || (/^\d{4}$/.test(k) && typeof state !== 'undefined' && state && ['proclaim', 'gold']); if (!a || typeof sceneFor !== 'function') return ''; const y = Math.min(2060, Math.floor(Math.round(view.year) / 20) * 20 + 10); return `<div class="pban">${sceneFor(y > 1955 && a[0] === 'throne' ? 'hall' : a[0], y > 2030 && a[0] === 'skyline' ? 'neon' : a[1], y, k)}</div>`; }
function openPanel(html, cls) { const p = $('#panel'), art = panelArt(html); if (art) cls = (cls || '') + ' hasban'; html = art + html; p.innerHTML = `<button class="x" onclick="closePanel()" aria-label="Close">×</button>` + html; p.className = 'panel open ' + (cls || ''); p.scrollTop = 0; }
function closePanel() { $('#panel').className = 'panel'; view.sel = null; view.highlight = view.playerHexes || null; draw(); }
function spark(values, years, markYear, opts = {}) {
  const w = opts.w || 300, h = opts.h || 70, pad = 4; const vmax = Math.max(...values.flat().filter(v => v != null)) || 1, vmin = opts.log ? Math.max(1e-9, Math.min(...values.flat().filter(v => v > 0))) : 0;
  const X = y => pad + (y - years[0]) / (years[years.length - 1] - years[0]) * (w - 2 * pad);
  const Y = v => opts.log ? h - pad - (Math.log(v / vmin) / Math.log(vmax / vmin || 2)) * (h - 2 * pad) : h - pad - (v - vmin) / (vmax - vmin || 1) * (h - 2 * pad);
  const series = Array.isArray(values[0]) ? values : [values]; const cols = opts.cols || ['#ffd166', '#7fb3ff'];
  let svg = `<svg viewBox="0 0 ${w} ${h}" class="spark" preserveAspectRatio="none">`;
  const projX = X(2025); if (projX < w - pad) svg += `<rect x="${Math.max(0, projX)}" y="0" width="${w - Math.max(0, projX)}" height="${h}" fill="rgba(255,255,255,0.05)"/><text x="${w - 4}" y="${h - 6}" text-anchor="end" class="sp-l">projection</text>`; // only when the chart reaches past 2025
  series.forEach((vals, k) => { const pts = vals.map((v, j) => v == null ? null : `${X(years[j]).toFixed(1)},${Y(Math.max(v, vmin)).toFixed(1)}`).filter(Boolean).join(' ');
    svg += `<polyline points="${pts}" fill="none" stroke="${cols[k]}" stroke-width="${k ? 1.5 : 2}" ${k ? 'stroke-dasharray="4 3"' : ''}/>`; });
  if (markYear != null) svg += `<line x1="${X(markYear)}" x2="${X(markYear)}" y1="0" y2="${h}" stroke="#fff" stroke-opacity=".5"/>`;
  return svg + `</svg><div class="sp-ax"><span>${years[0]}</span><span>${years[years.length - 1]}</span></div>`;
}
const YRS = []; for (let y = 1700; y <= 2060; y += 5) YRS.push(y);
function statBlock(items) { return `<div class="stats">${items.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`; }
function showCity(c, panel) {
  if (window.CityView && !panel) return CityView.open(c, view.year);
  const t = view.year, p = cityPop(c, t) * 1000, si = snapIndex(t), pp = polAt(si, c.h);
  const live = CITIES.map(x => [x, cityPop(x, t)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); const rank = live.findIndex(x => x[0] === c) + 1;
  const ds = c.d.filter(d => d[1] <= t); const future = c.d.filter(d => d[1] > t);
  const country = S.countries[c.c];
  const p50 = cityPop(c, t - 50) * 1000;
  openPanel(`<div class="kicker">City View · ${t}${t > 2025 ? ' (projected)' : ''}</div><h2 class="title">${esc(cityName(c, t))}</h2>
  <div class="sub">${pp >= 0 ? 'Held by <b style="color:' + pcolor(pp) + '">' + esc(pdisplay(pp, t)) + '</b> · ' : ''}today ${esc(country ? country.n : c.c)}</div>
  ${statBlock([[p ? fmtN(p) : '—', 'People'], ['#' + (rank || '—'), 'On the map'], [p50 > 0 ? ((p / p50 - 1) * 100).toFixed(0) + '%' : 'new', 'Growth, 50 yrs']])}
  <div class="sec">Population 1700–2060</div>${spark(YRS.map(y => cityPop(c, y) * 1000), YRS, t)}
  <div class="sec">Districts</div><div class="districts">${ds.length ? ds.map(d => dchip(d, false)).join('') : '<i>None yet</i>'}${future.map(d => dchip(d, true)).join('')}</div>
  <div class="note">Districts mark the city's real economic specialisations and when they took hold. Population: urban area estimates (Chandler, Bairoch, UN World Urbanization Prospects); after 2025 a projection.</div>`);
}
function dchip(d, fut) { const D = DISTRICTS[d[0]] || [d[0], '#ccc']; return `<span class="dchip${fut ? ' fut' : ''}" style="--c:${D[1]}">${D[0]}<em>${fut ? 'from ' : 'since '}${d[1]}</em></span>`; }
function showHex(i) {
  const t = view.year, si = snapIndex(t), p = isLand(i) ? polAt(si, i) : -1, c = CTY[i];
  let html = `<div class="kicker">${TER_NAMES[TER[i]]}${TER_YIELD[TER[i]] ? ' · ' + TER_YIELD[TER[i]] : ''}${isLand(i) ? ' · ~' + (G.elev[i] * 10).toLocaleString('en-US') + ' m' + (d => d == null ? '' : ' · ' + (d < .1 ? 'almost nobody lives here' : '~' + (d < 10 ? +d.toFixed(1) : Math.round(d).toLocaleString('en-US')) + ' people per km²'))(hexDensity(i, t)) : ''}</div>`;
  { const sx = window.siteAt && siteAt(i, t); if (sx) html += `<div class="site${sx.off ? ' off' : ''}"><b>${esc(sx.name)}</b><span>${sx.txt} · ${sx.off ? (t < sx.y0 ? 'opens ' + sx.y0 : 'closed ' + sx.y1) : sx.y1 > 9000 ? 'its future is your decision' : sx.y1 ? sx.y0 + '–' + sx.y1 : 'since ' + sx.y0}</span>${typeof RES_KIND !== 'undefined' && !sx.off ? `<span>Adds ${(RES_KIND[sx.kind][1] * 100).toFixed(1)}% production per tile to the nation that holds it</span>` : ''}</div>`; }
  if (p >= 0) {
    const mine = window.isPlayerPid && isPlayerPid(p), st = mine ? playerStats(t) : polityStats(p, t), nm = pdisplay(p, t), cities = CITIES.filter(x => polAt(si, x.h) === p && cityPop(x, t) > 0).sort((a, b) => cityPop(b, t) - cityPop(a, t)).slice(0, 6);
    const hexes = []; for (let k = 0; k < N; k++) if (polAt(si, k) === p) hexes.push(k); view.highlight = hexes;
    const series = polityOver(p, YRS, 'gdp');
    html += `<h2 class="title own" style="--pc:${pcolor(p)}">${typeof flagTag === 'function' ? flagTag(pcode(p), t) : ''}${esc(nm)}</h2><div class="sub">${NATIVE.has(p) ? 'Indigenous nation · ' : ''}${mine ? 'Your nation · ' : ''}${hexes.length} tiles · borders as of ${G.years[si]}</div>`;
    { const r = window.rulerLine ? rulerLine(pcode(p), t) : ''; if (r && !mine) html += `<div class="sub">${t}: <b>${esc(r)}</b></div>`; }
    if (NATIVE.has(p)) html += (st && st.pop > 0 ? statBlock([[fmtN(st.pop), 'People, estimated']]) : '') + `<div class="note">Income, life expectancy and literacy of peoples without a state aren't in the country datasets, so none are shown here.</div>`;
    else if (st && st.pop > 0) html += statBlock([[fmtN(st.pop), 'People'], [fmt$(st.gdp), 'GDP'], [fmtPc(st.gdppc), 'Per person'], [st.le.toFixed(0), 'Life exp.'], [st.lit.toFixed(0) + '%', 'Literacy']]) +
      `<div class="sec">GDP of this polity's territory over time</div>${spark(series, YRS, t, { log: true })}`;
    if (cities.length) html += `<div class="sec">Largest cities</div><div class="list">${cities.map(x => `<button onclick="showCity(CITIES[${x.k}])"><b class="tw">${window.townTag && window.HAS_GL !== false ? townTag(x, t) : ''}${esc(x.n)}</b><span>${fmtN(cityPop(x, t) * 1000)}</span></button>`).join('')}</div>`;
  } else html += `<h2 class="title">${TER[i] < 3 ? TER_NAMES[TER[i]] : 'Unclaimed land'}</h2>`;
  if (c >= 0 && CINFO[c].s) { const s = CINFO[c].s; html += `<div class="sec">Present-day ${esc(s.n)} · ${t}</div>` + statBlock([[fmtN(cval(CTAB[c], 'pop', t)), 'People'], [fmtPc(cval(CTAB[c], 'gdp', t)), 'GDP/person'], [cval(CTAB[c], 'le', t).toFixed(1), 'Life exp.']]);
    if (S.notes[CTAB[c]]) html += `<div class="note">${esc(S.notes[CTAB[c]])}.</div>`; }
  openPanel(html); draw();
}
function showWonder(w) {
  const own = wonderOwner(w, view.year);
  openPanel(`<canvas class="wpic" data-w="${w.id}" data-y="${Math.round(view.year)}" width="1080" height="600" role="img" aria-label="${esc(w.n)}"></canvas><div class="kicker">World Wonder · ${w.proj ? 'projected ' : ''}${w.y}</div><h2 class="title">★ ${esc(w.n)}</h2><div class="sub">${esc(w.d)}</div>
  <div class="sec">Effect</div><p>${bonusText(w.b)}</p><p class="note">${own === 'player' ? 'Built by you.' : 'Built in real history by ' + w.by.map(c => eraName(c, w.y)).join(' & ') + '.'}</p>`, 'haswon');
}
function bonusText(b) { const o = []; if (b.cul) o.push(`+${b.cul} culture/turn`); if (b.sci) o.push(`+${Math.round(b.sci * 100)}% science`); if (b.g) o.push(`+${b.g}% economy/turn`); if (b.stab) o.push(`+${b.stab} stability`); if (b.prod) o.push(`+${Math.round(b.prod * 100)}% production`); if (b.pop) o.push(`+${b.pop}% population/turn`); if (b.le) o.push(`+${b.le} life exp./turn`); if (b.lit) o.push(`+${b.lit} literacy/turn`); return o.join(' · ') || '—'; }

// ===================== ADVISORS & EXPLORER =====================
function majorPolities(t) { return [...politiesAt(t)].filter(x => !NATIVE.has(x[0]) && x[1].pop > 0); }
function showAdvisors() {
  const t = view.year, M = majorPolities(t), byG = [...M].sort((a, b) => b[1].gdp - a[1].gdp), byPc = [...M].filter(x => x[1].pop > 1e6).sort((a, b) => b[1].gdppc - a[1].gdppc);
  const cities = CITIES.map(c => [c, cityPop(c, t)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const totalPop = M.reduce((a, x) => a + x[1].pop, 0);
  const past = TECHS.filter(x => x.y <= t).slice(-3).reverse(), next = TECHS.find(x => x.y > t);
  const ctry = Object.entries(S.countries).filter(([k, s]) => cval(k, 'pop', t) * s.f > 2e6); const leS = ctry.map(([k, s]) => [s.n, cval(k, 'le', t)]).sort((a, b) => b[1] - a[1]);
  const wonders = WONDERS.filter(w => wonderOwner(w, t)).slice(-4).reverse();
  const ev = EVENTS.filter(e => e.y <= t && e.y > t - 15 && !e.proj).sort((a, b) => a.y - b.y).slice(-4).reverse();
  const A = (icon, name, body) => `<div class="adv"><div class="adv-i">${icon}</div><div><div class="adv-n">${name}</div>${body}</div></div>`;
  let html = `<div class="kicker">Council of Advisors · ${t}${t > 2025 ? ' (projected)' : ''}</div><h2 class="title">State of the World</h2>`;
  if (state && state.nat) html += A('👑', 'Chancellor', `<p>${campaignAdvice().join('<br>')}</p>`);
  html += A('💰', 'Treasurer', `<p>Largest economy: <b>${esc(pdisplay(byG[0][0], t))}</b> at ${fmt$(byG[0][1].gdp)}, then ${byG.slice(1, 4).map(x => esc(pdisplay(x[0], t)) + ' ' + fmt$(x[1].gdp)).join(', ')}. Richest per person (over 1M people): <b>${esc(pdisplay(byPc[0][0], t))}</b> (${fmtPc(byPc[0][1].gdppc)}).</p>`);
  html += A('🏙️', 'Demographer', `<p>About <b>${fmtN(totalPop)}</b> people live on this map. Largest cities: ${cities.slice(0, 5).map(x => `<b>${esc(x[0].n)}</b> ${fmtN(x[1] * 1000)}`).join(', ')}.</p>`);
  html += A('⚗️', 'Scientist', `<p>Recent breakthroughs: ${past.map(x => `${esc(x.n)} (${x.y})`).join(', ') || 'none yet'}. ${next ? `Next on the historical timeline: <b>${esc(next.n)}</b> in ${next.y}${next.proj ? ' (projected)' : ''}.` : ''}</p>`);
  html += A('⚕️', 'Physician', `<p>Longest lives: <b>${esc(leS[0][0])}</b> (${leS[0][1].toFixed(1)} yrs). Shortest: ${esc(leS[leS.length - 1][0])} (${leS[leS.length - 1][1].toFixed(1)}).</p>`);
  html += A('🏛️', 'Curator', `<p>${wonders.length ? 'Latest wonders: ' + wonders.map(w => `${esc(w.n)} (${wonderYear(w)})`).join(', ') + '.' : 'No wonders completed yet in this era.'}</p>`);
  html += A('📜', 'Historian', `<p>${ev.length ? ev.map(e => `<b>${e.y}</b> ${esc(e.t)}`).join('<br>') : 'A quiet decade.'}</p>`);
  openPanel(html);
}
let exSort = 'gdp', exDir = -1;
function showExplorer() {
  const t = view.year;
  const rows = Object.entries(S.countries).map(([k, s]) => ({ k, n: s.n, pop: cval(k, 'pop', t), gdppc: cval(k, 'gdp', t), le: cval(k, 'le', t), lit: cval(k, 'lit', t) })).filter(r => r.pop > 0);
  rows.forEach(r => r.gdp = r.pop * r.gdppc);
  rows.sort((a, b) => exDir * ((a[exSort] > b[exSort]) - (a[exSort] < b[exSort])) || 0);
  if (exSort === 'n') rows.sort((a, b) => exDir * a.n.localeCompare(b.n) * -1);
  const H = (k, l) => `<th onclick="exSort==='${k}'?exDir*=-1:(exSort='${k}',exDir=-1);showExplorer()" class="${exSort === k ? 'on' : ''}">${l}</th>`;
  // scatter
  const W = 320, Hh = 200; const X = v => 28 + Math.log10(v / 300) / Math.log10(400) * (W - 36), Y = v => Hh - 18 - (v - 20) / 70 * (Hh - 26);
  let sc = `<svg viewBox="0 0 ${W} ${Hh}" class="scatter"><text x="${W / 2}" y="${Hh - 2}" text-anchor="middle">GDP per person (log) →</text><text x="8" y="${Hh / 2}" transform="rotate(-90 8 ${Hh / 2})" text-anchor="middle">Life expectancy →</text>`;
  for (const v of [1000, 10000, 100000]) sc += `<line x1="${X(v)}" x2="${X(v)}" y1="6" y2="${Hh - 18}" class="gl"/><text x="${X(v)}" y="${Hh - 8}" text-anchor="middle" class="tk">${fmtPc(v).replace(',000', 'K')}</text>`;
  for (const v of [30, 50, 70, 90]) sc += `<line x1="28" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="24" y="${Y(v) + 3}" text-anchor="end" class="tk">${v}</text>`;
  rows.slice().sort((a, b) => b.pop - a.pop).forEach(r => { const rr = Math.max(2, Math.sqrt(r.pop / 1e6) * 1.6); sc += `<circle cx="${X(Math.max(310, r.gdppc))}" cy="${Y(Math.max(20, r.le))}" r="${rr}" onclick="exHL('${r.k}')"><title>${esc(r.n)}: ${fmtPc(r.gdppc)}, ${r.le.toFixed(0)} yrs</title></circle>`; });
  sc += '</svg>';
  openPanel(`<div class="kicker">Explorer · ${t}${t > 2025 ? ' (projected)' : ''}</div><h2 class="title">Countries in present-day borders</h2>
  ${sc}<div class="tbl"><table><thead><tr>${H('n', 'Country')}${H('pop', 'People')}${H('gdp', 'GDP')}${H('gdppc', '$/person')}${H('le', 'Life')}${H('lit', 'Lit.')}</tr></thead><tbody>
  ${rows.map(r => `<tr onclick="exHL('${r.k}')"><td>${typeof flagTag === 'function' ? flagTag(r.k, 2026) || '<span class="flg none"></span>' : ''}${esc(r.n)}</td><td>${fmtN(r.pop)}</td><td>${fmt$(r.gdp)}</td><td>${fmtPc(r.gdppc)}</td><td>${r.le.toFixed(0)}</td><td>${r.lit.toFixed(0)}</td></tr>`).join('')}</tbody></table></div>
  <div class="note">Sources: Maddison Project Database 2020 (GDP/person, 2011 int$; after 2018 a convergence projection), Gapminder & UN WPP, corrected by national censuses (population, medium projection), Gapminder/UN/IHME (life expectancy; after 2016 projected), national censuses & UNESCO (literacy). Values are for whole present-day countries.</div>`, 'wide');
}
function exHL(k) { const ci = CTAB.indexOf(k); const hx = []; for (let i = 0; i < N; i++) if (CTY[i] === ci) hx.push(i); view.highlight = hx; if (hx.length) { let sx = 0, sy = 0; hx.forEach(i => { sx += HX[i]; sy += HY[i]; }); flyTo(sx / hx.length, sy / hx.length, Math.max(cam.s, 0.12)); } draw(); }

// ===================== WONDERS =====================
function wonderYear(w) { return state && state.wonders[w.id] ? state.wonders[w.id].y : w.y; }
function wonderOwner(w, t) {
  if (state && state.wonders[w.id]) return state.wonders[w.id].who === 'player' ? (t >= state.wonders[w.id].y ? 'player' : null) : (t >= w.y ? 'ai' : null);
  if (state && state.nat && w.by.some(c => state.nat.codes.includes(c))) return null; // player's own historic wonder: only if they build it
  return t >= w.y ? 'ai' : null;
}
function wonderXY(w) { const o = state && state.wonders[w.id]; return o && o.who === 'player' ? [o.wx, o.wy] : [w.x, w.yy]; }
