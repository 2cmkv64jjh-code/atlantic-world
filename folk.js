// The people of the cities: in the dress of their country and year (the wardrobe of stage.js), walking on legs that really step,
// standing in talk or sitting at a café table. Three depths of detail: a face close by, a full figure down the street, a few faces of colour far off.
import * as THREE from 'three';
import { _t } from './stage.js?v=5e74490389';
const { man, dress, rng } = _t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// countries without a wardrobe of their own borrow a neighbour's
const LIKE = {}; for (const [k, l] of Object.entries({ FRA: 'BEL LUX MCO', AUT: 'CZE SVK HUN SVN HRV LIE', RUS: 'BLR MDA GEO ARM', POL: 'LTU', SWE: 'NOR FIN EST LVA', TUR: 'UZB KAZ KGZ TKM TJK AZE CYP', EGY: 'LBY TUN DZA MAR SDN SYR LBN JOR PSE', SAU: 'ARE QAT KWT BHR OMN YEM', MUG: 'BGD LKA NPL BTN MDV', THA: 'KHM LAO', IDN: 'MYS BRN SGP TLS PHL PNG', CHN: 'TWN HKG MAC MNG', PER: 'BOL ECU', COL: 'VEN PAN CRI', MEX: 'NIC HND SLV GTM BLZ', BRA: 'CUB DOM PRI JAM HTI TTO BRB BHS GUY SUR GLP MTQ', ARG: 'URY PRY', HAW: 'FJI WSM TON', ITA: 'MLT SMR ISR',
  ETH: 'NGA GHA CIV BEN TGO CMR GAB COG COD AGO MOZ TZA KEN UGA RWA BDI SOM ERI DJI ZMB ZWE MWI BWA NAM LSO SWZ MDG LBR SLE GIN GNB SEN GMB MLI BFA NER TCD CAF SSD GNQ MRT' })) for (const c of l.split(' ')) LIKE[c] = k;
const AFRO = new Set('JAM HTI TTO BRB BHS GLP MTQ'.split(' ')), AFSK = ['#5a3a28', '#6a4430', '#7d5338', '#4a2f22'];
export const folkLand = (c, y) => ['GRC', 'BGR', 'SRB', 'MKD', 'ALB', 'BIH', 'XKX', 'MNE'].includes(c) ? (y < 1860 ? 'TUR' : 'ITA') : c === 'ROU' ? (y < 1840 ? 'TUR' : 'AUT') : c === 'ISR' && y < 1920 ? 'EGY' : LIKE[c] || c;
// who is out in the streets
export function folkCast(c, y, n, seed = 1) { const cc = folkLand(c, y), R = (y < 1935 ? 'gent lady worker lady gent peasantW worker casual gent peasant' : y < 1970 ? 'casual lady gent casual worker lady casual gent casual worker' : 'casual lady gent casual casual casual casual lady casual casual').split(' '), out = [];
  for (let i = 0; i < n; i++) { const role = R[i % R.length], r = rng(seed * 97 + i * 131 + Math.floor(y / 6)), o = dress(role, cc, y, r); if (AFRO.has(c)) o.s = AFSK[i % 4]; delete o.g; o.role = role; out.push(o); } return out; }
const LONG = new Set(['gown', 'robe', 'long']);
export function strolling(o, i, y) { const q = { ...o, p: 'stand' }, w = LONG.has(o.b) || (o.f && y < 1925); // how they walk, and what they carry
  if (w && o.f) q.p = i % 2 ? 'clasp' : 'stand'; if (y < 1925) { if (o.role === 'gent' && i % 3 === 0 && !w) q.g = 'cane'; else if (o.role === 'lady' && i % 4 === 3 && y > 1750) { q.p = 'arms'; q.g = 'parasol'; } else if (o.role === 'peasantW') { q.p = 'arms'; q.g = 'basket'; } else if (o.role === 'worker' && i % 2 === 0) { q.p = 'carry'; q.g = 'sack'; } }
  else if (o.role === 'gent' || (o.role === 'worker' && y < 1970)) q.g = 'case'; return q; }
// the main colour of the clothes: every person wears one of their own, in the taste of the year
export { rng as folkRng };
const MAIN = o => o.b === 'gown' || o.b === 'long' ? 'c2' : 'c1';
export function folkHue(o, c, y, r, col) { const q = dress(o.role, folkLand(c, y), y, r), k = MAIN(o); return col.set(q[k] || o[k] || '#777777').multiplyScalar(.86 + r() * .3); }
const dye = (g, o) => { const C = g.attributes.color, n = C.count, m = new THREE.Color(o[MAIN(o)] || '#777777'), L = Math.hypot(m.r, m.g, m.b) || 1, out = new Float32Array(n); for (let i = 0; i < n; i++) { const a = C.getX(i), b = C.getY(i), c = C.getZ(i), l = Math.hypot(a, b, c); if (l > L * .4 && l < L * 1.42 && (a * m.r + b * m.g + c * m.b) / (l * L) > .9993) out[i] = l / L; } return out; };
const HEM = { coat: [[1.02, .150], [.80, .20], [.56, .255], [.52, .27]], frock: [[1.02, .150], [.80, .19], [.54, .215], [.50, .22]], long: [[1.02, .152], [.70, .20], [.34, .235], [.30, .24]], suit: [[1.0, .150], [.86, .168], [.78, .170]] }; HEM.jacket = HEM.tunic = HEM.suit;
const TORSO = [[1.45, .150], [1.36, .182], [1.26, .178], [1.03, .144], [1.0, .15]];
const hemR = (P, y) => { if (y > P[0][0]) return 9; for (let i = 1; i < P.length; i++) if (y >= P[i][0]) { const u = (P[i - 1][0] - y) / (P[i - 1][0] - P[i][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u; } return 9; };
const strip = g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); return g; };
const segD = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = clamp((e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), 0, 1); return Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t); };
// lv 0: with a face and hands, 1: down the street, 2: across the square. With walk, every point learns how it moves in the step (leg, knee, arm)
export function folkGeo(o, lv = 1, walk = true) { const g = strip(man({ ...o, lo: lv > 1 ? 1 : 0, fine: lv ? 0 : 1 })), TG = man.tg, T = dye(g, o);
  const A = g.attributes.position, n = A.count, W = new Float32Array(n * 4), hem = HEM[o.t], long = LONG.has(o.b), f = o.f ? .95 : 1, free = o.p === 'stand', amp = long ? .55 : 1;
  if (!walk) { for (let i = 0; i < n; i++) W[i * 4 + 3] = T[i]; g.setAttribute('aSw', new THREE.BufferAttribute(W, 4)); return g; }
  const low = hem ? hem[hem.length - 1][0] + .015 : o.b === 'skirt' ? .53 : 9, stiff = low > .7 ? .88 : .64; let i = 0;
  for (const [cnt, tag] of TG) for (const end = i + cnt; i < end; i++) { const x = A.getX(i) / f, y = A.getY(i) / f, z = A.getZ(i) / f, s = x < 0 ? -1 : 1, ax = Math.abs(x); let L = 0, K = 0, S = 0; W[i * 4 + 3] = T[i];
    if (tag === 'k') continue; const swing = free && !(s > 0 && o.g);
    if (tag === 'a') { if (swing) S = s * smooth(1.44, 1.30, y) * amp; }
    else if (tag === 'f' && y > .74 && y < 1.45 && ax > (y < 1.05 ? .216 : .15) && Math.hypot(x, z / .74) > (y < 1.02 ? .19 : hemR(TORSO, y) * 1.05)) { if (swing) S = s * smooth(1.44, 1.30, y) * amp; } // sleeves and forearms of the one-piece body
    else if (long) L = y < 1.0 ? .46 * clamp(x / .16, -1, 1) * smooth(1.0, .60, y) : 0;
    else if (tag === 'h') L = stiff * clamp(x / .10, -1, 1) * smooth(1.0, .82, y); // coat tails and skirts swing with the legs under them
    else if (low < 2 ? y < 1.0 : y < .95) { L = low < 2 ? (y > .7 ? clamp(x / .10, -1, 1) : s) * smooth(1.0, .82, y) * (stiff + (1 - stiff) * smooth(low, low - .16, y)) : (y > .72 ? clamp(x / .06, -1, 1) : s) * smooth(.95, .84, y); K = y < .52 ? 1 : 0; }
    W[i * 4] = L; W[i * 4 + 1] = K; W[i * 4 + 2] = S; }
  g.setAttribute('aSw', new THREE.BufferAttribute(W, 4)); return g; }
// far off: skirt or legs, a body, a head and a hat, in the colours of the clothes
export function folkFar(o) { const P = [], C = [], W = [], c = new THREE.Color(), mk = MAIN(o), add = (g, col, k) => { g = g.index ? g.toNonIndexed() : g; c.set(col || '#888'); const A = g.attributes.position; for (let i = 0; i < A.count; i++) { P.push(A.getX(i), A.getY(i), A.getZ(i)); C.push(c.r, c.g, c.b); W.push(0, 0, 0, k === mk ? 1 : 0); } }, tube = (a, b, h, y, n = 5) => new THREE.CylinderGeometry(a, b, h, n, 1, true).translate(0, y + h / 2, 0), long = LONG.has(o.b), w = o.w || (o.b === 'gown' ? .44 : .25);
  add(long ? tube(.15, w, .98, .02, 6) : tube(.17, .14, .92, .02), o.b === 'gown' || o.b === 'trou' || o.b === 'breech' || o.b === 'long' ? o.c2 : o.c1, o.b === 'gown' || o.b === 'trou' || o.b === 'breech' || o.b === 'long' ? 'c2' : 'c1'); add(tube(.12, .19, .52, .96), o.t === 'bare' ? o.s : o.c1, o.t === 'bare' ? '' : 'c1'); add(new THREE.OctahedronGeometry(.125).scale(.9, 1.2, .9).translate(0, 1.62, 0), o.s); const hat = o.h && o.h !== 'none' && o.h !== 'mask'; add(hat ? new THREE.CylinderGeometry(.09, .17, .13, 5, 1, true).translate(0, 1.76, 0) : new THREE.OctahedronGeometry(.13).scale(.95, .7, .95).translate(0, 1.70, -.02), hat ? o.hc || '#2a2624' : o.hair || '#3a2a20');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.setAttribute('aSw', new THREE.Float32BufferAttribute(W, 4)); return g; }
// the step: hip, knee and shoulder turn with the ground that is covered, so that no foot slides
const STEP = `vec2 turnX(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
void stepOn(inout vec3 p, inout vec3 n, mat4 M) { vec3 F = normalize(M[2].xyz), T = M[3].xyz; float P = (dot(T, F) + .73 * dot(T, vec3(F.z, 0., -F.x))) * 3.8, S = sin(P), C = cos(P);
  if (aSw.y > 0. && p.y < .51) { float k = max(0., C * sign(aSw.x)); k *= k * 1.05; p.yz = turnX(p.yz - vec2(.51, .02), k) + vec2(.51, .02); n.yz = turnX(n.yz, k); }
  if (aSw.x != 0.) { float a = -.43 * aSw.x * S; p.yz = turnX(p.yz - vec2(.93, 0.), a) + vec2(.93, 0.); n.yz = turnX(n.yz, a); }
  if (aSw.z != 0.) { float a = .42 * aSw.z * S; p.yz = turnX(p.yz - vec2(1.40, 0.), a) + vec2(1.40, 0.); n.yz = turnX(n.yz, a); }
  p.y += .016 * cos(2. * P); }`;
let MT = null;
export function folkMats(uNight) { if (MT) return MT; const mk = walk => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, envMapIntensity: .6 });
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSw;\n' + STEP); if (walk) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 stP = position; stepOn(stP, objectNormal, instanceMatrix);').replace('#include <begin_vertex>', 'vec3 transformed = stP;');
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = aSw.w > 0. ? instanceColor * aSw.w : color;'); sh.uniforms.uLamp = uNight || { value: 0 }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.30, .20, .10) * uLamp;'); }; m.customProgramCacheKey = () => 'folk' + walk; return m; }; // by night the street lamps fall on them
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSw;\n' + STEP).replace('#include <begin_vertex>', 'vec3 transformed = position, stN = vec3(0.); stepOn(transformed, stN, instanceMatrix);'); }; d.customProgramCacheKey = () => 'folkD';
  return (MT = { walk: mk(1), still: mk(0), depth: d }); }
