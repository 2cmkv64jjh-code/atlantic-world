// ===================== CITY VIEW =====================
// A procedurally generated, animated 3D city for any city in any year, built from the game's real data:
// population sets size & density, the year sets the architecture and technology, the city's real districts
// become landmarks, the map supplies coastline, rivers, mountains and climate, and nearby wonders appear.
import * as THREE from 'three';
import { makeNoise } from './terrain3d.js';
import { wonderGeo, wonderMat, wonderU } from './wonders3d.js';
import { WATERS, PLACES, BRIDGES, SHORE, BANK, WIDTH } from './waters.js';
import { SIGHTS, markGeo } from './marks.js';
// the housing estates of the later twentieth century: [first year, share of the outer blocks in the end, 0 slabs / 1 higher slabs / 2 towers from the 1980s / 3 towers, colours]
const EASTB = ['#d8d4c8', '#c9c4b8', '#e0dcd2', '#bcc4c8', '#d3c0a2'], ASIA = ['#e6dccb', '#d9c3ac', '#efe9dd', '#cfd3d2', '#c9a58c'], WARMB = ['#dcb48c', '#c9805c', '#e6d2ae', '#b96f50', '#e9dcc4'], ESTATE = {
  CHN: [1956, .86, 2, ASIA], PRK: [1958, .9, 2, ['#e3cfc0', '#cfd9d3', '#e9dfc4', '#d6d9e0', '#dcc3b4']], MNG: [1962, .6, 1, EASTB], KOR: [1974, .8, 2, ['#e9e6dd', '#dcd9d0', '#cfd6da', '#e3dccb', '#d9cfc0']], HKG: [1958, .95, 3, ['#e0c9b4', '#cfd8cf', '#e6dfd0', '#c9b9c4', '#d6d9dc']], MAC: [1970, .9, 3, ASIA], SGP: [1962, .85, 2, ['#efeae0', '#e3cdb4', '#dfe5e4', '#e9d6cc', '#d3dbd0']], TWN: [1974, .6, 2, ASIA], VNM: [1966, .35, 2, WARMB], JPN: [1960, .20, 2, ['#e6e4dc', '#d9d6cc', '#cfd3d4', '#e0d9c9', '#c9c2b4']],
  POL: [1960, .66, 1, EASTB], CZE: [1960, .62, 1, EASTB], SVK: [1960, .72, 1, EASTB], HUN: [1962, .52, 1, EASTB], LVA: [1960, .7, 1, EASTB], LTU: [1960, .72, 1, EASTB], EST: [1960, .7, 1, EASTB], KAZ: [1960, .62, 1, EASTB], UZB: [1962, .5, 1, EASTB], KGZ: [1962, .5, 1, EASTB], TJK: [1962, .4, 1, EASTB], TKM: [1962, .45, 1, EASTB], AZE: [1960, .6, 1, EASTB], ALB: [1966, .5, 0, WARMB], HRV: [1960, .5, 1, EASTB], BIH: [1960, .5, 1, EASTB], SVN: [1962, .42, 1, EASTB],
  ESP: [1958, .66, 1, WARMB], ITA: [1956, .58, 1, WARMB], PRT: [1964, .52, 1, WARMB], GRC: [1962, .55, 0, ['#efeadf', '#e6ddca', '#f3efe6', '#ddd3bf', '#e9e1d3']], FRA: [1957, .36, 1], SWE: [1962, .34, 0], FIN: [1962, .44, 0], DNK: [1960, .24, 0, WARMB], NOR: [1964, .22, 0], DEU: [1960, .28, 1], AUT: [1960, .3, 1], NLD: [1960, .3, 1, WARMB], BEL: [1960, .16, 1, WARMB], GBR: [1958, .13, 2, WARMB], IRL: [1968, .06, 1], ISR: [1955, .62, 1, ['#efe9dc', '#e6dfcf', '#f3efe5', '#ddd6c6', '#e0d3b9']],
  TUR: [1975, .72, 2, WARMB], EGY: [1970, .62, 1, ['#d9c49c', '#cfb48a', '#e3d3b0', '#c4a47c', '#dcc8a4']], DZA: [1960, .5, 1], IRN: [1976, .5, 1], IND: [1976, .32, 1], BRA: [1970, .34, 2], ARG: [1968, .2, 1], VEN: [1956, .4, 2], CUB: [1968, .34, 0], CHL: [1970, .14, 0], ARE: [1985, .4, 2], KWT: [1980, .3, 1], MYS: [1985, .3, 2], THA: [1988, .22, 2], PHL: [1995, .12, 2], IDN: [1998, .12, 2] };
const TVT = new Set(['fernsehturm', 'orientalpearl', 'btlondon', 'telemichel', 'munich', 'europaturm', 'stuttgart', 'rhein', 'donau', 'ostankino', 'kyivtv', 'rigatv', 'vilnius', 'tallinn', 'zizkov', 'tbilisitv', 'bakutv', 'cairotower', 'milad', 'tashkent', 'almaty', 'lotuscolombo', 'kltower', 'cctvtower', 'canton', 'tianjintv', 'shenyangtv', 'namsan', 'busantower', 'tokyotower', 'skytree', 'kyototower', 'nagoyatv', 'sapporotv', 'fukuokatower', 'hillbrow', 'limete', 'calgary', 'cntower', 'spaceneedle', 'reunion', 'sanantonio', 'brasiliatv', 'sydneytower', 'skytower', 'kuwait', 'macautower']);
import { cityModel, choose, steamMills, thing, thingFine, bridgeSpec, bridgeY, bridgeGeo, craneTower, treeGeo, treeLow, leafGeo, treeFine, boughCanvas } from './citykit.js';
import { OrbitControls } from './vendor/jsm/controls/OrbitControls.js';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';
import { Sky } from './vendor/jsm/objects/Sky.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from './vendor/jsm/postprocessing/ShaderPass.js';
import { DepthAO } from './ao.js';
import { readRelief, lieOfLand, bestSide, overlook, mouths } from './relief.js';
import { WALLS } from './townwalls.js';
import { setWood, countryside, woodland, woodMat, woodAt, nz, nzRaw, suburbs } from './country.js';
import { folkCast, folkGeo, folkFar, folkMats, folkHue, folkRng, strolling } from './folk.js';
import { localLife, lifeGeo, pastures } from './streetlife.js';

// ---------- shared state ----------
let R3, scene, camera, controls, root, sky, skyScene, pmrem, envRT, sunL, moonL, hemi, stars;
let overlay, canvas, raf = 0, active = false, last = 0, envTimer = 0;
let seasonSet = false; let city = null, year = 1900, tod = 0.40, season = '172' /* opens in midsummer light; the menu also has today's date */, autoTime = true, autoRot = true, lastInteract = 0;
let systems = [], pick = [], built = null;
const U = { uNight: { value: 0 }, uTime: { value: 0 }, uShop: { value: 1 }, uModern: { value: 0 }, uSign: { value: null }, uCityR: { value: 1000 }, uLight: { value: 1 }, uSett: { value: 0 }, uSnow: { value: 0 }, uAut: { value: 0 }, uStyle: { value: new THREE.Vector4(0, 0, 0, 0) }, uLand: { value: new THREE.Vector3(0, 0, 0) }, uHz: { value: new THREE.Vector3(1e8, 2e8, 1) } };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), E = new THREE.Euler(), CC = new THREE.Color();

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seedOf(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const lerp = (a, b, u) => a + (b - a) * u, clamp01 = u => Math.max(0, Math.min(1, u)), smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- geometry kit (vertex-coloured, merged) ----------
function paint(g, col) { g = g.index ? g.toNonIndexed() : g; const c = C(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
const EY = new THREE.Euler(0, 0, 0, 'YXZ');
function at(g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S3.set(sx, sy, sz)); g.applyMatrix4(M4); return g; }
const box = (w, h, d, col, x = 0, y = 0, z = 0, ry = 0) => at(paint(new THREE.BoxGeometry(w, h, d), col), x, y + h / 2, z, 0, ry);
const cyl = (rt, rb, h, col, x = 0, y = 0, z = 0, seg = 12) => at(paint(new THREE.CylinderGeometry(rt, rb, h, seg), col), x, y + h / 2, z);
const cone = (r, h, col, x = 0, y = 0, z = 0, seg = 12) => at(paint(new THREE.ConeGeometry(r, h, seg), col), x, y + h / 2, z);
const sph = (r, col, x = 0, y = 0, z = 0, sy = 1, ws = 16) => at(paint(new THREE.SphereGeometry(r, ws, Math.max(6, ws / 2)), col), x, y, z, 0, 0, 0, 1, sy, 1);
const hemiG = (r, col, x = 0, y = 0, z = 0) => at(paint(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), col), x, y, z);
function prism(w, h, d, col) { // gable roof, ridge along x, base at y=0
  const g = new THREE.BufferGeometry(), x = w / 2, z = d / 2;
  const p = [-x, 0, z, x, 0, z, x, h, 0, -x, 0, z, x, h, 0, -x, h, 0, x, 0, -z, -x, 0, -z, -x, h, 0, x, 0, -z, -x, h, 0, x, h, 0, -x, 0, -z, -x, 0, z, -x, h, 0, x, 0, z, x, 0, -z, x, h, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return paint(g, col);
}
const merge = list => mergeGeometries(list.filter(Boolean), false);
// a box with only the sides that can be seen (0 +x, 1 -x, 2 top, 3 bottom, 4 +z, 5 -z)
const boxOf = (sides, y = .5) => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, y, 0), I = Array.from(g.index.array); g.clearGroups(); g.setIndex(sides.flatMap(s => I.slice(s * 6, s * 6 + 6))); return g; };
// the same thing in far fewer faces, to be looked at from a distance: corners that lie close together become one
let _stackLo = null; const stackLo = () => _stackLo || (_stackLo = merge([[1.7, 2.6, .9, '#9a5f48', 0], [1.95, .3, 1.15, '#7a4636', 2.3], [1.3, .62, .34, '#c98a60', 2.6]].map(([w, h, d, c, y]) => { const g = boxOf([0, 1, 2, 4, 5]).scale(w, h, d).translate(0, y, 0); g.deleteAttribute('uv'); return paint(g, c); })));
const LITE = new Map(); function lite(g, cell, keep = true) { const key = g.uuid + ':' + cell; if (keep && LITE.has(key)) return LITE.get(key);
  const P = g.attributes.position, C = g.attributes.color, I = g.index, n = I ? I.count : P.count, vi = k => I ? I.getX(k) : k, H = new Map(), X = [], N = [], T = [], K = [], W = [], seen = new Set();
  const id = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = ((Math.round(x / cell) + 512) * 1024 + Math.round(y / cell * 1.35) + 512) * 1024 + Math.round(z / cell) + 512; let q = H.get(k); if (q === undefined) { H.set(k, q = N.length); X.push(0, 0, 0); N.push(0); K.push(0, 0, 0); W.push(0); } X[q * 3] += x; X[q * 3 + 1] += y; X[q * 3 + 2] += z; N[q]++; return q; };
  for (let k = 0; k < n; k += 3) { const i = vi(k), j = vi(k + 1), m = vi(k + 2), a = id(i), b = id(j), c = id(m); { const ux = P.getX(j) - P.getX(i), uy = P.getY(j) - P.getY(i), uz = P.getZ(j) - P.getZ(i), vx = P.getX(m) - P.getX(i), vy = P.getY(m) - P.getY(i), vz = P.getZ(m) - P.getZ(i), A = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) + 1e-6; if (C) for (const q of [a, b, c]) { W[q] += A; ['getX', 'getY', 'getZ'].forEach((f, e) => { K[q * 3 + e] += A * (C[f](i) + C[f](j) + C[f](m)) / 3; }); } } if (a === b || b === c || a === c) continue; const s = a < b && a < c ? a + ',' + b + ',' + c : b < c && b < a ? b + ',' + c + ',' + a : c + ',' + a + ',' + b; if (seen.has(s)) continue; seen.add(s); T.push(a, b, c); }
  const p = new Float32Array(T.length * 3), co = new Float32Array(T.length * 3); for (let t = 0; t < T.length; t++) { const q = T[t]; for (let e = 0; e < 3; e++) { p[t * 3 + e] = X[q * 3 + e] / N[q]; co[t * 3 + e] = C ? K[q * 3 + e] / W[q] : 1; } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('color', new THREE.BufferAttribute(co, 3)); o.computeVertexNormals(); if (keep) LITE.set(key, o); return o; }
// roofs in a box of 1 x 1 x 1, ridge along x: tiles on boards, eaves and verges with some thickness, closed below; what is white takes the colour of the tiles or of the wall
function roofKit(trim, sof) {
  const mk = () => { const p = [], c = []; return { q(a, b, d, e, col = '#ffffff') { const k = C(col); for (const v of e ? [a, b, d, a, d, e] : [a, b, d]) { p.push(...v); c.push(k.r, k.g, k.b); } }, g() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; } }; };
  const yb = -.045, ye = .035, yi = .89, xi = .478, skirt = o => { for (const [a, b] of [[[-.5, .5], [.5, .5]], [[.5, .5], [.5, -.5]], [[.5, -.5], [-.5, -.5]], [[-.5, -.5], [-.5, .5]]]) o.q([a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], ye, b[1]], [a[0], ye, a[1]], trim); o.q([-.5, yb, -.5], [.5, yb, -.5], [.5, yb, .5], [-.5, yb, .5], sof); };
  const gable = mk(), wall = mk(), hip = mk(), man = mk();
  gable.q([-.5, ye, .5], [.5, ye, .5], [.5, 1, 0], [-.5, 1, 0]); gable.q([.5, ye, -.5], [-.5, ye, -.5], [-.5, 1, 0], [.5, 1, 0]);
  gable.q([-.5, yb, .5], [.5, yb, .5], [.5, ye, .5], [-.5, ye, .5], trim); gable.q([.5, yb, -.5], [-.5, yb, -.5], [-.5, ye, -.5], [.5, ye, -.5], trim); gable.q([-.5, yb, -.5], [.5, yb, -.5], [.5, yb, .5], [-.5, yb, .5], sof);
  gable.q([.5, yb, .5], [.5, yi, 0], [.5, 1, 0], [.5, ye, .5], trim); gable.q([.5, ye, -.5], [.5, 1, 0], [.5, yi, 0], [.5, yb, -.5], trim); gable.q([-.5, ye, .5], [-.5, 1, 0], [-.5, yi, 0], [-.5, yb, .5], trim); gable.q([-.5, yb, -.5], [-.5, yi, 0], [-.5, 1, 0], [-.5, ye, -.5], trim);
  gable.q([.5, yb, .5], [xi, yb, .5], [xi, yi, 0], [.5, yi, 0], sof); gable.q([xi, yb, -.5], [.5, yb, -.5], [.5, yi, 0], [xi, yi, 0], sof); gable.q([-xi, yb, .5], [-.5, yb, .5], [-.5, yi, 0], [-xi, yi, 0], sof); gable.q([-.5, yb, -.5], [-xi, yb, -.5], [-xi, yi, 0], [-.5, yi, 0], sof);
  wall.q([xi, yb, .5], [xi, yb, -.5], [xi, yi, 0]); wall.q([-xi, yb, -.5], [-xi, yb, .5], [-xi, yi, 0]);
  for (const [e, hw, y0, y1, col] of [[.002, .066, .17, .57, '#d5cdbd'], [.004, .048, .215, .53, '#23262c']]) { const x = xi + e; wall.q([x, y0, hw], [x, y0, -hw], [x, y1, -hw], [x, y1, hw], col); wall.q([-x, y0, -hw], [-x, y0, hw], [-x, y1, hw], [-x, y1, -hw], col); }
  const rx = .24; hip.q([-.5, ye, .5], [.5, ye, .5], [rx, 1, 0], [-rx, 1, 0]); hip.q([.5, ye, -.5], [-.5, ye, -.5], [-rx, 1, 0], [rx, 1, 0]); hip.q([.5, ye, .5], [.5, ye, -.5], [rx, 1, 0]); hip.q([-.5, ye, -.5], [-.5, ye, .5], [-rx, 1, 0]); skirt(hip);
  // the mansard: a steep slope of slate, a lead moulding where it breaks, a low hipped top
  const k = .5 - .105, y1 = .70, y2 = .735, ring = (o, a0, h0, a1, h1, col) => { for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].map((v, i, A) => [v, A[(i + 1) % 4]])) o.q([s[0] * a0, h0, s[1] * a0], [t[0] * a0, h0, t[1] * a0], [t[0] * a1, h1, t[1] * a1], [s[0] * a1, h1, s[1] * a1], col); };
  ring(man, .5, 0, k, y1); ring(man, k + .012, y1 - .012, k + .012, y2, '#8b9398'); ring(man, k + .012, y2, k - .01, y2 + .004, '#8b9398'); const mx = .20, m2 = k - .008; man.q([-m2, y2, m2], [m2, y2, m2], [mx, 1, 0], [-mx, 1, 0]); man.q([m2, y2, -m2], [-m2, y2, -m2], [-mx, 1, 0], [mx, 1, 0]); man.q([m2, y2, m2], [m2, y2, -m2], [mx, 1, 0]); man.q([-m2, y2, -m2], [-m2, y2, m2], [-mx, 1, 0]);
  // the brick gables of the Low Countries and the Hansa towns: in steps, or as a tall neck between two curves, edged in pale stone, with a beam for the hoist
  const step = mk(), neck = mk(), T = .030, X0 = .476, stone = '#e6dcc6', slab = (m, z0, z1, y0, y1, x0, x1, c) => { for (const s of [1, -1]) { const a = s * x0, b = s * x1, F = (p, q, u, v, k) => s > 0 ? m.q(p, q, u, v, k) : m.q(v, u, q, p, k); F([b, y0, z1], [b, y0, z0], [b, y1, z0], [b, y1, z1], c); F([a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0], c); F([a, y1, z1], [b, y1, z1], [b, y1, z0], [a, y1, z0], c); F([a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1], c); F([b, y0, z0], [a, y0, z0], [a, y1, z0], [b, y1, z0], c); } };
  const hole = (m, y0, y1, hw) => { for (const s of [1, -1]) for (const [e, w2, a, b, c] of [[T + .002, hw * 1.3, y0 - .03, y1 + .03, '#d9cfba'], [T + .004, hw, y0, y1, '#23262c']]) { const x = s * (X0 + e); s > 0 ? m.q([x, a, w2], [x, a, -w2], [x, b, -w2], [x, b, w2], c) : m.q([x, a, -w2], [x, a, w2], [x, b, w2], [x, b, -w2], c); } }, hoist = (m, y) => { for (const s of [1, -1]) { const a = s * X0, b = s * (X0 + .115), lo = Math.min(a, b), hi = Math.max(a, b), z = .018; m.q([lo, y, z], [hi, y, z], [hi, y + .055, z], [lo, y + .055, z], '#3a2c22'); m.q([hi, y, -z], [lo, y, -z], [lo, y + .055, -z], [hi, y + .055, -z], '#3a2c22'); m.q([lo, y + .055, z], [hi, y + .055, z], [hi, y + .055, -z], [lo, y + .055, -z], '#4a3a2c'); } };
  { const n = 5, h = .205; for (let k = 0; k < n; k++) { const w = .5 * (1 - k * h) + .022, y0 = k ? k * h : -.06, y1 = (k + 1) * h + .015; slab(step, -w, w, y0, y1, X0, X0 + T); slab(step, -w - .008, w + .008, y1, y1 + .028, X0 - .006, X0 + T + .008, stone); } slab(step, -.062, .062, n * h + .04, n * h + .20, X0, X0 + T); slab(step, -.072, .072, n * h + .20, n * h + .232, X0 - .006, X0 + T + .008, stone); hole(step, .20, .50, .055); hole(step, .64, .80, .036); hoist(step, .90); }
  { const O = [[.53, -.06], [.53, .06], [.47, .10], [.40, .20], [.35, .33], [.325, .47], [.29, .50], [.29, .56], [.22, .58], [.215, .98], [.25, 1.0], [.25, 1.045], [0, 1.20]], face = (m, k, x, c, g) => { const P = O.map(([z, y]) => [Math.max(0, z - g), y - (y > .9 ? g : 0)]); for (const s of [1, -1]) for (let i = 0; i + 1 < P.length; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1], X = s * x, A = [X, y0, z0], B = [X, y0, -z0], C2 = [X, y1, -z1], D = [X, y1, z1]; s > 0 ? m.q(A, B, C2, D, c) : m.q(B, A, D, C2, c); } }; face(neck, 1, X0 + T * .8, stone, 0); face(neck, 1, X0 + T * 1.15, '#ffffff', .020); face(neck, -1, X0 - .004, '#ffffff', 0); for (const s of [1, -1]) for (let i = 0; i + 1 < O.length; i++) for (const e of [1, -1]) { const [z0, y0] = O[i], [z1, y1] = O[i + 1], a = s * (X0 - .004), b = s * (X0 + T * .8), Q = [[a, y0, e * z0], [b, y0, e * z0], [b, y1, e * z1], [a, y1, e * z1]]; s * e > 0 ? neck.q(...Q, stone) : neck.q(Q[3], Q[2], Q[1], Q[0], stone); } hole(neck, .16, .44, .06); hole(neck, .64, .86, .045); hoist(neck, .93); }
  { const bk = (m) => { for (const s of [1, -1]) { const x = s * (X0 - .003); s > 0 ? m.q([x, 0, -.5], [x, 0, .5], [x, .98, 0], null, '#ffffff') : m.q([x, 0, .5], [x, 0, -.5], [x, .98, 0], null, '#ffffff'); } }; bk(step); }
  const stepLo = mk(), neckLo = mk(); { const n = 5, h = .205, F = (m, X, w0, w1, y0, y1, c) => { m.q([X, y0, w0], [X, y0, -w0], [X, y1, -w1], [X, y1, w1], c); m.q([-X, y0, -w0], [-X, y0, w0], [-X, y1, w1], [-X, y1, -w1], c); }, B = (m, X, w0, w1, y0, y1, c) => { m.q([X, y0, -w0], [X, y0, w0], [X, y1, w1], [X, y1, -w1], c); m.q([-X, y0, w0], [-X, y0, -w0], [-X, y1, -w1], [-X, y1, w1], c); };
    for (let k = 0; k <= n; k++) { const w = k === n ? .066 : .5 * (1 - k * h) + .022, y0 = k ? k * h : -.06, y1 = k === n ? n * h + .20 : (k + 1) * h + .015; F(stepLo, X0 + T, w, w, y0, y1, '#ffffff'); F(stepLo, X0 + T + .012, w + .01, w + .01, y1 - .008, y1 + .034, stone); B(stepLo, X0 - .003, w, w, y0, y1 + .03, '#ffffff'); }
    const O = [[.50, -.06], [.45, .10], [.33, .33], [.27, .56], [.20, .60], [.20, 1.0], [.0, 1.18]]; for (let i = 0; i + 1 < O.length; i++) { F(neckLo, X0 + T, O[i][0] + .03, O[i + 1][0] + (i + 2 < O.length ? .03 : 0), O[i][1], O[i + 1][1] + .015, stone); F(neckLo, X0 + T * 1.3, O[i][0], O[i + 1][0], O[i][1], O[i + 1][1], '#ffffff'); B(neckLo, X0 - .004, O[i][0], O[i + 1][0], O[i][1], O[i + 1][1], '#ffffff'); }
    for (const m of [stepLo, neckLo]) { F(m, X0 + T + .014, .052, .052, .20, .48, '#23262c'); } }
  // a parapet round a flat roof, with its coping
  const par = mk(), P0 = .5, P1 = .470; { const sd = (a, h0, h1, f, col) => { for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].map((v, i, A) => [v, A[(i + 1) % 4]])) f ? par.q([s[0] * a, h0, s[1] * a], [t[0] * a, h0, t[1] * a], [t[0] * a, h1, t[1] * a], [s[0] * a, h1, s[1] * a], col) : par.q([t[0] * a, h0, t[1] * a], [s[0] * a, h0, s[1] * a], [s[0] * a, h1, s[1] * a], [t[0] * a, h1, t[1] * a], col); }; sd(P0, 0, 1, 1); sd(P1, 0, 1, 0); for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].map((v, i, A) => [v, A[(i + 1) % 4]])) par.q([s[0] * P0, 1, s[1] * P0], [t[0] * P0, 1, t[1] * P0], [t[0] * P1, 1, t[1] * P1], [s[0] * P1, 1, s[1] * P1], trim); }
  const parLo = mk(); for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].map((v, i, A) => [v, A[(i + 1) % 4]])) { parLo.q([s[0] * P0, 0, s[1] * P0], [t[0] * P0, 0, t[1] * P0], [t[0] * P0, 1, t[1] * P0], [s[0] * P0, 1, s[1] * P0]); parLo.q([t[0] * P1, 0, t[1] * P1], [s[0] * P1, 0, s[1] * P1], [s[0] * P0, 1, s[1] * P0], [t[0] * P0, 1, t[1] * P0]); }
  return { par: par.g(), parLo: parLo.g(), stepLo: stepLo.g(), neckLo: neckLo.g(), gable: gable.g(), wall: wall.g(), hip: hip.g(), man: man.g(), step: step.g(), neck: neck.g() };
}
// surface detail for plain-coloured things: blades in the grass, setts and worn asphalt underfoot, courses of tile on roofs, grain on walls, leaves on trees
function detail(m) { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { if (prev) prev.call(m, sh, rr); sh.uniforms.uNz = { value: makeNoise() }; sh.uniforms.uSett = U.uSett; sh.uniforms.uCityRd = U.uCityR; sh.uniforms.uSnow = U.uSnow; sh.uniforms.uAut = U.uAut;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDw, vDn;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ mat4 dM = modelMatrix;
#ifdef USE_INSTANCING
 dM = modelMatrix * instanceMatrix;
#endif
 vDw = (dM * vec4(transformed, 1.)).xyz; vDn = mat3(dM) * (objectNormal / max(vec3(1e-6), vec3(dot(dM[0].xyz, dM[0].xyz), dot(dM[1].xyz, dM[1].xyz), dot(dM[2].xyz, dM[2].xyz)))); }`); /* true to the slope of a stretched roof */
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNz; uniform float uSett, uSnow, uAut, uCityRd; varying vec3 vDw, vDn;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 n = normalize(vDn), p = vDw; float up = abs(n.y), dz = length(cameraPosition - p), nr = 1. - smoothstep(25., 160., dz); vec3 c = diffuseColor.rgb; float gn = c.g - max(c.r, c.b), hi = max(c.r, max(c.g, c.b));
  vec2 q = up > .92 ? p.xz : vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y); vec4 a = texture2D(uNz, q * .013), b = texture2D(uNz, q * .11 + .4), e = texture2D(uNz, q * .9); if (gn > .025) { c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, .84); c *= mix(vec3(1.06, .97, .80), vec3(.84, .76, .62), smoothstep(70., 320., dz)); } c *= .84 + .30 * a.g; c *= mix(1., .82 + .36 * b.g, .4 + .6 * nr);
  if (gn > .025) { if (up < .92 || p.y > 1.4) { vec2 lp = vec2(p.x * .8 + p.z * .6, p.y + p.z * .25 - p.x * .2); float l1 = texture2D(uNz, lp * .078).a, l2 = texture2D(uNz, lp.yx * .036 + .37).a, l3 = texture2D(uNz, lp * .15 + .11).a, lk = 1. - smoothstep(30., 170., dz); c *= mix(1., (.46 + .84 * smoothstep(.34, .62, l1)) * (.68 + .62 * smoothstep(.32, .66, l2)) * (.86 + .28 * l3), lk); } c *= mix(1., .70 + .62 * e.a, .85 * nr); c = mix(c, c * vec3(1.24, 1.06, .72), smoothstep(.45, .75, b.r) * .5); if (up > .92) { float bl = texture2D(uNz, p.xz * vec2(1.7, 1.1)).a; c *= mix(1., .72 + .56 * bl, nr); } }
  else if (up > .92 && p.y < 1.2) { if (uSett > .5) { vec2 s = p.xz / vec2(.46, .30); s.x += .5 * mod(floor(s.y), 2.); vec2 f = abs(fract(s) - .5), w = fwidth(s); float j = max(smoothstep(.36, .47, f.x), smoothstep(.34, .47, f.y)) * (1. - smoothstep(.3, .9, max(w.x, w.y))); float h = fract(sin(dot(floor(s), vec2(12.9, 78.2))) * 43758.5); float ot = smoothstep(uCityRd * .96, uCityRd * 1.06, length(p.xz)); vec3 er = c * (.74 + .52 * texture2D(uNz, p.xz * .037).a) * mix(1., .80 + .40 * texture2D(uNz, p.xz * .31).g, nr) * vec3(1.03, .99, .92); c = mix(c * (.84 + .30 * h) * (1. - .42 * j), er, ot); } else { if (hi > .30) { vec2 s = p.xz / 1.25, f = abs(fract(s) - .5), w = fwidth(s); float j = max(smoothstep(.465, .495, f.x), smoothstep(.465, .495, f.y)) * (1. - smoothstep(.12, .5, max(w.x, w.y))), h = fract(sin(dot(floor(s), vec2(12.9, 78.2))) * 43758.5); c *= (1. - .34 * j) * mix(1., .93 + .12 * h, 1. - smoothstep(.2, .7, max(w.x, w.y))); } c *= mix(1., .86 + .28 * e.a, nr); float cr = smoothstep(.93, .99, texture2D(uNz, p.xz * .05).b); c *= 1. - .3 * cr * nr; } }
  else if (up > .28 && up < .92 && p.y > 3.) { float s0 = max(.3, sqrt(1. - up * up)), row = p.y / .33 / s0, w = fwidth(row), al = abs(n.x) > abs(n.z) ? p.z : p.x, k1 = 1. - smoothstep(.22, .7, w), r2 = p.y / .80 / s0, k2 = (1. - smoothstep(.25, .8, fwidth(r2))) * (1. - k1); float t = fract(row), id = fract(sin(dot(floor(vec2(al / .30, row)), vec2(12.9, 78.2))) * 43758.5), i2 = fract(sin(dot(floor(vec2(al / .9 + .5 * mod(floor(r2), 2.), r2)), vec2(12.9, 78.2))) * 43758.5); c *= mix(1., (.84 + .24 * id) * (.72 + .38 * smoothstep(0., .4, t)) * (.86 + .20 * cos(al * 20.94)), k1); c *= mix(1., (.84 + .24 * i2) * (.80 + .28 * smoothstep(0., .35, fract(r2))), k2); /* pantiles close up, broad courses from farther off */
    float lu = dot(c, vec3(.32, .53, .15)); c = mix(vec3(1.05, 1., .93) * lu, c, .70) * (.84 + .30 * a.b); c = mix(c, vec3(.17, .165, .125), smoothstep(.56, .80, texture2D(uNz, vec2(al * .5, p.y * .22 + al * .07) * .11 + .2).b) * .34); } /* old tiles: sun-bleached, streaked by rain, mossy here and there */
  else c *= mix(1., .90 + .2 * e.a, nr * .7);
  if (uAut + uSnow > .01) { bool ground = up > .92 && p.y < 1.4; float lu = dot(c, vec3(.3, .6, .1)); if (gn > .025 && diffuseColor.r > diffuseColor.b * 1.02 && !ground) { float h = fract(sin(dot(floor(p.xz / 6.), vec2(12.9, 78.2))) * 43758.5); vec3 au = h < .34 ? vec3(1.9, .82, .16) : h < .7 ? vec3(2.0, 1.28, .22) : vec3(1.6, .52, .18); c = mix(c, au * lu * 1.15, uAut * .9); c = mix(c, vec3(1.15, .96, .86) * (.35 * lu + .05) * (.6 + .8 * e.a), uSnow * .85); }
    else if (gn > .025 && ground) c = mix(c, c * vec3(1.25, 1.02, .6), uAut * .6); c = mix(c, vec3(.80, .85, .92) * (.92 + .12 * b.g), uSnow * smoothstep(.28, .75, n.y) * smoothstep(.22, .42, a.g + .22 * b.g) * .94); }
  diffuseColor.rgb = c; }`); }; return m; }
// retaining walls: rough courses of stone, darker joints, streaks of damp
const masonry = () => { const m = detail(new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 })), f = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { f.call(m, sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
{ vec3 n = normalize(vDn); if (abs(n.y) < .5) { float al = dot(vDw.xz, normalize(vec2(-n.z, n.x) + 1e-5)); vec2 q = vec2(al / .82, vDw.y / .42); float rw = floor(q.y); q.x += .5 * mod(rw, 2.) + .21 * sin(rw * 7.3); vec2 w = fwidth(q), g = abs(fract(q) - .5); float jo = max(smoothstep(.43, .485, g.x), smoothstep(.39, .47, g.y)), k = 1. - smoothstep(.18, .65, max(w.x, w.y)), h = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 43758.5), fi = texture2D(uNz, vec2(al, vDw.y) * .9).g;
  diffuseColor.rgb *= mix(1., (.78 + .38 * h) * (1. - .46 * jo) * (.80 + .4 * fi), k) * (.80 + .36 * texture2D(uNz, vec2(al * .10, vDw.y * .025)).g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .13, .055), smoothstep(.58, .78, texture2D(uNz, vec2(al * .06, vDw.y * .09) + .4).b) * .35); } }`); }; m.customProgramCacheKey = () => 'mason'; return m; };
const vmat = (o = {}) => detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, ...o }));
// a clump of leaves: a faceted, slightly uneven ball, darker below
const leafy = (r, col, x, y, z, sy = 1, sd = 1) => { const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed(), p = g.attributes.position, c = C(col), a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .17 * Math.sin(X * 3.1 / r + sd) * Math.cos(Z * 2.7 / r + sd * 2) + .10 * Math.sin(Y * 4.3 / r + sd * 3); p.setXYZ(i, X * k, Y * k * sy, Z * k); const l = .66 + .44 * (Y / r * .5 + .5); a[i * 3] = c.r * l; a[i * 3 + 1] = c.g * l; a[i * 3 + 2] = c.b * l * .95; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); g.translate(x, y, z); return g; };

// ---------- facade shader: windows drawn in world space, lit at night ----------
function facadeMat(o) {
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.85, metalness: o.metal ?? 0.05, envMapIntensity: o.env ?? 0.6 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uStyle: { value: o.style ? U.uStyle.value : new THREE.Vector4(0, 0, 0, 0) }, uLand: U.uLand, uTim: { value: o.timber ?? 0 }, uRound: { value: o.round ?? 0 }, uCyl: { value: o.cyl ?? 0 }, uShop: U.uShop, uModern: U.uModern, uSign: U.uSign, uCityR: U.uCityR, uLight: U.uLight, uMull: { value: o.mull ?? 0 }, uNight: U.uNight, uFloorH: { value: o.floorH }, uColW: { value: o.colW }, uWinW: { value: o.winW }, uWinH: { value: o.winH }, uGlass: { value: C(o.glass) }, uLitP: { value: o.lit }, uWarm: { value: C(o.warm || '#ffcf7a') }, uGlassy: { value: o.glassy ?? 0 }, uNz: { value: makeNoise() }, uBrick: { value: o.brick ?? 0 } });
    // every box carries its own window grid: whole bays from corner to corner and whole floors up to the eaves
    sh.vertexShader = 'varying vec3 vCvW; varying vec3 vCvN; varying vec2 vCvSeed; varying vec4 vCvP; varying vec3 vCvO; varying vec2 vCvH; varying float vCvS; attribute float aShop; attribute vec3 aWall; attribute vec2 aSeed; uniform float uCyl;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 cvM = modelMatrix; vCvP = vec4(0.); vCvO = objectNormal; vCvH = vec2(0.); vCvS = 0.;
      #ifdef USE_INSTANCING
        vCvS = aShop; cvM = modelMatrix * instanceMatrix; vCvP = vec4(position.x, position.z, length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); vCvH = vec2(instanceMatrix[3].y, length(instanceMatrix[1].xyz));
        if (uCyl > .5 && abs(objectNormal.y) < .6) { vCvP = vec4(uv.x - .5, uv.x - .5, 2.89 * vCvP.zz); }
      #else
        if (aWall.y > .01) { vCvP = vec4(aWall.x - .5, 0., aWall.y, aWall.y); vCvO = vec3(0., 0., 1.); vCvH = vec2(.1, aWall.z); }
      #endif
      vCvW = (cvM * vec4(transformed, 1.0)).xyz; vCvN = normalize(mat3(cvM) * objectNormal); vCvSeed = (cvM * vec4(0., 0., 0., 1.)).xz + aSeed;`);
    sh.fragmentShader = `uniform sampler2D uNz; uniform vec4 uStyle; uniform vec3 uLand; uniform float uTim, uRound, uBrick, uShop, uModern, uCityR, uLight, uMull, uNight, uFloorH, uColW, uWinW, uWinH, uLitP, uGlassy; uniform vec3 uGlass, uWarm; varying vec3 vCvW; varying vec3 vCvN; varying vec2 vCvSeed; varying vec4 vCvP; varying vec3 vCvO; varying vec2 vCvH; varying float vCvS; uniform sampler2D uSign;
      float cvHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 cvMirror(vec3 R) { float h = length(R.xz) + 1e-3, e = R.y / h, az = atan(R.x, R.z) * 7.; float i = floor(az), rf = .12 + .30 * cvHash(vec2(i, 3.1)) + .04 * step(.55, fract(az * 2.)); vec3 sky = mix(vec3(.60, .71, .80), vec3(.17, .33, .60), clamp(e * .75, 0., 1.)); vec3 bl = mix(vec3(.12, .115, .11), vec3(.22, .20, .175), cvHash(vec2(i, 7.7))); bl *= .7 + .5 * step(.45, fract(e * 9.)) * step(.4, fract(az * 5.)); return mix(bl, sky, smoothstep(rf - .025, rf + .025, e)); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 cvn = normalize(vCvN); float cvWall = 1.0 - step(0.6, abs(cvn.y)); bool cvLoc = vCvP.z > .01, cvSide = abs(vCvO.x) > abs(vCvO.z);
        float cvWd = cvSide ? vCvP.w : vCvP.z, cvAlong = cvLoc ? ((cvSide ? vCvP.y : vCvP.x) + .5) * cvWd : (abs(cvn.x) > abs(cvn.z) ? vCvW.z : vCvW.x);
        float cvNb = max(1., floor(cvWd / uColW + .5)), cvCW = cvLoc ? cvWd / cvNb : uColW, cvNf = max(1., floor(vCvH.y / uFloorH + .5)), cvFH = cvLoc ? vCvH.y / cvNf : uFloorH, cvY = cvLoc ? vCvW.y - vCvH.x : vCvW.y;
        float cvFace = cvLoc ? dot(step(vec4(.5), vec4(vCvO.x, -vCvO.x, vCvO.z, -vCvO.z)), vec4(1., 2., 3., 4.)) * 37. : 0., cvEd = cvLoc ? min(cvAlong, cvWd - cvAlong) : 9.;
        vec2 cvF = vec2(cvAlong / cvCW, cvY / cvFH), cvC0 = floor(cvF), cvCell = cvC0 + vec2(cvFace, 0.), cvFr = fract(cvF), cvSd = floor(vCvSeed * .37);
        float cvWin = step(0.5 - uWinW * 0.5, cvFr.x) * step(cvFr.x, 0.5 + uWinW * 0.5) * step(0.28, cvFr.y) * step(cvFr.y, 0.28 + uWinH) * cvWall * step(0.6, cvY) * step(vCvH.x * step(.5, vCvH.y) * 0., 1.);
        float cvBid = cvHash(cvSd + 2.3), cvB2 = fract(cvBid * 17.3), cvB3 = fract(cvBid * 41.7), cvH = cvHash(cvCell + cvSd); bool cvNat = uLand.x > .5 && uGlassy < .5 && fract(cvBid * 29.3) < uLand.y; float cvK = uLand.x; // 1 China and its neighbours, 2 Japan, 3 the lands of the sun
        vec2 cvWl = vec2((cvFr.x - 0.5) / max(uWinW, 0.01) + 0.5, (cvFr.y - 0.28) / max(uWinH, 0.01)), cvWm = vec2(uWinW * cvCW, uWinH * cvFH), cvPm = cvWl * cvWm;
        if (uRound > .5) { float ay = cvWl.y, ax = (cvWl.x - .5) * 2.; if (ay > .66) cvWin *= step(ax * ax + pow((ay - .66) / .34, 2.), 1.); }
        // shops along the busy streets, thinning out towards the edge of town
        float cvBase = cvLoc ? step(vCvH.x, 1.) : 1., cvShopOn = (vCvS > .5 ? (vCvS < 1.5 ? 1. : 0.) : step(cvHash(cvSd + 8.1), uShop * mix(1.05, .20, smoothstep(.10, .62, length(vCvSeed) / uCityR)))) * step(.5, uMull + uGlassy) * (1. - uRound);
        float cvG = cvWall * step(0.6, cvY) * step(cvY, cvFH) * cvShopOn * cvBase, cvGy = cvY / cvFH;
        float cvShW = cvLoc ? cvWd / max(1., floor(cvWd / 6.2 + .5)) : 6.6, cvSi = floor(cvAlong / cvShW), cvSx = cvAlong - cvSi * cvShW, cvHs = cvHash(vec2(cvSi + cvFace, 3.0) + cvSd), cvH5 = fract(cvHs * 7.7);
        vec3 cvPt = cvH5 < .17 ? vec3(.035, .10, .065) : cvH5 < .32 ? vec3(.19, .035, .035) : cvH5 < .47 ? vec3(.035, .06, .14) : cvH5 < .61 ? vec3(.028, .028, .032) : cvH5 < .74 ? vec3(.58, .52, .40) : cvH5 < .86 ? vec3(.26, .15, .06) : vec3(.20, .28, .24);
        if (uModern > .5) cvPt = mix(cvPt, cvH5 < .3 ? vec3(.62) : cvH5 < .5 ? vec3(.05) : cvPt * 1.4, .7);
        if (cvNat) cvPt = cvK < 1.5 ? (cvH5 < .40 ? vec3(.22, .035, .022) : cvH5 < .72 ? vec3(.115, .055, .030) : vec3(.030, .075, .055)) : cvK < 2.5 ? (cvH5 < .4 ? vec3(.155, .085, .045) : cvH5 < .75 ? vec3(.085, .052, .034) : vec3(.23, .145, .085)) : (cvH5 < .4 ? vec3(.21, .115, .055) : cvH5 < .62 ? vec3(.06, .15, .17) : cvH5 < .8 ? vec3(.07, .14, .075) : vec3(.30, .19, .10));
        vec3 cvInk = cvPt.g > .2 || cvPt.r > .5 ? vec3(.07, .05, .04) : cvH5 > .25 && cvH5 < .6 ? vec3(.74, .70, .60) : vec3(.70, .50, .17);
        float cvPil = max(step(cvSx, .20), step(cvShW - .20, cvSx)), cvDx = abs(cvSx - cvShW * (cvHs < .5 ? .5 : .24)), cvDz = step(cvDx, .66) * step(cvGy, .765), cvLeaf = step(cvDx, .52) * step(cvGy, .735) * cvDz;
        float cvPaneG = (1. - cvPil) * (1. - cvDz) * step(.27, cvGy) * step(cvGy, .765) * step(abs(fract(cvSx / 1.22) - .5), .472), cvDoorG = cvLeaf * step(cvDx, .36) * step(.34, cvGy) * step(cvGy, .70);
        if (uLand.z > .5) cvPaneG *= step(abs(fract(cvSx / .43) - .5), .435) * step(abs(fract(cvY / .47) - .5), .44);
        if (cvNat) { cvPaneG = (1. - cvPil) * step(cvK < 1.5 ? .20 : .06, cvGy) * step(cvGy, .765); cvDoorG = cvDz = cvLeaf = 0.; cvInk = cvK > 1.5 && cvK < 2.5 && cvPt.r > .2 ? vec3(.05, .04, .035) : cvK > 2.5 ? vec3(.74, .64, .42) : vec3(.72, .52, .18); } // open to the street, no glass
        cvWin = mix(cvWin, max(cvPaneG, cvDoorG), cvG);
        // a front door where there is no shop
        float cvDoor = 0., cvFan = 0.; if (cvG < .5 && cvWall > .5 && cvY < cvFH && cvBase > .5 && uGlassy < .5) { float db = floor(cvHash(vec2(cvFace, 1.) + cvSd) * cvNb), dh = min(2.75, cvFH - .35), on = cvLoc ? step(abs(cvC0.x - db), .1) : step(.82, cvHash(cvCell + 5.)); float ax = (cvFr.x - .5) * cvCW; cvDoor = on * step(abs(ax), .62) * step(.45, cvY) * step(cvY, dh); cvFan = cvDoor * step(dh - .55, cvY); if (on > .5) cvWin = 0.; }
        float cvSash = step(cvB2, .45), cvIn = cvWin * (1. - cvG), cvEg = min(min(cvPm.x, cvWm.x - cvPm.x), min(cvPm.y, cvWm.y - cvPm.y));
        float cvFrame = cvIn * step(cvEg, .075) * step(.1, uMull), cvRow = cvPm.y / max(cvWm.y, .1);
        float cvBar = cvIn * uMull * (cvSash > .5 ? max(max(step(abs(cvRow - .5) * cvWm.y, .035), step(abs(cvPm.x - cvWm.x * .5), .017)), step(abs(abs(cvRow - .5) - .25) * cvWm.y, .015)) : max(max(step(abs(cvPm.x - cvWm.x * .5), .038), step(abs(cvRow - .70) * cvWm.y, .032)), step(abs(cvRow - .35) * cvWm.y, .015)));
        float cvSlab = cvWall * step(cvFr.y, 0.045) * step(1.0, cvC0.y) * (1.0 - cvWin);
        float cvFade = clamp(2.2 - max(fwidth(cvF.x), fwidth(cvF.y)) * 5.0, 0.0, 1.0);
        vec3 cvWallC = diffuseColor.rgb, cvAvg = mix(cvWallC, uGlass, uWinW * uWinH * cvWall * 0.9);
        if (uGlassy < .5 && vCvH.y > 22.) cvAvg *= mix(1., mix(.64, 1.10, smoothstep(.28, .40, abs(fract(cvAlong / (cvCW * 2.)) - .5))), cvWall * (1. - smoothstep(cvCW * .5, cvCW * 1.4, fwidth(cvAlong))) * smoothstep(22., 40., vCvH.y)); // from afar a tower shows its piers
        // what is behind the pane: a dim room, drapes, blinds
        vec3 cvGl = uGlass * (.55 + .5 * cvH) * (.75 + .5 * cvWl.y) + vec3(.012, .010, .008); float cvCh = cvHash(cvCell * 2.3 + 1.0 + cvSd);
        vec3 cvDrC = cvB3 < .45 ? vec3(.62, .57, .48) : cvB3 < .65 ? vec3(.34, .11, .09) : cvB3 < .82 ? vec3(.20, .25, .20) : vec3(.42, .36, .27);
        float cvDr = 0.; if (uMull > .3) { if (cvCh < .42) cvDr = step(min(cvWl.x, 1. - cvWl.x), .19 + .045 * sin(cvWl.y * 5. + cvH * 6.)); else if (cvCh < .66) cvDr = step(1. - (.16 + .5 * fract(cvCh * 23.)), cvWl.y); cvGl = mix(cvGl, cvDrC * (.62 + .22 * sin(cvPm.x * 62.) * step(cvCh, .42)), cvDr * .92); }
        // window dressing: rows of goods against a warm back wall
        if (cvG > .5) { vec2 gq = vec2(cvAlong / .36, (cvY - cvFH * .27) / .40), gi = floor(gq), gf = fract(gq); float gh = cvHash(gi + cvSd + cvFace); vec3 bk = mix(vec3(.10, .070, .045), vec3(.055, .055, .06), cvH5) * (1.5 - cvGy); vec3 gc = gh < .2 ? vec3(.40, .10, .07) : gh < .4 ? vec3(.12, .18, .27) : gh < .6 ? vec3(.46, .38, .22) : gh < .8 ? vec3(.16, .24, .13) : vec3(.55, .52, .47);
          float gs = step(abs(gf.x - .5), .20 + .2 * fract(gh * 9.)) * step(gf.y, .35 + .5 * fract(gh * 5.)) * step(gi.y, 1.5) * step(.12, gh); cvGl = mix(bk, gc * .62, gs) * (1. - .35 * step(gf.y, .06));
          if (cvNat) { float md = cvSx - cvShW * .5; if (cvK < 1.5) { vec2 lq = vec2(cvAlong / .19, cvY / .24); float lt = max(step(.40, abs(fract(lq.x) - .5)), step(.40, abs(fract(lq.y) - .5))); cvGl = mix(cvGl, mix(vec3(.58, .50, .36), cvPt * .9, lt), step(.60, cvGy)); cvGl = mix(cvGl, cvPt * .85, max(step(abs(abs(md) - cvShW * .17), .075), step(abs(cvGy - .60), .012))); }
            else if (cvK < 2.5) { float cu = fract(md / cvShW * 5. + .5); vec3 cc = cvHs < .5 ? vec3(.035, .060, .145) : cvHs < .72 ? vec3(.32, .045, .030) : vec3(.50, .46, .37); vec2 cp = vec2(md, cvY - cvFH * .645) / .30; float cr = max(step(abs(length(cp) - .82), .16), step(length(cp), .40)); cc = mix(cc, cvHs < .72 ? vec3(.78, .75, .66) : vec3(.05, .07, .16), cr) * (.80 + .20 * sin(cvSx * 21.)); cvGl = mix(cvGl, cc, step(.52 + .012 * sin(cvSx * 9.), cvGy) * step(.035, cu) * step(cu, .965)); }
            else { float sl = step(cvShW * .5 - .66, abs(md)); cvGl = mix(cvGl, cvPt * (.72 + .34 * step(.5, fract(cvSx / .13))) * (1. - .4 * step(abs(fract(cvY / .9) - .5), .05)), sl); } } }
        vec3 cvV = normalize(cameraPosition - vCvW), cvRf = reflect(-cvV, cvn); float cvFre = pow(1. - abs(dot(cvV, cvn)), 3.); vec3 cvMir = cvMirror(cvRf);
        vec3 cvFc = cvB3 < .52 ? vec3(.66, .64, .58) : cvB3 < .68 ? vec3(.09, .15, .11) : cvB3 < .84 ? vec3(.17, .10, .06) : vec3(.40, .43, .44); if (uModern > .5) cvFc = cvB3 < .5 ? vec3(.62, .63, .62) : vec3(.10, .105, .11);
        if (cvNat) cvFc = cvK < 1.5 ? vec3(.145, .038, .024) : cvK < 2.5 ? vec3(.115, .066, .042) : cvB3 < .5 ? vec3(.19, .105, .052) : vec3(.56, .51, .42);
        { float nr = 1. - smoothstep(.055, .16, max(fwidth(cvF.x), fwidth(cvF.y))); cvBar = mix(cvIn * uMull * .15, cvBar, nr); cvFrame = mix(cvIn * .10 * step(.1, uMull), cvFrame, nr); } // glazing bars only where the eye can tell them apart
        vec3 cvPane = mix(cvGl, cvFc, max(cvFrame, cvBar));
        if (cvNat && cvIn > .5) { float hh = cvHash(cvCell * 1.7 + cvSd), ff = step(cvEg, .065); if (cvK < 1.5) { vec2 lq = cvPm / vec2(.17, .25); cvPane = mix(vec3(.62, .55, .41) * (.78 + .26 * hh), cvFc, max(ff, max(step(.41, abs(fract(lq.x) - .5)), step(.43, abs(fract(lq.y) - .5))))); } // paper windows in lattice, close slats, turned wood
          else if (cvK < 2.5) cvPane = mix(hh < .5 ? vec3(.50, .46, .36) : vec3(.045, .036, .030), cvFc, max(ff, max(step(.20, abs(fract(cvPm.x / .095) - .5)), step(.46, abs(fract(cvPm.y / .62) - .5)))));
          else if (hh < .68) { vec2 lq = fract(cvPm / .105) - .5; cvPane = mix(vec3(.030, .025, .020), vec3(.19, .105, .052) * (.8 + .4 * cvB2), max(max(step(length(lq), .37) * step(cvWl.y, .72), step(abs(cvWl.y - .72), .035)), ff)); } }
        float cvSill = cvWall * (1.0 - cvG) * (1.0 - cvWin) * (1. - cvDoor) * step(.8 + cvFH * .28 * 0., cvY) * step(abs(cvFr.x - 0.5), uWinW * 0.5 + 0.05) * step(0.245, cvFr.y) * step(cvFr.y, 0.28) * step(0.3, uMull);
        float cvPlinth = cvWall * step(cvY, 1.05) * cvBase;
        // the pane sits back in the wall: shade falls on it from the lintel and one jamb
        cvPane *= 1.0 - 0.50 * cvIn * max(smoothstep(cvWm.y - .34, cvWm.y - .05, cvPm.y), 0.7 * smoothstep(.20, .04, cvPm.x));
        float cvLint = cvWall * (1.0 - cvG) * (1.0 - cvWin) * step(abs(cvFr.x - 0.5), uWinW * 0.5 + 0.06) * step(0.28 + uWinH, cvFr.y) * step(cvFr.y, 0.335 + uWinH) * step(0.3, uMull), cvJamb = cvWall * (1. - cvG) * (1. - cvWin) * step(abs(cvFr.x - .5) * cvCW, cvWm.x * .5 + .13) * step(.28, cvFr.y) * step(cvFr.y, .28 + uWinH) * step(.3, uMull) * step(.42, cvB2);
        float cvUnder = cvWall * (1.0 - cvG) * (1.0 - cvWin) * step(abs(cvFr.x - 0.5), uWinW * 0.5 + 0.05) * step(0.21, cvFr.y) * step(cvFr.y, 0.245) * step(0.3, uMull), cvBelow = cvWall * step(0.962, cvFr.y) * step(0.3, uMull);
        vec3 cvWallD = cvWallC * (1.0 + 0.10 * cvSlab * step(0.3, uMull) - 0.16 * cvSlab * step(uMull, 0.3)) * (1.0 + 0.2 * cvSill + 0.13 * cvLint + .11 * cvJamb) * (1.0 - 0.2 * cvPlinth) * (1.0 - 0.26 * cvUnder - 0.24 * cvBelow);
        { vec4 wn = texture2D(uNz, vec2(cvAlong + cvFace, vCvW.y) * .031 + vCvSeed * .013), wm = texture2D(uNz, vec2(cvAlong * .22, vCvW.y * .035) + .3 + vCvSeed * .017), wf = texture2D(uNz, vec2(cvAlong, vCvW.y) * .6); cvWallD *= .80 + .34 * wn.g; cvWallD *= .88 + .2 * wm.r; cvWallD *= .93 + .14 * wf.a; cvWallD *= .82 + .18 * smoothstep(0., 5., vCvW.y); // weathering, rain streaks and soot near the ground
          if (uBrick > .0) { vec2 bq = vec2(cvAlong / .52, vCvW.y / .17); if (cvY < cvFH && cvB2 > .35) bq = vec2(cvAlong / .92, vCvW.y / .40); bq.x += .5 * mod(floor(bq.y), 2.); vec2 bw = fwidth(bq), bf = abs(fract(bq) - .5); float jo = max(smoothstep(.42, .48, bf.x), smoothstep(.36, .46, bf.y)); cvWallD *= mix(1., (.86 + .26 * cvHash(floor(bq))) * mix(1., cvY < cvFH && cvB2 > .35 ? .72 : 1.35, jo), max(uBrick * smoothstep(.03, .14, cvWallC.r - cvWallC.b), cvY < cvFH && cvB2 > .35 ? .5 : 0.) * (1. - smoothstep(.25, .8, max(bw.x, bw.y))) * (1. - uGlassy)); }
          if (uStyle.x + uStyle.y + uBrick > .0 && uTim < .5 && cvB3 > .38 && uModern < .5) { float qr = floor(cvY / .44), qw = mod(qr, 2.) < .5 ? .62 : .38; float qo = step(cvEd, qw) * step(cvLoc ? 0. : 1., .5); cvWallD = mix(cvWallD, mix(cvWallD * 1.18, vec3(.60, .56, .48), .30) * (1. - .30 * step(.90, fract(cvY / .44))), qo * .85); } }
        if (uTim > .5 && cvBid < (uStyle.x > 1. ? uStyle.x - 1. : uStyle.x)) { vec2 tp = vec2(abs(cvFr.x - .5), cvFr.y); float bx = abs(cvFr.x - .5) * 2.; // timber frame: posts, rails, braces under some windows
          float po = max(step(.44, tp.x), step(cvEd, .22)), ra = step(cvFr.y, .085) + step(.945, cvFr.y) + step(abs(cvFr.y - .245), .025), br = step(abs(cvFr.y / .24 - bx), .16) * step(cvFr.y, .24) * step(.45, cvHash(cvCell + 9.1)); if (uStyle.x > 1.) { br = 0.; ra = step(cvFr.y, .06) + step(.93, cvFr.y) + step(abs(cvFr.y - .70), .02); cvPane = mix(cvPane, mix(vec3(.62, .55, .42), vec3(.16, .10, .06), max(step(.36, abs(fract(cvFr.x * 14.) - .5)), step(.40, abs(fract(cvFr.y * 9.) - .5)))), cvIn * .85); } float tb = clamp(max(po, max(ra, br)), 0., 1.); tb = mix(.27, tb, 1. - smoothstep(.07, .24, max(fwidth(cvF.x), fwidth(cvF.y)))) * (1. - cvWin); vec3 pl = mix(vec3(.80, .74, .62), vec3(.72, .56, .40), step(.7, fract(cvBid * 9.7))); cvWallD = mix(pl * (.86 + .2 * texture2D(uNz, vec2(cvAlong, vCvW.y) * .05).g), mix(vec3(.10, .062, .04), vec3(.20, .10, .06), step(.6, fract(cvBid * 5.3))), tb); }
        if (uStyle.y > 0. && fract(cvBid * 7.3) < uStyle.y) { float sx = (abs(cvFr.x - .5) - uWinW * .5) / max(uWinW * .46, .01), sh2 = step(0., sx) * step(sx, 1.) * step(.27, cvFr.y) * step(cvFr.y, .285 + uWinH) * cvWall * (1. - cvG) * (1. - cvDoor) * step(.18, cvHash(cvCell * 1.9 + 4.)); float hc = fract(cvBid * 13.1); vec3 sc = hc < .3 ? vec3(.10, .20, .13) : hc < .5 ? vec3(.12, .22, .33) : hc < .72 ? vec3(.24, .13, .08) : hc < .86 ? vec3(.42, .45, .43) : vec3(.62, .60, .54); sc *= .62; float lv = cvY / .085; sc *= mix(.95, .74 + .42 * step(.40, fract(lv)), 1. - smoothstep(.2, .6, fwidth(lv))); sc *= 1. - .30 * step(.44, abs(fract(sx) - .5)); cvWallD = mix(cvWallD, sc, sh2 * (1. - cvWin)); }
        float cvBal = 0.; if (uStyle.z > 0. && fract(cvBid * 3.7) < uStyle.z) { float fl = cvC0.y, on = step(.5, 1. - abs(fl - 2.)) + step(.5, 1. - abs(fl - 5.)); float sp = uStyle.w > .5 ? 1. : step(abs(cvFr.x - .5), uWinW * .5 + .13); cvBal = cvWall * on * sp * (1. - cvG); float rail = max(step(.40, abs(fract(cvAlong * 4.2) - .5)), step(abs(cvFr.y - .285), .012)) * step(.05, cvFr.y) * step(cvFr.y, .297); cvPane = mix(cvPane, vec3(.05, .055, .06), cvBal * rail * .92); cvWallD = mix(cvWallD, vec3(.05, .055, .06), cvBal * rail * .92); cvWallD *= 1. + .16 * cvBal * step(cvFr.y, .05); cvWallD *= 1. - .30 * cvWall * (step(.5, 1. - abs(fl - 1.)) + step(.5, 1. - abs(fl - 4.))) * sp * step(.90, cvFr.y); }
        float cvRfA = 0.; vec3 cvRfl = vec3(0.);
        if (uGlassy > .5) { float gt = fract(cvBid * 6.7); vec3 tint = gt < .34 ? vec3(.115, .22, .33) : gt < .52 ? vec3(.09, .23, .24) : gt < .68 ? vec3(.17, .185, .21) : gt < .84 ? vec3(.07, .12, .21) : vec3(.23, .175, .115); float cl = texture2D(uNz, cvRf.xz / (abs(cvRf.y) + .35) * .11).r; cvMir *= .84 + .36 * smoothstep(.42, .66, cl) * step(0., cvRf.y);
          float gk = .20 + .60 * cvFre; vec3 pn = tint * (.60 + .56 * cvH); pn = mix(pn, vec3(.50, .48, .43), step(.86, cvHash(cvCell * 1.37 + 3.)) * step(cvWl.y, .55) * .45 * (1. - uNight)); cvPane = mix(pn * .82, cvPane, cvG); float sp = max(step(.98, cvFr.y), step(cvFr.y, .10)); cvWallD = mix(mix(tint * 1.05 + .03, cvWallC * .80, max(step(.455, abs(cvFr.x - .5)), sp)), cvPt, cvG); float gy = clamp(vCvW.y / 190., 0., 1.);
          cvAvg = mix(tint * (.88 + .34 * gy), cvWallC, .20) * (.93 + .07 * step(.5, fract(cvF.y / 6.))); cvRfl = cvMir * (.55 + .45 * gy) * gk; cvRfA = .66;
          if (cvWall < .5) { vec2 pe = (.5 - abs(vCvP.xy)) * vCvP.zw; float ed = cvLoc ? min(pe.x, pe.y) : 9.; cvWallD = cvAvg = mix(vec3(.30, .295, .28) * (.8 + .4 * texture2D(uNz, vCvW.xz * .05).g), vec3(.46, .455, .44), step(ed, .7)); cvRfl = vec3(0.); cvRfA = 0.; } }
        else cvRfl = cvMir * (.10 + .62 * cvFre);
        // the shop front itself: stall riser with panels, painted pilasters, fascia with lettering, a small cornice
        if (cvG > .5) { vec3 pt = cvPt * (.86 + .28 * texture2D(uNz, vec2(cvAlong, cvY) * .4).g); float rq = step(cvGy, .27); float pn2 = rq * (1. - cvPil) * step(abs(fract(cvSx / 1.22) - .5), .40) * step(abs(cvGy - .20), .045); vec3 sh2 = pt * (1. + .30 * cvPil) * (1. - .28 * pn2); sh2 *= 1. - .34 * step(abs(cvPil * min(cvSx, cvShW - cvSx) - .10), .02);
          float fa = step(.80, cvGy) * step(cvGy, .945), flp = cvLoc ? step(.5, max(-vCvO.z, vCvO.x)) : step(.5, max(-cvn.z, cvn.x)), su = cvSx / cvShW; su = mix(su, 1. - su, flp); float tx = texture2D(uSign, vec2((su - .5) * .98 + .5, 1. - (floor(cvHs * 11.99) + 1. - clamp((cvGy - .80) / .145, 0., 1.)) * .0625)).r;
          vec3 fc = mix(pt * 1.12, cvInk, fa * tx * step(abs(su - .5), .46)); float co = step(.945, cvGy), sl = step(.765, cvGy) * step(cvGy, .80); vec3 up = mix(fc, mix(pt, vec3(.55, .52, .46), .45) * 1.15, co); up *= 1. - .42 * smoothstep(.925, .945, cvGy) * step(cvGy, .945); up *= 1. - .25 * sl;
          cvWallD = mix(sh2, up, step(.765, cvGy)); vec3 lf2 = pt * 1.25 * (1. - .22 * step(abs(cvDx - .46), .02)); cvWallD = mix(cvWallD, mix(pt * .32, lf2, cvLeaf), cvDz * (1. - cvDoorG)); cvGl *= 1. - .35 * smoothstep(.66, .765, cvGy); cvPane = cvGl; }
        if (cvDoor > .5) { float ax = (cvFr.x - .5) * cvCW, dh = min(2.75, cvFH - .35), dy = cvY - .5; vec3 dc = cvB2 < .25 ? vec3(.05, .13, .085) : cvB2 < .45 ? vec3(.20, .05, .04) : cvB2 < .62 ? vec3(.05, .08, .16) : cvB2 < .82 ? vec3(.17, .095, .05) : vec3(.04); float fr2 = step(.50, abs(ax)) + step(dh - .10, cvY) + step(abs(cvY - (dh - .55)), .05); vec2 pq = vec2(fract((ax + .5) / .5) - .5, fract(dy / .68) - .5); float pn3 = step(max(abs(pq.x), abs(pq.y)), .36) - step(max(abs(pq.x), abs(pq.y)), .29); dc *= 1. - .35 * pn3; dc = mix(dc, vec3(.62, .47, .18), step(length(vec2(ax - .36, dy - 1.0)), .045)); if (cvNat) { float dl = abs(ax); if (cvK < 1.5) { dc = cvB2 < .55 ? vec3(.24, .028, .020) : vec3(.035, .030, .030); vec2 sp2 = (fract(vec2(dl / .15, dy / .27)) - .5) * vec2(.15, .27); dc = mix(dc, vec3(.62, .46, .16), step(length(sp2), .027) * step(.07, dl)); dc *= 1. - .6 * step(dl, .012); dc = mix(dc, vec3(.66, .50, .20), step(abs(length(vec2(dl - .14, dy - 1.05)) - .06), .018)); } else if (cvK < 2.5) dc = mix(vec3(.46, .42, .33), vec3(.12, .07, .045), max(step(.30, abs(fract(ax / .10) - .5)), step(.45, abs(fract(dy / .46) - .5)))); else { dc = (cvB2 < .3 ? vec3(.05, .13, .17) : cvB2 < .5 ? vec3(.08, .15, .07) : vec3(.19, .10, .05)) * (.78 + .32 * step(.5, fract(ax / .17))); vec2 sp2 = (fract(vec2(dl / .17, dy / .42)) - .5) * vec2(.17, .42); dc = mix(dc, vec3(.52, .43, .24), step(length(sp2), .024)); dc *= 1. - .5 * step(dl, .012); } } dc = mix(dc, cvNat ? dc * .62 : cvGl * .6 + .03, cvFan); cvWallD = mix(dc, cvFc, clamp(fr2, 0., 1.)) * (.80 + .2 * smoothstep(0., .5, dy)); cvWallD = mix(cvWallD, vec3(.42, .40, .37), step(cvY, .60)); }
        vec3 cvDet = mix(cvWallD, cvPane, cvWin); float cvGls = cvNat ? 0. : cvWin * (1. - max(cvFrame, cvBar)) * (1. - cvBal * .4);
        cvRfl *= mix(uGlassy > .5 ? cvRfA : uWinW * uWinH * cvWall * .8, cvGls * (1. - .55 * cvDr), cvFade);
        diffuseColor.rgb = mix(cvAvg, cvDet, cvFade);
        float cvL = cvHash(vec2(floor(cvCell.x / 3.0), cvCell.y) + cvSd * 1.3);
        float cvLitP = mix(uLitP, 0.75, cvG);
        vec3 cvEmit = cvWin * (1.0 - cvFrame) * (1.0 - cvBar * 0.8) * step(1.0 - cvLitP, cvG > .5 ? cvHs : cvL) * uNight * uWarm * uLight * (0.55 + 0.45 * cvHash(cvCell * 1.7)) * (1.0 + 0.5 * cvG) * (cvG > .5 ? .35 + 2.6 * cvGl : vec3(1. - .45 * cvDr)) + cvFan * uNight * uWarm * uLight * .5 * step(.4, cvB3);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.12, mix(uWinW * uWinH, cvWin, cvFade) * max(uGlassy, .5));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += cvEmit * 1.05 + cvRfl * (1. - uNight * .96) * 1.25 + cvWin * uNight * uGlassy * vec3(0.02, 0.035, 0.06);`);
  };
  return m;
}
const snowy = m => { const f = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { f(sh, rr); sh.fragmentShader = 'uniform float uSnow;\n' + sh.fragmentShader; }; return m; };
// only what is white takes the colour of its owner: glass, tyres and chrome keep theirs
const whites = m => { const f = m.onBeforeCompile, k = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null; m.onBeforeCompile = (sh, rr) => { if (f) f.call(m, sh, rr); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n{ float wh = step(.985, min(color.r, min(color.g, color.b))); vColor.xyz = color.xyz * mix(vec3(1.), instanceColor.xyz, wh); }\n#endif'); sh.uniforms.uLampW = U.uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLampW;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.20, .135, .07) * uLampW;'); /* the street lamps fall on them by night */ }; m.customProgramCacheKey = () => (k ? k() : '') + 'whites'; return m; };
let MATS = null;
function materials() {
  if (MATS) return MATS;
  MATS = {
    old: facadeMat({ style: 1, timber: 1, mull: 1, floorH: 3.2, colW: 3.0, winW: 0.38, winH: 0.46, glass: '#2a2c33', lit: 0.45, warm: '#ffb860' }),
    brick: facadeMat({ style: 1, brick: 1, mull: 1, floorH: 3.6, colW: 3.2, winW: 0.38, winH: 0.48, glass: '#262a31', lit: 0.5, warm: '#ffc070' }),
    stone: facadeMat({ style: 1, brick: .35, mull: 0.7, floorH: 3.8, colW: 3.4, winW: 0.46, winH: 0.52, glass: '#2b3440', lit: 0.55, warm: '#ffd590', env: 0.8 }),
    glassR: facadeMat({ cyl: 1, floorH: 3.9, colW: 1.7, winW: 0.90, winH: 0.70, glass: '#3b5a78', lit: 0.32, warm: '#fff0cc', rough: 0.24, metal: 0, env: 0.42, glassy: 1 }),
    glass: facadeMat({ floorH: 3.9, colW: 1.9, winW: 0.90, winH: 0.70, glass: '#3b5a78', lit: 0.32, warm: '#fff0cc', rough: 0.24, metal: 0, env: 0.42, glassy: 1 }),
    adobe: facadeMat({ round: 1, mull: 0.6, floorH: 3.6, colW: 5.5, winW: 0.22, winH: 0.42, glass: '#3a2e26', lit: 0.4, warm: '#ffb860' }),
    roof: whites(detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: .55 }))),
    plate: detail(new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: .6 })),
    v: vmat(), vShiny: vmat({ roughness: 0.4, metalness: 0.3 }), vCar: whites(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .10 })), vSoft: whites(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: 0 })),
  };
  return MATS;
}

// ---------- shop signs in the language of the street ----------
const SIGNW = {
  en: 'BAKERY|GROCER|BOOKS|TAILOR|CHEMIST|FLORIST|BUTCHER|IRONMONGER|TEA ROOMS|JEWELLER|HATTER|BOOTS & SHOES', us: 'BAKERY|GROCERIES|BOOKS|TAILOR|DRUG STORE|FLOWERS|MEAT MARKET|HARDWARE|COFFEE|JEWELER|HATS|SHOES',
  fr: 'BOULANGERIE|ÉPICERIE|LIBRAIRIE|TAILLEUR|PHARMACIE|FLEURISTE|BOUCHERIE|QUINCAILLERIE|CAFÉ|BIJOUTERIE|CHAPELLERIE|CHAUSSURES', de: 'BÄCKEREI|LEBENSMITTEL|BUCHHANDLUNG|SCHNEIDER|APOTHEKE|BLUMEN|METZGEREI|EISENWAREN|KAFFEEHAUS|JUWELIER|HÜTE|SCHUHE',
  es: 'PANADERÍA|ULTRAMARINOS|LIBRERÍA|SASTRERÍA|FARMACIA|FLORES|CARNICERÍA|FERRETERÍA|CAFÉ|JOYERÍA|SOMBREROS|ZAPATERÍA', pt: 'PADARIA|MERCEARIA|LIVRARIA|ALFAIATE|FARMÁCIA|FLORES|TALHO|FERRAGENS|CAFÉ|JOALHERIA|CHAPÉUS|SAPATARIA',
  it: 'PANIFICIO|DROGHERIA|LIBRERIA|SARTORIA|FARMACIA|FIORI|MACELLERIA|FERRAMENTA|CAFFÈ|GIOIELLERIA|CAPPELLI|CALZATURE', nl: 'BAKKERIJ|KRUIDENIER|BOEKHANDEL|KLEERMAKER|APOTHEEK|BLOEMEN|SLAGERIJ|IJZERWAREN|KOFFIEHUIS|JUWELIER|HOEDEN|SCHOENEN',
  ru: 'БУЛОЧНАЯ|БАКАЛЕЯ|КНИГИ|ПОРТНОЙ|АПТЕКА|ЦВЕТЫ|МЯСО|ХОЗТОВАРЫ|ЧАЙНАЯ|ЮВЕЛИР|ШЛЯПЫ|ОБУВЬ', uk: 'ХЛІБ|ПРОДУКТИ|КНИГИ|ОДЯГ|АПТЕКА|КВІТИ|МОЛОКО|КАВА|ЧАЙ|ЮВЕЛІР|КАПЕЛЮХИ|ВЗУТТЯ', bg: 'ХЛЕБАРНИЦА|БАКАЛИЯ|КНИГИ|ШИВАЧ|АПТЕКА|ЦВЕТЯ|МЕСО|ЖЕЛЕЗАРИЯ|КАФЕ|БИЖУТА|ШАПКИ|ОБУВКИ',
  pl: 'PIEKARNIA|SPOŻYWCZY|KSIĘGARNIA|KRAWIEC|APTEKA|KWIATY|RZEŹNIK|ŻELAZO|KAWIARNIA|JUBILER|KAPELUSZE|OBUWIE', cs: 'PEKAŘSTVÍ|POTRAVINY|KNIHY|KREJČÍ|LÉKÁRNA|KVĚTINY|ŘEZNICTVÍ|ŽELEZÁŘSTVÍ|KAVÁRNA|KLENOTY|KLOBOUKY|OBUV', hu: 'PÉKSÉG|FŰSZER|KÖNYVEK|SZABÓ|GYÓGYSZERTÁR|VIRÁG|HENTES|VASÁRU|KÁVÉHÁZ|ÉKSZERÉSZ|KALAPOK|CIPŐ', ro: 'BRUTĂRIE|BĂCĂNIE|LIBRĂRIE|CROITORIE|FARMACIE|FLORI|MĂCELĂRIE|FIERĂRIE|CAFENEA|BIJUTERIE|PĂLĂRII|PANTOFI', sr: 'PEKARA|BAKALNICA|KNJIŽARA|KROJAČ|APOTEKA|CVEĆE|MESARA|GVOŽĐARA|KAFANA|ZLATAR|ŠEŠIRI|OBUĆA', sq: 'FURRË|USHQIMORE|LIBRARI|RROBAQEPËS|FARMACI|LULE|MISH|HEKURISHTE|KAFE|ARGJENDARI|KAPELA|KËPUCË',
  sv: 'BAGERI|SPECERIER|BOKHANDEL|SKRÄDDARE|APOTEK|BLOMMOR|SLAKTERI|JÄRNHANDEL|KAFÉ|JUVELERARE|HATTAR|SKOR', da: 'BAGERI|KØBMAND|BOGHANDEL|SKRÆDDER|APOTEK|BLOMSTER|SLAGTER|ISENKRAM|KAFÉ|GULDSMED|HATTE|SKO', no: 'BAKERI|KOLONIAL|BOKHANDEL|SKREDDER|APOTEK|BLOMSTER|SLAKTER|JERNVARE|KAFÉ|GULLSMED|HATTER|SKO', fi: 'LEIPOMO|SEKATAVARA|KIRJAKAUPPA|RÄÄTÄLI|APTEEKKI|KUKKIA|LIHAKAUPPA|RAUTAKAUPPA|KAHVILA|KULTASEPPÄ|HATTUJA|KENKIÄ', is: 'BAKARÍ|MATVÖRUR|BÆKUR|KLÆÐSKERI|APÓTEK|BLÓM|KJÖT|JÁRNVÖRUR|KAFFI|GULLSMIÐUR|HATTAR|SKÓR', et: 'PAGAR|TOIDUKAUP|RAAMATUD|RÄTSEP|APTEEK|LILLED|LIHA|RAUAKAUP|KOHVIK|JUVEEL|KÜBARAD|KINGAD', lv: 'MAIZE|PĀRTIKA|GRĀMATAS|DRĒBNIEKS|APTIEKA|ZIEDI|GAĻA|DZELZS|KAFEJNĪCA|JUVELIERIS|CEPURES|APAVI', lt: 'KEPYKLA|MAISTAS|KNYGOS|SIUVĖJAS|VAISTINĖ|GĖLĖS|MĖSA|GELEŽIS|KAVINĖ|JUVELYRAS|SKRYBĖLĖS|AVALYNĖ',
  tr: 'FIRIN|BAKKAL|KİTAPÇI|TERZİ|ECZANE|ÇİÇEKÇİ|KASAP|HIRDAVAT|KAHVEHANE|KUYUMCU|ŞAPKA|AYAKKABI', el: 'ΦΟΥΡΝΟΣ|ΠΑΝΤΟΠΩΛΕΙΟ|ΒΙΒΛΙΑ|ΡΑΦΕΙΟ|ΦΑΡΜΑΚΕΙΟ|ΑΝΘΗ|ΚΡΕΟΠΩΛΕΙΟ|ΣΙΔΗΡΙΚΑ|ΚΑΦΕΝΕΙΟ|ΚΟΣΜΗΜΑΤΑ|ΚΑΠΕΛΑ|ΥΠΟΔΗΜΑΤΑ', he: 'מאפייה|מכולת|ספרים|חייט|בית מרקחת|פרחים|אטליז|בדים|קפה|תכשיטים|תבלינים|נעליים',
  ar: 'مخبز|بقالة|مكتبة|خياط|صيدلية|زهور|جزار|أقمشة|مقهى|مجوهرات|توابل|أحذية', fa: 'نانوایی|خواربار|کتابفروشی|خیاطی|داروخانه|گل فروشی|قصابی|پارچه|قهوه خانه|جواهری|ادویه|کفش', ur: 'دواخانہ|کریانہ|کتاب گھر|درزی|مٹھائی|پھول|برتن|کپڑا|چائے|زیورات|مصالحہ|جوتے',
  zh: '餅店|雜貨|書局|綢緞|藥房|米行|酒樓|布店|茶莊|銀樓|當舖|鞋店', zs: '蛋糕|百货|书店|服装|药房|粮店|饭店|布店|茶庄|珠宝|银行|鞋店', ja: '菓子|米店|書店|呉服|薬局|花屋|食堂|酒場|茶屋|時計店|質屋|靴店', ko: '빵집|쌀집|서점|양복점|약국|꽃집|식당|철물|다방|금은방|포목|구두', vi: 'TIỆM BÁNH|TẠP HÓA|HIỆU SÁCH|THỢ MAY|NHÀ THUỐC|HOA|QUÁN PHỞ|VẢI|CÀ PHÊ|VÀNG BẠC|TRÀ|GIÀY DÉP',
  hi: 'मिठाई|किराना|किताबें|दर्ज़ी|दवाखाना|फूल|बर्तन|कपड़ा|चाय|आभूषण|मसाले|जूते', bn: 'মিষ্টি|মুদি|বই|দর্জি|ঔষধ|ফুল|বাসন|কাপড়|চা|গহনা|মশলা|জুতা', th: 'ขนม|ข้าวสาร|หนังสือ|ตัดเสื้อ|ร้านยา|ดอกไม้|อาหาร|ผ้าไหม|กาแฟ|ทอง|ชา|รองเท้า', id: 'TOKO ROTI|KELONTONG|TOKO BUKU|PENJAHIT|APOTEK|BUNGA|BERAS|KAIN BATIK|KOPI|PERHIASAN|REMPAH|SEPATU', am: 'ዳቦ|ቅመም|መጻሕፍት|ልብስ|መድኃኒት|አበባ|ሥጋ|ጨርቅ|ቡና|ወርቅ|ሻይ|ጫማ',
};
const SIGNBIG = { en: 'HOTEL|BANK|CINEMA', us: 'HOTEL|BANK|THEATER', fr: 'HÔTEL|BANQUE|CINÉMA', de: 'HOTEL|BANK|KINO', es: 'HOTEL|BANCO|CINE', pt: 'HOTEL|BANCO|CINEMA', it: 'HOTEL|BANCA|CINEMA', nl: 'HOTEL|BANK|BIOSCOOP', ru: 'ГОСТИНИЦА|БАНК|КИНО', uk: 'ГОТЕЛЬ|БАНК|КІНО', bg: 'ХОТЕЛ|БАНКА|КИНО', pl: 'HOTEL|BANK|KINO', cs: 'HOTEL|BANKA|KINO', hu: 'HOTEL|BANK|MOZI', ro: 'HOTEL|BANCA|CINEMA', sr: 'HOTEL|BANKA|BIOSKOP', sq: 'HOTEL|BANKA|KINEMA', sv: 'HOTELL|BANK|BIO', da: 'HOTEL|BANK|BIOGRAF', no: 'HOTELL|BANK|KINO', fi: 'HOTELLI|PANKKI|ELOKUVAT', is: 'HÓTEL|BANKI|BÍÓ', et: 'HOTELL|PANK|KINO', lv: 'VIESNĪCA|BANKA|KINO', lt: 'VIEŠBUTIS|BANKAS|KINAS', tr: 'OTEL|BANKA|SİNEMA', el: 'ΞΕΝΟΔΟΧΕΙΟ|ΤΡΑΠΕΖΑ|ΣΙΝΕΜΑ', he: 'מלון|בנק|קולנוע', ar: 'فندق|بنك|سينما', fa: 'هتل|بانک|سینما', ur: 'ہوٹل|بینک|سینما', zh: '酒店|銀行|戲院', zs: '酒店|银行|影院', ja: 'ホテル|銀行|映画', ko: '호텔|은행|극장', vi: 'KHÁCH SẠN|NGÂN HÀNG|RẠP PHIM', hi: 'होटल|बैंक|सिनेमा', bn: 'হোটেল|ব্যাংক|সিনেমা', th: 'โรงแรม|ธนาคาร|โรงหนัง', id: 'HOTEL|BANK|BIOSKOP', am: 'ሆቴል|ባንክ|ሲኒማ' }; // from 1945 they take the place of the ironmonger, the hatter and the tailor
const SIGNCC = { us: 'USA CAN', fr: 'FRA BEL LUX MCO HTI SEN CIV MLI CMR COG COD GAB BEN TGO NER BFA TCD CAF MDG GIN GLP MTQ', de: 'DEU AUT CHE', es: 'ESP MEX ARG COL PER CHL VEN ECU BOL PRY URY CUB DOM PAN CRI NIC HND SLV GTM PRI GNQ', pt: 'PRT BRA AGO MOZ CPV GNB', it: 'ITA SMR', nl: 'NLD SUR', ru: 'RUS BLR KAZ KGZ UZB TKM TJK MNG GEO ARM', uk: 'UKR', bg: 'BGR MKD', pl: 'POL', cs: 'CZE SVK', hu: 'HUN', ro: 'ROU MDA', sr: 'SRB HRV SVN BIH MNE', sq: 'ALB XKX', sv: 'SWE', da: 'DNK', no: 'NOR', fi: 'FIN', is: 'ISL', et: 'EST', lv: 'LVA', lt: 'LTU', tr: 'TUR AZE', el: 'GRC CYP', he: 'ISR', ar: 'EGY SYR LBN JOR IRQ SAU ARE KWT QAT BHR OMN YEM DZA TUN MAR LBY SDN PSE MRT', fa: 'IRN AFG', ur: 'PAK', zh: 'CHN TWN HKG MAC SGP', ja: 'JPN', ko: 'KOR PRK', vi: 'VNM', hi: 'IND NPL', bn: 'BGD', th: 'THA', id: 'IDN MYS BRN', am: 'ETH' };
function signLang(c, y) {
  const cc = c.c, n = c.n; let l = 'en'; for (const k in SIGNCC) if (SIGNCC[k].includes(cc)) { l = k; break; }
  if (['Antwerp', 'Ghent', 'Bruges'].includes(n)) l = 'nl'; if (['Quebec City', 'Quebec', 'Montreal', 'Geneva', 'Lausanne', 'New Orleans'].includes(n) && (cc !== 'USA' || y < 1840)) l = 'fr';
  if (cc === 'TUR' && y < 1929) l = 'ar'; if (cc === 'UKR' && y < 1991) l = 'ru'; if (['EST', 'LVA'].includes(cc) && y < 1919) l = 'de'; if (cc === 'LTU' && y < 1919) l = 'pl'; if (cc === 'FIN' && y < 1870) l = 'sv'; if (cc === 'NOR' && y < 1880) l = 'da';
  if (cc === 'CHN' && y >= 1958) l = 'zs'; if (cc === 'SGP' && y >= 1965) l = 'en'; if ((cc === 'KOR' || cc === 'PRK') && y < 1900) l = 'zh'; if (cc === 'VNM' && y < 1905) l = 'zh'; if (cc === 'ISR' && y < 1925) l = 'ar'; if (cc === 'AZE' && y < 1992) l = 'ru'; if (['GEO', 'ARM', 'MNG'].includes(cc) && (y < 1850 || y > 1992)) l = 'en'; if (['UZB', 'TKM', 'TJK', 'KAZ', 'KGZ'].includes(cc) && y < 1870) l = 'fa';
  if (['DZA', 'TUN', 'MAR'].includes(cc) && y > 1885 && y < 1962) l = 'fr'; if (cc === 'PHL') l = y < 1900 ? 'es' : 'en'; if (cc === 'PAK' && y < 1947) l = 'ur'; return l;
}
const signTex = () => { if (!signTex.t) { const c = document.createElement('canvas'); c.width = c.height = 1024; signTex.c = c; const t = signTex.t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; } return signTex.t; };
function paintSigns(c, y) { // twelve rows across for shop fronts, twelve narrow columns below for hanging signs
  const l = signLang(c, y), key = l + (y < 1890 ? 0 : y < 1945 ? 1 : 2); signTex(); if (signTex.k === key) return; signTex.k = key; const g = signTex.c.getContext('2d'), W = SIGNW[l].split('|').map((w, i) => y >= 1945 && (i === 10 || i === 7 || i === 3) ? SIGNBIG[l].split('|')[i === 10 ? 0 : i === 7 ? 1 : 2] : w), east = ['zh', 'zs', 'ja', 'ko'].includes(l);
  const fam = east ? '"Noto Serif CJK SC", "Songti SC", "Hiragino Mincho ProN", "Yu Mincho", "SimSun", serif' : y < 1890 ? 'Georgia, "Times New Roman", serif' : y < 1945 ? '"Copperplate", "Copperplate Gothic Bold", "Gill Sans", "Century Gothic", Georgia, sans-serif' : '"Helvetica Neue", Helvetica, Arial, sans-serif';
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  W.forEach((w, i) => { let s = east ? 56 : 52; g.font = `bold ${s}px ${fam}`; const sp = east ? w.length * 1.6 : 1, t = !east && /^[\u0020-\u024F\u0370-\u04FF\u1E00-\u1EFF]+$/.test(w) ? w.split('').join('\u200a') : east ? w.split('').join('\u2003') : w; let tw = g.measureText(t).width; if (tw > 900) { s *= 900 / tw; g.font = `bold ${s}px ${fam}`; } g.fillText(t, 512, i * 64 + 34);
    const x = i * 85 + 42; if (east) { const n = w.length, q = Math.min(74, 240 / n); g.font = `bold ${q * .86}px ${fam}`; [...w].forEach((ch, k) => g.fillText(ch, x, 896 + (k - (n - 1) / 2) * q + 3)); } else { g.save(); g.translate(x, 896); g.rotate(-Math.PI / 2); let z = 50; g.font = `bold ${z}px ${fam}`; const tv = g.measureText(w).width; if (tv > 244) { z *= 244 / tv; g.font = `bold ${z}px ${fam}`; } g.fillText(w, 0, 3); g.restore(); } });
  signTex.t.needsUpdate = true;
}
// boards and neon: a painted panel by day, glowing tubes by night
function signMat() {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSign: U.uSign, uNight: U.uNight, uHolo: { value: built.y >= 2030 ? 1 : 0 }, uSnBig: { value: built.y >= 1945 ? 1 : 0 } });
    sh.vertexShader = 'varying vec4 vSp; varying vec3 vSo; varying vec2 vSh; varying float vSr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSp = vec4(0.); vSo = normal; vSh = vec2(position.y, 1.); vSr = 0.;\n#ifdef USE_INSTANCING\n vSp = vec4(position.x, position.z, length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); vSh.y = length(instanceMatrix[1].xyz); vSr = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);\n#endif');
    sh.fragmentShader = 'uniform sampler2D uSign; uniform float uNight, uHolo, uSnBig; varying vec4 vSp; varying vec3 vSo; varying vec2 vSh; varying float vSr;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { bool sd = abs(vSo.x) > abs(vSo.z); float wd = sd ? vSp.w : vSp.z, u = (sd ? vSp.y : vSp.x) + .5, fl = (vSo.z < -.5 || vSo.x > .5) ? 1. : 0.; u = mix(u, 1. - u, fl); vec3 c = diffuseColor.rgb; vec2 p = vec2(u * wd, vSh.x * vSh.y); float ed = min(min(p.x, wd - p.x), min(p.y, vSh.y - p.y)), row = floor(vSr * 11.99), t; if (vSh.y > 9. || wd > 6.) { float q = floor(vSr * 3.99); row = uSnBig > .5 ? (q < 1.6 ? 10. : q < 2.6 ? 7. : 3.) : q < .5 ? 2. : q < 1.5 ? 8. : q < 2.5 ? 9. : 11.; } /* no butcher on a skyscraper */
        if (vSh.y > wd * 1.25) t = texture2D(uSign, vec2((row * 85. + 4. + 77. * u) / 1024., (4. + 248. * vSh.x) / 1024.)).r; else t = texture2D(uSign, vec2((u - .5) * min(1., .40 + wd * .05) + .5, 1. - (row + 1. - clamp((vSh.x - .5) * vSh.y / min(vSh.y * .62, wd * .22) + .5, 0., 1.)) * .0625)).r;
        float bd = step(ed, .13) - step(ed, .06); vec3 pan = mix(c * .55, c * .05 + .006, uNight), ink = mix(vec3(.86), mix(c, vec3(1.), .35), uNight); vec3 o = mix(pan, ink, max(t, bd * .9)); if (uHolo > .5) o = mix(o, c * (.55 + .45 * sin(p.y * 9.)), .35);
        if (abs(vSo.y) > .5 || wd < .5) o = vec3(.05); diffuseColor.rgb = o; }`); }; return m; }

// ---------- site from the real map ----------
const ISLAM = new Set(['TUR', 'EGY', 'DZA', 'TUN', 'MAR', 'IRN', 'IRQ', 'SYR', 'AZE', 'LBY', 'JOR', 'SAU', 'PAK', 'AFG', 'BGD', 'IDN', 'MYS', 'BRN', 'ARE', 'KWT', 'QAT', 'BHR', 'OMN', 'YEM', 'UZB', 'TKM', 'TJK', 'KGZ', 'KAZ', 'SDN', 'SOM', 'MLI', 'NER', 'SEN', 'MRT', 'TCD', 'DJI', 'GMB', 'GIN', 'PSE', 'MDV', 'COM']);
const HUMID_ISLAM = new Set(['BGD', 'IDN', 'MYS', 'BRN', 'MDV', 'COM', 'SEN', 'GMB', 'GIN']);   // mosques, but green country and pitched roofs
const EAST_ASIA = new Set(['CHN', 'JPN', 'KOR', 'PRK', 'TWN', 'VNM', 'MNG', 'HKG', 'MAC', 'SGP']);
const SOUTH_ASIA = new Set(['IND', 'NPL', 'LKA', 'THA', 'MMR', 'KHM', 'LAO', 'BTN']);
const NEW_WORLD = new Set(['AUS', 'NZL', 'ZAF']);
const ORTHO = new Set(['RUS', 'UKR', 'BLR', 'GRC', 'BGR', 'SRB', 'ROU', 'GEO', 'ARM', 'MDA', 'CYP', 'MKD', 'MNE']);
// where the old houses have flat roofs of clay or stone: the Maghreb and the Levant, Mesopotamia, Persia, Turkestan, inner Anatolia, Tibet, Malta
const FLATC = 'DZA TUN MAR LBY EGY SYR IRQ JOR ISR PSE SAU YEM OMN ARE QAT BHR KWT AFG MLT', FLATN = new Set(['Kashgar', 'Lhasa', 'Konya', 'Erzurum', 'Diyarbakir', 'Gaziantep', 'Kayseri', 'Baku', 'Mosul', 'Aleppo']), flatLand = (c, s, y) => FLATN.has(c.n) && y < 1960 || c.n === 'Santa Fe' || /^(Albuquerque|Tucson|El Paso)$/.test(c.n) && y < 1885 || c.n === 'Tbilisi' && y < 1850 || c.n === 'Yerevan' && y < 1900 || FLATC.includes(c.c) || c.c === 'IRN' && c.n !== 'Rasht' || /^(UZB|TKM|TJK)$/.test(c.c) && y < 1935 || s.reg === 'islam' && s.lat < 36.5;
// towns of the Islamic world and Africa in ploughed land, olive hills or savanna, not in the sand
const STEPPE = new Set(['Oran', 'Casablanca', 'Rabat', 'Fez', 'Tangier', 'Jerusalem', 'Tel Aviv', 'Amman', 'Kirkuk', 'Shiraz', 'Lahore', 'Islamabad', 'Peshawar', 'Bamako', 'Niamey', 'Windhoek']);
// towns that looked like another country than the one they lie in today: [from, until, country, 1 = only the buildings (people, beasts and carts are those of the land), region]
const MX9 = [[0, 1849, 'MEX']], WI9 = [[0, 9999, 'AUS', 1]], BK9 = [[0, 1878, 'BIH']], HU9 = [[0, 1923, 'HUN']], AT9 = [[0, 1923, 'AUT']];
const AS = { 'Königsberg': [[0, 1945, 'DEU']], Lviv: [[0, 9999, 'POL']], Chernivtsi: [[0, 1944, 'AUT']], Uzhhorod: [[0, 1945, 'HUN']], 'Cluj-Napoca': HU9, Oradea: HU9, Arad: HU9, 'Timișoara': AT9, 'Brașov': AT9, Sibiu: AT9, Zagreb: [[0, 9999, 'AUT', 1]], Ljubljana: [[0, 9999, 'AUT', 1]],
  Belgrade: [[0, 1830, 'BIH']], Sofia: BK9, Plovdiv: BK9, Varna: BK9, 'Constanța': BK9, Thessaloniki: [[0, 1912, 'BIH']], Athens: [[0, 1833, 'BIH']], Yerevan: [[0, 1828, 'IRN']],
  Almaty: [[1854, 1991, 'RUS']], Astana: [[1830, 1991, 'RUS']], Bishkek: [[1878, 1991, 'RUS']], Harbin: [[1898, 1946, 'RUS', 1]], Dalian: [[1899, 1946, 'RUS', 1]], Qingdao: [[1898, 1946, 'DEU', 1, 'north']],
  'San Antonio': MX9, 'Los Angeles': MX9, 'San Francisco': MX9, 'San Jose': MX9, 'San Diego': MX9, 'Santa Fe': [[0, 1880, 'MEX']], Albuquerque: [[0, 1880, 'MEX']], Tucson: [[0, 1880, 'MEX']], 'El Paso': [[0, 1870, 'MEX']], 'St. Augustine': [[0, 1821, 'CUB', 0, 'latam']], 'New Orleans': [[0, 1862, 'CUB', 0, 'latam']], Mobile: [[0, 1813, 'CUB', 0, 'latam']],
  Honolulu: [[0, 1840, 'FJI'], [1840, 1959, 'AUS', 1]], Kingston: WI9, Nassau: WI9, 'Belize City': WI9, Georgetown: WI9, 'Port of Spain': WI9, Paramaribo: WI9, 'Port Louis': [[0, 9999, 'HTI', 1, 'latam']],
  Asmara: [[1893, 9999, 'ITA', 1, 'med']], Maputo: [[1890, 9999, 'PRT', 1, 'med']], Luanda: [[0, 9999, 'PRT', 1, 'med']], Windhoek: [[1892, 1960, 'DEU', 1, 'north']], Kochi: [[0, 1950, 'LKA', 1]], Calicut: [[0, 1950, 'LKA', 1]], Srinagar: [[0, 1950, 'NPL', 1]] };
const styled = (c, y) => { const q = (AS[c.n] || []).find(e => y >= e[0] && y < e[1]); return q ? Object.create(c, { c: { value: q[2], enumerable: true }, cp: { value: q[3] ? c.c : q[2] }, asReg: { value: q[4] || '' } }) : c; };
function siteOf(c, y = 2000) {
  const h = c.h, [lon, lat] = llOf(h), ring = new Set([h]);
  let fr = [h]; for (let k = 0; k < 2; k++) { const nx = []; for (const i of fr) for (const j of neighbors(i)) if (!ring.has(j)) { ring.add(j); nx.push(j); } fr = nx; }
  let wx = 0, wz = 0, nw = 0, n1 = 0, emax = 0, ex = 0, ez = 0, desert = 0; const ring1 = new Set(neighbors(h));
  for (const j of ring) { const dx = HX[j] - HX[h], dz = HY[j] - HY[h], d = Math.hypot(dx, dz) || 1;
    if (TER[j] <= 2) { wx += dx / d; wz += dz / d; nw++; if (ring1.has(j)) n1++; }
    const e = (G.elev[j] || 0) * 10; if (e > emax) { emax = e; ex = dx / d; ez = dz / d; } if (TER[j] === 8) desert++; }
  // nearest river
  let river = null, best = 30;
  for (const rv of G.rivers) for (let k = 1; k + 3 < rv.length; k += 2) { const ax = rv[k], ay = rv[k + 1] + R, bx = rv[k + 2], by = rv[k + 3] + R;
    const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1, u = clamp01(((c.x - ax) * vx + (c.y - ay) * vy) / L2), px = ax + u * vx - c.x, py = ay + u * vy - c.y, d = Math.hypot(px, py);
    if (d < best) { best = d; river = { ang: Math.atan2(vy, vx), rank: rv[0] }; } }
  const ds = new Set(c.d.map(d => d[0]));
  let water = (n1 >= 2 || nw >= 7 || (n1 >= 1 && ds.has('PORT'))) ? { x: wx / nw, z: wz / nw } : null;
  if (water) { const L = Math.hypot(water.x, water.z) || 1; water = { x: water.x / L, z: water.z / L }; }
  if (!water && ds.has('PORT') && !river) river = { ang: 0.6, rank: 3 };
  const swahili = /^(Zanzibar|Mombasa|Mogadishu)$/.test(c.n) /* coral stone and flat roofs among the palms */, faith = swahili || ISLAM.has(c.c) || c.n === 'Kashgar' || c.c === 'ISR' && y < 1925 /* flat roofs of stone until the garden suburbs */ ? 'islam' : ORTHO.has(c.c) ? 'ortho' : EAST_ASIA.has(c.c) ? 'east' : SOUTH_ASIA.has(c.c) ? 'south' : 'church';
  const reg = c.asReg ? c.asReg : swahili || HUMID_ISLAM.has(c.c) ? 'south' : c.c === 'FJI' || c.c === 'PNG' ? 'africa' : c.c === 'BIH' ? 'med' : c.c === 'GRC' || c.c === 'CYP' ? 'med' : faith !== 'church' ? faith : NEW_WORLD.has(c.c) ? 'na' : c.c === 'PHL' || c.c === 'MEX' ? 'latam' : lon > -20 && lon < 52 && lat < 16 ? 'africa' : lon < -50 ? (lat < 26 ? 'latam' : 'na') : (lat < 44.5 || ['ITA', 'HRV', 'SMR', 'MCO', 'SVN'].includes(c.c) || (c.c === 'FRA' && lat < 45.3) ? 'med' : 'north');
  return { cc: c.c, lat, lon, water, river, mtn: emax > 900 ? { e: emax, x: ex, z: ez } : null, desert: !STEPPE.has(c.n) && (desert > ring.size * 0.3 || reg === 'islam' && lat < 36), reg, faith, ds, elev: (G.elev[h] || 0) * 10 };
}
const BRIDGE = new Set(['brooklyn', 'golden_gate', 'ponte25', 'bosphorus', 'oresund', 'great_belt', 'maria_pia', 'afsluitdijk', 'delta_works', 'harbourbridge', 'chunnel']); // wonders that stand over the water
const SPAN = new Set(['brooklyn', 'golden_gate', 'ponte25', 'bosphorus', 'oresund', 'great_belt', 'maria_pia', 'harbourbridge']);
// a model without the sheet of water it brings along, for a place that has water of its own
const DRY = new Map(); function dryGeo(o) { if (DRY.has(o.key)) return DRY.get(o.key); const g = o.geo, gl = g.attributes.glow, n = gl.count, keep = []; for (let i = 0; i < n; i += 3) if (gl.getX(i) !== 2) keep.push(i); const h = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], q = a.itemSize, A = new Float32Array(keep.length * 3 * q); keep.forEach((i, j) => A.set(a.array.subarray(i * q, (i + 3) * q), j * 3 * q)); h.setAttribute(k, new THREE.BufferAttribute(A, q)); } { const N = h.attributes.normal, K = h.attributes.color; if (N && K) for (let i = 0; i < K.count; i++) if (N.getY(i) > .95 && K.getX(i) + K.getY(i) + K.getZ(i) < .22) K.setXYZ(i, .135, .132, .126); } h.computeBoundingBox(); h.computeBoundingSphere(); DRY.set(o.key, h); return h; } // the roadway of a bridge is grey, not black, in the light of the city
// the statue without the mountain it brings along, for the place where the mountain itself stands
let STAT = null; const statue = o => { if (STAT) return STAT; const g = o.geo, P = g.attributes.position, keep = [], y0 = 95.5; for (let i = 0; i < P.count; i += 3) if (Math.min(P.getY(i), P.getY(i + 1), P.getY(i + 2)) > y0 && Math.hypot(P.getX(i), P.getZ(i)) < 34) keep.push(i); const h = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], q = a.itemSize, A = new Float32Array(keep.length * 3 * q); keep.forEach((i, j) => A.set(a.array.subarray(i * q, (i + 3) * q), j * 3 * q)); h.setAttribute(k, new THREE.BufferAttribute(A, q)); } h.translate(0, -y0 - .5, 0); h.computeBoundingBox(); h.computeBoundingSphere(); return (STAT = h); };
// the shortest way across the water at a place: direction, width, and how far the middle lies from it
// a beam of width w and height h along a path of points [x, z, y], set off sideways, its underside y0 above the path
function beamWay(P, w, h, off, y0, c) { const n = P.length, pos = [], R = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, q = (o, y) => [p[0] + nx * o, p[2] + y, p[1] + nz * o]; return [q(off - w / 2, y0), q(off + w / 2, y0), q(off + w / 2, y0 + h), q(off - w / 2, y0 + h)]; }), tri = (a, b, d) => pos.push(...a, ...b, ...d);
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < 4; j++) { const A = R[i][j], B = R[i][(j + 1) % 4], C2 = R[i + 1][(j + 1) % 4], D = R[i + 1][j]; tri(A, B, C2); tri(A, C2, D); } const s = R[0], e = R[n - 1]; tri(s[0], s[3], s[2]); tri(s[0], s[2], s[1]); tri(e[0], e[1], e[2]); tri(e[0], e[2], e[3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return paint(g, c); }
function crossing(x, z, isWater) { let best = null; if (!isWater(x, z)) { let f = null; for (let q = 5; q <= 190 && !f; q += 5) for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18, c = Math.cos(a), s = Math.sin(a); if (isWater(x + c * q, z + s * q) && isWater(x + c * (q + 5), z + s * (q + 5))) { f = [x + c * (q + 5), z + s * (q + 5)]; break; } } if (!f) return null; [x, z] = f; } // the spot lies beside the water: go to it
  const T = []; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 24, dx = Math.cos(a), dz = Math.sin(a), run = q => { for (let d = 4; d < 560; d += 5) if (!isWater(x + dx * d * q, z + dz * d * q) && !isWater(x + dx * (d + 16) * q, z + dz * (d + 16) * q)) return d; return 1e9; }, p = run(1), m = run(-1); if (p < 1e9 && m < 1e9) { const o = { a, dx, dz, L: p + m, c: (p - m) / 2, run }; T.push(o); if (!best || o.L < best.L) best = o; } } if (best && T.length > 3) { /* square across: the mean of the short ways over */ let u = 0, v = 0; for (const o of T) { const w = Math.max(0, 1 - (o.L / best.L - 1) / .22); u += Math.cos(o.a * 2) * w; v += Math.sin(o.a * 2) * w; } const a = Math.atan2(v, u) / 2, dx = Math.cos(a), dz = Math.sin(a), go = q => { for (let d = 4; d < 560; d += 5) if (!isWater(x + dx * d * q, z + dz * d * q) && !isWater(x + dx * (d + 16) * q, z + dz * (d + 16) * q)) return d; return 1e9; }, p = go(1), m = go(-1); if (p + m < best.L * 1.35) best = { a, dx, dz, L: p + m, c: (p - m) / 2 }; } if (best) { const cx = x + best.dx * best.c, cz = z + best.dz * best.c; best.land = [-1, 1].map(q => { let d = best.L / 2 + 8; while (d < 700 && !isWater(cx + best.dx * d * q, cz + best.dz * d * q)) d += 8; return d; }); } return best; } // land: how far solid ground reaches on either side
// what carries the road from the ends of a bridge model to the shore: a deck of the same height, width and colour on piers, then a ramp
const BRC = { brooklyn: '#a08a6a', golden_gate: '#b5382a', ponte25: '#b5382a', harbourbridge: '#6f7a80', maria_pia: '#5a6268' };
function approaches(g, L, id, land) { const P = g.attributes.position, N = g.attributes.normal, l = [], E = [[0, 0, 0], [0, 0, 0]]; for (let i = 0; i < P.count; i += 3) { if (N.getY(i) < .95 || P.getY(i) < 9) continue; const z = [P.getZ(i), P.getZ(i + 1), P.getZ(i + 2)], a = Math.min(...z), b = Math.max(...z); if (a > -4 || b < 4 || b - a < 8 || b - a > 30) continue; for (let k = 0; k < 3; k++) { const x = P.getX(i + k), e = E[x > 0 ? 1 : 0]; if (Math.abs(x) > e[0]) { e[0] = Math.abs(x); e[1] = P.getY(i); e[2] = b - a; } } }
  { const [a, b] = E; if (a[0] && b[0] && Math.abs(a[0] - b[0]) > 20) { const m = a[0] < b[0] ? a : b; E[0] = [...m]; E[1] = [...m]; } }
  const hx = BRC[id] || '#b9bec1', st = id === 'brooklyn' ? '#b5a98f' : '#b9b8b0'; [-1, 1].forEach((q, k) => { const [X, top, w] = E[k]; if (!X) return; const t = 2.6, len = Math.max(0, L / 2 - X + 26); if (len > 4) { l.push(box(len, t, w, hx, q * (X + len / 2), top - t, 0), box(len, .3, w * .82, '#6a6966', q * (X + len / 2), top, 0), ...[-1, 1].map(p => box(len, 1.2, .5, hx, q * (X + len / 2), top, p * w * .48))); for (let d = 16; d < len - 6; d += 30) l.push(box(4.2, top - t + 6, w * .78, st, q * (X + d), -6, 0), box(5.4, 1.4, w * .9, st, q * (X + d), top - t - 1.4, 0)); }
    const x0 = X + len, R0 = Math.max(20, Math.min(top * 2.4, (land ? land[k] : 1e9) - x0 - 6)), n = 10; for (let i = 0; i < n; i++) { const h = top * (1 - (i + .5) / n), xm = q * (x0 + R0 * (i + .5) / n); l.push(at(paint(new THREE.BoxGeometry(Math.hypot(R0, top) / n + .3, 1.4, w), hx), xm, h - .7, 0, 0, 0, -q * Math.atan2(top, R0)), at(paint(new THREE.BoxGeometry(Math.hypot(R0, top) / n + .3, .2, w * .82), '#6a6966'), xm, h + .1, 0, 0, 0, -q * Math.atan2(top, R0)), ...[-1, 1].map(p => at(paint(new THREE.BoxGeometry(Math.hypot(R0, top) / n + .3, 1.2, .5), hx), xm, h + .5, p * w * .48, 0, 0, -q * Math.atan2(top, R0)))); if (i % 2 === 0) l.push(box(2.6, Math.max(.5, h - 1), w * .8, st, xm, 0, 0)); } }); return l; }
function eraOf(y) { return y < 1780 ? 0 : y < 1870 ? 1 : y < 1940 ? 2 : y <= 2025 ? 3 : 4; }
const ERA_NAME = ['Age of Enlightenment', 'Industrial Revolution', 'Age of Steel & Electricity', 'Modern Era', 'Projected Future'];

// ---------- palettes ----------
const PAL = {
  wall: {
    north: [['#e8dcc4', '#d9c7a5', '#c9b48f', '#efe6d3', '#b89c74'], ['#8e4b36', '#9b5a3f', '#7c3f2e', '#a86a4c', '#c9b89a'], ['#b9ab94', '#a89c88', '#c7bba4', '#8f857a', '#d2c6b0'], ['#d8d2c4', '#c4b9a4', '#e6dfd0', '#b0a797', '#b57a62', '#cfd2cf', '#d9c49c', '#bdb4a6'], ['#ece9e0', '#d8d6cc', '#c9b49a', '#c0c9c4', '#e3d8c2']],
    med: [['#e9d2a6', '#e5c08a', '#f0e0c0', '#d9a87a', '#e7c9a0'], ['#e2b98a', '#d7a173', '#efd8b4', '#c98d64'], ['#e4cfa9', '#d8b88e', '#efe2c8', '#c4a27c'], ['#ecdfc6', '#e0c9a4', '#f2ead8', '#d9b48c', '#e6d6b8', '#cfc4b0'], ['#f0ede4', '#e6d8bc', '#dfe6dc', '#d9bd96']],
    na: [['#b88a6a', '#c9a27e', '#e6dccb', '#a5694f'], ['#9a4f3a', '#8a4632', '#b06a4e', '#d8cdb8'], ['#a8634a', '#c9b79a', '#b4a58e', '#8e5644', '#d6cbb5'], ['#a9614c', '#c9c2b4', '#8e5342', '#b8b2a6', '#d6cdb8', '#9aa1a8', '#b58a6c'], ['#e8ece6', '#d0d8d4', '#c9b8a0', '#b9826a']],
    latam: [['#f0d9b0', '#e7b98d', '#d98e6b', '#f3e7cf', '#8fb7b3', '#e0a5a0'], ['#efd2a3', '#e3a07a', '#9cc2bd', '#f2e4c9'], ['#efd8b0', '#e0a882', '#a9cbc6', '#f0e6d2'], ['#f0e4cc', '#e0b890', '#e8d8b8', '#bfd0cc', '#d99a7c', '#f2ece0', '#c9b494'], ['#f0ede4', '#e6cfa8', '#dfe6dc', '#d9a88a']],
    islam: [['#e6d3ae', '#dcc59c', '#efe2c4', '#cdb58c'], ['#e2cca2', '#d8bf92', '#efe2c4'], ['#e1cfac', '#d4c19c', '#ece0c6'], ['#d9ccb2', '#cdbd9c', '#bcab8c', '#ddd3c0', '#c9b795'], ['#e2d8c4', '#d3c8b0', '#c6b99c', '#dcdcd2']],
    east: [['#efe6d3', '#e3d6bb', '#8e6a4a', '#a37a55', '#e8dcc4'], ['#e3d6bb', '#9a735a', '#c9b89a', '#8e5a44', '#d9c7a5'], ['#c7bba4', '#b9ab94', '#d2c6b0', '#a89c88'], ['#d6d2c8', '#c2bdb2', '#e6e2d8', '#b3a998', '#cfc2ac', '#a9aeb0', '#d9cdb8'], ['#e8ece6', '#d0d8d4', '#c0c9c4', '#ddd3c0']],
    africa: [['#c9a06a', '#b98a55', '#d9b98c', '#a87848', '#e2c79a'], ['#d2ac78', '#c0925e', '#e6d2ac', '#b5835a', '#efe2c4'], ['#e9dcc0', '#d9c29a', '#e7c9a0', '#cfdccb', '#f0e6d0'], ['#e6dfd2', '#d9cbb3', '#e9c9a0', '#cdd6d2', '#f2ead8'], ['#f0ede4', '#dfe6dc', '#e8d8c0']],
    south: [['#f0e0c0', '#e9d2a6', '#e7b98d', '#f3e7cf', '#d9a87a'], ['#efd8b4', '#e2b98a', '#f2e4c9', '#d7a173', '#c9d6c2'], ['#efe2c8', '#e4cfa9', '#d8b88e', '#cfdccb'], ['#ecdcc0', '#dcc4a0', '#e6b894', '#d0d8cc', '#f0e8d8', '#c9b49a'], ['#f0ede4', '#dfe6dc', '#e6cfae', '#d9b896']],
    ortho: [['#e8d9b8', '#d9c29a', '#c9ad84', '#efe6cf', '#b7c7a8'], ['#d9b98c', '#c9a37a', '#e2d0ae', '#b5c3b4'], ['#c9b596', '#d6c6a8', '#a99880', '#e0d4bb'], ['#d2c8b4', '#c3b8a2', '#e2d8c2', '#b7b0a4', '#d9c08e', '#c9cdc8'], ['#e8ece6', '#d0d8d4', '#ddd0b4']],
  },
  roof: { north: ['#6b3a2e', '#4f4b4a', '#5e5f60', '#7a4535'], med: ['#b5583a', '#c2653f', '#a94d33', '#cf7a50'], na: ['#5b4a42', '#505254', '#6a5242', '#464748'], latam: ['#b5583a', '#c46e47', '#a04a33'], islam: ['#d8c49e', '#cdb68e'], east: ['#505254', '#606162', '#464748', '#6e706f'], africa: ['#b89a5a', '#a8a39a', '#8f5a44', '#b9b4aa', '#a88a4c'], south: ['#a9553a', '#b5623f', '#8e4a34', '#c2704a'], ortho: ['#3f6b5a', '#6b3a2e', '#556b4a', '#7a4535'] },
};
const pickP = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];
// the old quarters keep their colours through every age: the plaster, brick, stone and tiles each country is known for
const OLDW = (() => { const cze = ['#ecd7a4', '#e8c3a0', '#efe2c6', '#d9b38c', '#cfd6bc', '#e2b09a', '#f0e6cf'], rus = ['#e6cf98', '#d9a878', '#efe0bc', '#cfd6bc', '#c98f78', '#e8dcc0', '#dcc49a'], balt = ['#ecdca8', '#e6c3a0', '#efe6d2', '#cfd6c4', '#d9b08a', '#e0cfb4'], balk = ['#e6d3a8', '#dcbf94', '#efe2c6', '#cfc0a0', '#d9a88a'], latam = ['#e8b088', '#e0c27a', '#c96f52', '#f2e6ce', '#8fb7b3', '#d98e6b', '#e9d9b4', '#e6a59a'], eur = ['#e6dcc6', '#d9cbb0', '#cfc2a8', '#c9b08c', '#dcd2bc', '#e3d3b4'], ind = ['#e6c9a0', '#d9a07a', '#f0e3c8', '#cf8f72', '#cdd6c2', '#e0b4a0', '#e9d8b4'], lev = ['#e6c9a0', '#efe0c4', '#d9a87a', '#ecd8b0', '#d6c3a0', '#e3b894'], waf = ['#e6c9a0', '#d9a87a', '#cfdccb', '#f0e6d0', '#c98a5c', '#9db8bc', '#ecd8a8'], shop = ['#ecd9b0', '#cfdcd0', '#e6b8a0', '#f0e8d4', '#9fc0c4', '#e0c48a', '#d9a894'];
  return { EGY: ['#dcc8a0', '#cdb58c', '#e6d8b8', '#c9a980', '#d9c3a0', '#b98a66'], LBN: lev, SYR: lev, JOR: ['#e8dcc0', '#dccba4', '#efe6d0'], ISR: ['#ece2c8', '#dfd0ac', '#f2ecdc'], IRQ: ['#d9bd8c', '#cdaa78', '#e6d0a4', '#c49c6c'], IRN: ['#dcc298', '#cfae80', '#e8d6b4', '#c9a274'], MAR: ['#efe4cc', '#d9a07c', '#e6cfa8', '#f4eee0', '#c98a66'], DZA: ['#f2ede0', '#e6dcc4', '#dcc8a4', '#faf6ec'], SAU: ['#e2cfa8', '#d3bc92', '#efe2c4'], NGA: waf, GHA: waf, SEN: waf, CIV: waf, CMR: waf, AGO: ['#ecb8a0', '#efd8a8', '#cfdccb', '#d98f78', '#f2e8d4'], MOZ: ['#ecb8a0', '#efd8a8', '#cfdccb', '#f2e8d4'], ETH: ['#d9c08c', '#c9a878', '#cfdccb', '#e6d6b0'], KEN: ['#e6d3ac', '#c9a07a', '#efe6d0', '#b5806a'], TZA: ['#efe6d0', '#e0cfa8', '#cfdccb', '#d9b48c'], ZAF: ['#f0e6d0', '#d9b48c', '#b5705a', '#cfd6c8', '#e6d2ac'], THA: shop, MMR: ['#e0b48c', '#cfdcd0', '#d99a7c', '#efe0bc', '#b9c8a8'], KHM: ['#ecd48e', '#e6c39a', '#efe6d2', '#d9b07a'], MYS: shop, SGP: shop, IDN: ['#efe6d2', '#e0c08c', '#d9a88a', '#cfdcd0'], PHL: ['#e6d3b0', '#c9a884', '#efe6d2', '#b9c4bc'], NLD: ['#8c5a48', '#7c4b3c', '#96664f', '#6f483b', '#a37b62', '#e6dfd0', '#83614f', '#cdbfa6', '#9a6a52'], BEL: ['#b59272', '#a45e46', '#cdb794', '#e6dcc6', '#d8c8aa', '#8f4e3a', '#dccfb4'], LUX: eur, GBR: ['#b89c78', '#a5705a', '#ddd6c6', '#8f5a48', '#c9b899', '#e8e2d4', '#a88a6a'], IRL: ['#a5644e', '#c9b899', '#8f5a48', '#ddd6c6', '#b98a6a', '#d9c9a0'], FRA: ['#dfd4bc', '#d5c8ab', '#e7ddc9', '#cdbfa1', '#dacdb4', '#d0c3a8'], CHE: ['#e6dcc4', '#d9c49c', '#efe8d8', '#cdbf9f', '#dcb08c', '#c9cdbc'], DEU: ['#e6d8b8', '#dcc49a', '#d9b08a', '#efe6d2', '#cfb894', '#cfd2bc', '#d8a58a', '#e8dcc4'], AUT: ['#ecd9a4', '#e6cf98', '#efe6d2', '#dfc9a4', '#dccfb8', '#f0e3be', '#e3d3b0'], CZE: cze, SVK: cze, SVN: cze, HUN: ['#e6d0a0', '#dcc49a', '#ecdfc4', '#d0b48c', '#d9b08a', '#cfd0bc'], POL: ['#e6cfa0', '#d9a882', '#ecdcc0', '#c98f72', '#cfd0b4', '#e0b9a0', '#d9c08c'], DNK: ['#e0a860', '#c96f4e', '#e6c88a', '#d98a6a', '#efe2c6', '#b55a44', '#d9cdb4'], SWE: ['#e0a868', '#d98a5c', '#e9c88c', '#c9774e', '#efdcb4', '#e6d3a8'], NOR: ['#e6d0a0', '#c96a4e', '#efe6d2', '#d9b07a', '#a9b8b4', '#d8c3a0'], FIN: ['#ecdca8', '#e6cfa0', '#efe6d2', '#d8c8a4', '#e0c9b0'], EST: balt, LVA: balt, LTU: balt, RUS: rus, UKR: ['#e6cf98', '#cfd8dc', '#efe0bc', '#d9b08a', '#e8dcc0', '#c9d2bc'], BLR: rus, GEO: rus, ROU: balk, BGR: balk, SRB: balk, HRV: ['#ecd0a0', '#e6c39a', '#efe0c0', '#d9a882', '#cfd0b4'], ITA: ['#e0b074', '#d8986a', '#ecd0a0', '#c98058', '#e6c48e', '#d98e6b', '#efdcb8'], ESP: ['#ecdcb8', '#e0bf8e', '#f2e8d2', '#d9a878', '#e6c9a0', '#dcb890'], PRT: ['#f2ead8', '#efd9a8', '#e8c0a0', '#cfdde0', '#f6f2e8', '#e6b4a0'], GRC: ['#f0ece0', '#ecdcb8', '#e6c9a0', '#f4f1e8', '#dfcfae'], TUR: ['#e2cfa8', '#d9a98a', '#efe2c6', '#c9967a', '#cfd2c2', '#e6c89c'], USA: ['#9a5442', '#8a4a3a', '#b0725a', '#d8cdb8', '#7a4a3c', '#c9b79a', '#a5634c'], CAN: ['#a8a498', '#b8b2a4', '#9a5c48', '#c9c0ae', '#8a8880', '#a5705a'], ARG: eur, URY: eur, CHL: eur, MEX: latam, GTM: latam, CUB: latam, COL: latam, VEN: latam, ECU: latam, PER: latam, BOL: latam, PRI: latam, DOM: latam, NIC: latam, SLV: latam, HND: latam, CRI: latam, PAN: latam, PRY: latam, BRA: ['#f0e6cf', '#e0b26a', '#8fb7c9', '#d98e7b', '#cfd9b8', '#f2ead8'], IND: ind, PAK: ind, BGD: ind, NPL: ['#b5705a', '#c98a6a', '#e6d3a8', '#a8624c', '#d9c49c'], LKA: ind, AUS: ['#c9a67e', '#d9c9a4', '#a5644e', '#e6dcc4', '#b98a66'], NZL: ['#e6dcc4', '#d9c9a4', '#cfd6cc', '#b98a66'], VNM: ['#ecd38e', '#e6c39a', '#efe6d2', '#cfdcc4', '#d9b07a'], CHN: ['#c9bda8', '#b9ab94', '#a89c88', '#d6cab4', '#9d8f7d'], JPN: ['#efe6d3', '#d8c9ac', '#9a7654', '#7c5c42', '#e6dcc4', '#cfc2a8'], KOR: ['#e6dcc6', '#cfc0a2', '#b9a58a', '#efe8d8'] }; })();
const OLDR = { ISL: ['#a8483a', '#4f7a5a', '#41637f', '#6a6f73', '#8a4a3c', '#b56a4c'], NLD: ['#9a5540', '#864a39', '#5c5856', '#a5614a'], BEL: ['#8a4a36', '#5a5552', '#7a4534'], GBR: ['#5c5e62', '#6a5a50', '#54565c', '#7a5646'], IRL: ['#5c5e62', '#54565c', '#6a5a50'], DEU: ['#9a543c', '#a56248', '#87493a', '#5e5c5c'], AUT: ['#8a4f3a', '#6b5a50', '#95573f', '#5e6064'], CHE: ['#8a5240', '#7a4a3a', '#6b5a50'], CZE: ['#b5603e', '#c06c48', '#a55238'], SVK: ['#b5603e', '#a55238'], SVN: ['#b5603e', '#c06c48'], HUN: ['#a8583c', '#9a4f38', '#b56648', '#6a5a52'], POL: ['#a85a40', '#b56a4c', '#93503a'], DNK: ['#b0583c', '#9a4c36', '#5d5a58'], SWE: ['#a8553a', '#5d5a58', '#8a4a38'], NOR: ['#8a4634', '#5d5a58', '#6a5a52'], EST: ['#b5603e', '#a55238'], LVA: ['#a55a40', '#93503a'], LTU: ['#b5603e', '#a55238'], RUS: ['#5f7a68', '#7a4a3a', '#6a6a66', '#8a5240'], ROU: ['#a5583e', '#93503a', '#6a5a52'], TUR: ['#b5583a', '#c2653f', '#a94d33'], USA: ['#5a5250', '#6a5a50', '#4f4e50'], CAN: ['#5f7a70', '#5a5a5c', '#6a6462'], AUS: ['#a5553c', '#7a6a60', '#8a8f92'], NZL: ['#8a4634', '#7a7f80'], VNM: ['#a85a40', '#93503a'] };
const PLOT = { EGY: 13, MAR: 13, DZA: 14, TUN: 14, IRN: 15, IRQ: 14, SYR: 14, LBN: 15, JOR: 15, YEM: 11, SAU: 16, NGA: 15, GHA: 15, SEN: 15, ETH: 15, KEN: 16, MMR: 12, THA: 12, KHM: 10, MYS: 12, SGP: 11, PHL: 13, IDN: 13,  NLD: 10, BEL: 11, VNM: 8.5, JPN: 11, IRL: 13, GBR: 14, PRT: 14, DNK: 15, MEX: 15, COL: 15, PER: 15, ECU: 15, CUB: 14, BRA: 15, ITA: 17, GRC: 15, TUR: 14, IND: 14, PAK: 13, BGD: 13, NPL: 12, EST: 14, LVA: 14 }, STOREYS = { ISL: 3, EGY: 5, MAR: 3, DZA: 4, TUN: 3, IRN: 3, IRQ: 3, SYR: 4, LBN: 5, JOR: 4, YEM: 5, SAU: 3, PAK: 4, BGD: 5, NGA: 3, GHA: 2, SEN: 2, ETH: 2, KEN: 3, MMR: 3, THA: 3, KHM: 3, MYS: 3, SGP: 3, PHL: 3, IDN: 2,  NLD: 4, BEL: 4, GBR: 4, IRL: 4, DNK: 5, NOR: 4, SWE: 5, FIN: 5, PRT: 5, JPN: 2, MEX: 3, GTM: 2, PER: 3, COL: 3, ECU: 3, CUB: 4, BRA: 4, NZL: 3, AUS: 3, IND: 4, NPL: 4, VNM: 4, CHN: 3, KOR: 3 };


// ===================== REAL GEOGRAPHY =====================
let PLANS_MORE = null; const GEO = {}; let GEOIDX = null; let GEOPACK = null; let STPACKIDX = null; // base geometry of every city in one file (the per-city files remain for the build tools)
window.__cvGEO = GEO;
async function loadGeo(c) {
  if (GEO[c.n] !== undefined) return GEO[c.n];
  if (!PLANS_MORE) { PLANS_MORE = await fetchGzJson('geo/plans.json').catch(() => ({})); for (const k in PLANS_MORE) if (!PLANS[k]) PLANS[k] = PLANS_MORE[k];
    for (const k in WALLS) { const P = PLANS[k] || (PLANS[k] = { src: 'hand', items: [] }); for (const w of WALLS[k]) { let p = w.p, g = w.g || []; if (w.r) { const [la, lo, R, ng, nb = ng * 2] = w.r, m = Math.cos(la * Math.PI / 180), at = a => [la + Math.cos(a) * R / 110540, lo + Math.sin(a) * R / 111320 / m]; p = []; if (w.t === 2) { for (let i = 0; i < nb; i++) p.push(at((i + .5) / nb * 6.2832)); for (let i = 0; i < ng; i++) g.push(at((Math.floor((i + .5) / ng * nb) + 1) / nb * 6.2832)); } else for (let i = 0, n = Math.max(18, ng * 2); i < n; i++) p.push([...at(i / n * 6.2832), i % (n / ng) < 1 ? 1 : 0]); }
      P.items.push({ k: 'wall', pts: w.o ? p : [...p, p[0]], closed: !w.o, t: w.t || 1, col: w.c, g, w: 0, since: w.s ?? 1700, ...(w.u ? { until: w.u } : {}), name: w.n }); } } } // dated parks and squares for 276 more cities (tools/plans/wdpts.py)
  try { if (!GEOIDX) GEOIDX = await fetch(vq('geo/index.json')).then(r => r.json()); const slug = GEOIDX[c.n]; if (slug && !GEOPACK) GEOPACK = await fetchGzJson('geo/pack.json').catch(() => ({}));
    GEO[c.n] = slug ? (GEOPACK && GEOPACK[slug]) || await fetch(vq('geo/' + slug + '.json')).then(r => r.json()) : null; }
  catch (e) { GEO[c.n] = null; }
  return GEO[c.n];
}
// a packed JSON file, either plain or {gz: base64 of gzipped JSON} (tools/world/pack_geo.py)
async function fetchGzJson(url) {
  const o = await fetch(vq(url)).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  if (!o || typeof o.gz !== 'string') return o;
  const bin = atob(o.gz), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(s).text());
}
// Data files hold several cities each: only the last few files and the last few cities stay in memory, or a long game would fill a phone.
const PACKS = new Map(); async function packOf(url) { let v = PACKS.get(url); if (v) { PACKS.delete(url); PACKS.set(url, v); return v; } v = await fetchGzJson(url); PACKS.set(url, v); while (PACKS.size > 4) PACKS.delete(PACKS.keys().next().value); return v; }
const trim = (M, now, n = 4) => { const q = Object.keys(M).filter(k => k !== now && M[k]); for (let i = 0; i < q.length - n + 1; i++) delete M[q[i]]; };
// the real hills round the town, in 16 packs (tools/world/build_relief.py)
const RELIEF = {};
async function loadHills(c) { if (RELIEF[c.n] !== undefined) return;
  try { const slug = GEOIDX && GEOIDX[c.n]; if (!slug) { RELIEF[c.n] = null; return; } const k = [...slug].reduce((t, ch) => t + ch.charCodeAt(0), 0) % 16, pk = await packOf('geo/relief/h' + k + '.json'); RELIEF[c.n] = readRelief(pk[slug]); trim(RELIEF, c.n, 8); }
  catch (e) { RELIEF[c.n] = null; } }
// real street plans from OpenStreetMap, only for cities listed in geo/streets/index.json
const STREETS = {}; let STIDX = null;
let CORE = {}, COREIDX = null;
async function loadCore(c) { // real building footprints of the centre (OpenStreetMap), used from 2000 on
  if (CORE[c.n] !== undefined) return CORE[c.n];
  try { if (!COREIDX) COREIDX = await fetch(vq('geo/core/index.json')).then(r => r.ok ? r.json() : []); const slug = GEOIDX && GEOIDX[c.n];
    if (slug && COREIDX.includes(slug)) { const k = [...slug].reduce((t, ch) => t + ch.charCodeAt(0), 0) % 16;   // centre buildings come in 16 packs (tools/world/pack_geo.py)
      const pk = await packOf('geo/core/p' + k + '.json'); CORE[c.n] = pk[slug] || null; trim(CORE, c.n); } else CORE[c.n] = null; }
  catch (e) { CORE[c.n] = null; }
  return CORE[c.n];
}
async function loadStreets(c) {
  if (STREETS[c.n] !== undefined) return STREETS[c.n];
  try { if (!STIDX) STIDX = await fetch(vq('geo/streets/index.json')).then(r => r.ok ? r.json() : []); const slug = GEOIDX && GEOIDX[c.n];
    if (slug && STIDX.includes(slug)) { if (!STPACKIDX) STPACKIDX = await fetch(vq('geo/streets/packidx.json')).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      const k = STPACKIDX[slug];   // cities share files, geo/streets/q<k>.json (tools/world/pack_geo.py)
      if (k === undefined) STREETS[c.n] = null;   // every street city is packed (tools/world/pack_geo.py)
      else { const pk = await packOf('geo/streets/q' + k + '.json'); STREETS[c.n] = pk[slug] || null; trim(STREETS, c.n); } }
    else STREETS[c.n] = null; }
  catch (e) { STREETS[c.n] = null; }
  return STREETS[c.n];
}
// Builds land/water meshes and masks for the city from real coastlines, lakes and rivers, plus the real built-up footprint
// shrunk to the city's size in the chosen year. The real world is compressed by k so the city fits the simulation.
// ---------- REAL CITY PLANS: hand-encoded from the real street plans (lat/lon), each with the year it appeared ----------
// k: blvd (boulevard, optional trees), road, green (linear park), park (ellipse r or rx/ry), canal, lake, ring (circle/arc by bearings), star (radial avenues), wall
const PLANS = {
  'New York': { grid: [40.7316, -73.9970, 40.7967, -73.9497], gridSince: 1811, items: [
    { k: 'park', c: [40.7826, -73.9656], rx: 420, ry: 2050, rot: 29, since: 1858, name: 'Central Park' },
    { k: 'blvd', pts: [[40.7047, -74.0133], [40.7128, -74.0080], [40.7359, -73.9911], [40.7411, -73.9897], [40.7580, -73.9855], [40.7681, -73.9819], [40.7870, -73.9770], [40.8000, -73.9680]], w: 30, since: 1700, name: 'Broadway' },
    { k: 'park', c: [40.6602, -73.9690], r: 900, since: 1867, name: 'Prospect Park' }] },
  'Philadelphia': { grid: [39.9400, -75.1636, 39.9650, -75.1636], items: [
    { k: 'blvd', pts: [[39.9524, -75.1450], [39.9524, -75.1636], [39.9524, -75.1800]], w: 40, since: 1700, name: 'Market Street' },
    { k: 'blvd', pts: [[39.9524, -75.1636], [39.9600, -75.1720], [39.9656, -75.1810]], w: 45, tree: 1, since: 1917, name: 'Benjamin Franklin Parkway' },
    { k: 'park', c: [39.9870, -75.2000], rx: 1100, ry: 1600, since: 1855, name: 'Fairmount Park' }] },
  'Washington': { grid: [38.8800, -77.0300, 38.9200, -77.0300], gridSince: 1791, items: [
    { k: 'green', pts: [[38.8899, -77.0091], [38.8895, -77.0353], [38.8893, -77.0502]], w: 320, since: 1791, name: 'National Mall' },
    { k: 'blvd', pts: [[38.8977, -77.0365], [38.8935, -77.0240], [38.8899, -77.0091]], w: 48, tree: 1, since: 1791, name: 'Pennsylvania Avenue' },
    { k: 'blvd', pts: [[38.9000, -77.0040], [38.9058, -77.0250], [38.9097, -77.0434], [38.9180, -77.0560]], w: 40, tree: 1, since: 1791, name: 'Massachusetts Avenue' },
    { k: 'blvd', pts: [[38.8990, -77.0330], [38.9070, -77.0170], [38.9150, -77.0000]], w: 36, tree: 1, since: 1791, name: 'New York Avenue' },
    { k: 'park', c: [38.9296, -77.0498], rx: 500, ry: 1800, since: 1890, name: 'Rock Creek Park' }] },
  'Chicago': { grid: [41.8500, -87.6500, 41.9500, -87.6500], gridSince: 1830, items: [
    { k: 'green', pts: [[41.8890, -87.6205], [41.8760, -87.6200], [41.8660, -87.6190]], w: 380, since: 1844, name: 'Grant Park' },
    { k: 'blvd', pts: [[41.8660, -87.6240], [41.8780, -87.6243], [41.8900, -87.6245], [41.9000, -87.6240]], w: 40, since: 1870, name: 'Michigan Avenue' },
    { k: 'park', c: [41.9214, -87.6339], rx: 450, ry: 1500, since: 1860, name: 'Lincoln Park' },
    { k: 'park', c: [41.7900, -87.5830], r: 800, since: 1871, name: 'Jackson Park' }] },
  'San Francisco': { grid: [37.7750, -122.4200, 37.8000, -122.4200], items: [
    { k: 'green', pts: [[37.7700, -122.5100], [37.7705, -122.4800], [37.7710, -122.4540]], w: 800, since: 1870, name: 'Golden Gate Park' },
    { k: 'blvd', pts: [[37.7946, -122.3950], [37.7850, -122.4070], [37.7750, -122.4190], [37.7620, -122.4350]], w: 36, since: 1850, name: 'Market Street' }] },
  'Boston': { items: [{ k: 'park', c: [42.3550, -71.0656], r: 300, since: 1700, name: 'Boston Common' }, { k: 'green', pts: [[42.3540, -71.0730], [42.3490, -71.0880]], w: 70, since: 1880, name: 'Commonwealth Avenue Mall' }] },
  'Toronto': { grid: [43.6450, -79.3900, 43.6900, -79.3970], items: [{ k: 'blvd', pts: [[43.6420, -79.3770], [43.6700, -79.3870], [43.7050, -79.3980]], w: 30, since: 1796, name: 'Yonge Street' }, { k: 'park', c: [43.6640, -79.3920], r: 300, since: 1860, name: "Queen's Park" }] },
  'Montreal': { grid: [45.4950, -73.5800, 45.5150, -73.5600], items: [{ k: 'park', c: [45.5048, -73.5874], r: 900, since: 1876, name: 'Mount Royal Park' }, { k: 'blvd', pts: [[45.4890, -73.5850], [45.5030, -73.5700], [45.5160, -73.5530]], w: 28, since: 1760, name: 'Rue Sainte-Catherine' }] },
  'Mexico City': { grid: [19.4250, -99.1340, 19.4400, -99.1325], items: [
    { k: 'lake', c: [19.4700, -99.0300], r: 7000, until: 1850, name: 'Lake Texcoco' }, { k: 'lake', c: [19.4900, -99.0100], r: 4500, since: 1850, until: 1910, name: 'Lake Texcoco' },
    { k: 'park', c: [19.4204, -99.1819], r: 900, since: 1700, name: 'Chapultepec' },
    { k: 'blvd', pts: [[19.4360, -99.1450], [19.4320, -99.1550], [19.4270, -99.1676], [19.4220, -99.1780]], w: 60, tree: 1, since: 1864, name: 'Paseo de la Reforma' },
    { k: 'park', c: [19.4326, -99.1332], r: 110, plaza: 1, since: 1700, name: 'Zócalo' }] },
  'Paris': { items: [
    { k: 'blvd', pts: [[48.8656, 2.3212], [48.8698, 2.3080], [48.8738, 2.2950], [48.8780, 2.2830]], w: 70, tree: 1, since: 1700, name: 'Champs-Élysées' },
    { k: 'star', c: [48.8738, 2.2950], n: 12, len: 1300, w: 40, tree: 1, since: 1854, name: 'Étoile' },
    { k: 'blvd', pts: [[48.8700, 2.3245], [48.8708, 2.3320], [48.8715, 2.3430], [48.8700, 2.3540], [48.8675, 2.3636], [48.8600, 2.3680], [48.8532, 2.3692]], w: 36, tree: 1, since: 1705, name: 'Grands Boulevards' },
    { k: 'blvd', pts: [[48.8768, 2.3590], [48.8680, 2.3530], [48.8584, 2.3474], [48.8530, 2.3440], [48.8400, 2.3370]], w: 34, tree: 1, since: 1858, name: 'Boulevard de Sébastopol' },
    { k: 'blvd', pts: [[48.8530, 2.3640], [48.8580, 2.3480], [48.8620, 2.3350], [48.8656, 2.3212]], w: 26, since: 1855, name: 'Rue de Rivoli' },
    { k: 'blvd', pts: [[48.8735, 2.3110], [48.8740, 2.3250], [48.8730, 2.3390]], w: 30, tree: 1, since: 1857, name: 'Boulevard Haussmann' },
    { k: 'blvd', pts: [[48.8708, 2.3320], [48.8650, 2.3355]], w: 30, since: 1876, name: "Avenue de l'Opéra" },
    { k: 'ring', c: [48.8566, 2.3480], r: 4600, w: 60, since: 1973, name: 'Boulevard Périphérique' },
    { k: 'park', c: [48.8635, 2.3275], rx: 450, ry: 150, rot: -60, since: 1700, name: 'Tuileries' },
    { k: 'park', c: [48.8462, 2.3372], r: 330, since: 1700, name: 'Luxembourg' },
    { k: 'park', c: [48.8556, 2.2986], rx: 170, ry: 520, rot: -45, since: 1780, name: 'Champ de Mars' },
    { k: 'park', c: [48.8620, 2.2490], rx: 1200, ry: 1900, since: 1852, name: 'Bois de Boulogne' },
    { k: 'park', c: [48.8380, 2.4350], r: 1400, since: 1860, name: 'Bois de Vincennes' }] },
  'London': { items: [
    { k: 'park', c: [51.5073, -0.1657], rx: 650, ry: 420, since: 1700, name: 'Hyde Park' }, { k: 'park', c: [51.5065, -0.1790], rx: 420, ry: 500, since: 1700, name: 'Kensington Gardens' },
    { k: 'park', c: [51.5313, -0.1570], r: 620, since: 1811, name: "Regent's Park" }, { k: 'park', c: [51.5030, -0.1340], rx: 380, ry: 130, since: 1700, name: "St James's Park" },
    { k: 'park', c: [51.5045, -0.1430], r: 260, since: 1700, name: 'Green Park' }, { k: 'park', c: [51.5362, -0.0400], r: 450, since: 1845, name: 'Victoria Park' },
    { k: 'park', c: [51.4769, -0.0005], r: 430, since: 1700, name: 'Greenwich Park' },
    { k: 'blvd', pts: [[51.5025, -0.1270], [51.5020, -0.1340], [51.5014, -0.1406]], w: 34, tree: 1, since: 1700, name: 'The Mall' },
    { k: 'blvd', pts: [[51.5098, -0.1340], [51.5125, -0.1395], [51.5150, -0.1420], [51.5200, -0.1450]], w: 26, since: 1825, name: 'Regent Street' },
    { k: 'road', pts: [[51.5136, -0.1590], [51.5150, -0.1450], [51.5165, -0.1310], [51.5150, -0.1100], [51.5140, -0.0900]], w: 24, since: 1700, name: 'Oxford Street – Holborn' },
    { k: 'blvd', pts: [[51.5014, -0.1240], [51.5080, -0.1190], [51.5110, -0.1060], [51.5100, -0.0980]], w: 34, tree: 1, since: 1870, name: 'Victoria Embankment' }] },
  'Amsterdam': { items: [
    { k: 'canal', pts: [[52.3796, 4.8948], [52.3765, 4.8905], [52.3735, 4.8885], [52.3700, 4.8882], [52.3678, 4.8900], [52.3670, 4.8932]], w: 22, since: 1700, name: 'Singel' },
    { k: 'canal', pts: [[52.3790, 4.8912], [52.3755, 4.8880], [52.3720, 4.8864], [52.3685, 4.8862], [52.3660, 4.8882], [52.3652, 4.8925], [52.3658, 4.8975], [52.3664, 4.9012], [52.3690, 4.9080], [52.3705, 4.9150]], w: 25, since: 1700, name: 'Herengracht' },
    { k: 'canal', pts: [[52.3797, 4.8885], [52.3755, 4.8856], [52.3715, 4.8841], [52.3675, 4.8840], [52.3645, 4.8866], [52.3636, 4.8925], [52.3640, 4.8985], [52.3645, 4.9022], [52.3672, 4.9095], [52.3690, 4.9165]], w: 28, since: 1700, name: 'Keizersgracht' },
    { k: 'canal', pts: [[52.3806, 4.8862], [52.3755, 4.8832], [52.3710, 4.8816], [52.3665, 4.8816], [52.3630, 4.8848], [52.3618, 4.8925], [52.3622, 4.8990], [52.3627, 4.9035], [52.3655, 4.9110], [52.3675, 4.9180]], w: 25, since: 1700, name: 'Prinsengracht' },
    { k: 'canal', pts: [[52.3880, 4.8860], [52.3840, 4.8790], [52.3785, 4.8755], [52.3720, 4.8748], [52.3655, 4.8765], [52.3610, 4.8815], [52.3585, 4.8895], [52.3578, 4.8980], [52.3592, 4.9050], [52.3618, 4.9130], [52.3650, 4.9215], [52.3700, 4.9290], [52.3745, 4.9330]], w: 42, since: 1700, name: 'Singelgracht' },
    { k: 'canal', pts: [[52.3796, 4.8948], [52.3802, 4.8890], [52.3810, 4.8840], [52.3818, 4.8775]], w: 22, since: 1700, name: 'Brouwersgracht' },
    { k: 'canal', pts: [[52.3762, 4.9005], [52.3728, 4.9005], [52.3700, 4.8985], [52.3676, 4.8962]], w: 25, since: 1700, name: 'Kloveniersburgwal' },
    { k: 'canal', pts: [[52.3755, 4.9075], [52.3722, 4.9052], [52.3692, 4.9025]], w: 34, since: 1700, name: 'Oudeschans' },
    { k: 'canal', pts: [[52.3782, 4.8998], [52.3752, 4.8962], [52.3738, 4.8945]], w: 50, since: 1700, name: 'Damrak' },
    { k: 'canal', pts: [[52.3718, 4.8925], [52.3695, 4.8922], [52.3672, 4.8935]], w: 45, since: 1700, until: 1936, name: 'Rokin' },
    { k: 'canal', pts: [[52.3300, 4.9150], [52.3450, 4.9105], [52.3540, 4.9075], [52.3600, 4.9050], [52.3640, 4.9025], [52.3665, 4.9000], [52.3676, 4.8960], [52.3672, 4.8935]], w: 85, since: 1700, name: 'Amstel' },
    { k: 'park', c: [52.3580, 4.8686], rx: 900, ry: 180, rot: 70, since: 1865, name: 'Vondelpark' }] },
  'Venice': { items: [
    { k: 'canal', pts: [[45.4385, 12.3120], [45.4395, 12.3180], [45.4410, 12.3222], [45.4428, 12.3250], [45.4425, 12.3288], [45.4413, 12.3328], [45.4398, 12.3352], [45.4380, 12.3359], [45.4362, 12.3335], [45.4352, 12.3300], [45.4348, 12.3275], [45.4334, 12.3265], [45.4320, 12.3283], [45.4312, 12.3312], [45.4313, 12.3345], [45.4320, 12.3385], [45.4322, 12.3430]], w: 58, since: 1700, name: 'Grand Canal' },
    { k: 'canal', pts: [[45.4425, 12.3252], [45.4445, 12.3228], [45.4475, 12.3190]], w: 30, since: 1700, name: 'Cannaregio' },
    { k: 'canal', pts: [[45.4470, 12.3215], [45.4462, 12.3290], [45.4448, 12.3350]], w: 14, since: 1700, name: 'Rio della Sensa' },
    { k: 'canal', pts: [[45.4413, 12.3330], [45.4432, 12.3350], [45.4452, 12.3372]], w: 14, since: 1700, name: 'Rio di Noale' },
    { k: 'canal', pts: [[45.4385, 12.3362], [45.4392, 12.3390], [45.4405, 12.3410], [45.4432, 12.3405]], w: 14, since: 1700, name: 'Rio dei Mendicanti' },
    { k: 'canal', pts: [[45.4392, 12.3390], [45.4368, 12.3400], [45.4350, 12.3408], [45.4332, 12.3410]], w: 14, since: 1700, name: 'Rio di Palazzo' },
    { k: 'canal', pts: [[45.4405, 12.3440], [45.4380, 12.3445], [45.4355, 12.3452], [45.4330, 12.3452]], w: 14, since: 1700, name: 'Rio dei Greci' },
    { k: 'canal', pts: [[45.4395, 12.3520], [45.4365, 12.3525], [45.4340, 12.3515], [45.4318, 12.3512]], w: 26, since: 1700, name: "Rio dell'Arsenale" },
    { k: 'canal', pts: [[45.4362, 12.3335], [45.4345, 12.3345], [45.4330, 12.3352], [45.4316, 12.3352]], w: 14, since: 1700, name: 'Rio di San Luca' },
    { k: 'canal', pts: [[45.4412, 12.3225], [45.4395, 12.3235], [45.4372, 12.3245], [45.4348, 12.3262]], w: 14, since: 1700, name: 'Rio Marin' },
    { k: 'canal', pts: [[45.4425, 12.3290], [45.4402, 12.3288], [45.4378, 12.3285], [45.4352, 12.3300]], w: 14, since: 1700, name: 'Rio di San Polo' },
    { k: 'canal', pts: [[45.4335, 12.3266], [45.4325, 12.3225], [45.4318, 12.3180], [45.4318, 12.3135]], w: 14, since: 1700, name: 'Rio di Santa Margherita' },
    { k: 'canal', pts: [[45.4318, 12.3286], [45.4302, 12.3278], [45.4285, 12.3275]], w: 14, since: 1700, name: 'Rio di San Trovaso' },
    { k: 'park', c: [45.4340, 12.3380], rx: 170, ry: 60, plaza: 1, since: 1700, name: 'Piazza San Marco' }] },
  'Barcelona': { grid: [41.3750, 2.1490, 41.4036, 2.1870], gridSince: 1860, items: [
    { k: 'blvd', pts: [[41.3750, 2.1490], [41.3830, 2.1590], [41.3940, 2.1740], [41.4036, 2.1870]], w: 50, tree: 1, since: 1860, name: 'Gran Via' },
    { k: 'blvd', pts: [[41.3870, 2.1300], [41.3925, 2.1430], [41.3958, 2.1530], [41.4000, 2.1700], [41.4036, 2.1870], [41.4100, 2.2150]], w: 50, tree: 1, since: 1890, name: 'Avinguda Diagonal' },
    { k: 'blvd', pts: [[41.3870, 2.1700], [41.3920, 2.1650], [41.4010, 2.1560]], w: 60, tree: 1, since: 1827, name: 'Passeig de Gràcia' },
    { k: 'blvd', pts: [[41.3870, 2.1700], [41.3810, 2.1735], [41.3760, 2.1780]], w: 32, tree: 1, since: 1700, name: 'La Rambla' },
    { k: 'park', c: [41.3880, 2.1870], r: 350, since: 1877, name: 'Ciutadella' }, { k: 'park', c: [41.3640, 2.1590], r: 750, since: 1700, name: 'Montjuïc' }] },
  'Madrid': { items: [
    { k: 'park', c: [40.4153, -3.6844], r: 600, since: 1868, name: 'Retiro' }, { k: 'park', c: [40.4230, -3.7300], rx: 1500, ry: 2200, since: 1700, name: 'Casa de Campo' },
    { k: 'blvd', pts: [[40.4060, -3.6930], [40.4150, -3.6930], [40.4240, -3.6910], [40.4450, -3.6905], [40.4700, -3.6880]], w: 60, tree: 1, since: 1860, name: 'Paseo del Prado – Castellana' },
    { k: 'blvd', pts: [[40.4235, -3.7120], [40.4203, -3.7060], [40.4195, -3.7000], [40.4189, -3.6960]], w: 30, since: 1910, name: 'Gran Vía' },
    { k: 'ring', c: [40.4200, -3.6950], r: 5200, w: 60, since: 1974, name: 'M-30' }] },
  'Rome': { items: [
    { k: 'blvd', pts: [[41.9109, 12.4766], [41.9030, 12.4795], [41.8960, 12.4820]], w: 22, since: 1700, name: 'Via del Corso' },
    { k: 'road', pts: [[41.9109, 12.4766], [41.9060, 12.4740], [41.9010, 12.4750]], w: 18, since: 1700, name: 'Via di Ripetta' },
    { k: 'road', pts: [[41.9109, 12.4766], [41.9060, 12.4820]], w: 18, since: 1700, name: 'Via del Babuino' },
    { k: 'blvd', pts: [[41.8958, 12.4820], [41.8930, 12.4870], [41.8902, 12.4922]], w: 40, since: 1932, name: 'Via dei Fori Imperiali' },
    { k: 'park', c: [41.9140, 12.4920], r: 550, since: 1700, name: 'Villa Borghese' }, { k: 'park', c: [41.8925, 12.4880], rx: 350, ry: 200, plaza: 1, since: 1700, name: 'Forum' }] },
  'Berlin': { items: [
    { k: 'blvd', pts: [[52.5163, 13.3777], [52.5170, 13.3880], [52.5175, 13.3990]], w: 60, tree: 1, since: 1700, name: 'Unter den Linden' },
    { k: 'park', c: [52.5145, 13.3500], rx: 1400, ry: 500, since: 1700, name: 'Tiergarten' },
    { k: 'blvd', pts: [[52.5040, 13.3360], [52.5020, 13.3150], [52.5010, 13.2900]], w: 50, tree: 1, since: 1886, name: 'Kurfürstendamm' },
    { k: 'blvd', pts: [[52.5210, 13.4130], [52.5180, 13.4330], [52.5150, 13.4510]], w: 80, tree: 1, since: 1952, name: 'Karl-Marx-Allee' },
    { k: 'wall', pts: [[52.5600, 13.3700], [52.5450, 13.3880], [52.5350, 13.3900], [52.5270, 13.3790], [52.5163, 13.3770], [52.5100, 13.3770], [52.5075, 13.3904], [52.5030, 13.4200], [52.4990, 13.4500], [52.4800, 13.4700]], w: 90, since: 1961, until: 1990, name: 'Berlin Wall' }] },
  'Vienna': { items: [
    { k: 'ring', c: [48.2085, 16.3700], r: 900, a0: 75, a1: 375, w: 400, glacis: 1, until: 1858, name: 'Glacis' },
    { k: 'ring', c: [48.2085, 16.3700], r: 900, a0: 75, a1: 375, w: 57, tree: 1, since: 1858, name: 'Ringstraße' },
    { k: 'ring', c: [48.2050, 16.3600], r: 2500, a0: 30, a1: 330, w: 70, since: 1873, name: 'Gürtel' },
    { k: 'park', c: [48.2160, 16.3990], rx: 700, ry: 1600, rot: 40, since: 1766, name: 'Prater' },
    { k: 'park', c: [48.1845, 16.3122], r: 500, since: 1700, name: 'Schönbrunn' }] },
  'Moscow': { items: [
    { k: 'ring', c: [55.7540, 37.6150], r: 1300, a0: 300, a1: 600, w: 50, tree: 1, since: 1820, name: 'Boulevard Ring' },
    { k: 'ring', c: [55.7500, 37.6200], r: 2700, w: 60, since: 1820, name: 'Garden Ring' },
    { k: 'ring', c: [55.7500, 37.6150], r: 5500, w: 70, since: 2003, name: 'Third Ring' },
    { k: 'blvd', pts: [[55.7560, 37.6140], [55.7650, 37.6050], [55.7760, 37.5900]], w: 50, since: 1937, name: 'Tverskaya' },
    { k: 'park', c: [55.7298, 37.6010], r: 450, since: 1928, name: 'Gorky Park' }, { k: 'park', c: [55.7520, 37.6175], r: 250, plaza: 1, since: 1700, name: 'Kremlin & Red Square' }] },
  'St. Petersburg': { items: [
    { k: 'blvd', pts: [[59.9375, 30.3086], [59.9350, 30.3300], [59.9330, 30.3450], [59.9310, 30.3610], [59.9230, 30.3830]], w: 36, since: 1712, name: 'Nevsky Prospekt' },
    { k: 'road', pts: [[59.9375, 30.3086], [59.9280, 30.3200], [59.9180, 30.3330]], w: 24, since: 1737, name: 'Gorokhovaya' },
    { k: 'road', pts: [[59.9375, 30.3086], [59.9260, 30.3080], [59.9140, 30.3070]], w: 24, since: 1737, name: 'Voznesensky' },
    { k: 'canal', pts: [[59.9410, 30.3330], [59.9370, 30.3200], [59.9330, 30.3060], [59.9300, 30.2900], [59.9280, 30.2780]], w: 30, since: 1711, name: 'Moyka' },
    { k: 'canal', pts: [[59.9400, 30.3280], [59.9350, 30.3240], [59.9270, 30.3110], [59.9230, 30.2930], [59.9190, 30.2800]], w: 28, since: 1764, name: 'Griboyedov Canal' },
    { k: 'canal', pts: [[59.9420, 30.3390], [59.9330, 30.3440], [59.9230, 30.3370], [59.9180, 30.3050], [59.9150, 30.2800]], w: 60, since: 1712, name: 'Fontanka' },
    { k: 'park', c: [59.9450, 30.3360], r: 240, since: 1704, name: 'Summer Garden' }, { k: 'park', c: [59.9390, 30.3150], r: 160, plaza: 1, since: 1764, name: 'Palace Square' }] },
  // ---- batch 2: capitals of the playable nations that had none (Lisbon, Stockholm, Istanbul), then the plans that define their cities ----
  'Lisbon': { grid: [38.7080, -9.1365, 38.7139, -9.1394], gridSince: 1758, items: [ // Pombaline Baixa, rebuilt on a grid after the 1755 earthquake
    { k: 'park', c: [38.7077, -9.1366], rx: 180, ry: 110, plaza: 1, since: 1700, name: 'Praça do Comércio' },
    { k: 'park', c: [38.7139, -9.1394], r: 70, plaza: 1, since: 1700, name: 'Rossio' },
    { k: 'blvd', pts: [[38.7077, -9.1366], [38.7105, -9.1380], [38.7139, -9.1394]], w: 22, since: 1758, name: 'Rua Augusta' },
    { k: 'blvd', pts: [[38.7155, -9.1410], [38.7200, -9.1450], [38.7250, -9.1490]], w: 90, tree: 1, since: 1886, name: 'Avenida da Liberdade' },
    { k: 'park', c: [38.7290, -9.1540], rx: 200, ry: 450, rot: 20, since: 1903, name: 'Parque Eduardo VII' },
    { k: 'park', c: [38.7135, -9.1335], r: 160, since: 1700, name: 'São Jorge Castle' }] },
  'Stockholm': { items: [
    { k: 'park', c: [59.3251, 18.0707], r: 40, plaza: 1, since: 1700, name: 'Stortorget (Gamla Stan)' },
    { k: 'park', c: [59.3310, 18.0710], rx: 80, ry: 230, since: 1700, name: 'Kungsträdgården' },
    { k: 'park', c: [59.3260, 18.1150], rx: 1500, ry: 800, since: 1700, name: 'Djurgården' },
    { k: 'park', c: [59.3600, 18.0400], r: 600, since: 1785, name: 'Hagaparken' },
    { k: 'blvd', pts: [[59.3330, 18.0790], [59.3340, 18.0900], [59.3330, 18.1000]], w: 40, tree: 1, since: 1897, name: 'Strandvägen' },
    { k: 'blvd', pts: [[59.3350, 18.0630], [59.3440, 18.0560], [59.3500, 18.0500]], w: 34, since: 1885, name: 'Sveavägen' },
    { k: 'road', pts: [[59.3360, 18.0560], [59.3370, 18.0700]], w: 24, since: 1911, name: 'Kungsgatan' }] },
  'Istanbul': { items: [
    { k: 'park', c: [41.0060, 28.9755], rx: 220, ry: 60, rot: 60, plaza: 1, since: 1700, name: 'Hippodrome (Sultanahmet)' },
    { k: 'park', c: [41.0115, 28.9833], r: 300, since: 1700, name: 'Topkapı Palace' },
    { k: 'road', pts: [[41.0080, 28.9780], [41.0090, 28.9700], [41.0100, 28.9600], [41.0130, 28.9500]], w: 20, since: 1700, name: 'Divan Yolu' },
    { k: 'road', pts: [[41.0370, 28.9850], [41.0330, 28.9780], [41.0290, 28.9740]], w: 20, since: 1700, name: 'Grande Rue de Péra (İstiklal)' },
    { k: 'park', c: [41.0370, 28.9860], r: 70, plaza: 1, since: 1940, name: 'Taksim Square' }] },
  'Edinburgh': { grid: [55.9525, -3.2050, 55.9545, -3.1920], gridSince: 1767, items: [ // James Craig's New Town, 1767
    { k: 'lake', c: [55.9508, -3.1990], rx: 450, ry: 70, rot: 15, until: 1765, name: 'Nor Loch' },
    { k: 'green', pts: [[55.9497, -3.2060], [55.9510, -3.1990], [55.9520, -3.1920]], w: 120, since: 1820, name: 'Princes Street Gardens' },
    { k: 'blvd', pts: [[55.9505, -3.2075], [55.9522, -3.1990], [55.9537, -3.1900]], w: 30, since: 1770, name: 'Princes Street' },
    { k: 'road', pts: [[55.9486, -3.2000], [55.9500, -3.1900], [55.9520, -3.1740]], w: 18, since: 1700, name: 'Royal Mile' },
    { k: 'park', c: [55.9486, -3.2008], r: 120, plaza: 1, since: 1700, name: 'Edinburgh Castle' },
    { k: 'park', c: [55.9440, -3.1620], r: 1000, since: 1700, name: "Holyrood Park (Arthur's Seat)" },
    { k: 'park', c: [55.9410, -3.1920], rx: 600, ry: 200, since: 1700, name: 'The Meadows' }] },
  'Budapest': { items: [
    { k: 'blvd', pts: [[47.5130, 19.0490], [47.5100, 19.0600], [47.5040, 19.0690], [47.4960, 19.0720], [47.4880, 19.0700], [47.4810, 19.0660]], w: 45, since: 1896, name: 'Nagykörút (Grand Boulevard)' },
    { k: 'road', pts: [[47.4990, 19.0540], [47.4935, 19.0600], [47.4870, 19.0590]], w: 28, since: 1700, name: 'Kiskörút (old city wall line)' },
    { k: 'blvd', pts: [[47.5020, 19.0560], [47.5070, 19.0650], [47.5150, 19.0778]], w: 45, tree: 1, since: 1876, name: 'Andrássy út' },
    { k: 'park', c: [47.5150, 19.0778], r: 80, plaza: 1, since: 1896, name: "Heroes' Square" },
    { k: 'park', c: [47.5165, 19.0850], r: 550, since: 1751, name: 'Városliget (City Park)' },
    { k: 'park', c: [47.5270, 19.0480], rx: 200, ry: 1250, rot: 20, since: 1869, name: 'Margaret Island' },
    { k: 'park', c: [47.4960, 19.0397], r: 200, since: 1700, name: 'Buda Castle' }] },
  'Brussels': { items: [
    { k: 'blvd', pts: [[50.8590, 4.3550], [50.8550, 4.3700], [50.8460, 4.3730], [50.8390, 4.3640], [50.8360, 4.3530], [50.8400, 4.3410], [50.8470, 4.3360], [50.8560, 4.3430], [50.8590, 4.3550]], w: 60, tree: 1, since: 1840, name: 'Small Ring' },
    { k: 'park', c: [50.8467, 4.3524], r: 60, plaza: 1, since: 1700, name: 'Grand-Place' },
    { k: 'park', c: [50.8448, 4.3640], rx: 220, ry: 160, since: 1780, name: 'Parc de Bruxelles' },
    { k: 'blvd', pts: [[50.8360, 4.3530], [50.8280, 4.3610], [50.8200, 4.3700], [50.8120, 4.3750]], w: 45, tree: 1, since: 1864, name: 'Avenue Louise' },
    { k: 'park', c: [50.8100, 4.3780], r: 600, since: 1862, name: 'Bois de la Cambre' },
    { k: 'park', c: [50.8410, 4.3930], rx: 450, ry: 250, since: 1880, name: 'Cinquantenaire' }] },
  'Milan': { items: [
    { k: 'ring', c: [45.4642, 9.1900], r: 1650, w: 50, tree: 1, since: 1880, name: 'Viali (ring on the old bastions)' },
    { k: 'ring', c: [45.4650, 9.1900], r: 800, w: 22, canal: 1, until: 1930, name: 'Cerchia dei Navigli' },
    { k: 'canal', pts: [[45.4520, 9.1780], [45.4500, 9.1650], [45.4470, 9.1400], [45.4400, 9.1000]], w: 30, since: 1700, name: 'Naviglio Grande' },
    { k: 'park', c: [45.4705, 9.1793], r: 120, plaza: 1, since: 1700, name: 'Castello Sforzesco' },
    { k: 'park', c: [45.4730, 9.1740], r: 400, since: 1888, name: 'Parco Sempione' },
    { k: 'park', c: [45.4642, 9.1900], r: 70, plaza: 1, since: 1700, name: 'Piazza del Duomo' }] },
  'Dublin': { items: [
    { k: 'blvd', pts: [[53.3470, -6.2590], [53.3500, -6.2605], [53.3530, -6.2620]], w: 46, since: 1749, name: "Sackville (O'Connell) Street" },
    { k: 'park', c: [53.3381, -6.2592], r: 180, since: 1700, name: "St Stephen's Green" },
    { k: 'park', c: [53.3395, -6.2490], rx: 200, ry: 120, since: 1762, name: 'Merrion Square' },
    { k: 'park', c: [53.3559, -6.3298], rx: 2000, ry: 1200, since: 1747, name: 'Phoenix Park' },
    { k: 'canal', pts: [[53.3330, -6.2950], [53.3310, -6.2700], [53.3330, -6.2440], [53.3410, -6.2290]], w: 28, since: 1796, name: 'Grand Canal' },
    { k: 'canal', pts: [[53.3610, -6.2950], [53.3620, -6.2700], [53.3560, -6.2420], [53.3500, -6.2340]], w: 24, since: 1796, name: 'Royal Canal' }] },
  'Copenhagen': { items: [
    { k: 'green', pts: [[55.6800, 12.5660], [55.6860, 12.5730], [55.6890, 12.5820], [55.6910, 12.5900]], w: 120, since: 1870, name: 'Green ring on the old ramparts' },
    { k: 'road', pts: [[55.6760, 12.5690], [55.6785, 12.5770], [55.6800, 12.5850]], w: 16, since: 1700, name: 'Strøget' },
    { k: 'canal', pts: [[55.6795, 12.5860], [55.6800, 12.5930]], w: 25, since: 1700, name: 'Nyhavn' },
    { k: 'park', c: [55.6840, 12.5930], r: 70, plaza: 1, since: 1760, name: 'Amalienborg (Frederiksstaden)' },
    { k: 'park', c: [55.6855, 12.5790], r: 180, since: 1700, name: "King's Garden" },
    { k: 'park', c: [55.6737, 12.5681], r: 180, since: 1843, name: 'Tivoli Gardens' }] },
  'New Orleans': { grid: [29.9510, -90.0680, 29.9630, -90.0570], gridSince: 1721, items: [ // Vieux Carré laid out by Adrien de Pauger, 1721
    { k: 'park', c: [29.9575, -90.0630], r: 80, plaza: 1, since: 1721, name: "Place d'Armes (Jackson Square)" },
    { k: 'blvd', pts: [[29.9490, -90.0640], [29.9560, -90.0750], [29.9670, -90.0900]], w: 52, since: 1810, name: 'Canal Street' },
    { k: 'blvd', pts: [[29.9630, -90.0570], [29.9700, -90.0700], [29.9840, -90.0900]], w: 40, tree: 1, since: 1810, name: 'Esplanade Avenue' },
    { k: 'blvd', pts: [[29.9490, -90.0700], [29.9380, -90.0780], [29.9290, -90.0950], [29.9330, -90.1150]], w: 40, tree: 1, since: 1835, name: 'St. Charles Avenue' },
    { k: 'park', c: [29.9930, -90.0980], rx: 900, ry: 1800, since: 1854, name: 'City Park' },
    { k: 'park', c: [29.9300, -90.1270], r: 500, since: 1886, name: 'Audubon Park' }] },
  'Detroit': { items: [ // Augustus Woodward's radial plan after the 1805 fire
    { k: 'park', c: [42.3316, -83.0466], r: 70, plaza: 1, since: 1807, name: 'Campus Martius' },
    { k: 'blvd', pts: [[42.3290, -83.0450], [42.3500, -83.0600], [42.3800, -83.0800], [42.4200, -83.1100]], w: 36, since: 1807, name: 'Woodward Avenue' },
    { k: 'blvd', pts: [[42.3316, -83.0466], [42.3310, -83.0600], [42.3300, -83.0800], [42.3290, -83.1100]], w: 32, since: 1807, name: 'Michigan Avenue' },
    { k: 'blvd', pts: [[42.3316, -83.0466], [42.3400, -83.0350], [42.3550, -83.0150], [42.3800, -82.9900]], w: 32, since: 1807, name: 'Gratiot Avenue' },
    { k: 'blvd', pts: [[42.3316, -83.0466], [42.3400, -83.0620], [42.3600, -83.0900], [42.3900, -83.1300]], w: 32, since: 1807, name: 'Grand River Avenue' },
    { k: 'park', c: [42.3366, -83.0503], r: 120, since: 1850, name: 'Grand Circus Park' },
    { k: 'park', c: [42.3420, -82.9770], rx: 600, ry: 2000, rot: 60, since: 1879, name: 'Belle Isle' }] },
  'St. Louis': { items: [
    { k: 'blvd', pts: [[38.6270, -90.1880], [38.6290, -90.2000], [38.6300, -90.2150], [38.6310, -90.2400]], w: 34, since: 1764, name: 'Market Street' },
    { k: 'green', pts: [[38.6290, -90.1870], [38.6230, -90.1860]], w: 220, since: 1965, name: 'Gateway Arch grounds' },
    { k: 'park', c: [38.6370, -90.2850], rx: 2100, ry: 900, since: 1876, name: 'Forest Park' },
    { k: 'park', c: [38.6060, -90.2550], rx: 1000, ry: 250, since: 1868, name: 'Tower Grove Park' }] },
  'Quebec City': { items: [
    { k: 'park', c: [46.8070, -71.2070], r: 150, plaza: 1, since: 1832, name: 'Citadelle' },
    { k: 'park', c: [46.8010, -71.2160], rx: 1200, ry: 400, rot: 30, since: 1908, name: 'Plains of Abraham' },
    { k: 'blvd', pts: [[46.8100, -71.2140], [46.8050, -71.2250], [46.7990, -71.2380]], w: 34, tree: 1, since: 1800, name: 'Grande Allée' },
    { k: 'park', c: [46.8122, -71.2047], r: 60, plaza: 1, since: 1700, name: "Place d'Armes" }] },
  // 10 more (Dec 2026): geometry from OpenStreetMap by name (tools/plan_from_osm.py), years from sources (see README)
  'Prague': { items: [
    { k: 'park', c: [50.0815, 14.4273], rx: 49, ry: 297, rot: 135, plaza: 1, since: 1700, name: 'Wenceslas Square' },
    { k: 'park', c: [50.0875, 14.4209], rx: 72, ry: 79, rot: 58, plaza: 1, since: 1700, name: 'Old Town Square' },
    { k: 'blvd', pts: [[50.0844, 14.4237], [50.0872, 14.4284]], w: 28, tree: 1, since: 1760, name: 'Na Příkopě (the filled moat)' },
    { k: 'blvd', pts: [[50.0815, 14.4157], [50.0830, 14.4218]], w: 24, since: 1781, name: 'Národní' },
    { k: 'park', c: [50.0758, 14.4199], rx: 80, ry: 286, rot: 7, since: 1863, name: 'Charles Square garden' },
    { k: 'park', c: [50.1059, 14.4194], rx: 313, ry: 701, rot: 83, since: 1804, name: 'Stromovka' },
    { k: 'park', c: [50.0961, 14.4180], rx: 211, ry: 635, rot: 77, since: 1860, name: 'Letná Gardens' },
    { k: 'blvd', pts: [[50.0776, 14.4570], [50.0769, 14.4892]], w: 26, since: 1875, name: 'Vinohradská' }] },
  'Warsaw': { items: [
    { k: 'blvd', pts: [[52.2470, 21.0135], [52.2436, 21.0144], [52.2382, 21.0176], [52.2349, 21.0187], [52.2322, 21.0202]], w: 28, since: 1700, name: 'Royal Route (Krakowskie Przedmieście, Nowy Świat)' },
    { k: 'blvd', pts: [[52.2277, 21.0231], [52.2206, 21.0249]], w: 40, tree: 1, since: 1724, name: 'Aleje Ujazdowskie' },
    { k: 'park', c: [52.2406, 21.0082], rx: 213, ry: 231, rot: 64, since: 1727, name: 'Saxon Garden' },
    { k: 'park', c: [52.2133, 21.0337], rx: 444, ry: 509, rot: 5, since: 1778, name: 'Łazienki Park' },
    { k: 'blvd', pts: [[52.2424, 21.0035], [52.2301, 21.0120]], w: 34, since: 1757, name: 'Marszałkowska' },
    { k: 'blvd', pts: [[52.2317, 21.0227], [52.2289, 21.0040], [52.2250, 20.9886]], w: 40, since: 1770, name: 'Aleje Jerozolimskie' },
    { k: 'park', c: [52.2317, 21.0060], rx: 132, ry: 141, rot: 172, plaza: 1, since: 1955, name: 'Parade Square (Palace of Culture)' }] },
  'Munich': { items: [
    { k: 'park', c: [48.1666, 11.6066], rx: 495, ry: 2508, rot: 31, since: 1789, name: 'Englischer Garten' },
    { k: 'park', c: [48.1427, 11.5804], rx: 113, ry: 185, rot: 106, since: 1700, name: 'Hofgarten' },
    { k: 'blvd', pts: [[48.1442, 11.5785], [48.1521, 11.5822]], w: 40, since: 1830, name: 'Ludwigstraße' },
    { k: 'blvd', pts: [[48.1633, 11.5865], [48.1843, 11.5847]], w: 34, tree: 1, since: 1700, name: 'Leopoldstraße' },
    { k: 'blvd', pts: [[48.1381, 11.5856], [48.1367, 11.5930]], w: 36, tree: 1, since: 1853, name: 'Maximilianstraße' },
    { k: 'blvd', pts: [[48.1437, 11.5844], [48.1416, 11.5956], [48.1397, 11.6052]], w: 34, since: 1891, name: 'Prinzregentenstraße' },
    { k: 'park', c: [48.1313, 11.5494], rx: 308, ry: 473, rot: 177, plaza: 1, since: 1810, name: 'Theresienwiese (Oktoberfest)' },
    { k: 'park', c: [48.1707, 11.5508], rx: 567, ry: 702, rot: 28, since: 1972, name: 'Olympiapark' }] },
  'Hamburg': { items: [
    { k: 'blvd', pts: [[53.5546, 9.9904], [53.5520, 9.9946]], w: 30, tree: 1, since: 1700, name: 'Jungfernstieg' },
    { k: 'blvd', pts: [[53.5505, 9.9945], [53.5518, 10.0057]], w: 28, since: 1909, name: 'Mönckebergstraße' },
    { k: 'park', c: [53.5620, 9.9815], rx: 193, ry: 287, rot: 90, since: 1930, name: 'Planten un Blomen' }] },
  'Cairo': { items: [
    { k: 'park', c: [30.0444, 31.2357], r: 120, plaza: 1, since: 1865, name: 'Tahrir Square (Ismailia Square until 1952)' },
    { k: 'blvd', pts: [[30.0477, 31.2386], [30.0495, 31.2442], [30.0494, 31.2467]], w: 30, since: 1870, name: 'Qasr El Nil Street' },
    { k: 'blvd', pts: [[30.0280, 31.2323], [30.0442, 31.2361]], w: 28, since: 1700, name: 'Qasr El Eini Street' },
    { k: 'park', c: [30.0406, 31.2648], rx: 158, ry: 570, rot: 32, since: 2005, name: 'Al-Azhar Park' }] },
  'Oslo': { items: [
    { k: 'blvd', pts: [[59.9162, 10.7307], [59.9111, 10.7499]], w: 32, tree: 1, since: 1848, name: 'Karl Johans gate' },
    { k: 'park', c: [59.9172, 10.7282], rx: 237, ry: 285, rot: 92, since: 1848, name: 'Palace Park' },
    { k: 'park', c: [59.9146, 10.7344], rx: 47, ry: 100, rot: 120, since: 1840, name: 'Studenterlunden' },
    { k: 'park', c: [59.9268, 10.7019], rx: 337, ry: 390, rot: 174, since: 1904, name: 'Frogner Park' },
    { k: 'blvd', pts: [[59.9148, 10.7169], [59.9186, 10.7043], [59.9193, 10.6955]], w: 30, tree: 1, since: 1880, name: 'Bygdøy allé' }] },
  'Helsinki': { items: [
    { k: 'green', pts: [[60.1677, 24.9522], [60.1671, 24.9427]], w: 70, since: 1818, name: 'Esplanadi' },
    { k: 'park', c: [60.1695, 24.9523], rx: 50, ry: 85, rot: 87, plaza: 1, since: 1822, name: 'Senate Square' },
    { k: 'blvd', pts: [[60.1619, 24.9300], [60.1667, 24.9435]], w: 36, tree: 1, since: 1812, name: 'Bulevardi' },
    { k: 'blvd', pts: [[60.1668, 24.9430], [60.1889, 24.9177], [60.1955, 24.9020], [60.2081, 24.8994]], w: 36, since: 1812, name: 'Mannerheimintie' },
    { k: 'park', c: [60.1584, 24.9752], rx: 584, ry: 1330, rot: 93, since: 1834, name: 'Kaivopuisto' }] },
  'Ottawa': { items: [
    { k: 'canal', pts: [[45.4244, -75.6945], [45.4189, -75.6807], [45.4121, -75.6834], [45.4002, -75.6791], [45.3914, -75.7007], [45.3847, -75.6999]], w: 32, since: 1832, name: 'Rideau Canal' },
    { k: 'blvd', pts: [[45.4205, -75.7049], [45.4188, -75.7091], [45.4188, -75.7120], [45.4145, -75.7184]], w: 30, since: 1827, name: 'Wellington Street' },
    { k: 'blvd', pts: [[45.4194, -75.7054], [45.4236, -75.6957]], w: 22, since: 1827, name: 'Sparks Street' },
    { k: 'blvd', pts: [[45.4123, -75.6855], [45.4192, -75.6915]], w: 24, since: 1850, name: 'Elgin Street' },
    { k: 'park', c: [45.4274, -75.6973], rx: 74, ry: 198, rot: 139, since: 1874, name: "Major's Hill Park" }] },
  'Vancouver': { items: [
    { k: 'park', c: [49.3022, -123.1425], rx: 993, ry: 1243, rot: 67, since: 1888, name: 'Stanley Park' },
    { k: 'blvd', pts: [[49.2109, -123.1405], [49.2665, -123.1385], [49.2840, -123.1190]], w: 30, since: 1886, name: 'Granville Street' },
    { k: 'blvd', pts: [[49.2786, -123.1120], [49.2939, -123.1357]], w: 30, since: 1886, name: 'West Georgia Street' },
    { k: 'blvd', pts: [[49.2776, -123.1140], [49.2934, -123.1384]], w: 24, since: 1890, name: 'Robson Street' },
    { k: 'park', c: [49.2409, -123.1118], rx: 404, ry: 421, rot: 92, since: 1940, name: 'Queen Elizabeth Park' }] },
  'Kyiv': { items: [
    { k: 'blvd', pts: [[50.4523, 30.5271], [50.4479, 30.5221], [50.4412, 30.5207], [50.4387, 30.5220]], w: 40, tree: 1, since: 1797, name: 'Khreshchatyk' },
    { k: 'park', c: [50.4496, 30.5248], rx: 55, ry: 72, rot: 118, plaza: 1, since: 1876, name: 'Maidan Nezalezhnosti' },
    { k: 'blvd', pts: [[50.4537, 30.5170], [50.4326, 30.5079]], w: 26, since: 1700, name: 'Volodymyrska Street' },
    { k: 'blvd', pts: [[50.4464, 30.4951], [50.4423, 30.5201]], w: 44, tree: 1, since: 1835, name: 'Shevchenko Boulevard' },
    { k: 'park', c: [50.4562, 30.5256], rx: 150, ry: 221, rot: 151, since: 1853, name: 'Volodymyr Hill' },
    { k: 'park', c: [50.4467, 30.5407], rx: 164, ry: 242, rot: 131, since: 1874, name: 'Mariinskyi Park' },
    { k: 'park', c: [50.4417, 30.5131], rx: 92, ry: 196, rot: 14, since: 1860, name: 'Shevchenko Park' }] },
  'Havana': { items: [
    { k: 'blvd', pts: [[23.1460, -82.3570], [23.1400, -82.3590], [23.1350, -82.3600]], w: 40, tree: 1, since: 1772, name: 'Paseo del Prado' },
    { k: 'blvd', pts: [[23.1460, -82.3570], [23.1420, -82.3700], [23.1380, -82.3830], [23.1420, -82.3950]], w: 40, since: 1901, name: 'Malecón' },
    { k: 'park', c: [23.1410, -82.3500], r: 60, plaza: 1, since: 1700, name: 'Plaza de Armas' },
    { k: 'park', c: [23.1352, -82.3594], r: 90, plaza: 1, since: 1929, name: 'Capitolio' }] },
  'Los Angeles': { items: [
    { k: 'park', c: [34.0574, -118.2381], r: 60, plaza: 1, since: 1781, name: 'El Pueblo plaza' },
    { k: 'blvd', pts: [[34.0480, -118.2560], [34.0620, -118.3000], [34.0620, -118.3500], [34.0580, -118.4000], [34.0620, -118.4400]], w: 40, since: 1895, name: 'Wilshire Boulevard' },
    { k: 'road', pts: [[34.0560, -118.2400], [34.0850, -118.3100], [34.1350, -118.3550]], w: 60, since: 1954, name: 'Hollywood Freeway' },
    { k: 'road', pts: [[34.0550, -118.2500], [34.0000, -118.2800], [33.9000, -118.2800]], w: 60, since: 1952, name: 'Harbor Freeway' },
    { k: 'road', pts: [[34.0650, -118.2300], [34.1100, -118.1900], [34.1400, -118.1500]], w: 40, since: 1940, name: 'Arroyo Seco Parkway' },
    { k: 'park', c: [34.1365, -118.2940], rx: 2500, ry: 2000, since: 1896, name: 'Griffith Park' },
    { k: 'park', c: [34.0160, -118.2870], r: 450, since: 1872, name: 'Exposition Park' }] },
  // 98 more (Dec 2026): Wikidata (dated parks, squares, streets near the centre) + hand picks; shapes from OpenStreetMap (tools/wd_*.py, tools/final_plans.py). ca: 1 = year known only roughly.
  'Baltimore': { src: 'wd', items: [
    { k: "park", c: [39.28893, -76.57927], rx: 339, ry: 519, rot: 87, since: 1827, name: "Patterson Park" },
    { k: "park", c: [39.32312, -76.64412], rx: 628, ry: 1193, rot: 126, since: 1860, name: "Druid Hill Park" },
    { k: "park", c: [39.27008, -76.60794], rx: 117, ry: 223, rot: 178, since: 1876, name: "Riverside Park" },
    { k: "park", c: [39.27981, -76.60838], rx: 97, ry: 129, rot: 178, since: 1880, name: "Federal Hill Park" },
    { k: "park", c: [39.2747, -76.65084], rx: 287, ry: 349, rot: 170, since: 1890, name: "Carroll Park" },
    { k: "park", c: [39.33025, -76.57271], rx: 345, ry: 536, rot: 145, since: 1904, name: "Herring Run Park" }] },
  'Charleston': { src: 'wd', items: [
    { k: "park", c: [32.77703, -79.93059], rx: 30, ry: 43, rot: 174, since: 1818, name: "Washington Square (Charleston)" },
    { k: "park", c: [32.77688, -79.94109], rx: 73, ry: 176, rot: 155, since: 1881, name: "Colonial Lake" },
    { k: "park", c: [32.79722, -79.95278], rx: 16, ry: 44, rot: 59, since: 1922, name: "Allan Park" },
    { k: "park", c: [32.78278, -79.94427], rx: 62, ry: 63, rot: 155, since: 1985, name: "Cannon Park" },
    { k: "park", c: [32.75351, -79.91611], rx: 37, ry: 93, rot: 158, since: 2000, name: "Demetre Park" },
    { k: "park", c: [32.78596, -79.93124], rx: 15, ry: 28, rot: 61, since: 2014, name: "Theodora Park" }] },
  'Pittsburgh': { src: 'wd', items: [
    { k: "park", c: [40.43463, -79.94215], rx: 724, ry: 758, rot: 100, since: 1889, name: "Schenley Park" },
    { k: "park", c: [40.48182, -80.02006], rx: 542, ry: 599, rot: 173, since: 1894, name: "Riverview Park" },
    { k: "park", c: [40.44093, -79.99747], rx: 34, ry: 42, rot: 116, since: 1953, name: "Mellon Square" },
    { k: "park", c: [40.44031, -79.9955], rx: 27, ry: 46, rot: 115, since: 1984, name: "Mellon Green" },
    { k: "park", c: [40.44085, -79.9928], rx: 47, ry: 73, rot: 71, since: 2021, name: "Frankie Pace Park" }] },
  'Cleveland': { src: 'wd', items: [
    { k: "park", c: [41.49967, -81.69369], rx: 83, ry: 91, rot: 56, plaza: 1, since: 1796, name: "Public Square" },
    { k: "blvd", pts: [[41.4994, -81.6924], [41.5075, -81.6071]], w: 34, tree: 1, since: 1815, name: "Euclid Avenue", ca: 1 },
    { k: "park", c: [41.50857, -81.61222], rx: 201, ry: 493, rot: 175, since: 1882, name: "Wade Park" },
    { k: "park", c: [41.5252, -81.6242], rx: 221, ry: 1145, rot: 157, since: 1897, name: "Rockefeller Park" }] },
  'Cincinnati': { src: 'wd', items: [
    { k: "park", c: [39.10909, -84.51748], rx: 69, ry: 139, rot: 169, since: 1855, name: "Washington Park" },
    { k: "park", c: [39.12149, -84.51904], rx: 126, ry: 155, rot: 25, since: 1955, name: "Bellevue Hill Park" },
    { k: "park", c: [39.1014, -84.51604], rx: 44, ry: 71, rot: 169, plaza: 1, since: 2025, name: "Elm Street Plaza" }] },
  'Buffalo': { src: 'wd', items: [
    { k: "park", c: [42.8864, -78.8781], rx: 47, ry: 47, rot: 108, plaza: 1, since: 1804, name: "Niagara Square (Ellicott plan)" },
    { k: "blvd", pts: [[42.8871, -78.8779], [42.9199, -78.868]], w: 34, tree: 1, since: 1804, name: "Delaware Avenue" },
    { k: "park", c: [42.8857, -78.8738], rx: 27, ry: 33, rot: 105, plaza: 1, since: 1804, name: "Lafayette Square" },
    { k: "park", c: [42.9363, -78.8584], rx: 407, ry: 758, rot: 100, since: 1876, name: "Delaware Park (Olmsted)" }] },
  'Milwaukee': { src: 'wd', items: [
    { k: "park", c: [43.06895, -87.89152], rx: 157, ry: 227, rot: 90, since: 1890, name: "Riverside Park" },
    { k: "park", c: [43.05288, -87.96765], rx: 346, ry: 497, rot: 0, since: 1892, name: "Washington Park" },
    { k: "park", c: [43.04528, -87.95983], rx: 67, ry: 73, rot: 90, since: 2024, name: "Davidson Park" }] },
  'Minneapolis': { src: 'wd', items: [
    { k: "park", c: [44.96985, -93.2843], rx: 206, ry: 216, rot: 5, since: 1849, name: "Loring Park" },
    { k: "park", c: [44.96678, -93.26837], rx: 49, ry: 64, rot: 0, plaza: 1, since: 1882, name: "Franklin Steele Square" },
    { k: "park", c: [44.94259, -93.25714], rx: 251, ry: 339, rot: 180, since: 1887, name: "Powderhorn Park" },
    { k: "park", c: [44.98008, -93.32283], rx: 604, ry: 967, rot: 0, since: 1899, name: "Theodore Wirth Park" },
    { k: "park", c: [44.983, -93.26723], rx: 26, ry: 74, rot: 45, since: 1908, name: "Gateway Park" },
    { k: "park", c: [44.97761, -93.25318], rx: 79, ry: 138, rot: 121, since: 2007, name: "Gold Medal Park" }] },
  'Atlanta': { src: 'wd', items: [
    { k: "park", c: [33.7851, -84.3738], rx: 380, ry: 620, rot: 0, since: 1904, name: "Piedmont Park", ca: 1 },
    { k: "park", c: [33.7603, -84.3931], rx: 150, ry: 190, rot: 0, since: 1996, name: "Centennial Olympic Park" }] },
  'Miami': { src: 'wd', items: [
    { k: "canal", pts: [[25.80044, -80.12746], [25.79123, -80.14487]], w: 30, since: 1912, name: "Collins Canal" },
    { k: "park", c: [25.77533, -80.18624], rx: 133, ry: 280, rot: 170, since: 1925, name: "Bayfront Park" },
    { k: "park", c: [25.79559, -80.1355], rx: 47, ry: 70, rot: 179, since: 1962, name: "Miami Beach Botanical Garden" },
    { k: "park", c: [25.72532, -80.24254], rx: 32, ry: 207, rot: 133, since: 1973, name: "The Barnacle Historic State Park" },
    { k: "park", c: [25.78406, -80.18703], rx: 124, ry: 189, rot: 88, since: 1976, name: "Maurice A. Ferré Park" },
    { k: "park", c: [25.78068, -80.12992], rx: 73, ry: 708, rot: 10, since: 1985, name: "Lummus Park" }] },
  'Houston': { src: 'wd', items: [
    { k: "park", c: [29.71457, -95.38874], rx: 649, ry: 859, rot: 17, since: 1914, name: "Hermann Park" },
    { k: "park", c: [29.77888, -95.38424], rx: 169, ry: 280, rot: 80, since: 1915, name: "Stude Park" },
    { k: "park", c: [29.77739, -95.36718], rx: 49, ry: 54, rot: 17, since: 1920, name: "Hogg Park" },
    { k: "park", c: [29.80248, -95.35827], rx: 85, ry: 90, rot: 89, since: 1965, name: "Irvington Park" },
    { k: "park", c: [29.75321, -95.3596], rx: 115, ry: 134, rot: 35, since: 2008, name: "Discovery Green" },
    { k: "park", c: [29.7211, -95.38743], rx: 79, ry: 123, rot: 125, since: 2014, name: "McGovern Centennial Gardens" }] },
  'Dallas': { src: 'wd', items: [
    { k: "park", c: [32.80031, -96.81292], rx: 207, ry: 226, rot: 46, since: 1914, name: "Reverchon Park" },
    { k: "park", c: [32.78264, -96.79853], rx: 26, ry: 64, rot: 73, since: 1976, name: "Thanks-Giving Square" },
    { k: "park", c: [32.77601, -96.8006], rx: 80, ry: 143, rot: 85, since: 1994, name: "Pioneer Plaza" },
    { k: "park", c: [32.77963, -96.80217], rx: 33, ry: 59, rot: 76, since: 2012, name: "Civic Garden" }] },
  'San Antonio': { src: 'wd', items: [
    { k: "park", c: [29.4259, -98.4867], rx: 34, ry: 45, rot: 9, plaza: 1, since: 1724, name: "Alamo Plaza", ca: 1 },
    { k: "park", c: [29.4246, -98.4935], rx: 42, ry: 46, rot: 8, plaza: 1, since: 1731, name: "Main Plaza" },
    { k: "park", c: [29.4281, -98.48915], rx: 57, ry: 58, rot: 90, since: 1870, name: "Travis Park" },
    { k: "park", c: [29.4563, -98.4748], rx: 428, ry: 954, rot: 29, since: 1899, name: "Brackenridge Park" }] },
  'Denver': { src: 'wd', items: [
    { k: "park", c: [39.74563, -104.95025], rx: 683, ry: 906, rot: 90, since: 1880, name: "City Park" },
    { k: "park", c: [39.7346, -104.9664], rx: 631, ry: 674, rot: 0, since: 1907, name: "Cheesman Park", ca: 1 },
    { k: "blvd", pts: [[39.7565, -105.0162], [39.7494, -105.0041], [39.7267, -104.9874]], w: 34, tree: 1, since: 1910, name: "Speer Boulevard", ca: 1 },
    { k: "park", c: [39.7392, -104.989], rx: 127, ry: 137, rot: 0, since: 1919, name: "Civic Center Park" },
    { k: "park", c: [39.73207, -104.96136], rx: 144, ry: 217, rot: 89, since: 1951, name: "Denver Botanic Gardens" },
    { k: "blvd", pts: [[39.7545, -105.0036], [39.7539, -105.0035]], w: 34, tree: 1, since: 1982, name: "16th Street Mall" }] },
  'Phoenix': { src: 'wd', items: [
    { k: "blvd", pts: [[33.4518, -112.0738], [33.5093, -112.0738]], w: 34, tree: 1, since: 1870, name: "Central Avenue", ca: 1 },
    { k: "blvd", pts: [[33.4476, -112.1518], [33.4476, -112.126]], w: 26, since: 1870, name: "Washington Street", ca: 1 },
    { k: "park", c: [33.475, -112.0893], rx: 215, ry: 227, rot: 0, since: 1938, name: "Encanto Park", ca: 1 },
    { k: "park", c: [33.4532, -112.07447], rx: 55, ry: 85, rot: 0, since: 2009, name: "Phoenix Civic Space Park" }] },
  'Las Vegas': { src: 'wd', items: [
    { k: "blvd", pts: [[36.1458, -115.1013], [36.1602, -115.1195]], w: 26, since: 1905, name: "Fremont Street" },
    { k: "blvd", pts: [[36.1029, -115.1728], [36.1209, -115.172], [36.1692, -115.1406]], w: 34, tree: 1, since: 1941, name: "The Strip (Las Vegas Boulevard)", ca: 1 }] },
  'San Jose': { src: 'wd', items: [
    { k: "park", c: [37.35224, -121.88442], rx: 95, ry: 155, rot: 149, since: 1922, name: "Backesto Park" },
    { k: "park", c: [37.33389, -121.92263], rx: 82, ry: 98, rot: 46, since: 1927, name: "Rosicrucian Park" },
    { k: "park", c: [37.33178, -121.9286], rx: 102, ry: 134, rot: 46, since: 1927, name: "San Jose Municipal Rose Garden" },
    { k: "park", c: [37.36678, -121.94109], rx: 18, ry: 23, rot: 1, since: 1956, name: "Memorial Cross Park" },
    { k: "park", c: [37.34591, -121.90807], rx: 298, ry: 615, rot: 141, since: 2005, name: "Guadalupe River Park & Gardens" },
    { k: "park", c: [37.35064, -121.89372], rx: 23, ry: 42, rot: 149, since: 2023, name: "Heinlenville Park" }] },
  'San Diego': { src: 'wd', items: [
    { k: "park", c: [32.7134, -117.16772], rx: 42, ry: 95, rot: 17, since: 1850, name: "Pantoja Park" },
    { k: "park", c: [32.73164, -117.14595], rx: 1171, ry: 1341, rot: 0, since: 1868, name: "Balboa Park" },
    { k: "park", c: [32.70017, -117.14308], rx: 115, ry: 134, rot: 130, since: 1970, name: "Chicano Park" },
    { k: "park", c: [32.70974, -117.16434], rx: 42, ry: 72, rot: 18, since: 1996, name: "Children's Park" },
    { k: "park", c: [32.71511, -117.16152], rx: 33, ry: 54, rot: 180, since: 2016, name: "Horton Plaza Park" }] },
  'Seattle': { src: 'wd', items: [
    { k: "park", c: [47.61913, -122.34105], rx: 61, ry: 94, rot: 90, since: 1883, name: "Denny Park" },
    { k: "park", c: [47.60044, -122.31241], rx: 46, ry: 65, rot: 90, since: 1907, name: "Wisteria Park" },
    { k: "park", c: [47.58596, -122.28924], rx: 144, ry: 223, rot: 112, since: 1910, name: "Colman Park" },
    { k: "park", c: [47.613, -122.33738], rx: 22, ry: 22, rot: 47, plaza: 1, since: 1913, name: "McGraw Square" },
    { k: "park", c: [47.6357, -122.29532], rx: 342, ry: 714, rot: 3, since: 1934, name: "Washington Park Arboretum" },
    { k: "park", c: [47.62691, -122.33747], rx: 102, ry: 135, rot: 91, since: 2010, name: "Lake Union Park" }] },
  'Portland': { src: 'wd', items: [
    { k: "park", c: [45.51926, -122.70547], rx: 61, ry: 102, rot: 179, since: 1917, name: "International Rose Test Garden" },
    { k: "park", c: [45.51598, -122.71629], rx: 352, ry: 555, rot: 171, since: 1928, name: "Hoyt Arboretum" },
    { k: "park", c: [45.50931, -122.67984], rx: 22, ry: 42, rot: 110, since: 1966, name: "Lovejoy Fountain Park" },
    { k: "park", c: [45.51874, -122.70813], rx: 100, ry: 115, rot: 78, since: 1967, name: "Portland Japanese Garden" },
    { k: "park", c: [45.52671, -122.69148], rx: 37, ry: 89, rot: 88, since: 1977, name: "Couch Park" },
    { k: "park", c: [45.52905, -122.68185], rx: 34, ry: 35, rot: 89, plaza: 1, since: 2000, name: "Jamison Square" }] },
  'Salt Lake City': { src: 'wd', items: [
    { k: "park", c: [40.74573, -111.87404], rx: 254, ry: 496, rot: 180, since: 1882, name: "Liberty Park" },
    { k: "park", c: [40.74722, -111.91933], rx: 209, ry: 213, rot: 91, since: 1918, name: "Jordan Park" },
    { k: "park", c: [40.7643, -111.88972], rx: 63, ry: 83, rot: 90, plaza: 1, since: 1993, name: "Gallivan Center" },
    { k: "park", c: [40.77222, -111.88773], rx: 43, ry: 69, rot: 180, since: 1995, name: "City Creek Park" },
    { k: "park", c: [40.77122, -111.88734], rx: 44, ry: 74, rot: 78, since: 1995, name: "Brigham Young Historic Park" }] },
  'Nashville': { src: 'wd', items: [
    { k: "blvd", pts: [[36.1623, -86.7744], [36.1543, -86.7929], [36.1482, -86.7992]], w: 26, since: 1800, name: "Broadway", ca: 1 },
    { k: "park", c: [36.14948, -86.81298], rx: 303, ry: 370, rot: 148, since: 1903, name: "Centennial Park" },
    { k: "park", c: [36.17105, -86.78764], rx: 76, ry: 357, rot: 152, since: 1996, name: "Bicentennial Mall State Park" }] },
  'Kansas City': { src: 'wd', items: [
    { k: "park", c: [39.11599, -94.54259], rx: 342, ry: 1336, rot: 75, since: 1899, name: "Kessler Park" },
    { k: "park", c: [39.0757, -94.5905], rx: 261, ry: 567, rot: 3, since: 1903, name: "Penn Valley Park", ca: 1 },
    { k: "blvd", pts: [[39.0407, -94.5861], [39.0384, -94.6002], [39.033, -94.6058], [39.0282, -94.6037]], w: 34, tree: 1, since: 1914, name: "Ward Parkway", ca: 1 }] },
  'Anchorage': { src: 'wd', items: [
    { k: "blvd", pts: [[61.2185, -149.8832], [61.2186, -149.9037]], w: 34, tree: 1, since: 1915, name: "4th Avenue", ca: 1 },
    { k: "park", c: [61.2132, -149.8976], rx: 47, ry: 822, rot: 90, since: 1923, name: "Delaney Park Strip", ca: 1 }] },
  'Calgary': { src: 'wd', items: [
    { k: "park", c: [51.05882, -114.08853], rx: 163, ry: 184, rot: 180, since: 1911, name: "Riley Park" },
    { k: "park", c: [51.038, -114.08065], rx: 15, ry: 78, rot: 90, plaza: 1, since: 1915, name: "Tomkins Park" },
    { k: "park", c: [51.05526, -114.07061], rx: 140, ry: 371, rot: 91, since: 1947, name: "Prince's Island Park" },
    { k: "park", c: [51.05262, -114.06417], rx: 31, ry: 67, rot: 118, since: 1982, name: "Sien Lok Park" },
    { k: "park", c: [51.03764, -113.99035], rx: 15, ry: 55, rot: 90, since: 2019, name: "Unity Park" }] },
  'Halifax': { src: 'wd', items: [
    { k: "park", c: [44.64966, -63.58917], rx: 173, ry: 214, rot: 56, since: 1749, name: "Halifax Common" },
    { k: "park", c: [44.64819, -63.57496], rx: 25, ry: 80, rot: 160, plaza: 1, since: 1749, name: "Grand Parade" },
    { k: "park", c: [44.62299, -63.56841], rx: 466, ry: 520, rot: 168, since: 1866, name: "Point Pleasant Park" },
    { k: "park", c: [44.64292, -63.58216], rx: 125, ry: 163, rot: 70, since: 1867, name: "Halifax Public Gardens" },
    { k: "park", c: [44.6292, -63.60221], rx: 366, ry: 384, rot: 154, since: 1908, name: "Sir Sandford Fleming Park" }] },
  'Winnipeg': { src: 'wd', items: [
    { k: "park", c: [49.88506, -97.16723], rx: 67, ry: 127, rot: 3, since: 1894, name: "Vimy Ridge Memorial Park" },
    { k: "park", c: [49.94352, -97.10297], rx: 267, ry: 465, rot: 116, since: 1909, name: "Kildonan Park" },
    { k: "park", c: [49.89915, -97.12143], rx: 109, ry: 533, rot: 80, since: 1924, name: "Whittier Park" },
    { k: "park", c: [49.8881, -97.13019], rx: 264, ry: 342, rot: 156, since: 1989, name: "The Forks National Historic Site" }] },
  "St. John's": { src: 'wd', items: [
    { k: "blvd", pts: [[47.5709, -52.6974], [47.5619, -52.7098], [47.5543, -52.714]], w: 26, since: 1700, name: "Water Street" },
    { k: "park", c: [47.57154, -52.70834], rx: 95, ry: 173, rot: 161, since: 1864, name: "Bannerman Park" },
    { k: "park", c: [47.52283, -52.75339], rx: 291, ry: 694, rot: 35, since: 1914, name: "Bowring Park" }] },
  'Guadalajara': { src: 'wd', items: [
    { k: "park", c: [20.6762, -103.3469], rx: 39, ry: 46, rot: 178, plaza: 1, since: 1700, name: "Plaza de Armas" },
    { k: "blvd", pts: [[20.6753, -103.3434], [20.6748, -103.3594]], w: 34, tree: 1, since: 1880, name: "Avenida Juárez", ca: 1 },
    { k: "park", c: [20.6595, -103.3481], rx: 177, ry: 209, rot: 92, since: 1890, name: "Parque Agua Azul", ca: 1 },
    { k: "blvd", pts: [[20.6789, -103.3689], [20.6672, -103.3687]], w: 34, tree: 1, since: 1900, name: "Avenida Chapultepec", ca: 1 },
    { k: "park", c: [20.70202, -103.3253], rx: 56, ry: 57, rot: 68, plaza: 1, since: 1967, name: "Plaza Nuevo Progreso" }] },
  'Monterrey': { src: 'wd', items: [
    { k: "park", c: [25.67133, -100.30947], rx: 142, ry: 308, rot: 9, plaza: 1, since: 1984, name: "Macroplaza" },
    { k: "park", c: [25.67698, -100.2854], rx: 378, ry: 905, rot: 72, since: 1988, name: "Fundidora park" },
    { k: "park", c: [25.67367, -100.31012], rx: 29, ry: 45, rot: 6, plaza: 1, since: 2001, name: "Plaza de los Desaparecidos" }] },
  'Puebla': { src: 'wd', items: [
    { k: "park", c: [19.0437, -98.1981], rx: 42, ry: 86, rot: 118, plaza: 1, since: 1700, name: "Zócalo (Plaza de la Constitución)" },
    { k: "blvd", pts: [[19.05364, -98.22243], [19.04654, -98.20849]], w: 26, since: 1901, name: "Avenida Juárez" },
    { k: "park", c: [19.04678, -98.2078], rx: 46, ry: 244, rot: 28, since: 1940, name: "Paseo Bravo" }] },
  'Veracruz': { src: 'wd', items: [
    { k: "park", c: [19.2002, -96.1385], rx: 26, ry: 32, rot: 56, plaza: 1, since: 1700, name: "Zócalo" }] },
  'Santo Domingo': { src: 'wd', items: [
    { k: "park", c: [18.4735, -69.884], rx: 36, ry: 50, rot: 79, plaza: 1, since: 1700, name: "Parque Colón (Plaza Mayor)" },
    { k: "blvd", pts: [[18.4714, -69.8823], [18.4755, -69.883]], w: 26, since: 1700, name: "Calle Las Damas" },
    { k: "blvd", pts: [[18.4646, -69.894], [18.4556, -69.9164], [18.4514, -69.9221]], w: 34, tree: 1, since: 1936, name: "Malecón (Avenida George Washington)", ca: 1 }] },
  'Kingston': { src: 'wd', items: [
    { k: "blvd", pts: [[17.9808, -76.7918], [17.9789, -76.7928], [17.9768, -76.7924], [17.9719, -76.7927]], w: 26, since: 1700, name: "King Street" }] },
  'San Juan': { src: 'wd', items: [
    { k: "park", c: [18.46529, -66.11668], rx: 15, ry: 47, rot: 76, plaza: 1, since: 1700, name: "Plaza de Armas de San Juan" },
    { k: "blvd", pts: [[18.4675, -66.1188], [18.4675, -66.1186], [18.464, -66.1177]], w: 26, since: 1700, name: "Calle del Cristo" },
    { k: "blvd", pts: [[18.4652, -66.1195], [18.4641, -66.1197], [18.4636, -66.1189]], w: 34, tree: 1, since: 1853, name: "Paseo de la Princesa", ca: 1 }] },
  'Guatemala City': { src: 'wd', items: [
    { k: "park", c: [14.64182, -90.51329], rx: 69, ry: 74, rot: 99, since: 1776, name: "Plaza de la Constitución" },
    { k: "blvd", pts: [[14.61528, -90.51417], [14.59511, -90.51786]], w: 26, since: 1895, name: "Avenida Reforma" }] },
  'Panama City': { src: 'wd', items: [
    { k: "park", c: [8.9525, -79.5347], rx: 24, ry: 38, rot: 6, plaza: 1, since: 1700, name: "Plaza de la Independencia" },
    { k: "blvd", pts: [[8.9749, -79.5348], [8.9675, -79.5396], [8.96, -79.5412], [8.9536, -79.5385]], w: 34, tree: 1, since: 1700, name: "Avenida Central", ca: 1 }] },
  'Manchester': { src: 'wd', items: [
    { k: "canal", pts: [[53.47919, -2.25803], [53.47566, -2.24541]], w: 30, since: 1839, name: "Manchester and Salford Junction Canal" },
    { k: "park", c: [53.46007, -2.15567], rx: 171, ry: 338, rot: 57, since: 1843, name: "Debdale Park" },
    { k: "park", c: [53.48107, -2.23697], rx: 40, ry: 63, rot: 120, since: 1914, name: "Piccadilly Gardens" },
    { k: "park", c: [53.47476, -2.22545], rx: 53, ry: 129, rot: 96, since: 2022, name: "Mayfield Park" }] },
  'Liverpool': { src: 'wd', items: [
    { k: "park", c: [53.39386, -3.04215], rx: 308, ry: 590, rot: 115, since: 1847, name: "Birkenhead Park" },
    { k: "park", c: [53.43452, -2.96197], rx: 254, ry: 410, rot: 110, since: 1870, name: "Stanley Park" },
    { k: "park", c: [53.38214, -2.93799], rx: 379, ry: 695, rot: 158, since: 1872, name: "Sefton Park" },
    { k: "park", c: [53.41561, -2.96229], rx: 40, ry: 133, rot: 177, since: 1914, name: "Grant Gardens" },
    { k: "park", c: [53.4175, -2.91101], rx: 64, ry: 115, rot: 84, since: 1930, name: "Doric Park" },
    { k: "park", c: [53.35798, -2.98281], rx: 207, ry: 319, rot: 148, since: 2014, name: "Port Sunlight River Park" }] },
  'Birmingham': { src: 'wd', items: [
    { k: "park", c: [52.4512, -1.9032], rx: 212, ry: 433, rot: 38, since: 1873, name: "Cannon Hill Park", ca: 1 },
    { k: "blvd", pts: [[52.4901, -1.8894], [52.486, -1.8917]], w: 26, since: 1878, name: "Corporation Street", ca: 1 },
    { k: "park", c: [52.4797, -1.9026], rx: 44, ry: 53, rot: 61, plaza: 1, since: 1888, name: "Victoria Square", ca: 1 },
    { k: "park", c: [52.49343, -1.83858], rx: 259, ry: 269, rot: 180, since: 1904, name: "Ward End Park" },
    { k: "park", c: [52.48228, -1.88589], rx: 40, ry: 153, rot: 74, since: 2011, name: "Eastside City Park" }] },
  'Leeds': { src: 'wd', items: [
    { k: "canal", pts: [[53.78308, -1.5225], [53.77331, -1.49546], [53.76581, -1.49176], [53.76527, -1.46363]], w: 30, since: 1700, name: "Aire and Calder Navigation" },
    { k: "park", c: [53.83923, -1.49713], rx: 395, ry: 484, rot: 107, since: 1872, name: "Roundhay Park" },
    { k: "park", c: [53.75641, -1.54873], rx: 624, ry: 749, rot: 73, since: 1920, name: "Middleton Park" },
    { k: "park", c: [53.80488, -1.55514], rx: 15, ry: 18, rot: 0, since: 2013, name: "Sustainable Garden" }] },
  'Glasgow': { src: 'wd', items: [
    { k: "park", c: [55.87961, -4.29134], rx: 119, ry: 199, rot: 121, since: 1817, name: "Glasgow Botanic Gardens" },
    { k: "park", c: [55.86913, -4.28596], rx: 250, ry: 439, rot: 85, since: 1852, name: "Kelvingrove Park" },
    { k: "park", c: [55.82987, -4.2529], rx: 107, ry: 212, rot: 89, since: 1884, name: "Cathkin Park" },
    { k: "park", c: [55.88528, -4.27321], rx: 222, ry: 264, rot: 66, since: 1892, name: "Ruchill Park" }] },
  'Belfast': { src: 'wd', items: [
    { k: "blvd", pts: [[54.5972, -5.9314], [54.5973, -5.9289]], w: 26, since: 1785, name: "Donegall Square", ca: 1 },
    { k: "park", c: [54.58112, -5.93169], rx: 175, ry: 266, rot: 133, since: 1828, name: "Botanic Gardens" },
    { k: "park", c: [54.5862, -5.9159], rx: 218, ry: 558, rot: 20, since: 1871, name: "Ormeau Park" },
    { k: "blvd", pts: [[54.5992, -5.9303], [54.6021, -5.9315], [54.6034, -5.9302]], w: 34, tree: 1, since: 1881, name: "Royal Avenue" },
    { k: "park", c: [54.59838, -5.89041], rx: 27, ry: 44, rot: 85, plaza: 1, since: 2016, name: "CS Lewis Square" }] },
  'Lyon': { src: 'wd', items: [
    { k: "blvd", pts: [[45.74687, 4.82429], [45.74146, 4.81968]], w: 26, since: 1826, name: "cours Charlemagne" },
    { k: "park", c: [45.77867, 4.8534], rx: 521, ry: 625, rot: 1, since: 1857, name: "parc de la Tête d'Or" },
    { k: "blvd", pts: [[45.71459, 4.80557], [45.71681, 4.80955], [45.71701, 4.81256]], w: 26, since: 1862, name: "rue de la République" },
    { k: "blvd", pts: [[45.77157, 4.81677], [45.77372, 4.82367], [45.77446, 4.83301]], w: 34, tree: 1, since: 1865, name: "boulevard de la Croix-Rousse" },
    { k: "park", c: [45.77545, 4.8162], rx: 115, ry: 126, rot: 81, since: 1913, name: "Parc de la Cerisaie" },
    { k: "park", c: [45.7682, 4.90141], rx: 81, ry: 104, rot: 176, since: 1966, name: "Parc de la Commune-de-Paris" },
    { k: "park", c: [45.75516, 4.82202], rx: 26, ry: 46, rot: 64, since: 2001, name: "Jardin des Curiosités" },
    { k: "park", c: [45.78799, 4.87558], rx: 195, ry: 687, rot: 74, since: 2002, name: "Parc de la Feyssine" },
    { k: "park", c: [45.74503, 4.8546], rx: 199, ry: 244, rot: 108, since: 2013, name: "Parc Sergent Blandan" }] },
  'Marseille': { src: 'wd', items: [
    { k: "blvd", pts: [[43.29528, 5.37444], [43.29892, 5.38496]], w: 26, since: 1700, name: "La Canebière" },
    { k: "blvd", pts: [[43.2992, 5.3764], [43.2965, 5.378]], w: 26, since: 1700, name: "Cours Belsunce" },
    { k: "blvd", pts: [[43.2618, 5.3748], [43.2677, 5.3841]], w: 34, tree: 1, since: 1839, name: "Avenue du Prado", ca: 1 },
    { k: "park", c: [43.26, 5.382], rx: 227, ry: 312, rot: 70, since: 1860, name: "Parc Borély", ca: 1 },
    { k: "blvd", pts: [[43.29955, 5.37159], [43.30494, 5.36714]], w: 26, since: 1864, name: "rue de la République" }] },
  'Bordeaux': { src: 'wd', items: [
    { k: "blvd", pts: [[44.8417, -0.5797], [44.8421, -0.5745]], w: 26, since: 1740, name: "Cours de l'Intendance", ca: 1 },
    { k: "park", c: [44.849, -0.5784], rx: 145, ry: 239, rot: 112, since: 1746, name: "Jardin Public" },
    { k: "park", c: [44.84146, -0.57015], rx: 41, ry: 62, rot: 163, plaza: 1, since: 1749, name: "place de la Bourse" },
    { k: "park", c: [44.8456, -0.5731], rx: 89, ry: 174, rot: 83, plaza: 1, since: 1820, name: "Esplanade des Quinconces", ca: 1 }] },
  'Lille': { src: 'wd', items: [
    { k: "park", c: [50.6022, 3.0912], rx: 46, ry: 100, rot: 143, plaza: 1, since: 1700, name: "Grand Place" },
    { k: "blvd", pts: [[50.6283, 3.0694], [50.6374, 3.0516]], w: 34, tree: 1, since: 1860, name: "Boulevard de la Liberté", ca: 1 },
    { k: "park", c: [50.6367, 3.0491], rx: 66, ry: 168, rot: 70, since: 1863, name: "Jardin Vauban" }] },
  'Toulouse': { src: 'wd', items: [
    { k: "park", c: [43.59287, 1.45129], rx: 123, ry: 172, rot: 175, since: 1730, name: "Jardin des Plantes, Toulouse" },
    { k: "canal", pts: [[43.60376, 1.43406], [43.60511, 1.43402], [43.61097, 1.41824]], w: 30, since: 1776, name: "Canal de Brienne" },
    { k: "park", c: [43.61142, 1.46202], rx: 23, ry: 57, rot: 137, since: 1839, name: "jardin Félix-Tisserand" }] },
  'Rotterdam': { src: 'wd', items: [
    { k: "park", c: [51.90614, 4.47032], rx: 242, ry: 326, rot: 164, since: 1855, name: "Het Park" },
    { k: "blvd", pts: [[51.9163, 4.47993], [51.9151, 4.47508]], w: 26, since: 1871, name: "Witte de Withstraat" },
    { k: "blvd", pts: [[51.9212, 4.45533], [51.92234, 4.4625]], w: 26, since: 1886, name: "Beukelsdijk" },
    { k: "park", c: [51.90035, 4.50064], rx: 65, ry: 84, rot: 31, plaza: 1, since: 1900, name: "Afrikaanderplein" },
    { k: "blvd", pts: [[51.92396, 4.47788], [51.91805, 4.48078]], w: 26, since: 1922, name: "Coolsingel" },
    { k: "park", c: [51.92372, 4.47042], rx: 57, ry: 63, rot: 86, plaza: 1, since: 1949, name: "Stationsplein" },
    { k: "park", c: [51.92086, 4.4738], rx: 46, ry: 64, rot: 173, plaza: 1, since: 1957, name: "Schouwburgplein" },
    { k: "park", c: [51.91663, 4.47339], rx: 44, ry: 82, rot: 150, plaza: 1, since: 1961, name: "Eendrachtsplein" },
    { k: "park", c: [51.90585, 4.40616], rx: 15, ry: 26, rot: 51, plaza: 1, since: 1994, name: "Wilhelminaplein" }] },
  'Antwerp': { src: 'wd', items: [
    { k: "blvd", pts: [[51.21568, 4.40213], [51.21778, 4.40028], [51.21879, 4.40035]], w: 26, since: 1700, name: "Kammenstraat" },
    { k: "blvd", pts: [[51.2184, 4.4053], [51.218, 4.4108], [51.2184, 4.4128]], w: 26, since: 1700, name: "Meir" },
    { k: "park", c: [51.21971, 4.41801], rx: 19, ry: 35, rot: 104, plaza: 1, since: 1860, name: "Franklin Rooseveltplaats" },
    { k: "park", c: [51.212, 4.4145], rx: 180, ry: 202, rot: 41, since: 1867, name: "Stadspark", ca: 1 },
    { k: "blvd", pts: [[51.2121, 4.4094], [51.2152, 4.4136]], w: 26, since: 1870, name: "The Leien (Frankrijklei)", ca: 1 }] },
  'Frankfurt': { src: 'wd', items: [
    { k: "park", c: [50.12722, 8.65815], rx: 143, ry: 147, rot: 133, since: 1774, name: "Botanischer Garten Frankfurt am Main" },
    { k: "blvd", pts: [[50.10769, 8.66572], [50.11038, 8.67531], [50.11175, 8.67674]], w: 26, since: 1800, name: "Kaiserstraße" },
    { k: "park", c: [50.10886, 8.67365], rx: 26, ry: 88, rot: 62, plaza: 1, since: 1810, name: "Willy-Brandt-Platz" },
    { k: "park", c: [50.11681, 8.67951], rx: 21, ry: 22, rot: 103, plaza: 1, since: 1810, name: "Eschenheimer Tor" },
    { k: "park", c: [50.11116, 8.68126], rx: 36, ry: 59, rot: 74, plaza: 1, since: 1833, name: "Paulsplatz" },
    { k: "park", c: [50.10694, 8.67495], rx: 21, ry: 68, rot: 58, since: 1860, name: "Nizza" },
    { k: "park", c: [50.11061, 8.67519], rx: 16, ry: 31, rot: 35, plaza: 1, since: 1872, name: "Kaiserplatz" },
    { k: "blvd", pts: [[50.10731, 8.74361], [50.10932, 8.75724]], w: 26, since: 1892, name: "Goethestraße" },
    { k: "blvd", pts: [[50.12983, 8.62234], [50.14493, 8.60717]], w: 26, since: 1931, name: "Ludwig-Landmann-Straße" }] },
  'Cologne': { src: 'wd', items: [
    { k: "park", c: [50.93333, 6.91719], rx: 45, ry: 175, rot: 172, plaza: 1, since: 1925, name: "Karl-Schwering-Platz" },
    { k: "park", c: [50.90976, 6.89527], rx: 130, ry: 602, rot: 144, since: 1929, name: "Decksteiner Weiher" },
    { k: "park", c: [50.93372, 6.92834], rx: 230, ry: 289, rot: 179, since: 2004, name: "Hiroshima-Nagasaki-Park" },
    { k: "park", c: [50.94201, 6.95883], rx: 15, ry: 30, rot: 105, plaza: 1, since: 2006, name: "Chargesheimerplatz" },
    { k: "park", c: [50.93636, 6.95847], rx: 15, ry: 29, rot: 88, plaza: 1, since: 2010, name: "Günter-Wand-Platz" },
    { k: "park", c: [50.93888, 6.9281], rx: 87, ry: 253, rot: 11, since: 2018, name: "Carola-Williams-Park" }] },
  'Stuttgart': { src: 'wd', items: [
    { k: "blvd", pts: [[48.7739, 9.1741], [48.7779, 9.1778]], w: 26, since: 1806, name: "Königstraße", ca: 1 },
    { k: "park", c: [48.7787, 9.1845], rx: 320, ry: 362, rot: 18, since: 1808, name: "Schlossgarten", ca: 1 },
    { k: "blvd", pts: [[48.78406, 9.1592], [48.76843, 9.17118]], w: 26, since: 1851, name: "Silberburgstraße" },
    { k: "park", c: [48.77847, 9.17977], rx: 84, ry: 90, rot: 114, plaza: 1, since: 1861, name: "Schloßplatz" },
    { k: "park", c: [48.8057, 9.1721], rx: 288, ry: 382, rot: 24, since: 1939, name: "Killesberg Park" }] },
  'Dresden': { src: 'wd', items: [
    { k: "blvd", pts: [[51.06053, 13.73955], [51.06247, 13.74546]], w: 26, since: 1722, name: "Königstraße" },
    { k: "park", c: [51.05337, 13.74124], rx: 15, ry: 123, rot: 101, since: 1748, name: "Brühl's Terrace" },
    { k: "park", c: [51.06312, 13.74651], rx: 72, ry: 120, rot: 37, plaza: 1, since: 1817, name: "Albertplatz" },
    { k: "park", c: [51.04303, 13.75855], rx: 94, ry: 171, rot: 33, since: 1820, name: "Botanischer Garten der Technischen Universität Dresden" },
    { k: "park", c: [51.04835, 13.74369], rx: 18, ry: 72, rot: 28, plaza: 1, since: 1820, name: "Pirnaischer Platz" },
    { k: "blvd", pts: [[51.04693, 13.73686], [51.0426, 13.73464], [51.04476, 13.73563]], w: 26, since: 1851, name: "Prager Straße" },
    { k: "blvd", pts: [[51.04958, 13.74432], [51.05092, 13.73377]], w: 26, since: 1858, name: "Wilsdruffer Straße" },
    { k: "park", c: [51.02809, 13.75987], rx: 15, ry: 19, rot: 101, plaza: 1, since: 1880, name: "Wasaplatz" },
    { k: "park", c: [51.05989, 13.75614], rx: 32, ry: 241, rot: 58, since: 1935, name: "Rosengarten, Dresden" }] },
  'Leipzig': { src: 'wd', items: [
    { k: "park", c: [51.32874, 12.3915], rx: 81, ry: 122, rot: 42, since: 1700, name: "Leipzig Botanical Garden" },
    { k: "canal", pts: [[51.33085, 12.30424], [51.32725, 12.31477], [51.33221, 12.32781], [51.32689, 12.34115]], w: 30, since: 1856, name: "Karl-Heine-Kanal" },
    { k: "park", c: [51.3348, 12.36335], rx: 131, ry: 236, rot: 60, since: 1863, name: "Johannapark" },
    { k: "park", c: [51.33032, 12.35902], rx: 252, ry: 415, rot: 163, since: 1870, name: "Clara-Zetkin-Park" },
    { k: "blvd", pts: [[51.31482, 12.38351], [51.31494, 12.37323], [51.31439, 12.36336], [51.31406, 12.36142], [51.31482, 12.38351]], w: 26, since: 1882, name: "Richard-Lehmann-Straße" },
    { k: "park", c: [51.33572, 12.34478], rx: 206, ry: 268, rot: 144, since: 1888, name: "Palmengarten" },
    { k: "park", c: [51.3178, 12.30007], rx: 196, ry: 232, rot: 77, since: 1913, name: "Robert-Koch-Park" },
    { k: "park", c: [51.31294, 12.33621], rx: 454, ry: 504, rot: 133, since: 1927, name: "Volkspark Kleinzschocher" },
    { k: "blvd", pts: [[51.32543, 12.37366], [51.32491, 12.37351], [51.31007, 12.37318], [51.3109, 12.37335], [51.32543, 12.37366]], w: 26, since: 1933, name: "Karl-Liebknecht-Straße" }] },
  'Krakow': { src: 'wd', items: [
    { k: "park", c: [50.0626, 19.95796], rx: 134, ry: 207, rot: 170, since: 1783, name: "Botanic Garden of the Jagiellonian University" },
    { k: "park", c: [50.0615, 19.93829], rx: 220, ry: 310, rot: 24, since: 1822, name: "Planty Park" },
    { k: "park", c: [50.04357, 19.9428], rx: 58, ry: 116, rot: 76, since: 1868, name: "Florian Nowacki Planty Park in Kraków" },
    { k: "park", c: [50.06806, 19.92433], rx: 86, ry: 198, rot: 20, since: 1885, name: "Park Krakowski" },
    { k: "park", c: [50.06263, 19.91623], rx: 245, ry: 268, rot: 103, since: 1889, name: "Jordan Park" },
    { k: "park", c: [50.03723, 19.91133], rx: 294, ry: 536, rot: 15, since: 2019, name: "Zakrzówek Park" }] },
  'Gdansk': { src: 'wd', items: [
    { k: "canal", pts: [[54.30989, 18.62948], [54.33175, 18.63351], [54.35297, 18.64609], [54.35757, 18.65563], [54.35418, 18.66222]], w: 30, since: 1700, name: "Kanał Raduni" },
    { k: "canal", pts: [[54.34184, 18.65486], [54.34528, 18.65991], [54.3498, 18.65933], [54.35043, 18.65796]], w: 30, since: 1700, name: "Nowa Motława" },
    { k: "canal", pts: [[54.35025, 18.65883], [54.3539, 18.66507], [54.35466, 18.66538]], w: 30, since: 1700, name: "Kanał na Stępce" },
    { k: "park", c: [54.38201, 18.60751], rx: 40, ry: 45, rot: 175, since: 1800, name: "Kuźniczki Park in Gdańsk" },
    { k: "canal", pts: [[54.36151, 18.66448], [54.36806, 18.66552], [54.38253, 18.66067]], w: 30, since: 1904, name: "Kanał Kaszubski" }] },
  'Zurich': { src: 'wd', items: [
    { k: "park", c: [47.35849, 8.56072], rx: 100, ry: 160, rot: 93, since: 1833, name: "Botanical Garden of the University of Zurich" },
    { k: "park", c: [47.36648, 8.54138], rx: 27, ry: 65, rot: 77, plaza: 1, since: 1887, name: "Bürkliplatz" },
    { k: "blvd", pts: [[47.37452, 8.5392], [47.37456, 8.53692], [47.37277, 8.53506], [47.3727, 8.53448]], w: 26, since: 1905, name: "Uraniastrasse" },
    { k: "park", c: [47.35612, 8.53513], rx: 20, ry: 75, rot: 14, since: 1931, name: "Sukkulenten-Sammlung Zürich" },
    { k: "park", c: [47.39813, 8.54461], rx: 140, ry: 245, rot: 26, since: 1986, name: "Irchelpark" },
    { k: "park", c: [47.41211, 8.54023], rx: 29, ry: 63, rot: 150, since: 2002, name: "MFO-Park" },
    { k: "park", c: [47.36578, 8.54618], rx: 54, ry: 91, rot: 137, plaza: 1, since: 2014, name: "Sechseläutenplatz" }] },
  'Geneva': { src: 'wd', items: [
    { k: "park", c: [46.20623, 6.16701], rx: 195, ry: 327, rot: 133, since: 1700, name: "Parc de La Grange" },
    { k: "park", c: [46.22598, 6.14656], rx: 125, ry: 281, rot: 11, since: 1817, name: "Geneva Botanic Garden" },
    { k: "park", c: [46.2089, 6.11853], rx: 75, ry: 99, rot: 113, since: 2015, name: "Parc Gustave et Léonard Hentsch" }] },
  'Naples': { src: 'wd', items: [
    { k: "park", c: [40.8762, 14.25443], rx: 451, ry: 748, rot: 3, since: 1743, name: "Capodimonte park" },
    { k: "park", c: [40.86224, 14.26255], rx: 176, ry: 177, rot: 148, since: 1807, name: "Botanical Garden of Naples" },
    { k: "park", c: [40.8358, 14.24858], rx: 78, ry: 96, rot: 59, plaza: 1, since: 1846, name: "piazza del Plebiscito" },
    { k: "park", c: [40.85238, 14.26975], rx: 91, ry: 219, rot: 83, plaza: 1, since: 1866, name: "piazza Garibaldi" },
    { k: "park", c: [40.87526, 14.23866], rx: 38, ry: 84, rot: 107, since: 2008, name: "parco di Via Nicolardi" }] },
  'Turin': { src: 'wd', items: [
    { k: "park", c: [45.0548, 7.68656], rx: 39, ry: 71, rot: 114, since: 1729, name: "Orto Botanico dell'Università di Torino" },
    { k: "park", c: [45.0529, 7.68589], rx: 178, ry: 645, rot: 21, since: 1856, name: "Parco del Valentino" },
    { k: "park", c: [45.08959, 7.63544], rx: 292, ry: 501, rot: 73, since: 1934, name: "Parco Pellerina" },
    { k: "park", c: [45.08976, 7.66651], rx: 96, ry: 239, rot: 99, since: 1995, name: "Parco Dora" }] },
  'Genoa': { src: 'wd', items: [
    { k: "blvd", pts: [[44.41144, 8.93156], [44.41071, 8.93465]], w: 26, since: 1700, name: "via Giuseppe Garibaldi" },
    { k: "park", c: [44.40709, 8.93266], rx: 36, ry: 47, rot: 135, plaza: 1, since: 1700, name: "piazza Matteotti" },
    { k: "park", c: [44.41612, 8.92707], rx: 50, ry: 73, rot: 54, since: 1803, name: "University of Genoa Botanic Garden" }] },
  'Florence': { src: 'wd', items: [
    { k: "park", c: [43.77882, 11.26153], rx: 71, ry: 112, rot: 129, since: 1700, name: "Botanical Garden of Florence" },
    { k: "park", c: [43.77738, 11.24176], rx: 50, ry: 99, rot: 140, since: 1700, name: "Giardino Corsini" },
    { k: "park", c: [43.76872, 11.24417], rx: 34, ry: 70, rot: 25, plaza: 1, since: 1700, name: "Piazza del Carmine" },
    { k: "park", c: [43.77072, 11.27093], rx: 51, ry: 66, rot: 100, plaza: 1, since: 1865, name: "Piazza Cesare Beccaria" },
    { k: "park", c: [43.76284, 11.26501], rx: 36, ry: 80, rot: 102, plaza: 1, since: 1869, name: "piazzale Michelangelo" },
    { k: "park", c: [43.76393, 11.25707], rx: 109, ry: 115, rot: 13, since: 2005, name: "Giardino Bardini" }] },
  'Palermo': { src: 'wd', items: [
    { k: "park", c: [38.1115, 13.37388], rx: 108, ry: 250, rot: 153, since: 1789, name: "Orto botanico di Palermo" },
    { k: "park", c: [38.1618, 13.34], rx: 462, ry: 1305, rot: 151, since: 1799, name: "Parco della Favorita" },
    { k: "park", c: [38.11013, 13.36665], rx: 81, ry: 93, rot: 151, plaza: 1, since: 1886, name: "Piazza Giulio Cesare" },
    { k: "park", c: [38.11876, 13.36296], rx: 29, ry: 35, rot: 158, plaza: 1, since: 1906, name: "Piazza San Domenico, Palermo" },
    { k: "blvd", pts: [[38.111, 13.36635], [38.12587, 13.35812]], w: 26, since: 1936, name: "Via Roma" },
    { k: "park", c: [38.12999, 13.3275], rx: 142, ry: 166, rot: 141, since: 2010, name: "Parco Uditore" }] },
  'Seville': { src: 'wd', items: [
    { k: "blvd", pts: [[37.38117, -5.9889], [37.38212, -5.99308], [37.38246, -5.99304], [37.38143, -5.98916], [37.38117, -5.9889]], w: 26, since: 1759, name: "Calle San Fernando" },
    { k: "park", c: [37.37149, -5.99009], rx: 71, ry: 267, rot: 154, since: 1825, name: "Las Delicias' Gardens" },
    { k: "park", c: [37.38862, -5.99554], rx: 51, ry: 84, rot: 85, plaza: 1, since: 1856, name: "Plaza Nueva" },
    { k: "park", c: [37.37424, -5.98832], rx: 193, ry: 450, rot: 153, since: 1914, name: "Parque de María Luisa" },
    { k: "blvd", pts: [[37.38507, -5.99402], [37.38288, -5.99338], [37.38801, -5.99418], [37.38832, -5.99463], [37.38507, -5.99402]], w: 26, since: 1915, name: "Avenida de la Constitución" },
    { k: "park", c: [37.37726, -5.98644], rx: 80, ry: 113, rot: 154, plaza: 1, since: 1928, name: "Plaza de España" },
    { k: "park", c: [37.38125, -5.94753], rx: 204, ry: 448, rot: 61, since: 1987, name: "Parque Amate" },
    { k: "park", c: [37.41826, -5.99548], rx: 590, ry: 625, rot: 50, since: 1993, name: "Alamillo Park" }] },
  'Valencia': { src: 'wd', items: [
    { k: "park", c: [39.47694, -0.3867], rx: 88, ry: 152, rot: 177, since: 1802, name: "Jardín Botánico de la Universidad de Valencia" },
    { k: "blvd", pts: [[39.46569, -0.35193], [39.45996, -0.33284]], w: 26, since: 1802, name: "Avinguda del Port" },
    { k: "park", c: [39.47268, -0.36942], rx: 49, ry: 57, rot: 15, since: 1817, name: "Jardins de la Glorieta" },
    { k: "park", c: [39.472, -0.37057], rx: 27, ry: 66, rot: 13, since: 1850, name: "El Parterre" },
    { k: "park", c: [39.47358, -0.3766], rx: 18, ry: 18, rot: 87, plaza: 1, since: 1900, name: "Plaça Redona" },
    { k: "park", c: [39.49318, -0.36534], rx: 98, ry: 142, rot: 134, since: 2000, name: "Parc d'Orriols" },
    { k: "park", c: [39.4871, -0.3819], rx: 119, ry: 153, rot: 90, since: 2001, name: "Parc de Marxalenes" }] },
  'Bilbao': { src: 'wd', items: [
    { k: "park", c: [43.26584, -2.94112], rx: 108, ry: 245, rot: 106, since: 1907, name: "Doña Casilda Iturrizar park" },
    { k: "park", c: [43.2542, -2.90484], rx: 149, ry: 227, rot: 49, since: 1988, name: "Parque Europa, Bilbao" },
    { k: "park", c: [43.2625, -2.91955], rx: 225, ry: 231, rot: 162, since: 1990, name: "Parque Etxebarria" },
    { k: "park", c: [43.25472, -2.9419], rx: 37, ry: 131, rot: 92, since: 1998, name: "Parque de Ametzola" },
    { k: "park", c: [43.26075, -2.9371], rx: 25, ry: 51, rot: 16, plaza: 1, since: 2008, name: "Plaza Bizkaia (Bilbao)" }] },
  'Porto': { src: 'wd', items: [
    { k: "blvd", pts: [[41.1462, -8.6071], [41.1525, -8.6048], [41.1604, -8.6044]], w: 26, since: 1784, name: "Rua de Santa Catarina", ca: 1 },
    { k: "blvd", pts: [[41.1245, -8.6339], [41.1251, -8.6314]], w: 34, tree: 1, since: 1916, name: "Avenida dos Aliados", ca: 1 },
    { k: "park", c: [41.15892, -8.58857], rx: 108, ry: 153, rot: 156, since: 1979, name: "Parque de São Roque" },
    { k: "park", c: [41.15435, -8.56872], rx: 138, ry: 452, rot: 45, since: 2010, name: "Parque Oriental da Cidade do Porto" }] },
  'Gothenburg': { src: 'wd', items: [
    { k: "park", c: [57.7053, 11.97511], rx: 109, ry: 230, rot: 30, since: 1842, name: "Trädgårdsföreningen" },
    { k: "park", c: [57.68641, 11.94179], rx: 560, ry: 701, rot: 22, since: 1874, name: "Slottsskogen" },
    { k: "park", c: [57.69932, 11.96971], rx: 19, ry: 40, rot: 142, plaza: 1, since: 1882, name: "Vasaplatsen" },
    { k: "park", c: [57.68035, 11.95324], rx: 155, ry: 314, rot: 167, since: 1923, name: "Gothenburg Botanical Garden" },
    { k: "park", c: [57.6971, 11.97971], rx: 25, ry: 34, rot: 142, plaza: 1, since: 1923, name: "Götaplatsen" },
    { k: "park", c: [57.69279, 11.95894], rx: 15, ry: 17, rot: 119, plaza: 1, since: 1974, name: "Albotorget" }] },
  'Reykjavik': { src: 'wd', items: [
    { k: "park", c: [64.1472, -21.9397], rx: 34, ry: 45, rot: 109, plaza: 1, since: 1786, name: "Austurvöllur", ca: 1 },
    { k: "blvd", pts: [[64.14321, -21.91653], [64.14647, -21.93289]], w: 26, since: 1885, name: "Laugavegur" },
    { k: "park", c: [64.1413, -21.9418], rx: 148, ry: 220, rot: 135, since: 1924, name: "Hljómskálagarður", ca: 1 },
    { k: "park", c: [64.14083, -21.86954], rx: 102, ry: 166, rot: 145, since: 1961, name: "Reykjavík Botanic Garden" }] },
  'Nizhny Novgorod': { src: 'wd', items: [
    { k: "blvd", pts: [[56.3154, 43.9929], [56.326, 44.0047]], w: 26, since: 1700, name: "Bolshaya Pokrovskaya Street" },
    { k: "blvd", pts: [[56.3289, 44.0081], [56.3275, 44.0068], [56.3269, 44.0058]], w: 26, since: 1700, name: "Minin and Pozharsky Square" },
    { k: "blvd", pts: [[56.33027, 44.02335], [56.3298, 44.00939]], w: 26, since: 1841, name: "Георгиевский съезд" }] },
  'Kazan': { src: 'wd', items: [
    { k: "blvd", pts: [[55.78128, 49.1368], [55.78331, 49.14839]], w: 26, since: 1838, name: "Kalinina Street" },
    { k: "park", c: [55.79385, 49.12316], rx: 95, ry: 95, rot: 103, since: 1891, name: "Leninsky Garden" },
    { k: "park", c: [55.79981, 49.12937], rx: 42, ry: 74, rot: 123, since: 1896, name: "Fuchs garden" },
    { k: "park", c: [55.82965, 49.10766], rx: 194, ry: 217, rot: 0, since: 1970, name: "Park Pobedy" },
    { k: "park", c: [55.78341, 49.12359], rx: 89, ry: 183, rot: 132, since: 2005, name: "Millenium Park" }] },
  'Volgograd': { src: 'wd', items: [
    { k: "park", c: [48.71648, 44.5304], rx: 24, ry: 43, rot: 31, plaza: 1, since: 1905, name: "Lenin Square" },
    { k: "park", c: [48.70784, 44.51584], rx: 74, ry: 106, rot: 147, plaza: 1, since: 1945, name: "Square of the Fallen Fighters" },
    { k: "blvd", pts: [[48.714, 44.52378], [48.71071, 44.51823]], w: 26, since: 1945, name: "Mira Street" }] },
  'Murmansk': { src: 'wd', items: [
    { k: "blvd", pts: [[68.9503, 33.0905], [68.9556, 33.0741], [68.9597, 33.0718], [68.9699, 33.0749], [68.977, 33.0976]], w: 34, tree: 1, since: 1916, name: "Lenin Avenue", ca: 1 },
    { k: "park", c: [68.9707, 33.075], rx: 35, ry: 47, rot: 49, plaza: 1, since: 1935, name: "Five Corners Square", ca: 1 }] },
  'Arkhangelsk': { src: 'wd', items: [
    { k: "blvd", pts: [[64.5312, 40.5333], [64.5403, 40.5146], [64.5601, 40.5252], [64.565, 40.5365]], w: 34, tree: 1, since: 1700, name: "Troitsky Avenue" },
    { k: "blvd", pts: [[64.5495, 40.5147], [64.5377, 40.5094], [64.5308, 40.5325]], w: 26, since: 1700, name: "Northern Dvina Embankment", ca: 1 }] },
  'Odesa': { src: 'wd', items: [
    { k: "park", c: [46.48235, 30.70457], rx: 271, ry: 313, rot: 7, since: 1810, name: "Diukivskyi Park" },
    { k: "blvd", pts: [[46.48708, 30.7251], [46.48329, 30.73001]], w: 26, since: 1810, name: "Pavla Zelenoho Street" },
    { k: "blvd", pts: [[46.48462, 30.74648], [46.48302, 30.74551], [46.4809, 30.74476]], w: 26, since: 1820, name: "Polskyi Descent" },
    { k: "blvd", pts: [[46.49437, 30.72133], [46.48846, 30.72], [46.47741, 30.73167]], w: 26, since: 1821, name: "Novoselskoho Street" },
    { k: "blvd", pts: [[46.48541, 30.73276], [46.49541, 30.72005]], w: 26, since: 1824, name: "Pastera Street" },
    { k: "blvd", pts: [[46.46943, 30.7409], [46.48573, 30.74335]], w: 26, since: 1827, name: "Italiiska Street" },
    { k: "park", c: [46.48598, 30.7437], rx: 20, ry: 36, rot: 52, plaza: 1, since: 1836, name: "Birzhova Square" },
    { k: "park", c: [46.44508, 30.76222], rx: 137, ry: 189, rot: 66, since: 1842, name: "Odesa Botanical Gardens" },
    { k: "park", c: [46.47918, 30.75558], rx: 359, ry: 488, rot: 118, since: 1875, name: "Shevchenko Park" }] },
  'Kharkiv': { src: 'wd', items: [
    { k: "park", c: [50.00139, 36.23101], rx: 252, ry: 306, rot: 71, since: 1804, name: "Taras Shevchenko Garden" },
    { k: "park", c: [50.00015, 36.22486], rx: 106, ry: 163, rot: 120, since: 1804, name: "Botanical Garden Kharkiv" },
    { k: "park", c: [49.97948, 36.26783], rx: 109, ry: 139, rot: 9, since: 1924, name: "Fantasy Park" },
    { k: "park", c: [50.00518, 36.23093], rx: 89, ry: 261, rot: 102, plaza: 1, since: 1926, name: "Freedom Square" },
    { k: "park", c: [50.00863, 36.25039], rx: 161, ry: 214, rot: 105, since: 1970, name: "Molodizhnyi Park, Kharkiv" }] },
  'Minsk': { src: 'wd', items: [
    { k: "park", c: [53.90311, 27.57332], rx: 243, ry: 316, rot: 147, since: 1805, name: "Gorky Park" },
    { k: "park", c: [53.91429, 27.61314], rx: 432, ry: 663, rot: 145, since: 1932, name: "Central Botanical Garden, Minsk" },
    { k: "park", c: [53.90662, 27.56706], rx: 153, ry: 216, rot: 51, since: 1950, name: "Yanka Kupala Park" },
    { k: "park", c: [53.90281, 27.56129], rx: 81, ry: 116, rot: 142, plaza: 1, since: 1961, name: "October Square" },
    { k: "park", c: [53.89559, 27.54709], rx: 65, ry: 147, rot: 61, plaza: 1, since: 2002, name: "Independence Square, Minsk" },
    { k: "park", c: [53.92843, 27.51846], rx: 42, ry: 42, rot: 88, plaza: 1, since: 2013, name: "State Flag Square" }] },
  'Riga': { src: 'wd', items: [
    { k: "park", c: [56.95147, 24.11873], rx: 109, ry: 128, rot: 156, since: 1817, name: "Vērmanes Garden" },
    { k: "park", c: [56.95644, 24.10469], rx: 145, ry: 259, rot: 150, since: 1860, name: "Kronvalda parks" },
    { k: "park", c: [56.95456, 24.11367], rx: 111, ry: 199, rot: 130, since: 1880, name: "Esplanāde" },
    { k: "park", c: [56.93868, 24.08507], rx: 307, ry: 439, rot: 17, since: 1909, name: "Uzvaras parks" },
    { k: "park", c: [56.94997, 24.05861], rx: 178, ry: 255, rot: 85, since: 1922, name: "Botanical Garden of the University of Latvia" },
    { k: "park", c: [56.93201, 24.08552], rx: 142, ry: 157, rot: 128, since: 1927, name: "Arkādijas Garden Park" }] },
  'Vilnius': { src: 'wd', items: [
    { k: "blvd", pts: [[54.6904, 25.2599], [54.686, 25.2861]], w: 34, tree: 1, since: 1836, name: "Gediminas Avenue" },
    { k: "park", c: [54.6837, 25.2965], rx: 125, ry: 171, rot: 118, since: 1850, name: "Bernardine Garden", ca: 1 }] },
  'Tallinn': { src: 'wd', items: [
    { k: "park", c: [59.4374, 24.7453], rx: 38, ry: 47, rot: 82, plaza: 1, since: 1700, name: "Town Hall Square" },
    { k: "park", c: [59.4401, 24.7946], rx: 277, ry: 448, rot: 75, since: 1718, name: "Kadriorg Park" },
    { k: "park", c: [59.4337, 24.7441], rx: 48, ry: 57, rot: 0, plaza: 1, since: 1910, name: "Freedom Square", ca: 1 }] },
  'Bucharest': { src: 'wd', items: [
    { k: "blvd", pts: [[44.45348, 26.08535], [44.44017, 26.09725], [44.42986, 26.09675]], w: 26, since: 1700, name: "Calea Victoriei" },
    { k: "park", c: [44.43709, 26.09054], rx: 158, ry: 315, rot: 157, since: 1854, name: "Cișmigiu Gardens" },
    { k: "park", c: [44.43764, 26.06356], rx: 200, ry: 303, rot: 66, since: 1860, name: "Bucharest Botanical Garden" },
    { k: "park", c: [44.48063, 26.08376], rx: 273, ry: 600, rot: 163, since: 1936, name: "Herăstrău Park" },
    { k: "park", c: [44.42737, 26.10258], rx: 154, ry: 208, rot: 2, plaza: 1, since: 1960, name: "Piața Unirii" },
    { k: "park", c: [44.39934, 26.13312], rx: 688, ry: 783, rot: 110, since: 2016, name: "Văcărești Nature Park" },
    { k: "park", c: [44.43165, 26.03973], rx: 51, ry: 448, rot: 91, since: 2022, name: "Parcul Liniei" }] },
  'Sofia': { src: 'wd', items: [
    { k: "park", c: [42.69523, 23.32552], rx: 59, ry: 134, rot: 39, since: 1878, name: "City Garden" },
    { k: "blvd", pts: [[42.6747, 23.309], [42.6791, 23.3107], [42.6864, 23.3181]], w: 34, tree: 1, since: 1880, name: "Vitosha Boulevard", ca: 1 },
    { k: "park", c: [42.69442, 23.33851], rx: 75, ry: 91, rot: 105, since: 1891, name: "Doctors' Garden" }] },
  'Belgrade': { src: 'wd', items: [
    { k: "park", c: [44.81573, 20.47333], rx: 101, ry: 151, rot: 177, since: 1874, name: "Jevremovac botanic garden" },
    { k: "park", c: [44.8048, 20.46376], rx: 85, ry: 101, rot: 44, since: 1931, name: "Manjež" },
    { k: "park", c: [44.81664, 20.45502], rx: 26, ry: 46, rot: 150, since: 1936, name: "Park Proleće" },
    { k: "park", c: [44.8104, 20.46446], rx: 80, ry: 93, rot: 148, since: 1944, name: "Pioneers Park, Belgrade" },
    { k: "park", c: [44.80912, 20.47071], rx: 109, ry: 194, rot: 140, since: 1954, name: "Tašmajdan Park" },
    { k: "park", c: [44.81991, 20.43705], rx: 134, ry: 232, rot: 33, since: 1961, name: "Park of Friendship" }] },
  'Athens': { src: 'wd', items: [
    { k: "park", c: [37.97353, 23.73798], rx: 213, ry: 216, rot: 12, since: 1838, name: "National Garden of Athens" },
    { k: "park", c: [37.98397, 23.72806], rx: 24, ry: 38, rot: 100, plaza: 1, since: 1846, name: "Omonoia Square" },
    { k: "park", c: [37.98176, 23.72812], rx: 41, ry: 58, rot: 101, plaza: 1, since: 1874, name: "Kotzia Square" },
    { k: "park", c: [37.99305, 23.73696], rx: 217, ry: 354, rot: 78, since: 1934, name: "Pedion tou Areos" }] },
  'Thessaloniki': { src: 'wd', items: [
    { k: "park", c: [40.63393, 22.93808], rx: 40, ry: 56, rot: 35, plaza: 1, since: 1867, name: "Eleftherias Square" },
    { k: "park", c: [40.6323, 22.9409], rx: 43, ry: 56, rot: 37, plaza: 1, since: 1920, name: "Aristotelous Square (Hébrard plan)" },
    { k: "park", c: [40.66029, 22.93866], rx: 271, ry: 397, rot: 10, since: 2025, name: "Pavlos Melas Metropolitan Park" }] },
  'Ankara': { src: 'wd', items: [
    { k: "park", c: [39.90189, 32.86011], rx: 56, ry: 67, rot: 80, since: 1958, name: "Kuğulu Park" },
    { k: "park", c: [39.92794, 32.85653], rx: 95, ry: 103, rot: 79, since: 1981, name: "Abdi İpekçi Park" },
    { k: "park", c: [39.96642, 32.87985], rx: 379, ry: 499, rot: 121, since: 1985, name: "Altınpark" },
    { k: "park", c: [39.90758, 32.84962], rx: 186, ry: 190, rot: 98, since: 1986, name: "Meclis Park" },
    { k: "park", c: [39.88799, 32.85172], rx: 93, ry: 220, rot: 130, since: 1991, name: "Orange Blossom Park" },
    { k: "park", c: [39.885, 32.84529], rx: 211, ry: 877, rot: 168, since: 1994, name: "Dikmen Valley" }] },
  'Izmir': { src: 'wd', items: [
    { k: "park", c: [38.43607, 27.13918], rx: 62, ry: 506, rot: 31, since: 1850, name: "Kordon" },
    { k: "park", c: [38.42897, 27.13433], rx: 45, ry: 50, rot: 128, plaza: 1, since: 1932, name: "Cumhuriyet Square" },
    { k: "park", c: [38.42788, 27.1452], rx: 342, ry: 395, rot: 10, since: 1936, name: "Kültürpark" },
    { k: "park", c: [38.43566, 27.13958], rx: 39, ry: 52, rot: 42, plaza: 1, since: 2000, name: "Gündoğdu Square" },
    { k: "park", c: [38.39643, 27.18944], rx: 76, ry: 432, rot: 41, since: 2003, name: "Buca Yedigöller" },
    { k: "park", c: [38.4081, 27.10631], rx: 75, ry: 254, rot: 74, plaza: 1, since: 2019, name: "15 July Democracy Martyrs Square" }] },
  'Tbilisi': { src: 'wd', items: [
    { k: "park", c: [41.68539, 44.80278], rx: 264, ry: 600, rot: 76, since: 1700, name: "National Botanical Garden of Georgia" },
    { k: "park", c: [41.72185, 44.78638], rx: 105, ry: 124, rot: 150, since: 1835, name: "Mushthaid Garden" },
    { k: "park", c: [41.70879, 44.74861], rx: 267, ry: 433, rot: 83, since: 1946, name: "Vake Park" },
    { k: "park", c: [41.69313, 44.81009], rx: 105, ry: 212, rot: 159, since: 2010, name: "Rike Park" }] },
  'Baku': { src: 'wd', items: [
    { k: "park", c: [40.37094, 49.83681], rx: 62, ry: 114, rot: 72, plaza: 1, since: 1868, name: "Fountains Square, Baku" },
    { k: "park", c: [40.3716, 49.84035], rx: 47, ry: 51, rot: 70, since: 1870, name: "Khagani Garden" },
    { k: "park", c: [40.36883, 49.835], rx: 35, ry: 87, rot: 70, since: 1922, name: "Mirza Alakbar Sabir Garden" },
    { k: "park", c: [40.39262, 49.84715], rx: 128, ry: 151, rot: 161, since: 2013, name: "Dada Gorgud Park in Baku" },
    { k: "park", c: [40.37671, 49.8743], rx: 107, ry: 214, rot: 82, since: 2021, name: "Military Trophy Park" },
    { k: "park", c: [40.37622, 49.86894], rx: 89, ry: 285, rot: 82, since: 2024, name: "Victory Park (Baku)" }] },
  'Algiers': { src: 'wd', items: [
    { k: "park", c: [36.7482, 3.07571], rx: 304, ry: 321, rot: 26, since: 1832, name: "Botanical Garden of Hamma" },
    { k: "park", c: [36.78916, 3.05899], rx: 62, ry: 120, rot: 68, since: 1833, name: "Prague Garden" },
    { k: "park", c: [36.76811, 3.04669], rx: 92, ry: 137, rot: 117, since: 1936, name: "Beirut Garden" }] },
  'Tunis': { src: 'wd', items: [
    { k: "blvd", pts: [[36.7736, 10.2025], [36.752, 10.2242]], w: 34, tree: 1, since: 1855, name: "Avenue Habib Bourguiba (Avenue de la Marine)" },
    { k: "park", c: [36.8241, 10.1693], rx: 380, ry: 865, rot: 127, since: 1892, name: "Belvédère Park", ca: 1 }] },
  'Casablanca': { src: 'wd', items: [
    { k: "park", c: [33.58822, -7.62379], rx: 221, ry: 375, rot: 37, since: 1900, name: "Arab League Park of Casablanca" },
    { k: "park", c: [33.56351, -7.65707], rx: 152, ry: 341, rot: 20, since: 2020, name: "Anfa Park" },
    { k: "park", c: [33.58935, -7.64562], rx: 68, ry: 103, rot: 16, since: 2021, name: "Parc du Vélodrome" }] },
  'Fez': { src: 'wd', items: [
    { k: "blvd", pts: [[34.0626, -4.9865], [34.062, -4.9834], [34.0644, -4.9797], [34.0651, -4.9741]], w: 26, since: 1700, name: "Talaa Kebira" },
    { k: "park", c: [34.0585, -4.9878], rx: 124, ry: 171, rot: 123, since: 1700, name: "Jnan Sbil Gardens", ca: 1 }] },
  'Tehran': { src: 'wd', items: [
    { k: "blvd", pts: [[35.75214, 51.41116], [35.7375, 51.40909], [35.72721, 51.41388], [35.72082, 51.40806]], w: 26, since: 1900, name: "Valiasr Street" },
    { k: "park", c: [35.6861, 51.41014], rx: 45, ry: 45, rot: 95, plaza: 1, since: 1930, name: "Hasan Abad Square" },
    { k: "park", c: [35.73628, 51.41109], rx: 132, ry: 290, rot: 163, since: 1945, name: "Saei Park" },
    { k: "park", c: [35.68305, 51.41375], rx: 188, ry: 414, rot: 97, since: 1951, name: "City Park" },
    { k: "park", c: [35.70044, 51.40636], rx: 78, ry: 121, rot: 91, since: 1965, name: "Daneshju Park" },
    { k: "park", c: [35.71095, 51.39286], rx: 252, ry: 340, rot: 167, since: 1966, name: "Laleh Park" },
    { k: "park", c: [35.69972, 51.33752], rx: 108, ry: 198, rot: 88, plaza: 1, since: 1971, name: "Azadi Square" }] },
  'Baghdad': { src: 'wd', items: [
    { k: "blvd", pts: [[33.3411, 44.391], [33.3341, 44.3974], [33.331, 44.4018]], w: 26, since: 1916, name: "Al-Rashid Street" },
    { k: "blvd", pts: [[33.2832, 44.3772], [33.2898, 44.3835], [33.2963, 44.4111], [33.2977, 44.4148], [33.2997, 44.4178], [33.3011, 44.4191], [33.3041, 44.4204], [33.3078, 44.4208], [33.3104, 44.4201], [33.3119, 44.4195], [33.3162, 44.4166], [33.3204, 44.4131], [33.323, 44.4105], [33.327, 44.4061], [33.3008, 44.4188], [33.2899, 44.3835], [33.2832, 44.3772]], w: 26, since: 1930, name: "Abu Nuwas Street", ca: 1 }] },
  'Damascus': { src: 'wd', items: [
    { k: "blvd", pts: [[33.5088, 36.307], [33.5093, 36.3179]], w: 26, since: 1700, name: "Straight Street" },
    { k: "park", c: [33.5127, 36.298], rx: 24, ry: 29, rot: 99, plaza: 1, since: 1866, name: "Marjeh Square", ca: 1 }] },
  'Ruhr (Essen)': { src: 'wd', items: [
    { k: "blvd", pts: [[51.4576, 7.0127], [51.4531, 7.013]], w: 26, since: 1700, name: "Kettwiger Straße" },
    { k: "park", c: [51.4283, 6.9878], rx: 335, ry: 499, rot: 57, since: 1929, name: "Grugapark" }] },
  'Alexandria': { src: 'wd', items: [
    { k: 'park', c: [31.1927, 29.9037], rx: 55, ry: 108, rot: 156, plaza: 1, since: 1834, name: 'Mohamed Ali Square (Manshiyya)', ca: 1 },
    { k: 'park', c: [31.2033, 29.9475], rx: 230, ry: 470, rot: 113, since: 1860, name: 'Antoniadis Garden', ca: 1 },
    { k: 'blvd', pts: [[31.2099, 29.882], [31.2017, 29.8881], [31.2009, 29.8981], [31.2276, 29.9397]], w: 40, tree: 1, since: 1934, name: 'Corniche' },
    { k: 'park', c: [31.201, 29.8993], rx: 33, ry: 52, rot: 62, plaza: 1, since: 1938, name: 'Saad Zaghloul Square', ca: 1 }] },
  'Port-au-Prince': { src: 'wd', items: [
    { k: 'park', c: [18.5421, -72.3368], rx: 106, ry: 114, rot: 12, plaza: 1, since: 1749, name: "Champ de Mars: Place des Héros de l'Indépendance" },
    { k: 'park', c: [18.5433, -72.3384], rx: 70, ry: 72, rot: 103, plaza: 1, since: 1749, name: 'Champ de Mars: Place Toussaint Louverture' },
    { k: 'park', c: [18.5447, -72.3377], rx: 37, ry: 42, rot: 12, plaza: 1, since: 1749, name: 'Champ de Mars: Place des Martyrs', ca: 1 }] }
};
// turn a plan into scene geometry through the city's fisheye mapping
function planShapes(name, y, warp, fd, ll, Rc) {
  const P = PLANS[name]; if (!P) return null;
  const live = it => (it.since == null || y >= it.since) && (it.until == null || y < it.until);
  const R2D = Math.PI / 180, dens = (real) => { const out = []; for (let i = 0; i < real.length; i++) { out.push(real[i]); if (i + 1 < real.length) { const [a, b] = real[i], [c2, d] = real[i + 1], n = Math.ceil(Math.hypot(c2 - a, d - b) / 120); for (let t = 1; t < n; t++) out.push([a + (c2 - a) * t / n, b + (d - b) * t / n]); } } return out; };
  const toScene = real => dens(real).map(([x, yy]) => warp(x, yy));
  const sw = (real, w, min) => { let rm = 1e12; for (const [x, yy] of real) rm = Math.min(rm, Math.hypot(x, yy)); return Math.max(min, w * fd(rm)); };
  const res = { lines: [], polys: [], names: [], src: P.src };
  for (const it of P.items) { if (!live(it)) continue;
    let reals = [];
    if (it.pts) reals = [it.pts.map(([la, lo]) => ll(la, lo))];
    else if (it.k === 'ring') { const [cx, cy] = ll(...it.c), a0 = it.a0 ?? 0, a1 = it.a1 ?? 360, n = Math.ceil((a1 - a0) / 4); const pr = []; for (let i = 0; i <= n; i++) { const b = (a0 + (a1 - a0) * i / n) * R2D; pr.push([cx + Math.sin(b) * it.r, cy + Math.cos(b) * it.r]); } reals = [pr]; }
    else if (it.k === 'star') { const [cx, cy] = ll(...it.c), n = it.len * fd(Math.hypot(cx, cy)) < 230 ? Math.ceil(it.n / 2) : it.n; for (let i = 0; i < n; i++) { const b = (i / n * 360 + 15) * R2D; /* every other avenue where the map leaves no room for houses between them */ reals.push([[cx + Math.sin(b) * 40, cy + Math.cos(b) * 40], [cx + Math.sin(b) * it.len, cy + Math.cos(b) * it.len]]); } }
    if (it.k === 'park' || it.k === 'lake') { const [cx, cy] = ll(...it.c), rx = it.rx ?? it.r, ry = it.ry ?? it.r, ro = (it.rot || 0) * R2D, pr = [];
      // the metro is squeezed to fit, so landmark parks keep a readable size: at least ~a block across, at most a third of the city
      const [sx, sz] = warp(cx, cy), sc = Math.min(Rc * 0.2 / Math.max(rx, ry), Math.max(fd(Math.hypot(cx, cy)), (it.plaza ? 24 : 34) / Math.min(rx, ry)));
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; pr.push([sx + (ex * Math.cos(ro) + ey * Math.sin(ro)) * sc, sz - (-ex * Math.sin(ro) + ey * Math.cos(ro)) * sc]); }
      res.polys.push({ k: it.k, plaza: !!it.plaza, pts: it.k === 'lake' ? toScene(pr.map(([x, z]) => [cx + (x - sx) / sc, cy - (z - sz) / sc])) : pr, name: it.name }); if (it.k === 'park') res.names.push(it.name); continue; }
    const kind = it.canal ? 'canal' : it.glacis ? 'green' : it.wall ? 'wall' : it.k === 'ring' || it.k === 'star' ? 'blvd' : it.k;
    for (const real of reals) res.lines.push({ k: kind, tree: !!it.tree, pts: toScene(real), w: sw(real, it.w, kind === 'canal' ? 9.5 : kind === 'green' ? 40 : kind === 'wall' ? 30 : it.k === 'star' ? 13 : kind === 'blvd' ? 18 : 12), rw: it.w, name: it.name, ...(kind === 'wall' && it.t && it.pts ? { st: it.t, col: it.col, wet: it.wet, closed: it.closed, w: [0, 24, 54, 14, 22][it.t], vs: it.pts.map(q => [...warp(...ll(q[0], q[1])), q[2]]), gs: (it.g || []).map(q => warp(...ll(q[0], q[1]))) } : {}) });
    res.names.push(it.name); }
  if (P.grid && (P.gridSince == null || y >= P.gridSince)) { const [ax, ay] = ll(P.grid[0], P.grid[1]), [bx, by] = ll(P.grid[2], P.grid[3]); res.theta = Math.atan2(-(by - ay), bx - ax); }
  res.names = [...new Set(res.names)];
  return res;
}
// how rare woods are round the towns of a country
const WOODS = { NLD: .80, DNK: .67, BEL: .65, GBR: .635, IRL: .70, ITA: .62, ESP: .67, PRT: .63, GRC: .67, HUN: .67, UKR: .64, IND: .635, PAK: .72, BGD: .68, CHN: .635, ARG: .76, URY: .76, ZAF: .74, AUS: .64, TUR: .67, IRN: .8, IRQ: .8, SYR: .8, MAR: .72, DZA: .72, TUN: .74, HKG: .6 }, woodsOf = (cc, lat, lon) => { const l = lat === undefined ? null : landOf(cc, lat, lon); return l ? l[0] : WOODS[cc] || .57; };
// open and dry countries, first match counts: [test, how rare woods are, how dry the land is in summer]
const LANDS = [[c => c === 'ISL', .95, .10], [(c, a, o) => c === 'PER' && a > -9.5 && o > -76.2, .50, 0], [(c, a, o) => c === 'ECU' && o < -78 && o > -79.3, .79, .14], [(c, a, o) => c === 'COL' && a > 4 && a < 6.4 && o > -74.6 && o < -72.8, .72, .05], [(c, a, o) => c === 'CAN' && o < -96.5 && o > -115 && a > 48.5, .74, .16], [(c, a, o) => c === 'USA' && o < -114 && a < 35.3, .80, .44], [(c, a, o) => c === 'USA' && o < -116.4 && a < 41, .70, .36], [(c, a, o) => c === 'USA' && o < -106 && o > -118 && a < 46, .80, .48], [(c, a, o) => c === 'USA' && o < -100 && o >= -106 && a < 49, .78, .36], [(c, a, o) => c === 'USA' && o < -95.6 && o >= -100, .72, .16], [(c, a) => c === 'MEX' && a > 26.6, .87, .52], [(c, a, o) => c === 'MEX' && a > 21.5 && o < -99, .76, .42], [(c, a) => c === 'MEX' && a > 18, .64, .18],
  [(c, a, o) => c === 'ESP' && o > -6.9 && o < -.4 && a > 37.2 && a < 42.4, .74, .38], [c => c === 'ESP' || c === 'PRT', .68, .16], [(c, a, o) => c === 'TUR' && o > 29.8 && o < 42 && a > 36.9 && a < 40.6, .79, .42], [c => /^(KAZ|UZB|TKM|KGZ|TJK|AFG)$/.test(c), .84, .48], [c => c === 'IRN' || c === 'IRQ' || c === 'SYR' || c === 'JOR' || c === 'ISR' || c === 'PSE', .80, .44], [c => c === 'LBN' || c === 'CYP', .72, .28], [(c, a, o) => c === 'AZE' && o > 47.5, .84, .42], [c => c === 'ARM', .80, .32], [c => c === 'MNG', .80, .30], [(c, a, o) => c === 'CHN' && o < 105 && a > 33, .84, .48], [(c, a, o) => c === 'CHN' && a > 33.6 && a < 42.5 && o < 122, .75, .20], [c => c === 'PAK', .76, .34], [(c, a, o) => c === 'IND' && a > 21 && o < 79.5, .70, .28], [(c, a, o) => c === 'IND' && a > 12.5 && a <= 21 && o > 74 && o < 80.5, .68, .20],
  [(c, a) => /^(MAR|DZA|TUN|LBY)$/.test(c), .75, .34], [(c, a) => /^(SEN|GMB|MLI|BFA|NER|TCD|NGA|SDN|CMR|GHA|BEN|TGO|GIN|CIV|MRT|ERI|DJI|SOM)$/.test(c) && a > 9.6, .74, .40], [(c, a, o) => /^(KEN|TZA|UGA|ETH|RWA|BDI)$/.test(c) && o > 34, .69, .17], [(c, a, o) => c === 'ZAF' && o > 21 && a > -31, .82, .28], [c => c === 'ZAF', .74, .22], [c => c === 'NAM' || c === 'BWA', .80, .46], [c => /^(ZWE|ZMB|MWI|LSO|SWZ|MOZ|AGO)$/.test(c), .67, .18], [(c, a, o) => c === 'AUS' && (o < 142 || a > -30 && o < 150), .72, .34], [(c, a, o) => c === 'ARG' && o < -62.5, .80, .34], [c => c === 'CHL', .72, .22], [(c, a, o) => (c === 'PER' || c === 'BOL') && o < -64, .82, .30], [(c, a, o) => /^(UKR|RUS|MDA|ROU)$/.test(c) && a < 49.2 && o > 27 && o < 50, .74, .16], [(c, a, o) => c === 'RUS' && a < 53 && o > 44 && o < 62, .74, .20], [c => c === 'GRC', .72, .26], [(c, a) => c === 'ITA' && a < 41.6, .70, .22]];
const landOf = (cc, lat, lon) => { for (const [f, w, d] of LANDS) if (f(cc, lat, lon)) return [w, d]; return null; };
const byLat = (lat, T) => { const la = Math.abs(lat); for (let i = 0; i + 1 < T.length; i++) if (la <= T[i + 1][0]) return lerp(T[i][1], T[i + 1][1], (la - T[i][0]) / (T[i + 1][0] - T[i][0])); return T[T.length - 1][1]; }, treeLine = (lat, n) => ({ Naples: 640, Catania: 1500, Arequipa: 3000, 'Cape Town': 900, 'Las Vegas': 2000, Phoenix: 1500, Tucson: 1700, 'El Paso': 1900, Kabul: 2300, Muscat: 200, Aden: 100 })[n] || byLat(lat, [[0, 3700], [22, 3700], [36, 2500], [46, 1850], [54, 1050], [62, 780], [70, 320]]); // metres above the sea
// ---------- painted ground: meadow, ploughland with hedges, woods and dunes round the city; earth or paving under it ----------
// where olives grow, and vines
const groveLand = s => !s.desert && s.lat < 44.6 && /ITA|ESP|PRT|GRC|CYP|MLT|TUN|MAR|DZA|SYR|LBN|ISR|PSE|TUR|HRV|ALB|MNE|LBY/.test(s.cc);
const vineLand = (s, n, y) => s.desert ? 0 : /^(ITA|PRT|GEO|MDA)$/.test(s.cc) || s.cc === 'FRA' && s.lat < 49.4 || s.cc === 'ESP' && s.lat > 37 || /^(Mainz|Stuttgart|Freiburg|Heidelberg|Mannheim|Karlsruhe|Koblenz|Würzburg|Wiesbaden|Trier|Vienna|Bratislava|Budapest|Geneva|Lausanne|Zürich|Zurich)$/.test(n) ? 1 : /^(San Francisco|Sacramento|San Jose|Oakland)$/.test(n) && y > 1870 || /^(Santiago|Mendoza|Concepción|Valparaíso)$/.test(n) || n === 'Cape Town' || /^(Adelaide|Melbourne)$/.test(n) && y > 1850 ? .7 : /^(HUN|HRV|SVN|ROU|BGR|GRC|MKD|SRB)$/.test(s.cc) ? .5 : 0;
// where rice stands in the water in midsummer
const riceLand = (cc, lat, lon, y) => /^(VNM|THA|LAO|KHM|MMR|IDN|PHL|MYS|BGD|LKA|MDG|JPN|KOR|PRK|TWN|HKG|MAC)$/.test(cc) && !(cc === 'JPN' && lat > 41.5) || cc === 'CHN' && lat < 33.2 && lon > 98 || cc === 'IND' && (lon > 81.5 && lat < 27 || lat < 13.5) || cc === 'NPL' && lat < 27.2;
function groundMat(params, site, era, Rc, hills = null) { // hills: this is the ground of the slopes: woods below, meadow and rock above, snow on the high peaks
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 1, envMapIntensity: .6 }, params)), u = m.userData.u = { uNz: { value: makeNoise() }, uUrb: { value: null }, uHasU: { value: 0 }, uWet: { value: null }, uHasW: { value: 0 }, uIrr: { value: null }, uHasI: { value: 0 }, uSub: { value: 0 }, uWood: { value: built ? woodsOf(site.cc, site.lat, llOf(built.c.h)[0]) : woodsOf(site.cc) }, uPave: { value: built && built.c && built.c.n === 'Venice' ? 1.6 : era > 1 ? 0 : site.cc === 'NLD' ? .8 : ['ITA', 'BEL'].includes(site.cc) ? .62 : site.reg === 'med' ? .42 : built && built.popK > 250 && ['north', 'ortho'].includes(site.reg) ? .44 : 0 }, uS: { value: 1 }, uRc: { value: Rc }, uRb: { value: Rc }, uDry: { value: site.desert ? 1 : built ? (landOf(site.cc, site.lat, llOf(built.c.h)[0]) || [0, 0])[1] : 0 }, uDust: { value: ['south', 'africa', 'latam', 'islam'].includes(site.reg) ? 1 : 0 }, uRed: { value: site.reg === 'africa' ? 1 : site.reg === 'latam' || site.reg === 'south' ? .4 : 0 }, uCold: { value: site.lat > 58 ? 1 : 0 }, uRice: { value: built && riceLand(site.cc, site.lat, llOf(built.c.h)[0], built.y) ? 1 : 0 }, uGrove: { value: groveLand(site) ? 1 : 0 }, uVine: { value: built ? vineLand(site, built.c.n, built.y) : 0 }, uEraG: { value: era }, uHz: U.uHz, uSnow: U.uSnow, uAut: U.uAut };
  if (hills) { const line = T => byLat(site.lat, T); m.defines = { ...(m.defines || {}), HILL: 1 };
    u.uTree = { value: treeLine(site.lat, built && built.c.n) }; u.uSnl = { value: (site.desert ? 650 : site.reg === 'islam' ? 350 : 0) + line([[0, 4700], [21, 4500], [34, 3500], [40, 3200], [46, 2430], [56, 1400], [64, 1030], [72, 460]]) }; u.uForest = { value: (site.desert ? 0 : site.reg === 'islam' ? .22 : site.reg === 'med' || ['ZAF', 'CHL', 'AUS'].includes(site.cc) ? .42 : ['GBR', 'IRL', 'ISL'].includes(site.cc) ? .24 : site.lat < 24 && site.lat > -24 ? .74 : .66) * (1 - .9 * u.uDry.value) }; u.uBare = { value: site.desert ? 0 : site.reg === 'islam' ? .03 : site.lat < 24 && site.lat > -24 ? .20 : site.reg === 'med' ? .06 : .11 }; u.uRock = { value: C({ Naples: '#6f665d', Catania: '#57524e', Reykjavik: '#5b5753', Honolulu: '#6b5a4c', 'Cape Town': '#a39a8c', Yogyakarta: '#5f5a55', Managua: '#5f5a55', 'Guatemala City': '#5f5a55', Arequipa: '#8a7464' }[built && built.c.n] || (site.desert ? '#9b7f64' : site.reg === 'islam' ? '#a08a6e' : site.reg === 'med' ? '#a09684' : '#87827b')) }; }
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = (modelMatrix * vec4(position, 1.)).xyz;'); if (hills) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aAl; varying vec4 vAl; varying vec3 vHn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAl = aAl; vHn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
#ifdef HILL
 varying vec4 vAl; varying vec3 vHn; uniform float uTree, uSnl, uForest, uBare; uniform vec3 uRock; float hillN = 0.;
#endif
uniform vec3 uHz; uniform sampler2D uNz, uUrb, uIrr; uniform float uWood, uPave, uSub, uHasI, uHasU, uS, uRc, uRb, uDust, uDry, uRed, uCold, uEraG, uSnow, uAut, uRice, uGrove, uVine; uniform sampler2D uWet; uniform float uHasW; float fldN = 0.; varying vec3 vGw; float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tH(vec2 p){ vec4 t = textureLod(uNz, (mod(p * vec2(37., 113.) + p.yx * vec2(59., 23.), 256.) + .5) / 256., 0.); return fract(t.r * 7.137 + t.g * 13.71 + t.b * 3.3); } // the same on every machine, and in fieldAt() below
#ifdef HILL
 vec4 hA = vec4(.5), hB = vec4(.5); float hRo = 0.; // the noise wrapped round the slope: from above on level ground, from the side on a wall; v stretches it up or along
 vec4 hT(vec3 q, vec3 n, float s, float v){ float a = smoothstep(.34, .66, abs(n.z) / (abs(n.x) + abs(n.z) + .0001)); return mix(mix(texture2D(uNz, vec2(q.z, q.y * v) * s), texture2D(uNz, vec2(q.x, q.y * v) * s + .37), a), texture2D(uNz, q.xz * s), smoothstep(.66, .86, n.y)); }
#endif`).replace('#include <color_fragment>', `#include <color_fragment>
#ifdef HILL
 if (uHasW > .5) { vec2 wv = (vGw.xz + uS) / (2. * uS), we = min(wv, 1. - wv); if (min(we.x, we.y) > .008 && texture2D(uWet, vec2(wv.x, 1. - wv.y)).g < .5) discard; } // the slope ends where the water begins
#endif
{ vec2 p = vGw.xz; vec4 n1 = texture2D(uNz, p * .00031), n2 = texture2D(uNz, p * .0021 + .3), n3 = (texture2D(uNz, p * .019 + .6) + texture2D(uNz, mat2(.8, -.6, .6, .8) * p * .0127)) * .5, n4 = (texture2D(uNz, p * .17) + texture2D(uNz, mat2(.6, .8, -.8, .6) * p * .113)) * .5; float d = length(p), dist = length(cameraPosition - vGw); n4 = mix(n4, vec4(.5), smoothstep(220., 900., dist)); n3 = mix(n3, vec4(.5), smoothstep(1800., 5200., dist)); n3 = (n3 - .5) * 1.35 + .5; n4 = (n4 - .5) * 1.35 + .5;
  float irr = 0.; if (uHasI > .5) { vec2 iv = (p + uS) / (2. * uS); irr = smoothstep(.30, .72, texture2D(uIrr, clamp(iv, 0., 1.)).r + (n2.g - .5) * .5) * step(0., min(iv.x, min(iv.y, min(1. - iv.x, 1. - iv.y)))); } float dry = uDry * (1. - irr);
  vec3 b = mix(diffuseColor.rgb, vec3(.225, .300, .095), irr); b *= .74 + .5 * n1.r; b *= .84 + .32 * n2.g; b *= .88 + .24 * n3.r; b *= .90 + .2 * n4.a;
  float urb = 0., park = 0., plz = 0., kerb = 0.; if (uHasU > .5) { vec2 uv = (p + uS) / (2. * uS); if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec4 t = texture2D(uUrb, uv); urb = t.r * (1. - smoothstep(uRc * 1.0, uRc * 1.28, d)); plz = smoothstep(.28, .42, t.g) * (1. - smoothstep(.62, .80, t.g)); park = smoothstep(.62, .82, t.g); kerb = smoothstep(.06, .16, t.g) * (1. - smoothstep(.24, .36, t.g)); } }
  // fields: strips of differing crops in blocks that turn with the lie of the land
  float country = smoothstep(uRc * 1.02, uRc * 1.25, d + (n2.r - .5) * uRc * .4) * (1. - urb) * (1. - park);
#ifdef HILL
  country *= 1. - smoothstep(.006, .045, 1. - abs(normalize(vHn).y)); // no ploughed fields on a steep slope
#endif
  if (country > .01) { vec2 bl = floor(p / 420. + (n1.rg - .5) * 1.1); float a = tH(bl) * 3.14159; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 q = R * p; float fw = uRice > .5 ? (uEraG < 2.5 ? 26. : 36.) : uEraG < 1.5 ? 46. : uEraG < 2.5 ? 70. : 115.; vec2 sz = vec2(fw, fw * (1.4 + tH(bl + 7.))); vec2 f = q / sz, id = floor(f), fr = fract(f); float h = tH(id + bl * 13.), h2 = tH(id * vec2(3., 5.) + bl);
    vec3 crop = h < .22 ? vec3(.50, .42, .16) : h < .42 ? vec3(.26, .36, .11) : h < .58 ? vec3(.36, .27, .15) : h < .8 ? vec3(.33, .42, .15) : vec3(.56, .49, .24); crop = mix(crop, vec3(.62, .50, .30) * (.8 + .4 * h), dry * .75); crop = mix(crop, vec3(.24, .33, .17), uCold * .4); float flo = 0.; if (uRice > .5) { flo = step(h, .27); crop = flo > .5 ? vec3(.105, .150, .165) : h < .76 ? vec3(.175, .335, .070) * (.80 + .42 * h2) : vec3(.40, .41, .13); }
    float grove = uGrove * step(.60, h) * step(h, .86) * (1. - smoothstep(900., 2600., dist)); if (grove > .01) { vec2 gq = q / 7.4, gi = floor(gq), gf = fract(gq) - .5 + (vec2(tH(gi), tH(gi + 9.)) - .5) * .22; float gl = length(gf); crop = mix(vec3(.47, .37, .22), crop, .25); crop = mix(crop, vec3(.115, .150, .070) * (.75 + .5 * gH(gi + 3.)), (1. - smoothstep(.24, .33, gl)) * grove); crop *= 1. - .34 * (1. - smoothstep(.20, .36, length(gf - vec2(.16, .12)))) * smoothstep(.22, .30, gl) * grove; } // olives in their rows
    float vine = step(.22, h) * step(h, .22 + .15 * uVine) * step(.001, uVine); if (vine > .5) { float vr = abs(fract(q.x / 2.3) - .5), vw = fwidth(q.x) / 2.3, vl = mix(1. - smoothstep(.13, .24, vr + (n4.g - .5) * .10), .37, smoothstep(.35, 1.1, vw)); crop = mix(vec3(.37, .285, .175) * (.86 + .28 * n3.g), vec3(.125, .205, .050) * (.72 + .56 * n4.r), vl); } // vines on their wires
    crop *= mix(.86 + .28 * n3.r, 1., flo); float fur = sin(q.x * (.9 + h2)) * .5 + .5; float nd = 1. - smoothstep(36., 230., dist); crop *= 1. - .16 * fur * (1. - smoothstep(300., 1200., dist)) * (1. - .7 * nd) * (1. - flo) * (1. - vine);
    if (flo > .5) { vec2 sd = fract(q / vec2(.74, .42)) - .5; float gn = step(.34, h2); crop = mix(crop, vec3(.21, .36, .085), gn * mix(.26, (1. - smoothstep(.12, .27, length(sd))) * .85, 1. - smoothstep(12., 46., dist))); }
    else if (nd > .01 && vine < .5) { float rw = q.x * 8.2, rf = 1. - smoothstep(.5, 1.7, fwidth(rw)); vec4 t1 = texture2D(uNz, q * vec2(.61, .23)), t2 = texture2D(uNz, q.yx * .41 + .2), t3 = texture2D(uNz, q * 1.37 + .4); float rs = mix(.5, sin(rw) * .5 + .5, rf); crop *= mix(1., (.62 + .52 * smoothstep(.22, .78, rs * .46 + t1.a * .54)) * (.72 + .56 * t2.g) * (.82 + .36 * t3.r), nd); crop = mix(crop, crop * vec3(1.16, 1.02, .70), nd * smoothstep(.5, .75, t2.b) * .5); } // close by: rows of stalks and clods of earth
    vec2 ed = min(fr, 1. - fr) * sz; float pf = max(fwidth(q.x), fwidth(q.y)) * 1.1, hedge = uRice > .5 ? (1. - smoothstep(.45, .95 + pf, min(ed.x, ed.y) + (n4.r - .5) * .5)) * min(1., 1.3 / (pf + .01)) : (1. - smoothstep(1.6, 3.4 + pf, min(ed.x, ed.y) + (n4.r - .5) * 2.)) * min(1., 3.4 / (pf + .01)); crop = mix(crop, uRice > .5 ? vec3(.235, .245, .095) : mix(vec3(.10, .17, .06), vec3(.42, .34, .20), dry), hedge * .8); flo *= 1. - hedge;
    float farm = mix(smoothstep(.40, .52, n1.g + (n2.b - .4) * .2) * (1. - .75 * dry) * (1. - .5 * uCold), 1., max(irr, uRice * smoothstep(.22, .34, n1.g + (n2.b - .4) * .2))); fldN = flo * farm * country; crop = mix(crop, crop * vec3(.62, 1.04, .55), irr * step(.35, h2)); vec3 past = b * (.80 + .34 * h2) * mix(vec3(1.), vec3(1.10, 1.02, .80), h); past = mix(past, vec3(.10, .17, .06), hedge * .62 * step(.22, gH(id.yx + bl))); b = mix(b, past, country * (1. - dry) * (1. - farm) * .9); b = mix(b, crop, farm * country);
    float wood = smoothstep(uWood, uWood + .09, n1.r + (n2.g - .5) * .30) * (1. - dry); vec3 wc = mix(vec3(.055, .125, .045), vec3(.12, .21, .075), smoothstep(.35, .75, n4.g)) * (.75 + .5 * n3.g); { float nw = 1. - smoothstep(70., 200., dist); vec4 l1 = texture2D(uNz, p * .53), l2 = texture2D(uNz, p * 1.71 + .3); wc = mix(wc, mix(vec3(.175, .120, .062), vec3(.085, .135, .040), smoothstep(.40, .62, n4.b * .6 + l1.g * .4)) * (.60 + .5 * l1.a + .35 * l2.g), nw * .85); } /* leaves on the floor of the wood */ b = mix(b, wc, wood * country * .95); fldN *= 1. - wood;
    float dune = sin(p.x * .021 + p.y * .034 + n2.r * 9.) * .5 + .5; b *= mix(1., .86 + .24 * dune, dry * country); }
  { float ng = (1. - smoothstep(26., 210., dist)) * (1. - urb * .8) * (1. - .55 * dry) * (1. - .94 * fldN); if (ng > .01) { vec4 a1 = ((texture2D(uNz, p * .29) + texture2D(uNz, mat2(.8, -.6, .6, .8) * p * .223 + .37)) * .5 - .5) * 1.45 + .5, a2 = texture2D(uNz, mat2(.6, .8, -.8, .6) * p * .97), a3 = texture2D(uNz, p * 2.6); ng *= mix(1., .62, smoothstep(40., 120., dist)); float fg = 1. - smoothstep(12., 60., dist); b *= mix(1., (.58 + .84 * smoothstep(.20, .80, a1.g * .42 + a2.a * .58)) * mix(1., .72 + .56 * a3.g, fg), ng); b = mix(b, b * vec3(1.24, 1.05, .60), ng * smoothstep(.54, .74, a1.b) * .5); } } // close by: tufts of grass, dry stalks between them
  // the outer metropolis beyond the modelled streets: painted roofs, gardens and streets
  float core = 1. - smoothstep(uRb * .94, uRb * 1.06, d); if (urb * (1. - core) > .01) { vec2 bl = floor(p / 520. + (n1.rg - .5) * .7); float a = floor(gH(bl) * 4.) * .39 + .2; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p, sz = vec2(74., 44.), f = q / sz, fr = fract(f); vec2 e2 = min(fr, 1. - fr) * sz; float st = 1. - smoothstep(2.6, 4.2, min(e2.x, e2.y));
    vec2 lt = (fr * sz - 4.) / vec2(13.2, 18.), li = floor(lt), lf = fract(lt); float h = gH(li + floor(f) * 9.1), rf = step(.12, lf.x) * step(lf.x, .84) * step(.14 + .2 * h, lf.y) * step(lf.y, .82); vec3 roof = uDry > .5 ? mix(vec3(.62, .54, .42), vec3(.74, .68, .58), h) : uEraG < 2.5 ? mix(vec3(.30, .13, .09), vec3(.20, .19, .20), step(.6, h)) : mix(vec3(.33, .33, .35), vec3(.42, .24, .18), step(.68, h)); roof *= .75 + .5 * gH(li * 1.3 + bl); roof *= lf.y < .5 ? 1.12 : .82;
    vec3 sub = mix(b * .85, roof, rf); sub = mix(sub, vec3(.09, .15, .06), smoothstep(.60, .70, n4.g) * (1. - rf) * (1. - uDry)); sub = mix(sub, vec3(.23, .23, .235), st * .9); b = mix(b, mix(sub, mix(b * .8, roof, .42), smoothstep(1400., 3600., dist) * .8), urb * (1. - core) * (1. - park)); }
  vec3 earth = uEraG < 1.5 ? vec3(.27, .205, .13) : uEraG < 2.5 ? vec3(.205, .18, .145) : vec3(.185, .185, .175); earth *= .82 + .36 * texture2D(uNz, p * .9).a; earth = mix(earth, vec3(.55, .44, .29), uDry * .6); earth *= .72 + .34 * n3.r + .22 * n4.a; float gr = smoothstep(.44, .60, n3.g + (n2.g - .5) * .3) * (uEraG < 1.5 ? mix(.22, .82, smoothstep(.18, .85, d / max(uRb, 1.))) : mix(.07, .78, smoothstep(.40, .95, d / max(uRb, 1.)))) * (1. - uDry) * (1. - .8 * uSub * smoothstep(.2, .6, d / max(uRb, 1.))); if (uEraG > .5 || uPave > .01) { float pv = uEraG < .5 ? 0. : (1. - smoothstep(uEraG < 1.5 ? .22 : uEraG < 2.5 ? .30 : .45, uEraG < 1.5 ? .5 : uEraG < 2.5 ? .62 : .80, d / max(uRb, 1.) + (n2.g - .5) * .35)) * (1. - uDust * (uEraG < 2.5 ? .95 : .45)); pv = max(pv, min(1., uPave * 1.5) * (1. - smoothstep(uPave * .75, uPave * 1.15, d / max(uRb, 1.) + (n2.g - .5) * .30))); earth = mix(earth, mix(vec3(.335, .262, .172), vec3(.36, .215, .115), uRed) * (.80 + .4 * n3.r), uDust * (1. - uDry) * .8); vec3 pc = (uEraG < 2.5 ? vec3(.27, .245, .205) : vec3(.30, .295, .28)) * (1. - .38 * uSub * smoothstep(.18, .42, d / max(uRb, 1.))); vec2 ps = uEraG < 2.5 ? p / vec2(.46, .30) : p / 1.25; if (uEraG < 2.5) ps.x += .5 * mod(floor(ps.y), 2.); vec2 pf = abs(fract(ps) - .5), pw = fwidth(ps); float pj = max(smoothstep(.37, .47, pf.x), smoothstep(.35, .47, pf.y)) * (1. - smoothstep(.3, .9, max(pw.x, pw.y))); if (uEraG > 2.5) pj = max(smoothstep(.465, .495, pf.x), smoothstep(.465, .495, pf.y)) * (1. - smoothstep(.12, .5, max(pw.x, pw.y))); pc *= (.84 + .30 * mix(.5, gH(floor(ps)), 1. - smoothstep(.3, .9, max(pw.x, pw.y)))) * (1. - .40 * pj) * (.86 + .28 * n4.a); earth = mix(earth, pc, pv * .92); gr *= 1. - .85 * pv; } gr = smoothstep(.30, .62, gr * 1.15 + ((n4.g - .5) * .5 + (texture2D(uNz, p * .23).g - .5) * .6 + (texture2D(uNz, p * 1.3).a - .5) * .35) * smoothstep(.03, .32, gr)) * .92; earth = mix(earth, b * vec3(.50, .56, .42) * (.7 + .6 * texture2D(uNz, p * .55).a), gr);
  b = mix(b, earth, urb * core * (1. - park) * .92);
  if (plz + kerb > .01) { float g4 = texture2D(uNz, p * .9).a, g5 = texture2D(uNz, p * .31 + .2).g; vec3 pl; if (uEraG < 2.5) { pl = mix(mix(vec3(.40, .325, .215), vec3(.445, .375, .27), step(1.5, uEraG)), vec3(.42, .27, .155), uRed * .8) * (.74 + .24 * n3.r + .22 * g4 + .10 * g5); pl *= 1. - .16 * smoothstep(.55, .75, n3.b); }
    else { vec2 q = p / vec2(1.2, .8); q.x += .5 * mod(floor(q.y), 2.); vec2 f = abs(fract(q) - .5), w = fwidth(q); float fd = 1. - smoothstep(.12, .5, max(w.x, w.y)), j = max(smoothstep(.465, .492, f.x), smoothstep(.45, .488, f.y)) * fd; pl = vec3(.40, .372, .325) * (.84 + .26 * mix(.5, gH(floor(q)), fd)) * (1. - .38 * j) * (.88 + .22 * n4.a); }
    b = mix(b, pl, plz * (1. - park)); vec2 kq = p / vec2(.9, .9), kw = fwidth(kq), kf = abs(fract(kq) - .5); float kj = max(smoothstep(.45, .49, kf.x), smoothstep(.45, .49, kf.y)) * (1. - smoothstep(.15, .6, max(kw.x, kw.y))); b = mix(b, vec3(.44, .42, .37) * (.86 + .2 * g4) * (1. - .35 * kj), kerb * (1. - park) * .8 * urb); }
#ifdef HILL
  float hSn = 0.; { vec3 wn = normalize(vHn); float up = vGw.y, st = 1. - clamp(wn.y, 0., 1.), on = smoothstep(.6, 7., up) * (1. - .85 * urb * (1. - smoothstep(16., 40., up)) * (1. - smoothstep(.012, .07, st))), nr = 1. - smoothstep(500., 2200., dist); hillN = on;
    vec4 g1 = hT(vGw, wn, .0105, .30), g2 = hT(vGw, wn, .037, .42), s1 = hT(vGw, wn, .0042, 5.), fR = hT(vGw, wn, .13, .8); float far = smoothstep(500., 1900., dist); hA = mix(hT(vGw, wn, .046, 1.), mix(vec4(.5), hT(vGw.zyx * vec3(.83, 1., .91) + 37., wn.zyx, .0149, 1.) * .55 + hT(vGw, wn, .0063, 1.) * .45, .85), far); hB = hT(vGw, wn, .15, 1.); fR = mix(vec4(.5), fR, nr); /* far off the pattern grows, or it would show its repeats */
    float tl = uTree + (n2.r - .5) * 460. + (n3.g - .5) * 200., wood = smoothstep(.34, .54, uForest + (n1.b - .5) * .5 + (n2.g - .5) * .75 + (g2.r - .5) * .42 + st * .35) * (1. - smoothstep(tl - 140., tl + 80., vAl.x));
    vec3 fc = mix(vec3(.034, .080, .028), vec3(.104, .172, .056), smoothstep(.32, .70, hA.g * .55 + mix(.5, hB.g, .35 + .65 * nr) * .45)) * (.72 + .56 * g1.b); fc = mix(fc, vec3(dot(fc, vec3(.3, .6, .1))) * vec3(.80, 1.06, .74), .30 + .3 * uCold); vec3 md = mix(b, mix(vec3(.17, .215, .082), vec3(.30, .255, .125), smoothstep(.4, .7, n2.b)) * (.72 + .30 * hA.r + .26 * g2.g), .62); md = mix(md, b * (.86 + .3 * n3.g), uDry);
    float crack = 1. - .26 * (1. - smoothstep(.0, .07, abs(g1.g - .5))) - .20 * (1. - smoothstep(.0, .07, abs(g2.b - .5))); vec3 rk = uRock * (.52 + .52 * g1.r + .26 * g2.r) * (.80 + .40 * smoothstep(.3, .7, s1.b)) * crack * (.84 + .32 * fR.a); rk = mix(rk, rk * vec3(1.08, .98, .87), smoothstep(.45, .7, s1.r) * .7);
    float ro = smoothstep(.34 + uBare, .56 + uBare, vAl.z * .60 + st * .42 + (g1.b - .5) * .46 + (g2.b - .5) * .20 + smoothstep(tl - 100., tl + 900., vAl.x) * .22 + uDry * .16); hRo = ro * on;
    vec3 hc = mix(md, fc, wood); hc = mix(hc, rk, ro); hc *= 1. - .42 * max(0., vAl.y) + .20 * max(0., -vAl.y); b = mix(b, hc, on);
    float sl = uSnl + (n2.b - .5) * 520. + (g2.g - .5) * 420.; hSn = on * smoothstep(sl - 90., sl + 240., vAl.x) * (1. - .8 * smoothstep(.42, .66, st + (g1.r - .5) * .3)); }
#endif
  { float gx = clamp((b.g - max(b.r, b.b)) * 9., 0., 1.); b = mix(b, mix(vec3(dot(b, vec3(.3, .6, .1))), b, .72) * vec3(1.03, .94, .82), gx); } // grass is never pure green
  b = mix(b, b * vec3(1.22, 1.0, .62), uAut * .5 * (1. - urb)); if (uSnow > .01) { float sn = smoothstep(.16, .40, n2.g * .6 + n3.g * .5) * mix(1., .62, urb); float dk = dot(b, vec3(.3, .6, .1)); sn *= smoothstep(.02, .11, dk); b = mix(b, vec3(.78, .83, .90) * (.90 + .16 * n3.r), uSnow * sn * .95); }
#ifdef HILL
  b = mix(b, vec3(.80, .85, .92) * (.88 + .18 * n3.r), hSn);
#endif
  diffuseColor.rgb = b; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .14, fldN);').replace('#include <fog_fragment>', `#include <fog_fragment>
#ifdef USE_FOG
 gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(uHz.x, uHz.y, length(vGw.xz)) * smoothstep(160., 1500., length(cameraPosition - vGw)) * (.20 + .28 * (1. - smoothstep(.06, .95, vGw.y / uHz.z)))); // plain and feet of the far ranges fade into the same haze
#endif`); if (hills) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 wn = normalize(vHn); vec4 g1 = hT(vGw, wn, .0105, .30), g2 = hT(vGw, wn, .037, .42), w1 = hT(vGw, wn, .0060, 1.); vec2 e = mix((w1.rg - .5) * 1.0 + (hA.rb - .5) * .9 + (hB.gr - .5) * .5, (g1.rg - .5) * 1.9 + (g2.rg - .5) * 1.3, hRo); float k = hillN * (1. - smoothstep(2600., 7000., length(cameraPosition - vGw)) * .55); normal = normalize(normal + mat3(viewMatrix) * vec3(e.x, (hA.g - .5) * .5, e.y) * k); }`);
    // the shore line as smooth as the edges of the houses
    if (params.alphaMap) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'float lA = clamp((diffuseColor.a - .5) / max(fwidth(diffuseColor.a), .0005) + .5, 0., 1.); if (lA < .03) discard;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = lA;'); };
  if (params.alphaMap) m.alphaToCoverage = true; return m; }
// sea and rivers: clear and pale at the edge, deep in the middle, two sets of ripples, foam along the shore
function waterMaterial(site) {
  const m = new THREE.MeshStandardMaterial({ color: site.lat < 30 ? '#1f6d86' : '#235a74', roughness: 0.10, metalness: 0.0, envMapIntensity: 1.15, normalMap: waterNormals(), normalScale: new THREE.Vector2(0.20, 0.20) }), u = m.userData.u = { uNz: { value: makeNoise() }, uSh: { value: null }, uHas: { value: 0 }, uS: { value: 1 }, uT: U.uTime, uNightW: U.uNight, uFoam: { value: .10 }, uWarmW: { value: site.lat < 35 ? 1 : 0 }, uRw: { value: 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNz, uSh; uniform float uHas, uS, uT, uWarmW, uNightW, uFoam, uRw; varying vec3 vGw;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .30, uNightW);').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vGw.xz; vec4 a = texture2D(uNz, p * .0011 + uT * .0004), c = texture2D(uNz, p * .012 - uT * .003); float sh = 0.; if (uHas > .5) { vec2 uv = (p + uS) / (2. * uS); if (uv.x > .005 && uv.x < .995 && uv.y > .005 && uv.y < .995) sh = texture2D(uSh, uv).r; } float tw = uRw > 1. ? uHas * (1. - smoothstep(uRw * .92, uRw * 1.18, length(p))) : 0., cn = tw * smoothstep(.16, .40, sh); sh *= 1. - .72 * tw; /* between the quays the water is deep and dark, in a narrow canal green */
  vec3 deep = diffuseColor.rgb * mix(.55, .8, a.r), sha = mix(vec3(.17, .33, .31), vec3(.16, .50, .50), uWarmW); vec3 w = mix(deep, sha, smoothstep(.10, .52, sh) * .62); w *= .9 + .2 * c.r;
  float fs = sh + .06 * sin(uT * .7 + a.g * 20.) + (c.g - .5) * .16, fo = smoothstep(.41, .47, fs) * (1. - smoothstep(.50, .58, fs)); w = mix(w, vec3(.62, .70, .70), fo * uFoam * (1. - .9 * tw)); w = mix(w, vec3(.070, .118, .092) * (.75 + .6 * a.r), cn * .62); w *= mix(1., .82, smoothstep(.52, .70, sh)); diffuseColor.rgb = w; }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(vec3(dot(outgoingLight, vec3(.25, .60, .15))), outgoingLight, mix(.46, .62, uWarmW)) * mix(vec3(.94, 1.0, .97), vec3(.76, .87, .97), smoothstep(400., 3600., length(cameraPosition - vGw)));\n#include <opaque_fragment>')
      .replace('#include <normal_fragment_maps>', `{ vec2 p = vGw.xz; float dz = length(cameraPosition - vGw), k = 1. / (1. + dz * .0016); vec2 e = texture2D(normalMap, p * .017 + uT * vec2(.010, .006)).xy + texture2D(normalMap, p * .041 - uT * vec2(.008, .013)).xy - 1.; e += (texture2D(normalMap, p * .0037 + uT * .002).xy - .5) * .8; normal = normalize(normal + mat3(viewMatrix) * vec3(e.x, 0., e.y) * .34 * k); }`); };
  return m; }
// a real-looking range on the horizon: a strip of ridged ground, wooded below, rock above, snow on the high peaks
function horizonRange(site, seed) {
  const rm = rng(seed), base = Math.atan2(site.mtn.z, site.mtn.x), big = Math.min(1, site.mtn.e / 3500), NA = 150, ND = 26, pos = [], col = [], idx = [], o1 = rm() * 90, o2 = rm() * 90, Hm = 300 + 850 * big; const vn = (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + o1) * 43758.5453; return s - Math.floor(s); }, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (h(x0, y0) * (1 - u) + h(x0 + 1, y0) * u) * (1 - v) + (h(x0, y0 + 1) * (1 - u) + h(x0 + 1, y0 + 1) * u) * v; }, rg = v => { const q = 1 - Math.abs(2 * v - 1); return q * q; };
  const gr = C(site.desert ? '#a08258' : site.lat > 50 ? '#4a5f40' : '#50683f'), rock = C(site.desert ? '#8f6a4a' : '#77716a'), sn = C('#f0f4f8'), c = new THREE.Color(), H = [];
  for (let j = 0; j <= ND; j++) for (let i = 0; i <= NA; i++) { const u = i / NA, v = j / ND, a = base + (u - .5) * 2.9, d = 3300 + v * 4600, x = Math.cos(a) * d, z = Math.sin(a) * d, env = Math.pow(Math.sin(Math.PI * u), .55) * Math.pow(Math.sin(Math.PI * v), .8); let h = rg(vn(x * .00085 + o2, z * .00085)) * .6 + rg(vn(x * .0021, z * .0021 + o2)) * .27 + rg(vn(x * .0052, z * .0052)) * .13; h = Math.max(0, h * 1.25 * env) * Hm; H.push(h); pos.push(x, h - 6, z); }
  const at = (i, j) => H[Math.max(0, Math.min(ND, j)) * (NA + 1) + Math.max(0, Math.min(NA, i))]; for (let j = 0; j <= ND; j++) for (let i = 0; i <= NA; i++) { const h = at(i, j), sl = Math.abs(at(i + 1, j) - at(i - 1, j)) / 200 + Math.abs(at(i, j + 1) - at(i, j - 1)) / 320, k = h / Hm; c.copy(gr).lerp(rock, Math.max(0, Math.min(1, k * 1.7 + sl * .35 - .45))); const line = site.mtn.e > 2600 ? .52 : site.lat > 55 ? .6 : 2; if (k > line) c.lerp(sn, Math.min(1, (k - line) * 8) * Math.max(.25, 1 - sl * .45)); const q = .9 + rm() * .16; col.push(c.r * q, c.g * q, c.b * q); }
  for (let j = 0; j < ND; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, e = a + NA + 1, f = e + 1; idx.push(a, b, e, b, f, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); }
// Some map points lie in the water or in a nature reserve: the old town's own place, or else the nearest good built-up ground, is the centre instead.
const TOWN = { Zaporizhzhia: [47.8230, 35.1760], Singapore: [1.2870, 103.8515], Stockholm: [59.3260, 18.0690], Copenhagen: [55.6790, 12.5760], 'Quebec City': [46.8130, -71.2140], Halifax: [44.6470, -63.5760], Miami: [25.7760, -80.1960], Toronto: [43.6510, -79.3800], Venice: [45.4375, 12.3330], Charleston: [32.7790, -79.9330], 'Le Havre': [49.4950, .1090], Reykjavik: [64.1470, -21.9350], Trondheim: [63.4300, 10.3950], "St. John's": [47.5650, -52.7118], Mombasa: [-4.0600, 39.6750], Kochi: [9.9660, 76.2600], Medan: [3.5890, 98.6740], Rome: [41.8975, 12.4770], Moscow: [55.7525, 37.6215], Vienna: [48.2085, 16.3720], Berlin: [52.5180, 13.3990], 'St. Petersburg': [59.9345, 30.3300], Frankfurt: [50.1115, 8.6800], Dresden: [51.0505, 13.7400], Tokyo: [35.6860, 139.7690], Beijing: [39.9130, 116.3970], Nanjing: [32.0380, 118.7880], Seoul: [37.5700, 126.9850], 'Mexico City': [19.4330, -99.1360], Lima: [-12.0480, -77.0330], Chicago: [41.8810, -87.6290], Ahmedabad: [23.0260, 72.5870], 'The Hague': [52.0780, 4.3110], Paris: [48.8580, 2.3450], Istanbul: [41.0115, 28.9640], Kyoto: [35.0060, 135.7600], London: [51.5118, -.1080], Lisbon: [38.7125, -9.1375], Delhi: [28.6500, 77.2310], Shanghai: [31.2310, 121.4850], Philadelphia: [39.9490, -75.1480], Boston: [42.3590, -71.0590], Cairo: [30.0470, 31.2520], Baghdad: [33.3400, 44.3960], Isfahan: [32.6540, 51.6750], Hangzhou: [30.2500, 120.1690], Suzhou: [31.3120, 120.6190], Agra: [27.1850, 78.0150], Varanasi: [25.3110, 83.0070], Ayutthaya: [14.3545, 100.5610], Seville: [37.3890, -5.9920], Florence: [43.7710, 11.2550], Bordeaux: [44.8400, -.5750], Antwerp: [51.2200, 4.4030], Cologne: [50.9385, 6.9560], Hanoi: [21.0330, 105.8480], 'New Orleans': [29.9570, -90.0650], Osaka: [34.6800, 135.5080], Guangzhou: [23.1240, 113.2620], Lyon: [45.7640, 4.8340], Prague: [50.0870, 14.4200], Budapest: [47.4960, 19.0480], Warsaw: [52.2470, 21.0120], Hamburg: [53.5500, 9.9950], Amsterdam: [52.3715, 4.8970], Bangkok: [13.7510, 100.4960], Kolkata: [22.5700, 88.3580], Barcelona: [41.3828, 2.1770], Naples: [40.8490, 14.2560], Marseille: [43.2975, 5.3725], Genoa: [44.4095, 8.9290], Madrid: [40.4155, -3.7080], Milan: [45.4642, 9.1895], Mumbai: [18.9330, 72.8350], Havana: [23.1380, -82.3530], 'Rio de Janeiro': [-22.9040, -43.1780], 'Buenos Aires': [-34.6080, -58.3740], 'Cape Town': [-33.9230, 18.4220], Sydney: [-33.8640, 151.2080], 'San Francisco': [37.7930, -122.4030], 'New York': [40.7090, -74.0100], Montreal: [45.5050, -73.5560], Edinburgh: [55.9500, -3.1900], Dublin: [53.3440, -6.2670], Liverpool: [53.4060, -2.9890], Bristol: [51.4545, -2.5930], Damascus: [33.5110, 36.3060], Aleppo: [36.1990, 37.1600], Jerusalem: [31.7780, 35.2320], Alexandria: [31.2000, 29.8920], Tunis: [36.7980, 10.1710], Algiers: [36.7850, 3.0600], Fez: [34.0650, -4.9750], Marrakesh: [31.6290, -7.9870], Lahore: [31.5830, 74.3130], Hyderabad: [17.3615, 78.4745], Surat: [21.1950, 72.8200], Dhaka: [23.7105, 90.4070], Patna: [25.5950, 85.2200], Chennai: [13.0900, 80.2870], Srinagar: [34.0900, 74.8080], "Xi'an": [34.2610, 108.9430], Chengdu: [30.6600, 104.0650], Wuhan: [30.5480, 114.3000], Tianjin: [39.1400, 117.1800], Nagoya: [35.1760, 136.9000], Hiroshima: [34.3950, 132.4550], Nagasaki: [32.7480, 129.8780], Samarkand: [39.6540, 66.9750], Bukhara: [39.7750, 64.4150], Tabriz: [38.0800, 46.2920], Tehran: [35.6770, 51.4200], Valencia: [39.4750, -.3760], Porto: [41.1430, -8.6130], Munich: [48.1370, 11.5750], Leipzig: [51.3400, 12.3750], Krakow: [50.0610, 19.9370], Gdansk: [54.3500, 18.6530], Riga: [56.9480, 24.1070], Tallinn: [59.4370, 24.7450], Bucharest: [44.4320, 26.1000], Belgrade: [44.8180, 20.4560], Athens: [37.9750, 23.7270], Oslo: [59.9110, 10.7440], Bergen: [60.3948, 5.3268], Helsinki: [60.1690, 24.9510], Gothenburg: [57.7070, 11.9670], 'Hong Kong': [22.2835, 114.1560], Manila: [14.5930, 120.9760], Nuremberg: [49.4540, 11.0770], Zanzibar: [-6.1620, 39.1890], Kyiv: [50.4510, 30.5190], Timbuktu: [16.7752, -3.0058], Utrecht: [52.0900, 5.1210], Rotterdam: [51.9200, 4.4850],
  Washington: [38.8950, -77.0250], Detroit: [42.3295, -83.0455], Pittsburgh: [40.4412, -80.0035], 'St. Louis': [38.6265, -90.1885], Minneapolis: [44.9800, -93.2640], Houston: [29.7620, -95.3620], Dallas: [32.7795, -96.8050], 'San Antonio': [29.4245, -98.4920], Denver: [39.7475, -104.9965], 'Los Angeles': [34.0530, -118.2430], Seattle: [47.6050, -122.3350], Portland: [45.5185, -122.6755], 'Salt Lake City': [40.7670, -111.8910], Nashville: [36.1650, -86.7785], Providence: [41.8250, -71.4095], 'New Haven': [41.3080, -72.9265], Hartford: [41.7650, -72.6725], Albany: [42.6505, -73.7525], Richmond: [37.5385, -77.4340], 'St. Augustine': [29.8935, -81.3130], Louisville: [38.2550, -85.7580], Memphis: [35.1450, -90.0535], Jacksonville: [30.3265, -81.6580], Omaha: [41.2585, -95.9345], Sacramento: [38.5805, -121.4990], Edmonton: [53.5430, -113.4920], Louisbourg: [45.8925, -59.9855], Guanajuato: [21.0170, -101.2545], Zacatecas: [22.7755, -102.5725], 'San Luis Potosí': [22.1515, -100.9760], Oaxaca: [17.0610, -96.7255], 'Mérida': [20.9670, -89.6235], Durango: [24.0245, -104.6700], Chihuahua: [28.6360, -106.0765], 'Ciudad Juárez': [31.7385, -106.4850], Tijuana: [32.5335, -117.0375], Hermosillo: [29.0740, -110.9585], Tampico: [22.2155, -97.8580], Acapulco: [16.8490, -99.9085], 'Santiago de Cuba': [20.0210, -75.8295], 'Cap-Haïtien': [19.7575, -72.2010], Nassau: [25.0775, -77.3430], 'San Salvador': [13.6980, -89.1910], Tegucigalpa: [14.1055, -87.2045], Managua: [12.1540, -86.2710], Guadalajara: [20.6765, -103.3470], Monterrey: [25.6665, -100.3100], Puebla: [19.0435, -98.1980], Veracruz: [19.2000, -96.1375], 'Santo Domingo': [18.4740, -69.8850], 'San Juan': [18.4655, -66.1160], 'Guatemala City': [14.6415, -90.5130], 'Panama City': [8.9530, -79.5345], 'Little Rock': [34.7470, -92.2700], 'Baton Rouge': [30.4480, -91.1875], Wilmington: [34.2355, -77.9480], Lexington: [38.0470, -84.4970], Toledo: [41.6510, -83.5350], 'Grand Rapids': [42.9655, -85.6715], Madison: [43.0745, -89.3845], Duluth: [46.7850, -92.0985], 'Sioux Falls': [43.5470, -96.7280], Spokane: [47.6580, -117.4230], Riverside: [33.9820, -117.3735], Richland: [46.2790, -119.2720], Montgomery: [32.3775, -86.3090], Shreveport: [32.5140, -93.7470], 'Corpus Christi': [27.7960, -97.3945], Lubbock: [33.5850, -101.8470], Amarillo: [35.2080, -101.8340], Pensacola: [30.4090, -87.2135], Harrisburg: [40.2610, -76.8830], Mexicali: [32.6620, -115.4880], 'Culiacán': [24.8085, -107.3940], 'Mazatlán': [23.1985, -106.4215], 'Torreón': [25.5390, -103.4590], 'Nuevo Laredo': [27.4945, -99.5070], 'Cancún': [21.1610, -86.8260], Aguascalientes: [21.8810, -102.2960], Villahermosa: [17.9890, -92.9195], 'Tuxtla Gutiérrez': [16.7535, -93.1155], Campeche: [19.8460, -90.5360], 'La Paz': [24.1610, -110.3150], 'Belize City': [17.4950, -88.1870], 'San Pedro Sula': [15.5040, -88.0255], 'Santiago de los Caballeros': [19.4505, -70.7065], Manchester: [53.4825, -2.2440], Birmingham: [52.4795, -1.8980], Leeds: [53.7970, -1.5430], Dover: [51.1265, 1.3130], Lille: [50.6365, 3.0635], Toulouse: [43.6030, 1.4430], Nantes: [47.2150, -1.5535], Nice: [43.6970, 7.2740], Rouen: [49.4415, 1.0935], Brussels: [50.8467, 4.3525], 'Liège': [50.6450, 5.5730], Ghent: [51.0540, 3.7240], Stuttgart: [48.7765, 9.1790], Bremen: [53.0758, 8.8072], Hanover: [52.3720, 9.7360], 'Eisenhüttenstadt': [52.1440, 14.6370], 'Königsberg': [54.7065, 20.5110], Szczecin: [53.4250, 14.5590], 'Łódź': [51.7690, 19.4565], 'Düsseldorf': [51.2260, 6.7740], Aachen: [50.7755, 6.0838], Magdeburg: [52.1290, 11.6370], Kassel: [51.3145, 9.4970], Brunswick: [52.2640, 10.5230], 'Lübeck': [53.8670, 10.6860], Kiel: [54.3235, 10.1385], Rostock: [54.0885, 12.1390], 'Saarbrücken': [49.2335, 6.9955], 'Würzburg': [49.7935, 9.9300], Freiburg: [47.9955, 7.8525], Zurich: [47.3715, 8.5420], Geneva: [46.2020, 6.1470], Basel: [47.5565, 7.5890], Palermo: [38.1155, 13.3620], Trieste: [45.6495, 13.7690], Bari: [41.1285, 16.8695], Valletta: [35.8985, 14.5140], Bilbao: [43.2580, -2.9240], 'Cádiz': [36.5310, -6.2955], Zaragoza: [41.6555, -0.8790], 'A Coruña': [43.3705, -8.3965], 'Nizhny Novgorod': [56.3265, 44.0050], Kazan: [55.7950, 49.1100], Arkhangelsk: [64.5420, 40.5150], Odesa: [46.4850, 30.7380], Minsk: [53.9035, 27.5560], 'Rostov-on-Don': [47.2195, 39.7115], Voronezh: [51.6630, 39.2060], Yaroslavl: [57.6255, 39.8955], Samara: [53.1885, 50.0905], Dnipro: [48.4650, 35.0460], 'Chișinău': [47.0240, 28.8330], 'Constanța': [44.1740, 28.6575], Kherson: [46.6340, 32.6170], Vilnius: [54.6815, 25.2870], Thessaloniki: [40.6345, 22.9435], Bratislava: [48.1435, 17.1085], Zagreb: [45.8140, 15.9780], Sarajevo: [43.8595, 18.4300], Plovdiv: [42.1475, 24.7495], Varna: [43.2050, 27.9130], Patras: [38.2460, 21.7345], Rijeka: [45.3270, 14.4420], Salzburg: [47.7990, 13.0455], 'Timișoara': [45.7565, 21.2290], 'Brașov': [45.6425, 25.5895], Oradea: [47.0560, 21.9290], Arad: [46.1750, 21.3150], Ankara: [39.9405, 32.8580], Izmir: [38.4195, 27.1300], Bursa: [40.1840, 29.0620], Adana: [36.9870, 35.3270], Trabzon: [41.0055, 39.7270], Antalya: [36.8850, 30.7055], Tbilisi: [41.6930, 44.8040], Baku: [40.3680, 49.8370], Casablanca: [33.5950, -7.6175], Rabat: [34.0235, -6.8340], Tangier: [35.7855, -5.8115], Oran: [35.7030, -0.6490], Tripoli: [32.8955, 13.1800], Benghazi: [32.1190, 20.0660], Khartoum: [15.6020, 32.5290], Lagos: [6.4545, 3.3925], Ibadan: [7.3800, 3.8980], Kano: [12.0000, 8.5170], 'Benin City': [6.3350, 5.6225], 'Port Harcourt': [4.7640, 7.0180], Accra: [5.5430, -0.2050], Abidjan: [5.3230, -4.0195], Dakar: [14.6705, -17.4355], Bamako: [12.6480, -7.9980], Ouagadougou: [12.3690, -1.5260], Conakry: [9.5120, -13.7080], Freetown: [8.4870, -13.2345], Monrovia: [6.3135, -10.8060], Kinshasa: [-4.3060, 15.3080], Brazzaville: [-4.2700, 15.2835], Luanda: [-8.8125, 13.2305], Douala: [4.0480, 9.6930], 'Addis Ababa': [9.0320, 38.7520], Gondar: [12.6070, 37.4690], Asmara: [15.3375, 38.9360], Nairobi: [-1.2855, 36.8225], 'Dar es Salaam': [-6.8165, 39.2895], Kampala: [0.3145, 32.5800], Mogadishu: [2.0345, 45.3430], Antananarivo: [-18.9110, 47.5280], Johannesburg: [-26.2045, 28.0430], Durban: [-29.8585, 31.0255], Lusaka: [-15.4170, 28.2840], Windhoek: [-22.5680, 17.0840], 'Port Said': [31.2640, 32.3050], Beirut: [33.8960, 35.5050], 'Tel Aviv': [32.0620, 34.7660], Riyadh: [24.6310, 46.7125], Jeddah: [21.4845, 39.1870], Mecca: [21.4225, 39.8265], Sanaa: [15.3560, 44.2135], Aden: [12.7790, 45.0330], Muscat: [23.6155, 58.5900], 'Abu Dhabi': [24.4830, 54.3555], 'Kuwait City': [29.3755, 47.9780], Manama: [26.2330, 50.5760], Najaf: [31.9960, 44.3150], Mashhad: [36.2880, 59.6145], Shiraz: [29.6135, 52.5440], Tashkent: [41.3230, 69.2420], Kokand: [40.5370, 70.9380], Almaty: [43.2560, 76.9430], Ashgabat: [37.9390, 58.3840], Bishkek: [42.8750, 74.6030], Dushanbe: [38.5720, 68.7870], Krasnoyarsk: [56.0110, 92.8790], Vladivostok: [43.1155, 131.8850], Khabarovsk: [48.4735, 135.0570], Chongqing: [29.5585, 106.5770], Shenyang: [41.7965, 123.4480], Harbin: [45.7710, 126.6200], Changchun: [43.8900, 125.3240], Qingdao: [36.0650, 120.3200], Dalian: [38.9205, 121.6390], Jinan: [36.6690, 117.0215], Changsha: [28.1950, 112.9720], Fuzhou: [26.0800, 119.2965], Xiamen: [24.4565, 118.0765], Wenzhou: [28.0170, 120.6530], Yangzhou: [32.3935, 119.4380], Jingdezhen: [29.2950, 117.2040], Nanchang: [28.6790, 115.8880], Zhengzhou: [34.7490, 113.6720], Shijiazhuang: [38.0430, 114.4880], Hefei: [31.8615, 117.2890], Guiyang: [26.5795, 106.7130], Nanning: [22.8140, 108.3140], 'Ürümqi': [43.7930, 87.6200], Lhasa: [29.6530, 91.1300], Taipei: [25.0420, 121.5140], Tainan: [22.9950, 120.2030], Kaohsiung: [22.6250, 120.2930], Sendai: [38.2615, 140.8700], Kanazawa: [36.5645, 136.6590], Naha: [26.2150, 127.6830], Busan: [35.1030, 129.0340], Daegu: [35.8690, 128.5940], Bengaluru: [12.9685, 77.5785], Lucknow: [26.8590, 80.9200], Kanpur: [26.4660, 80.3520], Jaipur: [26.9245, 75.8240], Murshidabad: [24.1860, 88.2690], Nagpur: [21.1475, 79.1000], Amritsar: [31.6210, 74.8760], Jodhpur: [26.2935, 73.0240], Mysore: [12.3060, 76.6545], Madurai: [9.9200, 78.1195], Calicut: [11.2510, 75.7745], Pondicherry: [11.9340, 79.8330], Coimbatore: [10.9960, 76.9620], Visakhapatnam: [17.6980, 83.2960], Karachi: [24.8530, 67.0060], Islamabad: [33.7100, 73.0600], Multan: [30.1965, 71.4755], Chittagong: [22.3360, 91.8330], Kathmandu: [27.7055, 85.3085], Colombo: [6.9355, 79.8480], Kandy: [7.2930, 80.6375], Kabul: [34.5160, 69.1780], Kandahar: [31.6170, 65.7100], Herat: [34.3430, 62.1880], 'Chiang Mai': [18.7880, 98.9860], 'Ho Chi Minh City': [10.7765, 106.7000], Hue: [16.4680, 107.5790], 'Da Nang': [16.0680, 108.2225], 'Phnom Penh': [11.5680, 104.9280], Vientiane: [17.9640, 102.6080], Yangon: [16.7760, 96.1590], Mandalay: [21.9860, 96.0900], 'Kuala Lumpur': [3.1485, 101.6960], Malacca: [2.1945, 102.2490], 'George Town': [5.4185, 100.3390], Jakarta: [-6.1500, 106.8190], Surabaya: [-7.2380, 112.7390], Semarang: [-6.9690, 110.4270], Makassar: [-5.1350, 119.4070], Yogyakarta: [-7.8030, 110.3645], Cebu: [10.2950, 123.9020], Davao: [7.0650, 125.6080], Melbourne: [-37.8160, 144.9635], Perth: [-31.9545, 115.8590], Auckland: [-36.8460, 174.7655], 'Port Moresby': [-9.4775, 147.1520], Suva: [-18.1415, 178.4255], Salvador: [-12.9735, -38.5110], Recife: [-8.0630, -34.8740], 'Ouro Preto': [-20.3855, -43.5035], 'Belém': [-1.4550, -48.5030], Manaus: [-3.1320, -60.0230], Rosario: [-32.9475, -60.6325], 'Tucumán': [-26.8305, -65.2045], Santiago: [-33.4380, -70.6510], 'Valparaíso': [-33.0400, -71.6270], Cusco: [-13.5170, -71.9780], Arequipa: [-16.3990, -71.5370], 'Potosí': [-19.5885, -65.7530], 'La Paz (Bolivia)': [-16.4960, -68.1340], 'Bogotá': [4.5990, -74.0750], 'Medellín': [6.2510, -75.5660], Cartagena: [10.4245, -75.5490], Barranquilla: [10.9810, -74.7790], Caracas: [10.5060, -66.9140], Maracaibo: [10.6420, -71.6065], 'Valencia (Venezuela)': [10.1795, -68.0035], Quito: [-0.2195, -78.5120], Guayaquil: [-2.1930, -79.8820], Montevideo: [-34.9065, -56.2000], 'Asunción': [-25.2825, -57.6345], Georgetown: [6.8115, -58.1640], Paramaribo: [5.8245, -55.1545], Vancouver: [49.2835, -123.1120]}, CENTRE = {};
// towns that moved: until a year the middle lay elsewhere [until, lat, lon, way to the sea]; Batavia stood behind its walls at the river mouth until Daendels pulled it down
const EARLY = { Jakarta: [1809, -6.1340, 106.8122, [1050, 0]] };
function centreOf(n, geo, y = 9999) { const e = EARLY[n]; if (e && y < e[0] && geo.lat != null) return [(e[2] - geo.lon) * Math.cos(geo.lat * Math.PI / 180) * 111320, (e[1] - geo.lat) * 110540]; if (CENTRE[n] !== undefined) return CENTRE[n];
  const odd = (polys, x, y) => polys.some(poly => { let c = false; for (const r of poly) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; });
  const land = (x, y) => (!geo.coastal || odd(geo.land, x, y)) && !odd(geo.lakes, x, y), urb = (x, y) => !geo.urban.length || odd(geo.urban, x, y), R = geo.R, sc = (cx, cy, rad, f) => { let l = 0; for (let a = 0; a < 12; a++) for (const q of [.3, .65, 1]) if (f(cx + Math.cos(a * .5236) * rad * q, cy + Math.sin(a * .5236) * rad * q)) l++; return l / 36; };
  const t = TOWN[n], X = t && geo.lat != null ? (t[1] - geo.lon) * Math.cos(geo.lat * Math.PI / 180) * 111320 : 0, Y = t && geo.lat != null ? (t[0] - geo.lat) * 110540 : 0;
  if (t) return (CENTRE[n] = [X, Y]); // the old town itself: the coast is moved to fit where the world data has it wrong
  if (land(X, Y) && sc(X, Y, R * .14, land) >= .5 && (t || sc(X, Y, R * .16, urb) >= .4)) return (CENTRE[n] = X || Y ? [X, Y] : null);
  let best = null, bs = -9; for (let q = 1; q <= 12; q++) for (let a = 0; a < 24; a++) { const d = R * .08 * q, x = X + Math.cos(a * .2618) * d, y = Y + Math.sin(a * .2618) * d; if (!land(x, y)) continue; const v = sc(x, y, R * .16, land) * 1.1 + sc(x, y, R * .20, urb) * 1.2 + sc(x, y, R * .45, land) * .3 - d / R * .55; if (v > bs) { bs = v; best = [x, y]; } }
  return (CENTRE[n] = best); }
function geoSetup(c, y, Rc, popK, site, era, grass, waterMat, extra = {}) {
  const geo = GEO[c.n], popRef = Math.max(1, c.p[7]);
  const out = { theta: null };
  if (!geo) { // fallback: synthetic site
    const wob = a => 1 + 0.16 * Math.sin(a * 3) + 0.1 * Math.sin(a * 5 + 1.3);
    out.isWater = () => false; out.hill = () => 0; out.inUrban = (x, z) => Math.hypot(x, z) < Rc * wob(Math.atan2(z, x)); out.k = 1; out.S = 6000;
    const g = new THREE.Mesh(new THREE.CircleGeometry(12000, 48), groundMat({ color: grass }, site, era, Rc)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; root.add(g); site.water = null; site.river = null; return out;
  }
  // how far the town reached in its day: before trains and cars people lived close together, so the old town fills the view at (almost) its true scale
  const Rmod = Math.max(700, geo.R * Math.min(1.6, Math.max(0.035, Math.sqrt(Math.max(popK, 1) / popRef)))), Dn = [[1700, 235], [1800, 225], [1850, 170], [1900, 105], [1930, 74], [1950, 60], [1980, 47], [2100, 42]], perHa = y => (() => { let i = 0; while (i < Dn.length - 2 && y >= Dn[i + 1][0]) i++; const [a, p] = Dn[i], [b, q] = Dn[i + 1]; return p + (q - p) * (y - a) / (b - a); })() * (site.reg === 'east' ? .62 : site.reg === 'na' ? lerp(.8, .28, smooth(1900, 1965, y)) : site.reg === 'islam' || site.reg === 'south' ? 1.1 : 1), townR = (pk, yr) => Math.max(620, 100 * Math.sqrt(Math.max(pk, 1) * 1000 / (perHa(yr) * Math.PI)));
  const Rold = townR(popK, y), RrealY = Math.min((WATERS[c.n] && WATERS[c.n].R) || 1e9, Rmod, Rold);
  // Then & Now: the earlier photo borrows the later year's projection, so coast and rivers line up; the city itself keeps its own size
  const Rreal = LOCK ? LOCK.Rreal : RrealY, RcW = LOCK ? LOCK.Rc : Rc;
  // fisheye mapping: near true scale at the centre, the outer metro compressed so the whole city fits
  const r0 = LOCK && LOCK.r0 ? LOCK.r0 : Rreal * lerp(.55, .1, Math.pow(clamp01((Rreal - 1500) / 12500), .55)), LN = Math.log(1 + Rreal / r0), fL = r => RcW * Math.log(1 + r / r0) / LN, gL = r => r / ((r0 + r) * Math.log(1 + r / r0));
  // beyond the town the squeeze ends: coast, rivers and mountains keep their own shape
  const TN = 420, u0 = Math.log(Rreal), dU = (Math.log(4.2e5) - u0) / TN, TF = new Float64Array(TN + 1), TG = new Float64Array(TN + 1), g1 = Math.min(1, .83 / Math.log(Math.max(1.5, geo.W / (1.35 * Rreal)))); { let v = Math.log(RcW); for (let i = 0; i <= TN; i++) { const q = Math.exp(u0 + i * dU), a = gL(q); TG[i] = lerp(lerp(a, Math.max(a, g1), smooth(Rreal, Rreal * 1.7, q)), 1, smooth(geo.W, geo.W * 1.6, q)); if (i) v += dU * (TG[i] + TG[i - 1]) / 2; TF[i] = v; } }
  const tab = (T, r) => { const t = Math.max(0, Math.min(TN - 1e-6, (Math.log(r) - u0) / dU)), i = Math.floor(t); return T[i] + (T[i + 1] - T[i]) * (t - i); }, f = r => r <= Rreal ? fL(r) : Math.exp(tab(TF, r)), fd = r => r <= Rreal ? RcW / (LN * (r0 + r)) : f(r) / r * tab(TG, r), rOf = R2 => { if (R2 <= RcW) return r0 * (Math.exp(R2 * LN / RcW) - 1); const v = Math.log(R2); let a = 0, b = TN; if (v >= TF[TN]) return 4.2e5; while (b - a > 1) { const m = a + b >> 1; if (TF[m] <= v) a = m; else b = m; } return Math.exp(u0 + (a + (v - TF[a]) / (TF[b] - TF[a])) * dU); };
  const OFF = LOCK ? LOCK.off : extra.off, ox = OFF ? OFF[0] : 0, oy = OFF ? OFF[1] : 0, warp = (xr, yr) => { xr -= ox; yr -= oy; const rr = Math.hypot(xr, yr); if (rr < 1e-6) return [0, 0]; const q = f(rr) / rr; return [xr * q, -yr * q]; };
  const S = Math.min(9000, Math.max(RcW * 3, f(geo.W))), N = 2048;
  if (LOCK) Rc = Math.max(40, f(RrealY)); out.RcEff = Rc; // this year's city, measured in the borrowed projection
  out.fabric = yr => f(Math.min(Rreal, townR(cityPop(c, yr), yr) * .66)); // the dense streets of that year, without its outskirts
  out.k = fd(0); out.S = S; out.Rreal = Rreal; out.r0 = r0; out.warp = warp; out.off = [ox, oy]; out.unwarp = (x, z) => { const R2 = Math.hypot(x, z); if (R2 < 1e-6) return [ox, oy]; const q = rOf(R2) / R2; return [x * q + ox, -z * q + oy]; }; out.scaleAt = rr => fd(rr); out.f = f; out.rOf = rOf;
  const P = (xr, yr) => { const [x, z] = warp(xr, yr); return [(x + S) / (2 * S) * N, (z + S) / (2 * S) * N]; };
  const ll = (la, lo) => [(lo - (geo.lon ?? lo)) * Math.cos((geo.lat ?? la) * Math.PI / 180) * 111320, (la - (geo.lat ?? la)) * 110540]; out.ll = (la, lo) => warp(...ll(la, lo));
  const WX = WATERS[c.n] || null, wOn = !!WX && !(WX.until && y >= WX.until), liveW = q => (q.s == null || y >= q.s) && (q.u == null || y < q.u), flatOf = p => { const o = []; for (const [la, lo] of p) o.push(...ll(la, lo)); return o; };
  // the world's coast is drawn with a broad pen, a mile out here and there: where it leaves a harbour town on dry land, shore and river come to the town
  let shx = 0, shy = 0; const toShore = () => { // the coast, moved to where the harbour of this town really lies
    const q = extra.e9 && EARLY[c.n] && y < EARLY[c.n][0] ? EARLY[c.n][3] : SHORE[c.n]; if (!q || !geo.coastal || (wOn && !WX.pull)) return false; const a = q[1] * Math.PI / 180, sx = Math.sin(a), sy = Math.cos(a), tx = ox + sx * q[0], ty = oy + sy * q[0], lim = geo.W * .97, C = [], odd = (x, y) => geo.land.some(poly => { let k = false; for (const r of poly) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; });
    for (const poly of geo.land) for (const r of poly) for (let i = 0, n = r.length; i < n; i += 2) { const ax = r[i], ay = r[i + 1], bx = r[(i + 2) % n], by = r[(i + 3) % n]; if (Math.max(Math.abs(ax), Math.abs(ay)) > lim && Math.max(Math.abs(bx), Math.abs(by)) > lim) continue; const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy; if (L2 < 1) continue; const t = clamp01(((tx - ax) * vx + (ty - ay) * vy) / L2), L = Math.sqrt(L2); C.push([Math.hypot(ax + vx * t - tx, ay + vy * t - ty), ax + vx * t, ay + vy * t, -vy / L, vx / L]); }
    C.sort((p, r) => p[0] - r[0]); for (const cs of [.5, .2]) for (const [d, px, py, nx, ny] of C) { if (d > 9500) break; const f = Math.abs(nx * sx + ny * sy); if (f < cs) continue; const o = nx * sx + ny * sy > 0 ? 1 : -1; if (odd(px + nx * o * 60, py + ny * o * 60) || !odd(px - nx * o * 60, py - ny * o * 60)) continue; const mx = tx - px, my = ty - py; if (!odd(ox - mx, oy - my) || !odd(ox - mx - sx * 160, oy - my - sy * 160)) continue; shx = mx; shy = my; return true; } return false; };
  const toBank = () => { // the river, moved to the side of the town where it really flows
    const q = BANK[c.n]; if (!q || (wOn && !WX.pull)) return false; const a = q[1] * Math.PI / 180, sx = Math.sin(a), sy = Math.cos(a), tx = ox + sx * q[0], ty = oy + sy * q[0], lim = geo.W * .97, all = [], clear = (dx, dy) => { let m = 1e12; for (const rv of geo.rivers) for (let i = 2; i + 3 < rv.length; i += 2) { const ax = rv[i] + dx - ox, ay = rv[i + 1] + dy - oy, vx = rv[i + 2] - rv[i], vy = rv[i + 3] - rv[i + 1], t = clamp01(-(ax * vx + ay * vy) / (vx * vx + vy * vy || 1)); m = Math.min(m, Math.hypot(ax + vx * t, ay + vy * t)); } return m; }; let best = null; for (const cs of [.45, .15]) { for (const rv of geo.rivers) for (let i = 2; i + 3 < rv.length; i += 2) { const ax = rv[i], ay = rv[i + 1], bx = rv[i + 2], by = rv[i + 3]; if (Math.max(Math.abs(ax), Math.abs(ay), Math.abs(bx), Math.abs(by)) > lim) continue; const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy; if (L2 < 1) continue; if (Math.abs(vx * sy - vy * sx) / Math.sqrt(L2) < cs) continue; const t = clamp01(((tx - ax) * vx + (ty - ay) * vy) / L2), px = ax + vx * t, py = ay + vy * t, d = Math.hypot(px - tx, py - ty); if (d < 9000) all.push([d, tx - px, ty - py]); } all.sort((p, r) => p[0] - r[0]); let bm = -1e9; for (const p of all.slice(0, 90)) { const m = Math.min(1, clear(p[1], p[2]) / q[0]) * 2 - p[0] / 6000; if (m > bm) { bm = m; best = p; } } if (best) break; }
    if (!best) return false; shx = best[1]; shy = best[2]; return true; };
  if (LOCK && LOCK.sh) [shx, shy] = LOCK.sh; else if (toShore() || toBank()) { /* found */ } else if (!wOn || WX.pull) { const lim = geo.W * .97, best = [[1e12], [1e12]], seg = (k, ax, ay, bx, by, w) => { if (Math.max(Math.abs(ax), Math.abs(ay)) > lim && Math.max(Math.abs(bx), Math.abs(by)) > lim) return; const vx = bx - ax, vy = by - ay, t = clamp01(((ox - ax) * vx + (oy - ay) * vy) / (vx * vx + vy * vy || 1)), px = ax + vx * t, py = ay + vy * t, d = Math.hypot(px - ox, py - oy) - w; if (d < best[k][0]) best[k] = [d, px, py]; };
    if (geo.coastal) for (const poly of geo.land) for (const q of poly) for (let i = 0, n = q.length; i < n; i += 2) seg(0, q[i], q[i + 1], q[(i + 2) % n], q[(i + 3) % n], 0); for (const poly of geo.lakes) for (const q of poly) for (let i = 0, n = q.length; i < n; i += 2) seg(0, q[i], q[i + 1], q[(i + 2) % n], q[(i + 3) % n], 0);
    for (const rv of geo.rivers) for (let i = 2; i + 3 < rv.length; i += 2) seg(1, rv[i], rv[i + 1], rv[i + 2], rv[i + 3], 35 + rv[0] * 160);
    for (const poly of geo.lakes) { let k = false; for (const q of poly) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > oy) !== (q[j + 1] > oy) && ox < (q[j] - q[i]) * (oy - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) k = !k; if (k && best[0][0] < 6000) { const b = best[0], d = Math.hypot(ox - b[1], oy - b[2]) || 1, m = b[0] + Math.max(140, Math.min(Rreal * .6, 600)); shx = (ox - b[1]) / d * m; shy = (oy - b[2]) / d * m; } }
    const inL = geo.coastal && geo.land.some(poly => { let c = false; for (const r of poly) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > oy) !== (r[j + 1] > oy) && ox < (r[j] - r[i]) * (oy - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; }); if (geo.coastal && !inL && best[0][0] < 4000) { const b = best[0], d = Math.hypot(ox - b[1], oy - b[2]) || 1, m = b[0] + Math.min(Rreal * .7, 800); shx = (ox - b[1]) / d * m; shy = (oy - b[2]) / d * m; } /* the centre lies in the drawn sea: push the shore out past it */
    const pull = (b, tg, far) => { if (shx || shy) return true; if (b[0] <= tg || b[0] > far) return false; const d = Math.hypot(ox - b[1], oy - b[2]) || 1, m = b[0] - tg; shx = (ox - b[1]) / d * m; shy = (oy - b[2]) / d * m; return true; }; if (best[0][0] > Rreal * .74) { if (!pull(best[0], Rreal * .74, c.d.some(d => d[0] === 'PORT') ? Math.min(5200, Rreal * 4) : 1700) && !wOn && best[1][0] > Rreal * .5) pull(best[1], Rreal * .5, Math.min(2800, Rreal * 3)); } }
  out.sh = [shx, shy];
  // corners cut, long straight edges broken into small bays and points
  const hN = (a, b) => { const s = Math.sin(a * .0127 + b * .0311) * 43758.5453; return s - Math.floor(s); }, soften = (flat, amp = .085, cut = 2) => { const lim = geo.W * .97, fr = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > lim; let P = []; for (let i = 0; i < flat.length; i += 2) P.push([flat[i], flat[i + 1]]);
    for (let k = 0; k < cut; k++) { const Q = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], fa = fr(...a), fb = fr(...b); Q.push(fa ? a : [a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (!fb) Q.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } P = Q; }
    const o = [], rec = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 150 || d > 4 || (fr(...a) && fr(...b))) return; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, near = smooth(.5, 1.3, Math.hypot(mx + shx - ox, my + shy - oy) / Rreal), k = (hN(mx, my) - .5) * 2 * Math.min(260, L * amp) * (.18 + .82 * near), m = [mx - (b[1] - a[1]) / L * k, my + (b[0] - a[0]) / L * k]; rec(a, m, d + 1); o.push(m[0], m[1]); rec(m, b, d + 1); };
    for (let i = 0; i < P.length; i++) { o.push(P[i][0], P[i][1]); rec(P[i], P[(i + 1) % P.length], 0); } return o; };
  const curve = (flat, n = 5) => { const P = []; for (let i = 0; i < flat.length; i += 2) P.push([flat[i], flat[i + 1]]); const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c2 = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let t = 0; t < n; t++) { const u = t / n, u2 = u * u, u3 = u2 * u; for (const k of [0, 1]) o.push(.5 * (2 * b[k] + (c2[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c2[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c2[k] + d[k]) * u3)); } } o.push(...P[P.length - 1]); return o; };
  const moved = f => { if (!shx && !shy) return f; const o = f.slice(); for (let i = 0; i < o.length; i += 2) { o[i] += shx; o[i + 1] += shy; } return o; };
  const landR = geo.coastal ? geo.land.map(p => p.map(q => moved(soften(q)))) : [], lakeR = geo.lakes.map(p => p.map(q => moved(soften(q)))), RV = (wOn && WX.only ? [] : wOn && WX.cut ? geo.rivers.flatMap(rv => { const out = []; let run = []; const end = () => { if (run.length > 2) out.push([rv[0], rv[1], ...run]); run = []; }; for (let i = 2; i < rv.length; i += 2) { if (Math.hypot(rv[i], rv[i + 1]) < WX.cut) end(); else run.push(rv[i], rv[i + 1]); } end(); return out; }) : geo.rivers).map(rv => Object.assign([rv[0], rv[1], ...curve(moved(rv.slice(2)), 3)], {}));
  if (WIDTH[c.n] && !(wOn && WX.rv)) { // the nearest river gets its real width, and so do the pieces that carry it on
    const near = rv => { let b = 1e12; for (let i = 2; i + 3 < rv.length; i += 2) { const vx = rv[i + 2] - rv[i], vy = rv[i + 3] - rv[i + 1], t = clamp01(((ox - rv[i]) * vx + (oy - rv[i + 1]) * vy) / (vx * vx + vy * vy || 1)); b = Math.min(b, Math.hypot(rv[i] + vx * t - ox, rv[i + 1] + vy * t - oy)); } return b; }, L = RV.map(rv => [near(rv), rv]).sort((a, b) => a[0] - b[0]), W = [].concat(WIDTH[c.n]), end = (rv, e) => { const n = rv.length, i = e ? n - 2 : 2, j = e ? Math.max(2, n - 8) : Math.min(n - 2, 8), dx = rv[i] - rv[j], dy = rv[i + 1] - rv[j + 1], l = Math.hypot(dx, dy) || 1; return [rv[i], rv[i + 1], dx / l, dy / l]; };
    W.forEach((w, i) => { if (!L[i] || L[i][0] > 9000) return; const Q = [L[i][1]]; L[i][1].w = w; while (Q.length) { const a = Q.pop(); for (const rv of RV) if (!rv.w && rv.length > 5) for (const e of [0, 1]) for (const f of [0, 1]) { if (rv.w) break; const p = end(a, e), q = end(rv, f); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 500 && p[2] * q[2] + p[3] * q[3] < -.35) { rv.w = w; Q.push(rv); } } } }); }
  if (wOn) for (const q of WX.rv || []) { if (!liveW(q)) continue; const mine = flatOf(q.p); let bi = -1, bd = 14000, b0 = 0, b1 = 0; if (!q.add) geo.rivers.forEach((rv, k) => { let d0 = 1e12, d1 = 1e12, i0 = 0, i1 = 0; const n = mine.length; for (let i = 2; i < rv.length; i += 2) { const a = Math.hypot(rv[i] - mine[0], rv[i + 1] - mine[1]), b = Math.hypot(rv[i] - mine[n - 2], rv[i + 1] - mine[n - 1]); if (a < d0) { d0 = a; i0 = i; } if (b < d1) { d1 = b; i1 = i; } } if (d0 + d1 < bd && !RV[k].w) { bd = d0 + d1; bi = k; b0 = i0; b1 = i1; } });
    let all = mine; if (bi >= 0) { const rv = geo.rivers[bi], n = mine.length, back = b0 > b1; if (back) { all = []; for (let i = n - 2; i >= 0; i -= 2) all.push(mine[i], mine[i + 1]); [b0, b1] = [b1, b0]; } const m0 = [all[0], all[1]], m1 = [all[n - 2], all[n - 1]], head = [], tail = []; for (let i = 2; i < b0; i += 2) if (Math.hypot(rv[i] - m0[0], rv[i + 1] - m0[1]) > 500) head.push(rv[i], rv[i + 1]); for (let i = b1 + 2; i < rv.length; i += 2) if (Math.hypot(rv[i] - m1[0], rv[i + 1] - m1[1]) > 500) tail.push(rv[i], rv[i + 1]); all = [...head, ...all, ...tail]; }
    const nr = Object.assign([geo.rivers[bi] ? geo.rivers[bi][0] : .2, geo.rivers[bi] ? geo.rivers[bi][1] : 8, ...curve(all, 5)], { w: q.w }); if (bi >= 0) RV[bi] = nr; else RV.push(nr); }
  let plan = planShapes(c.n, y, warp, fd, ll, Rc);
  if (extra.boulevards) { plan = plan || { lines: [], polys: [], names: [] }; const ring = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; ring.push([Math.cos(a) * Rc * 0.42, Math.sin(a) * Rc * 0.42]); }
    plan.lines.push({ k: 'blvd', tree: true, pts: ring, w: 22, name: 'Your Grand Boulevards' }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; plan.lines.push({ k: 'blvd', tree: true, pts: [[Math.cos(a) * Rc * 0.1, Math.sin(a) * Rc * 0.1], [Math.cos(a) * Rc * 0.92, Math.sin(a) * Rc * 0.92]], w: 20 }); } }
  if (plan) { const cn = plan.lines.filter(l => l.k === 'canal'); if (cn.length > 2) { // where the map is squeezed, canals with no room for a row of houses between them are left out: the longest stay
    const smp = l => { const o = []; for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .5) continue; for (let v = 0; v < L; v += 5) o.push([ax + (bx - ax) * v / L, az + (bz - az) * v / L, (bx - ax) / L, (bz - az) / L]); } return o; }, L = cn.map(l => [l, smp(l)]).sort((p, q) => q[1].length - p[1].length), kept = [];
    for (const [l, s] of L) { let bad = 0; for (const [x, z, dx, dz] of s) if (kept.some(p => { const ex = p[0] - x, ez = p[1] - z, off = Math.abs(ex * dz - ez * dx); return off > 3 && off < 28 && Math.abs(ex * dx + ez * dz) < 6 && Math.abs(p[2] * dz - p[3] * dx) < .5; })) bad++; if (bad > s.length * .5) l.skip = 1; else kept.push(...s); }
    plan.lines = plan.lines.filter(l => !l.skip); } }
  out.plan = plan;
  const sc = (Q, x, z) => [(x + S) / (2 * S) * Q, (z + S) / (2 * S) * Q];
  const strokeScene = (ctx, Q, pts, w) => { ctx.lineWidth = Math.max(1, w / (2 * S) * Q); ctx.beginPath(); pts.forEach(([x, z], i) => { const [px, py] = sc(Q, x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); };
  const fillScene = (ctx, Q, pts) => { ctx.beginPath(); pts.forEach(([x, z], i) => { const [px, py] = sc(Q, x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); ctx.fill(); };
  // long straight edges must be subdivided before warping, or they become chords that cut the land short
  const path = (g, flat) => { const n = flat.length; for (let i = 0; i < n; i += 2) { const x0 = flat[i], y0 = flat[i + 1], [px, py] = P(x0, y0); i ? g.lineTo(px, py) : g.moveTo(px, py);
      const x1 = flat[(i + 2) % n], y1 = flat[(i + 3) % n], L = Math.hypot(x1 - x0, y1 - y0); if (L > 1500) { const k2 = Math.ceil(L / 1500); for (let t = 1; t < k2; t++) { const [qx, qy] = P(x0 + (x1 - x0) * t / k2, y0 + (y1 - y0) * t / k2); g.lineTo(qx, qy); } } } g.closePath(); };
  // --- water mask: white = land ---
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  g.fillStyle = geo.coastal ? '#000' : '#fff'; g.fillRect(0, 0, N, N);
  if (geo.coastal) { g.fillStyle = '#fff'; for (const poly of landR) { g.beginPath(); for (const ring of poly) path(g, ring); g.fill('evenodd'); } }
  const seaR = wOn && !(WX.seaU && y >= WX.seaU) ? (WX.sea || []).map(p => soften(flatOf(p), .03, 1)) : [], addR = wOn ? (WX.land || []).map(p => soften(flatOf(p), .03, 1)) : [], wlR = wOn ? (WX.lake || []).map(p => soften(flatOf(p), .03, 2)) : [];
  // beyond the data window: the coast runs on with bays and headlands, narrow inlets close, rivers keep winding
  const fW = f(Math.max(geo.W * .35, geo.W - Math.max(Math.abs(ox), Math.abs(oy)))) * 0.97, farS = seedOf(c.n) % 997, vT = (() => { const t = new Float32Array(1024), q = rng(farS + 5); for (let i = 0; i < 1024; i++) t[i] = q(); return t; })(), vn = (x, y2) => { const X = Math.floor(x), Y = Math.floor(y2), u = x - X, v = y2 - Y, k = X * 57 + Y * 131, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), a = vT[k & 1023], b = vT[k + 57 & 1023], c2 = vT[k + 131 & 1023], d = vT[k + 188 & 1023]; return (a + (b - a) * su) * (1 - sv) + (c2 + (d - c2) * su) * sv; };
  let farSea = null, farAt = null;
  if (geo.coastal) { const im = g.getImageData(0, 0, N, N).data, cxp = N / 2, rpx = Math.min(N * .497, fW / (2 * S) * N), n = 720, pre = new Float32Array(n * 3 + 1);
    for (let i = 0; i < n * 3; i++) { const a = (i % n) / n * 6.28319, px = Math.round(cxp + Math.cos(a) * rpx), py = Math.round(cxp + Math.sin(a) * rpx); pre[i + 1] = pre[i] + (im[(Math.min(N - 1, py) * N + Math.min(N - 1, px)) * 4] > 128 ? 0 : 1); }
    farSea = (a, rho) => { const t = Math.max(0, Math.log(rho / fW)), wob = ((vn(t * 1.7 + 9, Math.cos(a) * 1.2 + 5) + vn(t * 1.9 + 31, Math.sin(a) * 1.2 + 17)) - 1) * .75 * Math.min(1, t * 1.4) + (vn(t * 6 + 3, Math.cos(a) * 4 + 40) + vn(t * 5 + 7, Math.sin(a) * 4 + 60) - 1) * .22 * Math.min(1, t * 3) + (vn(t * 17, Math.cos(a) * 13 + 80) + vn(t * 15, Math.sin(a) * 13 + 90) - 1) * .06 * Math.min(1, t * 6);
      let q = ((a + wob) / 6.28319) % 1; if (q < 0) q += 1; const h2 = Math.max(1, (.015 + .34 * Math.min(1, t / 1.8)) / 6.28319 * n), m = n + q * n, a0 = Math.round(m - h2), a1 = Math.round(m + h2) + 1; return (pre[a1] - pre[a0]) / (a1 - a0); };
    // worked out once on a small log-polar sheet, then read off for the plate and for the ring beyond it
    const gU = 512, gV = Math.ceil(Math.log(32000 / fW) * gU / 6.28319) + 2, G5 = new Float32Array(gU * gV); for (let y2 = 0; y2 < gV; y2++) for (let x2 = 0; x2 < gU; x2++) G5[y2 * gU + x2] = farSea((x2 + .5) / gU * 6.28319, fW * Math.exp((y2 + .5) / gU * 6.28319));
    farAt = (a, rho) => { let u = a / 6.28319 * gU - .5; if (u < 0) u += gU; const v = Math.max(0, Math.min(gV - 1.001, Math.log(Math.max(1e-6, rho / fW)) * gU / 6.28319 - .5)), x0 = Math.floor(u), y0 = Math.floor(v), fu = u - x0, fv = v - y0, x1 = (x0 + 1) % gU, i0 = y0 * gU, i1 = i0 + gU, xa = x0 % gU; return (G5[i0 + xa] * (1 - fu) + G5[i0 + x1] * fu) * (1 - fv) + (G5[i1 + xa] * (1 - fu) + G5[i1 + x1] * fu) * fv; };
    if (rpx < N * 0.49) { const Q2 = 512, fc = document.createElement('canvas'); fc.width = fc.height = Q2; const fg = fc.getContext('2d'), fi = fg.createImageData(Q2, Q2), lim = rpx / N * Q2 - 3;
      for (let y2 = 0; y2 < Q2; y2++) for (let x2 = 0; x2 < Q2; x2++) { const dx = x2 + .5 - Q2 / 2, dy = y2 + .5 - Q2 / 2, d2 = Math.hypot(dx, dy); if (d2 < lim) continue; const v = 1 - farAt((Math.atan2(dy, dx) + 6.28319) % 6.28319, d2 / Q2 * 2 * S), o = (y2 * Q2 + x2) * 4; fi.data[o] = fi.data[o + 1] = fi.data[o + 2] = clamp((v - .5) * 6 + .5, 0, 1) * 255; fi.data[o + 3] = 255; }
      fg.putImageData(fi, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, N, N); g.arc(cxp, cxp, rpx, 0, 6.28319, true); g.clip('evenodd'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(fc, 0, 0, N, N); g.restore(); } }
  const farRiv = [];
  g.fillStyle = '#000'; for (const poly of lakeR) { g.beginPath(); for (const ring of poly) path(g, ring); g.fill('evenodd'); } for (const [col, L] of [['#000', seaR], ['#fff', addR], ['#000', wlR]]) for (const q of L) { g.fillStyle = col; g.beginPath(); path(g, q); g.fill(); }
  const rivers = [];
  g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round';
  for (const rv of RV) { const sw = rv[0], rank = rv[1], realW = rv.w || 70 + sw * 320; let rmin = 1e12; for (let i = 2; i < rv.length; i += 2) rmin = Math.min(rmin, Math.hypot(rv[i] - ox, rv[i + 1] - oy));
    const sceneW = rv.w ? Math.max(realW * fd(rmin), rv.w < 45 ? 11 : rv.w < 80 ? 14 : 18) : Math.max(realW * fd(rmin), 16 + Math.max(0, 9 - rank) * 3.2);
    g.lineWidth = Math.max(1.6, sceneW / (2 * S) * N); if (rv.w) { const mw = rv.w < 45 ? 11 : rv.w < 80 ? 14 : 18, wd = (x, z) => Math.max(realW * fd(Math.hypot(x - ox, z - oy)), mw) / (2 * S) * N; g.fillStyle = '#000'; const L = [], Rr = []; let last = null; for (let i = 2; i + 1 < rv.length; i += 2) { const p = P(rv[i], rv[i + 1]); if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.5) continue; last = p; L.push([p[0], p[1], wd(rv[i], rv[i + 1]) / 2]); } for (let i = 0; i < L.length; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; Rr.push([-(b[1] - a[1]) / d, (b[0] - a[0]) / d]); } for (let i = 0; i + 1 < L.length; i++) { const [x0, y0, w0] = L[i], [x1, y1, w1] = L[i + 1], [a0, b0] = Rr[i], [a1, b1] = Rr[i + 1]; g.beginPath(); g.moveTo(x0 + a0 * w0, y0 + b0 * w0); g.lineTo(x1 + a1 * w1, y1 + b1 * w1); g.lineTo(x1 - a1 * w1, y1 - b1 * w1); g.lineTo(x0 - a0 * w0, y0 - b0 * w0); g.closePath(); g.fill(); g.lineWidth = .7; g.stroke(); g.beginPath(); g.arc(x1, y1, Math.max(0, w1 - .4), 0, 6.29); g.fill(); } } else { g.beginPath(); for (let i = 2; i < rv.length; i += 2) { const [px, py] = P(rv[i], rv[i + 1]); i > 2 ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    const pts = []; for (let i = 2; i < rv.length; i += 2) { const a = rv[i], b = rv[i + 1], c2 = i + 2 < rv.length ? [rv[i + 2], rv[i + 3]] : null; pts.push(warp(a, b)); if (c2) for (let t = 1; t < 4; t++) pts.push(warp(a + (c2[0] - a) * t / 4, b + (c2[1] - b) * t / 4)); }
    for (const e of [0, 1]) { const q = e ? rv.length - 2 : 2, ex = rv[q], ey = rv[q + 1]; if (Math.max(Math.abs(ex), Math.abs(ey)) < geo.W * .95 || pts.length < 4) continue; // cut off by the window: let it wind on
      const [px, pz] = e ? pts[pts.length - 1] : pts[0], r1 = Math.hypot(px, pz), a1 = Math.atan2(pz, px), more = []; for (let t = .03; t < Math.log(26000 / r1); t += .03) { const a = a1 + (vn(t * 2.3 + rank * 3 + e * 50, 3.5) - vn(rank * 3 + e * 50, 3.5)) * 1.1 + (vn(t * 9 + rank, 8.5) - vn(rank, 8.5)) * .16 * Math.min(1, t * 4), R2 = r1 * Math.exp(t); if (farSea && R2 > fW * 1.02 && farSea(a, R2) > .56) break; more.push([Math.cos(a) * R2, Math.sin(a) * R2]); }
      g.beginPath(); { const [qx, qy] = sc(N, px, pz); g.moveTo(qx, qy); } for (const [x, z] of more) { const [qx, qy] = sc(N, x, z); g.lineTo(qx, qy); if (Math.hypot(x, z) > S * 1.6) break; } g.stroke(); farRiv.push([[px, pz], ...more, sceneW]); const near = more.filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < S * .97); if (e) pts.push(...near); else pts.unshift(...near.reverse()); }
    rivers.push({ pts, w: sceneW, rw: rv.w || 0, rank }); }
  if (plan) { g.fillStyle = g.strokeStyle = '#000'; for (const p of plan.polys) if (p.k === 'lake') fillScene(g, N, p.pts); for (const l of plan.lines) if (l.k === 'canal') { strokeScene(g, N, l.pts, l.w); rivers.push({ pts: l.pts, w: l.w, rw: l.rw, rank: 9, canal: true }); } }
  if (wOn) for (const q of WX.isle || []) { if (!liveW(q)) continue; const f2 = curve([...flatOf(q.p), ...flatOf([q.p[0]])], 4), [cx, cy] = ll(...q.p[0]), k = Math.max(q.c * fd(Math.hypot(cx - ox, cy - oy)), 11); g.lineWidth = 2 * k / (2 * S) * N; g.strokeStyle = '#000'; g.beginPath(); path(g, f2); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); path(g, f2); g.fill(); }
  // in a dry country the valley is green as far as the river's water is led
  let irC = null; if (site.desert && rivers.some(v => !v.canal)) { irC = document.createElement('canvas'); irC.width = irC.height = 512; const q = irC.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#000'; q.fillRect(0, 0, 512, 512); q.strokeStyle = '#fff'; q.lineCap = q.lineJoin = 'round'; for (const v of rivers) if (!v.canal) strokeScene(q, 512, v.pts, v.w + 2 * (220 + 70 * Math.max(0, 8 - v.rank))); const D = q.getImageData(0, 0, 512, 512).data; out.irr = (x, z) => { const i = Math.floor((x + S) / (2 * S) * 512), j = Math.floor((z + S) / (2 * S) * 512); return i >= 0 && j >= 0 && i < 512 && j < 512 ? D[(j * 512 + i) * 4] / 255 : 0; }; }
  const mask = g.getImageData(0, 0, N, N).data;
  const wl = (x, z) => { const px = Math.floor((x + S) / (2 * S) * N), py = Math.floor((z + S) / (2 * S) * N); if (px < 0 || py < 0 || px >= N || py >= N) return -1; return mask[(py * N + px) * 4]; };
  out.coastal = !!geo.coastal; out.isWater = (x, z) => { const v = wl(x, z); return v < 0 ? out.farWet(x, z) : v < 128; }; out.level = wl; out.res = 2 * S / N; out.farWet = (x, z) => !!farAt && wl(x, z) < 0 && farAt((Math.atan2(z, x) + 6.28319) % 6.28319, Math.hypot(x, z)) > .4;
  out.hills = RELIEF[c.n] ? lieOfLand(out, RELIEF[c.n], { Rc, phone: PHONE, seed: seedOf(c.n), tree: treeLine(site.lat, c.n) }) : null; out.hill = out.hills ? out.hills.h : () => 0;
  // --- ground: a coloured map texture (grass, shores) with the water cut out ---
  const cm = document.createElement('canvas'); cm.width = cm.height = N; const h = cm.getContext('2d');
  h.fillStyle = grass; h.fillRect(0, 0, N, N);
  for (let i = 0; i < 2400; i++) { h.fillStyle = `rgba(${i % 2 ? '255,255,230' : '20,40,10'},0.035)`; const rr = 8 + (i * 37 % 60); h.beginPath(); h.arc((i * 7919) % N, (i * 104729) % N, rr, 0, 7); h.fill(); }
  h.strokeStyle = era >= 2 ? '#9a968c' : '#cdbb92'; h.lineWidth = Math.max(2, 6 / (2 * S) * N * 2);
  if (geo.coastal && !addR.length) for (const poly of landR) { h.beginPath(); for (const ring of poly) path(h, ring); h.stroke(); }
  for (const poly of lakeR) { h.beginPath(); for (const ring of poly) path(h, ring); h.stroke(); } for (const q of [...addR, ...wlR]) { h.beginPath(); path(h, q); h.stroke(); }
  // real parks, squares, green belts and boulevards from the city plan
  const pk = document.createElement('canvas'); pk.width = pk.height = 1024; const pg = pk.getContext('2d'); pg.fillStyle = '#000'; pg.fillRect(0, 0, 1024, 1024); pg.lineCap = pg.lineJoin = 'round';
  out.parkTrees = []; const prng = rng(seedOf(c.n) + 77);
  if (plan) {
    for (const p of plan.polys) if (p.k === 'park') { h.fillStyle = p.plaza ? (era >= 2 ? '#cbc3b1' : '#bfae8a') : '#47683a'; fillScene(h, N, p.pts); pg.fillStyle = p.plaza ? '#808080' : '#fff'; fillScene(pg, 1024, p.pts);
      if (!p.plaza) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        const n = Math.min(1600, Math.round((x1 - x0) * (z1 - z0) / 260)); for (let i = 0; i < n; i++) { const x = x0 + prng() * (x1 - x0), z = z0 + prng() * (z1 - z0); out.parkTrees.push([x, z, 0.8 + prng() * 0.9, 1]); } } }
    for (const l of plan.lines) if (l.k === 'green') { h.strokeStyle = '#47683a'; h.lineCap = 'round'; strokeScene(h, N, l.pts, l.w); pg.strokeStyle = '#fff'; strokeScene(pg, 1024, l.pts, l.w);
      for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t < L; t += 14) { const nx = -(bz - az) / L, nz = (bx - ax) / L, o = (prng() - 0.5) * l.w * 0.9; out.parkTrees.push([ax + (bx - ax) * t / L + nx * o, az + (bz - az) * t / L + nz * o, 0.8 + prng() * 0.7, 1]); } } }
  }
  out.plazas = !plan ? [] : plan.polys.filter(p => p.k === 'park' && p.plaza).map(p => { let A = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const P = p.pts; P.forEach(([x, z], i) => { const q = P[(i + 1) % P.length]; A += x * q[1] - q[0] * z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    return { area: Math.abs(A) / 2, at: r => { for (let k = 0; k < 14; k++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; if (c) return [x, z]; } return null; } }; });
  const pkd = pg.getImageData(0, 0, 1024, 1024).data;
  out.inPark = (x, z) => { const px = Math.floor((x + S) / (2 * S) * 1024), py = Math.floor((z + S) / (2 * S) * 1024); if (px < 0 || py < 0 || px >= 1024 || py >= 1024) return 0; const v = pkd[(py * 1024 + px) * 4]; return v > 200 ? 1 : v > 60 ? 2 : 0; };
  out.parkTrees = out.parkTrees.filter(([x, z]) => out.inPark(x, z) === 1);
  const tex = new THREE.CanvasTexture(cm); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const alpha = new THREE.CanvasTexture(cv); out.mapTex = tex;
  const landMesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), groundMat({ map: tex, alphaMap: alpha, alphaTest: 0.5 }, site, era, Rc));
  landMesh.rotation.x = -Math.PI / 2; landMesh.position.y = 0.0; landMesh.receiveShadow = true; root.add(landMesh);
  const wq = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), waterMat); wq.rotation.x = -Math.PI / 2; wq.position.y = -0.25; wq.receiveShadow = true; root.add(wq);
  { // from the edge of the plate to the horizon: one ring with the same coast and rivers, drawn on a conformal log-polar map
    const U = 1024, r0f = S * .92, r1f = 30000, V = Math.max(64, Math.round(Math.log(r1f / r0f) * U / 6.28319)), fc = document.createElement('canvas'); fc.width = U; fc.height = V; const fg = fc.getContext('2d'); fg.fillStyle = '#fff'; fg.fillRect(0, 0, U, V);
    if (farSea) { const im = fg.createImageData(U, V); for (let y2 = 0; y2 < V; y2++) for (let x2 = 0; x2 < U; x2++) { const v = 1 - farAt((x2 + .5) / U * 6.28319, Math.max(fW, r0f * Math.exp((y2 + .5) / U * 6.28319))), o = (y2 * U + x2) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = clamp((v - .5) * 6 + .5, 0, 1) * 255; im.data[o + 3] = 255; } fg.putImageData(im, 0, 0); }
    fg.strokeStyle = '#000'; fg.lineCap = 'round'; for (const fr of farRiv) { const w = fr[fr.length - 1]; for (let q = 0; q + 2 < fr.length; q++) { const [x0, z0] = fr[q], [x1, z1] = fr[q + 1], R0 = Math.hypot(x0, z0), R1 = Math.hypot(x1, z1); if (R1 < r0f) continue; let u0 = Math.atan2(z0, x0) / 6.28319, u1 = Math.atan2(z1, x1) / 6.28319; if (u1 - u0 > .5) u1 -= 1; if (u0 - u1 > .5) u1 += 1; fg.lineWidth = Math.max(1.1, w / R1 * U / 6.28319); for (const sh of [0, 1]) { fg.beginPath(); fg.moveTo((u0 + sh) * U, Math.log(R0 / r0f) * U / 6.28319); fg.lineTo((u1 + sh) * U, Math.log(R1 / r0f) * U / 6.28319); fg.stroke(); } } }
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = THREE.RepeatWrapping; const A2 = 128, B2 = 14, gp = [], gu = [], gi = []; for (let b = 0; b <= B2; b++) for (let a = 0; a <= A2; a++) { const R2 = r0f * Math.exp(Math.log(r1f / r0f) * b / B2), an = a / A2 * 6.28319; gp.push(Math.cos(an) * R2, 0, Math.sin(an) * R2); gu.push(a / A2, 1 - b / B2); if (a < A2 && b < B2) { const q = b * (A2 + 1) + a; gi.push(q, q + 1, q + A2 + 1, q + 1, q + A2 + 2, q + A2 + 1); } }
    const fgG = new THREE.BufferGeometry(); fgG.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); fgG.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2)); fgG.setIndex(gi); fgG.computeVertexNormals(); if (fgG.attributes.normal.getY(3) < 0) { for (let q = 0; q < gi.length; q += 3) { const t = gi[q + 1]; gi[q + 1] = gi[q + 2]; gi[q + 2] = t; } fgG.setIndex(gi); fgG.computeVertexNormals(); }
    const fl = new THREE.Mesh(fgG, groundMat({ color: grass, alphaMap: ft, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }, site, era, Rc)); fl.position.y = -.12; root.add(fl);
    const fw = new THREE.Mesh(new THREE.RingGeometry(S * .96, r1f, 64, 4), waterMat); fw.rotation.x = -Math.PI / 2; fw.position.y = -.5; root.add(fw); }
  // --- the real built-up footprint, scaled to the city of this year ---
  const s = RrealY / geo.R, U = 1024, cu = document.createElement('canvas'); cu.width = cu.height = U; const u = cu.getContext('2d');
  const PU = (xr, yr) => { const [x, z] = s < .62 ? warp(xr, yr) : warp(ox + (xr - ox) * s, oy + (yr - oy) * s); return [(x + S) / (2 * S) * U, (z + S) / (2 * S) * U]; };
  u.fillStyle = '#000'; u.fillRect(0, 0, U, U); u.fillStyle = '#fff';
  const old = s < .62, wP = seedOf(c.n) % 97, wob = a => Rc * (.93 + .075 * Math.sin(a * 2 + wP) + .06 * Math.sin(a * 3 + wP * 1.7) + .045 * Math.sin(a * 5 + wP * 2.3)); if (old) { u.save(); u.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.28319, x = Math.cos(a) * wob(a), z = Math.sin(a) * wob(a); u[i ? 'lineTo' : 'moveTo']((x + S) / (2 * S) * U, (z + S) / (2 * S) * U); } u.closePath(); u.clip(); }
  if (geo.urban.length) for (const poly of geo.urban) { u.beginPath(); for (const ring of poly) { for (let i = 0; i < ring.length; i += 2) { const [px, py] = PU(ring[i], ring[i + 1]); i ? u.lineTo(px, py) : u.moveTo(px, py); } u.closePath(); } u.fill('evenodd'); }
  else { u.beginPath(); u.arc(U / 2, U / 2, Rc / (2 * S) * U, 0, 7); u.fill(); }
  if (old) { u.beginPath(); u.arc(U / 2, U / 2, Rc * .72 / (2 * S) * U, 0, 7); u.fill(); u.restore(); }
  u.beginPath(); u.arc(U / 2, U / 2, Rc * 0.32 / (2 * S) * U, 0, 7); u.fill(); // the historic core is always there
  const um = u.getImageData(0, 0, U, U).data;
  { // the same footprint and the parks, softened, tell the ground where the town is; the coast, softened, tells the water where the shallows are
    const mk = document.createElement('canvas'); mk.width = mk.height = 1024; const q = mk.getContext('2d'), im = q.createImageData(1024, 1024), R2 = Rc * 1.9; for (let i = 0; i < 1024 * 1024; i++) { const x = (i % 1024 + .5) / 1024 * 2 * S - S, z = ((i >> 10) + .5) / 1024 * 2 * S - S; im.data[i * 4] = um[i * 4] > 128 && Math.hypot(x, z) < R2 ? 255 : 0; im.data[i * 4 + 1] = pkd[i * 4] > 200 ? 255 : pkd[i * 4] > 60 ? 128 : 0; im.data[i * 4 + 3] = 255; } q.putImageData(im, 0, 0);
    const soft = (src, px, size) => { const o = document.createElement('canvas'); o.width = o.height = size; const w = o.getContext('2d'); w.filter = `blur(${px}px)`; w.drawImage(src, 0, 0, size, size); const t = new THREE.CanvasTexture(o); t.flipY = false; return t; };
    out.landMat = landMesh.material; const mu = landMesh.material.userData.u; mu.uUrb.value = soft(mk, 1.5, 1024); mu.uHasU.value = 1; mu.uS.value = S; mu.uRc.value = Rc; if (irC) { mu.uIrr.value = soft(irC, 7, 512); mu.uHasI.value = 1; } const wu = waterMat.userData.u; if (wu) { wu.uSh.value = soft(cv, Math.max(1, 9 / (2 * S) * 1024), 1024); wu.uHas.value = 1; wu.uS.value = S; wu.uFoam.value = geo.coastal ? .34 : .08; wu.uRw.value = popK > 14 ? Rc : 0; } }
  out.inUrban = (x, z) => { const px = Math.floor((x + S) / (2 * S) * U), py = Math.floor((z + S) / (2 * S) * U); if (px < 0 || py < 0 || px >= U || py >= U) return false; return um[(py * U + px) * 4] > 128 && Math.hypot(x, z) < Rc * 1.9; };
  // --- derived site facts used elsewhere: main water direction, nearest river ---
  let wx = 0, wz = 0, nw = 0, tot = 0; for (let a = 0; a < 64; a++) for (let rr = 0.3; rr <= 1.8; rr += 0.25) { const x = Math.cos(a / 64 * 6.283) * Rc * rr, z = Math.sin(a / 64 * 6.283) * Rc * rr; tot++; if (out.isWater(x, z)) { wx += x; wz += z; nw++; } }
  site.water = nw > tot * 0.04 ? (() => { const L = Math.hypot(wx, wz) || 1; return { x: wx / L, z: wz / L }; })() : null;
  site.river = null; let best = Rc * 0.9;
  for (const rv of rivers) for (let i = 0; i + 1 < rv.pts.length; i++) { const [ax, az] = rv.pts[i], [bx, bz] = rv.pts[i + 1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1, t = clamp01((-ax * vx - az * vz) / L2), d = Math.hypot(ax + t * vx, az + t * vz);
    if (d < best) { best = d; const L = Math.sqrt(L2); site.river = { ang: Math.atan2(vz, vx), rank: rv.rank }; built.riverInfo = { ca: vx / L, sa: vz / L, w: rv.w, px: ax + t * vx, pz: az + t * vz, line: rv }; } }
  out.rivers = rivers.filter(rv => rv.pts.some(([x, z]) => Math.hypot(x, z) < Rc * 2.5));
  if (site.river) out.theta = site.river.ang + (seedOf(c.n) % 2 ? 0 : Math.PI / 2); // streets tend to run along / across the river
  if (plan && plan.theta != null) out.theta = plan.theta;
  // --- major roads (real alignments): country roads in the past, motorways from the 1950s ---
  out.roads = geo.roads.map(rd => { const pts = []; for (let i = 2; i < rd.length; i += 2) { pts.push(warp(rd[i], rd[i + 1])); if (i + 3 < rd.length) for (let t = 1; t < 3; t++) pts.push(warp(rd[i] + (rd[i + 2] - rd[i]) * t / 3, rd[i + 1] + (rd[i + 3] - rd[i + 1]) * t / 3)); } return { exp: rd[0], rank: rd[1], pts }; }).filter(r => r.pts.some(([x, z]) => Math.abs(x) < S && Math.abs(z) < S));
  const hwMask = document.createElement('canvas'); hwMask.width = hwMask.height = 1024; const hm = hwMask.getContext('2d'); hm.strokeStyle = '#fff'; hm.lineCap = 'round';
  const motor = era >= 3 && y >= 1955 ? out.roads.filter(r => r.exp) : [];
  hm.lineWidth = 30 / (2 * S) * 1024; for (const rd of motor) { hm.beginPath(); rd.pts.forEach(([x, z], i) => { const px = (x + S) / (2 * S) * 1024, py = (z + S) / (2 * S) * 1024; i ? hm.lineTo(px, py) : hm.moveTo(px, py); }); hm.stroke(); }
  out.high = null; if (motor.length) { const sc = document.createElement('canvas'); sc.width = sc.height = 1024; const q = sc.getContext('2d'); q.filter = 'blur(1.5px)'; q.drawImage(hwMask, 0, 0); const D = q.getImageData(0, 0, 1024, 1024).data, K = new Uint8Array(1024 * 1024); for (let i = 0; i < K.length; i++) K[i] = D[i * 4]; // the motorway lies on a low bank: whoever crosses it goes up and down again
    out.high = (x, z) => { const px = (x + S) / (2 * S) * 1024 - .5, py = (z + S) / (2 * S) * 1024 - .5, i = Math.floor(px), j = Math.floor(py); if (i < 0 || j < 0 || i > 1022 || j > 1022) return 0; const a = px - i, b = py - j, k = j * 1024 + i, v = (K[k] * (1 - a) + K[k + 1] * a) * (1 - b) + (K[k + 1024] * (1 - a) + K[k + 1025] * a) * b; return v < 30 ? 0 : .84 * smooth(40, 170, v); }; }
  if (plan) { hm.strokeStyle = '#fff'; for (const l of plan.lines) if (l.k === 'blvd' || l.k === 'road' || l.k === 'wall') strokeScene(hm, 1024, l.pts, l.w + 8); }
  const hmd = hm.getImageData(0, 0, 1024, 1024).data;
  out.onMotorway = (x, z) => { const px = Math.floor((x + S) / (2 * S) * 1024), py = Math.floor((z + S) / (2 * S) * 1024); return px >= 0 && py >= 0 && px < 1024 && py < 1024 && hmd[(py * 1024 + px) * 4] > 100; };
  out.ways = []; const extraG = [], ribbons = [], mway = [], col = era >= 2 ? '#6d6a63' : '#b59f77';
  // roads run on land, cross narrow water on bridges and stop at wide water unless the age could span it
  const highroad = (pts, w, yy, cl, exp) => { const P2 = []; for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L > 4000 || (Math.max(Math.abs(ax), Math.abs(az)) > S * 1.05 && Math.max(Math.abs(bx), Math.abs(bz)) > S * 1.05)) { P2.push(null); continue; } const n = Math.max(1, Math.ceil(L / 10)); for (let k = 0; k < n; k++) P2.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); if (i + 2 === pts.length) P2.push([bx, bz]); }
    let run = [], wet = false, chain = []; const long = y >= 1970 && exp ? 900 : y < 1780 ? 85 : y < 1870 ? 130 : 180, LBG = BRIDGES[c.n] && y < 1975 ? BRIDGES[c.n].filter(b => y >= b[2]).map(b => out.ll(b[0], b[1])) : null, RUNS = [], lenOf = q => { let L = 0; for (let i = 0; i + 1 < q.length; i++) L += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); return L; }, spans = (q, L) => L <= long && !(LBG && L > 24 && !LBG.some(p => { const m = q[q.length >> 1]; return Math.hypot(p[0] - m[0], p[1] - m[1]) < 40; })), flush = () => { if (exp) { if (run.length > 1) RUNS.push({ run, wet }); else RUNS.push(null); run = run.length ? [run[run.length - 1]] : []; return; } lay(); }, cutW = () => { if (chain.length > 8) out.ways.push({ pts: chain, w, exp: !!exp }); chain = []; }, link = (q, f) => { let d = 0; q.forEach((p, i) => { if (i) d += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]); const e = chain[chain.length - 1]; if (e && Math.hypot(e[0] - p[0], e[1] - p[1]) > 14) cutW(); if (!chain.length || i) chain.push([p[0], p[1], f(d)]); }); }, lay = () => { if (run.length > 1) { const L = lenOf(run);
        if (!wet) { link(run, () => yy); (exp ? mway : ribbons).push(ribbon(run, w, yy, cl)); if (exp) { mway.push(ribbon(run, 1.5, yy + .08, '#8f8d80')); for (const o of [-1, 1]) for (const [q, ww, c2] of [[w * .46, .5, '#d8d6cc'], [w * .25, .32, '#bdbbb2']]) mway.push(ribbon(run.map(([x, z], i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * q * o, z + (b[0] - a[0]) / l * q * o]; }), ww, yy + .08, c2)); } }
        else if (spans(run, L) && !out.isWater(...run[0]) && !out.isWater(...run[run.length - 1]) /* a road that ends in the river gets no half bridge */) { const rise = exp && L < 110 ? .30 + L * .012 : Math.min(exp ? 9 : 5, .9 + L * .026), ramp = Math.max(12, Math.min(L * .5, 70)), hAt = d => { const u = Math.max(0, Math.min(1, Math.min(d, L - d) / ramp)); return rise * u * u * (3 - 2 * u) + yy; }, bc = era >= 3 ? '#a5a39c' : era === 2 ? '#7d7f80' : '#b5a88f', Q3 = []; link(run, hAt); let d = 0, pr = 14;
          for (let i = 0; i + 1 < run.length; i++) { const [ax, az] = run[i], [bx, bz] = run[i + 1], l = Math.hypot(bx - ax, bz - az) || .1, m = Math.max(1, Math.round(l / 5)); for (let k = 0; k < m; k++) Q3.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m, hAt(d + l * k / m)]); d += l; if (d > pr && L - d > 6) { pr = d + 24; const h = hAt(d); extraG.push(at(paint(new THREE.BoxGeometry(w * .72, h + 3, 1.8), bc), bx, h / 2 - 2.3, bz, 0, Math.atan2(bx - ax, bz - az))); } if (i + 2 === run.length) Q3.push([bx, bz, hAt(L)]); }
          extraG.push(beamWay(Q3, w, .9, 0, -.9, cl), beamWay(Q3, .6, 1.5, w / 2, -.75, bc), beamWay(Q3, .6, 1.5, -w / 2, -.75, bc)); if (exp) { extraG.push(beamWay(Q3, 1.5, .05, 0, .03, '#8f8d80')); for (const o of [-1, 1]) for (const [q, ww, c2] of [[w * .46, .5, '#d8d6cc'], [w * .25, .32, '#bdbbb2']]) extraG.push(beamWay(Q3, ww, .05, q * o, .03, c2)); } } } run = run.length ? [run[run.length - 1]] : []; };
    for (const q of P2) { if (!q) { flush(); RUNS.push(null); run = []; continue; } const w2 = out.isWater(q[0], q[1]); if (run.length && w2 !== wet) { if (!w2) run.push(q); flush(); } wet = w2; run.push(q); } flush();
    if (exp) RUNS.forEach((o, i) => { if (!o) return; let q = o.run; if (!o.wet) { const sea = k => RUNS[k] && RUNS[k].wet && !spans(RUNS[k].run, lenOf(RUNS[k].run)), a = sea(i - 1), b = sea(i + 1), cut = l => { let d = 0, k = 0; while (k + 2 < l.length && d < 52) { d += Math.hypot(l[k + 1][0] - l[k][0], l[k + 1][1] - l[k][1]); k++; } return l.slice(k); }; if (a) q = cut(q); if (b) q = cut(q.slice().reverse()).reverse(); if ((a && b && lenOf(q) < 260) || q.length < 2 || ((a || b) && lenOf(q) < 60)) return; } run = q; wet = o.wet; lay(); }); cutW(); };
  for (const rd of (era >= 3 && y >= 1955 ? motor : out.roads.filter(r => !r.exp && r.rank <= 4 && r.pts.some(([x, z]) => Math.hypot(x, z) < Rc * 2.2)))) { const w = rd.exp && era >= 3 ? 22 : era >= 2 ? 8 : 6; highroad(rd.pts, w, rd.exp && era >= 3 ? 0.9 : 0.16, era >= 3 && rd.exp ? '#6d6c69' : col, rd.exp && era >= 3); } out.waysN = out.ways.length;

  if (plan) for (const l of plan.lines) {
    if (l.k === 'blvd' || l.k === 'road') { highroad(l.pts, l.w, 0.22, era >= 3 ? '#605f5d' : era === 2 ? '#77736a' : '#b8a67f', false);
      if (l.tree || l.k === 'blvd') for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
        if (l.tree) for (let t = 0; t < L; t += 11) for (const sd of [-1, 1]) out.parkTrees.push([ax + (bx - ax) * t / L + nx * sd * (l.w / 2 - 2), az + (bz - az) * t / L + nz * sd * (l.w / 2 - 2), 0.75, 1]);
        if (l.w > 30) extraG.push(ribbon([[ax, az], [bx, bz]], 3, 0.32, era >= 2 ? '#d8d3c6' : '#a89870')); } }
    if (l.k === 'wall' && /Berlin Wall/.test(l.name || '')) { ribbons.push(ribbon(l.pts, l.w, 0.24, '#c9c6bd')); for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, a = Math.atan2(bz - az, bx - ax), nx = -(bz - az) / L, nz = (bx - ax) / L;
        for (const o of [-l.w * 0.35, l.w * 0.35]) extraG.push(box(L + 1, 3.6, 0.6, '#e4e1d8', 0, 0, 0).rotateY(-a).translate((ax + bx) / 2 + nx * o, 0, (az + bz) / 2 + nz * o));
        for (let t = 0; t < L; t += 160) extraG.push(box(4, 11, 4, '#d6d2c6', ax + (bx - ax) * t / L, 0, az + (bz - az) * t / L)); }
      built.notes.push('The Berlin Wall and its death strip (1961–1989)'); }
    else if (l.k === 'wall' && l.st) { (out.wallSets ||= []).push(l); { let run = []; const cut = () => { if (run.length > 1) ribbons.push(ribbon(run, l.st === 2 ? 40 : l.w * .8, .2, l.st === 2 ? '#7c8f58' : l.st === 4 || site.desert ? '#b39a6c' : '#94946a')); run = []; }; for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8)); for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (out.isWater(x, z) || out.isWater(x + 9, z) || out.isWater(x - 9, z) || out.isWater(x, z + 9) || out.isWater(x, z - 9)) cut(); else run.push([x, z]); } } cut(); } built.notes.push(`${l.name}, on ${/walls\b|bastions|ramparts|fortifications|forts\b|vold\b/i.test(l.name) ? 'their' : 'its'} real line`); }
    else if (l.k === 'wall') { // older masonry walls and ramparts: an earth glacis, a stone curtain wall and towers
      const ww = Math.min(14, Math.max(6, l.w * 0.22));
      ribbons.push(ribbon(l.pts, l.w, 0.2, '#8f9a6a'));
      for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, a = Math.atan2(bz - az, bx - ax);
        const m = Math.max(1, Math.round(L / 12)); for (let q = 0; q < m; q++) (out.wallSegs ||= []).push([ax + (bx - ax) * (q + .5) / m, az + (bz - az) * (q + .5) / m, -a, L / m / 12 * 1.01, Math.min(2.2, ww / 4)]);
        for (let t = 0; t < L; t += 84) (out.wallTowers ||= []).push([ax + (bx - ax) * t / L, az + (bz - az) * t / L, -a]); }
      built.notes.push(`${l.name}: the old fortifications, on their real line`); } }
  if (out.hills && ribbons.length) { const g = merge(ribbons), P = g.attributes.position; out.drape = () => { const h = out.hills.h; for (let i = 0; i < P.count; i++) { const y = h(P.getX(i), P.getZ(i)); if (y > .25) P.setY(i, P.getY(i) + y + .45); } g.computeBoundingSphere(); P.needsUpdate = true; const N = g.attributes.normal; for (let i = 0; i < P.count; i += 3) { const ax = P.getX(i + 1) - P.getX(i), ay = P.getY(i + 1) - P.getY(i), az = P.getZ(i + 1) - P.getZ(i), bx = P.getX(i + 2) - P.getX(i), by = P.getY(i + 2) - P.getY(i), bz = P.getZ(i + 2) - P.getZ(i); let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1, q = ny < 0 ? -1 : 1; if (l > 1e-4) for (let k = 0; k < 3; k++) N.setXYZ(i + k, nx / l * q, ny / l * q, nz / l * q); } }; const rm = new THREE.Mesh(g, vmat({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 })); rm.receiveShadow = true; root.add(rm); ribbons.length = 0; } // laid over the slopes once the ground is finished
  ribbons.push(...mway, ...extraG);
  if (ribbons.length) { const rm = new THREE.Mesh(merge(ribbons), vmat({ roughness: 0.95 })); rm.receiveShadow = true; root.add(rm); }
  out.motorways = motor;
  if (motor.length) built.notes.push('Motorways on their real routes');
  else if (out.roads.length) built.notes.push(era <= 1 ? 'Country roads on their real routes' : 'Main roads on their real routes');
  if (geo.coastal || geo.lakes.length || rivers.length) built.notes.push('Coastline, rivers and lakes from real map data');
  if (plan && plan.names.length) built.notes.push('Real plan: ' + plan.names.slice(0, 6).join(', ') + (plan.names.length > 6 ? '…' : '') + (plan.src === 'wd' ? ' (shapes from OpenStreetMap, years from Wikidata and city histories)' : plan.src === 'wdpt' ? ' (places and years from Wikidata; sizes approximate)' : ''));
  if (geo.urban.length) built.notes.push(`City outline: today's real built-up area, shrunk to its ${y} size`);
  return out;
}
function ribbon(pts, w, yy, colr) { // flat strip along a polyline
  const pos = [], c0 = C(colr), cols = [];
  for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L * w / 2, nz = dx / L * w / 2;
    pos.push(ax + nx, yy, az + nz, bx + nx, yy, bz + nz, bx - nx, yy, bz - nz, ax + nx, yy, az + nz, bx - nx, yy, bz - nz, ax - nx, yy, az - nz); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = pos.length / 3, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ca[i * 3] = c0.r; ca[i * 3 + 1] = c0.g; ca[i * 3 + 2] = c0.b; } g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  // make the normals face up regardless of winding
  const nr = g.attributes.normal.array; for (let i = 0; i < nr.length; i += 3) { nr[i] = 0; nr[i + 1] = 1; nr[i + 2] = 0; }
  return g;
}

// ===================== BUILD =====================
function clearScene() {
  systems = []; pick = []; emitters = []; FLOCK.length = 0; flkP.set(1e9, 0, 0);
  if (root) { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); scene.remove(root); }
  root = new THREE.Group(); scene.add(root);
}
function build(c0, y) { const c = styled(c0, y);
  clearScene();
  const r = rng(seedOf(c.n) + 1), rs = rng(seedOf(c.n)); // stable across years so the city grows in place
  const popK = cityPop(c, y), era = eraOf(y), site = siteOf(c, y), M = materials();
  const fp = c.d.filter(d => d[1] <= y).map(d => d[0]); const ds = new Set(fp);
  const firstY = (() => { for (let yy = 1700; yy <= 2060; yy += 5) if (cityPop(c, yy) >= 1) return yy; return null; })();
  built = { c, y, popK, era, site, ds, notes: [], firstY, landmarks: [], leafs: [], tops: [], cp: c.cp || c.c }; { const [lo, la] = llOf(c.h); setWood(woodsOf(c0.c, la, lo)); }
  // ----- your city: in a campaign, the player's own research and civics shape their cities (ahead of or behind history) -----
  const PZ = (() => { try { if (typeof mode === 'undefined' || mode !== 'campaign' || !state || Math.abs(y - state.year) > 4) return null; if (!playerCities(state.year).includes(c0)) return null; return { techs: state.techs, civics: state.civics, nat: state.nat }; } catch (e) { return null; } })();
  const T = (id, hist) => PZ ? !!PZ.techs[id] : y >= hist, CIV = id => !!(PZ && PZ.civics.includes(id));
  built.PZ = PZ; built.T = T;
  // the player's own city works (stay visible when scrubbing to later years)
  const WK = (() => { try { if (typeof mode === 'undefined' || mode !== 'campaign' || !state || !state.works || !state.works[c.n]) return {}; const o = {}; for (const [k, yy] of Object.entries(state.works[c.n])) if (y >= yy) o[k] = yy; return o; } catch (e) { return {}; } })();
  built.WK = WK;
  if (WK.harbor) ds.add('PORT'); if (WK.univ) ds.add('CAMPUS'); if (WK.terminus) ds.add('RAIL'); if (WK.airport) ds.add('AERO'); if (WK.stadium) ds.add('ENT');
  for (const [k, yy] of Object.entries(WK)) { const w = (typeof WORKS !== 'undefined' ? WORKS : []).find(x => x.id === k); if (w) built.notes.push(`Your ${w.n} (built ${yy}): ${w.look.toLowerCase()}`); }
  if (PZ) { const ahead = [], behind = [], chk = (id, hy, yes, no) => { const has = !!PZ.techs[id]; if (has && y < hy) ahead.push(yes); else if (!has && y >= hy) behind.push(no); };
    chk('electricity', 1882, 'electric light', 'no electric light yet'); chk('railway', 1830, 'railways', 'no railway yet'); chk('automobile', 1900, 'motor cars', 'no motor cars yet');
    chk('flight', 1915, 'an airfield', 'no airfield yet'); chk('solar', 2012, 'solar roofs', 'no solar power yet');
    if (ahead.length || behind.length || CIV('planned') || CIV('green_deal')) built.notes.push(`Your city — built by your own research${ahead.length ? ': ahead of history with ' + ahead.join(', ') : ''}${behind.length ? (ahead.length ? '; ' : ': ') + behind.join(', ') : ''}${CIV('planned') ? '; planned-economy housing estates' : ''}${CIV('green_deal') ? '; Green Deal wind farms' : ''}`); }
  const solarOn = (T('solar', 2012) && y >= 1960) || !!WK.solar, solarP = Math.max(WK.solar ? .5 : 0, Math.min(.8, Math.max(PZ && T('solar', 2012) ? .2 : 0, (y - 2008) / 42 * .8) * (['north', 'na', 'med', 'east'].includes(site.reg) || y > 2035 ? 1 : .45))); // how many roofs carry solar panels
  U.uSett.value = era <= 2 ? 1 : 0; U.uLight.value = T('electricity', 1882) ? 1.15 : y >= 1810 ? 0.8 : 0.55; U.uShop.value = era === 0 ? 0.45 : era === 1 ? 0.8 : 1; U.uModern.value = y >= 1958 ? 1 : 0;
  // ----- real geography (Natural Earth 10m around this city), scaled to the simulated city -----
  let Rc = popK > 0 ? 70 + 60 * Math.pow(popK, 0.28) : 60;
  built.Rc = Rc;
  const dryness = site.desert ? 0 : (landOf(c.c, site.lat, llOf(c.h)[0]) || [0, 0])[1], grass = dryness > .12 ? '#' + new THREE.Color(site.lat < 24 && site.lat > -24 ? '#6b8a4a' : '#7a9152').lerp(new THREE.Color('#b8a468'), Math.min(.9, dryness * 1.75)).getHexString() : site.desert ? '#bd9f6a' : site.lat > 58 ? '#5a7350' : site.lat < 24 ? '#5d8a4a' : site.reg === 'med' || site.reg === 'islam' ? '#9a9a63' : '#6f8f4f';
  const waterMat = waterMaterial(site); built.water = waterMat;
  const nRoot = root.children.length;
  const WK2 = Object.assign({}, WK || {}, { off: GEO[c.n] ? centreOf(c.n, GEO[c.n], LOCK ? 9999 : y) : null, e9: !LOCK }); let G0 = geoSetup(c, y, Rc, popK, site, era, grass, waterMat, WK2);
  if (LOCK && G0.RcEff) { Rc = G0.RcEff; built.Rc = Rc; }
  U.uCityR.value = Math.max(200, Rc); U.uSign.value = signTex(); paintSigns(c, y);
  { // harbour and island cities lose much of their disc to water: give them more room so the land part is as big as it should be
    let land = 0, tot = 0; for (let a = 0; a < 48; a++) for (let rr = 0.15; rr < 1; rr += 0.12) { tot++; if (!G0.isWater(Math.cos(a / 48 * 6.283) * Rc * rr, Math.sin(a / 48 * 6.283) * Rc * rr)) land++; }
    const lf = land / tot; if (lf < 0.8 && popK > 30 && !LOCK) { while (root.children.length > nRoot) root.remove(root.children[root.children.length - 1]); built.notes.length = 0; Rc = Rc / Math.sqrt(Math.max(0.42, lf)); built.Rc = Rc; G0 = geoSetup(c, y, Rc, popK, site, era, grass, waterMat, WK2); } }
  built.G0 = G0;
  const isWater = G0.isWater; built.isWater = isWater; built.geo = G0; built.plazas = G0.plazas || [];
  const thetaGrid = G0.theta != null ? G0.theta : (rs() - 0.5) * 0.6 + (site.water ? Math.atan2(site.water.z, site.water.x) : 0);
  // mountains on the horizon, drawn from the imagination only where no real heights are at hand
  const HL = G0.hills, hill = G0.hill, blocked = (x, z) => isWater(x, z) || hill(x, z) > 1.2, away = built.away = bestSide(HL, site.water ? Math.atan2(-site.water.z, -site.water.x) : .8, Rc, site.water ? 1 : 0, c.n);
  if (HL && HL.topM > 90) built.notes.push(`Real hills and mountains, up to ${Math.round(HL.topM / 50) * 50} m above the town (elevation data from NASA, USGS, NOAA and Copernicus)`);
  if (site.mtn && !RELIEF[c.n]) { root.add(horizonRange(site, seedOf(c.n) + 3)); built.notes.push(`Mountains on the horizon (about ${Math.round(site.mtn.e / 100) * 100} m nearby)`); }
  if (popK < 1) { built.notes.push(firstY ? `Not founded yet — the city appears in the data from about ${firstY}.` : 'No settlement here.'); scatterNature(r, 0, site, isWater); return; }

  // ----- street grid -----
  const B = [34, 42, 52, 64, 64][era], road = [6, 8, 11, 15, 15][era], ct = Math.cos(thetaGrid), st = Math.sin(thetaGrid);
  const toW = (u, v) => [u * ct - v * st, u * st + v * ct];
  built.toW = toW; built.B = B; built.theta = thetaGrid;
  const inside = (x, z) => G0.inUrban(x, z) && !isWater(x, z);
  const reserved = [];
  const reserve = (x, z, rad, bare) => reserved.push([x, z, rad, bare]); // bare: kept free, but not paved
  const isRes = (x, z, pad = 0) => reserved.some(([a, b, rr]) => Math.hypot(x - a, z - b) < rr + pad);
  // district slots
  const landSpot = (rmin, rmax, avoidWater = true, nearWater = false, tries = 80) => {
    for (let k = 0; k < tries; k++) { const a = r() * Math.PI * 2, d = Rc * lerp(rmin, rmax, r()), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (blocked(x, z) || (HL && (hill(x + 24, z) > 6 || hill(x - 24, z) > 6 || hill(x, z + 24) > 6 || hill(x, z - 24) > 6))) continue; if (nearWater && !isWater(x + (site.water ? site.water.x : -st) * 70, z + (site.water ? site.water.z : ct) * 70) && !isWater(x - (site.water ? 0 : -st) * 70, z - (site.water ? 0 : ct) * 70)) continue;
      if (isRes(x, z, 30)) continue; return [x, z]; }
    return null;
  };
  // the great cities have their palaces and cathedrals where they stand: beside the river, on the island, inside the moat
  const placed = (k, rad) => { const p = PLACES[c.n] && PLACES[c.n][k]; if (!p || !G0.ll || (p[2] && y < p[2])) return null; const [x0, z0] = G0.ll(p[0], p[1]); if (Math.hypot(x0, z0) > Rc * 1.15) return null; const free = (x, z) => !isWater(x, z) && hill(x, z) < 9 && !isRes(x, z, Math.min(rad, 40) * .62) && !wonderAt1.some(([a, b, w]) => Math.hypot(a - x, b - z) < w * .92 + rad * .8) && [0, 1, 2, 3, 4, 5].filter(q => isWater(x + Math.cos(q * 1.047) * rad * .62, z + Math.sin(q * 1.047) * rad * .62)).length < 2; for (let q = 0; q <= 170; q += 6) for (let a = 0; a < (q ? 12 : 1); a++) { const x = x0 + Math.cos(a * .5236) * q, z = z0 + Math.sin(a * .5236) * q; if (free(x, z)) return [x, z]; } return null; }, wonderAt1 = []; // where the wonders stand, and how wide they are
  // ----- landmarks for districts -----
  const L = landmarkKit(era, site, c, y, r), lmScale = Math.max(0.85, Math.min(1.4, 0.85 + 0.14 * Math.log10(popK / 50 + 1)));
  // every landmark stands square to the streets with its front towards the opening view
  const camA = away, faceA = [0, 1, 2, 3].map(k => -thetaGrid + k * Math.PI / 2).sort((a, b) => (Math.sin(b) * Math.cos(camA) + Math.cos(b) * Math.sin(camA)) - (Math.sin(a) * Math.cos(camA) + Math.cos(a) * Math.sin(camA)));
  const dry = (g, rad) => { const f = footOf({ obj: g }); if (!f) return; const ca = Math.cos(f.a), sa = Math.sin(f.a), u0 = f.x0 - 5, u1 = f.x1 + 5, v0 = f.z0 - 5, v1 = f.z1 + 12, X = g.position.x, Z = g.position.z, wet = (x, z, lim) => { let n = 0; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { const u = lerp(u0, u1, i / 5), v = lerp(v0, v1, j / 5), px = x + u * ca + v * sa, pz = z - u * sa + v * ca; if (isWater(px, pz) && ++n >= lim) return n; } for (const [a, b, w] of wonderAt1) { const dx = a - x, dz = b - z, u = dx * ca - dz * sa, v = dx * sa + dz * ca, e = w * .62; if (u > u0 - e && u < u1 + e && v > v0 - e && v < v1 + e - 6) { n += 3 + Math.round(3 * Math.min(u - u0 + e, u1 + e - u, v - v0 + e, v1 + e - v) / 20); if (n >= lim) return n; } } return n; };
    let bw = wet(X, Z, 99), b = null; if (bw < 2) return; for (let q = 8; q <= 320 && bw; q += 8) for (let a = 0; a < 20; a++) { const x = X + Math.cos(a * .314) * q, z = Z + Math.sin(a * .314) * q; if (blocked(x, z) || isRes(x, z, rad * .62) || hill(x, z) > 9) continue; const w = wet(x, z, bw); if (w < bw) { bw = w; b = [x, z]; if (!w) break; } } if (b) g.position.set(b[0], 0, b[1]); }; // the whole footprint on dry ground and clear of the sights: no palace with one wing in the river, no column in its hall
  const settle = (g, turn = 0, rad = 0) => { g.rotation.y = faceA[turn]; if (rad) dry(g, rad); for (const e of g.userData.emit || []) { const v = v3(...e).multiplyScalar(g.scale.x).applyAxisAngle(v3(0, 1, 0), g.rotation.y); emitters.push({ x: g.position.x + v.x, z: g.position.z + v.z, h: v.y }); } root.add(g); return g; };
  const DIST = [
    ['GOV', 0.05, 0.22, 60], ['FAITH', 0.08, 0.3, 45], ['CULTURE', 0.1, 0.35, 45], ['CAMPUS', 0.25, 0.55, 75], ['FINANCE', 0, 0, 0],
    ['PORT', 0.3, 0.9, 0], ['INDUSTRY', 0.55, 0.95, 85], ['MOTOR', 0.6, 1.0, 110], ['RAIL', 0.3, 0.6, 70], ['ENERGY', 0.85, 1.2, 100],
    ['AERO', 1.45, 1.7, 0], ['MIL', 0.7, 1.0, 70], ['ENT', 0.45, 0.8, 80], ['MEDIA', 0.35, 0.7, 36], ['PHARMA', 0.55, 0.9, 60], ['TECH', 0.65, 1.0, 90], ['MINING', 1.1, 1.4, 70]];
  // the wonders of the world keep their true places: every other landmark makes room for them
  const WSPOT = new Map(); for (const w0 of WONDERS) { const own = wonderOwner(w0, y); if (!own || (w0.until && y >= w0.until)) continue; const mv = (w0.site || []).filter(m => y >= m[0]).pop(), w = mv ? { ...w0, lat: mv[1], lon: mv[2] } : w0; const [wx, wy] = wonderXY(w); const dkm = Math.hypot(wx - c.x, wy - c.y); if (dkm > R * 1.9) continue;
    let s = null, island = false;
    { const [dx, dz] = G0.ll ? G0.ll(w.lat, w.lon) : [Rc * 0.3, 0]; // real offset from the centre
      if (Math.hypot(dx, dz) < Rc * 2.2) { s = [dx, dz]; if (isWater(dx, dz)) { if (w.id === 'liberty') island = true; else if (!BRIDGE.has(w.id)) { let ok = null; for (let rr = 10; rr < 300 && !ok; rr += 10) for (let a2 = 0; a2 < 12 && !ok; a2++) { const qx = dx + Math.cos(a2 * 0.52) * rr, qz = dz + Math.sin(a2 * 0.52) * rr; if (!isWater(qx, qz)) ok = [qx, qz]; } s = ok || s; } } } }
    if (SPAN.has(w.id) && s && !isWater(s[0], s[1])) { let ok = null; for (let rr = 15; rr < 480 && !ok; rr += 15) for (let a2 = 0; a2 < 20 && !ok; a2++) { const qx = s[0] + Math.cos(a2 * .314) * rr, qz = s[1] + Math.sin(a2 * .314) * rr; if (!isWater(qx, qz)) continue; const cr = crossing(qx, qz, isWater); if (cr && cr.L > 90 && cr.L < 520) ok = [qx, qz]; } if (ok) s = ok; } // the strait lies a little beside the place on the map
    if (!s) s = landSpot(0.1, 0.55) || [Rc * 0.3, 0];
    if (HL && w.id === 'cristoredentor') { let m = 0, p = null; for (let rr = 0; rr <= 96; rr += 8) for (let a2 = 0; a2 < (rr ? 20 : 1); a2++) { const qx = s[0] + Math.cos(a2 * .314) * rr, qz = s[1] + Math.sin(a2 * .314) * rr, v = hill(qx, qz) - rr * .22; if (v > m) { m = v; p = [qx, qz]; } } if (m > 26) { wonderAt1.push([p[0], p[1], 14]); WSPOT.set(w0, { w, s: p, island, peak: hill(p[0], p[1]) }); continue; } } // on the top of the real mountain
    const o = wonderGeo(w.id, y), rad = !o ? 24 : BRIDGE.has(w.id) ? 24 : w.id === 'hwaseong' ? 118 : w.id === 'cristoredentor' ? 112 : Math.max(26, Math.min(92, o.w * .56));
    if (!BRIDGE.has(w.id) && !island && isRes(s[0], s[1], rad * .8)) { let ok = null; for (let rr = 8; rr < 260 && !ok; rr += 8) for (let a2 = 0; a2 < 16 && !ok; a2++) { const qx = s[0] + Math.cos(a2 * .3927) * rr, qz = s[1] + Math.sin(a2 * .3927) * rr; if (!isWater(qx, qz) && !isRes(qx, qz, rad * .8) && [0, 1, 2, 3, 4, 5].filter(q => isWater(qx + Math.cos(q * 1.047) * rad * .6, qz + Math.sin(q * 1.047) * rad * .6)).length < 2) ok = [qx, qz]; } if (ok) s = ok; } // two wonders side by side do not stand in each other
    reserve(s[0], s[1], rad); if (!BRIDGE.has(w.id)) wonderAt1.push([s[0], s[1], rad]); WSPOT.set(w0, { w, s, island }); }
  // the famous sights of the great cities at their true places, in their own years (marks.js)
  const SEE = []; if (G0.ll) for (const [id, name, la, lo, y0, y1, k0, as, dir, o9 = {}] of SIGHTS[c.n] || []) { if (y < y0 || y >= y1) continue; const o = id.startsWith('cm:') ? cityModel(id.slice(3), {}) : markGeo(id, y); if (!o) continue;
    let [x, z] = G0.ll(la, lo), d = Math.hypot(x, z), peak = 0; if (o9.span) { const cr = d < Rc * 1.5 && crossing(x, z, isWater); if (cr && cr.L < 420) SEE.push({ id, name, o, x: x + cr.dx * cr.c, z: z + cr.dz * cr.c, k: Math.max(.34, Math.min(1.1, cr.L * 1.04 / o9.span)), cr, peak: 0 }); continue; } const far = Rc * (o9.far || 2.1); if (d > far) { if (!o9.far) continue; x *= far / d; z *= far / d; d = far; }
    if (id === 'geneve' || id === 'jeddah') { const wet = (a, b) => isWater(a, b) && [0, 1, 2, 3, 4, 5].every(q => isWater(a + Math.cos(q * 1.0472) * 15, b + Math.sin(q * 1.0472) * 15)); if (!wet(x, z)) { let ok = null; for (let rr = 6; rr < 1300 && !ok; rr += 6) for (let a2 = 0; a2 < 40 && !ok; a2++) { const qx = x + Math.cos(a2 * .1571) * rr, qz = z + Math.sin(a2 * .1571) * rr; if (wet(qx, qz)) ok = [qx, qz]; } if (!ok) continue; [x, z] = ok; d = Math.hypot(x, z); } } // fountains rise out of the water
    const k = o9.tall ? k0 : k0 * Math.max(.6, Math.min(1, 1.5 * G0.scaleAt(G0.rOf ? G0.rOf(d) : 0) * 1.25)), w2 = o.w * k * .5, rad = Math.min(150, w2 * (o9.tall ? 1.1 : .98));
    if (o9.top && HL) { let m = 0, p = null; for (let rr = 0; rr <= 130; rr += 10) for (let a2 = 0; a2 < (rr ? 20 : 1); a2++) { const qx = x + Math.cos(a2 * .314) * rr, qz = z + Math.sin(a2 * .314) * rr, v = hill(qx, qz) - rr * .12; if (v > m) { m = v; p = [qx, qz]; } } if (m > 5) { [x, z] = p; let s = 0; for (let q = 0; q < 8; q++) s += hill(x + Math.cos(q * .785) * w2 * .6, z + Math.sin(q * .785) * w2 * .6); peak = Math.max(4, s / 8 * .6 + hill(x, z) * .4); } }
    if (!peak && !o9.sea) { const bad = (a, b) => isWater(a, b) || isRes(a, b, rad * .72) || [0, 1, 2, 3, 4, 5, 6, 7].filter(q => isWater(a + Math.cos(q * .785) * rad * .7, b + Math.sin(q * .785) * rad * .7)).length > 1; if (bad(x, z)) { let ok = null; for (let rr = 8; rr < 320 && !ok; rr += 8) for (let a2 = 0; a2 < 24 && !ok; a2++) { const qx = x + Math.cos(a2 * .2618) * rr, qz = z + Math.sin(a2 * .2618) * rr; if (!bad(qx, qz)) ok = [qx, qz]; } if (!ok) continue; [x, z] = ok; } }
    if (!peak && (!o9.sea || id in EDGE) && id !== 'geneve' && id !== 'jeddah') { const b = o.geo.boundingBox, ry = dir == null ? faceA[0] : Math.PI - dir * Math.PI / 180, ca = Math.cos(ry), sa = Math.sin(ry), wet = (X, Z, lim) => { let n = 0; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const u = lerp(b.min.x, b.max.x, i / 6) * k, v = lerp(b.min.z, b.max.z, j / 6) * k; if (isWater(X + u * ca + v * sa, Z - u * sa + v * ca) && ++n >= lim) return n; } return n; }; let bw = wet(x, z, 99), ok = null; if (o9.sea) { const x0 = x, z0 = z, cost = (a, b, d) => Math.abs(wet(a, b, 99) / 49 - EDGE[id]) * 260 + d; let m = cost(x, z, 0); for (let rr = 6; rr <= 330 && rr < m; rr += 6) for (let a2 = 0; a2 < 24; a2++) { const qx = x0 + Math.cos(a2 * .2618) * rr, qz = z0 + Math.sin(a2 * .2618) * rr; if (isRes(qx, qz, rad * .5)) continue; const w = cost(qx, qz, rr); if (w < m) { m = w; ok = [qx, qz]; } } if (ok) [x, z] = ok; } else if (bw > 2 && bw < 42) { const x0 = x, z0 = z; for (let rr = 4; rr <= 150 && bw > 1; rr += 4) for (let a2 = 0; a2 < 24; a2++) { const qx = x0 + Math.cos(a2 * .2618) * rr, qz = z0 + Math.sin(a2 * .2618) * rr; if (isRes(qx, qz, rad * .66)) continue; const w = wet(qx, qz, bw); if (w < bw) { bw = w; ok = [qx, qz]; if (w < 2) break; } } if (ok) [x, z] = ok; } } // the smallest step that brings the whole building ashore
    reserve(x, z, rad); wonderAt1.push([x, z, rad]); SEE.push({ id, name, o, x, z, k, as, dir, peak }); }
  built.tv = SEE.some(q => TVT.has(q.id)); // a famous television tower stands here: the broadcasting house needs none of its own
  const seen = k => SEE.some(q => q.as === k);
  for (const l of G0.wallSets || []) for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 14)); for (let k = 0; k < n; k++) reserve(ax + (bx - ax) * k / n, az + (bz - az) * k / n, l.st === 2 ? 19 : 9, 1); } // palaces and stations keep off the town wall
  for (const [k, a, b, rad] of DIST) {
    if (!ds.has(k) || k === 'FINANCE' || seen(k)) continue; if (k === 'ENT' && SEE.some(q => /^(birdsnest|olympic|ctstadium|mabhida|maracana)$/.test(q.id))) continue; // one famous stadium is enough
    if (k === 'PORT') { if (site.water || site.river || (built.geo.rivers || []).length) L.port(root, Rc, built, systems, reserve, isWater, r); continue; }
    if (k === 'AERO') { if (T('flight', 1915) || WK.airport) L.airport(root, Rc, built, systems, reserve, blocked, r); continue; }
    const spot = placed(k, rad * lmScale) || landSpot(a, b) || landSpot(a, b * 1.6);
    if (!spot) continue; const moat = k === 'GOV' && (c.n === 'Beijing' || c.n === 'Tokyo') && G0.scaleAt(0) > .2; // the palace grounds inside the moat
    const g = L[k] ? L[k](spot[0], spot[1], rad) : null; if (g) { g.scale.setScalar(lmScale); settle(g, 0, moat ? 0 : rad * lmScale); spot[0] = g.position.x; spot[1] = g.position.z; built.landmarks.push({ k, x: spot[0], z: spot[1], obj: g }); } reserve(spot[0], spot[1], rad * lmScale * (moat ? 1.5 : 1));
  }
  if (c.n === 'Beijing' && y >= 1959) { const s = placed('GREATHALL', 52); if (s) { reserve(s[0], s[1], 52); const g = L.GREATHALL(s[0], s[1], 52); if (g) { settle(g); built.landmarks.push({ k: 'HALL', name: 'Great Hall of the People', x: s[0], z: s[1], obj: g }); } } } // beside the square, south of the palace
  // generic landmarks every city has: a church / mosque near the centre, a market square
  if (!ds.has('FAITH') && !seen('FAITH') && popK > 5) { const s = placed('FAITH', 35) || landSpot(0.05, 0.25); if (s) { const g = settle(L.FAITH(s[0], s[1], 36), 0, 35), { x, z } = g.position; reserve(x, z, 35); built.landmarks.push({ k: 'FAITH_LOCAL', x, z, obj: g }); } }
  if (!ds.has('GOV') && !seen('GOV') && popK > 40) { const s = placed('GOV', 45) || landSpot(0.02, 0.2); if (s) { const g = settle(L.hall(s[0], s[1], 44), 0, 45), { x, z } = g.position; reserve(x, z, 45); built.landmarks.push({ k: 'HALL', x, z, obj: g }); } }
  const plazaPlates = [], plazaTrees = [], wonderAt0 = [...WSPOT.values()].map(q => q.s).concat(SEE.filter(q => !q.cr).map(q => [q.x, q.z])); for (const [qx, qz, qr, bare] of reserved) if (!bare && Math.hypot(qx, qz) < Rc * 0.75 && qr < 96 && !wonderAt0.some(s => Math.hypot(s[0] - qx, s[1] - qz) < 1)) { const w = qr * 1.9, pc = era >= 2 ? '#bdb7ab' : '#b3a487';
    const T = era >= 2 ? footOf(built.landmarks.find(l => Math.hypot(l.x - qx, l.z - qz) < 1)) : null; if (T) { const ca = Math.cos(T.a), sa = Math.sin(T.a), u0 = T.x0 - 9, u1 = T.x1 + 9, v0 = T.z0 - 9, v1 = T.z1 + 16, W1 = u1 - u0, D1 = v1 - v0, P = (u, v) => [T.x + u * ca + v * sa, T.z - u * sa + v * ca], m = P((u0 + u1) / 2, (v0 + v1) / 2); for (const [e, h, cl] of [[1.6, .30, new THREE.Color(pc).multiplyScalar(.82)], [0, .38, pc]]) plazaPlates.push([m[0], h - .5, m[1], W1 + e * 2, .5, D1 + e * 2, -T.a, cl]); if (!site.desert) for (const s of [0, 1]) for (let q = 0; q < 3; q++) { const u = s ? u1 - 3 - q * 8 : u0 + 3 + q * 8; if (W1 < 34 && q) continue; plazaTrees.push([...P(u, v1 - 3), .62]); if (q) plazaTrees.push([...P(s ? u1 - 3 : u0 + 3, v1 - 3 - q * 8), .62]); } continue; } for (const [k, h, cl] of [[1.04, .30, new THREE.Color(pc).multiplyScalar(.82)], [1, .38, pc]]) { plazaPlates.push([qx, h - .5, qz, w * k, .5, w * k, thetaGrid, cl]); } if (qr >= 34 && !site.desert) for (const s of [-1, 1]) for (const t of [-1, 1]) for (const u of [0, 1]) { const lu = s * w * (.47 - u * .10), lv = t * w * .47; plazaTrees.push([qx + lu * ct - lv * st, qz + lu * st + lv * ct, .62]); } }
  // parish churches / mosques punctuate the skyline, most of all before the age of towers
  const nLocal = Math.min(era <= 2 ? 16 : 8, Math.floor(popK / (era <= 2 ? 90 : 350)));
  for (let k = 0; k < nLocal; k++) { const s = landSpot(0.12, 0.85); if (!s) break; const g = L.PARISH(s[0], s[1], k); if (g) { settle(g, Math.floor(r() * 4), 20); s[0] = g.position.x; s[1] = g.position.z; (built.minor = built.minor || []).push({ x: s[0], z: s[1], obj: g, m: 1 }); } reserve(s[0], s[1], 20); }
  if (nLocal > 2) built.notes.push(site.faith === 'islam' ? 'Neighbourhood mosques and minarets' : site.faith === 'ortho' ? (['GRC', 'CYP', 'SRB', 'BGR', 'MKD', 'MNE', 'GEO', 'ARM'].includes(c.c) ? 'Domed Orthodox parish churches' : 'Onion-domed parish churches') : site.faith === 'east' ? 'Neighbourhood temples and pagodas' : site.faith === 'south' ? 'Neighbourhood temples' : 'Parish church spires');
  built.haze = (era === 1 && steamMills(c.c, y) || era === 2) && (ds.has('INDUSTRY') || ds.has('ENERGY')) && site.reg !== 'med';
  if ((era === 0 || y < 1815) && popK > 30 && !site.water && !G0.wallSegs && !G0.wallSets && !['London', 'Paris', 'Berlin', 'Edinburgh', 'Dublin', 'Madrid', 'Versailles', 'Manchester', 'Birmingham', 'Naples', 'Palermo'].includes(c.n) && !['JPN', 'IRL', 'NOR', 'SWE', 'IDN', 'PHL', 'LKA', 'NLD'].includes(c.c) && site.reg !== 'na' && site.reg !== 'latam') { built.ringW = Rc * .92; L.walls(root, Rc * 0.92, inside, isWater, thetaGrid); built.notes.push('City walls and gates (pre-industrial fortifications)'); }
  if (G0.wallSegs) L.walls(root, 1, inside, () => true, 0, [G0.wallSegs, G0.wallTowers]);
  // wonders in this city
  const LANDW = new Set(['erie', 'gota', 'panama', 'seaway', 'suez', 'kiel', 'hoover', 'aswan', 'itaipu', 'threegorges', 'transcon', 'cpr', 'transsib', 'lmr', 'chunnel', 'hwaseong', 'liberty']);
  for (const [, { w, s, island, peak }] of WSPOT) { if (peak) { const o = wonderGeo(w.id, y), g = L.wonder(w, s[0], s[1]), m = g && g.children.find(q => q.isMesh); if (m) { m.geometry = statue(o); g.position.y = peak - .6; g.rotation.y = faceA[0]; root.add(g); built.landmarks.push({ k: 'WONDER', w, x: s[0], z: s[1], obj: g, peak }); } continue; } let ry = LANDW.has(w.id) || BRIDGE.has(w.id) ? 0 : faceA[0]; // buildings show their front to the opening view, square to the streets
    if (BRIDGE.has(w.id) && s) { const ri = built.riverInfo; ry = ri ? Math.atan2(-ri.ca, -ri.sa) : site.water ? Math.atan2(-site.water.z, site.water.x) : 0; }
    const g = L.wonder(w, s[0], s[1]); if (!g) continue; g.rotation.y = ry;
    if (BRIDGE.has(w.id) && isWater(s[0], s[1])) { const o = wonderGeo(w.id, y), m0 = g.children.find(q => q.isMesh); if (o && m0) { m0.geometry = dryGeo(o); const cr = SPAN.has(w.id) && crossing(s[0], s[1], isWater); if (cr) { s[0] += cr.dx * cr.c; s[1] += cr.dz * cr.c; g.position.set(s[0], 0, s[1]); g.rotation.y = -cr.a; const P = m0.geometry.attributes.position, top = m0.geometry.boundingBox.max.y * .93; let tw = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > top) tw = Math.max(tw, Math.abs(P.getX(i))); const k = tw > 20 ? Math.max(.46, Math.min(1, cr.L * .98 / (tw * 2))) : 1; m0.scale.multiplyScalar(k); /* the rivers of the city plans are narrower than the real ones: the towers stand at the banks */ const l = approaches(m0.geometry, cr.L / k, w.id, cr.land && cr.land.map(v => v / k)); if (l.length) { const am = new THREE.Mesh(merge(l), materials().v); am.scale.setScalar(k); am.castShadow = am.receiveShadow = true; g.add(am); } } } }
    if (island) g.add(new THREE.Mesh(new THREE.CylinderGeometry(34, 38, 3, 24), new THREE.MeshStandardMaterial({ color: '#7a8a5a' })));
    root.add(g); built.landmarks.push({ k: 'WONDER', w, x: s[0], z: s[1], obj: g }); }
  built.spans = SEE.filter(q => q.cr).map(q => [q.x, q.z]); for (const q of SEE) { const g = L.sight(q.o, q.x, q.z, q.k, q.peak); g.rotation.y = q.cr ? -q.cr.a : q.dir == null ? faceA[0] : Math.PI - q.dir * Math.PI / 180; if (q.cr) g.userData.span = 1; root.add(g); if (q.o.h * q.k > 60) built.tops.push([q.x, (q.peak || 0) + q.o.h * q.k, q.z]); built.landmarks.push({ k: q.as || 'SIGHT', sight: q.id, name: q.name, x: q.x, z: q.z, obj: g, peak: q.peak || undefined, span: !!q.cr }); }
  if (SEE.length) built.notes.push('Famous sights: ' + SEE.map(q => q.name).join(', '));
  // statues of the great people you welcomed, around the government square of your capital
  { const S = typeof state !== 'undefined' && state && state.gpDone && state.nat && typeof GREAT !== 'undefined' ? state : null;
    const capOk = S && typeof capital === 'function' && (capital() || {}).n === c.n;
    const ppl = capOk ? GREAT.filter(p => S.gpDone[p.id] && p.y <= y) : [];
    const hub = built.landmarks.find(l => l.k === 'GOV' || l.k === 'HALL');
    if (ppl.length && hub) {
      const parts = [], bronze = '#6d5a3a', base = '#cfc6b2';
      ppl.slice(0, 16).forEach((p, i) => { const a = i / Math.min(16, ppl.length) * Math.PI * 2, rr = 52 * lmScale + (i % 2) * 8, x = hub.x + Math.cos(a) * rr, z = hub.z + Math.sin(a) * rr;
        if (isWater(x, z)) return;
        parts.push(box(6.2, 4.5, 6.2, base, x, 0, z), box(4.8, 0.8, 4.8, '#b9ae96', x, 4.5, z), cyl(1.3, 1.8, 7.3, bronze, x, 5.3, z, 8), sph(1.5, bronze, x, 13.9, z, 1, 10)); });
      if (parts.length) { const m = new THREE.Mesh(merge(parts), materials().v); m.castShadow = true; root.add(m);
        built.notes.push('Statues of your great people around the government square: ' + ppl.slice(0, 16).map(p => p.n).join(', ')); } } }
  // rail line
  // the real network: every line out of this city that is open this year (in a campaign, by your own dates)
  const railTo = (() => { const out = [], open = (a, b, y0, k) => typeof window.netOpenByName === 'function' ? window.netOpenByName(a, b, y0, k) : y0;
    const all = (typeof RAIL_LINES !== 'undefined' ? RAIL_LINES : []).map(([a, b, y0, k]) => ({ a, b, y0, hsr: k === 'hsr', y: open(a, b, y0, k === 'hsr' ? 'hsr' : 'rail') }))
      .concat(typeof state !== 'undefined' && state && state.customNet ? state.customNet.filter(cn => cn.kind !== 'motorway').map(cn => ({ a: cn.a, b: cn.b, y0: cn.y, y: cn.y, hsr: cn.kind === 'hsr' })) : []);
    for (const l of all) { if (l.y > y || (l.a !== c.n && l.b !== c.n)) continue; const o = CITIES.find(x => x.n === (l.a === c.n ? l.b : l.a)); if (!o) continue;
      const ang = Math.atan2(o.y - c.y, o.x - c.x), same = out.find(q => Math.abs(Math.atan2(Math.sin(q.ang - ang), Math.cos(q.ang - ang))) < 0.45);
      if (same) { if (l.hsr && !same.hsr) Object.assign(same, { hsr: true, to: o.n, y: Math.min(same.y, l.y) }); else if (!same.to2 && same.to !== o.n) same.to2 = o.n; continue; }
      out.push({ ang, to: o.n, y: l.y, hsr: l.hsr }); }
    out.sort((p, q) => (q.hsr - p.hsr) || (p.y - q.y)); return out.slice(0, 6).map(l => ({ ...l, to: l.to2 ? l.to + ' and ' + l.to2 : l.to })); })();
  const hasRail = WK.terminus || WK.metro || railTo.length ? true : PZ ? T('railway') && popK > 40 : y >= 1860 && popK > 250 && !(['USA', 'CAN', 'MEX'].includes(c.c) && y >= 1960); // no generic station for a North American city after passenger rail faded, unless a real line serves it
  if (hasRail) L.railway(root, Rc, built, systems, isWater, reserve, railTo, reserved);
  if (HL) { // level ground for the great buildings, the harbour, the airfield, and for the railway as far as the edge of the town: beyond it runs into tunnels
    for (const l of built.landmarks.concat(built.minor || [])) { if (l.peak || l.span || (l.k === 'WONDER' && BRIDGE.has(l.w.id))) continue; const T = l.k === 'AERO' ? null : footOf(l), q = l.k === 'AERO' ? 400 : l.k === 'PORT' ? 130 : T && T.x1 - T.x0 < 420 ? Math.hypot(T.x1 - T.x0, T.z1 - T.z0) / 2 + 6 : 60; HL.level(l.x, l.z, q, l.m ? 34 : 56); } for (const [a, b] of built.quayP || []) HL.level(a, b, 60);
    for (const l of built.rails || []) { const e = Rc * 1.02, a = -Math.min(e, l.e0), b = Math.min(e, l.e1); HL.along(l.px + l.ca * a, l.pz + l.sa * a, l.px + l.ca * b, l.pz + l.sa * b, 17); } }
  if (hasRail && ['USA', 'CAN', 'MEX'].includes(c.c) && y >= 1940) built.notes = built.notes.map(n => n.replace(/^Electric trains/, 'Diesel trains')); // North American railways went diesel, not electric

  // ----- blocks & buildings -----
  const isNA = site.reg === 'na', growth = cityPop(c, y) / Math.max(0.1, cityPop(c, y - 10));
  const finance = ds.has('FINANCE'), downtown = isNA || ['SGP', 'HKG', 'ARE', 'QAT', 'KWT', 'BHR', 'SAU', 'MYS', 'PHL', 'PAN', 'KEN', 'ISR'].includes(c.c); // towers stand in the middle of these, not in a district of their own
  // how tall can it get? (real-world pattern: North American downtowns early; Europe kept historic cores low, towers in business districts)
  const towerCap = (() => {
    if (era <= 1) return 4; { const law = { 'Los Angeles': [1958, 13], Washington: [2061, 12], Boston: [1962, 14], Reykjavik: [2003, 5] }[c.n]; if (law && y < law[0]) { built.low = 1; return law[1]; } } // towns whose law kept the houses low
    if (era === 2) return isNA && popK > 600 && y > 1890 ? (c.c === 'USA' || c.c === 'CAN' ? (c.n === 'New York' ? Math.min(102, 13 + (y - 1890) * 1.75) : Math.min(48, 13 + (y - 1890) * .9) * Math.min(1, .45 + .55 * popK / 3500)) * (c.c === 'CAN' ? .72 : 1) : 12 /* Sydney, Melbourne and the Cape kept their houses low */) : 9;
    const base = isNA ? 32 + 30 * Math.log10(popK / 500 + 1) : finance && y >= 1965 ? 22 + 24 * Math.log10(popK / 800 + 1) : (y >= 1990 && popK > 3000 ? 24 : 14);
    const old = !isNA || y >= 1974 || c.n === 'New York' ? 1e9 : c.c === 'USA' || c.c === 'CAN' ? (40 + Math.max(0, y - 1950) * 2.4) * Math.min(1, .5 + .5 * popK / 3500) : Math.max(12, 12 + (y - 1957) * 2.4); // only New York built to the clouds before the seventies
    return Math.min(old, era === 4 ? 150 : 115, base * (era === 4 ? 1.3 : 1));
  })();
  let towerN = era >= 2 ? Math.round(Math.pow(Math.max(0, popK - 200) / 1000, 0.75) * (isNA ? (finance ? 14 : 6) : finance ? 8 : 3) * (era === 2 ? (isNA ? 0.6 : 0) : 1)) : 0;
  if (built.low) towerN = 0;
  if (WK.skyline || WK.arcology) towerN = Math.max(Math.round(towerN * 2.2), era >= 2 ? 10 : 0);
  arcoOn = !!WK.arcology;
  const lists = { neon: [], old: [], adobe: [], brick: [], stone: [], glass: [], roof: [], hip: [], stepG: [], neckG: [], mansard: [], plate: [], street: [], park: [], tank: [], hut: [], ger: [], glassR: [], deco: [], stack: [], dorm: [], ac: [], awn: [], par: [], rtank: [], dish: [], wash: [], sov: y > 1930 && /^(RUS|UKR|BLR|LVA|LTU|EST|GEO|ARM|AZE|KAZ|UZB|KGZ|TKM|TJK|POL|ROU|BGR|CHN|MNG|PRK)$/.test(c.c) };
  const ottoman = site.reg === 'islam' && site.lat >= 36.5, dOld = era < 2 || !G0.fabric ? .45 : Math.max(.16, Math.min(.86, G0.fabric(Math.min(y, 1914)) / Rc)), DUTCH = c.c === 'NLD' || (c.n === 'Jakarta' && y < 1809) ? 1 : c.c === 'BEL' || ['Hamburg', 'Bremen', 'Gdansk', 'Riga', 'Tallinn', 'Lübeck', 'Rostock', 'Toruń', 'Willemstad', ...(y < 1945 ? ['Königsberg'] : [])].includes(c.n) ? 2 : ['New York', 'Albany'].includes(c.n) && y < 1776 ? 3 : 0, dutchAt = (x, z) => DUTCH && (era < 3 || Math.hypot(x, z) < Rc * dOld * .8) && (DUTCH < 3 || Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 < .45); if (DUTCH && era <= 1) built.notes.push('Brick gables in steps and curves');
  const OLDR9 = ['#a8583f', '#b5654a', '#964c36', '#8a5a44']; // the red tiles of the Balkans
  const OWNPAL = ['NPL', 'BTN'].includes(c.c) && era <= 2 ? ['#a8604a', '#b56a50', '#9a5542', '#b87a5c', '#e6d6bc'] : { Marrakesh: ['#c58560', '#b97752', '#d29670', '#c07c58'], Jaipur: y >= 1876 ? ['#d98e73', '#cf8066', '#e09c82'] : null, Jakarta: y < 1809 ? ['#f2ecdc', '#e9dfc8', '#dcc3a0', '#f6f1e4', '#b9785c', '#efe2c4'] : null, Jodhpur: ['#8fb4d4', '#a7c4dc', '#7ea6ca', '#e9e1cf'], Udaipur: ['#f2ede0', '#e9e1cf'], Tunis: ['#f4f1e8', '#ece7da', '#faf8f1'], Algiers: ['#f4f1e8', '#ece7da', '#faf8f1', '#e4ddcc'], Tripoli: ['#f4f1e8', '#ece7da', '#e6dcc4'], Cádiz: ['#f6f3ea', '#efe6d2', '#f3ead6'], Seville: ['#f4efe2', '#f0dfae', '#f7f3ea', '#e2b98a'], Lisbon: ['#f2ead8', '#efd9a8', '#e8c0a0', '#cfdde0', '#f6f2e8'], Bologna: ['#b5613c', '#c26f45', '#a85634', '#d08a5a'], Toulouse: ['#c4805f', '#cf8f6c', '#b9745a'], Edinburgh: ['#8f8878', '#a39a86', '#7f786a', '#b0a792'], Glasgow: ['#a5705a', '#c2ab84', '#94614e', '#b59c78'], Aberdeen: ['#9a9a98', '#a8a8a4', '#8a8b8a'], Jerusalem: ['#e6d6b0', '#dccb9f', '#ecdfc0'], 'Santa Fe': ['#c99f72', '#bd9166', '#d4ad82', '#b88a5e'], Albuquerque: y < 1885 ? ['#c99f72', '#bd9166', '#d4ad82', '#e6d6bc'] : null, Tucson: y < 1885 ? ['#cfa982', '#c49a70', '#e6d6bc'] : null, Antananarivo: y >= 1869 && era <= 2 ? ['#b5694a', '#a85c42', '#c07a58', '#dcb48c', '#c98a66'] : null, Tbilisi: era <= 2 ? ['#e2cfa8', '#d4bb90', '#efe4cc', '#c9a87c', '#b98f6a'] : null, Yerevan: era <= 2 ? ['#cfa98c', '#b98a72', '#d9bca0', '#a87a66'] : null, Paramaribo: ['#f4f2ea', '#ece8dc', '#f8f6f0'], 'Tel Aviv': ['#f6f3ea', '#efe9da', '#faf8f1', '#ebe2cc'], Valletta: ['#e2cd9c', '#d8c08c', '#ead9b0'], Lhasa: ['#f2efe6', '#ebe6d8', '#f6f3ea', '#d9c7a6'], Kashgar: ['#c9a878', '#d4b588', '#bd9a6a'], Genoa: ['#e0b27a', '#d99a72', '#ecd2a4', '#c98a66'], Nice: ['#e8b98a', '#e0a07a', '#f0d6a4'], Havana: ['#efd9a8', '#a9cbc6', '#e8b8a0', '#f0e8d4', '#9fb8cc'], Cartagena: ['#efc45a', '#d9705a', '#8fb7c9', '#f2e4c9'], Zanzibar: ['#efe8d6', '#e2d6ba', '#f4f0e4'], Mombasa: ['#efe8d6', '#e2d6ba', '#e9dcc0'], Mogadishu: ['#f6f3ea', '#efe8d6', '#faf8f1'], 'St. Petersburg': ['#e4c678', '#d9a86a', '#a8bfa8', '#e8d9b8', '#c98a78'], Vilnius: ['#efdca8', '#e8c8a0', '#cfd8c4'], Salvador: ['#efd9a8', '#8fb7c9', '#e8a090', '#f2ead8'], 'Quebec City': y < 1880 ? ['#b3aa9c', '#e9e4d6', '#9f988c', '#cfc6b4', '#c2b8a6'] : null, Montreal: y < 1850 ? ['#aaa398', '#99938a', '#d6cfc0', '#bdb5a8'] : null }[c.n]
    || (c.c === 'ISL' ? ['#f2efe6', '#e8e2d0', '#dfe6e4', '#efe0b4', '#cfd9d2', '#e6cfc0', '#f4f1ea'] : era <= 2 ? { ZAF: ['#f4f0e4', '#ebe4d2', '#f8f5ec'], BGR: ['#f0e9d8', '#e6dcc4', '#d9c39c', '#f4f0e4'], SRB: ['#f0e9d8', '#e6dcc4', '#dccba6', '#f4f0e4'], ROU: ['#f0ead8', '#e8dcc0', '#e4c9a0', '#f4f1e6', '#d9b98c'], MDA: ['#f4f1e6', '#e4e8e4', '#ece2ca'], GRC: ['#f4f1e8', '#efe4cc', '#f0d9b0'], YEM: ['#a9805a', '#b98f66', '#c49c74'], TUN: ['#f4f1e8', '#ece7da'], IRL: era <= 1 ? ['#efe9da', '#b9b0a0', '#d9cfb8', '#9a8f80'] : null, NLD: ['#8c5a48', '#7c4b3c', '#96664f', '#6f483b', '#a37b62', '#bfa787', '#83614f', '#a08e78'], BEL: ['#b59272', '#a45e46', '#cdb794', '#8f4e3a', '#d8c8aa'], GBR: era <= 1 ? ['#a5745a', '#94644e', '#b48a68', '#bfa585', '#cbbd9f', '#8a5a48', '#d6cab0'] : null, FRA: era <= 1 && site.reg === 'north' ? ['#d9cdb2', '#cfc0a0', '#e2d8c2', '#c6b698', '#d3c7ac', '#dccfb6'] : null }[c.c] : null) || (era === 1 && ['north', 'ortho'].includes(site.reg) && !/^(GBR|IRL|NLD|BEL|FRA)$/.test(c.c) && !/^(Hamburg|Bremen|Kiel|Rostock|Hanover|Gdansk)$/.test(c.n) ? OLDW[c.c] : null), OWNROOF = era <= 2 ? { VNM: OLDR.VNM, BGR: OLDR9, SRB: OLDR9, ROU: OLDR9, MDA: OLDR9, GEO: OLDR9, MDG: y >= 1869 ? ['#8a4a36', '#9a5a42', '#7a4030'] : null, BIH: OLDR9, IDN: c.n === 'Jakarta' && y < 1809 ? ['#9a4f38', '#8a4633', '#a85c42', '#7f4433'] : null, TWN: y < 1905 ? ['#96553e', '#874b38', '#a5624a', '#74463a'] : null, SGP: ['#a05a42', '#8f4e3a', '#ad6a4e', '#7d4c3e'], MAC: ['#9a5a44', '#a86a50', '#86503e'], NPL: ['#6f5346', '#7c5c4a', '#5f4a40', '#86604a'], BTN: ['#6f5346', '#5f4a40'], ITA: ['#a8694e', '#b3785a', '#985f49', '#b98264', '#8f5a46'], NLD: ['#8a5341', '#774839', '#5a5653', '#93604a', '#67615c'], BEL: ['#8a4a36', '#5a5552', '#7a4534'], GBR: ['#74503e', '#6a4a3c', '#5c5a5a', '#7f5a45', '#54555a'], FRA: site.reg === 'north' ? ['#5f626a', '#6d5a4c', '#7a6453', '#55585f', '#84654f'] : null, DEU: ['#8a4f3a', '#7a4636', '#95573f', '#6a4a40'], AUT: ['#8a4f3a', '#95573f', '#7d4634'], CZE: ['#9a563c', '#a56044', '#874a36'], POL: ['#8f5038', '#9c5c42', '#7d4634'], HUN: ['#9a563c', '#874a36', '#a56044'], DNK: ['#9a4f38', '#8a4633', '#5d5a58'], SWE: ['#94503a', '#5d5a58', '#7a4434'], ZAF: ['#6a6050', '#7a6e5a', '#5a5248'], IRL: ['#6a6258', '#5a5a58', '#7a6e58'] }[c.c] : null;
  const walls = OWNPAL ? OWNPAL : ottoman && era <= 2 ? ['#b98a5e', '#a8794f', '#d9b98c', '#8e5a3a', '#e2cfa8', '#c9a27e'] : PAL.wall[site.reg][era], roofs = OWNROOF || (ottoman ? PAL.roof.med : site.reg === 'africa' && era >= 2 ? ['#a8a39a', '#8f5a44', '#b9b4aa', '#9a4f3c', '#8d9c9a', '#a5a9a8', '#7f6a5c'] : PAL.roof[site.reg]), soot = ws => era === 2 && ['north', 'na'].includes(site.reg) ? ws.map(h => '#' + new THREE.Color(h).multiplyScalar(.84).getHexString()) : ws, wallsO = era < 2 ? null : soot(OWNPAL || (c.c === 'FRA' && site.reg !== 'north' ? null : OLDW[c.c]) || PAL.wall[site.reg][site.reg === 'latam' || site.reg === 'med' || site.reg === 'south' ? 1 : 2]), roofsO = era < 2 ? null : OLDR[c.c] || (['FRA', 'DEU'].includes(c.c) && site.reg === 'north' ? ['#5f626a', '#55585f', '#6b6e75', '#7a6a5c'] : ottoman ? PAL.roof.med : site.reg === 'africa' ? null : PAL.roof[site.reg]), /* the old quarters */ flatRoofs = flatLand(c, site, y) || ['IND', 'PAK', 'BGD'].includes(c.c) || (site.reg === 'africa' && site.lat > 8 && site.lat < 20);
  const mansardCity = ['FRA', 'BEL'].includes(c.c) && era >= 1;
  // before the age of concrete each part of the world builds its own kind of house
  const VERN = c.n === 'Jakarta' && y < 1809 ? null : era >= 3 ? (['CHN', 'KOR'].includes(c.c) ? 'court' : c.c === 'JPN' ? 'machi' : null) /* what is left of the old lanes round the palace */ : ['MLI', 'NER', 'TCD', 'BFA', 'MRT', 'SDN', 'GMB', 'SEN', 'GIN'].includes(c.c) ? 'mud' : c.c === 'MNG' && y < 1930 ? 'ger' : c.c === 'MDG' && y >= 1869 ? null : flatLand(c, site, y) ? 'flat' : ['CHN', 'KOR', 'PRK', 'MNG'].includes(c.c) ? 'court' : ['JPN', 'VNM', 'TWN'].includes(c.c) ? 'machi' : site.reg === 'latam' ? 'patio' : site.reg === 'africa' ? (site.lat > 8 && site.lat < 20 ? 'mud' : 'thatch') : site.reg === 'south' ? (['NPL', 'BTN'].includes(c.c) ? null : ['THA', 'KHM', 'LAO', 'MMR', 'IDN', 'MYS', 'BRN', 'LKA'].includes(c.c) ? 'stilt' : 'haveli') : /^(RUS|BLR)$/.test(c.c) && y < 1870 && c.n !== 'St. Petersburg' ? 'izba' : /^(UKR|MDA|ROU)$/.test(c.c) && y < 1870 && c.n !== 'Odesa' ? 'khata' : ['SWE', 'NOR', 'FIN', 'ISL'].includes(c.c) && y < 1890 ? 'falu' : null;
  if (VERN && era <= 2) built.notes.push({ court: 'Courtyard houses under grey tiles', machi: 'Narrow wooden townhouses', patio: 'Patio houses with red tile roofs', mud: 'Flat-roofed earth houses round family yards', thatch: 'Low houses and round huts under thatch', stilt: 'Wooden houses on stilts', haveli: 'Tall courtyard houses with flat roofs', flat: 'Courtyard houses with flat roofs', izba: 'Log houses with shingled roofs around the stone centre', falu: 'Wooden houses painted red, ochre and white' }[VERN]);
  { const tim = { London: .05, Paris: .10, Berlin: .10, Vienna: .03, Prague: .04, Copenhagen: .22, Munich: .05, Dresden: .06, Warsaw: .05, Stockholm: .04, Hamburg: .5, Edinburgh: .03, Glasgow: .03, Dublin: .03, Bath: .02, Lyon: .05, Bordeaux: .04, Marseille: .02 }[c.n] ?? { DEU: .58, GBR: .34, FRA: .32, DNK: .42, CHE: .26, AUT: .05, CZE: .08, POL: .16, NLD: .03, BEL: .10, SWE: .05, LUX: .12, EST: .06, LVA: .08 }[c.c], wood = tim != null ? tim * [1, .42, .2, .07, 0][era] : site.reg === 'east' && era <= 2 ? (['JPN', 'VNM', 'TWN'].includes(c.c) ? 1.9 : 1.12) : ottoman && era <= 1 ? .35 : 0, shut = { med: .72, latam: .5, na: era <= 1 ? .4 : .06, north: ['FRA', 'CHE', 'AUT', 'DEU'].includes(c.c) ? .42 : .08, ortho: .15, islam: .25, south: .4, africa: .45, east: 0 }[site.reg] || 0, bal = mansardCity ? .8 : site.reg === 'med' || site.reg === 'latam' ? .55 : site.reg === 'islam' ? .3 : era >= 2 ? .16 : 0; U.uStyle.value.set(wood, era >= 3 ? shut * .6 : shut, bal, mansardCity ? 1 : 0);
    const kd = ['CHN', 'KOR', 'PRK', 'MNG', 'TWN', 'VNM', 'HKG', 'MAC'].includes(c.c) ? 1 : c.c === 'JPN' ? 2 : (['islam', 'south', 'africa'].includes(site.reg) && !(c.c === 'ZAF')) || (site.reg === 'latam' && y < 1905) ? 3 : 0; U.uLand.value.set(kd, !kd ? 0 : site.reg === 'latam' ? (y < 1850 ? .8 : .45) : y < 1900 ? 1 : y < 1930 ? .8 : y < 1950 ? .5 : y < 1980 ? (kd === 3 ? .35 : .18) : kd === 3 ? .16 : .06, y < 1836 ? 1 : 0); }
  const rail = built.rail;
  const onRail = built.onRail = (x, z, w = B * .5) => rail && built.rails.some(l => Math.abs((x - l.px) * -l.sa + (z - l.pz) * l.ca) < w && (x - l.px) * l.ca + (z - l.pz) * l.sa > -(l.e0 + w) && (x - l.px) * l.ca + (z - l.pz) * l.sa < l.e1 + w);
  for (const l of G0.wallSets || []) L.wallLine(root, l, isWater, HL, built);
  const N = Math.ceil(Rc * 1.25 / B), blocks = [], bw0 = B - road;
  const SR = STREETS[c.n] && G0.warp ? realLayout(STREETS[c.n], G0, B, road) : null;
  const gridN = (() => { let n = 0; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const [x, z] = toW(i * B, j * B); if (inside(x, z)) n++; } return n; })();
  let realOK = false; const onSlope = (x, z, rot, w, d) => HL ? HL.block(x, z, rot, w, d) : 0, flatIn = HL ? (x, z) => inside(x, z) && hill(x, z) < 1.4 : inside;
  if (SR && (!WK2.off || Math.hypot(...WK2.off) < GEO[c.n].R * .25)) {
    SR.forEach((q, k) => {
      const tower = q.hmax >= 60 && y >= 1995;
      if (tower && isWater(q.x, q.z)) { // the drawn river is wider than life: a real tower on its bank is nudged back onto land
        let ok = null; for (let rr = 6; rr <= 48 && !ok; rr += 6) for (let a = 0; a < 12 && !ok; a++) { const tx = q.x + Math.cos(a * 0.5236) * rr, tz = q.z + Math.sin(a * 0.5236) * rr; if (!isWater(tx, tz) && G0.inUrban(tx, tz)) ok = [tx, tz]; }
        if (!ok) return; q.x = ok[0]; q.z = ok[1]; q.w = Math.min(q.w, 14); q.h = Math.min(q.h, 14); }
      if (built.ringW && Math.abs(Math.hypot(q.x, q.z) - built.ringW) < 7 + Math.max(q.w, q.h) * .5) return; // clear of the town wall
      if (!inside(q.x, q.z) || isRes(q.x, q.z, Math.min(q.w, q.h) * 0.3) || (!tower && (onRail(q.x, q.z, 7 + Math.min(26, Math.max(q.w, q.h) * .5)) || (G0.onMotorway && G0.onMotorway(q.x, q.z))))) return;
      const qc = Math.cos(q.rot), qs = Math.sin(q.rot);
      const put = p => { const d = Math.hypot(p.x, p.z) / Rc; const lt = onSlope(p.x, p.z, p.rot, p.w + 4, p.h + 4); if (lt === null) return; blocks.push({ i: k, j: 99999, x: p.x, z: p.z, d, core: Math.exp(-d * d / 0.16), real: p, lift: lt }); }; if (tower) return put(q);
      // where a canal or the river's bank cuts a block, its dry parts are built on, a quay's width back from the water
      const nx = Math.max(3, Math.min(14, Math.ceil(q.w / 3.5))), nz = Math.max(3, Math.min(14, Math.ceil(q.h / 3.5))), wet = []; let any = 0; for (let b2 = 0; b2 < nz; b2++) for (let a = 0; a < nx; a++) { const u = ((a + .5) / nx - .5) * q.w, v = ((b2 + .5) / nz - .5) * q.h, w = isWater(q.x + u * qc - v * qs, q.z + u * qs + v * qc) ? 1 : 0; wet.push(w); any += w; }
      if (!any) return put(q); if (any > nx * nz * .8) return;
      for (let part = 0; part < 3; part++) { let best = null; for (let z0 = 0; z0 < nz; z0++) { const col = new Array(nx).fill(1); for (let z1 = z0; z1 < nz; z1++) { for (let a = 0; a < nx; a++) if (wet[z1 * nx + a]) col[a] = 0; let run = 0; for (let a = 0; a <= nx; a++) { if (a < nx && col[a]) run++; else { if (run) { const w = run / nx * q.w, h = (z1 - z0 + 1) / nz * q.h, A = Math.min(w, h) < 8 ? 0 : w * h; if (A && (!best || A > best.A)) best = { A, x0: a - run, x1: a, z0, z1: z1 + 1 }; } run = 0; } } } } if (!best || best.A < 70) break;
        let u0 = (best.x0 / nx - .5) * q.w, u1 = (best.x1 / nx - .5) * q.w, v0 = (best.z0 / nz - .5) * q.h, v1 = (best.z1 / nz - .5) * q.h; const edge = c.n === 'Venice' ? .4 : c.c === 'NLD' ? 4.4 : 2.8; if (best.x0 > 0) u0 += edge; if (best.x1 < nx) u1 -= edge; if (best.z0 > 0) v0 += edge; if (best.z1 < nz) v1 -= edge; const w = u1 - u0, h = v1 - v0; for (let b2 = best.z0; b2 < best.z1; b2++) for (let a = best.x0; a < best.x1; a++) wet[b2 * nx + a] = 1; if (Math.min(w, h) < 6) continue; const u = (u0 + u1) / 2, v = (v0 + v1) / 2; put(Object.assign({}, q, { x: q.x + u * qc - v * qs, z: q.z + u * qs + v * qc, w, h, hmax: 0 })); } });
    // real blocks must cover the city about as well as the generated grid would; where the map has gaps (e.g. lanes tagged only as footpaths) fall back
    const area = blocks.reduce((t, b) => t + b.real.w * b.real.h, 0); realOK = area >= gridN * B * B * 0.1;
    built.realCover = +(area / Math.max(1, gridN * B * B)).toFixed(2);
    if (realOK) built.notes.push(`Streets and blocks from today's real street plan (OpenStreetMap), trimmed to the city's ${y} size`); else blocks.length = 0;
  }
  built.realStreets = realOK;
  if (!realOK)
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const [x, z] = toW(i * B, j * B); if (!inside(x, z) || (built.ringW && Math.abs(Math.hypot(x, z) - built.ringW) < 7 + B * .5)) continue; if (isRes(x, z, B * 0.4) || onRail(x, z) || (G0.onMotorway && G0.onMotorway(x, z))) continue;
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => !isWater(...toW(i * B + a * B * 0.45, j * B + b * B * 0.45)));
    if (!corner) continue;
    const d = Math.hypot(x, z) / Rc, lt = onSlope(x, z, thetaGrid, B, B); if (lt === null) continue; blocks.push({ i, j, x, z, d, core: Math.exp(-d * d / 0.16), lift: lt });
  }
  const LN = realOK ? realLines(STREETS[c.n], G0, thetaGrid, flatIn, era >= 2).filter(l => { let n = 0, e = 0; for (let v = l.v0 + 2; v < l.v1; v += 6) { n++; if (!isWater(...l.pt(v, 0)) && (isWater(...l.pt(v, 5)) || isWater(...l.pt(v, -5)))) e++; } return e <= n * .34; }) /* a street that would run half in the water is left to the quay */ : roadLines(blocks.filter(b => !b.lift), B, toW, flatIn); // the streets, before the ground between them is filled
  if ((era >= 2 || popK > 5) && blocks.length > 5 && G0.S !== 6000) { // where the squeezed map leaves the old centre no room for its own small blocks, houses fill the ground between the streets
    const foot = built.landmarks.concat(built.minor || []).map(l => [l, footOf(l)]).filter(q => q[1]), res = reserved.map(([a, b, rr]) => { const f = foot.find(([l]) => Math.hypot(l.x - a, l.z - b) < 1 || Math.hypot(l.obj.position.x - a, l.obj.position.z - b) < 1); return [a, b, rr, f ? f[1] : null, f && f[0].m ? 5 : 11]; });
    const taken = (x, z) => res.some(([a, b, rr, T, m]) => { const dx = x - a, dz = z - b; if (dx * dx + dz * dz > (rr + 60) * (rr + 60)) return false; if (!T) return Math.hypot(dx, dz) < rr; const ex = x - T.x, ez = z - T.z, ca = Math.cos(T.a), sa = Math.sin(T.a), u = ex * ca - ez * sa, v = ex * sa + ez * ca; return u > T.x0 - m && u < T.x1 + m && v > T.z0 - m && v < T.z1 + (m > 6 ? 19 : 8); }) || onRail(x, z, 11) || !!(G0.onMotorway && G0.onMotorway(x, z)) || !!(G0.inPark && G0.inPark(x, z));
    const add = infill({ blocks, R: Math.min(Rc * .98, 1000), isWater, inside: flatIn, taken, lines: LN, theta: thetaGrid, canals: (G0.rivers || []).map(v => v.pts), edge: c.n === 'Venice' ? 1 : c.c === 'NLD' ? 4.8 : 5.6, half: era >= 3 ? 7 : 6, lane: era >= 3 ? 5 : 4.4, bw: realOK ? 0 : bw0, maxW: era >= 3 ? 40 : 32, maxD: era >= 3 ? 28 : 24, small: PLOT[c.c] && PLOT[c.c] < 13 ? 84 : PLOT[c.c] ? 104 : 140, rn: rng(seedOf(c.n) + 211) });
    for (const q of add) { const d = Math.hypot(q.x, q.z) / Rc; blocks.push({ i: 100000 + blocks.length, j: 99998, x: q.x, z: q.z, d, core: Math.exp(-d * d / 0.16), real: { ...q, park: 0, hmed: 0, hmax: 0, hyear: 0 }, fill: 1 }); } built.infill = add.length; }
  built.dOld = isNA ? 0 : dOld;
  const dusty = era === 2 && y < 1930 && (site.desert || site.reg === 'islam' || site.reg === 'africa' || site.reg === 'south'); // roads of rolled earth and gravel in the hot countries before the tar
  if (era >= 2 && realOK) for (const l of LN) { if (l.cls === 1) continue; const w = l.main ? road * .95 : road * .70, cl = era >= 3 ? (site.desert ? '#7a746a' : '#62615e') : dusty ? '#988b72' : '#66635d'; for (let v = l.v0; v < l.v1; v += 16) { const e = Math.min(l.v1, v + 16.5), [x0, z0] = l.pt(v), [x1, z1] = l.pt(e), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (isWater(x0, z0) || isWater(mx, mz) || isWater(x1, z1) || isWater(...l.pt((v + e) / 2, w * .5)) || isWater(...l.pt((v + e) / 2, -w * .5)) || (G0.inPark && G0.inPark(mx, mz))) continue; lists.street.push([mx, .04, mz, Math.hypot(x1 - x0, z1 - z0) + .6, .1, w, Math.atan2(z1 - z0, x1 - x0), cl]); } } // the carriageway runs on through the crossings
  blocks.sort((a, b) => a.d - b.d); built.blocks = blocks;
  // where do the towers go? NA: downtown core. Elsewhere: an off-centre business district (La Défense / Canary Wharf pattern)
  let towerBlocks; const apart = (l, n, gap) => { const o = []; for (const b of l) { if (o.length >= n) break; if (o.every(a => Math.hypot(a.x - b.x, a.z - b.z) >= gap)) o.push(b); } return o; }; // towers stand apart, so that each has an outline of its own
  if (downtown || site.reg === 'latam') towerBlocks = apart(blocks.filter(b => b.d < 0.55 && !b.lift), towerN, era === 2 ? B * 1.3 : B * .98);
  else { const a0 = rs() * Math.PI * 2, cx = Math.cos(a0) * Rc * 0.55, cz = Math.sin(a0) * Rc * 0.55; towerBlocks = apart(blocks.filter(b => b.d > 0.3 && !b.lift).sort((p, q) => Math.hypot(p.x - cx, p.z - cz) - Math.hypot(q.x - cx, q.z - cz)), towerN, B * .98); }
  // today's real skyline: towers where the tallest real buildings stand, at their real height (from 1995; earlier years and your own research keep the generated skyline)
  const useRealH = realOK && y >= 1995 && towerCap > 9 && (STREETS[c.n].h || []).length >= 200;
  if (useRealH) { const wonderAt = built.landmarks.filter(l => l.k === 'WONDER' || l.sight), tall = blocks.filter(b => b.real.hmax >= 90 && !(b.real.hyear > y) && !wonderAt.some(l => Math.hypot(l.x - b.x, l.z - b.z) < 90)) /* skip where a wonder already stands (Eiffel Tower, Empire State) */.sort((p, q) => q.real.hmax - p.real.hmax).slice(0, 180); if (tall.length >= 3) { towerBlocks = tall; built.realSkyline = tall.length; } }
  const realTowerKeys = new Set(built.realSkyline ? towerBlocks.map(b => b.i + ',' + b.j) : []);
  // before 1995: real towers whose completion year is recorded rise in that year, among the generated ones
  if (!built.realSkyline && realOK && y >= 1885 && towerCap > 9) {
    const wonderAt = built.landmarks.filter(l => l.k === 'WONDER' || l.sight), dated = blocks.filter(b => b.real.hmax >= 90 && b.real.hyear && b.real.hyear <= y && !wonderAt.some(l => Math.hypot(l.x - b.x, l.z - b.z) < 90));
    if (dated.length) { const keys = new Set(dated.map(b => b.i + ',' + b.j)); towerBlocks = dated.concat(towerBlocks.filter(b => !keys.has(b.i + ',' + b.j)).slice(0, Math.max(0, towerBlocks.length - dated.length))); dated.forEach(b => realTowerKeys.add(b.i + ',' + b.j)); built.datedTowers = dated.length; }
  }
  const gapOf = new Map(); { // the taller tower keeps its place and gets the broader foot: no needles
    const n0 = towerBlocks.length, hOf = new Map(towerBlocks.map((b, k) => [b, realTowerKeys.has(b.i + ',' + b.j) ? Math.min(b.real.hmax, 560) : towerCap * 2.9 * (1 - .7 * k / Math.max(1, n0))])), keep = [], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    for (const b of [...towerBlocks].sort((p, q) => hOf.get(q) - hOf.get(p))) if (keep.every(o => dist(o, b) >= Math.max(27, Math.min(50, (hOf.get(o) + hOf.get(b)) / 9.5)))) keep.push(b);
    const ks = new Set(keep); towerBlocks = towerBlocks.filter(b => ks.has(b));
    for (const b of towerBlocks) { let m = 1e9; const h = hOf.get(b); for (const o of towerBlocks) if (o !== b) m = Math.min(m, dist(o, b) * 1.42 * Math.max(.32, Math.min(.68, h / (h + hOf.get(o))))); gapOf.set(b.i + ',' + b.j, m); } }
  const towerRank = new Map(towerBlocks.map((b, k) => [b.i + ',' + b.j, k]));
  const parkBig = popK > 1500 && era >= 2 ? blocks.filter(b => b.d > 0.25 && b.d < 0.55).slice(0, Math.round(blocks.length * 0.03)) : [];
  const parkSet = new Set(parkBig.map(b => b.i + ',' + b.j));
  if (WK.park) { const cen = blocks.find(b => b.d > 0.25 && b.d < 0.5 && !towerRank.has(b.i + ',' + b.j)) || blocks[Math.floor(blocks.length / 3)];
    if (cen) for (const b of blocks) if (Math.hypot(b.x - cen.x, b.z - cen.z) < B * 1.75) parkSet.add(b.i + ',' + b.j); }
  if (WK.cathedral) { const cb = blocks.find(b => b.d > 0.1 && b.d < 0.3 && !towerRank.has(b.i + ',' + b.j)); if (cb) { blocks.splice(blocks.indexOf(cb), 1); reserve(cb.x, cb.z, B * 0.9); const g = settle(L.FAITH(cb.x, cb.z, 50)); built.landmarks.push({ k: 'FAITH', x: cb.x, z: cb.z, obj: g }); } }
  const craneC = [], craneSpots = [], chimneys = [];
  const glassP = ['ARE', 'QAT', 'KWT', 'BHR', 'SGP', 'HKG'].includes(c.c) ? .55 : (({ north: .36, na: .42, med: .2, latam: .24, islam: .16, south: .2, africa: .14, ortho: .26, east: .42 })[site.reg] ?? .3) * (y < 1953 ? 0 : y < 1960 ? .16 : y < 1967 ? .42 : era === 4 ? 1.25 : 1) * Math.min(1.2, .55 + popK / 4500); // how much of the modern town is glass
  const bw = B - road, streetCol = era >= 3 ? (site.desert ? '#7a746a' : '#62615e') : dusty ? '#988b72' : era === 2 ? '#66635d' : '#86785f', walkCol = era >= 3 ? (site.desert ? '#b7a98c' : '#aba79f') : dusty ? '#b5a789' : era === 2 ? '#a9a398' : '#9e9078';
  const deco = lists.deco;
  const CR = y >= 2000 && realOK && G0.warp && G0.k >= .55 && CORE[c.n] && CORE[c.n].b.length >= 40 ? CORE[c.n] : null, /* the true outlines only where the plan leaves them their true proportions */ inCore = (x, z) => { if (!CR) return false; const [a, b] = G0.unwarp(x, z); return Math.hypot(a, b) < CR.r * .98; };
  // a block on a slope is built level and then lifted onto its terrace, with a wall under it
  const plinths = [], terr = []; let upB = null; const len0 = {}, raise = () => { if (upB) { const [lo, y1] = upB.lift; for (const k in lists) for (let i = len0[k]; i < lists[k].length; i++) { const e = lists[k][i]; if (k === 'deco') e.translate(0, y1, 0); else if (k === 'park' || k === 'hut') e[3] = (e[3] || 0) + y1; else e[1] += y1; } craneC.length = Math.min(craneC.length, len0._c); for (let i = len0._s; i < chimneys.length; i++) chimneys[i][1] += y1; terr.push([upB.x, upB.z, upB.rot, upB.w, upB.h, y1]); } upB = null; };
  for (const b of blocks) {
    raise(); if (b.lift) { const q = b.real, w = q ? q.w : bw + 3, h = q ? q.h : bw + 3, rot = q ? q.rot : thetaGrid; upB = { x: b.x, z: b.z, rot, w: w + road * .5, h: h + road * .5, lift: b.lift }; for (const k in lists) len0[k] = lists[k].length; len0._c = craneC.length; len0._s = chimneys.length; plinths.push([b.x, b.lift[0] - 7, b.z, w + road * .5, b.lift[1] - b.lift[0] + 7.05, h + road * .5, rot, era >= 3 ? '#a8a196' : '#9c907b']); }
    const r = rng(seedOf(c.n) ^ Math.imul(b.i + 999, 73856093) ^ Math.imul(b.j + 999, 19349663)); r(); r();
    const key = b.i + ',' + b.j;
    // historic cores are irregular: nudge and twist blocks a little
    const RB = b.real, bx = RB ? RB.w : bw, bz = RB ? RB.h : bw; // a real block is a rectangle of its own size and angle
    const organic = !RB && (era <= 1 || (!isNA && b.d < 0.42)), rj = organic ? (r() - 0.5) * 0.22 : 0, rot = RB ? RB.rot : thetaGrid + rj;
    const px = b.x + (organic ? (r() - 0.5) * road * 0.8 : 0), pz = b.z + (organic ? (r() - 0.5) * road * 0.8 : 0);
    const cr = Math.cos(rot), sr = Math.sin(rot), sc = (lu, lv) => [px + lu * cr - lv * sr, pz + lu * sr + lv * cr];
    const wetB = isWater(b.x, b.z) || [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, -.5], [0, .5], [-.5, 0], [.5, 0]].some(([u, v]) => isWater(...sc(u * (bx + road * .8), v * (bz + road * .8))));
    if (!wetB && !b.lift) lists.street.push(RB ? [b.x, 0.06, b.z, bx + road, 0.12, bz + road, rot, streetCol] : [b.x, 0.06, b.z, B + 0.6, 0.12, B + 0.6, thetaGrid, streetCol]);
    const pkv = G0.inPark ? G0.inPark(b.x, b.z) : 0; if (pkv === 2) { if (!wetB) lists.plate.push([b.x, .02, b.z, bx + road * .7, .26, bz + road * .7, rot, era >= 2 ? '#b9b3a6' : '#a99b80']); continue; } // a real square stays open, paved in stone
    const isPark = pkv === 1 || parkSet.has(key) || (RB ? RB.park : (!G0.plan && r() < (era >= 2 ? 0.05 : 0.025) && b.d > 0.15) || (G0.plan && r() < 0.015 && b.d > 0.2));
    lists.plate.push([px, 0.12, pz, RB ? bx : bw + 3, 0.4, RB ? bz : bw + 3, rot, walkCol]);
    if (isPark) lists.plate.push([px, .5, pz, (RB ? bx : bw + 3) - 3.4, .12, (RB ? bz : bw + 3) - 3.4, rot, '#56704a']); else if (b.d > .72 && era >= 2) lists.plate.push([px, .5, pz, (RB ? bx : bw + 3) - 3.4, .12, (RB ? bz : bw + 3) - 3.4, rot, site.desert ? '#b3a27c' : '#65794f']);
    if (isPark) { const nt = Math.round(bx * bz / 220); for (let k = 0; k < nt; k++) lists.park.push([...sc((r() - 0.5) * bx * 0.9, (r() - 0.5) * bz * 0.9), 0.7 + r() * 0.8]); continue; }
    // street trees on boulevards
    if (era >= 2 && b.d < 0.8 && (b.i % 3 === 0) && bz > 12) for (let k = -1; k <= 1; k++) { const lu = -bx / 2 - road / 2, lv = k * bz / 3; lists.park.push([...sc(lu, lv), 0.55]); }
    if (inCore(px, pz)) continue; // real buildings stand here (below)
    const suburb = b.d > 0.72 && era >= 2, lowRise = b.d > 0.5 || era === 0;
    if (towerRank.has(key)) { buildTower(lists, px, pz, RB ? Math.min(bx, bz) : bw, rot, towerRank.get(key), towerBlocks.length, towerCap, era, isNA, r, y, realTowerKeys.has(key) && RB ? Math.min(RB.hmax, era === 4 ? 700 : 560) : 0, RB ? RB.hyear : 0, gapOf.get(key)); continue; }
    const TOP2 = (isNA ? y < 1884 ? 5 : y < 1900 ? 5 + (y - 1884) * .35 : 10.6 + (y - 1900) * .1 : y < 1900 ? 5 : 5 + (y - 1900) * .12) * (popK > 900 ? 1.12 : popK > 300 ? 1 : popK > 100 ? .84 : .7);
    const historicCore = !(downtown && (isNA || era >= 3)) && era >= 2 && b.d < (era >= 3 && ['CHN', 'KOR', 'JPN', 'TWN', 'THA', 'IDN', 'VNM'].includes(c.c) ? .16 : era === 2 ? Math.max(.45, dOld * .9) : dOld), brownstone = isNA && era >= 3 && b.d > (popK > 900 ? .24 : .14) && b.d < Math.min(.72, dOld * 1.15), oldQ = historicCore || brownstone;
    const es = suburb && era >= 3 && !PZ && site.reg !== 'ortho' && ESTATE[c.c], hb = es ? (Math.abs(Math.sin(b.i * 12.9898 + b.j * 78.233)) * 43758.5453) % 1 : 1, eb = es ? es[0] + hb / es[1] * 30 : 0;
    if (es && hb < es[1] && y >= eb && Math.min(bx, bz) > 15) { // blocks of flats of the country's own kind: slabs in rows, or point towers in a garden
      const u = (hb * 97) % 1, tall = es[2] === 2 && eb >= 1984 || es[2] === 3, fl = tall ? Math.round((eb < 1990 ? 12 : 16) + u * (es[2] === 3 ? 20 : 15)) : eb < 1968 ? 4 + Math.round(u) : 5 + Math.floor(u * (es[2] ? 6 : 4)), wc = (es[3] || ['#d9d2c2', '#cfc6b4', '#e2dccd', '#c3c6c4', '#d6c3a6'])[Math.floor(u * 4.99)], H = fl * 2.9, nx = tall ? Math.max(1, Math.min(4, Math.round(bx / 36))) : 1, nz = Math.max(1, Math.min(tall ? 3 : 4, Math.round(bz / (tall ? 38 : 27))));
      lists.plate.push([px, .5, pz, bx * .96, .12, bz * .96, rot, site.desert ? '#b3a27c' : '#5f7a4a']);
      for (let a = 0; a < nx; a++) for (let q = 0; q < nz; q++) { const [ex, ez] = sc((a - (nx - 1) / 2) * bx / nx, (q - (nz - 1) / 2) * bz / nz), w = tall ? Math.min(bx / nx * .72, 21) : bx * .84, d = tall ? Math.min(bz / nz * .6, 16) : Math.min(12, bz / nz * .48), h = H * (tall ? .9 + .2 * ((u * 7 + a * .37 + q * .61) % 1) : 1); lists.stone.push([ex, 0, ez, w, h, d, rot, wc]); lists.plate.push([ex, h, ez, w * 1.01, .7, d * 1.03, rot, '#8b8a85']); if (tall) lists.stone.push([ex, h, ez, w * .34, 4, d * .5, rot, wc]); }
      for (let k = 0, m = Math.min(9, Math.round(bx * bz / 260)); k < m; k++) lists.park.push([...sc((r() - .5) * bx * .92, ((k % (nz + 1)) / Math.max(1, nz) - .5) * bz * .9), .6 + r() * .3]);
      built.estates = (built.estates || 0) + 1; continue;
    }
    if (suburb && ((site.reg === 'ortho' && y >= 1958 && !PZ) || (CIV('planned') && era >= 3))) { // Soviet-era microdistrict: prefab panel slabs among trees
      const fl = y < 1970 ? 5 : 9 + Math.floor(r() * 8), slabCol = pickP(['#d8d4c8', '#c9c4b8', '#e0dcd2', '#bcc4c8'], r);
      for (const o of [-0.25, 0.25]) { const lu = 0, lv = o * bz; lists.stone.push([px + lu * cr - lv * sr, 0, pz + lu * sr + lv * cr, bx * 0.85, fl * 2.9, bz * 0.16, rot, slabCol]); lists.plate.push([px + lu * cr - lv * sr, fl * 2.9, pz + lu * sr + lv * cr, bx * 0.86, 0.6, bz * 0.17, rot, '#7a7a76']); }
      for (let k = 0; k < 4; k++) lists.park.push([...sc((r() - 0.5) * bx * 0.8, (r() - 0.5) * bz * 0.2), 0.7]);
      continue;
    }
    const terraces = suburb && era === 2 && (site.reg === 'north' || c.c === 'GBR');
    const n = terraces ? 3 : suburb ? 2 : era <= 1 && !flatRoofs ? 3 : 2, cellT = oldQ ? Math.min(bw / n, brownstone ? 12 : PLOT[c.c] || 20) : bw / n;
    const nx = RB ? Math.max(1, Math.round(bx / cellT)) : oldQ ? Math.max(n, Math.round(bw / cellT)) : n, nz = RB ? Math.max(1, Math.round(bz / cellT)) : nx, cellx = bx / nx, cellz = bz / nz, cell = Math.min(cellx, cellz);
    for (let a = 0; a < nx; a++) for (let bb = 0; bb < nz; bb++) {
      if (suburb && !terraces && r() < 0.15) continue;
      if ((RB || oldQ) && nx > 2 && nz > 2 && a > 0 && a < nx - 1 && bb > 0 && bb < nz - 1 && !suburb && r() < 0.6) continue; // courtyards inside big perimeter blocks
      const lu = (a - (nx - 1) / 2) * cellx, lv = (bb - (nz - 1) / 2) * cellz, x = px + lu * cr - lv * sr, z = pz + lu * sr + lv * cr;
      let floors, kind;
      if (terraces) { floors = 2; kind = 'row'; }
      else if (suburb) { floors = 1 + (r() < 0.4 ? 1 : 0); kind = 'house'; }
      else if (era === 0) { floors = 2 + Math.round(r() * 2 * b.core + r()); kind = 'house'; }
      else if (era === 1) { floors = 2 + Math.round((2 + r() * 2) * b.core + r() * 1.5); kind = b.d < 0.6 ? 'row' : 'house'; }
      else if (brownstone) { floors = 3 + (r() < .45 ? 1 : 0); kind = 'row'; }
      else if (historicCore && STOREYS[c.c]) { const s = STOREYS[c.c]; floors = Math.max(2, s - 1 + Math.round(r() * (['south', 'islam', 'latam', 'africa'].includes(site.reg) ? 2.7 : 1.7))); kind = s < 5 ? 'row' : 'mid'; }
      else if (historicCore) { floors = 4 + Math.round(r() * 3 * b.core + 1); kind = 'mid'; }
      else if (era === 2) { floors = 2 + Math.round((TOP2 - 2) * Math.min(1, b.core * 1.15) * (.62 + r() * .38) + r() * 1.4); kind = lowRise ? 'row' : 'mid'; }
      else { floors = 3 + Math.round((8 + r() * 10) * b.core * b.core + r() * 3); if (built.low) floors = Math.min(floors, towerCap); kind = lowRise ? (b.d > 0.65 ? 'house' : 'mid') : (r() < glassP ? 'glass' : 'mid'); }
      if (useRealH && RB && RB.hmed && !brownstone) { floors = Math.max(1, Math.round(RB.hmed / 3.4 * (0.85 + r() * 0.3))); if (floors >= 7 && (kind === 'house' || kind === 'row')) kind = 'mid'; else if (floors <= 2 && kind === 'mid') kind = 'row'; }
      const hOld = Math.abs(Math.sin(b.x * 3.1 + b.z * 5.7) * 7919.3) % 1, wood2 = VERN === 'izba' || VERN === 'falu' || VERN === 'khata', vern = era >= 3 ? VERN && historicCore && hOld < .82 : VERN && !terraces && (!wood2 || b.d > (y >= 1800 && popK > 80 ? .55 : .20) || popK < 25) && (era <= 1 || b.d > .28 || popK < 300); if (VERN && era === 2 && !vern) { floors = Math.min(floors, b.d < .12 ? 4 : 3); if (kind === 'mid') kind = 'row'; }
      if (popK < 60) floors = Math.min(floors, 3); if (kind !== 'glass') floors = Math.min(floors, Math.max(2, Math.round(1.9 * Math.min(cellx, cellz) / 3.4))); // no sky-high slivers on narrow plots
      // terraces fill the plot; detached houses leave gardens
      const fill = terraces ? 0.94 : suburb ? 0.5 : kind === 'house' && era >= 2 ? 0.7 : 0.94;
      const fh = kind === 'glass' ? 3.9 : 3.4, h = floors * fh * (0.92 + r() * 0.16), w = cellx * fill * (0.9 + r() * 0.1), dd = cellz * fill * (0.9 + r() * 0.1);
      const col = pickP(oldQ ? wallsO : walls, r), off2 = (u, v, yy, a = 0, ...q) => [x + u * cr - v * sr, yy, z + u * sr + v * cr, rot + a, ...q], cool = ['north', 'na', 'ortho'].includes(site.reg);
      const hh1 = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, hipped = !dutchAt(x, z) && hh1 < ({ med: .42, latam: .40, na: .34, ortho: .34, east: .30, south: .26, islam: .5, africa: .3 }[site.reg] ?? .2), topOff = (w1, rh, d1, turn, wc) => { const rc = pickP(oldQ && roofsO ? roofsO : roofs, r); (hipped ? lists.hip : lists.roof).push(turn ? [x, h, z, d1, rh, w1, rot + Math.PI / 2, rc, wc] : [x, h, z, w1, rh, d1, rot, rc, wc]); if (dutchAt(x, z) && turn) (DUTCH === 1 && hh1 > .46 ? lists.neckG : lists.stepG).push([x, h, z, d1, rh, w1 * .97, rot + Math.PI / 2, wc]); };
      const roofBits = (rh, along, turn) => { const kx = hipped ? .22 : .36, W2 = turn ? dd : w; if (cool || site.reg === 'med') { const s1 = u => turn ? off2(0, u, h + rh * .74, 0, .72) : off2(u, 0, h + rh * .74, 0, .72); lists.stack.push(s1(W2 * kx)); if (W2 > 11) lists.stack.push(s1(-W2 * kx)); } if (hipped) along = 0; if (along && rh > 2.6) { const n = Math.max(1, Math.round(w / 6)); for (const s of [1, -1]) for (let q = 0; q < n; q++) lists.dorm.push(off2(((q + .5) / n - .5) * w * .86, s * dd * .32, h + rh * .16, s > 0 ? 0 : Math.PI, along, col)); } };
      const dust = (cl, k = era >= 3 ? .7 : .5) => '#' + new THREE.Color(cl).lerp(new THREE.Color(era >= 3 ? '#aaa394' : '#c4ae86'), k).getHexString();
      const flatTop = (w1, d1, cl, li) => { // a flat roof people live on: parapet, stair hut, water tank, washing
        lists.plate.push([x, h, z, w1 * .985, .2, d1 * .985, rot, dust(cl)]); lists.par.push([x, h, z, w1, 1.05, d1, rot, cl]); if (Math.min(w1, d1) < 6.2) return; const s1 = r() < .5 ? 1 : -1, s2 = r() < .5 ? 1 : -1, u = s1 * (w1 / 2 - 2.6), v = s2 * (d1 / 2 - 2.6);
        const p1 = off2(u, v, h + .2); li.push([p1[0], h + .2, p1[2], 3.3, 2.5, 3.3, rot, cl]); lists.plate.push([p1[0], h + 2.7, p1[2], 3.7, .2, 3.7, rot, dust(cl)]);
        if (y >= 1955) { const tc = pickP(['IND', 'BGD', 'PAK'].includes(c.c) ? ['#22262a', '#22262a', '#d9d8d2', '#3f6f9c'] : ['#e4e3dc', '#d9d8d2', '#b9bcbb', '#22262a'], r); lists.rtank.push(off2(u, v, h + 2.9, r() * 6, .95, tc)); if (r() < .5) lists.rtank.push(off2(-u * .8, v * .9, h + .2, r() * 6, 1.05, tc)); if (y >= 1985) for (let q = 0; q < 2; q++) if (r() < .7) lists.dish.push(off2((r() - .5) * w1 * .7, -s2 * d1 * (.2 + r() * .2), h + .2, r() < .8 ? 2.4 : r() * 6, 1)); if (r() < .4) lists.ac.push(off2((r() - .5) * w1 * .6, (r() - .5) * d1 * .4, h + .2, 0, .8)); }
        if (r() < (era >= 3 ? .42 : .3)) lists.wash.push(off2(-u * .3, -v * .55, h + .2, r() < .5 ? 0 : Math.PI / 2, 1)); };
      const shop = (p2, li) => { if (era >= 1 && b.d < .62 && h > 5 && r() < p2) { li[li.length - 1][8] = 1; const side = Math.floor(r() * 4), L = side % 2 ? dd : w, D = (side % 2 ? w : dd) / 2, a = side * Math.PI / 2 - rot, ns = Math.max(1, Math.floor(L / 6.2 + .5)), sw = L / ns, cl = pickP(era >= 3 ? ['#b5352c', '#2f6a93', '#2f5a4a', '#d9a53a', '#4a4f55', '#8a3f5a'] : ['#8a3a30', '#2f4f3f', '#c9b48a', '#3a4a5f', '#a87a3a'], r); for (let q = 0; q < Math.min(ns, 5); q++) { if (q && r() < .4) continue; const e = ((q + .5) / ns - .5) * L; lists.awn.push([x + Math.sin(a) * D + Math.cos(a) * e, 2.98, z + Math.cos(a) * D - Math.sin(a) * e, -a, Math.min(sw * .82, 6), era <= 2 ? 1.35 : 1.15, cl]); } } };
      if (vern) { const W0 = cellx * (.86 + r() * .1), D0 = cellz * (.86 + r() * .1), wing = (u, v, L, D, hh, side, list, wc, rc, rise, y0 = 0) => { const p0 = [x + u * cr - v * sr, z + u * sr + v * cr]; lists[list].push([p0[0], y0, p0[1], side ? D : L, hh, side ? L : D, rot, wc]); if (rc) lists.roof.push([p0[0], y0 + hh, p0[1], L * 1.05 + .5, rise, D * 1.3 + .5, rot + (side ? Math.PI / 2 : 0), rc, wc]); else { lists.plate.push([p0[0], y0 + hh, p0[1], (side ? D : L) + .4, .25, (side ? L : D) + .4, rot, dust(wc, .42)]); lists.par.push([p0[0], y0 + hh, p0[1], (side ? D : L) + .4, .85, (side ? L : D) + .4, rot, wc]); } }, flip = r() < .5 ? 1 : -1, big = Math.min(W0, D0);
        if (VERN === 'court' || VERN === 'patio') { const ct = VERN === 'court', wc = pickP(ct ? ['#b7ad9d', '#a69a89', '#c6bcaa', '#988c7c', '#cbbfa8'] : walls, r), rc = pickP(ct ? ['#5c5e5d', '#515352', '#696a68'] : ['#b5583a', '#c2653f', '#a94d33'], r), t = Math.min(big * .30, 6.4), h1 = ct ? 3.7 + r() * .7 : r() < .32 ? 7.2 : 4.2 + r() * .6, h2 = ct ? 3.1 : Math.min(h1, 4.4); if (big < 9) wing(0, 0, W0, D0, h1, 0, 'old', wc, rc, D0 * .32); else { wing(0, -flip * (D0 - t) / 2, W0, t, h1, 0, 'old', wc, rc, t * .5); wing(0, flip * (D0 - t * .8) / 2, W0, t * .8, h2, 0, 'old', wc, rc, t * .38); for (const q of [-1, 1]) wing(q * (W0 - t * .8) / 2, 0, D0 - t * 2.1, t * .8, h2, 1, 'old', wc, rc, t * .38); if (r() < .55) lists.park.push([x, z, .40 + r() * .16]); } }
        else if (VERN === 'machi') { const n = Math.max(1, Math.round(W0 / 5.6)), sw = W0 / n; for (let q = 0; q < n; q++) { const hh = r() < .7 ? 5.4 + r() * .8 : 3.4, wc = pickP(c.c === 'VNM' ? ['#ead9b0', '#e6cf9a', '#efe6d3', '#d8bb80', '#cfd3c0'] : c.c === 'TWN' ? ['#a8644c', '#b5755a', '#e6dcc4', '#9a5a44'] : ['#efe6d3', '#d8c9ac', '#9a7654', '#7c5c42', '#e6dcc4'], r), rc = pickP(c.c !== 'JPN' && OWNROOF || ['#505254', '#5c5e5f', '#48494b'], r), u = (q - (n - 1) / 2) * sw; wing(u, 0, sw * .96, D0 * .94, hh, 0, 'old', wc, rc, Math.min(3.6, D0 * .2)); if (hh > 5) for (const e of [-1, 1]) lists.plate.push([x + u * cr - e * (D0 * .47 + .5) * sr, 2.9, z + u * sr + e * (D0 * .47 + .5) * cr, sw * .98, .28, 1.3, rot, rc]); } }
        else if (VERN === 'mud') { const wc = pickP(['#c08c58', '#b5804c', '#cb9c68', '#a87444'], r), t = Math.min(big * .3, 5), hh = 3 + r() * .9; wing(0, -flip * (D0 - t) / 2, W0, t, hh, 0, 'adobe', wc, null, 0); for (const q of [-1, 1]) wing(q * (W0 - t) / 2, flip * t * .4, D0 * .56, t, hh * .92, 1, 'adobe', wc, null, 0); lists.adobe.push([x - (flip * (D0 / 2 - .4)) * sr, 0, z + (flip * (D0 / 2 - .4)) * cr, W0, 1.9, .7, rot, wc]); if (r() < .5) lists.hut.push([x + (r() - .5) * 3, z + (r() - .5) * 3, .7 + r() * .25]); }
        else if (VERN === 'ger') { // felt tents in a yard of palings, a door to the south
          const n = big < 11 ? 1 : big < 18 ? 2 : 3; for (const [u, v, L9, s9] of [[0, -D0 / 2, W0, 0], [0, D0 / 2, W0, 0], [-W0 / 2, 0, D0, 1], [W0 / 2, 0, D0, 1]]) { if (r() < .10) continue; lists.plate.push([x + u * cr - v * sr, 0, z + u * sr + v * cr, s9 ? .16 : L9, 1.7, s9 ? L9 : .16, rot, pickP(['#8f7354', '#7d6247', '#9d8263'], r)]); }
          for (let q = 0; q < n; q++) { const u = (q - (n - 1) / 2) * W0 / n, v = (r() - .5) * D0 * .3; lists.ger.push([x + u * cr - v * sr, z + u * sr + v * cr, .86 + r() * .26]); } if (r() < .16) wing(W0 * .3, -D0 * .34, W0 * .32, D0 * .22, 2.8, 0, 'old', '#8a6a48', '#6a5c4c', D0 * .13); }
        else if (VERN === 'thatch') { const th = pickP(['#b0935a', '#a58850', '#bda168'], r); for (const q of [-1, 1]) { if (r() < .2) continue; const L = W0 * (.40 + r() * .08); wing(q * W0 * .25, (r() - .5) * D0 * .3, L, D0 * .42, 2.7 + r() * .5, 0, 'adobe', pickP(['#d9c49c', '#c9a878', '#e6d8b8', '#b98a5a'], r), y >= 1880 && r() < .5 ? pickP(['#9aa0a2', '#a8553a', '#8f8a84'], r) : th, D0 * .24); } if (r() < .55) lists.hut.push([x + (r() - .5) * W0 * .5, z + D0 * .36, .75 + r() * .35]); if (r() < .4) lists.park.push([x + (r() - .5) * W0, z - D0 * .4, .6 + r() * .4]); }
        else if (VERN === 'stilt') { for (const q of W0 > 15 ? [-1, 1] : [0]) { const L = W0 > 15 ? W0 * .42 : W0 * .8, u = q * W0 * .25, v = (r() - .5) * D0 * .2, D = D0 * .56, p0 = [x + u * cr - v * sr, z + u * sr + v * cr], st = y < 1880 || r() < .6 ? 1.6 : 0; if (st) lists.plate.push([p0[0], 0, p0[1], L * .8, 1.6, D * .8, rot, '#4a3a2c']); wing(u, v, L, D, 2.9, 0, 'old', pickP(['#8a6846', '#7a5a3c', '#a07c54', '#d9c9a4'], r), pickP(['#8a5238', '#a5573a', '#a88c54', '#6f5a48'], r), D * .52, st); } if (r() < .6) lists.park.push([x + (r() - .5) * W0, z + D0 * .42, .55 + r() * .4]); }
        else if (wood2) { const nw = VERN === 'falu', two = Math.max(1, Math.round(W0 / 13)); for (let q = 0; q < two; q++) { if (r() < .12) { lists.park.push([x + (q - (two - 1) / 2) * W0 / two * cr, z + (q - (two - 1) / 2) * W0 / two * sr, .6]); continue; } const L = W0 / two * (.74 + r() * .16), D = Math.min(D0 * .62, 9.5), u = (q - (two - 1) / 2) * W0 / two, v = -flip * (D0 - D) / 2, hh = r() < (b.d < .5 ? .5 : .2) ? 6 : 3.3; wing(u, v, L, D, hh, 0, 'old', pickP(VERN === 'khata' ? ['#f2ede0', '#eae3d1', '#e4e8e4', '#f0e4c8', '#e9ddc6'] : nw ? ['#9a3b2b', '#8f3527', '#a8452f', '#c9a254', '#e4dcc8', '#b9893f'] : ['#8a6a48', '#7a5a3c', '#9a7650', '#6e5038', '#a58460'], r), pickP(VERN === 'khata' ? (c.c === 'UKR' ? ['#b39a62', '#a58c56', '#c0a870', '#8f7a4e'] : ['#8a6a4e', '#7a6048', '#9a5a42', '#a5674a']) : nw ? ['#7a4a38', '#5a5450', '#6a5a4c', '#8a4a34'] : ['#6a5c4c', '#5c5044', '#7a6a56', '#4f473e', '#80705c'], r), D * .52); lists.stack.push(off2(u, v, hh + D * .36, 0, .8)); if (r() < .5) wing(u + L * .1, flip * D0 * .28, L * .5, D0 * .22, 2.6, 0, 'old', nw ? '#8f3527' : '#6e5038', '#5c5044', D0 * .11); if (r() < .4) lists.park.push([x + u * cr, z + flip * D0 * .3, .5 + r() * .4]); } }
        else { const hv = VERN === 'haveli', wc = pickP(walls, r), t = Math.min(big * .32, 6), hh = 3.4 * (hv ? 2 + Math.floor(r() * 2 * b.core + r()) : 1 + Math.floor(r() * 1.4 + b.core * 1.2)); if (big < 9) wing(0, 0, W0, D0, hh, 0, 'adobe', wc, null, 0); else { wing(0, -flip * (D0 - t) / 2, W0, t, hh, 0, 'adobe', wc, null, 0); wing(0, flip * (D0 - t) / 2, W0, t, Math.max(3.4, hh - 3.4), 0, 'adobe', wc, null, 0); for (const q of [-1, 1]) wing(q * (W0 - t) / 2, 0, D0 - 2 * t, t, Math.max(3.4, hh - (r() < .5 ? 3.4 : 0)), 1, 'adobe', wc, null, 0); if (r() < .4) lists.park.push([x, z, .42]); } if (r() < .5) lists.adobe.push([...off2(W0 * .28, -flip * (D0 / 2 - t / 2), hh + .7).slice(0, 3), Math.min(4, W0 * .3), 2.5, Math.min(3.4, t * .8), rot, wc]); }
      } else if (kind === 'house') {
        if (flatRoofs && !suburb) { // courtyard house: four wings around a patio
          const t = Math.min(w, dd) * 0.3, cr2 = Math.cos(rot), sr2 = Math.sin(rot), off = (u, v) => [x + u * cr2 - v * sr2, z + u * sr2 + v * cr2];
          for (const [u, v, ww, wd] of [[0, -(dd - t) / 2, w, t], [0, (dd - t) / 2, w, t], [-(w - t) / 2, 0, t, dd - 2 * t], [(w - t) / 2, 0, t, dd - 2 * t]]) { const [qx, qz] = off(u, v); lists.adobe.push([qx, 0, qz, ww, h, wd, rot, col]); lists.plate.push([qx, h, qz, ww + 0.4, 0.3, wd + 0.4, rot, dust(col)]); lists.par.push([qx, h, qz, ww + .4, .95, wd + .4, rot, col]); }
          if (r() < 0.5) lists.park.push([x, z, 0.45]);
        } else {
        lists[era <= 1 ? 'old' : 'brick'].push([x, 0, z, w, h, dd, rot, col]);
        if (flatRoofs) flatTop(w, dd, col, lists[era <= 1 ? 'old' : 'brick']);
        else { const turn = dutchAt(x, z) ? w < dd * 1.7 : r() < .5 ? dd > w * .92 : dd > w * 1.12, dr = dutchAt(x, z) && turn; topOff(w * (dr ? 1.02 : 1.06), dr ? Math.min(7, Math.max(3.2, w * .72)) : Math.max(2.5, Math.min(w, dd) * 0.42), dd * (dr ? 1.03 : 1.06), turn, col); if (!dr && r() < .7) roofBits(Math.max(2.5, Math.min(w, dd) * .42), 0, turn); if (era <= 2 && y >= 1780 && (site.reg === 'north' || site.reg === 'na' || site.reg === 'ortho') && r() < 0.5) chimneys.push([x + w * 0.25 * cr, h + Math.min(w, dd) * 0.42, z + w * 0.25 * sr]); }
        }
        if (suburb && era >= 3) for (let k = 0; k < 2; k++) lists.park.push([x + (r() - 0.5) * cellx * 0.9, z + (r() - 0.5) * cellz * 0.9, 0.5 + r() * 0.4]);
      } else if (kind === 'row') {
        const wc1 = era === 1 && !OWNPAL && site.reg !== 'med' && !flatRoofs ? pickP(PAL.wall[site.reg][1], r) : col; lists.brick.push([x, 0, z, w, h, dd, rot, wc1]);
        if (site.reg === 'na' && era >= 2) { lists.plate.push([x, h, z, w * 1.04, 0.9, dd * 1.04, rot, '#6a5a4e']); if (solarOn && r() < solarP) lists.plate.push([x, h + 0.9, z, w * 0.7, 0.35, dd * 0.6, rot, '#1d3352']); }
        else if (dutchAt(x, z) && w < dd * 1.7 && b.d < .72) { topOff(w * 1.02, Math.min(7, Math.max(3.2, w * .72)), dd * 1.03, 1, wc1); shop(.4, lists.brick); }
        else if (!flatRoofs) { topOff(w * 1.05, Math.max(2, dd * 0.3), dd * 1.07, 0, wc1); roofBits(Math.max(2, dd * .3), r() < .35 && cool ? .8 : 0); shop(.4, lists.brick); if ((site.reg === 'north' || site.reg === 'na' || site.reg === 'ortho') && y >= 1780 && r() < 0.6) chimneys.push([x, h + 2, z]); }
        else { flatTop(w, dd, col, lists.brick); shop(.4, lists.brick); }
      } else if (kind === 'mid') {
        const mc = col; lists.stone.push([x, 0, z, w, h, dd, rot, mc]);
        shop(.5, lists.stone); signs(lists.neon, x, z, w, dd, h, rot, b.d, r); lists.plate.push([x, h - .5, z, w * 1.05, .5, dd * 1.05, rot, new THREE.Color(mc).lerp(new THREE.Color('#ffffff'), .22)]);
        if (mansardCity && (historicCore || era <= 2)) { lists.mansard.push([x, h, z, w * 1.02, 4.5, dd * 1.02, rot, pickP(['#56585a', '#626466', '#4f5153', '#696a6a'], r)]); roofBits(4.4, 0); if (h < 26) for (const s of [0, 1, 2, 3]) { const L = s % 2 ? dd : w, D = (s % 2 ? w : dd) / 2, a = s * Math.PI / 2, n = Math.max(1, Math.round(L / 4.4)); if (L < 5) continue; for (let q = 0; q < n; q++) { const e = ((q + .5) / n - .5) * L * .92; lists.dorm.push(off2(Math.sin(a) * (D - .75) + Math.cos(a) * e, Math.cos(a) * (D - .75) - Math.sin(a) * e, h + .7, -a, .92, mc)); } } }
        else if (historicCore && !flatRoofs) { const rh = Math.max(3, dd * 0.28); topOff(w * 1.05, rh, dd * 1.06, 0, mc); roofBits(rh, site.reg !== 'east' && (cool || r() < .3) ? .9 : 0); }
        else if (flatRoofs) { flatTop(w * 1.02, dd * 1.02, mc, lists.stone); if (solarOn && r() < solarP) lists.plate.push([x, h + .2, z, w * .5, .35, dd * .42, rot, '#1d3352']); }
        else if (era === 4 && !site.desert && w > 9 && dd > 9 && r() < .42) { // a garden on the roof (projected)
          lists.plate.push([x, h, z, w * 1.04, .9, dd * 1.04, rot, '#a9aca4'], [x, h + .9, z, w * .9, .35, dd * .9, rot, '#5d8a48']); lists.par.push([x, h + .9, z, w * 1.02, .9, dd * 1.02, rot, mc]); const p2 = off2(w * .3, dd * .3, h + .9); lists.stone.push([p2[0], h + .9, p2[2], 3.4, 2.5, 3.4, rot, '#c9ccc4']); for (let q = 0; q < 4; q++) { const p = off2((r() - .62) * w * .7, (r() - .62) * dd * .7, 0); lists.park.push([p[0], p[2], .30 + r() * .16, h + 1.2]); } }
        else { lists.plate.push([x, h, z, w * 1.04, 0.9, dd * 1.04, rot, '#8a847a']); if (w > 8) lists.par.push([x, h + .9, z, w * 1.02, .8, dd * 1.02, rot, mc]); if (w > 9 && dd > 9) { lists.stone.push([...off2((r() - .5) * w * .3, (r() - .5) * dd * .3, h + .9).slice(0, 3), w * .24, 2.7, dd * .24, rot, '#9a958c']); if (era >= 3) for (let q = 0; q < 2; q++) lists.ac.push(off2((r() - .5) * w * .7, (r() - .5) * dd * .7, h + .9, 0, .8 + r() * .5)); } if (solarOn && r() < solarP) lists.plate.push([x, h + 0.9, z, w * 0.72, 0.35, dd * 0.62, rot, '#1d3352']); }
        if (isNA && era === 2 && floors > 6 && r() < 0.5) lists.tank.push([x, h, z]);
      } else lists.glass.push([x, 0, z, w, h, dd, rot, pickP(['#8fa6b8', '#a9b6bd', '#7d8f8a', '#b9c3c8', '#b5a690'], r)]);
      if (growth > 1.1 && y >= 1880 && b.d > .08 && b.d < .8 && r() < .05) craneC.push([r(), x, z, h]);
    }
  }
  raise(); if (HL) { for (const t of terr) HL.terrace(...t); for (const q of SEE) if (q.peak) HL.terrace(q.x, q.z, 0, q.o.w * q.k * .9, q.o.w * q.k * .9, q.peak + .2); built.terraces = terr.length; if (terr.length > 5) built.notes.push('Houses on terraces up the hillsides'); }
  craneC.sort((p, q) => p[0] - q[0]); for (const [, x, z, h] of craneC) { if (craneSpots.length >= (y < 1950 ? 4 : 7)) break; if (craneSpots.every(q => Math.hypot(q[0] - x, q[1] - z) > Rc * .3)) craneSpots.push([x, z, h]); } // building sites all over the town
  // domestic coal smoke in pre-1940 northern cities
  if (era <= 2 && chimneys.length) { const k = Math.min(60, chimneys.length); for (let i = 0; i < k; i++) { const ch = chimneys[Math.floor(r() * chimneys.length)]; emitters.push({ x: ch[0], z: ch[2], h: ch[1] + 1, small: 1 }); } if (site.reg !== 'med') built.notes.push('Coal smoke from household chimneys'); }
  if (CR) { // real footprints and heights in the centre (today's buildings)
    const wonders = built.landmarks.filter(l => l.k === 'WONDER'), known = CR.b.filter(q => q[0]).map(q => q[0] / 10).sort((a, b) => a - b);
    const medH = known.length >= 20 ? known[Math.floor(known.length / 2)] : (isNA ? 18 : 16);
    const G = { stone: { p: [], n: [], c: [], w: [], s: [] }, glass: { p: [], n: [], c: [], w: [], s: [] } }, col = new THREE.Color(), rr = rng(seedOf(c.n) ^ 0x5eed);
    let bsx = 0, bsz = 0; const tri = (o, a, b2, cc, nx, ny, nz, cl, W = 0, H = 0) => { // push a triangle facing (nx, ny, nz)
      const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = cc[0] - a[0], vy = cc[1] - a[1], vz = cc[2] - a[2];
      const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx; const pts = gx * nx + gy * ny + gz * nz < 0 ? [a, cc, b2] : [a, b2, cc];
      for (const q of pts) { o.w.push(q[3] || 0, W, H); o.s.push(bsx, bsz); o.p.push(q[0], q[1], q[2]); o.n.push(nx, ny, nz); o.c.push(cl.r, cl.g, cl.b); } };
    let nB = 0, nH = 0; const skip = built.coreSkip = {};
    for (const q of CR.b) {
      let x = q[2], yy = q[3]; const real = [[x, yy]]; for (let i = 4; i < q.length; i += 2) { x += q[i]; yy += q[i + 1]; real.push([x, yy]); }
      let mx = 0, my = 0; for (const [a, b2] of real) { mx += a; my += b2; } mx /= real.length; my /= real.length;
      const [cx, cz] = G0.warp(mx, my), why = Math.hypot(mx, my) > CR.r * .98 ? 'far' : isWater(cx, cz) ? 'water' : isRes(cx, cz, 1) ? 'res' : wonders.some(l => Math.hypot(l.x - cx, l.z - cz) < 45) ? 'wonder' : G0.inPark && G0.inPark(cx, cz) === 2 ? 'square' : '';
      if (why) { skip[why] = (skip[why] || 0) + 1; continue; }
      const sc2 = real.map(([a, b2]) => G0.warp(a, b2));
      let A = 0; for (let i = 0; i < sc2.length; i++) { const [x1, z1] = sc2[i], [x2, z2] = sc2[(i + 1) % sc2.length]; A += x1 * z2 - x2 * z1; }
      if (Math.abs(A) < 0.25) { skip.small = (skip.small || 0) + 1; continue; }
      const hReal = q[0] / 10, hFull = Math.min(era === 4 ? 700 : 560, hReal || medH * (0.75 + rr() * 0.5)), hk = Math.max(.5, Math.min(1, G0.k * 1.75)), h = Math.max(3.4, hFull * lerp(hk, Math.max(hk, .85), smooth(35, 110, hFull))); if (hReal) nH++;
      const glassy = y >= 1953 && ((q[1] & 2 && hFull > 25) || hFull >= 50) && (y >= 1974 || Math.abs(Math.sin(cx * 7.13 + cz * 3.7) * 4375.8) % 1 < (y - 1950) / 24), worship = q[1] & 1, o = glassy && !worship ? G.glass : G.stone;
      col.set(worship ? '#cfc6b2' : glassy ? pickP(['#8fa6b8', '#a9b6bd', '#7d8f8a', '#b9c3c8', '#9fb0bf'], rr) : pickP(walls, rr));
      bsx = cx; bsz = cz; const roofCol = glassy || worship || h >= 30 || flatRoofs ? col.clone().multiplyScalar(0.72) : new THREE.Color(mansardCity ? '#5a6068' : pickP(roofs, rr)), sgn = A > 0 ? 1 : -1;
      for (let i = 0; i < sc2.length; i++) { const [x1, z1] = sc2[i], [x2, z2] = sc2[(i + 1) % sc2.length]; let nx = (z2 - z1) * sgn, nz = -(x2 - x1) * sgn; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
        const t1 = (x2 - x1) * nz - (z2 - z1) * nx > 0 ? 0 : 1, a = [x1, 0.1, z1, t1], b2 = [x2, 0.1, z2, 1 - t1], c2 = [x2, h, z2, 1 - t1], d2 = [x1, h, z1, t1]; tri(o, a, b2, c2, nx, 0, nz, col, L, h - .1); tri(o, a, c2, d2, nx, 0, nz, col, L, h - .1); }
      const faces = THREE.ShapeUtils.triangulateShape(sc2.map(([a, b2]) => new THREE.Vector2(a, b2)), []);
      for (const [i0, i1, i2] of faces) tri(o, [sc2[i0][0], h, sc2[i0][1]], [sc2[i1][0], h, sc2[i1][1]], [sc2[i2][0], h, sc2[i2][1]], 0, 1, 0, roofCol);
      if (h > 13 && !worship && (glassy || h >= 30 || flatRoofs) && Math.abs(A) > 180) { // a parapet round the flat roof, plant rooms and fans on it
        const pc = col.clone().multiplyScalar(1.08), pi = col.clone().multiplyScalar(.8), hp = h + 1.25; let best = 0, ra = 0; for (let i = 0; i < sc2.length; i++) { const [x1, z1] = sc2[i], [x2, z2] = sc2[(i + 1) % sc2.length]; let nx = (z2 - z1) * sgn, nz = -(x2 - x1) * sgn; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (L > best) { best = L; ra = Math.atan2(z2 - z1, x2 - x1); }
          if (!PHONE) for (const [q2, cl2, e] of [[1, pc, 0], [-1, pi, .35]]) { const a = [x1 - nx * e, h, z1 - nz * e, 0], b2 = [x2 - nx * e, h, z2 - nz * e, 0], c2 = [x2 - nx * e, hp, z2 - nz * e, 0], d2 = [x1 - nx * e, hp, z1 - nz * e, 0]; tri(o, a, b2, c2, nx * q2, 0, nz * q2, cl2); tri(o, a, c2, d2, nx * q2, 0, nz * q2, cl2); } if (!PHONE) { const a = [x1, hp, z1, 0], b2 = [x2, hp, z2, 0], c2 = [x2 - nx * .35, hp, z2 - nz * .35, 0], d2 = [x1 - nx * .35, hp, z1 - nz * .35, 0]; tri(o, a, b2, c2, 0, 1, 0, pc); tri(o, a, c2, d2, 0, 1, 0, pc); } }
        const S0 = Math.sqrt(Math.abs(A) / 2), inP = (X, Z) => { let f = false; for (let i = 0, j = sc2.length - 1; i < sc2.length; j = i++) { const [xi, zi] = sc2[i], [xj, zj] = sc2[j]; if ((zi > Z) !== (zj > Z) && X < (xj - xi) * (Z - zi) / (zj - zi) + xi) f = !f; } return f; }, ca = Math.cos(ra), sa = Math.sin(ra), fits = (X, Z, w, d) => [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([u, v]) => inP(X + u * w / 2 * ca - v * d / 2 * sa, Z + u * w / 2 * sa + v * d / 2 * ca));
        if (fits(cx, cz, S0 * .42, S0 * .28)) lists.stone.push([cx, h, cz, S0 * .40, 2.6 + rr() * 1.4, S0 * .26, ra, '#8f959a']); for (let k = 0; k < 4; k++) { const u = (rr() - .5) * S0 * .8, v = (rr() - .5) * S0 * .8, X = cx + u * ca - v * sa, Z = cz + u * sa + v * ca; if (fits(X, Z, 2.4, 2.4)) lists.ac.push([X, h, Z, ra, 1.1 + rr() * .7]); } }
      nB++;
    }
    for (const [k, o] of Object.entries(G)) { if (!o.p.length) continue;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); geo.setAttribute('aWall', new THREE.Float32BufferAttribute(o.w, 3)); geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(o.s, 2));
      const m = new THREE.Mesh(geo, coreMats()[k]); m.castShadow = !PHONE; m.receiveShadow = true; root.add(m); }
    built.coreBuildings = nB;
    if (nB) built.notes.push(`Real buildings in the centre: ${nB} footprints from OpenStreetMap, ${nH} at their mapped height (today's buildings; the rest are estimated)`);
  }
  { const wetP = [], dryP = []; for (const p of plazaPlates) { const ca = Math.cos(p[6]), sa = Math.sin(p[6]); let w9 = 0; for (let i = 0; i <= 8 && !w9; i++) for (let j = 0; j <= 8; j++) { const u = p[3] * (i / 8 - .5), v = p[5] * (j / 8 - .5); if (isWater(p[0] + u * ca - v * sa, p[2] + u * sa + v * ca)) { w9 = 1; break; } } (w9 ? wetP : dryP).push(p); } lists.plate.push(...dryP); const sg = shorePlates(wetP, G0); if (sg) { const m = new THREE.Mesh(sg, M.plateV || (M.plateV = detail(new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .6, vertexColors: true })))); m.receiveShadow = true; root.add(m); } } for (const t of plazaTrees) if (!isWater(t[0], t[1])) lists.park.push(t);
  if (G0.parkTrees) for (const t of G0.parkTrees) if (!isWater(t[0], t[1]) && Math.hypot(t[0], t[1]) < Rc * 2.4) lists.park.push([t[0], t[1], t[2]]);
  // open country inside the city (Singapore's forest reserve, the hills of Rio) is wooded
  if (!site.desert && Rc > 260) { const N = 44, R = Rc * 1.05, st = R * 2 / N, U0 = [], at = i => -R + (i + .5) * st, rg = rng(seedOf(c.n) + 31); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i), z = at(j); U0.push(isWater(x, z) ? 2 : G0.inUrban(x, z) ? 1 : 0); }
    const DR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], wild = [], per = Math.min(16, st * st / (site.lat < 24 ? 125 : 260)), cap = PHONE ? 900 : 3200; let cells = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (U0[j * N + i] !== 0 || Math.hypot(at(i), at(j)) > Rc) continue; let hit = 0; for (const [a, b] of DR) for (let k = 1; k < N * .42; k++) { const p = i + a * k, q = j + b * k; if (p < 0 || q < 0 || p >= N || q >= N) break; if (U0[q * N + p] === 1) { hit++; break; } } if (hit >= 5) cells.push([i, j]); }
    if (cells.length > 7) { const n = Math.min(cap / cells.length, per); for (const [i, j] of cells) for (let k = 0; k < n; k++) { const x = at(i) + (rg() - .5) * st, z = at(j) + (rg() - .5) * st; if (isWater(x, z) || G0.inUrban(x, z) || isRes(x, z, 4) || onRail(x, z, 14) || G0.onMotorway && G0.onMotorway(x, z)) continue; wild.push([x, z, 1.05 + rg() * .95]); } built.woods = wild.length; plantTrees(wild, era, true); } }
  const wetF = isWater, land = countryside({ root, lists, Rc, isWater: wetF, hill, urban: (x, z) => Math.hypot(x, z) < Rc * 1.2 && G0.inUrban(x, z), onRail: (x, z, w) => onRail(x, z, w), era, site, irr: G0.irr, rn: rng(seedOf(c.n) + 77), popK, walls, roofs, flat: flatRoofs, vern: era <= 2 ? VERN : '', phone: PHONE, matV: M.v, hop: noBridge(c.n, y) ? 50 : 130, bridge: len => bridgeGeo(bridgeSpec(era, len + 6), 7, { iron: '#4c5a5e' }), church: (x, z, ry, k) => { const g = L.PARISH(x, z, k + 40); if (g) { g.rotation.y = ry; root.add(g); } } }); built.villages = land.villages;
  if (G0.ways) for (const l of land.lanes || []) G0.ways.splice(G0.waysN++, 0, { pts: l.pts.map(p => [p[0], p[1], .14]), w: l.w, lane: 1 }); // people are on the way there too, and the woods keep off
  const inst = (geo, mat, arr, fn, shadow = true) => { if (!arr.length) return null; const m = new THREE.InstancedMesh(geo, mat, arr.length); arr.forEach((a, k) => { fn(a, k, m); }); m.castShadow = shadow; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; root.add(m); return m; };
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), houseBox = boxOf([0, 1, 2, 4, 5]), topBox = boxOf([2]);
  const crowd = (hi, lo, mat, arr, fn, o) => { if (!arr.length) return null; const m = flock(hi, lo, mat, arr.length, o); arr.forEach((a, k) => fn(a, k, m)); return m; }; // near ones in full, far ones simple
  const place = ([x, y0, z, w, h, d, rot, col], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -rot, 0)), S3.set(w, h, d)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(col)); };
  for (const k of ['old', 'adobe', 'brick', 'stone', 'glass']) { const g = houseBox.clone(); g.setAttribute('aShop', new THREE.InstancedBufferAttribute(Float32Array.from(lists[k], q => q[8] || 0), 1)); inst(g, M[k], lists[k], place); }
  inst(new THREE.CylinderGeometry(.44, .5, 1, 36, 1).translate(0, .5, 0), M.glassR, lists.glassR, place);
  if (lists.neon.length) { const nm = signMat(), mm = inst(unitBox, nm, lists.neon, place, false);
    systems.push({ update: () => { nm.color.setScalar(0.85 + U.uNight.value * 1.5); } });
    built.notes.push(y >= 2030 ? 'Holographic signs and light banners (projected)' : y >= 1950 ? 'Neon signs on the shopping streets' : 'Electric signs on the theatres and shops'); }
  const RK = roofKit(...({ med: ['#d9ccb4', '#8f8270'], latam: ['#d6c6aa', '#8a7a64'], east: ['#5a4a3c', '#3a3028'], south: ['#8a7058', '#54443a'], africa: ['#8a7058', '#54443a'], ortho: ['#cdbfa6', '#6e604e'], na: ['#d8d2c4', '#7a7266'] }[site.reg] || ['#a89a84', '#5e5446']));
  inst(RK.gable, M.roof, lists.roof, place); inst(RK.wall, M.roof, lists.roof.map(q => [q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[8] || '#cdbf9f']), place); inst(RK.hip, M.roof, lists.hip, place); for (const [a, b, l] of [[RK.step, RK.stepLo, lists.stepG], [RK.neck, RK.neckLo, lists.neckG]]) crowd(a, b, M.roof, l, place, { r: 200, cap: 150, rec: true });
  inst(RK.man, M.roof, lists.mansard, place); crowd(RK.par, RK.parLo, M.roof, lists.par, place, { r: 210, cap: 420, rec: true, cast: false });
  { const ds2 = lists.plate.filter(q => q[1] < 1).map(q => Math.hypot(q[0], q[2])).sort((a, b) => a - b); if (ds2.length > 20 && G0.landMat) G0.landMat.userData.u.uRb.value = ds2[Math.floor(ds2.length * .97)] + 25; } // how far the modelled streets reach
  inst(unitBox, M.plate, lists.plate.filter(q => q[1] >= 1), place, false);
  crowd(houseBox, topBox, M.plate, lists.plate.filter(q => q[1] < 1), place, { r: 230, cap: 1300, cast: false, rec: true });
  inst(topBox, M.plate, lists.street, place, false); if (plinths.length) inst(unitBox, M.mason || (M.mason = masonry()), plinths, place);
  { // how high the ground lies at any spot: pavement, lawn, square, street or bare earth, for everyone who walks, rolls or stands on it
    const RG = Math.min(Rc * 1.1, 1700), GN = PHONE ? 1024 : 2048, k = GN / (2 * RG), cg = document.createElement('canvas'); cg.width = cg.height = GN; const q = cg.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#000'; q.fillRect(0, 0, GN, GN);
    for (const L2 of [lists.street, lists.plate]) for (const [x, y0, z, w, h, d, rot] of L2) { if (y0 > .9 || y0 + h > 1.2) continue; const cs = Math.cos(rot) * k, sn = Math.sin(rot) * k; q.setTransform(cs, sn, -sn, cs, (x + RG) * k, (z + RG) * k); q.fillStyle = `rgb(${Math.round((y0 + h) * 200)},0,0)`; q.fillRect(-w / 2, -d / 2, w, d); }
    q.globalCompositeOperation = 'lighter'; q.fillStyle = 'rgb(0,255,0)'; for (const L2 of [lists.old, lists.adobe, lists.brick, lists.stone, lists.glass, lists.glassR]) for (const [x, y0, z, w, h, d, rot] of L2) { if (y0 > 2 || y0 + h < 3) continue; const cs = Math.cos(rot) * k, sn = Math.sin(rot) * k; q.setTransform(cs, sn, -sn, cs, (x + RG) * k, (z + RG) * k); q.fillRect(-w / 2, -d / 2, w, d); }
    const D = q.getImageData(0, 0, GN, GN).data, H = new Uint8Array(GN * GN), B1 = new Uint8Array(GN * GN); for (let i = 0; i < H.length; i++) { H[i] = D[i * 4]; B1[i] = D[i * 4 + 1] > 100 ? 1 : 0; } const hi = G0.high;
    built.solid = (x, z) => { const i = Math.floor((x + RG) * k), j = Math.floor((z + RG) * k); return i >= 0 && j >= 0 && i < GN && j < GN ? B1[j * GN + i] : 0; }; // where houses stand
    built.gy = (x, z) => { const px = (x + RG) * k - .5, pz = (z + RG) * k - .5, i = Math.floor(px), j = Math.floor(pz); let v = 0; if (i >= 0 && j >= 0 && i < GN - 1 && j < GN - 1) { const a = px - i, b = pz - j, n = j * GN + i; v = ((H[n] * (1 - a) + H[n + 1] * a) * (1 - b) + (H[n + GN] * (1 - a) + H[n + GN + 1] * a) * b) / 200; } if (hi) v = Math.max(v, hi(x, z)); return HL ? Math.max(v, hill(x, z)) : v; }; }
  // small roof and shop details, drawn while the camera is near enough to see them
  const bits = (name, l, near, put, cap, cell = 0) => { if (!l.length) return; const st = Math.max(1, Math.ceil(l.length / cap)), q = l.filter((_, i) => i % st === 0), m = flock(thing(name), !cell ? null : name === 'stackPot' ? stackLo() : lite(thing(name), cell), M.v, q.length, cell ? { r: 150, cap: 260, far: near, cast: !PHONE, rec: true } : { r: Math.min(near, 760), cap: 2400, cast: !PHONE, rec: true }); q.forEach((a, i) => put(a, i, m)); };
  const K0 = PHONE ? .3 : 1; bits('stackPot', lists.stack, 1100, ([x, y0, z, a, k], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -a, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); }, 3600 * K0, 1.4);
  bits('dormer', lists.dorm, 900, ([x, y0, z, a, k, cl], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -a, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(cl)); }, 6500 * K0);
  bits('ac', lists.ac, 700, ([x, y0, z, a, k], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -a, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); }, 2600 * K0, 1.5);
  bits('rtank', lists.rtank, 760, ([x, y0, z, a, k, cl], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -a, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(cl)); }, 2600 * K0, .9);
  for (const k of ['dish', 'wash']) bits(k, lists[k], 420, ([x, y0, z, a, s], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -a, 0)), S3.set(s, s, s)); m.setMatrixAt(i, M4); }, 1500 * K0);
  bits('ger', lists.ger, 1e9, ([x, z, k], i, m) => { M4.compose(P3.set(x, .1, z), Q.setFromEuler(E.set(0, (x * 3 + z) % .5 - .25, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); }, 1600 * K0);
  bits('hut', lists.hut, 1e9, ([x, z, k, up], i, m) => { M4.compose(P3.set(x, .4 + (up || 0), z), Q.setFromEuler(E.set(0, (x * 7 + z * 3) % 6.28, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); }, 1200 * K0);
  bits('awning', lists.awn, 480, ([x, y0, z, a, w, d, cl], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -a, 0)), S3.set(w, 1, d)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(cl)); }, 1500 * K0);
  inst(thing('watertank').clone(), M.v, lists.tank, ([x, y0, z], i, m) => { M4.compose(P3.set(x, y0, z), Q.identity(), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); });
  if (deco.length) { const dm = new THREE.Mesh(merge(deco), M.vShiny); dm.castShadow = true; root.add(dm); }
  if (built.datedTowers) built.notes.push(`${built.datedTowers} real tower${built.datedTowers > 1 ? 's' : ''} standing by ${y}, at their real heights (completion years from OpenStreetMap)`);
  if (useRealH) built.notes.push(built.realSkyline ? `Skyline: ${built.realSkyline} real towers at their real heights, and real block heights where mapped (OpenStreetMap)` : 'Real block heights where mapped (OpenStreetMap)');
  if (towerBlocks.length) built.notes.push(era === 2 ? 'Early skyscrapers (setback towers)' : downtown ? 'Downtown skyline' : 'High-rise business district outside the historic centre');
  if (mansardCity) built.notes.push('Mansard roofs (Haussmann-style blocks)');
  if (((site.reg === 'ortho' && y >= 1958 && !PZ) || (CIV('planned') && era >= 3)) && era >= 3) built.notes.push('Prefabricated housing estates (microdistricts)'); else if (built.estates > 12) built.notes.push(['CHN', 'HKG', 'KOR', 'SGP', 'TWN', 'MAC'].includes(c.c) ? 'Estates of tower blocks round the town' : 'Post-war estates of flats round the town');
  if (era === 2 && (site.reg === 'north' || c.c === 'GBR')) built.notes.push('Terraced streets in the inner suburbs');
  const lines = LN; built.lines = lines; bridges(lines, era, isWater);
  { const feet = built.landmarks.filter(l => !l.span && (l.k !== 'WONDER' || !BRIDGE.has(l.w.id))).concat(built.minor || []).map(footOf).filter(f => f && f.x1 - f.x0 < 420).map(T => ({ ...T, ca: Math.cos(T.a), sa: Math.sin(T.a), R: Math.hypot(Math.max(-T.x0, T.x1), Math.max(-T.z0, T.z1)) + 3 })); // no street runs through a palace or a church: whoever comes there turns round
    const inF = (x, z) => feet.some(T => { const ex = x - T.x, ez = z - T.z; if (Math.abs(ex) > T.R || Math.abs(ez) > T.R) return false; const u = ex * T.ca - ez * T.sa, v = ex * T.sa + ez * T.ca; return u > T.x0 - 2 && u < T.x1 + 2 && v > T.z0 - 2 && v < T.z1 + 2; });
    for (const l of lines) { let a = null; const wet = l.wet || (l.wet = []); for (let v = l.v0; ; v += 3) { const end = v > l.v1, on = !end && inF(...l.pt(v, 0)); if (on && a == null) a = v; else if (!on && a != null) { wet.push([a - 2, v + 1]); a = null; } if (end) break; } } }
  levelCrossings(lines, era, isWater); if (popK >= 14) { const qp = [], qc = era <= 1 ? '#97896f' : streetCol; lines.push(...quayStreets(isWater, (x, z) => isRes(x, z, -8) || onRail(x, z, 7) || !!(G0.onMotorway && G0.onMotorway(x, z)), Rc, era, (x, z, w, len, rot) => qp.push([x, .04, z, w, .12, len, rot, qc]))); if (qp.length) inst(unitBox, M.plate, qp, place, false); } quays(lines, Rc, era, y, popK);
  const sub = suburbs({ root, Rc, isWater: wetF, hill, urban: (x, z) => Math.hypot(x, z) < Rc * 1.2 && G0.inUrban(x, z), onRail: (x, z, w) => onRail(x, z, w), onMotorway: (x, z) => !!(G0.onMotorway && G0.onMotorway(x, z)), isRes, inPark: (x, z) => !!(G0.inPark && G0.inPark(x, z)), blocks, bw, theta: thetaGrid, lines, era, y, site, cc: c.c, popK, walls, roofs, flat: flatRoofs, rn: rng(seedOf(c.n) + 79), phone: PHONE, flock, U }); built.quarters = sub ? [sub.n, sub.lots] : 0;
  if (sub && G0.landMat) { const u = G0.landMat.userData.u; u.uSub.value = 1; u.uRb.value = Math.max(u.uRb.value, sub.reach); }
  if (G0.plan && G0.plan.lines.filter(l => l.k === 'canal').length > 3) built.notes.push('Canals');
  // yards and gardens: trees and bushes on the ground that no street, block or square uses
  if (!site.desert) { const cs = 9, n2 = Math.ceil(Rc * 1.1 / cs), W2 = n2 * 2 + 1, occ = new Uint8Array(W2 * W2), mark = (x, z) => { const i = Math.round(x / cs) + n2, j = Math.round(z / cs) + n2; if (i >= 0 && j >= 0 && i < W2 && j < W2) occ[j * W2 + i] = 1; };
    for (const b of blocks) { const w = (b.real ? b.real.w : bw) + 5, d = (b.real ? b.real.h : bw) + 5, a = b.real ? b.real.rot : thetaGrid, ca = Math.cos(a), sa = Math.sin(a); for (let u = -w / 2; u <= w / 2; u += 5) for (let v = -d / 2; v <= d / 2; v += 5) mark(b.x + u * ca - v * sa, b.z + u * sa + v * ca); }
    for (const l of lines) for (let v = l.v0; v <= l.v1; v += 6) for (const o of [-5, 0, 5]) mark(...l.pt(v, o)); const out = [], cap = PHONE ? 500 : 2600;
    for (let j = 0; j < W2; j++) for (let i = 0; i < W2; i++) { if (occ[j * W2 + i]) continue; const x = (i - n2 + (r() - .5) * .8) * cs, z = (j - n2 + (r() - .5) * .8) * cs; if (r() > .42 || !inside(x, z) || (sub && sub.taken(x, z)) || isRes(x, z, 4) || onRail(x, z, 9) || (G0.onMotorway && G0.onMotorway(x, z)) || (G0.inPark && G0.inPark(x, z))) continue; out.push([x, z, .42 + r() * .5]); }
    const st = Math.max(1, out.length / cap); for (let k = 0; k < out.length; k += st) lists.park.push(out[Math.floor(k)]); }
  // elms along the canals
  if (['NLD', 'DNK'].includes(c.c) || ['St. Petersburg', 'Berlin', 'Suzhou', 'Hangzhou', 'Milan'].includes(c.n)) { const bl = lines.flatMap(l => (l.br || []).map(b => l.pt(b.c, 0))); for (const v of G0.rivers || []) { if (!v.canal && v.w > 26) continue; let s = 5; for (let i = 0; i + 1 < v.pts.length; i++) { const [ax, az] = v.pts[i], [bx, bz] = v.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L; for (; s < L; s += 10.5) for (const q of [-1, 1]) { const x0 = ax + (bx - ax) * s / L, z0 = az + (bz - az) * s / L; let e = 3; while (e < 34 && isWater(x0 + nx * e * q, z0 + nz * e * q)) e += .8; const x = x0 + nx * (e + 1.6) * q, z = z0 + nz * (e + 1.6) * q; if (Math.hypot(x, z) < Rc && !isWater(x, z) && !isWater(x + nx * q * 2, z + nz * q * 2) && !isRes(x, z, -4) && !bl.some(p => Math.hypot(p[0] - x, p[1] - z) < 15) && r() < .86) lists.park.push([x, z, .42 + r() * .22]); } s -= L; } } }
  if (HL && HL.alt && HL.alt(0, 0) > 1900 && Math.abs(site.lat) < 30) site.high = 1; // no palms in the high Andes, on the Mexican plateau or in Addis Ababa
  // trees
  plantTrees(lists.park, era);
  // nature outside the city
  scatterNature(r, Rc, site, wetF, era); plantTrees(riceLand(c.c, site.lat, llOf(c.h)[0], y) ? land.trees.filter(([x, z]) => { const f = fieldAt(x, z, era, true); return f.h > .28 || f.farm < .24; }) : land.trees, era, true); plantTrees(land.rows, era, true);
  const onTerr = terr.length ? (x, z) => terr.some(t => { const dx = x - t[0], dz = z - t[1], ca = Math.cos(t[2]), sa = Math.sin(t[2]); return Math.abs(dx * ca + dz * sa) < t[3] / 2 + 7 && Math.abs(-dx * sa + dz * ca) < t[4] / 2 + 7; }) : () => false;
  U.uHz.value.set(1e8, 2e8, 1); if (HL) { if (G0.drape) G0.drape(); const g = HL.mesh(); if (g) { const m = new THREE.Mesh(g, groundMat({ map: G0.mapTex }, site, era, Rc, HL)), u = m.material.userData.u, v = G0.landMat ? G0.landMat.userData.u : {}; for (const k of ['uUrb', 'uHasU', 'uS', 'uRc', 'uRb', 'uIrr', 'uHasI', 'uSub']) if (v[k]) u[k] = v[k]; if (G0.landMat && G0.landMat.alphaMap) { u.uWet.value = G0.landMat.alphaMap; u.uHasW.value = 1; } U.uHz.value.set(HL.hz[0], HL.hz[1], Math.max(40, Math.min(HL.eye, HL.top * .85))); m.receiveShadow = true; root.add(m); built.hillMesh = m; }
    const ways = []; if (hasRail && !built.railEl) for (const l of built.rails) for (const q of l.ray ? [1] : [1, -1]) ways.push({ pt: v => [l.px + l.ca * v * q, l.pz + l.sa * v * q], v0: Rc * .5, v1: Math.min(Rc * 2.4, q > 0 ? l.e1 : l.e0), w: 12, tall: 9 }); for (const rd of G0.motorways || []) { const P = rd.pts, D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); let i = 0; ways.push({ pt: v => { while (i > 0 && D[i] > v) i--; while (i < P.length - 2 && D[i + 1] < v) i++; const t = Math.max(0, Math.min(1, (v - D[i]) / (D[i + 1] - D[i] || 1))); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; }, v0: 0, v1: Math.min(D[D.length - 1], 9000), w: 25, tall: 10 }); }
    const mg = ways.length ? mouths(HL, ways, era >= 3 ? '#a9a59c' : '#a3957c', site.desert ? '#b5986a' : '#6d8548') : null; if (mg) { const m = new THREE.Mesh(mg, M.v); m.castShadow = m.receiveShadow = true; root.add(m); built.tunnels = 1; } }
  built.clumps = woodland({ Rc, isWater: wetF, hills: HL, onTerr, taken: sub ? sub.taken : null, urban: (x, z) => Math.hypot(x, z) < Rc * 1.2 && G0.inUrban(x, z), onRail: (x, z, w) => onRail(x, z, w), onWay: (w => (x, z, m) => w(x, z, m) || wonderAt1.some(([a, b, q]) => Math.hypot(a - x, b - z) < q * .8 + m + 4))(wayNear(G0)), near: w => (built.thick = built.thick || []).push(w), site, rn: rng(seedOf(c.n) + 78), phone: PHONE, flock, mat: woodMat(U) });
  thicket(built.thick || [], site, HL); pastoral(rng(seedOf(c.n) + 91), Rc, { site, isWater, urban: (x, z) => Math.hypot(x, z) < Rc * 1.2 && G0.inUrban(x, z), onRail: (x, z, w) => onRail(x, z, w), taken: sub ? sub.taken : null, onTerr, HL, homes: land.homes || [] });
  leaves();
  // cranes
  craneSpots.forEach(([x, z, h]) => L.crane(root, systems, x, z, h + 20 + r() * 30, r, h));
  if (craneSpots.length) built.notes.push(`${craneSpots.length} construction crane${craneSpots.length > 1 ? 's' : ''}: the city grew ${Math.round((growth - 1) * 100)}% in ten years`);
  // ----- life -----
  traffic(lines, era, popK, site, r);
  streetLamps(lines, era, Rc, r);
  streetFurniture(lines, era, Rc, r, y, c.c, isWater); pigeons();
  if (y >= 1932 && (!built.T || built.T('automobile', 1900))) roadPaint(lines, y, Rc, B, c.c, isWater, r); if (y >= 1922) parkedCars(lines, Rc, B, isWater);
  if (site.water || site.river) boats(era, Rc, site, isWater, r, ds.has('PORT')); canalBoats(era, Rc, site, isWater, lines);
  smoke();
  if (sky) { sky.material.uniforms.uSeed.value = (seedOf(c.n) % 97) / 97; sky.material.uniforms.uCov.value = site.desert ? .60 : site.lat > 48 ? .50 : .535; }
  if (era <= 1 && (site.reg === 'north' || site.reg === 'med') && site.lat > 43) L.windmills(root, systems, Rc, isWater, r, 'mill');
  if (WK.solar || (PZ ? (era >= 3 && (CIV('green_deal') || T('solar'))) : (era === 4 || (era === 3 && y >= 2005 && (site.reg === 'north' || site.reg === 'na'))))) L.windmills(root, systems, Rc, isWater, r, 'turbine');
  if (era === 4) drones(Rc, r);
}


// ---------- skyscrapers ----------
let arcoOn = false;
// shop fascias and blade signs: theatre bulbs (1910s+), neon (1950s+), LED (1990s+), holograms (2030s+)
function signs(L, x, z, w, d, h, rot, dist, r) {
  const y = built.y, east = built.site && built.site.reg === 'east'; if (y < 1905 || dist > (y >= 1950 ? 0.6 : 0.35) || r() > (y >= 1950 ? (east ? .75 : .45) : 0.25)) return;
  const pal = y >= 2030 ? ['#5ff6ff', '#ff5fe0', '#9d7bff', '#5fffb0'] : y >= 1950 ? ['#e8344f', '#e8b52a', '#2a9fd0', '#f0702a', '#8a48c9', '#3fae5a'] : ['#c43b2c', '#2f5a93', '#2f6a4a', '#c9962a'];
  const cr = Math.cos(rot), sr = Math.sin(rot), off = (u, v) => [x + u * cr - v * sr, z + u * sr + v * cr], pk = () => pal[Math.floor(r() * pal.length)], hh = Math.min(h - 5.4, east ? 3 + r() * 6 : 1.6 + r() * 2.2);
  if (hh > 1.2) for (const s of r() < .5 ? [1] : [1, -1]) { const dp = east ? 1.0 : .85, [bx, bz] = off((r() - .5) * w * .8, s * (d / 2 + dp / 2 + .12)); L.push([bx, 4.6, bz, .22, hh, dp, rot, pk()]); }
  if (h > 11 && w > 8 && y >= 1920 && r() < (east ? .4 : .22)) { const [fx, fz] = off(0, d * .3); L.push([fx, h + 1.4, fz, Math.min(w * .84, 11), 2.6 + r() * 1.4, .3, rot, pk()]); }
  if (y >= 2030 && h > 14 && r() < 0.4) { const [hx, hz] = off(0, d / 2 + 0.4); L.push([hx, h * 0.35, hz, w * 0.7, h * 0.4, 0.15, rot, pk()]); }
}
function buildTower(L, x, z, bw, rot, rank, total, cap, era, isNA, r, y, hReal = 0, hYear = 0, gap = 1e9) { // hReal: the real tallest building on this block, in metres
  const g = 1 - 0.7 * (rank / Math.max(1, total)), fl = hReal ? hReal / 3.9 : Math.min(Math.max(10, Math.min(gap, bw * 1.7) * 2.5), Math.max(10, cap * g * (0.5 + 0.5 * r()))), H = fl * 3.9, cr = Math.cos(rot), sr = Math.sin(rot), D = L.deco; if (H > 90) built.tops.push([x, H * 1.08, z]);
  if (era === 2 || y < 1958 || (hReal && hYear && hYear < 1960 && (L.sov || ['USA', 'CAN', 'MEX', 'ARG', 'BRA', 'URY', 'VEN', 'CUB', 'COL', 'ITA', 'ESP'].includes(built.c.c)))) { // setback masonry towers of the 1910s-50s (real ones too: Woolworth, the Seven Sisters)
    const col = pickP(L.sov ? ['#dccda8', '#e2d8bf', '#d3c4a0', '#e6dcc6'] : ['#d3c6ab', '#cdbf9f', '#bfae8e', '#e0d8c8', '#b88a6a', '#a07a62', '#9a6a52', '#a9a498', '#c4bca9', '#8f7a66'], r), wm = Math.min(44, H / 5.6), form = L.sov ? .9 : r(), w = Math.min(gap, Math.max(wm, bw * (0.72 + r() * 0.2)) * (form < .22 ? 1.12 : 1)), d = Math.min(gap, Math.max(wm * .86, bw * (0.72 + r() * 0.2)) * (form < .22 ? .74 : 1)); let y0 = 0;
    // no two of them alike: a slab, a shaft on a broad base, the wedding cake of the zoning law, the slim stepped spire
    for (const [sc, f] of form < .22 ? [[1, .30], [.86, .52], [.70, .12], [.5, .06]] : form < .46 ? [[1, .26], [.62, .56], [.52, .12], [.38, .06]] : form < .72 ? [[1, .50], [.88, .14], [.76, .12], [.62, .10], [.48, .08], [.36, .06]] : [[1, .48], [.8, .27], [.6, .15], [.42, .1]]) { L.stone.push([x, y0, z, w * sc, H * f, d * sc, rot, col]); y0 += H * f; }
    const cr2 = L.sov ? .1 : r(), pyr = (rw, hh, c2) => D.push(at(paint(new THREE.CylinderGeometry(0, rw * .7071, hh, 4), c2), x, y0 + hh / 2, z, 0, Math.PI / 4 - rot, 0, 1, 1, d / w)); // crowns: stepped spire, copper pyramid, lantern, or plain
    if (cr2 < .20) { for (const [q, hh] of [[.30, .035], [.22, .035], [.14, .04]]) { L.stone.push([x, y0, z, w * q, H * hh, d * q, rot, '#b9bdc0']); y0 += H * hh; } D.push(cyl(.25, w * .05, H * .13, '#d8dcdc', x, y0, z, 8)); } else if (cr2 < .40) { pyr(w * .46, H * .13, pickP(['#6f9a8c', '#8a5a44', '#b99a4a', '#5f7f78'], r)); D.push(cyl(.15, .4, H * .05, '#d4b44a', x, y0 + H * .12, z, 6)); } else if (cr2 < .50) { L.stone.push([x, y0, z, w * .26, H * .05, d * .26, rot, col]); y0 += H * .05; D.push(at(paint(new THREE.SphereGeometry(w * .14, 14, 8, 0, 6.2832, 0, Math.PI / 2), '#6f9a8c'), x, y0, z)); } else { L.stone.push([x, y0, z, w * .26, 5, d * .26, rot, '#8a8f96']); L.plate.push([x, y0, z, w * .44, 1.4, d * .44, rot, col]); if (cr2 > .8) D.push(cyl(.2, .5, H * .09, '#c9ccca', x, y0 + 5, z, 6)); }
    if (isNA) L.tank.push([x + w * 0.3 * cr, H * 0.48, z + w * 0.3 * sr]);
    return;
  }
  const cols = era === 4 ? ['#8fb0b4', '#a9c0bc', '#7f9fae', '#93a9a0', '#b7bfb4'] : ['#8fa6b8', '#6f8798', '#a9b6bd', '#5d7486', '#b9c3c8', '#7d8f8a', '#9a8a70', '#4f6272'];
  const wMin = Math.min(Math.max(26, bw * 1.8), H / 9); // real supertalls get a believable footprint (about 1:7), even on a small block
  const col = pickP(cols, r), shape = r(), w = Math.min(gap, Math.max(wMin, bw * (0.62 + r() * 0.28))), d = Math.min(gap, Math.max(wMin, bw * (0.62 + r() * 0.28)));
  if (era === 3 && y < 1985 && r() < 0.35) { L.stone.push([x, 0, z, w, H * 0.8, d * 0.6, rot, pickP(['#b9b6ae', '#a8a59c', '#c9c4b8'], r)]); return; } // concrete slab of the 1960s-70s
  if (shape < 0.42) L.glass.push([x, 0, z, w, H, d, rot, col]);
  else if (shape < 0.68) { L.glass.push([x, 0, z, w, H * 0.6, d, rot, col]); L.glass.push([x, H * 0.6, z, w * 0.76, H * 0.25, d * 0.76, rot, col]); L.glass.push([x, H * 0.85, z, w * 0.5, H * 0.15, d * 0.5, rot, col]); }
  else if (shape < 0.85) { const n = 12; for (let k = 0; k < n; k++) L.glass.push([x, H * k / n, z, w * 0.82, H / n + 0.05, d * 0.82, rot + k * (era === 4 ? 0.09 : 0.05), col]); } // twisting tower
  else L.glassR.push([x, 0, z, w * .96, H, w * .96, rot, col]);
  if (H > 60 && shape < .85) { const pk = r(); if (pk < .55) L.stone.push([x, 0, z, w * 1.22, 13 + r() * 6, d * 1.22, rot, pickP(['#b9b6ae', '#8f959a', '#cfc8ba'], r)]); if (shape < .42 && r() < .5) L.plate.push([x, H, z, w * .92, 4.5, d * .92, rot, '#8f9498']); }
  { // the roof: parapet, plant rooms, fans, now and then a landing place or a garden
    const T = 11 * (era === 4 ? .09 : .05), [tw, td, ta] = shape < .42 ? [w, d, rot] : shape < .68 ? [w * .5, d * .5, rot] : shape < .85 ? [w * .82, d * .82, rot + T] : [w * .845, w * .845, rot], round = shape >= .85, ca = Math.cos(ta), sa = Math.sin(ta), on = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca], y0 = H + (H > 60 && shape < .42 && L.plate.length && L.plate[L.plate.length - 1][1] === H ? 4.5 : 0), pc = pickP(['#aeb4b8', '#8f979c', '#c9ccca'], r);
    if (round) D.push(at(paint(new THREE.CylinderGeometry(tw * .5, tw * .5, 1.5, 36, 1, true), pc), x, H + .7, z), at(paint(new THREE.CylinderGeometry(tw * .485, tw * .485, 1.5, 36, 1, true).scale(-1, 1, 1), '#7d8488'), x, H + .7, z), at(paint(new THREE.CylinderGeometry(tw * .485, tw * .485, .2, 36), '#767b7f'), x, H + .12, z)); else { L.plate.push([x, y0, z, tw * .96, .22, td * .96, ta, '#777c80']); for (const q of [-1, 1]) { let p = on(q * (tw / 2 - .3), 0); L.plate.push([p[0], y0, p[1], .6, 1.6, td, ta, pc]); p = on(0, q * (td / 2 - .3)); L.plate.push([p[0], y0, p[1], tw, 1.6, .6, ta, pc]); } }
    if (tw > 11) { const k = r(), a = on((r() - .5) * tw * .16, -td * .14); L.stone.push([a[0], y0 + .2, a[1], tw * .44, 3.8, td * .32, ta, '#8d9398']); const b2 = on(tw * .22, td * .24); if (k < .3 && tw > 17) { const R0 = Math.min(tw, td) * .20, c2 = on(-tw * .16, td * .24); D.push(at(paint(new THREE.CylinderGeometry(R0, R0, .5, 28), '#5d6468'), c2[0], y0 + .9, c2[1]), at(paint(new THREE.TorusGeometry(R0 * .82, .16, 4, 30), '#f2c93a'), c2[0], y0 + 1.2, c2[1], Math.PI / 2), at(paint(new THREE.BoxGeometry(R0 * .16, .06, R0 * .9), '#f4f4f0'), c2[0] - R0 * .24, y0 + 1.2, c2[1]), at(paint(new THREE.BoxGeometry(R0 * .16, .06, R0 * .9), '#f4f4f0'), c2[0] + R0 * .24, y0 + 1.2, c2[1]), at(paint(new THREE.BoxGeometry(R0 * .5, .06, R0 * .15), '#f4f4f0'), c2[0], y0 + 1.2, c2[1])); } else if (k < .55 || era === 4) { const c2 = on(0, td * .24); L.plate.push([c2[0], y0 + .2, c2[1], tw * .8, .35, td * .34, ta, '#5f8a46']); for (let q = 0; q < 5; q++) { const t = on((q - 2) * tw * .16, td * (.18 + .12 * r())); L.park.push([t[0], t[1], .42, y0 + .5]); } } else L.stone.push([b2[0], y0 + .2, b2[1], tw * .2, 2.4, td * .2, ta, '#9da3a6']);
      for (let q = 0; q < 5; q++) { const t = on((r() - .5) * tw * .74, (r() - .5) * td * .74); L.ac.push([t[0], y0 + .2, t[1], ta, 1.3 + r() * .7]); } } }
  if (rank < 3) D.push(cyl(0.5, 1.2, H * 0.14, '#d8d8d8', x, H, z, 6));
  if (era === 4 && L.neon && r() < 0.35) { const cr0 = Math.cos(rot), sr0 = Math.sin(rot), dd0 = d / 2 + 0.5; L.neon.push([x - dd0 * sr0, H * 0.45, z + dd0 * cr0, w * 0.5, H * 0.3, 0.2, rot, r() < 0.5 ? '#5ff6ff' : '#ff5fe0']); }
  if (era === 4 || arcoOn) for (let k = 1; k < fl / 8; k++) { const o = (k % 2 ? 1 : -1) * w * 0.45; L.park.push([x + o * cr, z + o * sr, 0.6, H * k / (fl / 8)]); }
}
// paving beside the water ends where the water begins: the plates [x, y, z, w, h, d, turn, colour] cut along the shore, with a kerb down to it
function shorePlates(L, G) { if (!L.length || !G.level) return null; const pos = [], nor = [], col = [], K = new THREE.Color(), lv = (x, z) => { const v = G.level(x, z); return v < 0 ? 127 : v - 128; };
  const tri = (a, b, c, n, k) => { for (const p of [a, b, c]) { pos.push(...p); nor.push(...n); col.push(K.r * k, K.g * k, K.b * k); } };
  for (const [x, y, z, w, h, d, turn, c] of L) { K.set(c); const ca = Math.cos(turn), sa = Math.sin(turn), nu = Math.max(4, Math.ceil(w / 3.4)), nv = Math.max(4, Math.ceil(d / 3.4)), top = y + h, at = (i, j) => { const u = w * (i / nu - .5), v = d * (j / nv - .5); return [x + u * ca - v * sa, z + u * sa + v * ca]; }, F = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) F.push(lv(...at(i, j)));
    const wall = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .02) return; const n = [dz / l, 0, -dx / l], A = [a[0], top, a[1]], B = [b[0], top, b[1]], C2 = [b[0], -.7, b[1]], D = [a[0], -.7, a[1]]; tri(A, B, C2, n, .82); tri(A, C2, D, n, .82); tri(A, C2, B, [-n[0], 0, -n[2]], .82); tri(A, D, C2, [-n[0], 0, -n[2]], .82); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], f = q.map(([a, b]) => F[a * (nv + 1) + b]); if (f.every(v => v < 0)) continue; const P = q.map(p => at(...p)), o = [], cut = []; for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; if (f[e] >= 0) o.push(P[e]); if ((f[e] >= 0) !== (f[g] >= 0)) { const t = f[e] / (f[e] - f[g]), m = [P[e][0] + (P[g][0] - P[e][0]) * t, P[e][1] + (P[g][1] - P[e][1]) * t]; o.push(m); cut.push(m); } }
      for (let e = 1; e + 1 < o.length; e++) tri([o[0][0], top, o[0][1]], [o[e][0], top, o[e][1]], [o[e + 1][0], top, o[e + 1][1]], [0, 1, 0], 1); if (cut.length === 2) wall(cut[0], cut[1]); if (i === 0) wall(P[0], P[1]); if (i === nu - 1) wall(P[2], P[3]); if (j === 0) wall(P[3], P[0]); if (j === nv - 1) wall(P[1], P[2]); } }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeBoundingSphere(); return g; }

// ---------- bridges where streets cross water ----------
const strait = (mx, mz, d) => { if (built.c.n in BRIDGES || built.y >= 1930 || d <= (built.y < 1850 ? 70 : built.y < 1890 ? 100 : 150)) return false; for (const v of built.geo.rivers || []) for (let i = 0; i + 1 < v.pts.length; i++) { const [ax, az] = v.pts[i], [bx, bz] = v.pts[i + 1], t = clamp01(((mx - ax) * (bx - ax) + (mz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)); if (Math.hypot(ax + (bx - ax) * t - mx, az + (bz - az) * t - mz) < v.w / 2 + 8) return false; } return true; }; // long bridges over open salt water belong to the age of steel
const noBridge = (n, y) => n in BRIDGES && y < 1975 && !BRIDGES[n].some(b => y >= b[2]); // the great river still without a bridge: neither road nor railway crosses it
function bridges(lines, era, isWater) {
  const parts = [], groups = {}, B = built.B, cand = [], done = [], far = (a, b) => { let m = 1e9; for (const p of a) for (const q of b) m = Math.min(m, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2); return Math.sqrt(m); };
  // on a real plan a bridge may run over several short pieces of its street: it is built in one go from bank to bank and gets a line of its own
  const plan = lines.some(l => l.real) ? STREETS[built.c.n] : null, G = built.geo; if (G.warp && (plan || built.c.n in BRIDGES || (G.rivers || []).some(v => v.canal))) { const LB = BRIDGES[built.c.n] && built.y < 1975 && !built.PZ ? BRIDGES[built.c.n].filter(b => built.y >= b[2]).map(b => [...G.ll(b[0], b[1]), 0]) : null, top = [105, 170, 420, 700, 900][era], Rm = built.Rc * 1.15, look = (A, Z, run, cls, own) => { const dx = Z[0] - A[0], dz = Z[1] - A[1], d = Math.hypot(dx, dz), mx = (A[0] + Z[0]) / 2, mz = (A[1] + Z[1]) / 2; const sm = d < 22, bk = sm ? 7 : 13; if (d < 5 || d > top || d < run * .8 || isWater(A[0] - dx / d * bk, A[1] - dz / d * bk) || isWater(Z[0] + dx / d * bk, Z[1] + dz / d * bk) || !isWater(mx + dz / d * 9, mz - dx / d * 9) || !isWater(mx - dz / d * 9, mz + dx / d * 9) || /* banks on both ends, open water on both sides */ Math.hypot(mx, mz) > Rm || strait(mx, mz, d) || (built.spans && built.spans.some(q => Math.hypot(q[0] - mx, q[1] - mz) < 60)) || (cls > 2 && Math.abs(Math.sin(mx * 12.9 + mz * 78.2) * 43758.5) % 1 > (sm ? .8 : .4) && !LB && !own) || !(G.inUrban(...A) || G.inUrban(...Z))) return; if (LB && !sm && !own) { const q = LB.find(p => Math.hypot(p[0] - mx, p[1] - mz) < Math.max(34, d * .6)); if (!q || q[2]) return; q[2] = 1; } const b = bridgeSpec(era, d + (sm ? 3 : 6)), ex = b.R + (sm ? 5 : 9), ux = dx / d, uz = dz / d, x0 = A[0] - ux * ex, z0 = A[1] - uz * ex, len = d + 2 * ex, l = { o: 0, real: true, cls, main: true, u: Math.hypot(mx, mz), v0: 0, v1: len, len, ang: Math.atan2(dx, dz) + built.theta, br: [], wet: [], pt: (v, off = 0) => [x0 + ux * v + uz * off, z0 + uz * v - ux * off] }; b.c = len / 2; b.r = b.len / 2 + b.R; const P = []; let onR = 0; for (let k = 0; k <= 10; k++) { const p = l.pt(b.c + (k / 5 - 1) * b.r); P.push(p); if (built.onRail && built.onRail(p[0], p[1], 9)) onR++; } cand.push({ l, b, mx, mz, ang: Math.atan2(dx, dz), P, onR, own: true, wet: [0, 0], rank: d + (cls - 1) * 40 + Math.hypot(mx, mz) * .05 }); };
    // the narrowest way over at a place: thirty-six directions, first dry ground on either hand
    const over = (x, z, lim, st) => { if (!isWater(x, z)) return null; let best = null; for (let k = 0; k < 36; k++) { const a = k * Math.PI / 36, dx = Math.cos(a), dz = Math.sin(a), run = q => { for (let d = st; d < lim; d += st) if (!isWater(x + dx * d * q, z + dz * d * q)) return d; return 1e9; }, p = run(1); if (p > lim) continue; const m = run(-1); if (m > lim) continue; if (!best || p + m < best.L) best = { L: p + m, A: [x - dx * m, z - dz * m], Z: [x + dx * p, z + dz * p] }; } return best; };
    const taken = (x, z, rr) => cand.some(q => Math.hypot(q.mx - x, q.mz - z) < rr) || built.landmarks.some(l => Math.hypot(l.x - x, l.z - z) < (l.k === 'PORT' ? 46 : 30));
    if (plan) for (const wy of plan.w) { let A = null, run = 0, p0 = null; for (let i = 1; i + 1 < wy.length; i += 2) { const p1 = G.warp(wy[i], wy[i + 1]); if (p0) { const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(1, Math.ceil(L / 2.5)); for (let t = 1; t <= n; t++) { const p = [p0[0] + (p1[0] - p0[0]) * t / n, p0[1] + (p1[1] - p0[1]) * t / n]; if (isWater(p[0], p[1])) run += L / n; else { if (run > 0 && A) look(A, p, run, wy[0]); A = p; run = 0; } } } p0 = p1; } }
    if (LB) for (const p of LB) { if (p[2] || Math.hypot(p[0], p[1]) > Rm) continue; let o = null; for (let rr = 0; rr <= 60 && !o; rr += 6) for (let a = 0; a < (rr ? 10 : 1) && !o; a++) o = over(p[0] + Math.cos(a * .628) * rr, p[1] + Math.sin(a * .628) * rr, top, 3); if (o && !cand.some(q => Math.hypot(q.mx - p[0], q.mz - p[1]) < 24)) look(o.A, o.Z, o.L, 1, 1); }
    for (const v of G.rivers || []) { if (v.w > 24 || v.rw > 46 || (!v.canal && !v.rw)) continue; let s = 20; for (let i = 0; i + 1 < v.pts.length; i++) { const [ax, az] = v.pts[i], [bx, bz] = v.pts[i + 1], L = Math.hypot(bx - ax, bz - az); while (s < L) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; if (Math.hypot(x, z) < built.Rc * .98 && G.inUrban(x, z) && !taken(x, z, 40)) { const o = over(x, z, 24, 1); if (o && o.L < 24) { const n = cand.length; look(o.A, o.Z, o.L, 4, 1); if (cand.length === n) { s += 9; continue; } } } s += 52; } s -= L; } } }
  for (const l of lines) { const none = !l.main && Math.round(l.u / B) % 3; l.br = []; l.wet = [];
    let inW = false, s0 = 0;
    const ext = l.real ? 0 : B * 2, end = l.v1 + ext; for (let v = l.v0 - ext; v <= end + 4; v += 4) { const [x, z] = l.pt(v), w = v <= end && isWater(x, z);
      if (w && !inW) { inW = true; s0 = v; }
      else if (!w && inW) { inW = false; const len = v - s0; if (!none && !l.real && s0 > l.v0 - ext && v <= end && len > 8 && len < [150, 240, 480, 700, 900][era] && !strait(...l.pt((s0 + v) / 2), len)) { const b = bridgeSpec(era, len + 6), [mx, mz] = l.pt((s0 + v) / 2), ang = l.ang - built.theta; b.c = (s0 + v) / 2; b.r = b.len / 2 + b.R; const P = []; let onR = 0; for (let k = 0; k <= 10; k++) { const p = l.pt(b.c + (k / 5 - 1) * b.r); P.push(p); if (built.onRail && built.onRail(p[0], p[1], 9)) onR++; } cand.push({ l, b, mx, mz, ang, P, onR, wet: [s0 - 3, v + 3], rank: b.len + (l.main ? 0 : 60) + Math.hypot(mx, mz) * .05 }); } else if (len > 2) l.wet.push([s0 - 3, v + 3]); } } }
  // no two bridges run into one another, and none into the railway: the shorter ones and those of the main streets come first, the other streets end at the quay
  cand.sort((p, q) => p.rank - q.rank); for (const q of cand) { if (q.onR || done.some(d => far(d.P, q.P) < (d.b.sm && q.b.sm ? 13 : d.b.sm || q.b.sm ? 18 : 24))) { if (!q.own) q.l.wet.push(q.wet); continue; } done.push(q); q.l.br.push(q.b); if (q.own) lines.push(q.l); const Bg = at(bridgeGeo(q.b, q.b.sm ? 5.0 : Math.min(15, B * .2), { y: built.y, iron: ['#4c5a5e', '#6a4038', '#4a5a52'][Math.round(Math.abs(q.mx + q.mz)) % 3], tone: q.b.sm ? (built.site.cc === 'NLD' ? ['#7c5c4b', '#93866f', '#7a7060', '#a89b82'] : ['#a3977f', '#ab9f88', '#8a8272', '#bdb196']) : null }), q.mx, 0, q.mz, 0, q.ang); parts.push(Bg); const gk = Math.floor(q.mx / 190) + ',' + Math.floor(q.mz / 190); (groups[gk] = groups[gk] || []).push([Bg, q.b.sm, q.mx, q.mz]); }
  for (const l of Object.values(groups)) { const mx = l.reduce((a, q) => a + q[2], 0) / l.length, mz = l.reduce((a, q) => a + q[3], 0) / l.length, lod = new THREE.LOD(); lod.position.set(mx, 0, mz); [[l.map(q => q[0]), 0], [l.map(q => lite(q[0], q[1] ? .95 : 1.7, false)), PHONE ? 170 : 330]].forEach(([p, d]) => { const m = new THREE.Mesh(merge(p.map(g => { if (g.attributes.glow) g.deleteAttribute('glow'); return g.index && !d ? g.toNonIndexed() : g; })).translate(-mx, 0, -mz), materials().v); m.castShadow = m.receiveShadow = true; lod.addLevel(m, d); }); root.add(lod); }
  if (parts.length) { built.notes.push(era <= 1 ? 'Stone bridges' : era === 2 ? 'Steel bridges' : 'Road bridges'); }
}
// the streets along canals and rivers: a paved strip behind the quay wall, broken where a side canal or a bridge head comes in
function quayStreets(isWater, bar, Rc, era, pave) { const G = built.geo, out = [], cc = built.site.cc, ven = built.c.n === 'Venice', heads = (built.lines || []).flatMap(l => (l.br || []).flatMap(b => [-1, 1].map(q => l.pt(b.c + q * (b.len / 2 + b.R * .5), 0))));
  for (const v of G.rivers || []) { if (!v.canal && !v.rw) continue; const big = v.w > 30, wide = ven ? 2.6 : cc === 'NLD' ? 3.4 : big ? 5 : 3, gap = ven ? .9 : 1.7, P = v.pts;
    for (const q of [-1, 1]) { let run = []; const flush = () => { let i = 0; while (i + 1 < run.length) { let j = i + 1; for (let k = i + 2; k < run.length; k++) { const [ax, az] = run[i], [bx, bz] = run[k], L = Math.hypot(bx - ax, bz - az); if (L > 170 || run.slice(i + 1, k).some(([x, z]) => Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / L > .85)) break; j = k; } const [ax, az] = run[i], [bx, bz] = run[j], L = Math.hypot(bx - ax, bz - az); i = j; if (L < 9) continue; const dx = (bx - ax) / L, dz = (bz - az) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2; pave(mx, mz, wide, L + 1.2, Math.atan2(-dx, dz)); if (L < 24) continue; const side = isWater(mx + dz * (wide / 2 + gap + 2.4), mz - dx * (wide / 2 + gap + 2.4)) ? 1 : -1;
          out.push({ o: 0, real: true, quay: side, qw: wide, cls: 5, u: Math.hypot(mx, mz), v0: 0, v1: L, len: L, main: false, br: [], wet: [], ang: Math.atan2(dx, dz) + built.theta, pt: (t, off = 0) => [ax + dx * t + dz * off, az + dz * t - dx * off] }); } run = []; };
      let s = 3; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * q, nz = (bx - ax) / L * q; for (; s < L; s += 7) { const x0 = ax + (bx - ax) * s / L, z0 = az + (bz - az) * s / L; if (Math.hypot(x0, z0) > Rc * 1.02) { flush(); continue; } let e = 2; while (e < 90 && isWater(x0 + nx * e, z0 + nz * e)) e += .6; const o = e + gap + wide / 2, x = x0 + nx * o, z = z0 + nz * o; if (e >= 90 || !G.inUrban(x, z) || isWater(x + nx * wide * .6, z + nz * wide * .6) || isWater(x, z) || bar(x, z) || heads.some(h => Math.hypot(h[0] - x, h[1] - z) < 5.4)) flush(); else { const l = run[run.length - 1]; if (l && Math.hypot(l[0] - x, l[1] - z) > 16) flush(); run.push([x, z]); } } s -= L; } flush(); } }
  return out; }
// stone quays where the town meets the water: a wall down to it, a coping, and from the steam age a parapet or a railing; open where a bridge or a pier begins
function quays(lines, Rc, era, y, popK) { const G = built.geo; if (!G.level || popK < 18) return; const st = Math.max(3.4, G.res * 1.15), R = Math.min(Rc * .86, 1300), n = Math.ceil(R / st), W = n * 2 + 1; let V = new Float32Array(W * W); let any = 0; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const v = G.level((i - n) * st, (j - n) * st); V[j * W + i] = v < 0 ? 255 : v; if (v >= 0 && v < 128) any++; } if (!any) return; for (let p = 0; p < 3; p++) { const T = V.slice(); for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; T[o] = V[o] * .25 + (V[o - 1] + V[o + 1] + V[o - W] + V[o + W]) * .125 + (V[o - W - 1] + V[o - W + 1] + V[o + W - 1] + V[o + W + 1]) * .0625; } V = T; }
  const ports = built.quayP || [], brs = []; for (const l of lines) for (const b of l.br || []) brs.push([l, b, l.pt(b.c, 0), l.ang - built.theta]); const segs = [], put = (ax, az, bx, bz) => { const mx = (ax + bx) / 2, mz = (az + bz) / 2, d = Math.hypot(mx, mz), L = Math.hypot(bx - ax, bz - az); if (d > R || L < .25 || ports.some(([x, z, dx, dz, hw]) => Math.abs((mx - x) * dz - (mz - z) * dx) < hw && Math.abs((mx - x) * dx + (mz - z) * dz) < 15) || !G.inUrban(mx, mz)) return;
    for (const [, b, [cx, cz], a] of brs) { const dx = mx - cx, dz = mz - cz, al = dx * Math.sin(a) + dz * Math.cos(a), la = dx * Math.cos(a) - dz * Math.sin(a); if (Math.abs(la) < 9.5 && Math.abs(al) < b.len / 2 + b.R + 4) return; } let nx = -(bz - az) / L, nz = (bx - ax) / L; if (G.isWater(mx + nx * st * .8, mz + nz * st * .8)) { nx = -nx; nz = -nz; } segs.push([mx, mz, Math.atan2(bx - ax, bz - az), L, nx, nz]); };
  for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) { const a = V[j * W + i], b = V[j * W + i + 1], c = V[(j + 1) * W + i + 1], d = V[(j + 1) * W + i], k = (a < 128) + (b < 128) * 2 + (c < 128) * 4 + (d < 128) * 8; if (!k || k === 15) continue; const x = (i - n) * st, z = (j - n) * st, u = (p, q) => Math.max(.04, Math.min(.96, (128 - p) / (q - p || 1))), T = [x + st * u(a, b), z], Rr = [x + st, z + st * u(b, c)], B = [x + st * u(d, c), z + st], Lf = [x, z + st * u(a, d)];
    const P = { 1: [Lf, T], 2: [T, Rr], 3: [Lf, Rr], 4: [Rr, B], 5: [Lf, T, Rr, B], 6: [T, B], 7: [Lf, B], 8: [B, Lf], 9: [T, B], 10: [T, Rr, B, Lf], 11: [Rr, B], 12: [Rr, Lf], 13: [T, Rr], 14: [Lf, T] }[k]; for (let q = 0; q < P.length; q += 2) put(...P[q], ...P[q + 1]); }
  if (!segs.length) return; const M = segs.length, st0 = era <= 2 ? ['#a59c88', '#978e7b', '#b0a793'] : ['#a3a29b', '#b0aea6', '#98978f'], par = era >= 1 && popK > 90, m = new THREE.InstancedMesh(boxOf([0, 1, 2], 0), materials().plate, M * (par ? 3 : 2)); let q = 0; const add = (x, y0, z, a, w, h, L, col) => { M4.compose(P3.set(x, y0 + h / 2, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(w, h, L)); m.setMatrixAt(q, M4); m.setColorAt(q++, CC.set(col)); };
  segs.forEach(([x, z, a, L, nx, nz], i) => { const c = st0[(i * 7) % 3]; add(x + nx * .35, -1.2, z + nz * .35, a, 1.1, 1.62, L + .5, c); add(x + nx * .75, .30, z + nz * .75, a, 1.9, .20, L + .7, '#bdb5a3'); if (par) era <= 2 ? add(x + nx * .45, .48, z + nz * .45, a, .36, .82, L + .25, c) : add(x + nx * .40, 1.34, z + nz * .40, a, .07, .07, L + .15, '#5a6066'); });
  m.count = q; m.castShadow = !PHONE; m.receiveShadow = true; m.frustumCulled = false; m.userData.keepGeo = false; root.add(m); if (era >= 3 && par) { const pl = flock(new THREE.BoxGeometry(.05, .92, .05), null, materials().plate, M * 2, { r: 170, cap: 1100, cast: false }); let k = 0; segs.forEach(([x, z, a, L, nx, nz]) => { for (const e of [-.25, .25]) { M4.compose(P3.set(x + nx * .40 + Math.sin(a) * L * e, .90, z + nz * .40 + Math.cos(a) * L * e), Q.identity(), S3.set(1, 1, 1)); pl.setMatrixAt(k, M4); pl.setColorAt(k++, CC.set('#5a6066')); } }); }
  if (era >= 1) built.notes.push('Stone quays along the water'); }
// how high the road lies at v, and where a traveller has to turn round because there is no bridge
const roadY = (l, v) => { if (l.br) for (const b of l.br) if (Math.abs(v - b.c) < b.r) return bridgeY(b, v - b.c); if (l.lc) for (const b of l.lc) { const d = b.r - Math.abs(v - b.c); if (d > 0) return .1 + .92 * Math.min(1, d / 6); } return .1; };
// where a street meets the railway: the chief ones cross it on the level, between gates and signals, the others end at the fence
function levelCrossings(lines, era, isWater) { const R = built.rails, l2 = []; if (!R || !R.length || (era === 4 && built.railEl)) return; const Rc = built.Rc, done = [];
  const g = (pts, col) => { const o = new THREE.BufferGeometry(), p = []; for (const [a, b, c, d] of pts) p.push(...a, ...b, ...c, ...a, ...c, ...d); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); return paint(o, col); };
  for (const l of lines) { if (l.cls === 1 || (l.br && l.br.length && l.br[0].len > l.len * .6)) continue; const [x0, z0] = l.pt(l.v0), [x1, z1] = l.pt(l.v1), L = Math.hypot(x1 - x0, z1 - z0) || 1, dx = (x1 - x0) / L, dz = (z1 - z0) / L; for (const q of R) { const s0 = (x0 - q.px) * -q.sa + (z0 - q.pz) * q.ca, s1 = (x1 - q.px) * -q.sa + (z1 - q.pz) * q.ca, sn = Math.abs(dx * -q.sa + dz * q.ca); if (s0 * s1 > 0 && Math.min(Math.abs(s0), Math.abs(s1)) > 7) continue; if (sn < .05) { const [mx, mz] = l.pt((l.v0 + l.v1) / 2), al = (mx - q.px) * q.ca + (mz - q.pz) * q.sa; if (!q.ray || al > -10) (l.wet = l.wet || []).push([l.v0, l.v1]); continue; }
      const u = s0 / (s0 - s1 || 1e-6), v = l.v0 + (l.v1 - l.v0) * u, [x, z] = l.pt(v), al = (x - q.px) * q.ca + (z - q.pz) * q.sa; if (q.ray && al < -8) continue; const rr = 8.2 / Math.max(.3, sn) + 5.5, ok = sn > .5 && Math.abs(al) > 60 && (!q.lift || q.lift(al) < .25) && (l.main || l.len > 70) && v - l.v0 > rr + 1 && l.v1 - v > rr + 1 && Math.hypot(x, z) < Rc * 1.3 && done.length < (PHONE ? 8 : 18) && !isWater(x, z) && !isWater(...l.pt(v - rr)) && !isWater(...l.pt(v + rr)) && done.every(p => Math.hypot(p[0] - x, p[1] - z) > 26);
      if (!ok) { (l.wet = l.wet || []).push([v - 9.5 / Math.max(.3, sn) - 1, v + 9.5 / Math.max(.3, sn) + 1]); continue; }
      done.push([x, z]); (l.lc = l.lc || []).push({ c: v, r: rr }); const w = (l.main ? 11.5 : 8) / 2, h = 1.0, k = rr - 6, a = Math.atan2(dx, dz), P = (X, Y, Z) => [X, Y, Z], col = era >= 3 ? '#55544f' : era === 2 ? '#6b6154' : '#86785f', q1 = [[P(-w, .1, -rr), P(-w, h, -k), P(w, h, -k), P(w, .1, -rr)], [P(-w, h, -k), P(-w, h, k), P(w, h, k), P(w, h, -k)], [P(-w, h, k), P(-w, .1, rr), P(w, .1, rr), P(w, h, k)], ...[-1, 1].flatMap(s => { const A = P(s * w, 0, -rr), B = P(s * w, h, -k), C2 = P(s * w, h, k), D = P(s * w, 0, rr), E1 = P(s * w, 0, k), F1 = P(s * w, 0, -k); return s < 0 ? [[A, B, F1, F1], [F1, B, C2, E1], [E1, C2, D, D]].map(t => [t[3], t[2], t[1], t[0]].reverse()) : [[A, F1, B, B], [F1, E1, C2, B], [E1, D, C2, C2]]; })];
      const put = o => l2.push(at(o, x, 0, z, 0, a)); put(g(q1, col)); const tk = Math.atan2(q.ca, q.sa) - a; for (const o of [-2.6, -1.5, -.4, .4, 1.5, 2.6]) put(at(paint(new THREE.BoxGeometry(.72, .1, w * 2 / Math.max(.5, sn) - .4), era >= 3 ? '#4a4742' : '#5f4a35'), Math.cos(tk) * o, h + .02, -Math.sin(tk) * o, 0, tk));
      for (const s of [-1, 1]) { const X = s * (w + .9), Z = s * (k + 1.8), pc = era >= 2 ? '#e8e4da' : '#efeadc'; put(at(paint(new THREE.CylinderGeometry(.13, .16, 3.4, 8), pc), X, 1.7, Z)); if (era >= 2) { for (let n = 0; n < 7; n++) put(at(paint(new THREE.BoxGeometry(.11, .86, .15), n % 2 ? '#c8372c' : '#f2efe6'), X - s * (.14 + n * .13), 1.5 + n * .84, Z, 0, 0, s * .15)); put(at(paint(new THREE.BoxGeometry(.34, .7, .3), '#3a3d40'), X + s * .1, .95, Z)); if (built.y >= 1925) put(at(paint(new THREE.BoxGeometry(.95, .5, .16), '#1e2022'), X, 3.1, Z)); if (built.y >= 1925) for (const e of [-.24, .24]) put(at(paint(new THREE.CylinderGeometry(.14, .14, .06, 10), '#d8372a'), X + e, 3.1, Z + s * .1, Math.PI / 2)); if (built.y >= 1908) for (const e of [.7, -.7]) put(at(paint(new THREE.BoxGeometry(1.7, .2, .06), '#f2efe6'), X, 3.75, Z, 0, 0, e)); }
        else for (const y of [.5, .9, 1.3]) put(at(paint(new THREE.BoxGeometry(.1, .12, w * 1.5), pc), X, y, Z + s * w * .75)); } } }
  if (l2.length) { const m = new THREE.Mesh(merge(l2.map(o => { if (o.attributes.uv) o.deleteAttribute('uv'); return o.index ? o.toNonIndexed() : o; })), materials().v); m.castShadow = !PHONE; m.receiveShadow = true; m.userData.near = 900; root.add(m); built.notes.push('Level crossings with gates'); } }
const shore = (l, a) => { if (l.wet) for (const [p, q] of l.wet) if (a.v > p && a.v < q) { if (a.v - p < q - a.v) { a.v = p; a.dir = -1; } else { a.v = q; a.dir = 1; } return; } };

// ---------- helpers for nature & trees ----------
const TREES = st => st.high ? [['oak', 78], ['poplar', 22]] : st.desert ? [['palm', 62], ['cypress', 20], ['oak', 18]] : st.reg === 'islam' ? (st.lat > 36 ? [['cypress', 32], ['plane', 30], ['oak', 38]] : [['palm', 50], ['cypress', 22], ['oak', 28]]) : st.reg === 'med' ? [['oak', 34], ['cypress', 24], ['upine', 24], ['plane', 18]] : st.reg === 'africa' ? [['acacia', 44], ['palm', 26], ['oak', 30]] : st.reg === 'south' ? [['palm', 36], ['oak', 64]] : st.reg === 'east' && Math.abs(st.lat) < 23.6 ? [['palm', 34], ['oak', 58], ['plane', 8]] : st.reg === 'latam' ? (Math.abs(st.lat) < 27 ? [['palm', 38], ['oak', 50], ['jaca', 12]] : [['oak', 60], ['plane', 25], ['jaca', 15]])
  : st.reg === 'east' ? [['oak', 38], ['upine', 24], ['cherry', 14], ['ginkgo', 12], ['fir', 12]] : st.reg === 'ortho' ? [['birch', 34], ['oak', 38], ['fir', 28]] : st.lat > 57 ? [['fir', 52], ['birch', 48]] : st.reg === 'na' ? (st.lat > 41 ? [['oak', 58], ['plane', 20], ['fir', 22]] : [['oak', 72], ['plane', 28]]) : [['oak', 52], ['plane', 22], ['poplar', 13], ['birch', 13]];
const STREETTREE = st => st.desert ? 'palm' : ['oak', 'plane', 'poplar'].some(k => TREES(st).some(t => t[0] === k)) ? (st.reg === 'south' || (st.reg === 'latam' && Math.abs(st.lat) < 24) ? 'palm' : st.reg === 'africa' ? 'oak' : 'plane') : TREES(st)[1][0];
const EVER = new Set(['fir', 'cypress', 'upine', 'palm', 'acacia']);
let leafy2 = null; // the detailed leaves of the trees nearest the camera
// Crowds of trees, lamps, cars and figures: those near the camera in full, the rest in a few faces, and nothing that is behind it
const FLOCK = [], flkP = new THREE.Vector3(1e9, 0, 0), flkD = new THREE.Vector3(), flkT = new THREE.Vector3();
function flock(hi, lo, mat, n, { r = 240, far = 1e9, cap = 400, cast = true, tint = true, moving = false, rec = false, fine = null, fr = 70, fcap = 24, star = null, sr = 9, scap = 2, depth = null } = {}) {
  const F = { n, M: new Float32Array(n * 16), C: tint ? new Float32Array(n * 3).fill(1) : null, r2: r * r, f2: far * far, cap: Math.min(n, PHONE ? Math.max(24, Math.round(cap * .35)) : cap), moving, instanceMatrix: {}, instanceColor: {},
    setMatrixAt(i, m) { m.toArray(F.M, i * 16); }, getMatrixAt(i, m) { m.fromArray(F.M, i * 16); }, setColorAt(i, c) { if (F.C) c.toArray(F.C, i * 3); }, getColorAt(i, c) { F.C ? c.fromArray(F.C, i * 3) : c.setRGB(1, 1, 1); } };
  const mk = (g, cnt, sh) => { const q = new THREE.InstancedMesh(g, mat, cnt); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (tint) { q.setColorAt(0, CC.setRGB(1, 1, 1)); q.instanceColor.setUsage(THREE.DynamicDrawUsage); } q.castShadow = sh; q.receiveShadow = rec; q.frustumCulled = false; q.userData.keepGeo = true; q.count = 0; if (depth) q.customDepthMaterial = depth; root.add(q); return q; };
  if (star && !PHONE) { F.sr2 = sr * sr; F.scap = scap; F.mkS = () => { F.st = mk(star(), scap, cast); }; } F.hi = mk(hi, F.cap, cast); F.lo = lo ? mk(lo, n, cast && !PHONE) : null; F.fcap = Math.min(n, PHONE ? Math.ceil(fcap * .3) : fcap); F.fr2 = fine ? (PHONE ? fr * .55 : fr) ** 2 : 0; F.fi = fine && typeof fine !== 'function' ? mk(fine, F.fcap, cast) : null; if (typeof fine === 'function') F.mkF = () => { F.fi = mk(fine(), F.fcap, cast); F.mkF = null; }; FLOCK.push(F); return F; }
function herd(F) { const c = camera.position, d = flkD, cs = flock.cs || .7, H = F.hi, L = F.lo, hm = H.instanceMatrix.array, hc = F.C && H.instanceColor.array, lm = L && L.instanceMatrix.array, lc = L && F.C && L.instanceColor.array, M = F.M, C = F.C, G = F.fi, gm = G && G.instanceMatrix.array, gc = G && F.C && G.instanceColor.array, S = F.st, sm = S && S.instanceMatrix.array, sc = S && F.C && S.instanceColor.array; let a = 0, b = 0, f3 = 0, s4 = 0;
  for (let i = 0; i < F.n; i++) { if (F.skip && F.skip[i]) continue; const o = i * 16, x = M[o + 12] - c.x, y = M[o + 13] - c.y, z = M[o + 14] - c.z, q = x * x + y * y + z * z; if (q > F.f2) continue; const dt = x * d.x + y * d.y + z * d.z; if (dt < -46 || (q > 6400 && dt + 40 < Math.sqrt(q) * cs)) continue;
    if (F.mkS && !S && street && q < F.sr2 && performance.now() - herd.t > 90) { herd.t = performance.now(); F.mkS(); } if (F.mkF && q < F.fr2 && performance.now() - herd.t > 90) { herd.t = performance.now(); F.mkF(); F.dirty = 1; }
    let T, K, j; if (S && q < F.sr2 && s4 < F.scap) { T = sm; K = sc; j = s4++; } else if (G && q < F.fr2 && f3 < F.fcap) { T = gm; K = gc; j = f3++; } else if (q < F.r2 && a < F.cap) { T = hm; K = hc; j = a++; } else if (L) { T = lm; K = lc; j = b++; } else continue; const t = j * 16; for (let e = 0; e < 16; e++) T[t + e] = M[o + e]; if (C) { K[j * 3] = C[i * 3]; K[j * 3 + 1] = C[i * 3 + 1]; K[j * 3 + 2] = C[i * 3 + 2]; } }
  for (const [m, n] of [[H, a], [L, b], [G, f3], [S, s4]]) { if (!m) continue; m.count = n; m.visible = n > 0; m.boundingSphere = null; if (!n) continue; const A = m.instanceMatrix; A.clearUpdateRanges(); A.addUpdateRange(0, n * 16); A.needsUpdate = true; if (C) { const B = m.instanceColor; B.clearUpdateRanges(); B.addUpdateRange(0, n * 3); B.needsUpdate = true; } } }
herd.t = 0;
function flocks(force) { if (!FLOCK.length) return; const c = camera.position; camera.getWorldDirection(flkT); const turn = force || flkP.distanceTo(c) > Math.max(4, c.y * .05) || flkD.dot(flkT) < .9988; if (turn) { flkP.copy(c); flkD.copy(flkT); const t = Math.tan(camera.fov * Math.PI / 360); flock.cs = Math.cos(Math.atan(t * Math.hypot(1, camera.aspect))) - .06; } for (const F of FLOCK) if (turn || F.moving || F.dirty) { F.dirty = 0; herd(F); } }
// a tree seen from far away: its outline and its shade in a handful of faces, taken from the simple tree
const FARTREE = {}; function treeFar(k) { if (FARTREE[k]) return FARTREE[k]; const g = treeLow(k); g.computeBoundingBox(); const b = g.boundingBox, H = b.max.y, W = (b.max.x - b.min.x + b.max.z - b.min.z) / 4 * .9, P = g.attributes.position, A = g.attributes.color, m = [0, 0, 0]; let n = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > H * .5) { m[0] += A.getX(i); m[1] += A.getY(i); m[2] += A.getZ(i); n++; }
  const cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2, cone = k === 'fir' || k === 'cypress' || k === 'poplar', y0 = k === 'palm' ? H * .74 : cone ? H * .08 : H * .26, o = k === 'palm' ? new THREE.ConeGeometry(W, H - y0, 6, 1, true).toNonIndexed().translate(cx, (H + y0) / 2, cz) : cone ? new THREE.ConeGeometry(W * 1.06, H - y0, 5, 1, true).toNonIndexed().translate(cx, (H + y0) / 2, cz) : new THREE.IcosahedronGeometry(1, 0).scale(W, (H - y0) / 2, W).translate(cx, (H + y0) / 2, cz), Q = o.attributes.position, N = o.attributes.normal, a = new Float32Array(Q.count * 3);
  for (let i = 0; i < Q.count; i++) { const x = (Q.getX(i) - cx) / W, y = (Q.getY(i) - y0) / (H - y0), z = (Q.getZ(i) - cz) / W, L = Math.hypot(x, y * 2 - .9, z) || 1, v = .74 + .42 * y; N.setXYZ(i, x / L, cone ? .35 : (y * 2 - .8) / L, z / L); a[i * 3] = m[0] / n * v; a[i * 3 + 1] = m[1] / n * v; a[i * 3 + 2] = m[2] / n * v; } o.deleteAttribute('uv'); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); let f = o; if (k === 'palm') { const t = new THREE.CylinderGeometry(.16, .24, y0 + .4, 3, 1, true).toNonIndexed().translate(cx * .5, y0 / 2, cz * .5); t.deleteAttribute('uv'); f = mergeGeometries([paint(t, '#857052'), o]); } return (FARTREE[k] = f); }
function plantTrees(list, era, wild) { const hz = built.geo && built.geo.hills && built.geo.hills.hz; if (hz) { const far = hz[0] + (hz[1] - hz[0]) * .4; list = list.filter(t => Math.hypot(t[0], t[1]) < far); } // single trees out in the haze of the plain would float
  { const bl = (built.lines || []).filter(l => l.br && l.br.length); if (bl.length) list = list.filter(([x, z]) => !bl.some(l => l.br.some(b => { const [ax, az] = l.pt(b.c - b.r), [bx, bz] = l.pt(b.c + b.r), dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * u, z - az - dz * u) < 9.5; }))); }
  { const HL = built.geo && built.geo.hills; if (HL && wild) list = list.filter(([x, z]) => HL.h(x, z) < 1 || HL.away(x, z) < 17000); } /* no single trees on far mountains */
  if (!list.length) return; const st = built.site, mix = wild ? TREES(st).filter(t => t[0] !== 'jaca') : TREES(st), tot = mix.reduce((a, b) => a + b[1], 0), by = {}, street = STREETTREE(st);
  list.forEach((t, i) => { const [x, z, s] = t, h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; let k = street; if (wild || s > .62) { let q = h * tot; for (const [n, w] of mix) if ((q -= w) <= 0) { k = n; break; } } (by[k] = by[k] || []).push(t); });
  for (const [k, l] of Object.entries(by)) { const m = flock(treeLow(k), treeFar(k), materials().v, l.length, { r: PHONE ? 300 : 720, cap: 1500, fine: treeGeo(k), fr: 230, fcap: 260 }), ev = EVER.has(k);
    l.forEach(([x, z, s, y0], i) => { if (y0 === undefined) y0 = built.geo && built.geo.hill ? Math.max(0, built.geo.hill(x, z) - .5) : 0; const h = Math.abs(Math.sin(x * 3.7 + z * 9.1) * 4375.8) % 1; M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, h * 6.28, 0)), S3.set(s * (.92 + h * .16), s * (.88 + ((h * 7) % 1) * .3), s * (.92 + h * .16))); m.setMatrixAt(i, M4); ev ? CC.setRGB(.84 + h * .24, .80 + h * .24, .78 + h * .22) : CC.setRGB(.80 + ((h * 5) % 1) * .30, .74 + h * .22, .62 + ((h * 3) % 1) * .2); m.setColorAt(i, CC); });
    built.leafs.push({ k, l, m, lf: !!leafGeo(k) }); }
}
// is a place within m metres of the edge of a country road or a motorway?
function wayNear(G) { if (G.wayAt) return G.wayAt; const C = 48, map = new Map(), id = (i, j) => (i + 8192) * 16384 + j + 8192; for (const w of G.ways || []) for (let i = 0; i + 1 < w.pts.length; i++) { const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 30)), s = [ax, az, bx, bz, (w.w || 6) / 2]; let last = -1; for (let k = 0; k <= n; k++) { const q = id(Math.floor((ax + (bx - ax) * k / n) / C), Math.floor((az + (bz - az) * k / n) / C)); if (q === last) continue; last = q; let l = map.get(q); if (!l) map.set(q, l = []); l.push(s); } }
  return (G.wayAt = (x, z, m) => { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = map.get(id(i + a, j + b)); if (l) for (const [ax, az, bx, bz, h] of l) { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < h + m) return true; } } return false; }); }
// the woods within some ninety metres of the eye stand there tree by tree; the clumps they belong to step aside meanwhile
function thicket(woods, site, HL) { if (!woods.length) return; const R = PHONE ? 58 : 98, CAP = PHONE ? 120 : 460, M = materials().v, mix = (m => m.length ? m : [['oak', 1]])(TREES(site).filter(t => !['fir', 'cypress', 'poplar', 'jaca', 'cherry', 'ginkgo', 'plane'].includes(t[0]))), sum = mix.reduce((a, b) => a + b[1], 0), sets = {}, last = v3(1e9, 0, 0), top = {}, h01 = v => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const of = k => { if (sets[k]) return sets[k]; const F = flock(treeLow(k), treeFar(k), M, CAP, { r: 420, cap: CAP, fine: treeGeo(k), fr: R * 1.5, fcap: CAP }); F.n = 0; const g = treeGeo(k); if (!g.boundingBox) g.computeBoundingBox(); top[k] = g.boundingBox.max.y; const o = { k, l: [], m: F, lf: !!leafGeo(k) }; built.leafs.push(o); return (sets[k] = o); };
  systems.push({ update: () => { const c = camera.position; if (last.distanceTo(c) < 5) return; const was = last.near; last.copy(c); last.near = false; const ys = HL ? HL.h(c.x, c.z) : 0; if (c.y - ys > R + 14) { if (!was) return; } for (const w of woods) { if (w.off) for (const i of w.off) w.F.skip[i] = 0; w.off = []; w.F.dirty = 1; if (!w.F.skip) w.F.skip = new Uint8Array(w.F.n); } for (const k in sets) { sets[k].l.length = 0; sets[k].m.skip = null; }
    const near = []; woods.forEach((w, wi) => { const A = w.F.M; for (let i = 0; i < w.F.n; i++) { if (w.gone && w.gone.has(i)) continue; const o = i * 16, dx = A[o + 12] - c.x, dz = A[o + 14] - c.z; if (dx > R || dx < -R || dz > R || dz < -R) continue; const dy = A[o + 13] + 5 - c.y, d = dx * dx + dz * dz + dy * dy; if (d < R * R) near.push([d, wi, i]); } }); near.sort((a, b) => a[0] - b[0]);
    let left = CAP; for (const [, wi, i] of near) { const w = woods[wi], [x, z, s, h] = w.l[i], fir = w.kind === 'fir', n = Math.min(14, Math.round((fir ? 4.6 : 3.9) * s * s)); if (n > left) break; left -= n; w.F.skip[i] = 1; w.off.push(i); const H = (fir ? 12.5 : 9.6) * Math.min(1.7, .55 + s * .45) * (.85 + h * .35), T = w.l[i]; w.F.getColorAt(i, CC); const cr = CC.r, cg = CC.g, cb = CC.b;
      for (let q = 0; q < n; q++) { const a = q * 2.39996 + h * 6.283, e = Math.sqrt((q + .45) / n) * 8.8 * s, X = x + Math.cos(a) * e, Z = z + Math.sin(a) * e, u = h01(X * 12.9898 + Z * 78.233), v = h01(X * 3.71 + Z * 9.13); let k = 'fir'; if (!fir) { let t = u * sum; k = mix[0][0]; for (const [m, wt] of mix) if ((t -= wt) <= 0) { k = m; break; } } const o = of(k), f = H * (.80 + .34 * v) / top[k], F = o.m, j = o.l.length; if (j >= CAP) continue; const y = T[5] > 1 && HL ? HL.h(X, Z) - .4 : -.05; o.l.push([X, Z, f, y]); M4.compose(P3.set(X, y, Z), Q.setFromEuler(E.set(0, u * 6.28, 0)), S3.set(f * (.94 + .2 * v), f, f * (.94 + .2 * v))); F.setMatrixAt(j, M4); F.setColorAt(j, CC.setRGB(cr * (1.04 + .2 * v), cg * (1.02 + .16 * v), cb * (.98 + .14 * v))); } }
    for (const k in sets) { sets[k].m.n = sets[k].l.length; sets[k].m.dirty = 1; } last.near = near.length > 0; built.leafsNew = 1; } }); }
// the painted field at a place, reckoned as the ground shader does it: what grows there (h), how far it is to the edge, the middle of the field and the way its rows run
const tH = (x, z) => { const m = v => ((v % 256) + 256) % 256, i = m(x * 37 + z * 59), j = m(z * 113 + x * 23), v = nzRaw(i, j, 0) * 7.137 + nzRaw(i, j, 1) * 13.71 + nzRaw(i, j, 2) * 3.3; return v - Math.floor(v); };
function fieldAt(x, z, era, rice) { const n = c => nz(x * .00031, z * .00031, c), bx = Math.floor(x / 420 + (n(0) - .5) * 1.1), bz = Math.floor(z / 420 + (n(1) - .5) * 1.1), a = tH(bx, bz) * 3.14159, ca = Math.cos(a), sa = Math.sin(a), qx = ca * x + sa * z, qz = -sa * x + ca * z, fw = rice ? (era < 3 ? 26 : 36) : era < 2 ? 46 : era < 3 ? 70 : 115, fl = fw * (1.4 + tH(bx + 7, bz + 7)), i = Math.floor(qx / fw), j = Math.floor(qz / fl), fx = qx / fw - i, fz = qz / fl - j, mx = (i + .5) * fw, mz = (j + .5) * fl;
  return { h: tH(i + bx * 13, j + bz * 13), h2: tH(i * 3 + bx, j * 5 + bz), farm: n(1) + (nz(x * .0021 + .3, z * .0021 + .3, 2) - .4) * .2, edge: Math.min(Math.min(fx, 1 - fx) * fw, Math.min(fz, 1 - fz) * fl), cx: ca * mx - sa * mz, cz: sa * mx + ca * mz, dir: -a, w: fw, l: fl, i, j, id: bx + '|' + bz + '|' + i + '|' + j }; }
// olive trees stand on the dots that the ground shader paints in their fields
function groves(r, Rc, era, free) { const R1 = Rc * 1.08 + (PHONE ? 300 : 900), F = new Map(), T = [], S1 = 7.4; for (let x = -R1; x <= R1; x += 26) for (let z = -R1; z <= R1; z += 26) { const d = Math.hypot(x, z); if (d < Rc * 1.08 || d > R1) continue; const f = fieldAt(x, z, era, false); if (f.h > .604 && f.h < .856 && f.farm > .50 && !F.has(f.id)) F.set(f.id, f); }
  for (const f of F.values()) { const a = -f.dir, ca = Math.cos(a), sa = Math.sin(a); for (let i = Math.floor(f.i * f.w / S1); i * S1 < (f.i + 1) * f.w; i++) for (let j = Math.floor(f.j * f.l / S1); j * S1 < (f.j + 1) * f.l; j++) { const qx = (i + .5 - (tH(i, j) - .5) * .22) * S1, qz = (j + .5 - (tH(i + 9, j + 9) - .5) * .22) * S1, x = ca * qx - sa * qz, z = sa * qx + ca * qz, d = Math.hypot(x, z); if (d < Rc * 1.1 || d > R1) continue; const g = fieldAt(x, z, era, false); if (g.id !== f.id || g.edge < 3.2 || !free(x, z, 3)) continue; T.push([d, x, z, i * 7 + j]); } }
  if (!T.length) return; T.sort((a, b) => a[0] - b[0]); T.length = Math.min(T.length, PHONE ? 420 : 2600); const g = treeGeo('oak'); if (!g.boundingBox) g.computeBoundingBox(); const H = g.boundingBox.max.y, m = flock(treeLow('oak'), treeFar('oak'), materials().v, T.length, { r: PHONE ? 160 : 420, cap: 900, fine: g, fr: 130, fcap: 170, far: 2600 });
  T.forEach(([, x, z, k], i) => { const h = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, s = (3.7 + h * 1.3) / H; M4.compose(P3.set(x, 0, z), Q.setFromEuler(E.set(0, h * 6.28, 0)), S3.set(s * 1.25, s, s * 1.25)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.setRGB(.92 + h * .16, .90 + h * .12, 1.05 + h * .2)); }); built.notes.push('Olive groves'); }
// herds at grass, and people at work in the fields round the town; in the snow they stay at home
function pastoral(r, Rc, { site, isWater, urban, onRail, taken, onTerr, HL, homes }) { const c = built.c, cc = c.c, y = built.y, M = materials().vSoft, P = pastures(cc, y, { desert: site.desert, lat: site.lat, lon: llOf(c.h)[0], city: c.n }), at = wayNear(built.geo), by = {}, spots = [], used = new Set(), era = built.era, rice = riceLand(cc, site.lat, llOf(c.h)[0], y), far = PHONE ? 900 : 1900; if (!P.herds.length) return;
  const free = (x, z, m) => !isWater(x, z) && !urban(x, z) && !at(x, z, m) && !onRail(x, z, m + 4) && woodAt(x, z) < .45 && !(taken && taken(x, z)) && !onTerr(x, z) && !homes.some(h => Math.abs(h[0] - x) < h[2] + m + 5 && Math.abs(h[1] - z) < h[2] + m + 5) && !(HL && HL.h(x, z) > 1 && HL.steep(x, z, 8) > .42), high = (x, z) => HL ? Math.max(0, HL.h(x, z)) : 0, put1 = (k, v, x, z, h, s = 1) => (by[k + ':' + v] ||= []).push([x, high(x, z) - .02, z, h, s]);
  const place = (gap, m, want) => { for (let t = 0; t < (want ? 110 : 26); t++) { const a = r() * 6.283, d = Rc * 1.07 + 20 + Math.pow(r(), 1.5) * (PHONE ? 620 : 1250), x = Math.cos(a) * d, z = Math.sin(a) * d; if (want && !want(x, z, t)) continue; if (!free(x, z, m) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2] + gap)) continue; if (![0, 1.57, 3.14, 4.71].every(q => free(x + Math.cos(q) * gap * .6, z + Math.sin(q) * gap * .6, 3))) continue; spots.push([x, z, gap]); return [x, z]; } return null; };
  if (groveLand(site)) groves(r, Rc, era, (x, z, m) => free(x, z, m) && high(x, z) < .5);
  const tot = P.herds.reduce((a, h) => a + h[1], 0), nh = Math.round((site.desert ? 7 : 15) * (PHONE ? .4 : 1)); let beasts = 0; for (let i = 0; i < nh; i++) { let u = r() * tot, H = P.herds[0]; for (const h of P.herds) if ((u -= h[1]) <= 0) { H = h; break; } const [k, , a, b, sp, nv, man] = H, n = Math.round((a + (b - a) * r()) * (PHONE ? .6 : 1)), rad = sp * Math.sqrt(n) * .62, p = place(rad + 14, rad * .7 + 5, site.desert ? null : (x, z, t) => { const f = fieldAt(x, z, era, rice); return t > 80 ? !(rice && f.h < .28) : f.farm < (rice ? .27 : .43); }); if (!p) continue; const h0 = r() * 6.283, v0 = Math.floor(r() * nv);
    for (let j = 0; j < n; j++) { const e = sp * .62 * Math.sqrt(j + .4) * (.82 + r() * .36), q = j * 2.39996 + h0, x = p[0] + Math.cos(q) * e * 1.25, z = p[1] + Math.sin(q) * e * .9; if (!free(x, z, 2)) continue; const v = r() < .28 ? 0 : k === 'cattleG' || k === 'sheepG' ? (r() < .84 ? 1 : 2 % nv) : Math.floor(r() * nv); put1(k, k === 'horseG' || k === 'camelG' || k === 'llamG' ? (v0 + (r() < .4 ? 1 : 0)) % nv : v, x, z, h0 + (r() - .5) * 2.4, .90 + r() * .16); beasts++; }
    if (man) put1('herder', 0, p[0] + Math.cos(h0) * (rad + 3.5), p[1] + Math.sin(h0) * (rad + 3.5), h0 + 1.57 + Math.PI * (r() < .5 ? 1 : 0) + r(), 1); }
  // who works in the fields: each in the field that wants it, along its rows; some stand and mow, others go up and down with plough or tractor
  const wt = P.work.reduce((a, w) => a + w[1], 0), nw = P.work.length ? Math.round(13 * (PHONE ? .4 : 1)) : 0, go = {}, soil = h => rice ? h < .24 : h > .43 && h < .57, gold = h => rice ? h > .78 : h < .21 || h > .81; for (let i = 0; i < nw; i++) { let u = r() * wt, k = P.work[0][0]; for (const w of P.work) if ((u -= w[1]) <= 0) { k = w[0]; break; } const mv = k === 'plough' || k === 'tract'; let F = null; const p = place(mv ? 16 : 12, 6, (x, z) => { const f = fieldAt(x, z, era, rice); if (f.farm < (rice ? .36 : .53) || used.has(f.id) || f.edge < (mv ? 5 : rice ? 7 : 11)) return false; if (!(k === 'reap' ? gold(f.h) : k === 'paddy' ? f.h < .24 && f.h2 > .36 : soil(f.h))) return false; F = f; return true; }); if (!p || !F) continue; used.add(F.id); const v = Math.floor(r() * 2) + (rice && k === 'plough' ? 2 : 0);
    if (mv) { const L = Math.min(70, F.l / 2 - 5); if (![-1, -.5, .5, 1].every(q => free(F.cx + Math.sin(F.dir) * L * q, F.cz + Math.cos(F.dir) * L * q, 2))) continue; (go[k + ':' + v] ||= []).push({ x: F.cx, z: F.cz, h: F.dir, L, s: r() * L * 4, sp: k === 'tract' ? 2.4 : 1.0 }); } else put1(k, v, p[0], p[1], F.dir + (k === 'paddy' ? 1.5708 : r() < .5 ? 0 : Math.PI), 1); }
  const mk = (key, n, moving) => { const [k, v] = key.split(':'), big = ['plough', 'tract', 'reap', 'paddy'].includes(k), F = flock(lifeGeo(k, 1, cc, y, +v), lifeGeo(k, 2, cc, y, +v), M, n, { r: PHONE ? 110 : 250, cap: 240, far, moving, fine: () => lifeGeo(k, 0, cc, y, +v), fr: big ? 85 : 62, fcap: big ? 3 : 20 }); F.full = n; F.kind = k; (built.fold = built.fold || []).push(F); return F; };
  for (const key in by) { const l = by[key], F = mk(key, l.length, false); l.forEach(([x, y0, z, h, s], i) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, h, 0)), S3.setScalar(s)); F.setMatrixAt(i, M4); const t = .88 + r() * .2; F.setColorAt(i, CC.setRGB(t, t * (.97 + r() * .05), t * (.95 + r() * .06))); }); }
  for (const key in go) { const l = go[key], F = mk(key, l.length, true); l.forEach((_, i) => F.setColorAt(i, CC.setRGB(1, 1, 1))); systems.push({ update: dt => { if (!F.n) return; for (let i = 0; i < l.length; i++) { const a = l[i], T = a.L * 2; a.s = (a.s + a.sp * dt * 1.4) % (T * 2); const up = a.s < T, d = up ? a.s - a.L : T - (a.s - T) - a.L, e = Math.min(1, Math.min(a.s % T, T - a.s % T) / 3.5), h = a.h + (up ? 0 : Math.PI) - (1 - e) * 1.2, lane = (up ? -1 : 1) * 2.2, x = a.x + Math.sin(a.h) * d + Math.cos(a.h) * lane, z = a.z + Math.cos(a.h) * d - Math.sin(a.h) * lane; M4.compose(P3.set(x, high(x, z), z), Q.setFromEuler(E.set(0, h, 0)), S3.setScalar(1)); F.setMatrixAt(i, M4); } } }); }
  systems.push({ update: () => { const s = U.uSnow.value > .5; if (pastoral.w === s && pastoral.b === built) return; pastoral.w = s; pastoral.b = built; for (const F of built.fold || []) { F.n = s ? 0 : F.full; F.dirty = 1; } } });
  if (beasts) built.notes.push(site.desert ? 'Herds on the thin grass outside the town' : 'In the warm months: herds at grass and work in the fields'); }
function leaves() { // the trees by the wayside stand there leaf by leaf, some 150 behind them carry sprays of leaves, the rest stay simple
  if (!built.leafs.length && !(built.thick || []).length) return; const M = leafMat(), sets = {}, fine = {}, N = PHONE ? 0 : 150, NF = PHONE ? 12 : 38, RF = PHONE ? 2600 : 7400, last2 = v3(1e9, 0, 0), dir2 = v3(0, 0, 0), dir = v3(); let near = null;
  const mk = (g, mt, n, sh) => { const q = new THREE.InstancedMesh(g, mt, n); q.userData.keepGeo = true; q.frustumCulled = false; q.setColorAt(0, CC.set('#fff')); q.castShadow = sh; q.receiveShadow = sh; root.add(q); return q; };
  systems.push({ update: () => { const c = camera.position; if (c.y > (PHONE ? 26 : 190)) { if (near !== false) { near = false; for (const q of Object.values(sets)) q.visible = false; for (const f of Object.values(fine)) for (const q of f.m) q.visible = false; for (const o of built.leafs) if (o.m.skip) { o.m.skip = null; o.m.dirty = 1; } last2.set(1e9, 0, 0); } return; } camera.getWorldDirection(dir); if (last2.distanceTo(c) < 6 && dir.dot(dir2) > .9 && !built.leafsNew) return; built.leafsNew = 0; last2.copy(c); dir2.copy(dir); near = true;
    const all = []; for (const o of built.leafs) { for (let i = 0; i < o.l.length; i++) { const [x, z] = o.l[i], dx = x - c.x, dz = z - c.z, d = dx * dx + dz * dz; if (d < 26000) all.push([(d + c.y * c.y * 1.6) * (d < 90 ? 1 : 1 + 2.6 * (1 - (dx * dir.x + dz * dir.z) / Math.sqrt(d + 1))), o, i]); } /* those ahead come first */ if (o.m.skip) { o.m.skip = null; o.m.dirty = 1; } } all.sort((a, b) => a[0] - b[0]); const cnt = {}, cf = {}; let nf = 0;
    for (const [d, o, i] of all) { if (nf >= NF || d > RF) break; let f = fine[o.k]; if (f === undefined) { const t = treeFine(o.k); f = fine[o.k] = t ? { m: [mk(t[0], materials().v, NF, true), t[1] && mk(t[1], t[2] ? boughMat() : M, NF, true)].filter(Boolean) } : null; } if (!f) continue; (o.m.skip || (o.m.skip = new Uint8Array(o.l.length)))[i] = 1; o.m.dirty = 1; nf++; const n = cf[o.k] = (cf[o.k] || 0) + 1; o.m.getMatrixAt(i, M4); o.m.getColorAt(i, CC); for (const q of f.m) { q.setMatrixAt(n - 1, M4); q.setColorAt(n - 1, CC); } }
    let left = N; for (const [, o, i] of all) { if (left <= 0) break; left--; if (!o.lf || (o.m.skip && o.m.skip[i])) continue; let q = sets[o.k]; if (!q) q = sets[o.k] = mk(leafGeo(o.k), M, N, false); const n = cnt[o.k] = (cnt[o.k] || 0) + 1; o.m.getMatrixAt(i, M4); q.setMatrixAt(n - 1, M4); o.m.getColorAt(i, CC); q.setColorAt(n - 1, CC); }
    const show = (q, n) => { q.count = n || 0; q.visible = q.count > 0; q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; }; for (const [k, q] of Object.entries(sets)) show(q, cnt[k]); for (const [k, f] of Object.entries(fine)) if (f) for (const q of f.m) show(q, cf[k]); } });
}
function boughMat() { if (boughMat.m) return boughMat.m; const t = new THREE.CanvasTexture(boughCanvas()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: t, alphaTest: .32, side: THREE.DoubleSide, roughness: .9 }); // boughs of fir, with snow along the stem
  m.onBeforeCompile = sh => { sh.uniforms.uSnow = U.uSnow; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .97), uSnow * .9 * smoothstep(.36, .16, abs(vMapUv.y - .5)) * smoothstep(.10, .34, vMapUv.x));').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; return (boughMat.m = m); }
function leafMat() { if (leafMat.m) return leafMat.m; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), rn = rng(77); for (let i = 0; i < 46; i++) { const a = rn() * 6.283, d = Math.sqrt(rn()) * 46, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, s = 9 + rn() * 8, l = 150 + rn() * 105 | 0; g.save(); g.translate(x, y); g.rotate(a + (rn() - .5) * 1.6); g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .62, s, 0); g.quadraticCurveTo(0, s * .62, -s, 0); g.fill(); g.strokeStyle = 'rgba(60,60,60,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .9 }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSnow: U.uSnow, uAut: U.uAut, uT: U.uTime }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vLw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLw = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed += normal * .05 * sin(uT * 1.7 + position.x * 2.3 + position.z * 1.9 + vLw.x);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow, uAut; varying vec3 vLw;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c = diffuseColor.rgb * vec3(1.18, 1.02, .74); if (diffuseColor.r > diffuseColor.b * 1.02) { float lu = dot(c, vec3(.3, .6, .1)), h = fract(sin(dot(floor(vLw.xz / 6.), vec2(12.9, 78.2))) * 43758.5); vec3 au = h < .34 ? vec3(1.9, .82, .16) : h < .7 ? vec3(2.0, 1.28, .22) : vec3(1.6, .52, .18); c = mix(c, au * lu * 1.15, uAut * .9); if (uSnow > .5) discard; } else c = mix(c, vec3(.80, .85, .92), uSnow * .5); diffuseColor.rgb = c; }').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; return (leafMat.m = m); }
function scatterNature(r, Rc, site, isWater, era = 0) {
  const fields = [], trees = [], R0 = Math.max(120, Rc * 1.3), R1 = Math.max(1000, Rc * 3.4);
  const fc = site.desert ? ['#c2a873', '#b89c68', '#a99560', '#9a8f5a'] : site.lat > 55 ? ['#6f8a4a', '#8a9a55', '#5f7a45', '#7f8f52'] : ['#a8a35a', '#c9b968', '#7f9a4f', '#9aa860', '#b5a25c', '#6f8f4f', '#8c7a4a'];
  if (era <= 3) for (let k = 0; k < 46; k++) { // farm clusters: adjacent fields in a little grid, hedges between
    const a = r() * Math.PI * 2, d = lerp(R0, R1, Math.sqrt(r())), cx = Math.cos(a) * d, cz = Math.sin(a) * d, ro = r() * Math.PI, nx = 2 + Math.floor(r() * 3), nz = 2 + Math.floor(r() * 3), fw = 38 + r() * 34, fd = 38 + r() * 34;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u = (i - (nx - 1) / 2) * (fw + 3), v = (j - (nz - 1) / 2) * (fd + 3), x = cx + u * Math.cos(ro) - v * Math.sin(ro), z = cz + u * Math.sin(ro) + v * Math.cos(ro);
      if (isWater(x, z) || Math.hypot(x, z) < R0) continue; r(); /* the fields themselves are painted on the ground */ if (r() < 0.35) trees.push([x + fw / 2 * Math.cos(ro), z + fw / 2 * Math.sin(ro), 0.7, 2]); } }
  for (let k = 0; k < 70; k++) { const a = r() * Math.PI * 2, d = lerp(R0, R1 * 1.1, Math.sqrt(r())), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!isWater(x, z) && !(built.geo && built.geo.hill && built.geo.hill(x, z) > 1)) trees.push([x, z, 0.8 + r() * 1.2, 10]); }
  if (fields.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), fields.length);
    fields.forEach(([x, z, w, d, rot, col], i) => { M4.compose(P3.set(x, 0.15, z), Q.setFromEuler(E.set(0, rot, 0)), S3.set(w, 1, d)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(col)); }); m.receiveShadow = true; root.add(m); }
  const all = []; trees.forEach(([x, z, s, n]) => { for (let k = 0; k < n; k++) all.push([x + (r() - 0.5) * (n > 2 ? 60 : 10), z + (r() - 0.5) * (n > 2 ? 60 : 10), s * (0.7 + r() * 0.6) * 1.15]); });
  plantTrees(all, era, true);
}
function waterNormals() { // multi-octave value noise -> normal map
  if (waterNormals.t) return waterNormals.t;
  const Nn = 256, h = new Float32Array(Nn * Nn), rnd = rng(7);
  for (const [cells, amp] of [[8, 1], [16, 0.5], [32, 0.25], [64, 0.12]]) { const gr = []; for (let i = 0; i < cells * cells; i++) gr.push(rnd());
    for (let y = 0; y < Nn; y++) for (let x = 0; x < Nn; x++) { const fx = x / Nn * cells, fy = y / Nn * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (i, j) => gr[((j % cells) * cells + (i % cells))]; h[y * Nn + x] += amp * ((v(ix, iy) * (1 - sx) + v(ix + 1, iy) * sx) * (1 - sy) + (v(ix, iy + 1) * (1 - sx) + v(ix + 1, iy + 1) * sx) * sy); } }
  const cv = document.createElement('canvas'); cv.width = cv.height = Nn; const g = cv.getContext('2d'), im = g.createImageData(Nn, Nn);
  for (let y = 0; y < Nn; y++) for (let x = 0; x < Nn; x++) { const dx = h[y * Nn + (x + 1) % Nn] - h[y * Nn + (x + Nn - 1) % Nn], dy = h[((y + 1) % Nn) * Nn + x] - h[((y + Nn - 1) % Nn) * Nn + x], i = (y * Nn + x) * 4;
    im.data[i] = 128 + dx * 220; im.data[i + 1] = 128 + dy * 220; im.data[i + 2] = 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24); return (waterNormals.t = t);
}

// ---------- road graph & traffic ----------
// ---------- REAL STREETS (OpenStreetMap blocks, see tools/build_streets.py) ----------
// Each real block is a rotated rectangle in metres; the view compresses the outer metro, so blocks are mapped through
// the city's fisheye warp. Where the small blocks would be too tiny to draw, their enclosing main-street block is used,
// and blocks much bigger than a generated block get inner streets.
// what the open map gets wrong: masts, chimneys and slips of the pen that stand there as houses, and towers without their year: height on the map -> [height, year]
const TALLFIX = { Rotterdam: { 327: [139, 1959] }, Samarkand: { 215: [48, 0] }, Prague: { 180: [80, 0] }, Vladivostok: { 156: [82, 0] }, Dhaka: { 260: [120, 2010] }, Hue: { 160: [60, 0] }, Akron: { 137: [101, 1931] }, Tabriz: { 192: [95, 0] }, 'St. Petersburg': { 326: [96, 0] }, Lisbon: { 190: [92, 0] }, 'Port of Spain': { 161: [120, 2008] }, Bremen: { 235: [84, 0] }, Ulaanbaatar: { 180: [112, 2015] }, Antwerp: { 250: [90, 0] }, Cologne: { 266: [130, 0] }, Kabul: { 450: [55, 0] }, Graz: { 110: [66, 0] }, Baghdad: { 205: [110, 0], 170: [108, 2020] }, Jerusalem: { 175: [112, 2016] }, 'Kansas City': { 654: [178, 1988] },
  Abidjan: { 421: [421, 2026] }, Monterrey: { 484: [484, 2026], 280: [280, 2020] }, Kolkata: { 268: [268, 2019] }, Basel: { 205: [205, 2022] }, Gothenburg: { 246: [246, 2024] }, Seville: { 180: [180, 2015] }, Hanoi: { 272: [272, 2014] }, Beijing: { 528: [528, 2018] }, 'Wrocław': { 212: [212, 2012] }, 'Oklahoma City': { 257: [257, 2012] }, 'Malmö': { 190: [190, 2005] }, Changsha: { 452: [452, 2018], 420: [420, 2018] }, Xiamen: { 340: [340, 2016] }, Nanchang: { 303: [303, 2014] }, Taiyuan: { 266: [266, 2014] }, Shenyang: { 366: [350, 2015] }, Santiago: { 300: [300, 2014] }, Milan: { 231: [231, 2012] }, Turin: { 168: [168, 2015] } };
function realLayout(S, G0, B, road) {
  const warp = G0.warp, D = Math.PI / 1800, MIN = 7, gap = road * 0.45, out = [];
  const toScene = (x, y, w, h, a) => { const t = a * D, ux = Math.cos(t) * w / 2, uy = Math.sin(t) * w / 2, vx = -Math.sin(t) * h / 2, vy = Math.cos(t) * h / 2;
    const [cx, cz] = warp(x, y), [ax, az] = warp(x + ux, y + uy), [bx, bz] = warp(x - ux, y - uy), [px, pz] = warp(x + vx, y + vy), [qx, qz] = warp(x - vx, y - vy);
    return { x: cx, z: cz, w: Math.hypot(ax - bx, az - bz), h: Math.hypot(px - qx, pz - qz), rot: Math.atan2(az - bz, ax - bx) }; };
  const read = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
  const HT = new Map(); for (let i = 0; i + 3 < (S.h || []).length; i += 4) { let mx = S.h[i + 2], yr = S.h[i + 3]; const fx = (TALLFIX[built.c.n] || {})[mx]; if (fx) [mx, yr] = fx; else if (!yr && mx >= 190 && !['USA', 'CAN', 'AUS', 'JPN', 'SGP', 'HKG'].includes(built.c.c)) yr = mx >= 300 ? 2012 : mx >= 240 ? 2006 : 2001; HT.set(S.h[i], [Math.min(S.h[i + 1], mx), mx, yr]); }
  const coarse = read(S.c, 6).map(q => Object.assign(toScene(...q), { park: q[5] & 1 })), fine = read(S.f, 7).map((q, k) => Object.assign(toScene(...q), { park: q[5] & 1, parent: q[6], hmed: (HT.get(k) || [0, 0, 0])[0], hmax: (HT.get(k) || [0, 0, 0])[1], hyear: (HT.get(k) || [0, 0, 0])[2] }));
  const kids = new Map(); for (const f of fine) { if (!kids.has(f.parent)) kids.set(f.parent, []); kids.get(f.parent).push(f); }
  const med = a => { const s = a.map(q => Math.min(q.w, q.h)).sort((p, q) => p - q); return s[s.length >> 1]; };
  const push = q => { // big blocks get inner streets, so a main-street block reads as a neighbourhood, not one giant building
    if (q.top && !q.park && !(q.w < B * 1.7 && q.h < B * 1.7)) { // the tallest real building goes to the piece it stands in
      const before = out.length; q.top = Object.assign({}, q.top); const t = q.top; delete q.top; push(q);
      let best = null, bd = 1e9; for (let i = before; i < out.length; i++) { const d = Math.hypot(out[i].x - t.x, out[i].z - t.z); if (d < bd) { bd = d; best = out[i]; } }
      if (best) { best.hmax = t.hmax; best.hyear = t.hyear; } return; }
    if (q.park || (q.w < B * 1.7 && q.h < B * 1.7)) { q.w -= Math.min(q.w * 0.3, gap); q.h -= Math.min(q.h * 0.3, gap); out.push(q); return; } // keep a visible street even where the map is squeezed
    const nx = Math.max(1, Math.round(q.w / B)), nz = Math.max(1, Math.round(q.h / B)), sw = q.w / nx, sh = q.h / nz, c = Math.cos(q.rot), s = Math.sin(q.rot);
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const u = (a - (nx - 1) / 2) * sw, v = (b - (nz - 1) / 2) * sh;
      out.push({ hmed: q.hmed || 0, hmax: 0, hyear: 0, x: q.x + u * c - v * s, z: q.z + u * s + v * c, w: nx > 1 ? Math.max(sw * 0.5, sw - road) : sw - Math.min(sw * 0.3, gap), h: nz > 1 ? Math.max(sh * 0.5, sh - road) : sh - Math.min(sh * 0.3, gap), rot: q.rot, park: 0 }); } };
  coarse.forEach((q, k) => { const ch = kids.get(k); if (ch && med(ch) >= MIN) ch.forEach(f => { if (Math.min(f.w, f.h) >= MIN * 0.6 || f.hmax >= 60) push(f); }); // a block with a real tower is kept even when small
    else if (Math.min(q.w, q.h) >= MIN * 0.6) { // too small to draw one by one: the big block takes their typical height and their tallest tower
      if (ch) { const hs = ch.map(f => f.hmed).filter(v => v > 0).sort((p, r) => p - r); q.hmed = hs.length >= 2 ? hs[hs.length >> 1] : 0;
        const t = ch.reduce((a, f) => f.hmax > (a ? a.hmax : 0) ? f : a, null); if (t && t.hmax >= 60) { q.hmax = t.hmax; q.hyear = t.hyear; q.top = { x: t.x, z: t.z, hmax: t.hmax, hyear: t.hyear }; } }
      push(q); } });
  for (const f of kids.get(-1) || []) if (Math.min(f.w, f.h) >= MIN) push(f);
  return out;
}
// the ground a landmark really covers, in its own directions (front at +z)
function footOf(lm) { if (!lm || !lm.obj) return null; if (lm.foot) return lm.foot; const g = lm.obj, bx = new THREE.Box3(), q = new THREE.Box3(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
  g.traverse(o => { if (!o.isMesh || !o.geometry || o.isInstancedMesh || !o.geometry.attributes.position) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); q.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); bx.union(q); });
  if (bx.isEmpty()) return null; const k = g.scale.x; return (lm.foot = { x: g.position.x, z: g.position.z, a: g.rotation.y, x0: bx.min.x * k, x1: bx.max.x * k, z0: bx.min.z * k, z1: bx.max.z * k }); }
// rows of houses for ground that lies between the streets: the widest gaps first, each rectangle set along the nearest street or canal and grown until it meets something
function infill({ blocks, R, isWater, inside, taken, lines, canals, theta, edge, half, lane, bw, maxW, maxD, rn, small }) {
  const cs = R > 620 ? 3 : 2, n = Math.ceil(R / cs), W = n * 2 + 1, occ = new Uint8Array(W * W), out = [], cl = v => Math.max(0, Math.min(W - 1, v));
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = (i - n) * cs, z = (j - n) * cs; if (x * x + z * z > R * R) { occ[j * W + i] = 1; continue; } if (isWater(x, z)) occ[j * W + i] = 2; else if (!inside(x, z)) occ[j * W + i] = 1; }
  const disc = (x, z, r, v) => { const i0 = cl(Math.floor((x - r) / cs) + n), i1 = cl(Math.ceil((x + r) / cs) + n), j0 = cl(Math.floor((z - r) / cs) + n), j1 = cl(Math.ceil((z + r) / cs) + n); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (occ[j * W + i]) continue; const dx = (i - n) * cs - x, dz = (j - n) * cs - z; if (dx * dx + dz * dz <= r * r) occ[j * W + i] = v; } };
  const rect = (x, z, w, d, rot, v) => { const c = Math.cos(rot), s = Math.sin(rot), rr = Math.hypot(w, d) / 2, i0 = cl(Math.floor((x - rr) / cs) + n), i1 = cl(Math.ceil((x + rr) / cs) + n), j0 = cl(Math.floor((z - rr) / cs) + n), j1 = cl(Math.ceil((z + rr) / cs) + n); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (occ[j * W + i]) continue; const dx = (i - n) * cs - x, dz = (j - n) * cs - z, u = dx * c + dz * s, q = -dx * s + dz * c; if (Math.abs(u) <= w / 2 && Math.abs(q) <= d / 2) occ[j * W + i] = v; } };
  for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) if (occ[j * W + i] === 2 && (occ[j * W + i - 1] !== 2 || occ[j * W + i + 1] !== 2 || occ[(j - 1) * W + i] !== 2 || occ[(j + 1) * W + i] !== 2)) disc((i - n) * cs, (j - n) * cs, edge + cs * .5, 3);
  for (const b of blocks) { const q = b.real, w = q ? q.w : bw, d = q ? q.h : bw; rect(b.x, b.z, w + lane * 2, d + lane * 2, q ? q.rot : theta, 4); }
  // streets, and the direction of whatever runs nearest
  const H = new Map(), HC = 34, dirAt = (x, z, a) => { const k = Math.round(x / HC) * 4096 + Math.round(z / HC); let l = H.get(k); if (!l) H.set(k, l = []); if (l.length < 40) l.push([x, z, a]); };
  for (const l of lines) { const h = l.main === false ? half * .8 : half, [x0, z0] = l.pt(l.v0), [x1, z1] = l.pt(l.v1), a = Math.atan2(z1 - z0, x1 - x0), L = Math.hypot(x1 - x0, z1 - z0); rect((x0 + x1) / 2, (z0 + z1) / 2, L, h * 2, a, 5); for (let v = 0; v <= L; v += 14) dirAt(x0 + (x1 - x0) * v / L, z0 + (z1 - z0) * v / L, a); }
  for (const p of canals || []) for (let i = 0; i + 1 < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue; const a = Math.atan2(z1 - z0, x1 - x0); for (let v = 0; v < L; v += 12) dirAt(x0 + (x1 - x0) * v / L, z0 + (z1 - z0) * v / L, a); }
  for (const b of blocks) if (b.real) dirAt(b.x, b.z, b.real.rot);
  const dir = (x, z) => { const a = Math.round(x / HC), b = Math.round(z / HC); let best = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of H.get((a + i) * 4096 + b + j) || []) { const d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if (d < bd) { bd = d; best = p[2]; } } return best; };
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) if (!occ[j * W + i] && taken((i - n) * cs, (j - n) * cs)) occ[j * W + i] = 6;
  // how much room there is round every spot (two sweeps), widest first

  const D = new Float32Array(W * W); for (let k = 0; k < D.length; k++) D[k] = occ[k] ? 0 : 1e4; const q2 = Math.SQRT2;
  for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (D[k]) D[k] = Math.min(D[k], D[k - 1] + 1, D[k - W] + 1, D[k - W - 1] + q2, D[k - W + 1] + q2); }
  for (let j = W - 2; j > 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; if (D[k]) D[k] = Math.min(D[k], D[k + 1] + 1, D[k + W] + 1, D[k + W + 1] + q2, D[k + W - 1] + q2); }
  const seeds = []; for (let k = 0; k < D.length; k++) if (D[k] * cs >= 3.6 && D[k] < 1e3) seeds.push([Math.min(D[k] * cs, 13) + rn() * 2.5, k]); seeds.sort((p, q) => q[0] - p[0]);
  const free = (x, z, c, s, u0, u1, v0, v1) => { for (let u = u0; ; u = Math.min(u1, u + cs)) { for (let v = v0; ; v = Math.min(v1, v + cs)) { const i = Math.round((x + u * c - v * s) / cs) + n, j = Math.round((z + u * s + v * c) / cs) + n; if (i < 0 || j < 0 || i >= W || j >= W || occ[j * W + i]) return false; if (v >= v1) break; } if (u >= u1) break; } return true; };
  for (const [, k] of seeds) { if (occ[k]) continue; const x = (k % W - n) * cs, z = (Math.floor(k / W) - n) * cs, a = dir(x, z) ?? theta; const c = Math.cos(a), s = Math.sin(a); let u0 = -4.2, u1 = 4.2, v0 = -3.8, v1 = 3.8; if (!free(x, z, c, s, u0, u1, v0, v1)) continue; let g = 15;
    while (g) { if (g & 1) { if (u1 - u0 + cs <= maxW && free(x, z, c, s, u1, u1 + cs, v0, v1)) u1 += cs; else g &= ~1; } if (g & 2) { if (u1 - u0 + cs <= maxW && free(x, z, c, s, u0 - cs, u0, v0, v1)) u0 -= cs; else g &= ~2; } if (g & 4) { if (v1 - v0 + cs <= maxD && free(x, z, c, s, u0, u1, v1, v1 + cs)) v1 += cs; else g &= ~4; } if (g & 8) { if (v1 - v0 + cs <= maxD && free(x, z, c, s, u0, u1, v0 - cs, v0)) v0 -= cs; else g &= ~8; } }
    const w = u1 - u0, h = v1 - v0, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, X = x + um * c - vm * s, Z = z + um * s + vm * c; if (w * h < small || Math.min(w, h) < Math.sqrt(small) * .84) continue; out.push({ x: X, z: Z, w, h, rot: a }); rect(X, Z, w + lane * 2, h + lane * 2, a, 7); if (out.length >= 1400) break; }
  return out; }
// main streets as straight pieces in the same shape as the generated grid's street lines (traffic, lamps, bridges, street view)
// (thin: where the map is squeezed, streets that would run closer together than a row of houses is deep are left out, small ones first)
function realLines(S, G0, theta, inside, thin) {
  const lines = [], warp = G0.warp, H = new Map(), HC = 30, key = (a, b) => a * 4096 + b;
  for (const wy of thin ? S.w.map((w, i) => [w, i]).sort((p, q) => p[0][0] - q[0][0] || q[0].length - p[0].length || p[1] - q[1]).map(p => p[0]) : S.w) { const cls = wy[0], pts = []; for (let i = 1; i + 1 < wy.length; i += 2) pts.push(warp(wy[i], wy[i + 1]));
    if (thin) { const s = []; for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue; for (let v = Math.min(4, L / 2); v < L; v += 8) s.push([x0 + (x1 - x0) * v / L, z0 + (z1 - z0) * v / L, (x1 - x0) / L, (z1 - z0) / L]); } if (!s.length) continue;
      const dm = cls <= 2 ? 25 : 31; let bad = 0; for (const [x, z, dx, dz] of s) { const a = Math.round(x / HC), b = Math.round(z / HC); let hit = false; for (let i = -1; i <= 1 && !hit; i++) for (let j = -1; j <= 1 && !hit; j++) for (const p of H.get(key(a + i, b + j)) || []) { const ex = p[0] - x, ez = p[1] - z, off = Math.abs(ex * dz - ez * dx), al = Math.abs(ex * dx + ez * dz); if (off < dm && al < (off > 3 ? 9 : 4) && Math.abs(p[2] * dz - p[3] * dx) < .5) { hit = true; break; } } if (hit) bad++; }
      if (bad > s.length * .4) continue; for (const q of s) { const k = key(Math.round(q[0] / HC), Math.round(q[1] / HC)); let l = H.get(k); if (!l) H.set(k, l = []); l.push(q); } }
    for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0); if (len < 12) continue;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (!inside(mx, mz)) continue;
      const dx = (x1 - x0) / len, dz = (z1 - z0) / len; let s0 = 0, s1 = len; while (s0 < len / 2 && !inside(x0 + dx * s0, z0 + dz * s0)) s0 += 4; while (s1 > len / 2 && !inside(x0 + dx * s1, z0 + dz * s1)) s1 -= 4; if (s0 > 9 || s1 < len - 9) { s0 = Math.max(0, s0 - 6); s1 = Math.min(len, s1 + 6); if (s1 - s0 < 12) continue; const L2 = s1 - s0, xa = x0 + dx * s0, za = z0 + dz * s0; lines.push({ o: 0, real: true, cls, u: Math.hypot(xa + dx * L2 / 2, za + dz * L2 / 2), v0: 0, v1: L2, len: L2, main: cls <= 2, ang: Math.atan2(dx, dz) + theta, pt: (v, off = 0) => [xa + dx * v + dz * off, za + dz * v - dx * off] }); continue; } // where the houses end
      lines.push({ o: 0, real: true, cls, u: Math.hypot(mx, mz), v0: 0, v1: len, len, main: cls <= 2, ang: Math.atan2(dx, dz) + theta,
        pt: (v, off = 0) => [x0 + dx * v + dz * off, z0 + dz * v - dx * off] }); } }
  return lines;
}
function roadLines(blocks, B, toW, inside) {
  const set = new Set(blocks.map(b => b.i + ',' + b.j)), lines = [];
  for (const o of [0, 1]) {
    const ks = new Set(blocks.map(b => o ? b.j : b.i));
    for (const k of ks) { const u = (k + 0.5) * B; const vs = blocks.filter(b => (o ? b.j : b.i) === k).map(b => (o ? b.i : b.j) * B).sort((a, b) => a - b); if (vs.length < 2) continue;
      // a street ends where the houses end: a wood or a bay in the middle of the city cuts it in two
      for (let a = 0, i = 1; i <= vs.length; i++) if (i === vs.length || vs[i] - vs[i - 1] > B * 3.6) { if (i - a > 1) { const v0 = vs[a] - B / 2, v1 = vs[i - 1] + B / 2; lines.push({ o, u, v0, v1, len: v1 - v0, main: k % 4 === 0 }); } a = i; } }
  }
  lines.forEach(l => { l.pt = (v, off = 0) => l.o ? toW(v, l.u + off) : toW(l.u + off, v); l.ang = l.o ? Math.PI / 2 : 0; });
  return lines.filter(l => l.len > B * 1.5);
}
function vehicleGeo(era, kind) {
  if (kind === 'cart') return merge([box(1.6, 1.3, 3.2, '#7a5a3a', 0, 0.5), box(0.7, 1.4, 1.8, '#4a3628', 0, 0.2, 2.6), cyl(0.6, 0.6, 0.2, '#2a2016', 0.9, 0.0, -0.8, 8)]);
  if (kind === 'tram') return merge([box(2.4, 2.8, 12, '#ffffff', 0, 0.3), box(2.45, 0.8, 12.1, '#e6e0cc', 0, 1.6)]);
  if (kind === 'bus') return merge([box(2.5, 3, 11, '#ffffff', 0, 0.3), box(2.55, 0.9, 11.1, '#26303a', 0, 1.8)]);
  if (kind === 'pod') return merge([box(1.8, 1.4, 3.2, '#ffffff', 0, 0.3), box(1.7, 0.7, 2.2, '#20303c', 0, 1.6)]);
  if (era === 2) return merge([box(1.7, 1.0, 3.8, '#ffffff', 0, 0.4), box(1.5, 0.9, 1.9, '#ffffff', 0, 1.35, -0.3)]);
  return merge([box(1.8, 0.9, 4.3, '#ffffff', 0, 0.3), box(1.6, 0.7, 2.2, '#2a333c', 0, 1.15, -0.2)]);
}
// an instanced pair sharing its places and colours: the detailed model close up, a simple one from the air
const pair = (hi, lo, mat, n, fine) => flock(hi, lo, mat, n, { r: PHONE ? 110 : 190, cap: 140, moving: true, fine, fr: 75, fcap: 26 });
const CARSOF = y => y < 1919 ? ['car0'] : y < 1934 ? ['car1'] : y < 1950 ? ['car1b', 'car1'] : y < 1960 ? ['car2', 'car1b'] : y < 1972 ? ['car2', 'car2b'] : y < 1996 ? ['car2b'] : y < 2032 ? ['car3', 'car3b'] : ['car4', 'car3b'];
const VEH = (kind, y, cc, i = 0) => kind === 'cart' ? (y >= 1750 && i % 3 === 1 ? 'coach' : 'cart') : kind === 'coach' ? 'coach' : kind === 'tram' ? (y >= 1985 ? 'tram4' : 'tram') : kind === 'bus' ? (y < 1930 ? 'bus0' : cc === 'GBR' || cc === 'HKG' ? (y < 2005 ? 'bus2' : 'bus2N') : y < 1992 ? 'bus' : 'busN') : kind === 'truck' ? (y < 1956 ? 'truck1' : y < 1986 ? 'truck2' : 'truck') : kind === 'pod' ? 'pod' : CARSOF(y)[kind === 'carb' ? 1 : 0];
// carts and coaches seen close by have a driver in the dress of the country
function driven(vk) { const g = thingFine(vk); if (!g || (vk !== 'cart' && vk !== 'coach')) return g; const o = folkCast(built.cp, built.y, 3, 7)[vk === 'cart' ? 2 : 0], d = folkGeo({ ...o, p: 'sit', g: 0 }, 1, false); d.deleteAttribute('aSw'); for (let C = d.attributes.color, i = 0; i < C.count; i++) if (Math.min(C.getX(i), C.getY(i), C.getZ(i)) > .97) C.setXYZ(i, .95, .95, .93); return merge([strip(g), d.translate(0, vk === 'cart' ? 1.12 : 1.34, vk === 'cart' ? 1.22 : 1.66)]); }
const strip = g => { g = (g.index ? g.toNonIndexed() : g.clone()); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); return g; };
// the colours cars were bought in
const NAMC = new Set(['USA', 'CAN', 'AUS', 'NZL', 'CUB']), carColours = (y, cc) => y < 1926 ? ['#1d1d1f', '#1d1d1f', '#2b2f36', '#20302a', '#5a1f1f'] : y < 1948 ? ['#1d1d1f', '#2b2f36', '#3a2a22', '#20302a', '#5a1f1f', '#2a3a55', '#6a5a44'] : y < 1966 || cc === 'CUB' ? NAMC.has(cc) ? ['#8fc7b4', '#e6c9a0', '#d99a8a', '#7aa6c8', '#f2f0e6', '#b5332a', '#2a2c30', '#5a8a7a'] : ['#3a4a5a', '#e6e0d0', '#8c1d1d', '#4a6a5a', '#26282c', '#a8b4b8', '#c9b48a', '#2f4f7a'] : y < 1985 ? ['#c9a23a', '#7a4a2a', '#4a6a3a', '#d0662e', '#b5a27a', '#8c1d1d', '#e6e0d0', '#3a5a8a', '#2a2c30'] : y < 2002 ? ['#8c1d1d', '#e9eaec', '#26466d', '#1f2328', '#9aa0a6', '#2f5d4a', '#b8bcc0', '#5a2a3a'] : ['#c9ccd1', '#e9eaec', '#e9eaec', '#1f2328', '#2c3036', '#8a9096', '#6a6f75', '#8c1d1d', '#26466d'];
const carYear = (y, cc) => cc === 'CUB' && y > 1960 && y < 2036 ? 1957 : cc === 'IND' && y > 1957 && y < 1991 ? 1957 : y; // the old Chevrolets of Havana, the Ambassador of India
const taxiOf = g => { if (!g) return g; if (!g.boundingBox) g.computeBoundingBox(); const s = box(.46, .15, .20, '#f6efcf', 0, g.boundingBox.max.y - .03, -.25), h = strip(g); return merge([h, strip(s)]); };
// at night: white lamps before, red ones behind, light on the road ahead; coaches carry lanterns, trams and buses are lit inside
function beamTex() { if (beamTex.t) return beamTex.t; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), d = g.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const v = 1 - (j + .5) / 128, u = ((i + .5) / 64 - .5) * 2 / (.30 + .70 * v), e = Math.max(0, 1 - u * u) ** 1.6 * Math.min(1, v / .10) * Math.max(0, 1 - v) ** 1.15 * 1.35, k = (j * 64 + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = Math.min(255, e * 255); } g.putImageData(d, 0, 0); return (beamTex.t = new THREE.CanvasTexture(c)); }
function vehicleLamps(ALL) { const y = built.y, L = [], W = y > 2011 ? [.95, .97, 1] : y > 1995 ? [1, .95, .84] : [1, .86, .58], two = { car: .60, carb: .60, taxi: .60, bus: .86, truck: .80, jeep: .56, pod: .55 }, hi = { car: .66, carb: .66, taxi: .66, bus: .80, truck: .95, jeep: 1.0, pod: .60 }, one = { auto: .84, scoot: .94, tram: 1.30 }, RD = [1, .10, .05], AM = [1, .60, .24]; if (y < 1750) return;
  for (const a of ALL) { const k = a.k; if (two[k] && y >= 1908) { for (const s of [-1, 1]) L.push([a, s * two[k], hi[k], a.fr, 1, W, 1], [a, s * two[k], hi[k] + .10, -a.bk, -1, RD, .62]); a.beam = 1; } else if (one[k]) { L.push([a, 0, one[k], a.fr, 1, W, .9]); if (k !== 'tram') { L.push([a, 0, .68, -a.bk, -1, RD, .5]); a.beam = .6; } } else if (k === 'coach' || k === 'hansom' || k === 'hbus') for (const s of [-1, 1]) L.push([a, s * .80, k === 'hbus' ? 2.1 : 1.6, k === 'hansom' ? .1 : 1.3, 0, AM, .34]); if (k === 'bus' && y >= 1912 || k === 'tram') for (const u of [-.6, 0, .6]) for (const s of [-1, 1]) L.push([a, s * 1.16, 1.95, u * a.fr, 0, [1, .78, .46], .30]); }
  const n = L.length; if (!n) return; const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.PointsMaterial({ size: 1.5, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', 'gl_PointSize = min(gl_PointSize * .6 + 2.3, 90.);\n#include <fog_vertex>'); }; const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; root.add(pts);
  const cap = PHONE ? 40 : 150, bg = new THREE.PlaneGeometry(5.2, 15).rotateX(-Math.PI / 2).rotateY(Math.PI), bm = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ map: beamTex(), color: new THREE.Color(...W), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), cap); bm.frustumCulled = false; bm.renderOrder = 3; bm.visible = false; root.add(bm); const BA = ALL.filter(a => a.beam);
  systems.push({ update: () => { const nt = U.uNight.value, on = nt > .12; pts.visible = bm.visible = on; if (!on) return; const c = camera.position; for (let i = 0; i < n; i++) { const [a, dx, dy, dz, f, col, e] = L[i], s = Math.sin(a.H), k = Math.cos(a.H), x = a.X + dx * k + dz * s, z = a.Z - dx * s + dz * k, o = i * 3; P[o] = x; P[o + 1] = a.Y + dy; P[o + 2] = z; let q = e * nt; const dq = Math.hypot(c.x - x, c.y, c.z - z); if (a.o < .5) q = 0; else if (f) { const vx = c.x - x, vz = c.z - z, vy = c.y - a.Y, d = Math.sqrt(vx * vx + vz * vz + vy * vy) || 1; q *= Math.max(.10, Math.min(1, .35 + (vx * s + vz * k) * f / d * 1.3)); } q *= 1 + Math.min(1.6, dq / 520); C[o] = col[0] * q; C[o + 1] = col[1] * q; C[o + 2] = col[2] * q; } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    let j = 0; for (const a of BA) { if (j >= cap) break; if (a.o < .5 || (a.X - c.x) ** 2 + (a.Z - c.z) ** 2 + c.y * c.y > 90000) continue; const s = Math.sin(a.H), k = Math.cos(a.H), d = a.fr + 7.2; M4.compose(P3.set(a.X + s * d, a.Y + .22, a.Z + k * d), Q.setFromEuler(E.set(0, a.H, 0)), S3.set(a.beam, 1, a.beam)); bm.setMatrixAt(j++, M4); } bm.count = j; bm.instanceMatrix.needsUpdate = true; bm.material.opacity = nt * .30; } }); }
// cars left at the kerb: along every street of an American city since the twenties, in Europe since the fifties, elsewhere since the seventies
function parkedCars(lines, Rc, B, isWater) {
  const y = built.y, cc = built.cp, LF = built.LF, up = (a, b) => Math.max(0, Math.min(1, (y - a) / (b - a))), EU = 'GBR IRL FRA ITA ESP PRT DEU AUT NLD BEL CHE DNK SWE NOR FIN GRC ISR LUX CZE HUN SVN HRV POL SVK EST LVA LTU'; let d = NAMC.has(cc) && cc !== 'CUB' ? .60 * up(1921, 1952) : EU.includes(cc) ? .60 * up(1946, 1976) : 'JPN SGP'.includes(cc) ? .07 * up(1955, 1975) : cc === 'HKG' ? .14 * up(1955, 1980) : 'RUS UKR BLR ROU BGR SRB ALB'.includes(cc) ? .46 * up(1965, 2006) : cc === 'CHN' ? .40 * up(1994, 2012) : .42 * up(1960, 2008) * (.35 + .65 * (LF ? LF.car : 0)); d *= 1 - .85 * up(2034, 2054); if (d < .02 || !lines.length || (built.T && !built.T('automobile', 1900))) return;
  const r = rng(seedOf(built.c.n) + 4711), GY = built.gy || (() => .12), SL = built.solid || (() => 0), max = PHONE ? 460 : 2400, H = new Map(), HC = 9, key = (a, b) => a * 8192 + b, L = lines.filter(l => !l.quay && Math.abs(l.u) < Rc * .92), ax = l => { const [a, b] = l.pt(0, 0), [c, e] = l.pt(1, 0); return [c - a, e - b]; };
  L.forEach((l, i) => { const [dx, dz] = l._d = ax(l); for (let v = l.v0; v <= l.v1; v += 4.5) { const [x, z] = l.pt(v, 0), k = key(Math.round(x / HC), Math.round(z / HC)); let q = H.get(k); if (!q) H.set(k, q = []); q.push(x, z, dx, dz, i); } });
  // not in a crossing, not on the other carriageway
  const clear = (x, z, l, i) => { const a = Math.round(x / HC), b = Math.round(z / HC); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const s = H.get(key(a + p, b + q)); if (s) for (let k = 0; k < s.length; k += 5) { if (s[k + 4] === i) continue; const ex = s[k] - x, ez = s[k + 1] - z, cr = Math.abs(s[k + 2] * l._d[1] - s[k + 3] * l._d[0]), D = Math.hypot(ex, ez); if (cr > .42 ? D < 8.6 : Math.abs(ex * l._d[1] - ez * l._d[0]) < 3.4 && D < 6) return false; } } return true; };
  const P = [], keep = l => l._s; for (const [l, i] of L.map((l, i) => [l, i]).sort((a, b) => Math.abs(a[0].u) - Math.abs(b[0].u))) { if (P.length >= max) break; if (l.cls === 1 || l.v1 - l.v0 < 22) continue; const dl = d * (.55 + r() * .75); for (const sd of [-1, 1]) for (let v = l.v0 + 8; v < l.v1 - 8; v += 5.9) { if (r() > dl || (l.br && roadY(l, v) > .11) || (l.wet && l.wet.some(([p, q]) => v > p - 3 && v < q + 3))) continue; const V = v + (r() - .5) * .8, [x, z] = l.pt(V, sd * 4.42); if (isWater(x, z) || SL(x, z) || (built.onRail && built.onRail(x, z, 8)) || !clear(x, z, l, i)) continue; const gy = GY(x, z); P.push([x, gy - .02, z, l.ang - built.theta + (sd * (keep(l) || 1) > 0 ? 0 : Math.PI) + (r() - .5) * .05]); if (P.length >= max) break; } }
  if (!P.length) return; const yk = carYear(y, cc), ks = [...new Set([...CARSOF(yk), ...CARSOF(Math.max(1920, yk - 9))])].slice(0, 3), cols = carColours(y, cc), far = merge([box(1.8, .75, 4.3, '#ffffff', 0, .28, 0), box(1.6, .62, 2.2, '#2a333c', 0, 1.0, -.2)]); built.parked = P.length;
  ks.forEach((k, j) => { const l = P.filter((_, i) => i % ks.length === j), m = flock(thing(k), far, materials().vCar, l.length, { r: PHONE ? 90 : 150, far: PHONE ? 420 : 1500, cap: 110, fine: () => thingFine(k), fr: 52, fcap: 12 }); l.forEach(([x, Y, z, a], i) => { M4.compose(P3.set(x, Y, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(pickP(cols, r))); }); m.dirty = 1; });
}
const LIFE = { rick: ['rickshaws', 3.0], crick: ['cycle rickshaws', 3.0], auto: ['three-wheelers', 2.6], jeep: ['jeepneys', 2.2], bike: ['bicycles', 3.45], scoot: ['scooters', 3.2], camelL: ['camel trains', 2.3], donk: ['donkeys', 2.8], llam: ['llama trains', 2.4], oxc: ['ox carts', 2.2], wagon: ['covered wagons', 2.2], hansom: ['hansom cabs', 2.2], hbus: ['horse buses', 2.2], sedanE: ['sedan chairs', 2.6], sedanC: ['sedan chairs', 2.6], kago: ['kago chairs', 2.6], palki: ['palanquins', 2.5], barrow: ['wheelbarrows', 3.0], ele: ['elephants', 2.0], cow: ['cows', 3.2], rider: ['riders', 2.2], foot: ['walkers', 2.4] };
const ONQUAY = new Set(['cart', 'coach', 'rick', 'crick', 'bike', 'scoot', 'camelL', 'donk', 'llam', 'sedanE', 'sedanC', 'kago', 'palki', 'barrow', 'cow']); // what fits on the narrow street along the water
function roadFlock(kind, n, era, vr, far = 1e9) { const cc = built.cp, yr = built.y, vk = vr >= 0 ? null : VEH(kind === 'taxi' ? 'car' : kind, carYear(yr, cc), cc), hi = vr >= 0 ? lifeGeo(kind, 1, cc, yr, vr) : kind === 'taxi' ? taxiOf(thing(vk)) : thing(vk), big = BIGLIFE.has(kind), M = materials(), T = thingFine(vk || '');
  const m = vr >= 0 ? flock(hi, lifeGeo(kind, 2, cc, yr, vr), kind === 'auto' || kind === 'jeep' || kind === 'scoot' ? M.vCar : M.vSoft, n, { r: PHONE ? 100 : 170, cap: 130, far, moving: true, fine: () => lifeGeo(kind, 0, cc, yr, vr), fr: 60, fcap: big ? 7 : 14 }) : flock(hi, vehicleGeo(era, kind === 'coach' || kind === 'truck' ? 'bus' : kind === 'taxi' ? 'car' : kind), kind === 'cart' || kind === 'coach' ? M.vSoft : M.vCar, n, { r: PHONE ? 110 : 190, cap: 140, far, moving: true, fine: T ? () => kind === 'taxi' ? taxiOf(T) : driven(vk) : null, fr: 75, fcap: 26 });
  m.kind = kind; if (!hi.boundingBox) hi.computeBoundingBox(); return { m, fr: hi.boundingBox.max.z, bk: -hi.boundingBox.min.z }; }
const BIGLIFE = new Set(['camelL', 'oxc', 'wagon', 'hbus', 'hansom', 'llam', 'ele']);
// the roads outside: travellers, riders and caravans on the country roads, four lanes of cars and lorries on the motorways
function wayfarers(era, LF, r, carCols, hasCars) { const G = built.geo, y = built.y, cc = built.cp, HL = G.hills, AG = [], by = {}, W = (G.ways || []).slice(0, G.waysN).filter(w => w.pts.length > 12), up = (a, b) => Math.max(0, Math.min(1, (y - a) / (b - a))); if (!W.length) return AG;
  for (const w of W) { const P = w.pts, D = w.D = [0]; if (!w.exp && HL) for (const p of P) { const h = HL.h(p[0], p[1]); if (h > .25) p[2] = Math.max(p[2], h + .5); } for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); w.L = D[D.length - 1]; }
  const add = (w, k, s, dir, off, sp, col, vr) => { const a = { w, k, s, dir, off, sp, i: 0, X: 0, Y: 0, Z: 0, H: 0, o: 1, vr, col }; (by[k + (vr >= 0 ? ':' + vr : '')] ||= []).push(a); AG.push(a); return a; }, T = LF.taxi, car = () => T && r() < T.s * .3 ? 'taxi' : CARSOF(y).length > 1 && r() < .42 ? 'carb' : 'car', side = LF.left ? -1 : 1, paint1 = k => k === 'taxi' ? pickP(T.c, r) : k === 'truck' ? pickP(['#c43b2c', '#2a6db0', '#f2f2f2', '#3a6a4a', '#d9a23a'], r) : k === 'bus' ? LF.bus || '#c43b2c' : k === 'coach' ? pickP(['#2a2420', '#4a1f1c', '#22332c', '#2a2f45'], r) : k === 'cart' ? '#ffffff' : pickP(carCols, r);
  let left = PHONE ? 130 : 460; for (const w of W.filter(w => w.exp).sort((a, b) => b.L - a.L)) { const gap = (y < 1970 ? 120 : y < 1990 ? 74 : 50) / (.35 + .65 * LF.car); for (const dir of [1, -1]) for (const [ln, sp] of [[3.1, 24], [7.8, 17]]) for (let s = r() * gap; s < w.L - 8 && left > 0; s += 15 + gap * (.35 + r() * 1.3)) { const k = era === 4 ? 'pod' : ln > 5 && r() < .36 ? (r() < .16 ? 'bus' : 'truck') : car(); add(w, k, s, dir, ln, sp, paint1(k), -1); left--; } }
  // who is on the country road: weights
  const mix = []; const old = era <= 1 || !hasCars; if (old) { mix.push(['cart', 4.5 * LF.cart], ['coach', (y < 1750 ? 0 : 1.8) * LF.coach], ['rider', 2.2], ['foot', 4]); for (const o of LF.on) if (['camelL', 'donk', 'oxc', 'wagon', 'llam', 'barrow', 'kago', 'palki', 'ele'].includes(o.k)) mix.push([o.k, o.share * 26, o]); } else { mix.push([0, 7 * LF.car], ['truck', 1.8], ['bus', .7], ['cart', 2.4 * LF.cart * (1 - up(1935, 1962))], ['foot', 1.4 * (1 - up(1930, 1965))]); for (const o of LF.on) if (['camelL', 'donk', 'oxc', 'bike', 'scoot', 'auto', 'jeep', 'llam', 'crick'].includes(o.k)) mix.push([o.k, Math.min(9, o.share * 9), o]); }
  const tot = mix.reduce((a, m) => a + m[1], 0); let n2 = PHONE ? 46 : 130; if (tot > 0) for (const w of W.filter(w => !w.exp).sort((a, b) => b.L - a.L)) for (const dir of [1, -1]) for (let s = r() * 160; s < w.L - 10 && n2 > 0; s += old ? 70 + r() * 260 : 50 + r() * 190) { let q = r() * tot, m = mix[0]; for (const e of mix) if ((q -= e[1]) <= 0) { m = e; break; } const k = m[0] || car(), o = m[2], loc = !!LIFE[k], sp = (o ? o.sp : k === 'rider' ? 2.6 : k === 'foot' ? .75 : k === 'cart' ? 2.6 : k === 'coach' ? 4 : 13) * (.85 + r() * .3), off = Math.min(w.w * .27, 2.1), file = k === 'camelL' ? 3 + Math.floor(r() * 4) : k === 'llam' || k === 'donk' ? 1 + Math.floor(r() * 2) : 1;
    for (let f = 0; f < file; f++) { add(w, k, s - f * dir * 6.4, dir, off, sp, o ? pickP(o.cols, r) : loc ? '#ffffff' : paint1(k), loc ? Math.floor(r() * 3) : -1); n2--; } }
  for (const key in by) { const l = by[key], [k, v] = key.split(':'), F = roadFlock(k, l.length, era, v === undefined ? -1 : +v, PHONE ? 1300 : 2600); l.forEach((a, i) => { a.fr = F.fr; a.bk = F.bk; F.m.setColorAt(i, CC.set(a.col)); });
    systems.push({ update: dt => { for (let i = 0; i < l.length; i++) { const a = l[i], w = a.w, D = w.D, P = w.pts; a.s += a.dir * a.sp * dt * 2.2; if (a.s > w.L) a.s -= w.L; else if (a.s < 0) a.s += w.L; let j = a.i; while (j > 0 && D[j] > a.s) j--; while (j < P.length - 2 && D[j + 1] < a.s) j++; a.i = j; const p = P[j], q = P[j + 1], S1 = D[j + 1] - D[j] || 1, t = (a.s - D[j]) / S1, dx = (q[0] - p[0]) / S1 * a.dir, dz = (q[1] - p[1]) / S1 * a.dir, of = a.off * side, e = Math.min(a.s, w.L - a.s); a.X = p[0] + (q[0] - p[0]) * t - dz * of; a.Z = p[1] + (q[1] - p[1]) * t + dx * of; a.Y = p[2] + (q[2] - p[2]) * t + .06; a.H = Math.atan2(dx, dz); a.o = Math.max(.001, Math.min(1, e / 16)); M4.compose(P3.set(a.X, a.Y, a.Z), Q.setFromEuler(EY.set(-Math.atan2((q[2] - p[2]) * a.dir, S1), a.H, 0)), S3.setScalar(a.o)); F.m.setMatrixAt(i, M4); } F.m.instanceMatrix.needsUpdate = true; } }); }
  return AG; }
function traffic(lines, era, popK, site, r) {
  if (!lines.length) return; const cc = built.cp, yr = built.y, LF = localLife(cc, yr, built.c.n, popK);
  const nCar = Math.min(era <= 1 ? 140 : era === 2 ? 260 : 900, Math.round(Math.sqrt(popK) * [3, 4, 6, 12, 10][era]));
  const kinds = era <= 1 ? [['cart', nCar]] : era === 2 ? [['car', Math.round(nCar * 0.7)], ['cart', Math.round(nCar * 0.15)], ['tram', Math.min(24, Math.round(nCar * 0.08))]] : era === 3 ? [['car', nCar], ['bus', Math.min(40, Math.round(nCar * 0.05))]] : [['pod', nCar], ['tram', Math.min(30, Math.round(nCar * 0.04))]];
  if (era <= 1 && yr >= 1750) { kinds[0][1] = Math.round(nCar * .72); kinds.push(['coach', Math.round(nCar * .28)]); } if (era === 3 && yr >= 1950) kinds.push(['truck', Math.round(nCar * .07)]); if (era === 2 && yr >= 1908) kinds.push(['bus', Math.min(24, Math.round(nCar * .05))]); if (era === 2 && yr >= 1920) kinds.push(['truck', Math.min(30, Math.round(nCar * .07))]);
  const hasCars = built.T ? built.T('automobile', 1900) : true, hasTram = (built.T ? built.T('electricity', 1885) : true) && !(era === 2 && (LF.noTram || yr < (cc === 'USA' || cc === 'CAN' || cc === 'DEU' ? 1889 : 1896))); // the first electric trams ran in the nineties, in America a little sooner
  if (built.WK && built.WK.metro && hasTram && !kinds.some(k => k[0] === 'tram')) kinds.push(['tram', Math.min(30, Math.round(nCar * 0.12) + 6)]);
  for (const kk of kinds.slice()) { if (kk[0] === 'car' && !hasCars) { kk[0] = 'cart'; const n2 = Math.round(kk[1] * .42); kk[1] -= n2; kinds.push(['coach', n2]); } if (kk[0] === 'bus' && !hasCars) kk[0] = hasTram ? 'tram' : 'cart'; if (kk[0] === 'tram' && !hasTram) kk[1] = 0; }
  for (const kk of kinds.slice()) if (kk[0] === 'car' && CARSOF(yr).length > 1) { const n2 = Math.round(kk[1] * .42); kk[1] -= n2; kinds.push(['carb', n2]); }
  // the streets of each country: fewer cars and carts here, rickshaws, camels or bicycles there (streetlife.js)
  for (const kk of kinds) { const k = kk[0]; kk[1] = Math.round(kk[1] * (k === 'cart' ? LF.cart : k === 'coach' ? LF.coach : k === 'car' || k === 'carb' ? LF.car : k === 'bus' || k === 'truck' ? .4 + .6 * LF.car : 1)); }
  let taxis = 0; if (LF.taxi && hasCars && era < 4) { const cs = kinds.filter(k => k[0] === 'car' || k[0] === 'carb'), t = Math.round(cs.reduce((a, k) => a + k[1], 0) * LF.taxi.s); if (t) { for (const k of cs) k[1] = Math.round(k[1] * (1 - LF.taxi.s)); kinds.push(['taxi', t]); if (LF.taxi.s > .13) taxis = t; } }
  const seen = taxis ? [[taxis, 'taxis']] : []; for (const o of LF.on) { const n = Math.min(Math.round(o.max * (PHONE ? .5 : 1)), Math.max(o.k === 'ele' ? 1 : 0, Math.round(o.share * nCar * (PHONE ? .6 : 1)))); if (!n) continue; seen.push([n, LIFE[o.k][0]]); const nv = n < 10 ? 1 : n < 70 ? 2 : 3; for (let v = 0; v < nv; v++) kinds.push([o.k, Math.floor(n / nv) + (v < n % nv ? 1 : 0), o, v]); }
  const GY = built.gy || (() => .12), carCols = era === 4 ? ['#f4f6f6', '#d9eef0', '#e8e8e8'] : carColours(yr, cc), lanes = new Map(), ALL = []; lines.forEach((l, i) => { l._i = i; });
  // which side of a street is the right-hand one, and on which side the country drives
  const side = l => l._s || (l._s = (() => { const [a, b] = l.pt(0, 0), [c, d] = l.pt(1, 0), [e, f] = l.pt(0, 1); return ((f - b) * (c - a) - (e - a) * (d - b) > 0 ? 1 : -1) * (LF.left ? -1 : 1); })()), lane = a => { const k = a.l._i * 4 + (a.dir > 0 ? 0 : 1) + a.out; let L = lanes.get(k); if (!L) lanes.set(k, L = []); return L; };
  for (const [kind, n, o, vr] of kinds) {
    if (!n) continue;
    const { m, fr, bk } = roadFlock(kind, n, era, o ? vr : -1);
    const off0 = o ? LIFE[kind][1] * (era <= 1 ? .82 : 1) : 2.2, small = fr + bk < 3.6, main = kind === 'tram' || kind === 'hbus' || kind === 'jeep', qy = ONQUAY.has(kind), pool = lines.filter(l => (!l.quay || (qy && l.qw >= 5)) && (!main || l.main)), PL = pool.length ? pool : lines, ag = [];
    for (let i = 0; i < n; i++) { const of = kind === 'scoot' ? 1.5 + r() * 2.0 : off0 + (o ? (r() - .5) * .3 : 0), a = { fr, bk, off: of, out: of > 2.9 ? 2 : 0, cur: 0, sp: (o ? o.sp : kind === 'cart' ? 3 : kind === 'tram' ? 7 : 10) * (o ? .78 + r() * .44 : 0.7 + r() * 0.6) }; for (let t = 0; t < 7; t++) { a.l = PL[Math.floor(r() * PL.length)]; a.v = lerp(a.l.v0, a.l.v1, r()); a.dir = r() < 0.5 ? 1 : -1; if (!lane(a).some(b => (b.v - a.v) * a.dir > -(b.fr + a.bk + 1) && (b.v - a.v) * a.dir < b.bk + a.fr + 1)) break; } a.cur = a.sp; a.main = main; a.qy = qy; a.k = kind; lane(a).push(a); ag.push(a); ALL.push(a);
      m.setColorAt(i, CC.set(o ? pickP(o.cols, r) : kind === 'tram' ? (era === 4 ? '#e8f4f0' : LF.tram || '#d9a23a') : kind === 'bus' ? LF.bus || '#c43b2c' : kind === 'cart' ? '#ffffff' : kind === 'taxi' ? pickP(LF.taxi.c, r) : kind === 'coach' ? pickP(['#2a2420', '#4a1f1c', '#22332c', '#2a2f45'], r) : kind === 'truck' ? pickP(['#c43b2c', '#2a6db0', '#f2f2f2', '#3a6a4a', '#d9a23a'], r) : pickP(carCols, r))); }
    systems.push({ update: () => { for (let i = 0; i < n; i++) { const a = ag[i], ry = roadY(a.l, a.v), rp = a.l.br && a.l.br.length && ry > .11 ? Math.atan2(roadY(a.l, a.v + a.dir * 2) - roadY(a.l, a.v - a.dir * 2), 4) : 0;
      const [x, z] = a.l.pt(a.v, a.dir * (a.l.quay ? Math.min(a.off, 1.25) : a.off) * side(a.l)), Y = ry > .11 ? ry : GY(x, z) - .02; const k = street && Math.hypot(x - camera.position.x, z - camera.position.z) < (small ? 4.5 : 9) ? .001 : 1; a.X = x; a.Y = Y; a.Z = z; a.H = a.l.ang - built.theta + (a.dir > 0 ? 0 : Math.PI); a.o = k; M4.compose(P3.set(x, Y, z), Q.setFromEuler(EY.set(-rp, a.H, 0)), S3.set(k, k, k)); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; } });
  }
  // everyone keeps behind the one ahead: nobody drives through anybody, a row of cars crawls after an ox cart
  // round the walker the street is as busy as it should be: whoever is far away takes a place near him, and goes home when he flies off again
  for (let i = ALL.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ALL[i], ALL[j]] = [ALL[j], ALL[i]]; } const roads = lines.filter(l => !l.quay || l.qw >= 5), r5 = rng(ALL.length + 77), move = (a, l, v, d) => { const L = lane(a); L.splice(L.indexOf(a), 1); a.l = l; a.v = v; a.dir = d; lane(a).push(a); }; let nr = null, nx = 0, nz = 0, was = false, at0 = 0;
  const gather = c => { if (!nr || Math.hypot(c.x - nx, c.z - nz) > 20) { nr = []; nx = c.x; nz = c.z; let w = 0; for (const l of roads) { const q = l._ax || (l._ax = (() => { const [x, z] = l.pt(0, 0), [p, t] = l.pt(1, 0); return [x, z, p - x, t - z]; })()), v = (c.x - q[0]) * q[2] + (c.z - q[1]) * q[3], h2 = 200 * 200 - (q[0] + q[2] * v - c.x) ** 2 - (q[1] + q[3] * v - c.z) ** 2; if (h2 <= 0) continue; const h = Math.sqrt(h2), a = Math.max(l.v0, v - h), b = Math.min(l.v1, v + h); if (b - a < 10) continue; w += (b - a) * (h2 > 39700 ? 3 : 1); nr.push([w, l, a, b]); } nr.w = w; }
    const first = !was; was = true; if (!nr.length) return; for (let k = first ? ALL.length : Math.min(ALL.length, 50); k > 0; k--) { const a = ALL[at0 = (at0 + 1) % ALL.length], [x, z] = a.l.pt(a.v, 0); if ((x - c.x) ** 2 + (z - c.z) ** 2 < 62500) continue;
      for (let t = 0; t < 3; t++) { const w = r5() * nr.w, e = nr.find(q => q[0] >= w) || nr[nr.length - 1], l = e[1]; if ((a.main && !l.main) || (l.quay && !a.qy)) continue; const v = lerp(e[2], e[3], r5()), [p, s] = l.pt(v, 0), dc = Math.hypot(p - c.x, s - c.z); if (dc < (first ? 12 : 85)) continue; const d = r5() < .5 ? 1 : -1, L = lanes.get(l._i * 4 + (d > 0 ? 0 : 1) + a.out) || []; if (L.length * (a.out ? 7 : 19) > l.v1 - l.v0 || L.some(b => (b.v - v) * d > -(b.fr + a.bk + 1) && (b.v - v) * d < b.bk + a.fr + 1)) continue; if (!a.home) a.home = [a.l, a.v, a.dir]; move(a, l, v, d); break; } } };
  const flow = dt => { if (street) gather(camera.position); else if (was) { was = false; nr = null; for (const a of ALL) if (a.home) { move(a, ...a.home); a.home = null; } } const turn = []; for (const L of lanes.values()) { const n = L.length; if (!n) continue; const d = L[0].dir; for (let i = 1; i < n; i++) { const a = L[i]; let j = i - 1; while (j >= 0 && L[j].v * d > a.v * d) { L[j + 1] = L[j]; j--; } L[j + 1] = a; } let q = null;
    for (let i = n - 1; i >= 0; i--) { const a = L[i]; let sp = a.sp; if (q) { const gap = (q.v - a.v) * d - q.bk - a.fr; if (gap < .7) sp = 0; else if (gap < 9) sp = Math.min(sp, q.cur + (gap - 1.6) * .55); if (sp < 0) sp = 0; } a.cur += (sp - a.cur) * Math.min(1, dt * (sp < a.cur ? 6 : 1.6)); a.v += d * a.cur * dt * 2.2; if (a.v > a.l.v1 || a.v < a.l.v0) { a.v = Math.max(a.l.v0, Math.min(a.l.v1, a.v)); turn.push([a, L, -d]); } else { shore(a.l, a); if (a.dir !== d) { const nd = a.dir; a.dir = d; turn.push([a, L, nd]); } } q = a; } }
    for (const [a, L, nd] of turn) { L.splice(L.indexOf(a), 1); a.dir = nd; lane(a).push(a); } };
  systems.unshift({ update: flow }); flow(.02); built.LF = LF; vehicleLamps(ALL.concat(wayfarers(era, LF, rng(ALL.length + 31), carCols, hasCars)));
  built.life = seen.sort((a, b) => b[0] - a[0]).slice(0, 4).map(s => s[1]).filter((s, i, a) => a.indexOf(s) === i);
  // pedestrians near the centre
  const core = lines.filter(l => Math.abs(l.u) < built.Rc * 0.7), np = Math.min(700, Math.round(Math.sqrt(popK) * 6));
  if (core.length && np) {
    // people in the dress of the country and the year (folk.js); round the walker at street level the crowd keeps up with him
    const VN = PHONE ? 5 : 10, mats = folkMats(U.uNight), cast = folkCast(built.cp, built.y, VN, seedOf(built.c.n) % 9973), at2 = Array.from({ length: np }, (_, i) => [i % VN, Math.floor(i / VN)]), F = cast.map((o, i) => { const s = strolling(o, i, built.y), n = Math.ceil((np - i) / VN); return n < 1 ? null : flock(folkGeo(s, 2), folkFar(o), mats.walk, n, { r: PHONE ? 66 : 80, far: 420, cap: PHONE ? 60 : 24, moving: true, depth: mats.depth, fine: PHONE ? null : folkGeo(s, 1), fr: 26, fcap: 7, star: () => folkGeo(s, 0), sr: 10, scap: 2 }); }), ag = [], rh = folkRng(np + 91);
    for (let i = 0; i < np; i++) { const l = core[Math.floor(r() * core.length)]; ag.push({ l, v: lerp(l.v0, l.v1, r()), dir: r() < 0.5 ? 1 : -1, sp: 0.9 + r() * 0.7, side: r() < 0.5 ? 1 : -1, o: (r() - .5) * 1.5, q: 1e9, k: (r() < .07 ? .66 : .94) + r() * .11 }); F[at2[i][0]].setColorAt(at2[i][1], folkHue(cast[at2[i][0]], built.c.c, built.y, rh, CC)); }
    const WT = built.isWater || (() => false), off = [4, 5, 7, 9, 9][era], R0 = 150, rr = rng(np + 5), SL = built.solid || (() => 0), free = (l, v, T) => { const [p, t] = l.pt(v, T + Math.sign(T) * .7); return !WT(p, t) && !SL(p, t); }, fit = (a, v) => { const of2 = a.l.quay ? .9 : off, T = a.side * of2 + a.o * (a.l.quay ? .4 : 1); if (free(a.l, v, T)) return T; for (const k of [.78, .58, .38]) if (free(a.l, v, T * k)) return T * k; a.side = -a.side; const S = a.side * of2 + a.o * (a.l.quay ? .4 : 1); return free(a.l, v, S) ? S : 0; }; /* nobody walks through a house or into the river */ let near = null, nx = 1e9, nz = 0, was = false, lx = 1e9, lz = 0;
    const seek = c => { near = []; nx = c.x; nz = c.z; let w = 0; for (const l of lines) { const q = l._ax || (l._ax = (() => { const [x, z] = l.pt(0, 0), [p, t] = l.pt(1, 0); return [x, z, p - x, t - z]; })()), v = (c.x - q[0]) * q[2] + (c.z - q[1]) * q[3], dx = q[0] + q[2] * v - c.x, dz = q[1] + q[3] * v - c.z, d2 = dx * dx + dz * dz; if (d2 > R0 * R0) continue; const h = Math.sqrt(R0 * R0 - d2), a = Math.max(l.v0, v - h), b = Math.min(l.v1, v + h); if (b - a < 6) continue; w += (b - a) * (d2 < 100 ? 2.6 : 1); near.push([w, l, a, b]); } near.w = w; };
    systems.push({ update: (dt) => { const c = camera.position, first = !!street && (!was || Math.hypot(c.x - lx, c.z - lz) > 50); was = !!street; lx = c.x; lz = c.z; if (street && (!near || Math.hypot(c.x - nx, c.z - nz) > 24)) seek(c); if (!street) near = null;
      for (let i = 0; i < np; i++) { const a = ag[i]; a.v += a.dir * a.sp * dt * 1.1; if (a.v > a.l.v1 || a.v < a.l.v0) { a.dir *= -1; a.v = Math.max(a.l.v0, Math.min(a.l.v1, a.v)); } shore(a.l, a); const T = fit(a, a.v + a.dir * 1.2); a.q = a.q > 1e8 ? T : a.q + Math.max(-dt * 1.7, Math.min(dt * 1.7, T - a.q)); let [x, z] = a.l.pt(a.v, a.q);
        if (near && near.length) { const D = (x - c.x) ** 2 + (z - c.z) ** 2; if (D > R0 * R0 * 1.3) { const w = rr() * near.w, e = near.find(q => q[0] >= w) || near[near.length - 1], v = lerp(e[2], e[3], rr()), [p, t] = e[1].pt(v, 0); if (first || Math.hypot(p - c.x, t - c.z) > 70) { a.l = e[1]; a.v = v; a.q = fit(a, v); [x, z] = a.l.pt(v, a.q); } } }
        const ry = a.l.ang - built.theta + (a.dir > 0 ? 0 : Math.PI), yb = roadY(a.l, a.v), gy = GY(x, z); M4.compose(P3.set(x, yb > .11 ? Math.max(yb + .16, gy) : gy, z), Q.setFromEuler(E.set(0, ry, 0)), S3.set(a.k, a.k, a.k)); F[at2[i][0]].setMatrixAt(at2[i][1], M4); } } });
  }
  const cap1 = s => s[0].toUpperCase() + s.slice(1), LV = built.life; built.notes.push(LV.length && era < 4 ? cap1(era === 3 && LV.length > 1 ? LV.slice(0, 3).slice(0, -1).join(', ') + ' and ' + LV.slice(0, 3).pop() : LV.slice(0, 3).join(', ')) + (era <= 1 || !hasCars ? (hasTram && era === 2 ? ', electric trams' : '') + ' and horse carts' : era === 2 ? ', early motor cars and the last horse carts' : ' among cars and buses') : era <= 1 || !hasCars ? (era >= 2 && hasTram ? 'Electric trams, horse carts and pedestrians' : 'Horse-drawn carts and pedestrians') : era === 2 ? 'Early motor cars, trams and the last horse carts' : era === 3 ? 'Car traffic and city buses' : 'Autonomous pods, light rail and delivery drones (projected)');
}
function streetLamps(lines, era, Rc, r) {
  const pts = [], step = [60, 40, 30, 24, 24][era], E3 = U.uLight.value > 1 ? (era >= 3 ? 2 : 1) : 0, LY = E3 === 2 ? 7.9 : E3 ? 5.0 : U.uLight.value > .7 ? 4.2 : 2.7, GY = built.gy || (() => .3);
  for (const l of lines) { if (era <= 1 && Math.abs(l.u) > Rc * 0.5) continue; for (let v = l.v0 + step / 2; v < l.v1; v += step) { if (l.quay && built.c.n === 'Venice') continue; const [x, z] = l.pt(v, l.quay ? l.quay * 1.5 : 6), a = l.ang - built.theta, o = E3 === 2 ? -2.62 : E3 ? 0 : LY < 3 ? .68 : 0; const y1 = LY + GY(x, z); if (E3 === 1) for (const q of [-.92, .92]) pts.push(x + Math.cos(a) * q, y1, z - Math.sin(a) * q); else pts.push(x + Math.sin(a) * o, y1, z + Math.cos(a) * o); } }
  if (!pts.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.PointsMaterial({ size: era <= 1 ? 7 : 9, map: glowTex(), color: era <= 1 ? '#ffb050' : era === 2 ? '#ffd080' : era === 3 ? '#ffb86a' : '#e8f4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }); mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', 'gl_PointSize = min(gl_PointSize * .19 + min(gl_PointSize, 10.), 210.);\n#include <fog_vertex>'); };
  root.add(new THREE.Points(g, mat));
  const pool = []; for (let i = 0; i < pts.length; i += E3 === 1 ? 12 : 6) pool.push(pts[i], 1.2, pts[i + 2]);
  // pools of light lie flat on the street (decals), so they never flare up in front of the street-level camera
  const pm = new THREE.MeshBasicMaterial({ map: glowTex(), color: mat.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const pg2 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pn = pool.length / 3, pim = new THREE.InstancedMesh(pg2, pm, pn), pd = era <= 1 ? 16 : 26, M5 = new THREE.Matrix4();
  for (let i = 0; i < pn; i++) { M5.makeScale(pd, 1, pd).setPosition(pool[i * 3], 0.45, pool[i * 3 + 2]); pim.setMatrixAt(i, M5); }
  pim.renderOrder = 2; root.add(pim);
  systems.push({ update: () => { mat.opacity = U.uNight.value * 0.95; pm.opacity = U.uNight.value * (era <= 1 ? 0.24 : era === 4 ? 0.14 : era === 2 ? .2 : 0.26); } });
  built.notes.push(U.uLight.value > 1 ? 'Electric street lighting' : U.uLight.value > 0.7 ? 'Gas street lamps' : 'Oil lanterns in the old centre');
}
// centre lines, stop lines and zebra crossings on the main streets, seen from close by
function roadPaint(lines, y, Rc, B, cc, isWater, r) {
  const flat = (w, l, x = 0, z = 0) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); g.translate(x, 0, z); return paint(g, '#ffffff'); }, na = ['USA', 'CAN', 'MEX', 'BRA', 'ARG', 'COL', 'PER', 'CHL', 'JPN'].includes(cc), D = [], Z = [], cd = PHONE ? 900 : 5200, cz = PHONE ? 160 : 760;
  const ls = lines.filter(l => Math.abs(l.u) < Rc * .8 && l.cls !== 1 && !l.quay).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || Math.abs(a.u) - Math.abs(b.u));
  for (const l of ls) { const a = l.ang - built.theta; if (D.length < cd) for (let v = l.v0 + 7; v < l.v1 - 7; v += 8.5) { const m = l.real ? 9 : Math.abs(((v / B - .5) % 1 + 1) % 1 - .5) * B; if (!l.real && m > B / 2 - 7) continue; const [x, z] = l.pt(v, 0); if (isWater(x, z) || (built.gy && built.gy(x, z) > .24) || (built.onRail && built.onRail(x, z, 9))) continue; D.push([x, z, a]); }
    if (y >= 1948 && Z.length < cz) for (const v of l.real ? (l.len > 46 ? [l.v0 + 6, l.v1 - 6] : []) : Array.from({ length: Math.max(0, Math.floor(l.len / B)) }, (_, k) => l.v0 + (k + .5) * B + B / 2 - 6.5)) { if (v > l.v1 - 2 || r() < .35) continue; const [x, z] = l.pt(v, 0); if (!isWater(x, z) && !(built.gy && built.gy(x, z) > .24) && !(built.onRail && built.onRail(x, z, 12))) Z.push([x, z, a]); } }
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, transparent: true, opacity: .82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), put = (g, l, col) => { if (!l.length) return g.dispose(); const m = new THREE.InstancedMesh(g, mt, l.length); l.forEach(([x, z, a], i) => { M4.compose(P3.set(x, .275, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(col)); }); m.receiveShadow = true; m.userData.near = 460; m.frustumCulled = false; root.add(m); };
  put(flat(.16, 3.4), D, na && y >= 1960 ? '#e0b63a' : '#ecebe4'); put(merge([-2.75, -1.65, -.55, .55, 1.65, 2.75].map(x => flat(.55, 2.7, x))), Z, '#efeee8');
}
// ---------- street furniture: lamp posts, post boxes, kiosks, columns, stalls, shelters, bike docks ----------
// Dated by real introductions: British pillar boxes from 1853 (green 1859–74, then red); US collection boxes from the late
// 1850s (green, olive drab after WWI, red-white-blue 1955–71, then blue); Berlin's advertising columns from 1855, Paris's
// Morris columns from 1868; London's red K2 phone kiosks from 1926.
const COLUMN_SINCE = { DEU: 1855, AUT: 1860, CHE: 1865, CZE: 1870, POL: 1870, HUN: 1870, FRA: 1868, BEL: 1870, NLD: 1880, DNK: 1880, ESP: 1880, ITA: 1880, PRT: 1885 };
// countries whose game cities have no public bike-share system today
const NO_BIKESHARE = new Set(['HTI', 'CUB', 'IRQ', 'SYR', 'EGY', 'DZA', 'LBY', 'JAM', 'DOM', 'PAN', 'GTM', 'IRN', 'MAR', 'TUN']);
const CAFE = new Set(['FRA', 'ITA', 'ESP', 'PRT', 'BEL', 'AUT', 'GRC', 'CHE', 'NLD', 'DEU', 'HUN', 'CZE', 'TUR', 'MAR', 'TUN', 'DZA']);
function postBoxCol(cc, y) {
  if (cc === 'GBR' || (cc === 'IRL' && y < 1922)) return y < 1853 ? null : y >= 1859 && y < 1874 ? '#2f5a3a' : '#c0231e';
  if (cc === 'IRL') return '#2f7a46';
  if (cc === 'CAN') return y < 1860 ? null : '#c0231e';
  if (cc === 'USA') return y < 1858 ? null : y < 1918 ? '#2f4a32' : y < 1955 ? '#5b5a3a' : y < 1971 ? '#2a3f7a' : '#1f3a78';
  return null;
}
function streetFurniture(lines, era, Rc, r, y, cc, isWater) {
  const core = lines.filter(l => Math.abs(l.u) < Rc * (era <= 1 ? 0.45 : 0.6) && l.cls !== 1 && !l.quay);
  if (!core.length) return;
  const kinds = {}, add = (k, x, z, ang) => (kinds[k] = kinds[k] || []).push([x, z, ang]);
  const RW = built.onRail || (() => false), W = (x, z) => (isWater && isWater(x, z)) || RW(x, z, 6), mains = core.filter(l => l.main || !l.real), light = U.uLight.value; // neither in the river nor on the railway
  const pbCol = postBoxCol(cc, y), colSince = COLUMN_SINCE[cc], cafe = CAFE.has(cc) && y >= 1880;
  const big = built.popK > 400, uk = cc === 'GBR' || (cc === 'IRL' && y < 1922);
  for (const l of core) {
    const step = [60, 40, 30, 24, 24][era], ang = l.ang - built.theta;
    for (let v = l.v0 + step / 2; v < l.v1; v += step) { const [x, z] = l.pt(v, 6); if (W(x, z)) continue; add(light > 1 ? 'lampE' : light > 0.7 ? 'lampG' : 'lampO', x, z, ang); }
  }
  for (const l of mains) {
    const ang = l.ang - built.theta;
    for (let v = l.v0 + 10; v < l.v1 - 10; v += 22) {
      const side = r() < 0.5 ? 1 : -1, [x, z] = l.pt(v, side * 7.5); if (W(x, z)) continue; const q = r();
      if (era <= 1 && y < 1860) { if (q < 0.10 && Math.abs(l.u) < Rc * 0.3) add('stall', x, z, ang); else if (q < 0.16) add('pump', x, z, ang); else if (q < 0.24) add('barrel', x, z, ang); continue; }
      if (pbCol && q < 0.07) { add('post', x, z, ang); continue; }
      if (colSince && y >= colSince && q < 0.13) { add('column', x, z, ang); continue; }
      if (uk && y >= 1926 && q < 0.18) { add('k2', x, z, ang); continue; }
      if (!uk && y >= 1950 && y < 2010 && q < 0.17) { add('booth', x, z, ang); continue; }
      if (y >= 1860 && y < 1990 && era >= 2 && q < 0.22 && cc !== 'USA' && cc !== 'CAN') { add('kiosk', x, z, ang); continue; }
      if (y >= 1950 && q < 0.30) { add('shelter', x, z, ang); continue; }
      if (y >= 2010 && big && !NO_BIKESHARE.has(cc) && q < 0.38) { add('bikes', x, z, ang); continue; }
      if (cafe && q < 0.52) { add('cafe', x, z, ang); continue; }
      if (y >= 1850 && q < 0.60) { add('bench', x, z, ang); continue; }
      if ((cc === 'USA' || cc === 'CAN') && y >= 1880 && q < 0.68) { add('hydrant', x, z, ang); continue; }
      if (y >= 1905 && q < 0.76) { add('bin', x, z, ang); continue; }
      if (y >= 1955 && q < 0.86) add('planter', x, z, ang);
    }
  }
  const KIT = { lampO: 'lampO', lampG: 'lampG', lampE: era >= 3 ? 'lampE3' : 'lampE2' };
  built.posts = [].concat(...Object.values(kinds)); let total = 0; const seen = [], GY = built.gy || (() => .3);
  for (const [k, arr] of Object.entries(kinds)) {
    const n = Math.min(arr.length, k.startsWith('lamp') ? (PHONE ? 2600 : 6000) : k === 'bikes' || k === 'cafe' ? 160 : 400); if (!n) continue;
    const m = flock(thing(KIT[k] || k), null, materials().v, n, { r: k.startsWith('lamp') ? 620 : k === 'cafe' || k === 'bikes' ? 260 : 380, cap: k.startsWith('lamp') ? 900 : k === 'cafe' || k === 'bikes' ? 46 : 140, cast: !PHONE, tint: k === 'post', fine: thingFine(KIT[k] || k), fr: k === 'cafe' ? 34 : 46, fcap: k === 'cafe' ? 6 : 12 });
    for (let i = 0; i < n; i++) { const [x, z, a] = arr[Math.floor(i * arr.length / n)]; M4.compose(P3.set(x, GY(x, z) - .02, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); if (k === 'post') m.setColorAt(i, CC.set(pbCol)); }
    total += n; seen.push(k);
  }
  { const rf = folkRng(seedOf(built.c.n) % 7919 + y), sit = [], talk = [], T = kinds.cafe ? kinds.cafe.slice(0, 160) : [], HI = built.geo && built.geo.high, spot = (x, z, a) => { if (!W(x, z) && !(HI && HI(x, z) > .05)) talk.push([x, z, a]); };
    for (const [x, z, a] of T) for (const tx of [-1.4, 1.4]) for (const q of [.6, 2.2, 3.9, 5.3]) { if (rf() > .46) continue; const u = tx + Math.cos(q) * .84, v = Math.sin(q) * .84, ca = Math.cos(a), sa = Math.sin(a); sit.push([x + u * ca + v * sa, z - u * sa + v * ca, a + Math.atan2(-Math.cos(q), -Math.sin(q))]); }
    for (const [x, z, a] of kinds.stall || []) { const ca = Math.cos(a), sa = Math.sin(a); spot(x - sa * -.95, z + ca * -.95, a); if (rf() < .7) spot(x + (rf() - .5) * 2 * ca + sa * 1.7, z - (rf() - .5) * 2 * sa + ca * 1.7, a + Math.PI); }
    const group = (x, z, n) => { const a0 = rf() * 6.283; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (rf() - .5) * .3, d = n === 1 ? 0 : .52 + rf() * .12; spot(x + Math.sin(a) * d, z + Math.cos(a) * d, a + Math.PI + (rf() - .5) * .4); } };
    for (const l of mains) for (let v = l.v0 + 14; v < l.v1 - 8; v += 26) if (rf() < .30 && talk.length < 700) { const s = rf() < .5 ? 1 : -1, [x, z] = l.pt(v + rf() * 8, s * (6.4 + rf() * 1.8)); group(x, z, rf() < .55 ? 2 : rf() < .6 ? 3 : 1); }
    for (const p of built.plazas || []) { const n = Math.min(26, Math.round(p.area / 420)); for (let i = 0; i < n; i++) { const s = p.at(rf); if (s) group(s[0], s[1], rf() < .3 ? 1 : rf() < .6 ? 2 : 3); } }
    const mats = folkMats(U.uNight), put = (list, poses, far) => { if (!list.length) return; const V = Math.min(poses.length, PHONE ? 3 : 6), C = folkCast(cc, y, V, seedOf(built.c.n) % 911 + poses.length); for (let k = 0; k < V; k++) { const L = list.filter((_, i) => i % V === k), o = { ...C[k], p: poses[k] }; if (!L.length) continue; if (o.p === 'arms' && y >= 2004 && !o.f) o.g = 'phone';
        const m = flock(folkGeo(o, 2, false), far ? folkFar(o) : null, mats.still, L.length, { r: PHONE ? 60 : 75, far: far || 1e9, cap: PHONE ? 50 : 24, cast: !PHONE, fine: PHONE ? null : folkGeo(o, 1, false), fr: 26, fcap: 7, star: () => folkGeo(o, 0, false), sr: 9, scap: 2 });
        L.forEach(([x, z, a], i) => { const q = .95 + rf() * .1; M4.compose(P3.set(x, GY(x, z), z), Q.setFromEuler(E.set(0, a, 0)), S3.set(q, q, q)); m.setMatrixAt(i, M4); m.setColorAt(i, folkHue(o, cc, y, rf, CC)); }); } };
    put(sit, ['sit', 'sit', 'write', 'sit', 'sit', 'write'], 0); put(talk, ['speak', 'stand', 'arms', 'speak', 'clasp', 'point'], 300); if (sit.length) seen.push('guests'); }
  const has = k => seen.includes(k), bits = [];
  if (has('stall')) bits.push('market stalls'); if (has('pump')) bits.push('street pumps');
  if (has('post')) bits.push(uk ? (y >= 1859 && y < 1874 ? 'green pillar boxes (1859–74)' : 'red pillar boxes') : cc === 'USA' ? (y < 1955 ? 'green mail boxes' : y < 1971 ? 'red-white-blue mail boxes' : 'blue mail boxes') : 'post boxes');
  if (has('column')) bits.push(cc === 'FRA' ? 'Morris advertising columns' : 'advertising columns');
  if (has('k2')) bits.push('red telephone kiosks'); if (has('booth')) bits.push('phone booths'); if (has('kiosk')) bits.push('newspaper kiosks');
  if (has('shelter')) bits.push('bus shelters'); if (has('bikes')) bits.push('bike-share docks'); if (has('cafe')) bits.push('café terraces'); if (has('bench')) bits.push('benches');
  if (bits.length) built.notes.push('Street furniture: ' + bits.join(', '));
}
// pigeons on the squares: they peck about, and take wing when the walker comes near
function pigeons() { const P = (built.plazas || []).filter(p => p.area > 420).sort((a, b) => b.area - a.area).slice(0, 12); if (!P.length) return; const r = folkRng(seedOf(built.c.n) % 5003), L = [], W = built.isWater || (() => false), GY = built.gy || (() => .3), mt = folkMats(U.uNight).still;
  for (const p of P) for (let g = Math.min(4, 1 + Math.floor(p.area / 2200)); g > 0; g--) { const c = p.at(r); if (!c || W(...c)) continue; for (let k = 6 + Math.floor(r() * 9); k > 0; k--) { const a = r() * 6.283, d = .4 + r() * 2.8; L.push({ x: c[0] + Math.cos(a) * d, z: c[1] + Math.sin(a) * d, a: r() * 6.283, t: -1, w: r() * 9, k: .9 + r() * .25 }); } }
  const n = Math.min(L.length, PHONE ? 60 : 170); if (!n) return; const ball = (R, c, y, z, sx, sy, sz, a = 8, b = 6) => at(paint(new THREE.SphereGeometry(R, a, b).scale(sx, sy, sz), c), 0, y, z), done = g => { g.deleteAttribute('uv'); g.setAttribute('aSw', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; };
  const body = h => [ball(.075, '#8d959f', .13 + h, 0, 1, .92, 1.75), ball(.038, '#56696f', .215 + h, .115, 1, 1.05, 1.1, 7, 5), at(paint(new THREE.ConeGeometry(.011, .035, 5), '#c9a07a'), 0, .212 + h, .165, Math.PI / 2), box(.075, .014, .13, '#5d656f', 0, .125 + h, -.165)], wing = s => { const g = new THREE.BufferGeometry(), v = [0, .16, .08, 0, .16, -.07, s * .20, .215, -.02, 0, .16, .08, s * .20, .215, -.02, s * .19, .205, .07, s * .19, .205, .07, s * .20, .215, -.02, s * .36, .185, -.03]; const f = []; for (let q = 0; q < v.length; q += 9) f.push(...v.slice(q, q + 9), ...v.slice(q, q + 3), ...v.slice(q + 6, q + 9), ...v.slice(q + 3, q + 6)); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(f.length / 3 * 2), 2)); g.computeVertexNormals(); return paint(g, '#a3abb4'); };
  const ni = l => merge(l.map(g => g.index ? g.toNonIndexed() : g)), sit = flock(done(ni([...body(0), ...[-.025, .025].map(x => cyl(.006, .006, .07, '#b8584c', x, 0, 0, 4)), ...[-1, 1].map(s => at(paint(new THREE.SphereGeometry(.05, 6, 5).scale(.45, .8, 2.1), '#747d88'), s * .062, .145, -.03))])), null, mt, n, { r: 60, far: 60, cap: 60, moving: true }), fly = flock(done(ni([...body(0), wing(1), wing(-1)])), null, mt, n, { r: 90, far: 90, cap: 60, moving: true });
  for (let i = 0; i < n; i++) { const q = .75 + r() * .45; CC.setRGB(q, q, q); sit.setColorAt(i, CC); fly.setColorAt(i, CC); } const hide = (F, i) => { M4.makeScale(1e-3, 1e-3, 1e-3).setPosition(0, -50, 0); F.setMatrixAt(i, M4); }; for (let i = 0; i < n; i++) hide(fly, i);
  systems.push({ update: (dt, t) => { const c = camera.position; for (let i = 0; i < n; i++) { const b = L[i], dx = b.x - c.x, dz = b.z - c.z, d2 = dx * dx + dz * dz; if (b.t < 0 && d2 > 8100) { if (!b.off) { b.off = 1; hide(sit, i); } continue; } b.off = 0;
      if (b.t < 0 && street && d2 < 64) { const a = Math.atan2(dz, dx) + (r() - .5) * 1.4, d = 12 + r() * 12; b.t = 0; b.ex = b.x + Math.cos(a) * d; b.ez = b.z + Math.sin(a) * d; if (W(b.ex, b.ez)) { b.ex = b.x - Math.cos(a) * d; b.ez = b.z - Math.sin(a) * d; } b.a = Math.atan2(b.ex - b.x, b.ez - b.z); b.T = 2.6 + r() * 1.4; hide(sit, i); }
      if (b.t >= 0) { b.t += dt; const u = Math.min(1, b.t / b.T), e = u * u * (3 - 2 * u), x = lerp(b.x, b.ex, e), z = lerp(b.z, b.ez, e); if (u >= 1) { b.x = b.ex; b.z = b.ez; b.t = -1; hide(fly, i); continue; } M4.compose(P3.set(x, GY(x, z) + 5.2 * Math.sin(Math.PI * Math.min(1, u * 1.04)) * (.7 + .3 * Math.sin(b.w)), z), Q.setFromEuler(E.set(-.25 + .5 * u, b.a, 0)), S3.set(b.k * 1.15, b.k * (.45 + 1.1 * Math.abs(Math.sin(t * 19 + b.w))), b.k * 1.15)); fly.setMatrixAt(i, M4); continue; }
      const pk = Math.pow(Math.max(0, Math.sin(t * 2.1 + b.w * 3)), 6); M4.compose(P3.set(b.x, GY(b.x, b.z), b.z), Q.setFromEuler(EY.set(pk * .75, b.a + .5 * Math.sin(t * .31 + b.w), 0)), S3.set(b.k, b.k, b.k)); sit.setMatrixAt(i, M4); } } }); }
let _coreMats = null;
function coreMats() { // facade materials for merged real-building meshes (vertex colours instead of instance colours)
  if (_coreMats) return _coreMats;
  const st = facadeMat({ mull: 0.7, floorH: 3.8, colW: 3.4, winW: 0.46, winH: 0.52, glass: '#2b3440', lit: 0.55, warm: '#ffd590', env: 0.8 }), gl = facadeMat({ floorH: 3.9, colW: 1.9, winW: 0.90, winH: 0.70, glass: '#3b5a78', lit: 0.32, warm: '#fff0cc', rough: 0.24, metal: 0, env: 0.42, glassy: 1 });
  st.vertexColors = true; gl.vertexColors = true; return (_coreMats = { stone: st, glass: gl });
}
function glowTex() { if (glowTex.t) return glowTex.t; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (glowTex.t = new THREE.CanvasTexture(cv)); }
function puffTex() { if (puffTex.t) return puffTex.t; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); for (let k = 0; k < 7; k++) { const a = k * 0.9, d = k ? 14 : 0, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr = k ? 30 : 40, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } return (puffTex.t = new THREE.CanvasTexture(cv)); }

// ---------- boats, smoke, clouds, drones ----------
// gondolas, sampans, punts and barges on the canals and narrow rivers of a town: some under way, more lying at the quays
function canalBoats(era, Rc, site, isWater, lines) { const G = built.geo, n0 = built.c.n, ven = n0 === 'Venice', paths = (G.rivers || []).filter(v => v.pts.length > 1 && (v.canal || v.w < 44)); if (!paths.length || built.popK < 20) return;
  const east = ['CHN', 'JPN', 'KOR', 'VNM', 'THA', 'KHM', 'LAO', 'MMR', 'IDN', 'MYS', 'BGD', 'IND', 'LKA', 'TWN'].includes(site.cc), kinds = ven ? ['gondola', 'gondola', 'gondola', 'punt'] : era >= 3 && !east ? ['tour'] : east ? ['sampan', 'sampan', 'punt'] : site.cc === 'NLD' ? ['schuit', 'punt', 'tjalk'] : ['punt', 'punt', 'punt', 'schuit', 'sloop'], len = { gondola: 11, sampan: 9, punt: 10.5, schuit: 13, tjalk: 17, sloop: 17, tour: 28 }, wide = { gondola: 1.5, sampan: 1.9, punt: 2.2, schuit: 2.7, tjalk: 4.4, sloop: 4.4, tour: 5 };
  const rn = rng(seedOf(n0) + 91), tr = paths.map(v => { const P = v.pts, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { v, P, S, L: S[S.length - 1], w: v.w }; }).filter(t => t.L > 60), at2 = (t, s, off) => { let i = 1; while (i < t.S.length - 1 && t.S[i] < s) i++; const a = t.P[i - 1], b = t.P[i], d = t.S[i] - t.S[i - 1] || 1, u = (s - t.S[i - 1]) / d, dx = (b[0] - a[0]) / d, dz = (b[1] - a[1]) / d; return [a[0] + (b[0] - a[0]) * u - dz * off, a[1] + (b[1] - a[1]) * u + dx * off, Math.atan2(dx, dz)]; };
  const br = lines.flatMap(l => (l.br || []).map(b => l.pt(b.c, 0))), ports = built.landmarks.filter(l => l.k === 'PORT'), mv = {}, st = {}; let nm = 0, ns = 0; const capM = PHONE ? 16 : 46, capS = PHONE ? 46 : 190;
  for (const t of tr) { const fit = kinds.filter(k => wide[k] < t.w * .42); if (!fit.length) continue;
    for (let s = 20 + rn() * 40; s < t.L - 14; s += 66 + rn() * 70) { const [x, z] = at2(t, s, 0); if (Math.hypot(x, z) > Rc * 1.05 || nm >= capM || [-9, -4, 0, 4, 9].some(e => { const h = at2(t, Math.max(0, Math.min(t.L, s + e)), 0); return !isWater(h[0], h[1]); })) continue; const k = fit[Math.floor(rn() * fit.length)]; (mv[k] = mv[k] || []).push({ t, s, dir: rn() < .5 ? 1 : -1, sp: k === 'tour' ? 4.2 : 1.5 + rn() * 1.2, off: (rn() - .5) * t.w * .22, ph: rn() * 6 }); nm++; }
    if (era < 3 || ven || east) for (let s = 8 + rn() * 14; s < t.L - 8; s += 13 + rn() * 24) for (const q of [-1, 1]) { if (rn() > .52 || ns >= capS) continue; const k = fit[Math.floor(rn() * fit.length)], [x0, z0, a] = at2(t, s, 0), nx = -Math.cos(a), nz = Math.sin(a); let e = 1; while (e < t.w && isWater(x0 + nx * e * q, z0 + nz * e * q)) e += .4; e -= wide[k] / 2 + .9; if (e < wide[k] * .7) continue; const x = x0 + nx * e * q, z = z0 + nz * e * q; if (Math.hypot(x, z) > Rc || br.some(p => Math.hypot(p[0] - x, p[1] - z) < 9) || ports.some(p => Math.hypot(p.x - x, p.z - z) < 40)) continue; (st[k] = st[k] || []).push([x, z, a + (rn() < .5 ? Math.PI : 0) + (rn() - .5) * .08]); ns++; } }
  for (const k in st) { const G1 = thing(k === 'tjalk' ? 'tjalkM' : k === 'sloop' ? 'sloopM' : k), m = flock(G1, lite(G1, .8), materials().v, st[k].length, { r: 130, cap: 40, cast: !PHONE }); /* sails down at the quay */ st[k].forEach(([x, z, a], i) => { M4.compose(P3.set(x, -.28, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); }); }
  for (const k in mv) { const l = mv[k], m = flock(thing(k), lite(thing(k), k === 'tour' ? 1.5 : .8), materials().v, l.length, { r: 130, cap: k === 'tour' ? 5 : 16, cast: !PHONE, moving: true }); const step = (dt, t0) => { l.forEach((a, i) => { { const h = at2(a.t, Math.max(0, Math.min(a.t.L, a.s + a.dir * (len[k] * .62 + 1.5))), a.off); if (!isWater(h[0], h[1])) { a.dir *= -1; a.stuck = (a.stuck || 0) + 1; } else a.stuck = 0; } if (a.stuck < 2) a.s += a.dir * a.sp * dt; const e = len[k] * .6; if (a.s < e || a.s > a.t.L - e) { a.dir *= -1; a.s = Math.max(e, Math.min(a.t.L - e, a.s)); } const p = at2(a.t, a.s, a.off), q = at2(a.t, a.s + a.dir * len[k] * .3, a.off), an = Math.atan2(q[0] - p[0], q[1] - p[1]); if (Math.hypot(p[0], p[1]) > Rc * 1.1) a.dir *= p[0] * (q[0] - p[0]) + p[1] * (q[1] - p[1]) > 0 ? -1 : 1; a.an = a.an == null ? an : a.an + Math.atan2(Math.sin(an - a.an), Math.cos(an - a.an)) * Math.min(1, dt * 1.6); M4.compose(P3.set(p[0], -.28 + Math.sin(t0 * 1.1 + a.ph) * .03, p[1]), Q.setFromEuler(E.set(0, a.an, Math.sin(t0 * .9 + a.ph) * .02)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); }); m.instanceMatrix.needsUpdate = true; }; step(0, 0); systems.push({ update: step }); }
  built.notes.push(ven ? 'Gondolas on the canals' : east ? 'Sampans on the canals' : 'Boats on the canals'); }
const SHIP = { sloop: 'sloop', sampan: 'sampan', tjalk: 'tjalk', punt: 'punt', sail: 'sail', junk: 'junk', dhow: 'dhow', steam: 'steamer', container: 'container', barge: 'barge', tour: 'tour', ferry: 'ferry', eferry: 'eferry', paddler: 'paddler', wheeler: 'wheeler', seawheel: 'seawheel', sferry: 'sferry', launch: 'launch', lighter: 'lighter' };
// sights at the water's edge: how much of their plot is water
const EDGE = { belem: .55, hassan2: .5, kuwait: .06, canadaplace: .8, calatravamil: .35, fishingnets: .5, zhanqiao: .82, mia: .85 };
// towns far from the sea that ocean-going ships reach all the same, up the river or across the great lakes
const DEEP = new Set(['London', 'Hamburg', 'Bremen', 'Rotterdam', 'Antwerp', 'Rouen', 'Nantes', 'Bordeaux', 'Seville', 'Szczecin', 'Königsberg', 'Portland', 'Philadelphia', 'New Orleans', 'Baton Rouge', 'Houston', 'Albany', 'Montreal', 'Quebec City', 'Detroit', 'Windsor', 'Cleveland', 'Toledo', 'Buffalo', 'Chicago', 'Milwaukee', 'Toronto', 'Hamilton', 'Duluth', 'Thunder Bay', 'Kolkata', 'Yangon', 'Bangkok', 'Phnom Penh', 'Ho Chi Minh City', 'Guangzhou', 'Wuhan', 'Nanjing', 'Shanghai', 'Ningbo', 'Fuzhou', 'Tianjin', 'Manaus', 'Iquitos', 'Belém', 'Rosario', 'Santa Fe', 'Guayaquil', 'Palembang', 'Banjarmasin', 'Basra', 'Khulna', 'Chittagong', 'Glasgow', 'Newcastle', 'Bristol', 'Hue', 'Haiphong', 'Hanoi']);
function boats(era, Rc, site, isWater, r, port) {
  // quays, moles and sights that stand in the water: [foot, ...]; how close is a place to one of them
  const hard = built.landmarks.concat(built.minor || []).filter(l => !l.span && (l.obj || l.foot)).map(l => footOf(l)).filter(f => f && [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1], [0, 0]].some(([u, v]) => isWater(f.x + u * Math.cos(f.a) + v * Math.sin(f.a), f.z - u * Math.sin(f.a) + v * Math.cos(f.a)))), near = (x, z, m) => hard.some(f => { const dx = x - f.x, dz = z - f.z, u = dx * Math.cos(f.a) - dz * Math.sin(f.a), v = dx * Math.sin(f.a) + dz * Math.cos(f.a); return Math.hypot(Math.max(f.x0 - u, 0, u - f.x1), Math.max(f.z0 - v, 0, v - f.z1)) < m; });
  const y = built.y, broad = (built.geo.rivers || []).some(v => !v.canal && v.w > 40), inland = broad && !built.geo.coastal && !DEEP.has(built.c.n), wheel = ['USA', 'CAN', 'COL'].includes(site.cc) ? 'paddler' : 'wheeler', steamY = site.cc === 'USA' ? 1815 : ['GBR', 'FRA', 'DEU', 'AUT', 'HUN', 'CAN', 'COL', 'CHE', 'NLD', 'BEL'].includes(site.cc) ? 1828 : site.reg === 'east' ? 1864 : 1846;
  const narrow = !site.water && !(built.geo.rivers || []).some(v => v.w > 58), own = site.reg === 'east' ? 'junk' : ['islam', 'south', 'africa'].includes(site.reg) && site.lat < 36 ? 'dhow' : null, kinds = inland && era <= 3 ? (y < steamY ? (own ? [own, 'sampan', own, 'punt'] : ['lighter', 'sloop', 'lighter', 'punt']) : y < 1948 ? [wheel, 'lighter', own || (y < 1890 ? 'sloop' : 'launch'), wheel, y < 1905 ? 'lighter' : 'barge'] : site.cc === 'USA' ? ['barge', 'paddler', 'tour', 'barge'] : ['tour', 'barge', y < 1970 ? 'wheeler' : 'tour']) : !site.water ? (era <= 1 ? (own ? (narrow ? ['sampan', 'punt'] : [own, 'sampan', own]) : narrow ? [site.cc === 'NLD' ? 'tjalk' : 'sloop', 'lighter', 'punt', 'punt'] : ['lighter', 'sloop', 'lighter']) : era === 2 ? ['launch', y < 1905 ? 'lighter' : 'barge', 'launch'] : era === 3 ? ['tour', 'barge'] : ['eferry', 'tour'])
    : era === 0 || y < 1820 ? ['sail'] : era === 1 ? (y < 1862 ? ['sail', 'seawheel', 'sail'] : ['sail', 'steam', 'seawheel']) : era === 2 ? (y < 1898 ? ['steam', 'sferry', 'sail', 'steam'] : ['steam', 'steam', 'sferry']) : era === 3 ? (y >= 1970 ? ['container', 'ferry', 'ferry'] : y >= 1962 ? ['steam', 'ferry', 'ferry'] : ['steam', 'sferry', 'steam']) : ['eferry', 'container'];
  if (era <= 1 && site.water && !inland) { const loc = site.reg === 'east' ? 'junk' : ['islam', 'south', 'africa'].includes(site.reg) && site.lat < 36 ? 'dhow' : null; if (loc) kinds.push(loc, loc); }
  const n = (port ? 12 : 5) + Math.round(Rc / 200), byKind = {};
  for (let i = 0; i < n; i++) { const k = kinds[i % kinds.length]; (byKind[k] = byKind[k] || []).push(i); }
  for (const k in byKind) {
    const cnt = byKind[k].length, m = flock(thing(SHIP[k]), lite(thing(SHIP[k]), ['container', 'steam', 'ferry', 'eferry'].includes(k) ? 1.9 : ['sail', 'junk', 'dhow', 'paddler', 'wheeler', 'seawheel', 'sferry'].includes(k) ? 1.1 : k === 'launch' || k === 'lighter' ? .8 : 1.5), materials().v, cnt, { r: 210, cap: 5, moving: true }), ag = [];
    const room = { container: 46, steam: 32, ferry: 26, sferry: 24, seawheel: 28, sail: 24, paddler: 26, wheeler: 26 }[k] || 16, rivs = (built.geo.rivers || []).filter(rv => rv.pts.length > 1), tall = !['launch', 'tour', 'barge', 'punt', 'sampan', 'eferry'].includes(k), low = tall ? (built.lines || []).flatMap(l => (l.br || []).map(b => l.pt(b.c, 0))).concat((built.rails || []).flatMap(q => (q.up || []).map(([p, e]) => [q.px + q.ca * (p + e) / 2, q.pz + q.sa * (p + e) / 2]))) : [], under = (x, z) => low.some(p => Math.hypot(p[0] - x, p[1] - z) < 30) || near(x, z, 4); // masts and high funnels turn back before a bridge, all of them before a quay
    for (let i = 0; i < cnt; i++) { let ok = false, cx = 0, cz = 0, ax = 1, az = 0, rad = 200, path = null;
      for (let t = 0; t < 80 && !ok; t++) {
        if (!site.water && rivs.length) { const rv = rivs[Math.floor(r() * rivs.length)], j = Math.floor(r() * (rv.pts.length - 1)), [x0, z0] = rv.pts[j]; if (Math.hypot(x0, z0) > Rc * 2) continue; path = rv.pts; cx = x0; cz = z0; ok = isWater(cx, cz) && (t > 60 || !under(cx, cz)); if (ok) ag.push({ i, path, s: j + r(), dir: r() < 0.5 ? 1 : -1, sp: 0.25 + r() * 0.3 }); continue; }
        const a = r() * 6.283, d = Rc * (0.3 + r() * 2.0); cx = Math.cos(a) * d; cz = Math.sin(a) * d; const b2 = r() * 6.283; ax = Math.cos(b2); az = Math.sin(b2); rad = 80 + r() * 380;
        ok = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1].every(f => isWater(cx + ax * rad * f, cz + az * rad * f) && !near(cx + ax * rad * f, cz + az * rad * f, t < 60 ? room : room * .5)); if (ok) ag.push({ i, cx, cz, ax, az, rad, ph: r() * 6.28, sp: (k === 'sail' ? 0.05 : 0.08) * (0.6 + r() * 0.8) * (300 / rad) }); }
    }
    const mouth = { steam: 14, paddler: 20, wheeler: 12.6, seawheel: 14.6, sferry: 12, launch: 6.8 }[k]; if (mouth) ag.forEach(a => emitters.push({ ref: a, h: a.path ? mouth * .8 : mouth, kind: 'steam', s: k === 'launch' ? .34 : k === 'sferry' ? .7 : 1 }));
    systems.push({ update: (dt, t) => { for (const a of ag) { let x, z, heading;
      if (a.path) { const j0 = Math.max(0, Math.min(a.path.length - 2, Math.floor(a.s))), q0 = a.path[j0], q1 = a.path[j0 + 1], sl = Math.max(1, Math.hypot(q1[0] - q0[0], q1[1] - q0[1])); a.cool = (a.cool || 0) - dt; if (a.cool < 0) { const h = a.path[Math.max(0, Math.min(a.path.length - 1, j0 + a.dir * Math.ceil(22 / sl)))]; if (!isWater(h[0], h[1]) || under(h[0], h[1])) { a.dir *= -1; a.cool = 5; } } a.s += a.dir * a.sp * dt * 15 / sl; if (a.s <= 0 || a.s >= a.path.length - 1.001) { a.dir *= -1; a.s = Math.max(0, Math.min(a.path.length - 1.001, a.s)); } const j = Math.floor(a.s), f = a.s - j, [x0, z0] = a.path[j], [x1, z1] = a.path[j + 1]; x = x0 + (x1 - x0) * f; z = z0 + (z1 - z0) * f; heading = Math.atan2((x1 - x0) * a.dir, (z1 - z0) * a.dir); a.x = x; a.z = z;
        M4.compose(P3.set(x, .5, z), Q.setFromEuler(E.set(0, heading, 0)), S3.set(0.8, 0.8, 0.8)); m.setMatrixAt(a.i, M4); continue; }
      const s = Math.sin(t * a.sp + a.ph); x = a.cx + a.ax * s * a.rad; z = a.cz + a.az * s * a.rad; heading = Math.atan2(a.ax, a.az) + (Math.cos(t * a.sp + a.ph) < 0 ? Math.PI : 0);
      a.x = x; a.z = z; if (!built.isWater(x, z)) { continue; } M4.compose(P3.set(x, .5 + Math.sin(t * 1.3 + a.ph) * 0.16, z), Q.setFromEuler(E.set(0, heading, Math.sin(t + a.ph) * 0.02)), S3.set(1, 1, 1)); m.setMatrixAt(a.i, M4); }
      for (let i = 0; i < cnt; i++) if (!ag.find(a => a.i === i)) { M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; } });
  }
  if (inland && era <= 3 && y < 1948) { built.notes.push(y < steamY ? 'Barges and sailing boats on the river' : 'Paddle steamers and barges on the river'); return; }
  if (!site.water) { built.notes.push(era <= 1 ? 'River barges' : era === 2 ? 'Steam launches and river barges' : era === 3 ? 'River barges and tour boats' : 'Electric river boats (projected)'); return; }
  built.notes.push(era === 0 || built.y < 1820 ? 'Sailing ships in the harbour' : era === 1 ? 'Sail and the first steamships' : era === 2 ? 'Steamships and ferries' : era === 3 ? (built.y >= 1970 ? 'Container ships and ferries' : 'Cargo steamers and ferries') : 'Electric ferries (projected)');
}
let emitters = [];
// smoke that leaves the chimney thick and small, widens, thins out and is gone: hearths blue-grey and light, steam engines white, ships and works dark with coal
function smoke() {
  const N = PHONE ? 420 : 1500, pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 4), siz = new Float32Array(N), life = new Float32Array(N), src = new Int16Array(N).fill(-1), kd = new Uint8Array(N), rn = new Float32Array(N), sc = new Float32Array(N).fill(1), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('aK', new THREE.BufferAttribute(siz, 1));
  const mat = new THREE.PointsMaterial({ size: 64, map: puffTex(), vertexColors: true, transparent: true, depthWrite: false }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aK;\nvoid main() {').replace('gl_PointSize = size;', 'gl_PointSize = size * aK;'); };
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; root.add(pts);
  // kind: [puffs a second, seconds in the air, how fast it climbs, width at the start, at the end, thickness, colour]
  const e = built.era, KD = [[2, 6.5, 4.2, .08, .50, .46, e <= 1 ? '#a3a5a8' : '#a8a8a8'], [6, 5.5, 5.5, .12, .62, .62, '#e4e3df'], [5, 7, 4.6, .12, .80, .55, e <= 2 ? '#7a756f' : '#a9a8a6'], [7, 9, 7.5, .22, 1.35, e <= 2 ? .60 : .42, e <= 1 ? '#8a8680' : e === 2 ? '#7d7872' : '#eceded']].map(q => [...q.slice(0, 6), new THREE.Color(q[6])]);
  let k = 0, acc = 0, fresh = true, tot = 0, span = 1, m = -1, cum = [];
  const step = dt => {
    const em = emitters; if (!em.length) { pts.visible = false; return; } pts.visible = true;
    if (em.length !== m) { m = em.length; tot = 0; cum = em.map(q => { q.kn = q.small ? 0 : q.kind === 'steam' ? 2 : q.ref ? 1 : 3; return (tot += KD[q.kn][0]); }); span = Math.min(1, N / (tot * 7.2)); }
    acc += dt * Math.min(tot, N / 5.2);
    while (acc > 1) { acc--; const u = Math.random() * tot; let lo = 0, hi = m - 1; while (lo < hi) { const h = (lo + hi) >> 1; if (cum[h] < u) lo = h + 1; else hi = h; } const q = em[lo], x = q.ref ? q.ref.x : q.x, z = q.ref ? q.ref.z : q.z; if (x == null) continue;
      pos[k * 3] = x + (Math.random() - .5) * .8; pos[k * 3 + 1] = q.h + (q.ref && q.ref.y || 0); sc[k] = q.s || 1; pos[k * 3 + 2] = z + (Math.random() - .5) * .8; life[k] = 0; src[k] = 1; kd[k] = q.kn; rn[k] = Math.random(); k = (k + 1) % N; }
    const nt = 1 - U.uNight.value * .80; for (let i = 0; i < N; i++) { if (src[i] < 0) continue; const q = KD[kd[i]], T = q[1] * (.8 + .4 * rn[i]) * Math.max(.55, span); life[i] += dt; const u = life[i] / T; if (u >= 1) { src[i] = -1; pos[i * 3 + 1] = -999; siz[i] = 0; continue; }
      pos[i * 3] += dt * (2.6 + 7 * u + 1.6 * (rn[i] - .5)); pos[i * 3 + 1] += dt * q[2] * (1.25 - .7 * u); pos[i * 3 + 2] += dt * (1.1 + 2.6 * u + 1.8 * (((rn[i] * 7) % 1) - .5));
      siz[i] = (q[3] + (q[4] - q[3]) * Math.pow(u, .72)) * (.85 + .3 * rn[i]) * sc[i]; const a = q[5] * Math.min(1, u * 14) * Math.pow(1 - u, 1.35), sh = (.90 + .2 * rn[i]) * nt; col[i * 4] = q[6].r * sh; col[i * 4 + 1] = q[6].g * sh; col[i * 4 + 2] = q[6].b * sh; col[i * 4 + 3] = a; }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.aK.needsUpdate = true;
  };
  systems.push({ update: dt => { if (fresh) { fresh = false; for (let i = 0; i < 30; i++) step(.28); } step(dt); } });
}
function drones(Rc, r) {
  const n = 40, m = new THREE.InstancedMesh(merge([box(1.6, 0.4, 1.6, '#e8e8e8'), box(3, 0.1, 0.3, '#333333', 0, 0.4), box(0.3, 0.1, 3, '#333333', 0, 0.4)]), materials().v, n), ag = [];
  for (let i = 0; i < n; i++) ag.push({ a: r() * 6.28, d: Rc * (0.2 + r() * 0.8), h: 60 + r() * 120, sp: 0.05 + r() * 0.12 });
  root.add(m);
  systems.push({ update: (dt, t) => { ag.forEach((a, i) => { const ang = a.a + t * a.sp; M4.compose(P3.set(Math.cos(ang) * a.d, a.h + Math.sin(t + i) * 4, Math.sin(ang) * a.d), Q.identity(), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); }); m.instanceMatrix.needsUpdate = true; } });
}

// ===================== LANDMARKS =====================
function landmarkKit(era, site, c, y, r) {
  const stone = site.reg === 'med' || site.reg === 'islam' ? '#e6d6b4' : '#d2c7b2', K = {}, mk = (parts, shiny) => { const g = new THREE.Mesh(merge(parts), shiny ? materials().vShiny : materials().v); g.castShadow = g.receiveShadow = true; return g; };
  const grp = (x, z, ...objs) => { const gg = new THREE.Group(); gg.position.set(x, 0, z); objs.forEach(o => o && gg.add(o)); return gg; };
  const flagCol = (() => { const si = snapIndex(y), p = polAt(si, c.h); return p >= 0 ? pcolor(p) : '#888888'; })();
  const flagTop = (x, h, z, k = 1) => { const pole = mk([cyl(0.16, 0.2, 9 * k, '#d8d8d8', x, h - 9 * k, z, 6)]), f = new THREE.Mesh(new THREE.PlaneGeometry(6.4 * k, 4 * k, 10, 1), materials().flag || (materials().flag = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 })).clone()); f.material = new THREE.MeshStandardMaterial({ color: flagCol, side: THREE.DoubleSide, roughness: 0.85 });
    f.castShadow = true; f.position.set(x + 3.3 * k, h - 2.2 * k, z); const p0 = f.geometry.attributes.position.array.slice(); let tick = 0; systems.push({ update: (dt, t) => { if (++tick % 2) return; const a = f.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const px = p0[i * 3], u = (px / k + 3.2) / 6.4; a.array[i * 3 + 2] = Math.sin(px / k * 1.1 - t * 5) * 0.62 * k * u; a.array[i * 3 + 1] = p0[i * 3 + 1] - u * u * .5 * k; } a.needsUpdate = true; f.geometry.computeVertexNormals(); } }); const gg = new THREE.Group(); gg.add(pole, f); return gg; };
  const WM = () => { const M = materials(); return M.wonder || (M.wonder = snowy(wonderMat(null, { u: { uWNight: U.uNight, uWT: U.uTime, uSnow: U.uSnow }, envMapIntensity: .5, extra: '{ float rg = diffuseColor.g / max(diffuseColor.r, .001), kq = smoothstep(.12, .20, rg) * (1. - smoothstep(.40, .55, rg)) * smoothstep(.08, .16, diffuseColor.r); diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.36, .50, .14)) * vec3(1.42, .98, .76), .46 * kq); } /* tiles and bricks weather: less glowing than fresh paint */ diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .85, .92), uSnow * smoothstep(.3, .75, normalize(vWn).y) * smoothstep(.2, .42, texture2D(uNzW, vWl.xz * .03).g) * (wetS ? .25 : .92));' }))); }, seedL = seedOf(c.n), qk = { era, y, reg: site.reg, faith: site.faith, cc: c.c, n: c.n, lat: site.lat };
  const solid = o => { const m = new THREE.Mesh(o.geo, WM()); m.castShadow = m.receiveShadow = true; m.userData.keepGeo = true; return m; };
  // a district's building, fitted to its plot; chimney mouths and flagstaffs come with the model
  const model = (kind, x, z, rad, seed = seedL) => { const ch = choose(kind, { ...qk, seed, tv: built && built.tv }), o = ch && cityModel(ch[0], ch[1]); if (!o) return null; const m = solid(o), k = Math.min(1.15, 1.8 * rad / o.w); m.scale.setScalar(k); m.position.y = .15; const g = grp(x, z, m, ...o.flag.map(([fx, fy, fz]) => flagTop(fx * k, fy * k, fz * k, Math.max(.7, k)))); g.userData.emit = o.emit.map(e => [e[0] * k, e[1] * k, e[2] * k]); g.userData.h = o.h * k; g.userData.name = ch[0]; return g; };
  const beacon = (g, l, size, col, fn) => { const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3)), new THREE.PointsMaterial({ size, map: glowTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); systems.push({ update: (dt, t) => { pts.material.opacity = fn(t); } }); g.add(pts); };
  for (const k of ['GOV', 'HALL', 'FAITH', 'CULTURE', 'CAMPUS', 'INDUSTRY', 'MOTOR', 'RAIL', 'ENERGY', 'MIL', 'PHARMA', 'TECH', 'MINING']) K[k] = (x, z, rad) => { const g = model(k, x, z, rad); if (!g) return null;
    if (k === 'INDUSTRY') built.notes.push(era === 0 || era === 1 && !steamMills(built.c.c, built.y) ? 'Water mills and workshops' : era === 1 ? 'Coal smoke from the mills' : g.userData.name === 'steelworks' ? 'Steelworks: blast furnaces and factory smokestacks' : era === 3 ? 'Industrial plant' : 'Solar-roofed clean factories (projected)');
    if (k === 'MOTOR') built.notes.push('Car factory with finished cars in the yard and a test track');
    if (k === 'ENERGY') built.notes.push({ solarFarm: 'Solar farm (projected)', gasworks: 'Gasworks with its gasholders', oilField: 'Oil field and storage tanks', powerPlant: 'Power station with cooling towers' }[g.userData.name]);
    if (k === 'TECH' && era >= 3) built.notes.push('Tech campus'); return g; };
  K.hall = K.HALL; K.GREATHALL = (x, z, rad) => model('GREATHALL', x, z, rad); K.PARISH = (x, z, n) => model('PARISH', x, z, 17, seedL + n * 7);
  K.ENT = (x, z, rad) => { const g = model('ENT', x, z, rad); if (g && y >= 1955) { const l = [], k = g.userData.h / 34; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; l.push(Math.cos(a) * 49 * k, 30 * k, Math.sin(a) * 36 * k); } beacon(g, l, 34, '#f4f8ff', () => U.uNight.value); built.notes.push('Stadium (floodlit at night)'); } return g; };
  K.MEDIA = (x, z, rad) => { const g = model('MEDIA', x, z, rad); if (g && y >= 1922) beacon(g, [0, g.userData.h, 0], 26, '#ff3030', t => (Math.sin(t * 3) > 0 ? 1 : .15) * (.4 + U.uNight.value * .6)); return g; };
  // --- walls ---
  K.walls = (root, rad, inside, isWater, theta, line) => { // stretches of wall between round towers, with gates where the roads leave
    const n = 64, W = [], Tw = [], Gt = [], roof = site.reg === 'med' || site.reg === 'islam' ? null : PAL.roof[site.reg][0], cl = site.reg === 'islam' || site.reg === 'med' ? '#c7ab7c' : site.reg === 'east' ? '#8f8a80' : site.reg === 'south' ? '#b0744f' : '#ab9c7e';
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + theta, a2 = (k + 1) / n * Math.PI * 2 + theta, x1 = Math.cos(a) * rad, z1 = Math.sin(a) * rad, x2 = Math.cos(a2) * rad, z2 = Math.sin(a2) * rad; if (isWater(x1, z1) || isWater(x2, z2)) continue; const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, len = Math.hypot(x2 - x1, z2 - z1), ry = -Math.atan2(z2 - z1, x2 - x1) + Math.PI, gate = k % 16 === 0, m = Math.max(1, Math.round(len / 12));
      if (gate) Gt.push([mx, mz, ry]); for (let q = 0; q < m; q++) { const u = (q + .5) / m; if (gate && Math.abs(u - .5) * len < 9) continue; W.push([x1 + (x2 - x1) * u, z1 + (z2 - z1) * u, ry, len / m / 12]); } if (k % 4 === 0) Tw.push([x1, z1, ry]); }
    const put = (name, l, o) => { if (!l.length) return; const g = cityModel(name, o), m = new THREE.InstancedMesh(g.geo, WM(), l.length); m.userData.keepGeo = true; l.forEach(([x, z, ry, sx = 1, sz = 1], i) => { M4.compose(P3.set(x, 0, z), Q.setFromEuler(E.set(0, ry, 0)), S3.set(sx, 1, name.endsWith('CN') ? Math.min(1, sz) : sz)); m.setMatrixAt(i, M4); }); m.castShadow = m.receiveShadow = true; root.add(m); };
    if (line) { W.length = Tw.length = Gt.length = 0; W.push(...line[0]); Tw.push(...(line[1] || [])); } const CN = ['CHN', 'KOR', 'PRK', 'VNM', 'MNG', 'TWN'].includes(c.c) ? 'CN' : ''; put('townWall' + CN, W, { c: cl }); put('wallTower' + CN, Tw, { c: cl, roof, cc: c.c }); put('wallGate' + CN, Gt, { c: cl, roof, cc: c.c }); };
  // the wall of a town on its real line: pieces of twelve paces, towers or bastions, a gate where a road left the town
  K.wallLine = (root, l, isWater, HL, built) => { const CN = l.st === 1 && ['CHN', 'KOR', 'PRK', 'MNG', 'TWN'].includes(c.c) ? 'CN' : '', st = l.st, P = l.pts, n = P.length, V = l.vs; let cx = 0, cz = 0; for (const v of V) { cx += v[0] / V.length; cz += v[1] / V.length; } if (!l.closed) { cx *= .6; cz *= .6; }
    const roof = site.reg === 'med' || site.reg === 'islam' || site.reg === 'south' ? null : PAL.roof[site.reg][0], cl = l.col || (CN ? undefined : st === 3 ? '#cdbb98' : st === 2 ? (site.reg === 'med' || site.reg === 'latam' || site.reg === 'south' || c.c === 'MLT' ? '#c9ad7e' : '#a9795a') : site.reg === 'islam' || site.reg === 'med' ? '#c7ab7c' : site.reg === 'south' ? '#b0744f' : '#ab9c7e');
    const D = [0]; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = D[n - 1], at = d => { d = l.closed ? ((d % L) + L) % L : Math.max(0, Math.min(L, d)); let i = 1; while (i < n - 1 && D[i] < d) i++; const u = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]; };
    const near = (x, z) => { let b = 0, bd = 1e9; for (let i = 1; i < n; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], vx = bx - ax, vz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))), d = Math.hypot(ax + vx * u - x, az + vz * u - z); if (d < bd) { bd = d; b = D[i - 1] + (D[i] - D[i - 1]) * u; } } return b; };
    const face = (d, e = 7) => { const [x, z] = at(d), a = at(d - e), b = at(d + e), tx = b[0] - a[0], tz = b[1] - a[1], q = Math.hypot(tx, tz) || 1; let nx = -tz / q, nz = tx / q; if (nx * (x - cx) + nz * (z - cz) < 0) { nx = -nx; nz = -nz; } return [x, z, Math.atan2(nx, nz)]; }, apart = (a, b) => { const d = Math.abs(a - b); return l.closed ? Math.min(d, L - d) : d; };
    const ways = (built.geo.ways || []).filter(w => w.pts), gates = [], posts = [], gw = CN ? 17 : st === 2 ? 8.5 : st === 3 ? 12.5 : st === 4 ? 12 : 11, far = (d, list, m) => list.every(q => apart(d, q) > m), ok = (x, z, m) => !isWater(x, z) && !(built.onRail && built.onRail(x, z, 7 + m)) && !built.landmarks.some(q => { if (q.k === 'PORT') return false; const f = footOf(q); if (!f) return Math.hypot(q.x - x, q.z - z) < 16; const ca = Math.cos(f.a), sa = Math.sin(f.a), dx = x - f.x, dz = z - f.z, u = dx * ca - dz * sa, v = dx * sa + dz * ca; return u > f.x0 - m && u < f.x1 + m && v > f.z0 - m && v < f.z1 + m; });
    for (const g of st === 2 ? l.gs : V.filter(v => v[2] !== 0)) { const d = near(g[0], g[1]); if (far(d, gates, CN ? 60 : st === 2 ? 70 : 44) && ok(...at(d), 6)) gates.push(d); }
    for (const w of ways) for (let i = 0; i + 1 < w.pts.length; i++) { const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1]; for (let j = 1; j < n; j++) { const [px, pz] = P[j - 1], [qx, qz] = P[j], den = (bx - ax) * (qz - pz) - (bz - az) * (qx - px); if (Math.abs(den) < 1e-6) continue; const t = ((px - ax) * (qz - pz) - (pz - az) * (qx - px)) / den, u = ((px - ax) * (bz - az) - (pz - az) * (bx - ax)) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue; const d = D[j - 1] + (D[j] - D[j - 1]) * u; if (far(d, gates, CN ? 60 : st === 2 ? 60 : 40) && ok(...at(d), 6)) gates.push(d); } } // every high road has its gate
    if (st === 2) { for (const v of V) { const d = near(v[0], v[1]); if (far(d, posts, 58) && far(d, gates, 27) && ok(...at(d), 10)) posts.push(d); } const s = posts.slice().sort((a, b) => a - b); for (let i = 0; i + 1 < s.length; i++) { const g = s[i + 1] - s[i]; if (g > 170) for (let k = 1, m = Math.round(g / 110); k < m; k++) { const d = s[i] + g * k / m; if (far(d, gates, 27) && ok(...at(d), 10)) posts.push(d); } } }
    else if (st !== 3) { for (const v of V) if (v[2] === 0) { const d = near(v[0], v[1]); if (far(d, posts, 14) && far(d, gates, gw + 8) && ok(...at(d), 2)) posts.push(d); } const gap = CN ? 74 : 58; for (let d = gap / 2; d < L; d += gap) if (far(d, posts, gap * .55) && far(d, gates, gw + 16) && ok(...at(d), 2)) posts.push(d); }
    const W = [], Tw = [], Gt = [], step = 12, m = Math.max(1, Math.round(L / step)); for (let i = 0; i < m; i++) { const d = (i + .5) / m * L; if (!far(d, gates, gw + 1)) continue; const f = face(d, 5.5); if (!ok(f[0], f[1], 2)) continue; if (st === 2 && isWater(f[0] + Math.sin(f[2]) * 8, f[1] + Math.cos(f[2]) * 8)) { W.push([...f, L / m / 12, .62]); continue; } W.push([...f, L / m / 12, 1]); }
    for (const d of posts) { const f = face(d, st === 2 ? 16 : 9); if (st === 2 && [12, 24].some(q => isWater(f[0] + Math.sin(f[2]) * q, f[1] + Math.cos(f[2]) * q))) continue; Tw.push([...f, 1, 1]); } for (const d of gates) Gt.push([...face(d, 9), 1, 1]);
    const lift = (x, z, r2) => { if (!HL) return [0, 0]; let a = 1e9, b = 0; for (const [u, v] of [[0, 0], [r2, 0], [-r2, 0], [0, r2], [0, -r2]]) { const h = HL.h(x + u, z + v); a = Math.min(a, h); b = Math.max(b, h); } return [a, b - a]; };
    const put = (name, q, o, r2) => { if (!q.length) return; const g = cityModel(name, o), im = new THREE.InstancedMesh(g.geo, WM(), q.length); im.userData.keepGeo = true; q.forEach(([x, z, ry, sx, sz], i) => { const [y, dy] = lift(x, z, r2); M4.compose(P3.set(x, y - (y > .5 ? 1.2 : 0), z), Q.setFromEuler(E.set(0, ry, 0)), S3.set(sx * 1.012, Math.min(2.2, 1 + Math.max(0, dy - 1) / 11), sz)); im.setMatrixAt(i, M4); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; root.add(im); };
    const o = { ...(cl ? { c: cl } : {}), ...(l.wet ? { wet: 1 } : {}) }, [a, b, g] = CN ? ['townWallCN', 'wallTowerCN', 'wallGateCN'] : [, ['townWall', 'wallTower', 'wallGate'], ['rampart', 'bastion', 'cityPortal'], ['exciseWall', null, 'tollGate'], ['mudWall', 'mudTower', 'mudGate']][st];
    put(a, W, o, 6); if (b) put(b, Tw, { ...o, ...(st === 1 && !CN ? { roof } : {}), ...(CN ? { cc: c.c } : {}) }, 5); put(g, Gt, { ...o, ...(st === 1 && !CN ? { roof } : {}), ...(CN ? { cc: c.c } : {}) }, 9); built.wallN = (built.wallN || 0) + W.length + Tw.length + Gt.length; };
  // --- port: quays with their warehouses and cranes, the pier running out into the water ---
  K.port = (root, Rc, built, systems, reserve, isWater, r) => { const spots = [];
    const Pp = PLACES[built.c.n] && PLACES[built.c.n].PORT, at0 = Pp && era <= 2 && built.geo.ll ? built.geo.ll(Pp[0], Pp[1]) : null, boxes = built.y >= 1970 && built.c.n !== 'Venice', dMin = built.y >= 1970 ? .55 : .15, most = built.y >= 1970 ? (built.c.n === 'Venice' ? 2 : built.popK > 3000 || ['Rotterdam', 'Antwerp', 'Hamburg', 'Singapore', 'Busan', 'Valencia', 'Oakland', 'Long Beach', 'Colombo', 'Tangier', 'Durban'].includes(built.c.n) ? 5 : 3) : 6; // the container port lies outside the old town, all in one place
    const wideOpen = (x, z, dx, dz) => [24, 44, 64, 84, 104, 126].every(q => isWater(x + dx * q, z + dz * q)) && [-1, 1].every(s => isWater(x + dx * 60 + s * dz * 44, z + dz * 60 - s * dx * 44));
    const over9 = (x, z, ax, az) => { const D9 = Math.hypot(x - ax, z - az); let run = 0; for (let q = 8; q < D9 - 6; q += 8) { if (isWater(ax + (x - ax) * q / D9, az + (z - az) * q / D9)) { run += 8; if (run >= 48) return true; } else run = 0; } return false; }; // open water between two places
    for (let k = 0; k < 1500 && spots.length < most; k++) { const near = built.y >= 1970 && spots.length ? spots[0] : at0 && k < 400 ? at0 : null, a = r() * 6.283, d = near ? (near === at0 ? 130 : 330) * Math.sqrt(r()) : Rc * (dMin + r() * 1.0), x = Math.cos(a) * d + (near ? near[0] : 0), z = Math.sin(a) * d + (near ? near[1] : 0); if (near && near !== at0 && Math.hypot(x, z) < Rc * .5) continue; if (isWater(x, z) || (k < 1000 && !built.geo.inUrban(x, z) && Math.hypot(x, z) > Rc * .9)) continue; if (k < 1200 && over9(x, z, 0, 0) && (!at0 || near !== at0 || over9(x, z, at0[0], at0[1]))) continue; /* the quays lie on the town's own shore, not on an island out in the bay */
      for (let q = 0; q < 8; q++) { const dx = Math.cos(q * 0.785), dz = Math.sin(q * 0.785); if (k < 1000 && !(at0 && k < 400) && dx * x + dz * z < 0) continue; if (boxes && k < 900 && !wideOpen(x, z, dx, dz)) continue; if ([14, 22, 30, 38].every(e => isWater(x + dx * e, z + dz * e)) && [-1, 1].every(s => isWater(x + dx * 20 + s * dz * 11, z + dz * 20 - s * dx * 11)) && !isWater(x - dx * 25, z - dz * 25)) { // across the water, not along a canal
        if (spots.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > 110)) spots.push([x, z, dx, dz]); break; } } }
    const sr = built.site.reg, cc9 = built.c.c, st9 = era > 2 ? null : cc9 === 'JPN' ? 'jpn' : ['IDN', 'MYS', 'SGP', 'THA', 'KHM', 'VNM', 'MMR', 'BRN', 'PNG', 'FJI'].includes(cc9) ? 'sea' : (sr === 'na' && (built.y < 1830 || built.popK < 25)) || ['NOR', 'FIN', 'ISL', 'GRL', 'FRO'].includes(cc9) ? 'wood' : ['med', 'latam', 'islam', 'south', 'east', 'africa', 'ortho'].includes(sr) ? sr : null, qo = { era: Math.min(3, era), y: built.y >= 1970 && boxes ? 1990 : 1950, ...(st9 ? { st: st9 } : {}) }, long = cityModel('quay', qo), short = cityModel('quay', { ...qo, y: 1950, short: 1 }); let cr = 0; if (!long) return;
    for (const [sx, sz, dx, dz] of spots) { let e = 0; while (e < 30 && !isWater(sx + dx * e, sz + dz * e)) e += 2; const far = isWater(sx + dx * (e + 88), sz + dz * (e + 88)), o = (boxes ? wideOpen(sx + dx * e, sz + dz * e, dx, dz) : built.c.n !== 'Venice' && [20, 40, 60, 80, 100, 120].every(q => isWater(sx + dx * (e + q), sz + dz * (e + q)))) ? long : short, g = grp(sx + dx * (e - 1), sz + dz * (e - 1), solid(o)); g.rotation.y = Math.atan2(dx, dz); g.scale.setScalar(era >= 3 && !far ? .62 : .92); root.add(g); (built.quayP = built.quayP || []).push([sx + dx * (e - 1), sz + dz * (e - 1), dx, dz, 33.5 * g.scale.x]); reserve(sx - dx * 14, sz - dz * 14, 40); if (o === long && boxes) cr++; if (!built.landmarks.some(l => l.k === 'PORT')) built.landmarks.push({ k: 'PORT', x: sx, z: sz }); }
    built.quays = spots; if (spots.length) built.notes.push(cr ? 'Container port with gantry cranes' : era >= 3 ? 'Quays and harbour sheds' : 'Harbour piers and warehouses'); };
  // --- airport ---
  K.airport = (root, Rc, built, systems, reserve, isWater, r) => {
    let ax = 0, az = 0, ok = false; for (let k = 0; k < 40 && !ok; k++) { const a = r() * Math.PI * 2, d = Rc * (1.4 + r() * 0.5); ax = Math.cos(a) * d; az = Math.sin(a) * d; ok = !isWater(ax, az) && !isWater(ax + 300, az) && !isWater(ax - 300, az); }
    if (!ok) return; const len = era <= 2 ? 300 : 700, wide = era <= 2 ? 18 : 40, ang = 0.3;
    const g = new THREE.Group(); g.position.set(ax, 0, az); g.rotation.y = ang;
    const rw = new THREE.Mesh(new THREE.BoxGeometry(len, 0.4, wide), era <= 2 ? materials().plate.clone() : new THREE.MeshStandardMaterial({ color: '#35383c', roughness: .95 })); if (era <= 2) rw.material.color.set('#7f9460'); rw.position.y = 0.3; rw.receiveShadow = true; g.add(rw);
    if (era >= 3) { const stripes = []; for (let k = -len / 2 + 50; k < len / 2 - 50; k += 30) stripes.push(box(14, 0.1, .9, '#f2f2f2', k, 0.48, 0)); for (const e of [-1, 1]) { for (let k = 0; k < 8; k++) stripes.push(box(22, .1, 2, '#f2f2f2', e * (len / 2 - 18), .48, (k - 3.5) * 4.2)); for (const q of [-1, 1]) stripes.push(box(12, .1, 5, '#f2f2f2', e * (len / 2 - 90), .48, q * 9)); } for (const q of [-1, 1]) stripes.push(box(len, .1, .7, '#f2f2f2', 0, .48, q * (wide / 2 - 2))); stripes.push(box(len * .8, .3, 14, '#4a4d50', 0, .2, wide / 2 + 17), box(len * .8, .1, .5, '#e0b13a', 0, .46, wide / 2 + 17)); for (const x of [-len * .36, 0, len * .36]) stripes.push(box(14, .3, 22, '#4a4d50', x, .2, wide / 2 + 6)); g.add(mk(stripes));
      const ed = []; for (let k = -len / 2; k <= len / 2; k += 25) ed.push(k, 1, -wide / 2, k, 1, wide / 2); beacon(g, ed, 9, '#fff2c8', () => U.uNight.value); }
    { const tm = solid(cityModel('airfield', { era })); tm.position.set(era === 3 ? 0 : 30, .1, wide / 2 + (era === 3 ? 72 : era === 2 ? 34 : 44)); tm.rotation.y = Math.PI; g.add(tm); }
    const pn = era <= 2 ? (built.y < 1932 ? 'biplane' : 'airliner') : era === 3 ? (built.y < 1960 ? 'airliner' : 'jet') : 'evtol', plane = thing(pn);
    { const pk = era <= 2 ? [[-44, wide / 2 + 14, 2.4], [-26, wide / 2 + 13, 2.6], [6, wide / 2 + 15, 3.4]] : era === 3 ? [[-32, wide / 2 + 38, 0], [0, wide / 2 + 38, 0], [32, wide / 2 + 38, 0], [-96, wide / 2 + 40, .8], [100, wide / 2 + 42, -.7]] : [[6, wide / 2 + 36, 0], [30, wide / 2 + 36, 0], [54, wide / 2 + 36, 0]], k = pn === 'jet' ? .72 : 1, lod = new THREE.LOD(); for (const [G1, d] of [[plane, 0], [lite(plane, pn === 'jet' ? 1.7 : 1), PHONE ? 160 : 380]]) { const im = new THREE.InstancedMesh(G1, materials().vShiny, pk.length); pk.forEach(([x, z, a], i) => { M4.compose(P3.set(x, .5, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(k, k, k)); im.setMatrixAt(i, M4); }); im.castShadow = true; im.userData.keepGeo = true; lod.addLevel(im, d); } g.add(lod); }
    root.add(g); reserve(ax, az, len / 2 + 40); built.landmarks.push({ k: 'AERO', x: ax, z: az });
    const n = era === 4 ? 10 : era === 3 ? 3 : 2, m = flock(plane, lite(plane, pn === 'jet' ? 1.7 : 1), materials().vShiny, n, { r: 300, cap: 3, moving: true });
    const ca = Math.cos(-ang), sa = Math.sin(-ang), W = (u, h, v) => [ax + u * ca - v * sa, h, az + u * sa + v * ca];
    systems.push({ update: (dt, t) => { for (let i = 0; i < n; i++) { const T = (t * 0.035 + i / n) % 1; let u, h, v, yaw = 0, pitch = 0;
      if (era === 4) { const a = T * Math.PI * 2; u = Math.cos(a) * Rc * 0.8 - ax * 0 ; [u, h, v] = [Math.cos(a + i) * Rc * (0.4 + i * 0.05) - ax, 90 + 20 * Math.sin(t + i), Math.sin(a + i) * Rc * 0.5 - az]; const p = [ax + u, h, az + v]; M4.compose(P3.set(...p), Q.identity(), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); continue; }
      if (T < 0.25) { const s = T / 0.25; u = -len / 2 + s * s * len; h = s > 0.6 ? (s - 0.6) * 60 : 0; pitch = s > 0.6 ? -0.2 : 0; }
      else if (T < 0.75) { const s = (T - 0.25) / 0.5, a = s * Math.PI * 2; u = len / 2 + Math.sin(a) * 900 + s * 0; v = (1 - Math.cos(a)) * 700; h = 24 + Math.sin(s * Math.PI) * 260; yaw = -a; }
      else { const s = (T - 0.75) / 0.25; u = len / 2 + 200 - s * (len + 200) * 0.9; h = Math.max(0, (1 - s) * 60 - 4); pitch = h > 1 ? 0.12 : 0; v = 0; yaw = Math.PI; }
      v = v || 0; const [px, py, pz] = W(u, h + 0.5, v); M4.compose(P3.set(px, py, pz), Q.setFromEuler(E.set(pitch, ang + Math.PI / 2 + yaw, 0, 'YXZ')), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; } });
    const ap = era <= 3 && typeof airportAt === 'function' && built.c ? airportAt(built.c.n, built.y) : null, apn = ap && ap.name ? ` — ${ap.name}` : ''; // the real airport of that year
    built.notes.push(era <= 2 ? 'Early airfield with propeller planes' + apn : era === 3 ? 'Airport with jet airliners' + apn : 'Vertiport with electric air taxis (projected)');
  };
  // --- railway & trains: one track for each real line out of the city, laid toward the place it goes ---
  K.railway = (root, Rc, built, systems, isWater, reserve, lines, taken = []) => {
    lines = lines && lines.length ? lines : [{ ang: built.theta + Math.PI / 2 + 0.35 }]; const walled = (built.geo.wallSets || []).filter(l => l.closed).map(l => l.vs); // the railway keeps outside the walls where it can
    const a0 = lines[0].ang, L = Math.max(1500, Rc * 3), off = Rc * [.18, -.18, .27, -.27, .36, -.36, .46, -.46, .56, -.56, ...(walled.length ? [.68, -.68, .8, -.8, .92, -.92] : [])].map((f, i) => { const X = -Math.sin(a0) * f * Rc, Z = Math.cos(a0) * f * Rc; let c = i * 3 + (isWater(X, Z) ? 40 : 0); for (const l of lines) for (let s = lines.length === 1 ? -Rc * 1.1 : 0; s < Rc * 1.2; s += 14) { const px = X + Math.cos(l.ang) * s, pz = Z + Math.sin(l.ang) * s; for (const [qx, qz, qr] of taken) if (Math.hypot(px - qx, pz - qz) < qr * .95 + 5) c += 3; for (const w of walled) { let k = false; for (let i = 0, j = w.length - 1; i < w.length; j = i++) if ((w[i][1] > pz) !== (w[j][1] > pz) && px < (w[j][0] - w[i][0]) * (pz - w[i][1]) / (w[j][1] - w[i][1]) + w[i][0]) k = !k; if (k) c += 2; } } return [c, f]; }).sort((p, q) => p[0] - q[0])[0][1], elevated = era === 4 ? 9 : 0;
    const sx = -Math.sin(a0) * off, sz = Math.cos(a0) * off; built.railEl = elevated; built.rail = { px: sx, pz: sz, ca: Math.cos(a0), sa: Math.sin(a0) }; const ford = noBridge(built.c.n, built.y) ? 50 : 230, reach = (ca, sa) => { let wet = 0; for (let s = 0; s < L; s += 20) { if (isWater(sx + ca * s, sz + sa * s)) { wet += 20; if (wet > ford || strait(sx + ca * s, sz + sa * s, wet)) return s - wet < 230 ? 0 : s - wet - 40; /* room for a train at least */ } else wet = 0; } return L; }; // over a river or an inlet on a bridge, but not out to sea
    built.rails = lines.map(l => { const ca = Math.cos(l.ang), sa = Math.sin(l.ang); return { px: sx, pz: sz, ca, sa, ray: lines.length > 1, e1: reach(ca, sa), e0: lines.length > 1 ? 0 : reach(-ca, -sa) }; });
    // the line climbs to its bridges and runs down behind them: height of every track along its way
    const ONE = u => u <= 0 ? 1 : u >= 1 ? 0 : .5 + .5 * Math.cos(Math.PI * u);
    for (const q of built.rails) { const W = []; let a = null; for (let s = -q.e0; s <= q.e1 + 5; s += 5) { const w = s <= q.e1 && isWater(sx + q.ca * s, sz + q.sa * s); if (w && a == null) a = s; else if (!w && a != null) { const p = W[W.length - 1]; if (p && a - p[1] < 50) p[1] = s; else W.push([a - 4, s]); a = null; } }
      q.up = elevated ? [] : W.filter(w => w[1] < -74 || w[0] > 74).map(([p, e]) => { const inn = Math.min(96, (p > 0 ? p : -e) - 62), H = Math.max(.5, Math.min(4.8, inn * .062)), out = Math.max(24, H * 20); return p > 0 ? [p, e, H, inn, out] : [p, e, H, out, inn]; });
      q.lift = s => { let m = 0; for (const [p, e, H, da, db] of q.up) m = Math.max(m, H * (s < p ? ONE((p - s) / da) : s > e ? ONE((s - e) / db) : 1)); return m; }; }
    const bed = [], baseKind = era === 1 || (era === 2 && built.y < 1925) ? 'steam' : era === 4 ? 'maglev' : 'electric';
    // the station, along the first line
    { const st = solid(cityModel('through', { era, wall: PAL.wall[site.reg][Math.min(era, 2)][1] })), g = grp(sx, sz, st); g.rotation.y = -a0; g.position.y = elevated; root.add(g); if (elevated) bed.push(at(paint(new THREE.BoxGeometry(76, elevated, 40), '#dfe3e2'), sx - Math.sin(a0) * 6, elevated / 2, sz + Math.cos(a0) * 6, 0, -a0)); }
    const T2 = n => { const g = thing(n); return g; }, col = built.y < 1890 ? ['#5a2f24', '#6a4a2a', '#2f4a3a'] : era <= 2 ? ['#6a2f2a', '#2f4f3f', '#3a4a5f', '#8a5a34'] : era === 3 ? ['#b8352c', '#2f6a93', '#d9a53a', '#c9ccd0'] : ['#2a6db0'], liv = col[seedOf(c.n) % col.length];
    const GEO = { steam: [T2('steam'), T2('coachR'), 12.6, 30, 6, '#ffffff', liv], electric: [T2(era === 3 ? 'electric' : 'electric'), T2('carE'), 18, 55, 7, era === 3 ? liv : '#3c5a3a', era === 3 ? '#e6e8e6' : liv], hsr: [T2('hsr'), T2('carH'), 22.4, 120, 8, '#b8262c', '#b8262c'], maglev: [T2('hsr'), T2('carH'), 22.4, 140, 8, '#2a6db0', '#2a6db0'] };
    const runs = [], ties = [];
    lines.forEach((ln, li) => { const ca = Math.cos(ln.ang), sa = Math.sin(ln.ang), kind = ln.hsr && era >= 3 ? 'hsr' : baseKind, s1 = built.rails[li].e1, s0 = -built.rails[li].e0, el = kind === 'maglev' ? elevated : 0; if (s1 - s0 < 60) return;
      const Y = el ? () => 0 : built.rails[li].lift, up = built.rails[li].up, on = (g, s, y, o = 0) => bed.push(at(g, sx + ca * s - sa * o, y, sz + sa * s + ca * o, 0, -ln.ang)), bx = (w, h, d, c) => paint(new THREE.BoxGeometry(w, h, d), c), stony = kind === 'hsr' ? '#857c6e' : '#7a7164', bank = site.desert ? '#b09a68' : '#7f9156';
      for (let s = s0 - 10; s < s1;) { const flat = Y(s) + Y(s + 10) + Y(s + 20) < .03, st = flat ? 20 : 10, c = s + st / 2, h = Y(c), tl = Math.atan2(Y(s + st) - Y(s), st), s9 = s; s += st; if (up.some(([p, e]) => c > p - 5 && c < e + 5)) continue;
        if (flat && isWater(sx + ca * c, sz + sa * c)) { on(bx(20.5, .9, 7.4, era >= 2 ? '#5a646a' : '#a08a6c'), c, .12 + el); on(bx(3, 4, 8, '#a09684'), c, -1.9); continue; }
        on(bx(st + .5, .6, 7, stony).rotateZ(tl), c, .3 + el + h); if (flat) on(bx(20.5, .25, 12, kind === 'hsr' ? '#756a59' : '#6a5d4a'), c, .12);
        else { const g = bx(1, 1, 1, bank), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const e = P.getX(i) > 0 ? 1 : -1, v = Y(s9 + (e > 0 ? st + .1 : -.1)), top = P.getY(i) > 0, q = P.getZ(i) > 0 ? 1 : -1; P.setXYZ(i, e * (st / 2 + .1), top ? v + .24 : -.1, q * (top ? 4.0 : 5.6 + v * 1.12)); } g.computeVertexNormals(); on(g, c, 0); }
        if (el && Math.round(s9) % 60 === 0) bed.push(at(bx(2, el, 2, '#d8dcdc'), sx + ca * c, el / 2, sz + sa * c)); }
      for (let s = Math.max(s0, -900); s < Math.min(s1, 900); s += 1.46) ties.push([sx + ca * s, .62 + el + Y(s), sz + sa * s, -ln.ang]);
      for (const o of [-1.5, 1.5]) for (let s = s0; s < s1 - 30;) { const long = Y(s) + Y(s + 15) + Y(s + 30) + Y(s + 45) + Y(s + 60) < .03, st = long ? 60 : 10, c = s + st / 2, tl = Math.atan2(Y(s + st) - Y(s), st); for (const e of [-.72, .72]) on(bx(st + (long ? 0 : .06), .18, .12, '#8f9498').rotateZ(tl), c, .84 + el + Y(c), o + e); s += st; }
      // the bridges: trusses of iron on piers of stone, high enough for the boats
      for (const [p, e, H] of up) { const a = p - 3, b = e + 3, D = b - a, m = (a + b) / 2, n = Math.max(2, Math.round(D / 6.4)), d = D / n, ir = era >= 3 ? '#6f8490' : era === 2 ? '#5a6063' : '#6a5a48', sto = '#aaa192', T = Math.min(5.2, 2.4 + D * .035), dg = Math.hypot(d, T), an = Math.atan2(T, d);
        on(bx(D, .9, 8.4, ir), m, H + .08); for (const o of [-4.5, 4.5]) { on(bx(D + .4, .5, .42, ir), m, H + .75, o); on(bx(D - d * 1.2, .46, .42, ir), m, H + .5 + T, o); for (let k = 0; k <= n; k++) { if (k && k < n) on(bx(.26, T, .30, ir), a + k * d, H + .5 + T / 2, o); if (k < n) { const up1 = k < n / 2; on(bx(dg, .24, .24, ir).rotateZ(up1 && k ? -an : up1 ? an : k === n - 1 ? -an : an), a + (k + .5) * d, H + .5 + T / 2, o); } } }
        for (let k = 1; k < n; k += 2) on(bx(.26, .26, 9, ir), a + k * d, H + .6 + T); const np = D > 60 ? Math.round(D / 44) : 0; for (let k = 1; k < np; k++) { on(bx(3.4, H + 3.4, 9.4, sto), a + D * k / np, (H - 3.4) / 2 - .3); on(bx(4.2, .5, 10.2, '#b9b0a0'), a + D * k / np, H - .5); }
        for (const [s, k] of [[a, -1], [b, 1]]) { on(bx(7, H + 1.4, 10.6, sto), s + k * 2.4, (H + .2) / 2 - .5); for (const o of [-4.7, 4.7]) { on(bx(2.0, 2.6, 1.8, sto), s + k * 1.2, H + 1.5, o); on(bx(2.5, .4, 2.3, '#c3baa9'), s + k * 1.2, H + 3.0, o); } } }
      runs.push({ ca, sa, ang: ln.ang, kind, s0, s1, Y, loop: s0 === -L && s1 === L, el, n: li === 0 && s1 > 400 ? 2 : 1 }); });
    if (bed.length) root.add(mk(bed)); reserve(sx, sz, 42); if (ties.length) { const tm = flock(new THREE.BoxGeometry(.5, .16, 6.4), null, new THREE.MeshStandardMaterial({ color: era >= 3 ? '#8f8c84' : '#4f3d2e', roughness: 1 }), ties.length, { r: 420, cap: 1500, cast: false, rec: true, tint: false }); ties.forEach(([x, yy, z, a], i) => { M4.compose(P3.set(x, yy, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(1, 1, 1)); tm.setMatrixAt(i, M4); }); }
    for (const run of runs) { const [loco, car, len, spd, cars, c1, c2] = GEO[run.kind], ml = new THREE.InstancedMesh(loco, materials().vShiny, run.n), mc = new THREE.InstancedMesh(car, materials().vShiny, run.n * cars); ml.castShadow = mc.castShadow = true; ml.userData.keepGeo = mc.userData.keepGeo = true; ml.frustumCulled = mc.frustumCulled = false; for (let i = 0; i < run.n; i++) ml.setColorAt(i, CC.set(c1)); for (let i = 0; i < run.n * cars; i++) mc.setColorAt(i, CC.set(c2)); root.add(ml, mc);
      const trs = Array.from({ length: run.n }, (_, k) => ({ s: run.s1 * (k ? .5 : .8), d: k ? 1 : -1, e: { x: 0, z: 0 } })), tl = cars * len + 8; if (run.kind === 'steam') trs.forEach(tr => emitters.push({ ref: tr.e, h: 9 + run.el }));
      systems.push({ update: (dt) => { trs.forEach((tr, ti) => { const near = Math.abs(tr.s) < 90; tr.s += tr.d * spd * dt * (near ? 0.3 : 1);
        if (tr.s > run.s1) { if (run.loop) tr.s = -L; else { tr.d = -1; tr.s = Math.max(run.s0, run.s1 - tl); } } if (tr.s < run.s0) { if (run.loop) tr.s = L; else { tr.d = 1; tr.s = Math.min(run.s1, run.s0 + tl); } } // trains on a branch arrive, wait and go back out
        const o = tr.d > 0 ? 1.5 : -1.5, put = (mesh, idx, s) => { const x = sx + run.ca * s - run.sa * o, z = sz + run.sa * s + run.ca * o; const h = run.Y(s), g = (run.Y(s + 3) - run.Y(s - 3)) / 6 * tr.d; M4.compose(P3.set(x, .86 + run.el + h, z), Q.setFromEuler(E.set(-Math.atan(g), -run.ang + Math.PI / 2 + (tr.d < 0 ? Math.PI : 0), 0, 'YXZ')), S3.set(1, 1, 1)); mesh.setMatrixAt(idx, M4); return [x, z, h]; };
        const [lx, lz, lh] = put(ml, ti, tr.s); tr.e.x = lx + run.ca * 4 * tr.d; tr.e.z = lz + run.sa * 4 * tr.d; tr.e.y = lh; for (let k = 0; k < cars; k++) put(mc, ti * cars + k, tr.s - tr.d * (len * (k + 1) + (run.kind === 'steam' ? 5.5 : 0))); }); ml.instanceMatrix.needsUpdate = mc.instanceMatrix.needsUpdate = true; } }); }
    built.landmarks.push({ k: 'RAILSTN', x: sx, z: sz });
    const named = lines.filter(l => l.to); const hs = named.filter(l => l.hsr && era >= 3);
    built.notes.push((baseKind === 'steam' ? 'Steam trains and a railway station' : baseKind === 'maglev' ? 'Elevated maglev line (projected)' : 'Electric trains and a central station') + (named.length ? ': lines to ' + named.slice().sort((p, q) => p.y - q.y).map(l => l.to + (l.y ? ' (' + l.y + ')' : '')).join(', ') : ''));
    if (hs.length) built.notes.push('High-speed trains to ' + hs.map(l => l.to).join(', '));
  };

  // --- windmills & turbines ---
  K.windmills = (root, systems, Rc, isWater, r, kind) => {
    const n = kind === 'mill' ? (site.cc === 'NLD' ? 15 : 6) : 12, body = thing(kind === 'mill' ? 'millBody' : 'turbine'), blade = thing(kind === 'mill' ? 'millSails' : 'turbineBlades');
    const bm = new THREE.InstancedMesh(body, materials().v, n), rm = new THREE.InstancedMesh(blade, materials().v, n); bm.castShadow = rm.castShadow = true; bm.userData.keepGeo = rm.userData.keepGeo = true; const pos = [];
    const HL = built.geo.hills; for (let i = 0; i < n; i++) { let x, z, t = 0; do { const a = r() * 6.28, d = kind === 'turbine' && site.water ? Rc * (1.6 + r()) : Rc * (1.2 + r() * 0.8); x = Math.cos(a) * d; z = Math.sin(a) * d; t++; } while (t < 30 && ((kind === 'turbine' && site.water ? !isWater(x, z) : isWater(x, z)) || (HL && (HL.steep(x, z) > .5 || (t < 20 && HL.h(x, z) > 12))) || built.landmarks.some(l => Math.hypot(l.x - x, l.z - z) < 100)));
      const y0 = HL ? Math.max(0, HL.h(x, z) - 1) : 0; pos.push([x, z, y0]); M4.compose(P3.set(x, y0, z), Q.identity(), S3.set(1, 1, 1)); bm.setMatrixAt(i, M4); }
    root.add(bm, rm); rm.frustumCulled = false; const hub = kind === 'mill' ? 16.2 : 89;
    systems.push({ update: (dt, t) => { pos.forEach(([x, z, y0], i) => { M4.compose(P3.set(x, y0 + hub, z + (kind === 'mill' ? 6 : 5.4)), Q.setFromEuler(E.set(0, 0, t * (kind === 'mill' ? 0.6 : 1.1) + i)), S3.set(1, 1, 1)); rm.setMatrixAt(i, M4); }); rm.instanceMatrix.needsUpdate = true; } });
    built.notes.push(kind === 'mill' ? 'Windmills grinding grain' : 'Wind turbines');
  };
  K.crane = (root, systems, x, z, h, r, h0 = 10) => { const old = y < 1950, sp = 0.1 + r() * 0.15, ph = r() * 6, mast = new THREE.Mesh(old ? thing('derrick') : craneTower(h), materials().v), jib = new THREE.Mesh(thing(old ? 'derrickBoom' : 'jib'), materials().v); mast.position.set(x, old ? h0 - 1 : 0, z); jib.position.set(x, old ? h0 - 1 : h, z); if (old) { mast.scale.setScalar(.46); jib.scale.setScalar(.46); } mast.castShadow = jib.castShadow = true; mast.userData.keepGeo = old; jib.userData.keepGeo = true; if (!old) jib.scale.setScalar(.86); root.add(mast, jib);
    systems.push({ update: (dt, t) => { jib.rotation.y = ph + Math.sin(t * sp + ph) * 1.6; } }); };
  K.sight = (o, x, z, k, peak) => { const m = new THREE.Mesh(o.geo, WM()); m.scale.setScalar(k); m.position.y = peak ? peak : .1; m.castShadow = m.receiveShadow = true; m.userData.keepGeo = true; const b = o.geo.boundingBox; return grp(x, z, m, peak ? mk([box((b.max.x - b.min.x) * k * .96, 16, (b.max.z - b.min.z) * k * .96, '#a89c86', (b.max.x + b.min.x) * k / 2, peak - 16, (b.max.z + b.min.z) * k / 2)]) : null); };
  // --- world wonders: the models of wonders3d.js. Canals and railways are drawn as such, not as a building in the town ---
  K.wonder = (w, x, z) => {
    if (['erie', 'suez', 'transcon', 'kiel', 'panama', 'chunnel', 'gota', 'cpr', 'seaway', 'transsib'].includes(w.id)) return null;
    const o = wonderGeo(w.id, y); if (!o) return null; const M = materials(), m = new THREE.Mesh(o.geo, WM());
    m.castShadow = m.receiveShadow = true; m.userData.keepGeo = true; built.notes.push(`World wonder: ${w.n}`); return grp(x, z, m); };
  return K;
}

// ===================== SCENE / LOOP =====================
function init() {
  overlay = document.createElement('div'); overlay.id = 'cv'; overlay.className = 'cv';
  overlay.innerHTML = `<canvas id="cvc"></canvas>
  <div class="cv-card" id="cv-card"></div>
  <div class="cv-notes" id="cv-notes"></div>
  <div class="cv-cmpw" id="cv-cmpw"></div>
  <div class="cv-bar plate">
    <button class="ib" id="cv-play" title="Play through the decades" aria-label="Play through the decades">▶</button>
    <button class="btn" id="cv-street" title="Fly down to street level" style="white-space:nowrap">🚶<span class="t"> Street</span></button><button class="btn" id="cv-over" title="Back to the overview" style="white-space:nowrap">🛩<span class="t"> Overview</span></button><button class="btn" id="cv-cmp" title="Then &amp; Now: compare this exact view with an earlier year" style="white-space:nowrap">⇆<span class="t"> Then &amp; Now</span></button>
    <button class="btn cv-ph" id="cv-info" title="What you're seeing" aria-label="What you're seeing">ⓘ</button><button class="btn cv-ph" id="cv-more" title="More settings" aria-label="More settings">⚙</button>
    <div class="cv-yr"><b id="cv-year">1900</b><input id="cv-slider" type="range" min="1700" max="2060" step="1" aria-label="Year"></div>
    <span class="cv-sep cv-x"></span>
    <span class="cv-x" title="Time of day">☀</span><input class="cv-x" id="cv-tod" type="range" min="0" max="1" step="0.001" style="width:120px" aria-label="Time of day">
    <select class="cv-x cv-season" id="cv-season" title="Season: the sun's height and the length of the day follow the city's latitude" aria-label="Season">${SEASONS.map(([v, t]) => `<option value="${v}"${v === 172 ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <label class="cv-chk cv-x"><input type="checkbox" id="cv-auto" checked> day cycle</label>
    <label class="cv-chk cv-x"><input type="checkbox" id="cv-rot" checked> orbit</label>
    <label class="cv-chk cv-x" title="Bloom glow on lights and windows"><input type="checkbox" id="cv-glow" checked> glow</label>
    <label class="cv-chk cv-x" title="Period colour grade: engraving and sepia tones in early centuries, film looks in the 1900s"><input type="checkbox" id="cv-film" checked> period look</label>
    <span class="cv-sep cv-x"></span>
    <button class="btn" id="cv-close" style="white-space:nowrap">✕<span class="t"> Back to map</span></button>
  </div>`;
  document.body.appendChild(overlay); canvas = overlay.querySelector('#cvc');
  if (PHONE) { overlay.classList.add('phone'); glowOn = false; overlay.querySelector('#cv-glow').checked = false; }
  R3 = new THREE.WebGLRenderer({ canvas, antialias: !PHONE, powerPreference: 'high-performance' });
  R3.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R3.shadowMap.enabled = true; R3.shadowMap.autoUpdate = false; R3.shadowMap.type = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  R3.toneMapping = THREE.ACESFilmicToneMapping; R3.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#b8c8d8', 1500, 9000);
  camera = new THREE.PerspectiveCamera(45, 1, 1, 30000);
  controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.48; controls.minDistance = 8; controls.screenSpacePanning = false;
  controls.addEventListener('start', () => { lastInteract = performance.now(); autoRotPause = true; });
  controls.addEventListener('end', () => { lastInteract = performance.now(); autoRotPause = false; });
  sky = new Sky(); sky.scale.setScalar(20000); { const m = sky.material, u = m.uniforms = THREE.UniformsUtils.clone(m.uniforms); Object.assign(u, { uFogC: { value: new THREE.Color() }, uLit: { value: new THREE.Color() }, uShd: { value: new THREE.Color() }, uNz: { value: makeNoise() }, uT: U.uTime, uCov: { value: .5 }, uSeed: { value: 0 }, uNoon: { value: 0 }, uNightS: U.uNight, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uTown: { value: new THREE.Color() } });
    m.fragmentShader = m.fragmentShader.replace('void main() {', `uniform vec3 uFogC, uLit, uShd; uniform sampler2D uNz; uniform float uT, uCov, uSeed, uNoon, uNightS; uniform vec3 uMoon, uTown;
      float cl(vec2 q){ return texture2D(uNz, q * .10 + uSeed).r * .53 + texture2D(uNz, q * .27 + uSeed * 2.).r * .28 + texture2D(uNz, q * .70 + uSeed).g * .15 + texture2D(uNz, q * 1.15).a * .04; }
      // heaped clouds: soft layers of noise bent by a wider one, each seen by its neighbour towards the sun
      float cf(vec2 q){ return texture2D(uNz, q * .085 + uSeed).r * .50 + texture2D(uNz, mat2(.8, -.6, .6, .8) * q * .19 + uSeed * 2.).r * .27 + texture2D(uNz, q * .43 + uSeed * 3.).r * .15 + texture2D(uNz, mat2(.6, .8, -.8, .6) * q * .97).r * .08; }
      vec2 cw(vec2 q){ return q + (vec2(texture2D(uNz, q * .06 + .13).r, texture2D(uNz, q * .06 + .61).r) - .5) * 2.2; }
      void main() {`).replace(/gl_FragColor = vec4\( ?retColor, 1\.0 ?\);/, `float el = direction.y, hz = smoothstep(.0, .42, el); vec3 cc = retColor * mix(vec3(.74, .84, .96), vec3(.50, .66, .92), hz); cc = mix(cc, mix(vec3(.50, .84, 1.30), vec3(.040, .180, .60), pow(clamp(el * 1.35, 0., 1.), .55)), uNoon * .94);
      if (el > .005) { vec2 q = direction.xz / (el + .13) * 1.15 + vec2(uT * .0035, uT * .0012); vec2 sd = normalize(vSunDirection.xz + 1e-4), qw = cw(q); float f = cf(qw), k = smoothstep(uCov - .005, uCov + .085, f) * smoothstep(.02, .10, el), o1 = max(0., cf(qw + sd * .11) - uCov), o2 = max(0., cf(qw + sd * .27) - uCov), lit = exp(-9. * o1 - 6. * o2) * (1. - .30 * smoothstep(uCov + .06, uCov + .22, f)); vec3 c2 = mix(uShd, uLit, .10 + .90 * lit) + uLit * pow(max(dot(direction, normalize(vSunDirection)), 0.), 14.) * (1. - k) * .5; cc = mix(cc, c2, k * .94); }
      cc = mix(uFogC, cc, smoothstep(-.012, .11, el)); if (uNightS > .002) { float eu = clamp(el, 0., 1.); vec3 nc = mix(vec3(.030, .046, .092), vec3(.006, .011, .032), pow(eu, .55)); float md = dot(direction, uMoon); nc += vec3(.10, .14, .22) * pow(max(md, 0.), 60.) * .55 + vec3(.05, .07, .11) * pow(max(md, 0.), 9.) * .35; vec2 qn = direction.xz / (el + .13) * 1.15 + vec2(uT * .0035, uT * .0012); float cn = smoothstep(uCov, uCov + .13, cf(cw(qn))) * smoothstep(.02, .16, el); nc = mix(nc, vec3(.035, .045, .070) + uTown * .10 * exp(-eu * 3.), cn * .75); vec2 mt = vec2(texture2D(uNz, direction.xy * 9.).r, texture2D(uNz, direction.zy * 15.).g); float disc = smoothstep(.99955, .99968, md); nc = mix(nc, vec3(1.25, 1.22, 1.12) * (.72 + .5 * mt.x * mt.y), disc * (1. - cn * .7)); nc += uTown * exp(-eu * 11.) * .55; nc = mix(uFogC, nc, smoothstep(-.010, .045, el)); cc = mix(cc, nc, uNightS); } gl_FragColor = vec4(cc, 1.0);`); } scene.add(sky);
  const su = sky.material.uniforms; su.turbidity.value = 3.2; su.rayleigh.value = 1.9; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8;
  skyScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000); skyScene.add(sky2); skyScene.userData.sky = sky2;
  pmrem = new THREE.PMREMGenerator(R3);
  sunL = new THREE.DirectionalLight('#fff4e0', 2.6); sunL.castShadow = true; sunL.shadow.mapSize.set(PHONE ? 2048 : 4096, PHONE ? 2048 : 4096); scene.add(sunL, sunL.target);
  moonL = new THREE.DirectionalLight('#8aa4d6', 0.25); scene.add(moonL);
  hemi = new THREE.HemisphereLight('#cfe0ff', '#5a4a38', 0.9); scene.add(hemi);
  const sp = []; for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.3 + 0.08, d = 15000; sp.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ size: 22, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); scene.add(stars);
  // UI wiring
  overlay.querySelector('#cv-close').onclick = close;
  const sl = overlay.querySelector('#cv-slider'); let deb = 0; sl.oninput = () => { overlay.querySelector('#cv-year').textContent = sl.value; clearTimeout(deb); deb = setTimeout(() => setYear(+sl.value), 180); };
  overlay.querySelector('#cv-tod').oninput = e => { tod = +e.target.value; autoTime = false; overlay.querySelector('#cv-auto').checked = false; };
  overlay.querySelector('#cv-auto').onchange = e => { autoTime = e.target.checked; };
  overlay.querySelector('#cv-season').onchange = e => { season = e.target.value; seasonSet = true; sunUpdate(true); };
  overlay.querySelector('#cv-glow').onchange = e => { glowOn = e.target.checked; };
  overlay.querySelector('#cv-film').onchange = e => { if (grade) grade.enabled = e.target.checked; };
  overlay.querySelector('#cv-rot').onchange = e => { autoRot = e.target.checked; };
  overlay.querySelector('#cv-play').onclick = togglePlay;
  overlay.querySelector('#cv-street').onclick = streetView;
  overlay.querySelector('#cv-over').onclick = () => { leaveStreet(true); flyCam(0, 0, built.Rc * 1.75, 0.8, 1.16); };
  overlay.querySelector('#cv-cmp').onclick = () => thenNow();
  // phone: the card folds to its header (tap to open), notes and extra settings sit behind buttons
  overlay.querySelector('#cv-card').addEventListener('click', e => { if (!overlay.classList.contains('phone') || e.target.closest('button,.dchip,.wk')) return; overlay.querySelector('#cv-card').classList.toggle('open'); overlay.querySelector('#cv-notes').classList.remove('show'); });
  overlay.querySelector('#cv-info').onclick = () => { overlay.querySelector('#cv-notes').classList.toggle('show'); overlay.querySelector('#cv-card').classList.remove('open'); };
  overlay.querySelector('#cv-more').onclick = () => overlay.classList.toggle('more');
  window.addEventListener('resize', () => { if (active) resize(); });
  window.addEventListener('keydown', e => { if (active && e.key === 'Escape') { e.stopPropagation(); const cw = overlay.querySelector('#cv-cmpw'); if (cw.classList.contains('open')) cw.className = 'cv-cmpw'; else close(); } }, true);
  canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => { if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 5) clickPick(e); });
}
// ---------- THEN & NOW: two photographs of the same view, a century apart, with a draggable divider ----------
// The city is rebuilt for each year, so the comparison is two stills taken from the current camera, each in its own period grade.
let cmpThen = null, LOCK = null;
// phones and small tablets: a lighter renderer and a folded interface
const PHONE = window.matchMedia('(max-width: 759px), (pointer: coarse) and (max-width: 1100px)').matches;
function snap(y) { year = y; emitters = []; build(city, y); setGrade(y); controls.update(); sunUpdate(true); for (const q of systems) q.update(.016, performance.now() / 1000); lodSwitch(); flocks(true); if (!composer) makeComposer(); bloom.enabled = glowOn; R3.shadowMap.needsUpdate = true; composer.render(); return canvas.toDataURL('image/jpeg', 0.88); }
function cmpFacts(a, b) {
  const pa = cityPop(city, a), pb = cityPop(city, b), out = [];
  if (pa > 0 && pb > 0) out.push(`<b>${fmtN(pa * 1000)}</b> people in ${a} → <b>${fmtN(pb * 1000)}</b> in ${b}` + (pa > 0 ? ` (${pb >= pa ? '+' : ''}${Math.round((pb / pa - 1) * 100)}%)` : ''));
  else if (pb > 0) out.push(`Not yet founded in ${a}; <b>${fmtN(pb * 1000)}</b> people in ${b}`);
  const P = PLANS[city.n], born = [], gone = [];
  if (P) for (const it of P.items) { if (it.since != null && it.since > a && it.since <= b) born.push([it.since, it.name]); if (it.until != null && it.until > a && it.until <= b) gone.push([it.until, it.name]); }
  for (const d of city.d || []) if (d[1] > a && d[1] <= b) born.push([d[1], (DISTRICTS[d[0]] || [d[0]])[0]]);
  const fmt = l => l.sort((p, q) => p[0] - q[0]).slice(0, 7).map(([yy, n]) => `${esc(n)} <em>${yy}</em>`).join(' · ');
  if (born.length) out.push('New since ' + a + ': ' + fmt(born));
  if (gone.length) out.push('Gone: ' + fmt(gone));
  return out.map(x => `<div>${x}</div>`).join('');
}
function thenNow(aYear) {
  const w = overlay.querySelector('#cv-cmpw'), now = year, first = Math.max(1700, Math.ceil((firstYearOf(city) || 1700) / 50) * 50);
  let a = aYear || cmpThen || Math.max(first, now >= 1900 ? now - 100 : 1700); a = Math.min(a, now - 5); if (a < 1700) return;
  cmpThen = a; if (playT) togglePlay();
  const keepRot = controls.autoRotate; controls.autoRotate = false; const keepAuto = autoTime; autoTime = false;
  w.className = 'cv-cmpw open'; w.innerHTML = '<div class="cv-dev">Developing the photographs…</div>';
  requestAnimationFrame(() => setTimeout(() => {
    LOCK = built.geo && built.geo.Rreal ? { Rc: built.Rc, Rreal: built.geo.Rreal, r0: built.geo.r0, sh: built.geo.sh, off: built.geo.off } : null; let imgA; try { imgA = snap(a); } finally { LOCK = null; } const imgB = snap(now); year = now; hud(); autoTime = keepAuto; controls.autoRotate = keepRot;
    const chips = [1700, 1750, 1800, 1850, 1900, 1950, 2000].filter(y2 => y2 >= first && y2 < now).map(y2 => `<button class="${y2 === a ? 'on' : ''}" data-y="${y2}">${y2}</button>`).join('');
    w.innerHTML = `<div class="cv-pics"><img class="b" src="${imgB}" alt="${esc(city.n)} in ${now}"><div class="a" style="width:50%"><img src="${imgA}" alt="${esc(city.n)} in ${a}"></div>
      <div class="cv-div" style="left:50%"><span>⇆</span></div><div class="cv-tag l">${a}</div><div class="cv-tag r">${now}</div></div>
      <div class="cv-cmpcap plate"><div class="kicker">Then &amp; Now · ${esc(city.n)}</div><div class="cv-facts">${cmpFacts(a, now)}</div>
      <div class="cv-then">Then: ${chips}</div><div class="cv-act"><button class="btn" data-x="lapse" title="Watch the city grow from ${a} to ${now}">▶ Time-lapse</button><button class="btn" data-x="retake" title="Close, move the camera, then press Then &amp; Now again">↻ New view</button><button class="btn gold" data-x="close">✕ Close</button></div></div>`;
    const pics = w.querySelector('.cv-pics'), A = w.querySelector('.a'), D = w.querySelector('.cv-div'), A_img = A.querySelector('img');
    const fit = () => { A_img.style.width = pics.clientWidth + 'px'; }; fit();
    const setX = px => { const r = pics.getBoundingClientRect(), f = Math.max(0, Math.min(1, (px - r.left) / r.width)); A.style.width = f * 100 + '%'; D.style.left = f * 100 + '%'; };
    let drag = false; pics.onpointerdown = e => { drag = true; pics.setPointerCapture(e.pointerId); setX(e.clientX); };
    pics.onpointermove = e => { if (drag) setX(e.clientX); }; pics.onpointerup = () => { drag = false; };
    w.tabIndex = -1; w.focus(); w.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const f = parseFloat(A.style.width) + (e.key === 'ArrowLeft' ? -5 : 5); const r = pics.getBoundingClientRect(); setX(r.left + r.width * f / 100); } if (e.key === 'Escape') { e.stopPropagation(); w.className = 'cv-cmpw'; } };
    w.querySelectorAll('.cv-then button').forEach(bt => bt.onclick = () => thenNow(+bt.dataset.y));
    w.querySelector('[data-x=close]').onclick = () => { w.className = 'cv-cmpw'; };
    w.querySelector('[data-x=lapse]').onclick = () => timeLapse(a, now);
    w.querySelector('[data-x=retake]').onclick = () => { w.className = 'cv-cmpw'; overlay.querySelector('#cv-cmp').classList.add('pulse'); setTimeout(() => overlay.querySelector('#cv-cmp').classList.remove('pulse'), 2400); };
    window.addEventListener('resize', fit);
  }, 30));
}
// time-lapse: the city every few decades from `a` to `b`, all in b's projection so the frames line up, played as a film
function lapseYears(a, b) { const span = b - a, st = span > 240 ? 25 : span > 120 ? 20 : span > 60 ? 10 : 5, ys = [a]; for (let y2 = Math.ceil((a + 1) / st) * st; y2 < b; y2 += st) ys.push(y2); ys.push(b); return ys; }
function timeLapse(a, b) {
  const w = overlay.querySelector('#cv-cmpw'), ys = lapseYears(a, b), frames = [], keepAuto = autoTime, keepRot = controls.autoRotate; autoTime = false; controls.autoRotate = false;
  const lock = built.geo && built.geo.Rreal ? { Rc: built.Rc, Rreal: built.geo.Rreal, r0: built.geo.r0, sh: built.geo.sh, off: built.geo.off } : null; let stop = false;
  w.innerHTML = `<div class="cv-dev">Developing frame <b id="lp-n">1</b> of ${ys.length}…</div>`;
  const next = i => { if (stop) return; if (i >= ys.length) { year = b; hud(); autoTime = keepAuto; controls.autoRotate = keepRot; return show(); }
    w.querySelector('#lp-n').textContent = i + 1; LOCK = i < ys.length - 1 ? lock : null; try { frames.push(snap(ys[i])); } finally { LOCK = null; } setTimeout(() => next(i + 1), 0); };
  setTimeout(() => next(0), 30);
  function show() {
    w.innerHTML = `<div class="cv-pics lapse"><img class="on" src="${frames[0]}" alt=""><img src="${frames[0]}" alt=""><div class="cv-tag l lp-y">${ys[0]}</div></div>
      <div class="cv-cmpcap plate"><div class="kicker">Time-lapse · ${esc(city.n)} · ${ys[0]}–${b}</div><div class="cv-facts lp-f"></div>
      <div class="cv-lp"><button class="btn" data-x="pp" aria-label="Pause">❚❚</button><input type="range" min="0" max="${ys.length - 1}" value="0" aria-label="Year"><span class="lp-yy">${ys[0]}</span></div>
      <div class="cv-act"><button class="btn" data-x="back">⇆ Back to Then &amp; Now</button><button class="btn gold" data-x="close">✕ Close</button></div></div>`;
    const imgs = w.querySelectorAll('.cv-pics img'), rng = w.querySelector('input'), pp = w.querySelector('[data-x=pp]'); let k = 0, front = 0, t = 0;
    const go = j => { k = j; const back = 1 - front; imgs[back].src = frames[j]; imgs[back].classList.add('on'); imgs[front].classList.remove('on'); front = back;
      w.querySelector('.lp-y').textContent = ys[j]; w.querySelector('.lp-yy').textContent = ys[j]; rng.value = j;
      w.querySelector('.lp-f').innerHTML = j ? cmpFacts(ys[j - 1], ys[j]) : `<div>${cityPop(city, ys[0]) > 0 ? `<b>${fmtN(cityPop(city, ys[0]) * 1000)}</b> people in ${ys[0]}` : 'Before the city was founded'}</div>`; };
    const play = () => { pp.textContent = '❚❚'; pp.setAttribute('aria-label', 'Pause'); clearInterval(t); t = setInterval(() => { if (k >= ys.length - 1) { clearInterval(t); t = 0; pp.textContent = '↻'; pp.setAttribute('aria-label', 'Replay'); return; } go(k + 1); }, 1500); };
    const pause = () => { clearInterval(t); t = 0; pp.textContent = '▶'; pp.setAttribute('aria-label', 'Play'); };
    pp.onclick = () => { if (t) pause(); else { if (k >= ys.length - 1) go(0); play(); } };
    rng.oninput = () => { pause(); go(+rng.value); };
    w.tabIndex = -1; w.focus(); w.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); pause(); w.className = 'cv-cmpw'; } if (e.key === 'ArrowRight' && k < ys.length - 1) { pause(); go(k + 1); } if (e.key === 'ArrowLeft' && k > 0) { pause(); go(k - 1); } if (e.key === ' ') { e.preventDefault(); pp.click(); } };
    w.querySelector('[data-x=close]').onclick = () => { pause(); w.className = 'cv-cmpw'; };
    w.querySelector('[data-x=back]').onclick = () => { pause(); thenNow(a); };
    go(0); setTimeout(play, 900); w._stopLapse = () => { stop = true; pause(); };
  }
  w._stopLapse = () => { stop = true; };
}
function firstYearOf(c) { for (let y = 1700; y <= 2060; y += 10) if (cityPop(c, y) >= 1) return y; return 1700; }
let downAt = null, autoRotPause = false, playT = 0;
function togglePlay() { const b = overlay.querySelector('#cv-play'); if (playT) { clearInterval(playT); playT = 0; b.textContent = '▶'; return; } b.textContent = '❚❚';
  playT = setInterval(() => { let y2 = year + 10; if (y2 > 2060) y2 = 1700; overlay.querySelector('#cv-slider').value = y2; setYear(y2); }, 1400); }
let composer = null, bloom = null, glowOn = true;
function makeComposer() {
  const w = window.innerWidth, h = window.innerHeight, pr = R3.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 }); if (!PHONE) rt.depthTexture = new THREE.DepthTexture(w * pr, h * pr);
  composer = new EffectComposer(R3, rt); if (PHONE) composer.renderTarget1.samples = 0; /* the scene is drawn into the second target; the first only passes pictures on */ composer.setPixelRatio(pr); composer.setSize(w, h); composer.addPass(new RenderPass(scene, camera)); if (!PHONE) { aoPass = new DepthAO(camera, w * pr, h * pr, { far: 7000 }); composer.addPass(aoPass); }
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.55, 0.85); composer.addPass(bloom); composer.addPass(new OutputPass());
  grade = new ShaderPass(GradeShader); composer.addPass(grade); fitGrade(); setGrade(year || 2000);
}
// ---------- the look of each age: a period colour grade on top of the render ----------
// engraving/oil-painting warmth for the 1700s, sepia photographs in the 1800s, early colour film, Kodachrome, clean digital, a cool projected future
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uCon: { value: .26 }, uSep: { value: 0 }, uSat: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uVig: { value: 0.2 }, uGrain: { value: 0 }, uTime: { value: 0 }, uLift: { value: 0 }, uFut: { value: 0 }, uPx: { value: new THREE.Vector2(1, 1) }, uAA: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uCon, uSep, uSat, uVig, uGrain, uTime, uLift, uFut, uAA; uniform vec2 uPx; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    // edges drawn inside a surface (beams, panes, stone joints) are smoothed along their own direction
    vec3 T(vec2 p){ return texture2D(tDiffuse, p).rgb; } float Lm(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
    vec3 soft(vec2 p){ vec3 m = T(p); if (uAA < .5) return m; float a = Lm(T(p + uPx * vec2(-1., -1.))), b = Lm(T(p + uPx * vec2(1., -1.))), c = Lm(T(p + uPx * vec2(-1., 1.))), d = Lm(T(p + uPx * vec2(1., 1.))), k = Lm(m), lo = min(k, min(min(a, b), min(c, d))), hi = max(k, max(max(a, b), max(c, d))); if (hi - lo < max(.035, hi * .10)) return m;
      vec2 g = vec2((c + d) - (a + b), (a + c) - (b + d)); g *= 1. / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * .03125, .0078)); g = clamp(g, -7., 7.) * uPx; vec3 u = .5 * (T(p - g * .1667) + T(p + g * .1667)), v = u * .5 + .25 * (T(p - g * .5) + T(p + g * .5)); float q = Lm(v); return q < lo || q > hi ? u : v; }
    void main(){ vec4 c = vec4(soft(vUv), 1.); vec3 col = c.rgb; float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, col * col * (3. - 2. * col), uCon); l = dot(col, vec3(0.299, 0.587, 0.114)); float bl = smoothstep(.0, .16, col.b - col.r);
      col = mix(vec3(l), col, uSat + .06);
      vec3 sep = vec3(l * 1.07 + 0.03, l * 0.92 + 0.02, l * 0.72); col = mix(col, sep, uSep * (1. - .85 * bl));
      col *= mix(uTint, vec3(1.), bl * .8); col = col * (1.0 - uLift) + uLift * vec3(0.92, 0.88, 0.8);
      vec2 d = vUv - 0.5; float v = 1.0 - uVig * smoothstep(0.25, 0.85, length(d * vec2(1.25, 1.0))); col *= v;
      col += (h(vUv * 913.0 + fract(uTime) * 37.0) - 0.5) * uGrain;
      col += uFut * vec3(-0.012, 0.004, 0.016) * (1.0 - l);
      gl_FragColor = vec4(col, 1.); }`
};
let grade = null, aoPass = null;
function setGrade(y) { if (!grade) return; const K = [ // year, sepia, saturation, tint, vignette, grain, lift
    [1700, 0.06, 1.08, [1.05, 1.015, 0.95], 0.17, 0.014, 0.004], [1790, 0.06, 1.07, [1.045, 1.015, 0.955], 0.17, 0.014, 0.004], [1850, 0.07, 1.03, [1.04, 1.01, 0.955], 0.18, 0.016, 0.004],
    [1900, 0.06, 1.02, [1.035, 1.01, 0.955], 0.17, 0.014, 0.003], [1935, 0.03, 1.04, [1.035, 1.0, 0.94], 0.16, 0.012, 0.003], [1965, 0.0, 1.07, [1.03, 1.0, 0.95], 0.16, 0.012, 0.0],
    [1995, 0.0, 1.0, [1.0, 1.0, 0.98], 0.13, 0.004, 0], [2025, 0.0, 1.02, [1.0, 1.0, 1.0], 0.12, 0, 0], [2060, 0.0, 1.05, [0.985, 1.0, 1.03], 0.13, 0, 0]];
  let a = K[0], b = K[K.length - 1]; for (let i = 0; i + 1 < K.length; i++) if (y >= K[i][0] && y <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
  const t = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), L = (p, q) => p + (q - p) * t, u = grade.uniforms;
  u.uSep.value = L(a[1], b[1]); u.uSat.value = L(a[2], b[2]); u.uTint.value.set(L(a[3][0], b[3][0]), L(a[3][1], b[3][1]), L(a[3][2], b[3][2]));
  u.uVig.value = L(a[4], b[4]); u.uGrain.value = L(a[5], b[5]); u.uLift.value = L(a[6], b[6]); u.uFut.value = Math.max(0, Math.min(1, (y - 2030) / 25)); }
function fitGrade() { if (!grade) return; const p = R3.getPixelRatio(); grade.uniforms.uPx.value.set(1 / (window.innerWidth * p), 1 / (window.innerHeight * p)); grade.uniforms.uAA.value = p > 1.8 ? 0 : 1; }
function resize() { const w = window.innerWidth, h = window.innerHeight; R3.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(R3.getPixelRatio()); composer.setSize(w, h); fitGrade(); } }
function setYear(y) { leaveStreet(true); year = y; const keep = camera.position.clone().sub(controls.target); emitters = []; build(city, year); camera.position.copy(controls.target).add(keep.setLength(Math.min(keep.length(), built.Rc * 7))); hud(); }
function seasonLook(lat) { const st = built && built.site, al = Math.abs(lat); let d = season === 'today' ? dayOfYear() : +season; if (lat < 0) d = (d + 182) % 365; const winter = d < 66 || d > 334, autumn = d > 258 && d <= 334, cold = st && !st.desert && (al > 47 || (al > 40.5 && (st.reg === 'na' || st.reg === 'ortho' || st.reg === 'east')) || (st.elev > 600 && al > 44)); U.uSnow.value = winter && cold ? 1 : 0; U.uAut.value = autumn && al > 35 && al < 64 && !(st && st.desert) ? 1 : 0; }
// the hour at which the sun stands beside the first view, so that streets and roofs show their shape
function bestHour(az) { const lat = built && built.site ? built.site.lat : 45, dy = season === 'today' ? dayOfYear() : +season; let best = .36, bs = -9; for (const h of [.31, .33, .35, .37, .39, .41, .43, .57, .59, .61, .63, .65, .67, .69]) { const d = sunDir(lat, dy, h * 24), n = Math.hypot(d[0], d[1], d[2]), e = d[1] / n, c = -(d[0] * Math.cos(az) + d[2] * Math.sin(az)) / Math.max(1e-6, Math.hypot(d[0], d[2])), s = -Math.abs(c + .16) - 1.3 * Math.abs(e - .58); if (e > .2 && s > bs) { bs = s; best = h; } } return best; }
function sunUpdate(force) {
  const lat = built && built.site ? built.site.lat : (city ? llOf(city.h)[1] : 45), d = sunDir(lat, season === 'today' ? dayOfYear() : +season, tod * 24), dir = v3(d[0], d[1], d[2]).normalize(); // the real sun for this latitude, season and hour
  sky.material.uniforms.sunPosition.value.copy(dir); seasonLook(lat);
  const day = smooth(-0.12, 0.25, dir.y), night = 1 - smooth(-0.18, 0.06, dir.y);
  U.uNight.value = night;
  { const u = sky.material.uniforms; u.uNoon.value = Math.max(smooth(.10, .42, dir.y), .68 * smooth(.09, .22, dir.y)); /* a low winter sun still leaves the sky blue */ const warm = 1 - smooth(.02, .40, dir.y); u.uLit.value.setRGB(1.55, lerp(1.50, .98, warm), lerp(1.45, .62, warm)).multiplyScalar(day * 1.02 + .03); u.uShd.value.setRGB(lerp(.66, .60, warm), lerp(.74, .54, warm), lerp(.88, .62, warm)).multiplyScalar(day * .98 + .025); }
  const camD = camera.position.distanceTo(controls.target), span = Math.max(220, Math.min(2000, camD * 0.95));
  const reach = 620 + span * 1.45; sunL.position.copy(dir).multiplyScalar(reach + 60).add(controls.target); sunL.target.position.copy(controls.target); const lift = day * smooth(14, 150, camera.position.y); /* from the air the sun models more strongly: less fill, deeper shade */ sunL.intensity = 4.3 * day * lerp(1, 1.16, lift); sunL.color.setHSL(0.092, 0.85, lerp(0.60, 0.90, smooth(0, 0.6, dir.y)));
  const sc = sunL.shadow.camera; if (Math.abs(sc.right - span) > span * 0.06) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 20; sc.far = 2 * reach + 60; sc.updateProjectionMatrix(); const tx = 2 * span / sunL.shadow.mapSize.x; sunL.shadow.normalBias = tx * 1.15; sunL.shadow.bias = -tx * .55 / sc.far; } // the bias follows the size of a shadow texel: close by, lamps and people cast theirs to their feet
  moonL.position.set(-dir.x, Math.max(0.3, -dir.y), -dir.z).multiplyScalar(3000); moonL.intensity = 0.50 * night; sky.material.uniforms.uMoon.value.copy(moonL.position).normalize(); { const e = U.uLight.value, k = e > 1 ? Math.min(1, Math.sqrt((built ? built.popK || 100 : 100) / 4000)) : .12; sky.material.uniforms.uTown.value.setRGB(.30, .17, .075).multiplyScalar(k * night); }
  if (built && built.water) built.water.envMapIntensity = lerp(.34, 1.15, smooth(4, 120, camera.position.y));
  hemi.intensity = (0.36 + 0.62 * day) * lerp(1, .60, lift); scene.environmentIntensity = (0.14 + 0.27 * day) * lerp(1, .78, lift); hemi.color.setHSL(lerp(0.6, .56, day), lerp(0.55, 0.10, day), lerp(0.25, 0.80, day)); hemi.groundColor.setRGB(lerp(.10, .30, day), lerp(.07, .235, day), lerp(.04, .165, day)); // sunlit streets throw a warm light back into the shade
  stars.material.opacity = night * 0.9;
  const fogC = new THREE.Color().setHSL(0.578, lerp(0.25, 0.80, day), lerp(0.06, 0.70, day)); if (dir.y < 0.2 && dir.y > -0.1) fogC.lerp(C('#f0a070'), 0.35 * (1 - Math.abs(dir.y - 0.05) / 0.15));
  if (night > .01) fogC.lerp(new THREE.Color(.020, .030, .058).lerp(sky.material.uniforms.uTown.value, .16), night);
  { const dusk = smooth(-.36, -.12, dir.y) * (1 - smooth(-.10, .04, dir.y)); if (dusk > .01) fogC.lerp(new THREE.Color(.120, .082, .100), dusk * .9); } // the glow after sunset lies on the horizon too
  const haze = built && built.haze ? 0.16 : 0; if (haze) fogC.lerp(C('#b3a68c'), haze * day);
  fogC.multiplyScalar(lerp(1, 2.28, day)); fogC.r *= 1 + .025 * day; fogC.b *= 1 - .02 * day; scene.fog.color.copy(fogC); sky.material.uniforms.uFogC.value.copy(fogC); scene.fog.near = camD * (haze ? 0.8 : 1.05); scene.fog.far = Math.max(haze ? 5600 : 7000, camD * (haze ? 5 : 7));
  R3.toneMappingExposure = lerp(0.9, 0.55, day) + night * 0.35;
  if (bloom) { const near = Math.min(1, camD / 900); bloom.strength = lerp(lerp(0.32, 0.6, near), 0.07, day) * (sky.visible && dir.y > -0.25 && dir.y < 0.2 ? 0.35 : 1); bloom.threshold = lerp(lerp(0.82, 0.62, near), 0.97, day); bloom.radius = lerp(0.45, 0.3, day); }
  scene.background = null;
  if (force || performance.now() - envTimer > 1500) { envTimer = performance.now(); const s2 = skyScene.userData.sky; s2.material.uniforms.sunPosition.value.copy(dir); s2.material.uniforms.turbidity.value = 3.2; s2.material.uniforms.rayleigh.value = 1.9;
    if (envRT) envRT.dispose(); envRT = pmrem.fromScene(skyScene, 0, 1, 2000); scene.environment = envRT.texture; }
}
let shTick = 0, slow = 0, slowN = 0, eased = 0;
function ease(ms) { if (document.hidden || ms > 900) return; slow += ms; if (++slowN < 45) return; const m = slow / slowN; slow = slowN = 0; if (m < 38 || eased > 6) return; eased++; // the average frame is too long
  const pr = R3.getPixelRatio(), dn = (m > 70 ? [1] : [1.5, 1.2, 1]).find(v => v < pr - .05); if (aoPass && aoPass.enabled) aoPass.enabled = false; else if (dn) { R3.setPixelRatio(dn); resize(); } else if (bloom && glowOn) { glowOn = false; const g = overlay.querySelector('#cv-glow'); if (g) g.checked = false; } else { R3.setPixelRatio(.75); resize(); } }
// close by the detailed vehicles, lamps and leaves, from the air their simple stand-ins
function lodSwitch() { const h = camera.position.y, d = Math.max(h * 1.1, Math.min(h * 3, camera.position.distanceTo(controls.target))); if (Math.abs(d - (root.userData.cd || 0)) <= d * .03) return; root.userData.cd = d; for (const o of root.children) { const u = o.userData; if (u.near) o.visible = d < u.near; else if (u.far) o.visible = d >= u.far; } }
function frame(now) {
  if (!active) return; raf = requestAnimationFrame(frame);
  ease(now - last); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const t = now / 1000; U.uTime.value = t;
  if (autoTime) { tod = (tod + dt / 150) % 1; overlay.querySelector('#cv-tod').value = tod; }
  sunUpdate(false);
  controls.autoRotate = autoRot && !autoRotPause && now - lastInteract > 4000; controls.autoRotateSpeed = 0.35; controls.update(); streetStep(dt); if (!street && built.geo && built.geo.hills) { const g = built.geo.hill(camera.position.x, camera.position.z) + 16; if (camera.position.y < g) camera.position.y = g; else if (controls.autoRotate) { const n = Math.min(built.Rc * 1.2, overlook(built.geo.hills, camera.position.x, camera.position.z, controls.target.x, controls.target.z)); if (n > camera.position.y) camera.position.y += (n - camera.position.y) * Math.min(1, dt * 1.4); } } // circling by itself, the eye rises over the hills
  for (const s of systems) s.update(dt, t);
  lodSwitch(); flocks(false);
  if (!composer) makeComposer(); bloom.enabled = glowOn; if (grade) grade.uniforms.uTime.value = t; if (++shTick % 3 === 0 || shTick < 4) R3.shadowMap.needsUpdate = true; composer.render();
}
function clickPick(e) {
  const rct = canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - rct.left) / rct.width * 2 - 1, -((e.clientY - rct.top) / rct.height) * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(m, camera);
  const objs = built.landmarks.filter(l => l.obj).map(l => l.obj), hit = rc.intersectObjects(objs, true)[0]; if (!hit) return;
  let o = hit.object; while (o && !built.landmarks.find(l => l.obj === o)) o = o.parent; const lm = built.landmarks.find(l => l.obj === o); if (lm) focusLm(lm);
}
let streetIdx = 0;
function streetSpots() { // where a walk may begin: dry and open to the sky, not in a yard, room ahead and beside, houses on both hands, and something to see
  if (built.spots) return built.spots; root.updateMatrixWorld(true); const W = built.isWater || (() => false), solid = built.solid || (() => 0), out = [], stn = built.landmarks.filter(l => l.k === 'RAILSTN');
  const RW = built.onRail || (() => false), yard = built.landmarks.concat(built.minor || []).filter(l => l.obj).map(l => { const b = new THREE.Box3().setFromObject(l.obj); return { l, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, big: b.max.x - b.min.x > 420 }; }).filter(b => !b.big);
  const slab = (b, x, z, dx, dz) => { let t0 = 0, t1 = 1e9; for (const [p, d, lo, hi] of [[x, dx, b.x0, b.x1], [z, dz, b.z0, b.z1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return 1e9; continue; } let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); } return t0 > t1 ? 1e9 : t0; };
  const hit = (x, z, dx, dz, far, not) => { let m = far; for (const b of yard) if (b.l !== not) m = Math.min(m, slab(b, x, z, dx, dz)); for (let t = 1; t < m; t += 1.1) if (solid(x + dx * t, z + dz * t)) return t; return m; };
  const posts = (built.posts || []).concat(...built.leafs.map(o => o.l)), near = (x, z) => posts.filter(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 625), rc = new THREE.Raycaster(), lmO = built.landmarks.concat(built.minor || []).filter(l => l.obj).map(l => l.obj), objs = []; root.traverse(o => { if (o.isMesh || o.isInstancedMesh) objs.push(o); });
  const open = q => { rc.set(v3(q.cx, 160, q.cz), v3(0, -1, 0)); rc.far = 158.2; if (rc.intersectObjects(objs, false).length) return false; const L = Math.hypot(q.tx - q.cx, q.tz - q.cz), dx = (q.tx - q.cx) / L, dz = (q.tz - q.cz) / L; for (const a of [0, .2, -.2, .45, -.45, .75, -.75]) { const ca = Math.cos(a), sa = Math.sin(a); rc.set(v3(q.cx, 2.2, q.cz), v3(dx * ca - dz * sa, 0, dx * sa + dz * ca)); rc.far = !a ? 34 : Math.abs(a) > .7 ? 15 : Math.abs(a) > .4 ? 23 : 30; if (rc.intersectObjects(lmO, true).length) return false; } return true; }; // nothing overhead, no palace wall before one's nose
  const rate = (l, v, sg) => { const [cx, cz] = l.pt(v, 0), [qx, qz] = l.pt(v + sg * 10, 0), dx = (qx - cx) / 10, dz = (qz - cz) / 10, rr = Math.hypot(cx, cz); if (rr > built.Rc * .8 || (l.br || []).some(b => Math.abs(v - b.c) < b.r + 4) || solid(cx, cz) || W(cx, cz) || W(qx, qz) || RW(cx, cz, 8) || stn.some(q => Math.hypot(q.x - cx, q.z - cz) < 86) || yard.some(b => cx > b.x0 - 3 && cx < b.x1 + 3 && cz > b.z0 - 3 && cz < b.z1 + 3)) return null;
    const vw = hit(cx, cz, dx, dz, 170); if (vw < 26) return null; let trk = 0; for (let t = 10; t < 70; t += 10) if (RW(cx + dx * t, cz + dz * t, 6)) { trk = 1; break; } let s = -trk * 3.2 + Math.min(1, vw / 160) * 1.6 + (vw > 70 ? 1.2 : 0) + (l.quay ? 5.2 : 0) + (l.cls === 2 ? .6 : 0) - rr / built.Rc * 1.2 + (built.dOld && built.era > 2 && rr < built.Rc * built.dOld * .92 ? 4.6 : 0), w = 0, both = 0; for (let t = 12; t < Math.min(vw, 60); t += 12) if (W(cx + dx * t, cz + dz * t)) { s -= 2; break; }
    for (const u of [0, 20, 44]) { if (u > vw) break; const px = cx + dx * u, pz = cz + dz * u, a = hit(px, pz, -dz, dx, 40), b = hit(px, pz, dz, -dx, 40); w += Math.min(a, b) / 3; if (a < 38 && b < 38) both++; if (!u && Math.min(a, b) < 3.4) s -= 5; } s += both * 1.6 + (w > 5 && w < 18 ? 2.2 : 0) - (w < 4 ? 3 : 0);
    for (const a of [-.55, -.36, -.18, .18, .36, .55]) { const ca = Math.cos(a), sa = Math.sin(a), h = hit(cx, cz, dx * ca - dz * sa, dx * sa + dz * ca, 48); s += Math.min(1, h / 30) * .6 - (h < 13 ? 2.0 * (1 - h / 13) + .4 : 0); }
    for (const [x, z] of near(cx, cz)) { const px = x - cx, pz = z - cz, d = Math.hypot(px, pz), cs = (px * dx + pz * dz) / (d || 1); if (d < 2.6 || (cs > .93 && d < 15)) return null; if (cs > .95 && d < 24) s -= (1 - d / 26) * 5; else if (cs > .82 && d < 13) s -= (1 - d / 14) * 2.6; }
    let see = 0; for (const lm of built.landmarks) { if (!lm.obj || see > 1.5) continue; const lx = lm.x - cx, lz = lm.z - cz, d = Math.hypot(lx, lz), cs = (lx * dx + lz * dz) / (d || 1); if (d < 60 || d > 640 || cs < .87) continue; const clear = hit(cx, cz, lx / d, lz / d, d - 30, lm); if (clear > d - 60) see += lm.k === 'WONDER' ? 1.4 : .8; else if (lm.k === 'WONDER' && d < 520) see += .5; }
    return { cx, cz, tx: cx + dx * 120, tz: cz + dz * 120, l, v, dir: sg, sc: s + see * 1.6 }; };
  const all = []; for (const l of (built.lines || []).filter(l => l.len > 40 && l.cls !== 1).sort((a, b) => Math.abs(a.u) - Math.abs(b.u)).slice(0, 260)) for (const v of l.len > 260 ? [l.v0 + 40, l.v0 + l.len * .3, (l.v0 + l.v1) / 2, l.v0 + l.len * .7, l.v1 - 40] : l.len > 90 ? [l.v0 + 12, (l.v0 + l.v1) / 2, l.v1 - 12] : [(l.v0 + l.v1) / 2]) for (const sg of [1, -1]) { if (sg > 0 ? v + 26 > l.v1 : v - 26 < l.v0) continue; const q = rate(l, v, sg); if (q) all.push(q); }
  const pickOut = () => { all.sort((a, b) => b.sc - a.sc); out.length = 0; for (const q of all) { if (out.length >= 9 || (out.length > 1 && q.sc < 3) || (out.length > 3 && q.sc < out[0].sc - 5)) break; if (!out.some(p => Math.hypot(p.cx - q.cx, p.cz - q.cz) < 55) && open(q)) out.push(q); } }; pickOut();
  if (out.filter(q => q.sc > 4).length < 3) { for (const l of (built.lines || []).filter(l => l.len > 34).slice(0, 700)) for (let v = l.v0 + 9; v < l.v1 - 9; v += Math.max(13, l.len / 22)) for (const sg of [1, -1]) { if (sg > 0 ? v + 26 > l.v1 : v - 26 < l.v0) continue; const q = rate(l, v, sg); if (q && q.sc > -1) all.push(q); } pickOut(); } /* an old town of short lanes: look at every corner of it */
  const tiny = (built.lines || []).filter(l => l.br && l.br.some(b => b.sm)).length > 9; let bb = null; for (const l of built.lines || []) for (const b of l.br || []) { if (b.len < (tiny ? 9 : 26) || l.cls === 1) continue; const [x, z] = l.pt(b.c, 0), rr = Math.hypot(x, z); if (rr > built.Rc * .9) continue; const [ex, ez] = l.pt(b.c + 5, 0), sx = (ex - x) / 5, sz = (ez - z) / 5;
    for (const dir of [1, -1]) for (const yaw of [.95, -.95]) { const a = Math.atan2(sz * dir, sx * dir) + yaw, dx = Math.cos(a), dz = Math.sin(a); let wet = 0, see = 0; for (let t = 20; t <= 180; t += 20) if (W(x + dx * t, z + dz * t)) wet++; else if (wet) break;
      for (const lm of built.landmarks) { if (!lm.obj) continue; const lx = lm.x - x, lz = lm.z - z, d = Math.hypot(lx, lz), cs = (lx * dx + lz * dz) / (d || 1); if (d > 50 && d < 900 && cs > .86) see += (lm.k === 'WONDER' ? 1.6 : 1) * (1.3 - d / 900); }
      const sc = Math.min(3, see) * 1.4 + Math.min(5, wet) * .5 - rr / built.Rc * 2 + Math.min(1, b.len / 90); if (wet > 1 && (!bb || sc > bb.sc)) bb = { cx: x, cz: z, l, v: b.c - dir * b.len * .16, dir, yaw, sc, lat: Math.sign(yaw) * -1.6 }; } }
  if (bb) out.splice(out.length && out[0].sc > 3 ? Math.min(2, out.length) : 0, 0, bb);
  return (built.spots = out);
}
// ---------- street level: walk a real street at eye height, look around, hop to another street ----------
let street = null; const EYE = 2.5, WALK = 11, walkRay = new THREE.Raycaster();
function streetPose(S) { const [x, z] = S.l.pt(S.v, S.lat), [ax, az] = S.l.pt(S.v + S.dir * 10, S.lat), base = Math.atan2(az - z, ax - x), a = base + S.yaw, bob = S.walking ? Math.sin(S.t * 7.5) * 0.09 : 0;
  const y0 = EYE + bob + Math.max(roadY(S.l, S.v) - .1, built && built.geo && built.geo.high ? built.geo.high(x, z) : 0); return { p: v3(x, y0, z), t: v3(x + Math.cos(a) * 40, y0 + Math.tan(S.pitch) * 40, z + Math.sin(a) * 40) }; }
function streetView() { // each press picks another street
  const sp = streetSpots(); if (!sp.length) return flyCam(0, 0, 90, 0.8, 1.2);
  const spot = sp[streetIdx++ % sp.length], S = { l: spot.l, v: spot.v, dir: spot.dir || 1, lat: spot.lat || 0, yaw: spot.yaw || 0, pitch: 0.04, walking: false, t: 0, n: sp.length };
  const pose = streetPose(S), s0 = performance.now(), fromT = controls.target.clone(), fromP = camera.position.clone(); street = null; lastInteract = s0 + 1e9; autoRot = false; overlay.querySelector('#cv-rot').checked = false; controls.enabled = false;
  overlay.classList.add('street'); walkHud(S);
  (function st(now) { if (!active) return; const u = Math.min(1, (now - s0) / 1500), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(fromT, pose.t, e); camera.position.lerpVectors(fromP, pose.p, e);
    if (u < 1) requestAnimationFrame(st); else { street = S; S.walking = true; walkHud(S); } })(s0);
}
function streetStep(dt) { const S = street; if (!S) return; S.t += dt;
  if (S.walking) { const nv = S.v + S.dir * WALK * dt, [nx, nz] = S.l.pt(nv + S.dir * 6, S.lat), end = nv > S.l.v1 - 12 || nv < S.l.v0 + 12 || (built.isWater && built.isWater(nx, nz) && roadY(S.l, nv + S.dir * 6) < .2);
    S.rayT = (S.rayT || 0) + dt; let hit = false; if (S.rayT > 0.3) { S.rayT = 0; const [px, pz] = S.l.pt(S.v, S.lat), [qx, qz] = S.l.pt(S.v + S.dir * 10, S.lat); const h0 = roadY(S.l, S.v), h1 = roadY(S.l, S.v + S.dir * 10); walkRay.set(v3(px, h0 + 2.1, pz), v3(qx - px, h1 - h0, qz - pz).normalize()); walkRay.far = h0 > .2 || h1 > .2 ? 6 : 11; // something in the way: a tree, a kiosk, a wall
      hit = walkRay.intersectObjects(S.objs || (S.objs = root.children.filter(o => o.isMesh || o.isInstancedMesh)), false).some(h => h.point.y > h0 + 0.6); }
    if (end || hit) { S.dir *= -1; S.yaw = 0; S.turns = (S.turns || 0) + 1; if (S.turns > 3 && S.t < 6) { S.walking = false; walkHud(S); } } else S.v = nv; } // at the end of the street, turn round and walk back
  if (keysCv.ArrowLeft || keysCv.a) S.yaw -= dt * 1.3; if (keysCv.ArrowRight || keysCv.d) S.yaw += dt * 1.3;
  const pose = streetPose(S); camera.position.copy(pose.p); controls.target.copy(pose.t); camera.lookAt(pose.t); }
function leaveStreet(quiet) { if (!street && !overlay.classList.contains('street')) return; street = null; overlay.classList.remove('street'); controls.enabled = true; lastInteract = performance.now(); if (!quiet && built) flyCam(0, 0, built.Rc * 1.75, 0.8, 1.16); }
function walkHud(S) { let w = overlay.querySelector('#cv-walk'); if (!w) { w = document.createElement('div'); w.id = 'cv-walk'; w.className = 'cv-walk plate'; overlay.appendChild(w);
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, T = street; if (k === 'x') return leaveStreet(); if (k === 'n') return streetView(); if (!T) return;
      if (k === 'w') T.walking = !T.walking; else if (k === 'l') T.yaw -= 0.5; else if (k === 'r') T.yaw += 0.5; else if (k === 'u') { T.dir *= -1; T.yaw = 0; } walkHud(T); }); }
  w.innerHTML = `<span class="wt">🚶 <b>${esc(cityName(city, year))}, ${year}</b><i>at street level · drag to look around</i></span>
    <button class="ib" data-k="l" title="Look left" aria-label="Look left">↶</button><button class="btn" data-k="w">${S.walking ? '❚❚ Stop' : '▶ Walk'}</button><button class="ib" data-k="r" title="Look right" aria-label="Look right">↷</button>
    <button class="ib" data-k="u" title="Turn round" aria-label="Turn round">⇅</button>${S.n > 1 ? '<button class="btn" data-k="n">Another street</button>' : ''}<button class="btn" data-k="x">🛩 Back up</button>`; }
const keysCv = {};
addEventListener('keydown', e => { if (!active || !street) return; keysCv[e.key] = 1; if (e.key === 'ArrowUp' || e.key === 'w') { street.walking = true; walkHud(street); e.preventDefault(); } else if (e.key === 'ArrowDown' || e.key === 's') { street.walking = false; walkHud(street); e.preventDefault(); } else if (e.key === 'Escape') { leaveStreet(); e.stopImmediatePropagation(); } else if (e.key.startsWith('Arrow')) e.preventDefault(); }, true);
addEventListener('keyup', e => { delete keysCv[e.key]; });
let lookDrag = null;
addEventListener('pointerdown', e => { if (active && street && e.target === canvas) lookDrag = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (!lookDrag || !street) return; street.yaw += (e.clientX - lookDrag[0]) * -0.0045; street.pitch = Math.max(-0.5, Math.min(0.9, street.pitch + (e.clientY - lookDrag[1]) * 0.003)); lookDrag = [e.clientX, e.clientY]; });
addEventListener('pointerup', () => { lookDrag = null; });
function flyCam(tx, tz, dist, yaw, pitch = 1.32) { // pitch: angle from vertical
  const s0 = performance.now(), fromT = controls.target.clone(), fromP = camera.position.clone(), toT = v3(tx, 0, tz), toP = v3(tx + Math.cos(yaw) * Math.sin(pitch) * dist, Math.cos(pitch) * dist + 6, tz + Math.sin(yaw) * Math.sin(pitch) * dist); lastInteract = s0 + 6000;
  (function st(now) { const u = Math.min(1, (now - s0) / 1400), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(fromT, toT, e); camera.position.lerpVectors(fromP, toP, e); if (u < 1) requestAnimationFrame(st); })(s0);
}
function focusLm(lm) {
  const from = controls.target.clone(), to = v3(lm.x, lm.peak || 0, lm.z), off = camera.position.clone().sub(from), want = off.clone().setLength(Math.max(140, Math.min(off.length(), 420))), s0 = performance.now(); lastInteract = s0;
  (function st(now) { const u = Math.min(1, (now - s0) / 900), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(from, to, e); camera.position.copy(controls.target).add(off.clone().lerp(want, e)); if (u < 1) requestAnimationFrame(st); })(s0);
  const name = lm.name ? lm.name : lm.k === 'WONDER' ? '★ ' + lm.w.n : lm.k === 'RAILSTN' ? 'Railway station' : lm.k === 'HALL' ? 'Town hall' : lm.k === 'FAITH_LOCAL' ? ({ islam: 'Mosque', east: 'Temple and pagoda', south: 'Temple' }[built && built.site && built.site.faith] || 'Parish church') : (DISTRICTS[lm.k] || [lm.k])[0];
  const tip = overlay.querySelector('#cv-notes'); tip.dataset.focus = name; hudNotes();
}
// ---------- HUD ----------
function hud() {
  const c = city, y = year, b = built, popK = b.popK, si = snapIndex(y), pp = polAt(si, c.h);
  const live = CITIES.map(x => [x, cityPop(x, y)]).filter(x => x[1] > 0).sort((a, z) => z[1] - a[1]), rank = live.findIndex(x => x[0] === c) + 1, p50 = cityPop(c, y - 50);
  const yrs = []; for (let yy = 1700; yy <= 2060; yy += 5) yrs.push(yy);
  const country = S.countries[c.c];
  overlay.querySelector('#cv-year').textContent = y; overlay.querySelector('#cv-slider').value = y; setGrade(y);
  overlay.querySelector('#cv-card').innerHTML = `<div class="kicker">City View · ${y} · ${ERA_NAME[b.era]}${y > 2025 ? ' (projected)' : ''}</div>
    <h2 class="title">${esc(cityName(c, y))}${window.cityTag && cityTag(c, y) ? ` <span class="cv-badge">${cityTag(c, y)}</span>` : ''}</h2><div class="sub">${pp >= 0 ? `<span class="dot" style="background:${pcolor(pp)}"></span> ${esc(pdisplay(pp, y))} · ` : ''}today ${esc(country ? country.n : c.c)}</div>
    ${statBlock([[popK > 0 ? fmtN(popK * 1000) : '—', 'People'], [rank ? '#' + rank : '—', 'On the map'], [p50 > 0 && popK > 0 ? ((popK / p50 - 1) * 100).toFixed(0) + '%' : '—', '50-yr growth']])}
    ${(() => { const ps = pp >= 0 ? polityStats(pp, y) : null; if (!ps || !ps.pop || popK <= 0) return '';
      const share = Math.min(1, popK * 1000 / ps.pop), n = Math.max(1, Math.round(1 / share)), lit = Math.max(1, Math.min(20, Math.round(share * 20)));
      const fig = on => `<svg viewBox="0 0 10 16" class="${on ? 'on' : ''}"><circle cx="5" cy="3.2" r="2.6"/><path d="M1 16 V9.5 Q1 6.8 5 6.8 Q9 6.8 9 9.5 V16 Z"/></svg>`;
      return `<div class="sec">Citizens</div><div class="cv-pic"><div class="cv-pl"><span>${esc(cityName(c, y))}</span><b>${n <= 1 ? 'most' : '1 in ' + (n >= 100 ? fmtN(n) : n)} of ${esc(pdisplay(pp, y))}'s people</b></div><div class="cv-figs">${Array.from({ length: 20 }, (_, i) => fig(i < lit)).join('')}</div></div>`; })()}
    <div class="sec">Districts · click to visit</div><div class="districts">${c.d.map(d => { const D = DISTRICTS[d[0]] || [d[0], '#ccc'], on = d[1] <= y, lm = b.landmarks.find(l => l.k === d[0]); return `<span class="dchip${on ? '' : ' fut'}" style="--c:${D[1]}" ${on && lm ? `onclick="CityView.focus('${d[0]}')"` : ''}>${D[0]}<em>${on ? 'since ' : 'from '}${d[1]}</em></span>`; }).join('')}
    ${b.landmarks.filter(l => l.k === 'WONDER').map(l => `<span class="dchip" style="--c:#ffd166" onclick="CityView.focus('W:${l.w.id}')">★ ${esc(l.w.n)}</span>`).join('')}${b.landmarks.filter(l => l.sight && l.k === 'SIGHT').map(l => `<span class="dchip" style="--c:#e8dcc0" onclick="CityView.focus('S:${l.sight}')">◆ ${esc(l.name)}</span>`).join('')}</div>
    <div class="sec">Population 1700–2060</div>${spark(yrs.map(yy => cityPop(c, yy) * 1000), yrs, y)}${worksHtml()}`;
  hudNotes();
}
function worksHtml() {
  try { if (typeof mode === 'undefined' || mode !== 'campaign' || !state || typeof WORKS === 'undefined') return '';
    if (!playerCities(state.year).includes(city)) return `<div class="sec">City works</div><div class="note">Not one of your cities in ${state.year}.</div>`;
    if (Math.abs(year - state.year) > 4) return `<div class="sec">City works</div><div class="note">Return to ${state.year} to build here.</div>`;
    const ic = w => typeof iconFor === 'function' ? `<i class="ic">${iconFor(w.id)}</i>` : '';
    return `<div class="sec">City works · ⚒ ${fmtP(state.prod)} stored</div><div class="works">` + WORKS.map(w => { const st = workStatus(city, w);
      if (st.built) return `<div class="wk done">${ic(w)}<b>✓ ${esc(w.n)}</b><em>built ${st.built}</em></div>`;
      if (st.lock) return `<div class="wk lock">${ic(w)}<b>${esc(w.n)}</b><em>${esc(st.lock)}</em></div>`;
      return `<div class="wk">${ic(w)}<b>${esc(w.n)}</b><em>${esc(w.d)}</em><button ${state.prod >= st.cost ? '' : 'disabled'} onclick="CityView.buildHere('${w.id}')">Build · ${fmtP(st.cost)} ⚒</button></div>`; }).join('') + '</div>';
  } catch (e) { return ''; } }
function buildHere(id) { if (!city || typeof buildWork !== 'function') return; if (buildWork(city.n, id)) { setYear(year); const w = WORKS.find(x => x.id === id); const lm = { park: null }[id]; overlay.querySelector('#cv-notes').dataset.focus = 'Built: ' + w.n; hudNotes(); } }
function hudNotes() { const el = overlay.querySelector('#cv-notes'), f = el.dataset.focus; el.innerHTML = (f ? `<div class="cv-focus">📍 ${esc(f)}</div>` : '') + `<div class="kicker">What you're seeing</div>` + [...new Set(built.notes)].map(n => `<div>· ${esc(n)}</div>`).join('') + `<div class="note">Generated from this city's real population, districts and geography for ${year}. ${built.realStreets ? 'Streets and blocks follow today\'s real plan (map data © OpenStreetMap contributors); the buildings on them are illustrative.' : 'Buildings and street layout are illustrative, not a survey.'}</div>`; }
function focus(k) { const lm = k.startsWith('S:') ? built.landmarks.find(l => l.sight === k.slice(2)) : k.startsWith('W:') ? built.landmarks.find(l => l.k === 'WONDER' && l.w.id === k.slice(2)) : built.landmarks.find(l => l.k === k); if (lm) focusLm(lm); }

// ---------- open / close ----------
let openSeq = 0; // closing (or opening another city) while one is still loading cancels the first
async function open(c, y) {
  if (window.HAS_GL === false) { window.toast ? toast(`🏙 ${cityName(c, y || view.year)}: walking the city needs WebGL, which this browser has switched off.`) : console.warn('Walking the city needs WebGL.'); return; }
  try { window.Sound && Sound.fx('whoosh'); } catch (e) {}
  if (!R3) { try { init(); } catch (e) { console.warn('city view unavailable:', e && e.message); window.toast && toast('Walking the city needs WebGL, which this browser has switched off.'); return; } }
  overlay.classList.add('open'); document.body.classList.add('cv-open'); overlay.querySelector('#cv-card').innerHTML = '<div class="kicker">Loading the city…</div>'; { const yy = Math.round(y || view.year); overlay.querySelector('#cv-year').textContent = yy; overlay.querySelector('#cv-slider').value = yy; }
  const seq = ++openSeq; await loadGeo(c); await Promise.all([loadStreets(c), loadCore(c), loadHills(c)]); if (seq !== openSeq) return;
  city = c; year = Math.round(y || view.year); active = true; overlay.classList.add('open'); document.body.classList.add('cv-open');
  overlay.querySelector('#cv-notes').dataset.focus = ''; resize(); emitters = []; build(c, year);
  const Rc = built.Rc; controls.target.set(0, 0, 0); controls.maxDistance = Math.max(1200, Rc * 7);
  const away = built.away ?? (built.site.water ? Math.atan2(-built.site.water.z, -built.site.water.x) : 0.8); // look from land towards the water, or up at the mountains
  { // the eye stands over the edge of the town, the town in the middle of the picture (a harbour town lies to one side of its map), and looks up far enough to show the tops of the mountains
    let n = 0, cx = 0, cz = 0, sp = 0; const bl = built.blocks || []; for (const b of bl) if (b.d < 1) { n++; cx += b.x; cz += b.z; } if (n > 12) { cx = cx / n * .62; cz = cz / n * .62; for (const b of bl) if (b.d < 1) sp += (b.x - cx) ** 2 + (b.z - cz) ** 2; sp = Math.sqrt(sp / n); } else { cx = cz = 0; sp = Rc * .7; }
    const HL = built.geo.hills, D0 = Rc * 1.4 * Math.max(.80, Math.min(1, sp / (Rc * .60))), T = controls.target; T.set(cx, Rc * .05, cz); camera.position.set(cx + Math.cos(away) * D0, (Rc * .38 + 54) * Math.max(.88, D0 / (Rc * 1.4)), cz + Math.sin(away) * D0);
    if (HL) { camera.position.y = Math.max(camera.position.y, Math.min(Rc * 1.1, overlook(HL, camera.position.x, camera.position.z, cx, cz))); const H0 = camera.position.y; let up = -1; for (const e of [-.3, -.15, 0, .15, .3]) for (let R2 = D0 + Rc * .3; R2 < HL.Rmax; R2 *= 1.07) { const a = away + Math.PI + e, h = HL.h(camera.position.x + Math.cos(a) * R2, camera.position.z + Math.sin(a) * R2); if (h > 20) up = Math.max(up, Math.atan((h - H0) / R2)); }
      const half = camera.fov * Math.PI / 360, pitch = Math.atan((H0 - T.y) / D0), want = half * .84 - up; if (up > -1 && pitch > want) T.y = Math.min(H0 * .8, H0 - Math.tan(Math.max(want, pitch * .52)) * D0); }
    if (built.thick) { const C2 = camera.position, half = camera.fov * Math.PI / 360, hw = Math.tan(half) * camera.aspect, W = []; for (const w of built.thick) for (let i = 0; i < w.F.n; i++) { const o = i * 16, M = w.F.M; W.push([M[o + 12], M[o + 13] + 12 * M[o + 5], M[o + 14], w, i]); }
      const look = f => { const D = Math.hypot(T.x - C2.x, T.z - C2.z) || 1, ux = (T.x - C2.x) / D, uz = (T.z - C2.z) / D, low = Math.tan(Math.atan((C2.y - T.y) / D) + half * .42); for (const q of W) { const ax = q[0] - C2.x, az = q[2] - C2.z, fw = ax * ux + az * uz; if (fw < 3 || fw > D * .9 || Math.abs(ax * uz - az * ux) > fw * hw + 12) continue; const over = q[1] + low * fw - C2.y; if (over > 0) f(over, q); } };
      for (let k = 0; k < 2; k++) { let m = 0; look(o => { m = Math.max(m, o); }); C2.y += Math.min(m, Rc * .22 + 8); } look((o, [, , , w, i]) => { (w.F.skip || (w.F.skip = new Uint8Array(w.F.n)))[i] = 1; (w.gone || (w.gone = new Set())).add(i); w.F.dirty = 1; }); } // no wood stands in the way of the first look: the eye climbs, and what still hides the town is felled
    for (const l of built.landmarks) if (l.k === 'WONDER' && l.obj) { const h = new THREE.Box3().setFromObject(l.obj).max.y; if (h > 60 && Math.hypot(l.x - cx, l.z - cz) < Rc * 1.2) built.tops.push([l.x, h, l.z]); }
    if (built.tops.length) { const v = new THREE.Vector3(); for (let i = 0; i < 18; i++) { camera.lookAt(T); camera.updateMatrixWorld(); let m = -1; for (const p of built.tops) { v.set(p[0], p[1], p[2]).project(camera); if (v.z < 1) m = Math.max(m, v.y); } if (m < .88) break; camera.position.x += (camera.position.x - T.x) * .045; camera.position.z += (camera.position.z - T.z) * .045; camera.position.y += (camera.position.y - T.y) * .03; T.y += Rc * .016; } } // step back until the tops of the towers are in the picture
    built.view = [...camera.position.toArray(), ...T.toArray()]; }
  if (!seasonSet) { season = built.site.lat < 0 ? '355' : '172'; const q = overlay.querySelector('#cv-season'); if (q) q.value = season; } // midsummer on either side of the equator
  tod = bestHour(away); autoTime = overlay.querySelector('#cv-auto').checked; sunUpdate(true); hud(); last = performance.now(); raf = requestAnimationFrame(frame);
}
function close() { if (!overlay) return; openSeq++; leaveStreet(true); setTimeout(() => window.dispatchEvent(new Event('cityview-close')), 0); const cw = overlay.querySelector('#cv-cmpw'); if (cw._stopLapse) cw._stopLapse(); cw.className = 'cv-cmpw'; active = false; cancelAnimationFrame(raf); if (playT) togglePlay(); overlay.classList.remove('open'); document.body.classList.remove('cv-open'); clearScene(); if (typeof draw === 'function') draw(); }
window.cityStyle = (c, y) => { if (y !== undefined && AS[c.n]) { const s = styled(c, y); if (s !== c) { const k = '_r' + s.c + s.asReg; return c[k] || (c[k] = (() => { try { return siteOf(s, y).reg; } catch (e) { return 'med'; } })()); } } return c._reg || (c._reg = (() => { try { return siteOf(c).reg; } catch (e) { return 'med'; } })()); }; // the city's regional building style, for the world map's city models too
window.CityView = { _site: siteOf, _dbg: () => ({ flocks: FLOCK, systems, pass: { ao: aoPass, bloom, grade, composer }, lite, thing, hour: () => bestHour(Math.atan2(camera.position.z - controls.target.z, camera.position.x - controls.target.x)), walk: k => { const sp = streetSpots(), q = sp[k % Math.max(1, sp.length)]; if (!q) return 0; controls.enabled = false; street = { l: q.l, v: q.v, dir: q.dir || 1, lat: q.lat || 0, yaw: q.yaw || 0, pitch: .06, walking: false, t: 0, n: sp.length }; controls.target.copy(streetPose(street).t); return sp.length; }, unwalk: () => { street = null; controls.enabled = true; }, camera, controls, R3, scene, spots: streetSpots, still: () => { autoTime = false; autoRot = false; last = performance.now(); shTick = 0; root.userData.cd = 0; envTimer = 0; }, time: t => { tod = t; }, info: () => ({ calls: R3.info.render.calls, tris: R3.info.render.triangles, geos: R3.info.memory.geometries }) }), buildHere, thenNow, _built: () => built, _top: (h = 1900) => { controls.target.set(0, 0, 0); camera.position.set(0, h, 1); controls.update(); },  open, close, focus, get active() { return active; } };
