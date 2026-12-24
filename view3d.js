// ===================== 3D VIEW (three.js) =====================
// A sculpted landscape from real elevation (terrain3d.js), towns sized by city population,
// water, weather and sun shadows. Shares all data & panels with the 2D map.
import * as THREE from 'three';
import { MapControls } from './vendor/jsm/controls/MapControls.js';
import { LineSegments2 } from './vendor/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from './vendor/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from './vendor/jsm/lines/LineMaterial.js';
import { buildTerrain, paintTerrain, paintBorders, paintHighlight, paintTowns, paintFarms, tickTerrain, SEA } from './terrain3d.js?v=fa798e47dc';
import { Flock, townGeos, townMat, townU, wayMat, wayMesh, wayU, vehicles, ships, works } from './mapkit.js?v=5dfc4cc9b2';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';
import { wonderGeo, wonderMat, wonderU } from './wonders3d.js?v=f11ab49e20';
import { SIGHTS, SIZE, markGeo, markHas } from './marks.js?v=9022324546';

const FOV = 38;
let TW = null, WK = null; let renderer, scene, camera, controls, glCanvas, labelBox;
let TOP, LAND; // LAND: the terrain; TOP: ground (or water) level at each hex centre
let sun, skyFog = new THREE.Color();
let zoomTo = null, labelPrev = new Set(), depthKey = '';
let selLine, hemi, nightPts = null, nightKey = '', nightMat = null;
let keys = {}, active = false, raf = 0, t0 = performance.now();
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpY = new THREE.Vector3(0, 1, 0);

const gyC = new Map(), groundC = (x, z) => { const k = Math.round(x * 3) * 131072 + Math.round(z * 3); let v = gyC.get(k); if (v === undefined) { if (gyC.size > 300000) gyC.clear(); gyC.set(k, v = groundAt(x, z)); } return v; }; // heights already looked up: towns and villages ask for the same spots again and again
const groundAt = (x, z) => LAND ? LAND.surfaceAt(x, z) : 0;

function init() {
  glCanvas = document.createElement('canvas'); glCanvas.id = 'gl';
  document.body.insertBefore(glCanvas, document.getElementById('map').nextSibling);
  labelBox = document.createElement('div'); labelBox.id = 'labels3d'; document.body.insertBefore(labelBox, glCanvas.nextSibling);
  renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d1b2c');
  scene.fog = new THREE.Fog('#0d1b2c', 3000, 20000);
  camera = new THREE.PerspectiveCamera(FOV, 1, 5, 60000);
  controls = new MapControls(camera, glCanvas);
  controls.enableDamping = true; controls.dampingFactor = 0.12; controls.screenSpacePanning = false;
  controls.minDistance = 120; controls.maxDistance = 16000; controls.maxPolarAngle = 1.2; controls.minPolarAngle = 0.12;
  controls.zoomSpeed = 1.2; controls.addEventListener('change', () => { requestRender(); });

  hemi = new THREE.HemisphereLight('#d8e8ff', '#3b2e1e', 1.1); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff0d6', 2.2); sun.castShadow = true;
  { const n = Math.min(innerWidth, innerHeight) < 600 ? 2048 : 4096; sun.shadow.mapSize.set(n, n); } sun.shadow.bias = -0.0012; sun.shadow.normalBias = 2.5;
  scene.add(sun); scene.add(sun.target);

  if (G.world) { // graticule on the sea: parallels and meridians every 30 degrees, the equator, tropics and polar circles a little brighter, and the edge of the map
    const seg = (pts, arr) => { for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; if (Math.abs(a[0] - b[0]) > HW * 8) continue; arr.push(a[0], -1.1, a[1], b[0], -1.1, b[1]); } };
    const par = la => { const p = []; for (let lo = -169; lo <= 191; lo += 2) p.push(projectLL(lo > 180 ? lo - 360 : lo, la)); return p; }, mer = lo => { const p = []; for (let la = -56; la <= 84; la += 2) p.push(projectLL(lo, la)); return p; };
    const thin = [], bold = [];
    for (const la of [-30, 30, 60]) seg(par(la), thin); for (let lo = -150; lo <= 180; lo += 30) seg(mer(lo), thin);
    for (const la of [0, 23.44, -23.44, 66.56]) seg(par(la), bold); seg(mer(-168.999), bold); seg(mer(190.999 - 360), bold);
    const mk = (arr, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: op, depthWrite: false })); l.renderOrder = 2; scene.add(l); };
    mk(thin, 0.10); mk(bold, 0.22); }

  LAND = buildTerrain(scene, { wayMat, wayMesh }); TOP = new Float32Array(N); for (let i = 0; i < N; i++) TOP[i] = TER[i] === 0 ? SEA : groundAt(HX[i], HY[i]);
  { const G_ = townGeos(), mat = townMat(); TW = {}; for (const k in G_) TW[k] = new Flock(scene, G_[k], mat, { roof: true }); } // the buildings of the towns
  buildShips(); buildTransport(); buildImprovements(); applyNight();
  const lm = (w, c) => { const m = new LineMaterial({ linewidth: w, vertexColors: !c, color: c || 0xffffff, worldUnits: false, transparent: true, depthTest: true }); return m; };
  selLine = new LineSegments2(new LineSegmentsGeometry(), lm(3.5, 0xffffff)); selLine.renderOrder = 5; scene.add(selLine);
  // cities & wonders
  buildWonders();

  // picking
  let down = null;
  // smooth wheel zoom toward the cursor (the controls' own wheel zoom jumps a notch at a time)
  window.addEventListener('wheel', e => { if (!active || e.target !== glCanvas) return; e.preventDefault(); e.stopImmediatePropagation();
    const r = glCanvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(m, camera);
    const hit = new THREE.Vector3(); if (!rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) hit.copy(controls.target);
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY, cur = zoomTo ? zoomTo.d : camera.position.distanceTo(controls.target);
    zoomTo = { d: Math.min(controls.maxDistance, Math.max(controls.minDistance, cur * Math.exp(Math.max(-300, Math.min(300, dy)) * 0.0016))), a: hit }; requestRender(); }, { capture: true, passive: false });
  glCanvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; zoomTo = null; });
  glCanvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; pick(e); });
  window.addEventListener('resize', () => { if (active) resize3d(); });
  window.addEventListener('keydown', e => { if (!active) return; if (['w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && !/input|select|textarea/i.test(e.target.tagName)) { keys[e.key] = 1; requestRender(); } });
  window.addEventListener('keyup', e => { delete keys[e.key]; });
}

// ---------- dynamic layers ----------
let kColors = '', kBorders = '', kCities = '', kHL = null, kSel = -2;
function updateColors() {
  const t = view.year, si = snapIndex(t), key = view.lens + ':' + (view.lens === 'political' || view.lens === 'terrain' ? si : Math.round(t)) + ':' + view.ovVer;
  if (key === kColors) return; kColors = key;
  paintTerrain(LAND, si, t);
}
// one side of a hex, laid over the ground in four short pieces
function edgeSeg(i, j, inset, lift) {
  const a = Math.atan2(HY[j] - HY[i], HX[j] - HX[i]), r = R * 0.985, cx = HX[i] - Math.cos(a) * inset, cz = HY[i] - Math.sin(a) * inset, o = [];
  const x0 = cx + Math.cos(a - Math.PI / 6) * r, z0 = cz + Math.sin(a - Math.PI / 6) * r, x1 = cx + Math.cos(a + Math.PI / 6) * r, z1 = cz + Math.sin(a + Math.PI / 6) * r; let px = x0, pz = z0, py = groundAt(x0, z0) + lift;
  for (let k = 1; k <= 4; k++) { const f = k / 4, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f, y = groundAt(x, z) + lift; o.push(px, py, pz, x, y, z); px = x; py = y; pz = z; }
  return o;
}
function updateBorders() {
  const si = snapIndex(view.year), key = view.lens + ':' + si + ':' + view.ovVer; if (key === kBorders) return; kBorders = key; paintBorders(LAND, si);
}
function outline(set, lift) {
  const pos = []; const S = set instanceof Set ? set : new Set(set);
  for (const i of S) for (const j of neighbors(i)) if (!S.has(j)) pos.push(...edgeSeg(i, j, 0, lift));
  const g = new LineSegmentsGeometry(); if (pos.length) g.setPositions(pos); return g;
}
function updateHL() {
  if (view.highlight !== kHL) { kHL = view.highlight; paintHighlight(LAND, kHL); } // drawn on the ground by the terrain's shader
  if (view.sel !== kSel) { kSel = view.sel; selLine.geometry.dispose(); selLine.geometry = outline(kSel != null ? [kSel] : [], 2.2); selLine.visible = kSel != null; }
}
// Towns are laid out street by street on a small grid, in the building style of the region and the age: a church, mosque, temple or pagoda at the heart,
// close blocks round it, houses and trees further out, city walls in the early years, mills in the industrial towns, towers from the 1900s on, a harbour where there is water.
const TSTY = {
  north: { sky: 0.5, w: ['#e8dcc4', '#d9c8a6', '#b86a4c', '#efe7d4', '#a65e44', '#cdb894'], r: ['#8a4634', '#6e4438', '#5a5f66', '#9c5238'], h: ['gab', 'gab', 'hip'], m: 'church', mr: ['#59615f', '#4f6a60'] },
  med: { sky: 0.42, w: ['#f0dfba', '#e8c894', '#f4e8cc', '#e2b488', '#efd9b0'], r: ['#b8593a', '#c46a44', '#a84f34'], h: ['hip', 'gab', 'hip', 'flat'], m: 'basil', mr: ['#b8593a', '#a86a4a'] },
  na: { sky: 1.2, w: ['#ebe2ce', '#b56a4a', '#d8c8a8', '#a5573c', '#f0ece0'], r: ['#5a4a42', '#6b5548', '#4a5058', '#7a4a3a'], h: ['gab', 'gab', 'hip'], m: 'church', mr: ['#4a5058'] },
  latam: { sky: 0.85, w: ['#f2e2bc', '#e8b98a', '#d98a66', '#f4ead2', '#8fbab4', '#e6a89c'], r: ['#b8593a', '#c46a44'], h: ['hip', 'flat', 'gab'], m: 'basil', mr: ['#b8593a', '#c9a050'] },
  ortho: { sky: 0.55, w: ['#ead9b4', '#d9b98c', '#efe6cf', '#b9c8b0', '#c99a78'], r: ['#4f7a68', '#7a4a3a', '#5f7a5a', '#8a5a44'], h: ['gab', 'hip', 'gab'], m: 'onion', mr: ['#4f8a6a', '#3f6f8f'] },
  islam: { sky: 0.7, w: ['#e8d4a8', '#dcc398', '#f0e2c2', '#d2b888', '#e6cba0'], r: ['#e2cfa4', '#d8c292', '#e8d8b4'], h: ['flat', 'flat', 'flat'], m: 'mosque', mr: ['#6fa9b4', '#8a9aa0', '#5f9a8a'], arid: 1 },
  south: { sky: 0.7, w: ['#f0dfba', '#e6c490', '#e2a878', '#f2e8d0', '#c9d8c4'], r: ['#b5623f', '#a8553a', '#e8dcc0'], h: ['flat', 'hip', 'flat'], m: 'shikhara', mr: ['#dcc08c', '#e6d2aa', '#d9b07a'] },
  east: { sky: 1.25, w: ['#efe6d2', '#e2d4b6', '#a3704c', '#d8cab0'], r: ['#4f555c', '#5c636a', '#454a50', '#6b7278'], h: ['tier', 'tier', 'gab'], m: 'pagoda', mr: ['#4a5560', '#3f6f5f', '#8a4434'] },
  africa: { sky: 0.5, w: ['#c98f5a', '#b87c4a', '#d8a870', '#c08452'], r: ['#b5954e', '#9c7f44', '#c4a45c'], h: ['hut', 'hut', 'flat'], m: 'palace', mr: ['#a8623c'], arid: 1 } };
const PITCH = 3.5, HOUSES = ['gab', 'hip', 'flat', 'tier', 'hut', 'tree', 'wall', 'slab', 'block'], townAngle = c => (c.k * 7 + 3) % 16; let smoke = [], ports = [];
function updateCities() {
  let nw = 0; for (const w of WONDERS) if (wonderOwner(w, view.year) && !(w.until && view.year >= w.until)) nw++;
  const t = view.year, key = (window.cityStyle ? 'r' : '') + Math.round(t / 3) + ':' + nw + ':' + (t < 1812) + (t < 1850) + (t < 1905) + (t < 1925) + (t < 1950) + ':' + (view.playerHexes ? view.playerHexes.length : 0) + ':' + (state ? Object.keys(state.wonders).length : 0) + ':' + snapIndex(t) + ':' + view.ovVer;
  if (key === kCities) return; kCities = key;
  const cache = new Map(), col = s => { let v = cache.get(s); if (!v) cache.set(s, v = new THREE.Color(s)); return v; }, jit = new THREE.Color(), jr = new THREE.Color(), towns = [], rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
  placeWonders(t); const room = {}; for (const u of wSpots) (room[u.h] = room[u.h] || []).push(u); for (const k in TW) TW[k].begin(); smoke = []; ports = [];
  const modernise = Math.max(0, Math.min(1, (t - 1925) / 70)), GLASS = ['#b9d2e4', '#dfe5ea', '#9cc0d6', '#ece8de', '#c9b48e', '#a8d0cc', '#f2f2ee', '#8fb0cc'], STONE = ['#d9cbae', '#c9b592', '#b89a78', '#e2d8c4'];
  for (const c of CITIES) { const popK = cityPop(c, t); if (popK < 1) continue; const free = room[c.h], h = c.h, cx = HX[h] + (c.x - HX[h]) * .25, cz = HY[h] + (c.y - HY[h]) * .25, lg = Math.log10(popK + 1), size = Math.min(.74, .20 + lg * .135), rr = R * size, mine = !!(view.playerHexSet && view.playerHexSet.has(h));
    const reg = window.cityStyle ? window.cityStyle(c, t) : 'med', st = TSTY[reg] || TSTY.med, ai = townAngle(c), th = ai * .0981748, ca = Math.cos(th), sa = Math.sin(th); towns.push({ h, x: cx, z: cz, size, modern: t >= 1925, mine, ang: ai, arid: !!st.arid && t < 1960 });
    const put = (k, gx, gz, sx, sy, sz, wc, rc, turn = 0, v = 0) => { const x = cx + PITCH * (ca * gx + sa * gz), z = cz + PITCH * (-sa * gx + ca * gz), y = groundC(x, z); if (y < SEA + .8 || free && free.some(u => Math.hypot(x - u.x, z - u.z) < u.rad * .92 + 1.4)) return null; TW[k].add(x, y - .25, z, th + turn, sx, sy + .25, sz, jit.copy(col(wc)).multiplyScalar(1 + v * 2.4), jr.copy(col(rc)).multiplyScalar(1 + v * 2)); return [x, y, z]; };
    const tk = (st.sky || 1) * (t < 1985 && (reg === 'east' || reg === 'islam') ? .45 : 1), Hmax = 4 + lg * lg * (t > 1880 ? 2.7 : 1.6) * (.45 + .55 * tk), high = t < 1905 ? 0 : Math.round(Math.max(0, lg - 1.7) * (t < 1950 ? 2.2 : t < 1990 ? 5 : 8) * tk), ind = (c.d || []).some(d => (d[0] === 'INDUSTRY' || d[0] === 'MOTOR' || d[0] === 'MINING') && d[1] <= t) && t >= 1790 && t < 1990, cap = (c.d || []).some(d => d[0] === 'GOV' && d[1] <= t);
    const m = Math.ceil(rr / PITCH), cells = []; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) { const d = Math.hypot(i, j) * PITCH; if (d < rr * (.86 + .16 * rnd(c.k + i * 31, j + 5))) cells.push([i, j, d + rnd(c.k + i, j * 7) * 1.4]); } cells.sort((a, b) => a[2] - b[2]);
    // the heart of the town: its great church, mosque, temple or palace
    const ms = Math.min(5.6, 2.6 + lg * .8), main = lg > .75 ? cap && lg > 1.6 && c.k % 2 ? 'palace' : st.m : null; let taken = 0;
    if (main) { const far = high > 2 ? 1 + Math.ceil(m * .45) : 0, a = (c.k % 4) * Math.PI / 2 + .78; put(main, Math.round(Math.cos(a) * far), Math.round(Math.sin(a) * far), ms, ms * (main === 'church' ? 1.55 : main === 'pagoda' ? 1.5 : main === 'shikhara' ? 1.35 : main === 'palace' ? .95 : 1.12), ms, main === 'mosque' || main === 'basil' ? '#efe6d2' : reg === 'east' ? '#b5442f' : reg === 'ortho' ? '#f2ecdc' : st.w[c.k % st.w.length], st.mr[c.k % st.mr.length], (c.k % 4) * Math.PI / 2); taken = far * 100 + c.k % 4; if (lg > 2.3 && t < 1960) { const b = a + 2.1, q = Math.ceil(m * .55); put(st.m, Math.round(Math.cos(b) * q), Math.round(Math.sin(b) * q), ms * .66, ms * .9, ms * .66, st.w[(c.k + 1) % st.w.length], st.mr[(c.k + 1) % st.mr.length], Math.PI / 2); } }
    const fx = main ? Math.round(Math.cos((c.k % 4) * Math.PI / 2 + .78) * (high > 2 ? 1 + Math.ceil(m * .45) : 0)) : 99, fz = main ? Math.round(Math.sin((c.k % 4) * Math.PI / 2 + .78) * (high > 2 ? 1 + Math.ceil(m * .45) : 0)) : 99, clear = ms > 3.6 ? 1.05 : .5; let up = 0;
    for (let q = 0; q < cells.length; q++) { const [i, j, d] = cells[q], e = c.k * 53 + i * 131 + j * 17, h1 = rnd(e, 1), h2 = rnd(e, 2), h3 = rnd(e, 3), u = d / rr; if (Math.hypot(i - fx, j - fz) < clear) continue;
      if (up < high && (up < 2 || h1 < .64)) { up++; const w = 2.2 + 1.1 * h1, hh = Hmax * (up === 1 ? 1 : .36 + .56 * h2 * (1.1 - u)); const kind = t < 1950 ? 'step' : h3 < .62 ? 'tower' : h3 < .74 ? 'taper' : h3 < .86 ? 'step' : 'slab'; put(kind, i, j, kind === 'slab' ? w * .9 : w, hh, kind === 'slab' ? w * 1.2 : w * (.8 + .3 * h2), t < 1950 ? STONE[(h1 * 97 | 0) % 4] : GLASS[(h1 * 97 | 0) % 8], '#6b7278', (h2 * 4 | 0) * Math.PI / 2, (h3 - .5) * .1); continue; }
      if (h1 < .06 + (t > 1880 ? .05 : 0) && u > .2) { put('wall', i, j, 2.9, .10, 2.9, '#5f8a3f', '#5f8a3f'); for (let k = 0; k < 3; k++) { const a = k * 2.1 + h2 * 6; put('tree', i + Math.cos(a) * .25, j + Math.sin(a) * .25, 1.5, 1.9 + h3, 1.5, ['#4f7d38', '#6a9444', '#3f6f34'][k], '#000', a); } continue; } // a green square
      if (h2 > .97 - (1 - u) * .05 && u < .9) continue; const tn = (h2 * 4 | 0) * Math.PI / 2, wc = st.w[(h3 * 89 | 0) % st.w.length], rc = st.r[(h1 * 71 | 0) % st.r.length], v = (h2 - .5) * .09;
      if (t >= 1955 && lg > 2.2 && u > .45 && h3 < (reg === 'ortho' || reg === 'east' ? .36 : .14)) { put('slab', i, j, 1.75, 4.2 + 4.5 * h1 + lg * .7, 2.4, ['#d9d4c8', '#c9ccd0', '#d8c9b0', '#b9c2c6'][(h1 * 37 | 0) % 4], '#8a8f94', tn, v); continue; }
      if (t >= 1840 && lg > 1.9 && u < .30 + lg * .07 && reg !== 'africa' || t >= 1960 && u < .4) { const nw = modernise > .3 && h3 < modernise * .6; put(nw ? 'flat' : 'block', i, j, 2.7, 2.7 + 1.6 * h1 + (t > 1900 ? lg * .45 : 0), 2.7, nw ? ['#d9d6cc', '#c9b89a', '#b9c2c6', '#e6dcc8'][(h2 * 53 | 0) % 4] : wc, nw ? '#9a9a94' : rc, tn, v); continue; }
      const kind = h3 < modernise * (reg === 'africa' || reg === 'east' || reg === 'south' ? .75 : .2) ? 'flat' : st.h[(h2 * 61 | 0) % st.h.length], big = 1 - .22 * u, two = u < .55 || h1 > .5;
      put(kind, i + (h1 - .5) * .12, j + (h2 - .5) * .12, (kind === 'gab' ? 2.5 : 2.2) * big, (kind === 'flat' ? 1.5 : 2.0) + .7 * h1 + (two ? .5 : 0), 2.0 * big, wc, kind === 'flat' && !st.arid && reg !== 'south' ? '#a49a88' : rc, tn, v);
      if (u > .55 && h1 < .5 && reg !== 'islam') put('tree', i + .42, j + .36, 1.2 + h3 * .6, 1.5 + h2 * .7, 1.2 + h3 * .6, ['#5a8a3f', '#4a7a38', '#719a48'][(h2 * 31 | 0) % 3], '#000'); }
    // walls of the early towns
    if (t < 1812 && lg > 1.45 && reg !== 'na' && reg !== 'latam' && reg !== 'africa') { const n = Math.max(10, Math.round(rr * .8)), q = rr / PITCH * 1.02, wc = reg === 'islam' || reg === 'south' ? '#d8bf92' : reg === 'east' ? '#a8a296' : '#c3b698'; for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, am = (a0 + a1) / 2; if (k % Math.round(n / 4) !== 0) put('wall', Math.cos(am) * q, Math.sin(am) * q, .8, 1.25, 2 * q * PITCH * Math.sin(Math.PI / n) * 1.04, wc, wc, -am); put('wall', Math.cos(a0) * q, Math.sin(a0) * q, 1.35, 2.0, 1.35, wc, wc, -a0); } }
    if (ind) for (let k = 0; k < (lg > 2.4 ? 3 : 2); k++) { const a = c.k * 1.7 + k * 2.2, q = rr / PITCH * (.80 + .12 * (k % 2)), p = put('mill', Math.cos(a) * q, Math.sin(a) * q, 3.3, 4.4, 3.3, ['#a8553a', '#9a5a44', '#b07a5a'][k % 3], '#5a5f66', (k + c.k) % 4 * Math.PI / 2); if (p) { const tn = th + (k + c.k) % 4 * Math.PI / 2; smoke.push([p[0] + 3.3 * (.62 * Math.cos(tn) - .55 * Math.sin(tn)), p[1] + 4.7, p[2] + 3.3 * (-.62 * Math.sin(tn) - .55 * Math.cos(tn)), 1]); } }
    if ((c.d || []).some(d => d[0] === 'PORT' && d[1] <= t)) { let best = null; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832; for (let q = rr * .7; q < R * 1.5; q += 1.4) { const x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; if (groundAt(x, z) < SEA + .25) { if ((!best || q < best[0]) && !(free && free.some(u => Math.hypot(x - u.x, z - u.z) < u.rad + 5))) best = [q, a, x, z]; break; } } } if (best) ports.push([best[2] - Math.cos(best[1]) * 1.5, best[3] - Math.sin(best[1]) * 1.5, -best[1], lg, c.k]); } }
  for (const k in TW) TW[k].end(); paintTowns(LAND, towns); placePorts(t);
}

// ---------- wonders: the model of each stands beside its town, or alone where it was built; from far off a gold medallion marks it ----------
const WWET = new Set(['liberty', 'operahouse', 'oresund', 'great_belt', 'delta_works', 'afsluitdijk', 'golden_gate', 'ponte25', 'bosphorus', 'harbourbridge', 'brooklyn', 'dolmabahce', 'cristoredentor']), wNight = { value: 0 }, wTime = { value: 0 };
const WSIZE = { encyclopedie: .5, moscow_metro: .55, brandenburg: .75, concorde: .75, teatroamazonas: .8, bellas_artes: .85, lmr: .9, liberty: .7, apollo: .9 }, WTALL = { eiffel: 1.35, empire_state: 1.6, cn_tower: 1.75, skytree: 1.75, liberty: .8, apollo: 1.2, cologne: 1.0, mole: 1.0 }; // the small ones stay small, the famous towers stand over the roofs
let wGroup, wPins, wMatl, wSpots = [], wpool = []; const NOGEO = new THREE.BufferGeometry(); NOGEO.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); NOGEO.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
function buildWonders() {
  wGroup = new THREE.Group(); scene.add(wGroup); wMatl = wonderMat(null, { u: { uWNight: wNight, uWT: wTime }, extra: 'diffuseColor.rgb = pow(diffuseColor.rgb, vec3(.80)) * 1.05;' }); // the side in the shade is seen as well: the sun stands behind the map
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(26, 22, 4, 32, 32, 28); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(.45, '#eac15a'); gr.addColorStop(1, '#a8761c');
  g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fillStyle = '#0d1524'; g.fill(); g.beginPath(); g.arc(32, 32, 24, 0, 7); g.fillStyle = gr; g.fill(); if (window.drawIcon) drawIcon(g, 'wonder', 32, 32, 32, '#2a1a06');
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); wPins = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 17 * Math.min(2, window.devicePixelRatio || 1), sizeAttenuation: false, transparent: true, depthWrite: false, depthTest: false, alphaTest: .05, fog: false, toneMapped: false })); wPins.material.map.colorSpace = THREE.SRGBColorSpace; wPins.frustumCulled = false; wPins.renderOrder = 7; scene.add(wPins);
}
function placeWonders(t) {
  const by = {}, TAU = Math.PI * 2; wSpots = [];
  for (const w of WONDERS) { if (!wonderOwner(w, t) || (w.until && t >= w.until)) continue; const o = wonderGeo(w.id, t); if (!o) continue; const mv = (w.site || []).filter(m => t >= m[0]).pop(), [x, z] = wonderXY(w), h = pickHex(x, z); if (h >= 0) (by[h] = by[h] || []).push([w, o, x, z]); }
  // where a town has no more than one wonder, the sight it is best known for in that year stands beside it (marks.js); it is built only when one comes near
  for (const c of CITIES) { const l = SIGHTS[c.n]; if (!l || CHEX[c.h] !== c || (by[c.h] || []).length > 1 || cityPop(c, t) < 1) continue; const s = l.find(q => t >= q[4] && t < q[5] && SIZE[q[0]] && !(q[9] && q[9].span)); if (!s) continue; const o9 = s[9] || {}, [x, z] = projectLL(s[3], s[2]); (by[c.h] = by[c.h] || []).push([{ id: '@' + s[0], n: s[1], mark: s[0], city: c, tall: o9.tall && SIZE[s[0]][1] > 90, sea: o9.sea }, { w: SIZE[s[0]][0], h: SIZE[s[0]][1], geo: (markHas(s[0], t) || {}).geo || null }, x, z]); }
  for (const hs in by) { const h = +hs, c = CHEX[h] && cityPop(CHEX[h], t) >= 1 ? CHEX[h] : null, cx = HX[h] + (c ? (c.x - HX[h]) * .25 : 0), cz = HY[h] + (c ? (c.y - HY[h]) * .25 : 0), L = by[h], used = [];
    L.forEach(([w, o, x, z], k) => { const W = R * (c ? L.length > 3 ? .56 : .70 : o.w > 185 ? 1.05 : .72), sc = Math.min(W * (w.mark ? .84 : WSIZE[w.id] || 1) / o.w, R * (w.mark ? w.tall ? 1.35 : .92 : WTALL[w.id] || 1.05) / o.h), rad = o.w * sc / 2, wet = WWET.has(w.id) || w.sea, a0 = c ? Math.atan2(z - c.y, x - c.x) : 0; let best = null, bs = -1e9;
      for (let q = 0; q < 26; q++) { const a = q / 24 * TAU, rr = c ? R * (q > 23 ? .80 : .66) : q ? R * (q > 23 ? .5 : .3) : 0, px = cx + Math.cos(a) * rr, pz = cz + Math.sin(a) * rr, g = [groundC(px, pz), groundC(px + rad * .7, pz), groundC(px - rad * .7, pz), groundC(px, pz + rad * .5), groundC(px, pz - rad * .5)], sea = g.filter(v => v < SEA + .3).length; let v = wet ? (sea > 1 ? 1.4 : 0) : -2.2 * sea;
        for (const u of used) v -= 5 * Math.max(0, 1 - Math.hypot(px - u.x, pz - u.z) / ((u.rad + rad) * 1.02)); v += (c ? .55 : .1) * Math.sin(a) + (c && Math.hypot(x - c.x, z - c.y) > .5 ? .35 * Math.cos(a - a0) : 0) - (sea && wet ? 0 : .35 * (Math.max(...g) - Math.min(...g))) - (q > 23 ? .2 : 0) - (c ? 0 : rr / R * .6);
        if (v > bs) { bs = v; const lv = sea > 1 ? SEA + .35 : Math.max(SEA + .35, g.reduce((m, e) => m + e, 0) / 5 + .25, g[0] - .6); best = { w, o, h, x: px, z: pz, y: lv, s: sc, rad, top: o.h * sc, ry: (Math.cos(a) > .2 ? -.38 : .38) }; } }
      used.push(best); wSpots.push(best); }); }
  while (wGroup.children.length > wSpots.length) wGroup.remove(wGroup.children[wGroup.children.length - 1]); const pp = [];
  wSpots.forEach((u, i) => { let m = wGroup.children[i]; if (!m) { m = new THREE.Mesh(NOGEO, wMatl); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = true; wGroup.add(m); } m.geometry = u.o.geo || NOGEO; m.visible = !u.w.mark; m.matrix.compose(tmpP.set(u.x, u.y, u.z), tmpQ.setFromAxisAngle(tmpY, u.ry), tmpS.setScalar(u.s)); m.matrixWorld.copy(m.matrix); m.userData.u = u; if (!u.w.mark) pp.push(u.x, u.y + u.top + 5, u.z); });
  wPins.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); wPins.geometry.attributes.position.needsUpdate = true;
}
const WNEAR = 1250; // closer than this the models speak for themselves
// the sights beside the towns: one is built at a time, those far away are let go again
function tickMarks(dist) { if (!wGroup.visible) return; const T = controls.target, near = dist < 1500, reach = 330 + dist * .95; let made = 0;
  for (const m of wGroup.children) { const u = m.userData.u; if (!u || !u.w.mark) continue; const d = Math.hypot(u.x - T.x, u.z - T.z); if (near && d < reach) { if (!u.o.geo && !made) { const g = markGeo(u.w.mark, view.year); made++; if (g) { u.o.geo = g.geo; m.geometry = g.geo; } requestRender(); } m.visible = !!u.o.geo; if (!u.o.geo) requestRender(); } else { m.visible = false; if (u.o.geo && d > reach * 2) { u.o.geo = null; m.geometry = NOGEO; } } } }
function tickWonders(time, dist) { wGroup.visible = dist < 3200; tickMarks(dist); wPins.visible = dist >= WNEAR && dist < 7500 && !document.body.classList.contains('titled'); wTime.value = time; wNight.value = LAYERS.night ? 1 : 0; wonderU.uFlood.value = Math.max(.1, Math.min(1, (view.year - 1880) / 55)); }

// ---------- the names of the nations, written on the ground (layout: names.js) ----------
let nmMesh = null, nmKey = '', nmList = [], nmCv = null, nmTex = null, nmRev = -1; const nmCell = new Map(), NC = 128, NF = 84;
function nmGlyph(ch, it) { const k = (it ? '/' : '') + ch; let v = nmCell.get(k); if (v !== undefined) return v; const n = nmCell.size; if (n >= 128) return -1; nmCell.set(k, n); const g = nmCv.getContext('2d'), x = n % 16 * NC, y = Math.floor(n / 16) * NC;
  g.save(); g.beginPath(); g.rect(x, y, NC, NC); g.clip(); g.font = `${it ? 'italic 600' : 700} ${NF}px Cinzel, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter'; g.shadowColor = '#0f0'; g.shadowBlur = 7; g.strokeStyle = '#0f0'; g.lineWidth = NF * .12; g.strokeText(ch, x + NC / 2, y + NC / 2); g.shadowBlur = 0; g.shadowColor = 'transparent'; g.fillStyle = '#f00'; g.fillText(ch, x + NC / 2, y + NC / 2); g.restore(); nmTex.needsUpdate = true; return n; }
function updateNames() {
  const on = window.NAMES && view.lens === 'political'; if (on) nmList = NAMES.layout(snapIndex(view.year), view.year); const key = on ? NAMES.key + ':' + NAMES.rev : ''; if (key === nmKey) return; nmKey = key;
  if (nmMesh) { scene.remove(nmMesh); nmMesh.geometry.dispose(); nmMesh = null; } if (!on) { nmList = []; return; }
  if (!nmCv) { nmCv = document.createElement('canvas'); nmCv.width = 2048; nmCv.height = 1024; nmTex = new THREE.CanvasTexture(nmCv); nmTex.anisotropy = 8; nmTex.colorSpace = THREE.NoColorSpace; }
  if (nmRev !== NAMES.rev) { nmRev = NAMES.rev; nmCell.clear(); const g = nmCv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024); }
  const P = [], U = [], S = [], I = []; let nv = 0;
  for (const o of nmList) { const h = o.size * NC / NF / 2, q = Math.max(2, Math.min(8, Math.ceil(h * 2 / (R * 1.1)))), up = 2.5 + o.size * .02; for (const [ch, X, Z, a] of o.G) { if (ch === ' ') continue; const n = nmGlyph(ch, o.nat); if (n < 0) continue; const c = Math.cos(a), s = Math.sin(a), u0 = n % 16 / 16, v0 = 1 - (Math.floor(n / 16) + 1) / 8;
      for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++) { const lx = (i / q * 2 - 1) * h, lz = (j / q * 2 - 1) * h, x = X + c * lx - s * lz, z = Z + s * lx + c * lz; P.push(x, Math.max(0, groundC(x, z)) + up, z); U.push(u0 + (i / q * .98 + .01) / 16, v0 + ((1 - j / q) * .98 + .01) / 8); S.push(o.size, o.nat ? 1 : 0); }
      for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const k = nv + j * (q + 1) + i; I.push(k, k + q + 1, k + 1, k + 1, k + q + 1, k + q + 2); } nv += (q + 1) * (q + 1); } }
  if (!nv) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  updateNames.mat ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { tN: { value: null }, uPx: { value: 1200 }, uK: { value: 1 } }),
    vertexShader: `attribute vec2 aS; varying vec2 vUv; varying float vA; uniform float uPx;
#include <fog_pars_vertex>
void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); float px = aS.x * uPx / max(1., -mvPosition.z); vA = smoothstep(6.5, 9.5, px) * (1. - smoothstep(90., 170., px)) * (1. - .30 * aS.y); gl_Position = projectionMatrix * mvPosition;
  vec4 q = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + 12. + aS.x * .22, 1.); gl_Position.z = q.z / q.w * gl_Position.w; // a little nearer to the eye than the ground, so that hills do not cut the letters
  #include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D tN; uniform float uK; varying vec2 vUv; varying float vA;
#include <fog_pars_fragment>
void main() { vec2 t = texture2D(tN, vUv).rg; float e = t.g * .58, a = max(t.r, e); if (a * vA * uK < .012) discard; vec3 c = mix(vec3(.013, .008, .003), vec3(1., .91, .70), t.r / max(a, .001)); gl_FragColor = vec4(c, a * vA * uK);
  #include <colorspace_fragment>
  #include <fog_fragment>
}` }); updateNames.mat.uniforms.tN.value = nmTex; nmMesh = new THREE.Mesh(g, updateNames.mat); nmMesh.frustumCulled = false; nmMesh.renderOrder = 3; scene.add(nmMesh); }
const nmShown = () => !!nmMesh && !document.body.classList.contains('mode-start');
// where the letters stand on the screen, on a grid of small squares: the towns' labels keep off them
const nmGrid = { w: 0, h: 0, a: null, n: 0 };
function markNames(W, H, dist) { const G_ = nmGrid; G_.n = 0; if (!nmShown() || dist < 3200) return G_; const Q = 12; G_.w = Math.ceil(W / Q); G_.h = Math.ceil(H / Q); if (!G_.a || G_.a.length !== G_.w * G_.h) G_.a = new Uint8Array(G_.w * G_.h); else G_.a.fill(0); const f = H / (2 * Math.tan(FOV / 2 * Math.PI / 180)); camera.updateMatrixWorld();
  for (const o of nmList) { tmpP.set(o.x, 0, o.y); const pxm = o.size * f / Math.max(1, tmpP.distanceTo(camera.position)); if (pxm < 8 || pxm > 130) continue; for (const [ch, X, Z] of o.G) { if (ch === ' ') continue; tmpP.set(X, 6, Z); const d = tmpP.distanceTo(camera.position); tmpP.project(camera); if (tmpP.z > 1 || Math.abs(tmpP.x) > 1.05 || Math.abs(tmpP.y) > 1.05) continue; const r = o.size * f / d * .36, x = (tmpP.x + 1) / 2 * W, y = (1 - tmpP.y) / 2 * H; for (let j = Math.max(0, Math.floor((y - r * .8) / Q)); j <= Math.min(G_.h - 1, Math.floor((y + r * .8) / Q)); j++) for (let i = Math.max(0, Math.floor((x - r) / Q)); i <= Math.min(G_.w - 1, Math.floor((x + r) / Q)); i++) { G_.a[j * G_.w + i] = 1; G_.n++; } } }
  return G_; }
const onNames = (G_, x, y, w, h) => { if (!G_.n) return false; const a = Math.max(0, Math.floor(x / 12)), b = Math.min(G_.w - 1, Math.floor((x + w) / 12)), c = Math.max(0, Math.floor(y / 12)), d = Math.min(G_.h - 1, Math.floor((y + h) / 12)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (G_.a[j * G_.w + i]) return true; return false; };
// ---------- labels ----------
const pool = [];
// what a city is known for in a given year, from its real districts
const SPEC = [['TECH', 'Tech city'], ['FINANCE', 'Finance'], ['MOTOR', 'Motor city'], ['PHARMA', 'Biotech city'], ['MEDIA', 'Media city'], ['ENT', 'Entertainment city'], ['INDUSTRY', 'Industrial city'],
  ['MINING', 'Mining town'], ['MIL', 'Military town'], ['PORT', 'Port city'], ['CAMPUS', 'University city'], ['FAITH', 'Holy city'], ['CULTURE', 'City of the arts'], ['RAIL', 'Rail hub'], ['GOV', 'Capital']];
function cityFirst(c) { if (c._f0 === undefined) { c._f0 = 0; for (let y = 1700; y <= 2060; y++) if (cityPop(c, y) >= 1) { c._f0 = y; break; } } return c._f0; }
window.cityFirst = cityFirst;
// seats of government that ended: the state was annexed or merged, and the city kept no capital role worth the tag
const GOV_END = { 'Kokand': 1876, 'Jodhpur': 1949, 'Karlsruhe': 1945, 'Sibiu': 1867, 'Kassel': 1945, 'Brunswick': 1946, 'Kandy': 1815, 'Gondar': 1855, 'Murshidabad': 1772, 'Ayutthaya': 1767, 'Mandalay': 1885, 'Hue': 1945, 'Sokoto': 1903, 'Benin City': 1897, 'Kumasi': 1902, 'Mysore': 1947, 'Dhaka': [1717, 1947], 'Vientiane': [1828, 1899], 'Bratislava': [1783, 1939] }; // the year it ended, or [ended, began again]
const govNow = (n, t) => { const e = GOV_END[n]; return !e || (e.length ? t < e[0] || t >= e[1] : t < e); };
function cityTag(c, t) { const f0 = cityFirst(c); if (f0 > 1700 && t >= f0 && t - f0 < 15) return 'New city · ' + (c.f || f0); const has = new Set((c.d || []).filter(d => d[1] <= t && !(d[0] === 'GOV' && !govNow(c.n, t))).map(d => d[0])); for (const [k, n] of SPEC) if (has.has(k)) return k === 'FINANCE' ? (has.has('GOV') ? 'Finance capital' : 'Finance city') : k === 'PHARMA' ? (t < 1950 ? 'Chemical city' : t < 1980 ? 'Pharma city' : n) : n; return ''; }   // the word for that industry in that year
function cityGrowth(c, t) { const a = cityPop(c, Math.max(1700, t - 10)), b = cityPop(c, t); return a > 0 && t - 10 >= 1700 ? (Math.pow(b / a, 1 / 10) - 1) * 100 : null; }
window.cityTag = cityTag; window.cityGrowth = cityGrowth;
const inkC = new Map(), inkOn = c => { let v = inkC.get(c); if (!v) { const k = new THREE.Color(c); inkC.set(c, v = k.r * .3 + k.g * .59 + k.b * .11 > .52 ? '#1a2233' : '#fff'); } return v; }; // dark figures on a pale nation colour
const uiRects = { t: 0, w: 0, r: [] }; // interface boxes, measured at most every 300 ms
function updateLabels() {
  const t = view.year, si = snapIndex(t), list = [];
  for (const c of CITIES) { const p = cityPop(c, t); if (p >= 1) list.push([c, p]); }
  list.sort((a, b) => b[1] * (labelPrev.has(b[0]) ? 1.6 : 1) - a[1] * (labelPrev.has(a[0]) ? 1.6 : 1)); const shown = new Set();
  const dist = camera.position.distanceTo(controls.target), maxN = Math.round(Math.max(16, Math.min(220, 150 * Math.pow(2500 / dist, 0.85))));
  const W = glCanvas.clientWidth, H = glCanvas.clientHeight, placed = [], NG = markNames(W, H, dist); let k = 0;
  const topEl = document.getElementById('topstats'), hudB = topEl && topEl.offsetParent ? topEl.getBoundingClientRect().bottom + 4 : 0; // keep names out from under the stat chips
  const now = performance.now(); if (!uiRects.t || now - uiRects.t > 300 || uiRects.w !== W) { uiRects.t = now; uiRects.w = W; uiRects.r = []; } const ui = uiRects.r; if (!ui.length) for (const el of document.querySelectorAll('#layers button, #top > *, .side, #ride, .lens, #bottom > :not(#lenses), #panel, #toasts > *, #start > * > *')) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || (el.id === 'panel' && cs.transform !== 'none') || (el.parentElement && el.parentElement.id === 'toasts' && getComputedStyle(el.parentElement).opacity === '0')) continue; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.right > 0 && r.left < W) ui.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } // names never sit under the interface
  let tried = 0; const most = NG.n ? Math.round(maxN * .6) : maxN; for (const [c, p] of list) { if (k >= most || NG.n && tried > most * 1.7) break;
    const lg = Math.log10(p + 1), hh = 4 + lg * lg * (t > 1880 ? 3.4 : 1.6);
    tmpP.set(c.x, TOP[c.h] + hh + 8, c.y).project(camera);
    if (tmpP.z > 1 || tmpP.x < -1.1 || tmpP.x > 1.1 || tmpP.y < -1.1 || tmpP.y > 1.1) continue;
    tried++; const far = NG.n && dist > 3900, tag0 = dist < 6500 && !far ? cityTag(c, t) : '', tag = k < 30 || tag0.startsWith('New city') ? tag0 : '', gr = dist < 6500 && !far ? cityGrowth(c, t) : null;
    const sx = (tmpP.x + 1) / 2 * W, sy = (1 - tmpP.y) / 2 * H, nm = cityName(c, t), bw = (nm.length * 7.6 + 58 + (gr != null ? 38 : 0)), bt = tag ? 11 : 0; // a tag sits above the banner
    // over the city; a big city whose spot is taken tries just below, then just above, so London's banner can't hide Paris
    let bx = NaN, by = NaN;
    for (const free of NG.n ? [1, 0] : [0]) { if (!free && NG.n && k > 4 && p < 900) break; // first a place clear of the nations' names; only the greatest cities may cover one
    for (const [dx, dy] of NG.n ? [[0, 0], [0, 28], [-bw / 2 - 8, 6], [bw / 2 + 8, 6], [-bw / 2, -16], [bw / 2, -16], [-bw / 2, 26], [bw / 2, 26], [0, -30]] : p >= 500 ? [[0, 0], [0, 26 + bt], [0, -30 - bt], [-bw / 2 - 6, 0], [bw / 2 + 6, 0]] : [[0, 0]]) {
      const x0 = sx - bw / 2 + dx, y0 = sy - 18 + dy;
      if (y0 < hudB && x0 + bw > 0) continue; if (free && onNames(NG, x0, y0 - bt, bw, 17 + bt)) continue;
      if (ui.some(r => x0 < r[2] && x0 + bw > r[0] && y0 - 12 < r[3] && y0 + 17 > r[1])) continue;
      if (placed.some(q => x0 < q[0] + q[2] && x0 + bw > q[0] && y0 - bt < q[1] + 17 && y0 + 17 > q[1] - q[3])) continue;
      bx = x0; by = y0; break; }
    if (!isNaN(bx)) break; }
    if (isNaN(bx)) continue; placed.push([bx, by, bw, bt]); shown.add(c);
    let el = pool[k]; if (!el) { el = document.createElement('div'); el.className = 'l3'; el.innerHTML = '<i></i><b></b><span></span><em></em><u></u>'; labelBox.appendChild(el); pool[k] = el; }
    const pp = polAt(si, c.h); el.style.display = ''; el.style.transform = `translate(${bx.toFixed(0)}px,${by.toFixed(0)}px)`;
    const col = pp >= 0 ? pcolor(pp) : '#888'; el.style.setProperty('--oc', col); el.style.setProperty('--ot', inkOn(col));
    el.children[0].textContent = fmtN(p * 1000); el.children[1].textContent = nm.toUpperCase(); el.children[2].textContent = '';
    el.children[3].textContent = gr == null ? '' : (gr >= 0 ? '+' : '') + gr.toFixed(1) + '%'; el.children[3].className = gr != null && gr < 0 ? 'dn' : '';
    el.children[4].textContent = tag; el.children[4].style.display = tag ? '' : 'none'; el.classList.toggle('newc', tag.startsWith('New city'));
    el.onclick = () => { view.sel = c.h; showCity(c); requestRender(); }; k++; }
  for (let j = k; j < pool.length; j++) pool[j].style.display = 'none'; labelPrev = shown;
  // battlefields: small banners in the same label system, newest first, never over a city name
  let kb = 0; if (LAYERS.battles && typeof BATTLES !== 'undefined' && dist < 9000) { const maxB = dist < 2500 ? 14 : dist < 5000 ? 9 : 5;
    const bs = BATTLES.filter(b => t >= b[1]).sort((a, b) => b[1] - a[1]);
    for (const b of bs) { if (kb >= maxB) break; const [x, z] = projectLL(b[3], b[2]), j = pickHex(x, z), g0 = Math.max(0, j >= 0 ? TOP[j] : 0);
      tmpP.set(x, g0 + R * 0.75, z).project(camera); if (tmpP.z > 1 || Math.abs(tmpP.x) > 1.05 || Math.abs(tmpP.y) > 1.05) continue;
      const txt = `${b[0]} ${b[1]}`, bw = txt.length * 6.1 + 30, sx = (tmpP.x + 1) / 2 * W, sy = (1 - tmpP.y) / 2 * H, bx = sx - bw / 2; let by = NaN;
      for (const dy of [-16, 8, -36]) { const y0 = sy + dy; if (y0 < hudB || ui.some(r => bx < r[2] && bx + bw > r[0] && y0 < r[3] && y0 + 15 > r[1])) continue; // above the marker, else below it, else higher up
        if (placed.some(q => bx < q[0] + q[2] && bx + bw > q[0] && y0 < q[1] + 17 && y0 + 15 > q[1] - q[3])) continue; by = y0; break; }
      if (isNaN(by)) continue; placed.push([bx, by, bw, 0]);
      let el = bpool[kb]; if (!el) { el = document.createElement('div'); el.className = 'l3 lbt'; el.innerHTML = '<i>⚔</i><b></b>'; labelBox.appendChild(el); bpool[kb] = el; }
      el.style.display = ''; el.style.transform = `translate(${bx.toFixed(0)}px,${by.toFixed(0)}px)`; el.children[1].textContent = txt; el.title = `${b[0]}, ${b[1]}: ${b[4]}`; el.classList.toggle('fresh', t - b[1] < 3);
      el.onclick = () => { if (window.openBattle) openBattle(b[0]); }; kb++; } }
  for (let j = kb; j < bpool.length; j++) bpool[j].style.display = 'none';
  // the names of the wonders, once their models can be seen
  let kw = 0; if (dist < WNEAR) for (const u of wSpots) { if (kw >= 16) break; if (u.w.mark && (!u.o.geo || dist > 720)) continue; tmpP.set(u.x, u.y + u.top + 2.5, u.z).project(camera); if (tmpP.z > 1 || Math.abs(tmpP.x) > 1.02 || Math.abs(tmpP.y) > 1.02) continue;
    const bw = u.w.n.length * 5.9 + 26, sx = (tmpP.x + 1) / 2 * W, sy = (1 - tmpP.y) / 2 * H, bx = sx - bw / 2; let by = NaN; tmpP.set(u.x, u.y, u.z + u.rad * .8).project(camera); const lo = (1 - tmpP.y) / 2 * H;
    for (const y0 of [sy - 17, lo + 4, sy - 36]) { if (y0 < hudB || ui.some(r => bx < r[2] && bx + bw > r[0] && y0 < r[3] && y0 + 15 > r[1])) continue; if (placed.some(q => bx < q[0] + q[2] && bx + bw > q[0] && y0 < q[1] + 17 && y0 + 15 > q[1] - q[3])) continue; by = y0; break; }
    if (isNaN(by)) continue; placed.push([bx, by, bw, 0]); let el = wpool[kw]; if (!el) { el = document.createElement('div'); el.className = 'l3 lwd'; el.innerHTML = '<i></i><b></b>'; if (window.icon) el.firstChild.innerHTML = icon('wonder'); labelBox.appendChild(el); wpool[kw] = el; }
    el.style.display = ''; el.style.transform = `translate(${bx.toFixed(0)}px,${by.toFixed(0)}px)`; el.children[1].textContent = u.w.n; el.classList.toggle('sgt', !!u.w.mark); el.onclick = () => { view.sel = u.h; if (u.w.mark) showCity(u.w.city); else showWonder(u.w); requestRender(); }; kw++; }
  for (let j = kw; j < wpool.length; j++) wpool[j].style.display = 'none';
}
const bpool = [];

// ---------- frame ----------
let needs = true;
function requestRender() { needs = true; }

// ---------- shipping lanes: ships of the age sail real trade and emigrant routes ----------
// [from, to, first year, last year, ships]
const LANES = [['London', 'New York', 1700, 2060, 3], ['Liverpool', 'New York', 1700, 2060, 3], ['Liverpool', 'Charleston', 1760, 1870, 2], ['Liverpool', 'New Orleans', 1810, 1910, 2],
  ['Seville', 'Havana', 1700, 1825, 2], ['Seville', 'Veracruz', 1700, 1825, 2], ['Bordeaux', 'Port-au-Prince', 1700, 1804, 2], ['Amsterdam', 'New York', 1700, 2060, 2],
  ['Hamburg', 'New York', 1840, 2060, 2], ['Naples', 'New York', 1880, 1960, 2], ['Rotterdam', 'New York', 1960, 2060, 2], ['Liverpool', 'Halifax', 1840, 2060, 2], ['Liverpool', 'Boston', 1840, 2060, 1],
  ['Lisbon', 'London', 1700, 2060, 1], ['St. Petersburg', 'London', 1720, 2060, 2], ['Copenhagen', 'Gdansk', 1700, 2060, 1], ['Marseille', 'Alexandria', 1700, 2060, 2],
  ['Genoa', 'Istanbul', 1700, 2060, 1], ['Odesa', 'Istanbul', 1800, 2060, 2], ['Barcelona', 'Havana', 1780, 1900, 1], ['Glasgow', 'New York', 1800, 1960, 1]];
let shipSail, shipSteam, shipBox, shipTank, lanePaths = null;
// On the world map the sea wraps: a ship leaving the east edge (169 W, in the Bering Strait and mid-Pacific) enters at the west edge.
function seaNeighbors(i) {
  if (!G.world) return neighbors(i);
  const r = (i / COLS) | 0, c = i % COLS, o = [], d = (r & 1) ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
  for (const [dr, dc] of d) { const rr = r + dr; if (rr >= 0 && rr < ROWS) o.push(rr * COLS + (c + dc + COLS) % COLS); }
  return o;
}
function waterPath(a, b, canal) { return (canal ? null : waterPath1(a, b, i => TER[i] <= 1)) || strait(a, b); }
// the hex map closes a few narrow straits (Gibraltar, the Dardanelles, the Danish sounds, the St Lawrence):
// cheapest path where sea costs 1 and a coastal land tile costs 12, so ships cross only short necks of land
function strait(a, b) {
  const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b); if (!A || !B) return null;
  const wet = i => TER[i] <= 2, coastal = i => !wet(i) && seaNeighbors(i).some(wet), cost = i => wet(i) ? 1 : coastal(i) ? 12 : 0;
  const dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), buckets = [];
  const push = (i, d) => { (buckets[d] = buckets[d] || []).push(i); };
  dist[A.h] = 0; push(0 + 0, 0); buckets[0] = [A.h];
  for (let d = 0; d < buckets.length && d < 4000; d++) { const bk = buckets[d]; if (!bk) continue;
    for (const i of bk) { if (dist[i] !== d) continue; if (i === B.h) { const p = []; for (let k = i; k >= 0; k = prev[k]) p.push(k); p.reverse(); return p.filter(wet).length > 3 ? p : null; }
      for (const j of seaNeighbors(i)) { const c = j === B.h ? 1 : cost(j); if (!c) continue; const nd = d + c; if (nd < dist[j]) { dist[j] = nd; prev[j] = i; push(j, nd); } } } }
  return null;
}
function waterPath1(a, b, sea) { // breadth-first over open sea between the sea tiles next to two ports
  const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b); if (!A || !B) return null;
  const ring = (h, r) => { let s = new Set([h]); for (let k = 0; k < r; k++) s = new Set([...s, ...[...s].flatMap(neighbors)]); return [...s]; };
  const near = (h) => { for (let r = 1; r <= 6; r++) { const x = ring(h, r).filter(sea); if (x.length) return x; } return []; }, starts = near(A.h), goals = new Set(near(B.h));
  if (!starts.length || !goals.size) return null;
  const prev = new Int32Array(N).fill(-2); const q = new Int32Array(N); let qh = 0, qt = 0;
  for (const s of starts) { prev[s] = -1; q[qt++] = s; }
  while (qh < qt) { const i = q[qh++]; if (goals.has(i)) { const p = []; for (let k = i; k >= 0; k = prev[k]) p.push(k); p.reverse(); return p; }
    for (const j of seaNeighbors(i)) if (prev[j] === -2 && sea(j)) { prev[j] = i; q[qt++] = j; } }
  return null;
}
function buildShips() {
  const G_ = ships(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), n = 400;
  [shipSail, shipSteam, shipBox, shipTank] = [G_.sail, G_.steam, G_.box, G_.tanker].map(g => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); for (const s of [-1, 1]) for (let k = 0; k < 26; k++) { const u = k / 26, a = (1 - u) * .5; g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.lineWidth = 2 + u * 5; g.beginPath(); g.moveTo(124 - u * 120, 32 + s * (5 + u * 22)); g.lineTo(124 - (u + .04) * 120, 32 + s * (5 + (u + .04) * 22)); g.stroke(); } { const gr = g.createLinearGradient(128, 0, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(4, 27, 122, 10); }
  const wg = new THREE.PlaneGeometry(1.9, .62).rotateX(-Math.PI / 2).translate(-.62, 0, 0), tx = new THREE.CanvasTexture(c); wakeMesh = new THREE.InstancedMesh(wg, new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .55, depthWrite: false }), n); wakeMesh.count = 0; wakeMesh.frustumCulled = false; wakeMesh.renderOrder = 3; scene.add(wakeMesh);
}
function ensureLanes() {
  if (lanePaths) return; lanePaths = [];
  for (const [a, b, y0, y1, k, canal] of LANES.concat(typeof SEA_LANES !== 'undefined' ? SEA_LANES : [])) { const p = waterPath(a, b, canal); if (!p || p.length < 4) continue; // a sixth item marks a lane through a ship canal (Suez, Panama)
    const runs = [[]]; for (const i of p) { const c = runs[runs.length - 1], q = [HX[i], HY[i]], l = c[c.length - 1]; if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) > HW * 4) runs.push([q]); else c.push(q); } // each stretch between the map's edges drawn as an easy curve
    const pts = runs.flatMap(c => { for (let it = 0; it < 2 && c.length > 2; it++) { const q = [c[0]]; for (let k = 0; k < c.length - 1; k++) { const [x0, z0] = c[k], [x1, z1] = c[k + 1]; q.push([x0 * .75 + x1 * .25, z0 * .75 + z1 * .25], [x0 * .25 + x1 * .75, z0 * .25 + z1 * .75]); } q.push(c[c.length - 1]); c = q; } if (!window.MapGL || !MapGL.unshore) return c; c = c.map(q => MapGL.unshore(q[0], q[1])); return c.map((q, k) => k && k < c.length - 1 ? [(c[k - 1][0] + 2 * q[0] + c[k + 1][0]) / 4, (c[k - 1][1] + 2 * q[1] + c[k + 1][1]) / 4] : q); }), cum = [0], jump = [false]; for (let i = 1; i < pts.length; i++) { const dd = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), jp = dd > HW * 4; jump.push(jp); cum.push(cum[i - 1] + (jp ? HW : dd)); } // a step across the map edge counts as one hex
    lanePaths.push({ pts, cum, jump, len: cum[cum.length - 1], y0, y1, k, a, b, seed: lanePaths.length * 0.37 }); }
}
function updateShips(time) { lookOut();
  if (!shipSail) return; ensureLanes();
  const t = view.year, mesh = t < 1860 ? shipSail : t < 1965 ? shipSteam : shipBox, zs = Math.max(0.36, Math.min(1, camera.position.distanceTo(controls.target) / 3000)), size = R * (t < 1860 ? 1.1 : t < 1965 ? 1.3 : 1.5) * zs, speed = R * (t < 1860 ? 0.9 : t < 1965 ? 1.6 : 2.2);
  [shipSail, shipSteam, shipBox].forEach(m => { if (m !== mesh) m.count = 0; });
  let n = 0, nt = 0, nw = 0;
  for (const L of lanePaths) { if (t < L.y0 || t > L.y1) continue;
    const kk = Math.max(1, Math.round(L.k * (t < 1830 ? 1 : t < 1900 ? 1.5 : t < 1960 ? 2 : 2.5)));
    for (let s = 0; s < kk && n < 400; s++) { const back = s % 2 === 1; let d = ((time * speed / L.len + L.seed + s / kk) % 1) * L.len; if (back) d = L.len - d;
      let i = 1; while (i < L.cum.length - 1 && L.cum[i] < d) i++;
      if (L.jump[i]) continue; // between the two edges of the map
      const [x0, z0] = L.pts[i - 1], [x1, z1] = L.pts[i], u = (d - L.cum[i - 1]) / Math.max(1e-6, L.cum[i] - L.cum[i - 1]), x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      const ang = Math.atan2(-(z1 - z0), x1 - x0) + (back ? Math.PI : 0);
      if (s === 0 && follow && follow.kind === 'sea' && follow.L === L) { follow.pos.set(x, 0, z); follow.has = true; } if (!inSight(x, SEA + 8, z, 60)) continue;
      tmpM.compose(tmpP.set(x, SEA - size * .014 + Math.sin(time * 1.7 + s) * 0.10, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), tmpS.set(size, size, size)); if (t >= 1890 && (s * 7 + L.k + (L.seed * 100 | 0)) % 4 === 1) shipTank.setMatrixAt(nt++, tmpM); else mesh.setMatrixAt(n++, tmpM); tmpP.y = SEA + .16; tmpM.compose(tmpP, tmpQ, tmpS); wakeMesh.setMatrixAt(nw++, tmpM); } }
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true; shipTank.count = nt; shipTank.instanceMatrix.needsUpdate = true; wakeMesh.count = nw; wakeMesh.instanceMatrix.needsUpdate = true;
}

// ---------- railways, roads and airliners (data in transport.js) ----------
const RAILS = typeof RAIL_LINES !== 'undefined' ? RAIL_LINES : [];
const ROADW = typeof ROADS !== 'undefined' ? ROADS : [];
const AIR = typeof AIR_ROUTES !== 'undefined' ? AIR_ROUTES.slice() : []; // own copy: the player's air routes are added to it
let railLines = null, railPaths = null, roadPaths = null, trainMesh, hsrMesh, planeMesh, propMesh, wagonMesh, carMesh, truckMesh, railKey = '', groundKey = '', railRib = null, roadRib = null;
const cityByName = n => CITIES.find(c => c.n === n), pathCache = new Map();
// cheapest overland route: plains are cheap, hills and mountains dear, short water crossings (bridges, ferries, tunnels) possible
const TCOST = [30, 14, 10, 2, 2, 3, 3, 4, 3, 3, 12, 4, 9, 4];
function routePath(a, b) {
  const key = a < b ? a + '|' + b : b + '|' + a; if (pathCache.has(key)) { const p = pathCache.get(key); return p && (a < b ? p : p.slice().reverse()); }
  const A = cityByName(a), B = cityByName(b); if (!A || !B) { pathCache.set(key, null); return null; }
  const [S, T] = a < b ? [A.h, B.h] : [B.h, A.h], dist = new Int32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), buckets = [];
  const maxD = Math.ceil(Math.hypot(A.x - B.x, A.y - B.y) / (HW) * 8) + 200; dist[S] = 0; buckets[0] = [S]; let found = false;
  for (let d = 0; d < buckets.length && d <= maxD && !found; d++) { const bk = buckets[d]; if (!bk) continue;
    for (const i of bk) { if (dist[i] !== d) continue; if (i === T) { found = true; break; }
      for (const j of neighbors(i)) { const c = j === T ? 1 : TCOST[TER[j]] || 3, nd = d + c; if (nd < dist[j]) { dist[j] = nd; prev[j] = i; (buckets[nd] = buckets[nd] || []).push(j); } } } }
  let p = null; if (found) { p = []; for (let k = T; k >= 0; k = prev[k]) p.push(k); p.reverse(); }
  pathCache.set(key, p); return p && (a < b ? p : p.slice().reverse());
}
// smooth the hex-to-hex zigzag (Chaikin) and sit the line on the tiles beneath
function smoothPath(hexes, side = 0) {
  let pts = hexes.map(i => [HX[i], HY[i]]);
  for (let it = 0; it < 2; it++) { const q = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const [x0, z0] = pts[k], [x1, z1] = pts[k + 1]; q.push([x0 * .75 + x1 * .25, z0 * .75 + z1 * .25], [x0 * .25 + x1 * .75, z0 * .25 + z1 * .75]); } q.push(pts[pts.length - 1]); pts = q; }
  if (side) pts = pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * side, p[1] + dx / l * side]; });
  { const q = [pts[0]]; for (let k = 1; k < pts.length; k++) { const [x0, z0] = pts[k - 1], [x1, z1] = pts[k], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / (R * .3))); for (let m = 1; m <= n; m++) q.push([x0 + (x1 - x0) * m / n, z0 + (z1 - z0) * m / n]); } pts = q; }
  if (window.MapGL && MapGL.unshore) pts = pts.map(([x, z]) => MapGL.unshore(x, z)); // the lines keep to the land where the shore wanders
  const P = pathObj(pts.map(([x, z]) => [x, z, 0])); liftPath(P); return P;
}
function liftPath(P) { if (!TOP || P.lifted) return; for (const p of P.pts) { const w = R * .1, x = p[0], z = p[1]; p[2] = Math.max(groundAt(x, z), groundAt(x - w, z - w), groundAt(x + w, z + w), groundAt(x - w, z + w), groundAt(x + w, z - w), -0.9) + 0.7; } P.lifted = true; }
function pathObj(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
function along(P, d) { let lo = 1, hi = P.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P.cum[m] < d) lo = m + 1; else hi = m; } const i = Math.max(1, lo), a = P.pts[i - 1], b = P.pts[i], u = (d - P.cum[i - 1]) / Math.max(1e-6, P.cum[i] - P.cum[i - 1]);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * u, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; }
let VH_ = null, wakeMesh = null;
function buildTransport() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .08 }); VH_ = vehicles(); const inst = (g, n) => new THREE.InstancedMesh(g, mat, n);
  trainMesh = inst(VH_.steam, 700); hsrMesh = inst(VH_.hsr, 200); wagonMesh = inst(VH_.wagon, 600); carMesh = inst(VH_.car, 3200); truckMesh = inst(VH_.truck, 1400); planeMesh = inst(VH_.jet, 400); propMesh = inst(VH_.prop, 200);
  [trainMesh, hsrMesh, wagonMesh, carMesh, truckMesh, planeMesh, propMesh].forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); });
}
const CARS = ['#c0392b', '#2e86c1', '#f4f4f4', '#1f2a36', '#d4ac0d', '#7f8c8d', '#117864', '#e67e22', '#6c3483', '#b3b6b7'].map(c => new THREE.Color(c)), LORRY = ['#d35400', '#2c3e50', '#f4f4f4', '#1a5276', '#922b21'].map(c => new THREE.Color(c)), LINER = ['#f4f6f8', '#eef2f6', '#f8f4ec', '#e6ecf2'].map(c => new THREE.Color(c));
function ensureRails() {
  if (railPaths) { if (TOP && !railPaths.lifted) { railPaths.concat(roadPaths).forEach(liftPath); railPaths.lifted = true; } return; } railPaths = []; roadPaths = [];
  for (const [a, b, y0, kind] of RAILS) { const p = routePath(a, b); if (p && p.length > 1) railPaths.push({ ...smoothPath(p, kind === 'hsr' ? R * .16 : 0), y0, y00: y0, hsr: kind === 'hsr', a, b }); }
  for (const [a, b, y0, y1, kind] of ROADW) { const p = routePath(a, b); if (p && p.length > 1) roadPaths.push({ ...smoothPath(p, kind === 'motorway' ? -R * .34 : -R * .24), y0, y00: y0, y1, kind, a, b }); }
}
// rails and roads are ribbons on the ground; see mapkit.js for their surfaces
let wayM = null; const ribbon = list => wayMesh(list.map(([P, w, kind, x]) => ({ pts: P.pts, w, kind, x })), wayM || (wayM = wayMat()));
const roadOn = (r, t) => t >= r.y0 && (!r.y1 || t <= r.y1);
let netKey0 = '', airY0 = null;
const airOpen = k => airY0 ? airY0[k] : AIR[k][2];
function retime() { // routes follow the campaign's own dates (inventions ahead of history open them early)
  if (typeof netOpenByName !== 'function' || typeof siteSpanKey !== 'function') return; const k = siteSpanKey() + ':' + (typeof state !== 'undefined' && state ? state.year : 0); if (k === netKey0) return; netKey0 = k;
  { const keep = new Set((typeof state !== 'undefined' && state && state.customNet || []).map(c => c.kind + ':' + c.a + '|' + c.b)); // drop lines from another game
    for (const arr of [railPaths, roadPaths, AIR]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].ck && !keep.has(arr[i].ck)) arr.splice(i, 1); railKey = ''; groundKey = ''; }
  if (typeof state !== 'undefined' && state && state.customNet) for (const c of state.customNet) { const key = c.kind + ':' + c.a + '|' + c.b; if (railPaths.some(r => r.ck === key) || roadPaths.some(r => r.ck === key) || AIR.some(r => r.ck === key)) continue; // lines the player built
    if (c.kind === 'air') { AIR.push(Object.assign([c.a, c.b, c.y], { ck: key })); continue; }
    const p = routePath(c.a, c.b); if (!p || p.length < 2) continue;
    if (c.kind === 'motorway') roadPaths.push({ ...smoothPath(p, -R * .34), y0: c.y, y00: c.y, kind: 'motorway', a: c.a, b: c.b, ck: key }); else railPaths.push({ ...smoothPath(p, c.kind === 'hsr' ? R * .16 : 0), y0: c.y, y00: c.y, hsr: c.kind === 'hsr', a: c.a, b: c.b, ck: key }); }
  for (const r of railPaths) r.y0 = netOpenByName(r.a, r.b, r.y00, r.hsr ? 'hsr' : 'rail'); airY0 = AIR.map(([a, b, y0]) => netOpenByName(a, b, y0, y0 >= 1958 ? 'jet' : 'air')); for (const r of roadPaths) r.y0 = netOpenByName(r.a, r.b, r.y00, r.kind); }
function updateGround(t) {
  ensureRails(); retime(); const ra = railPaths.filter(r => LAYERS.rail && t >= r.y0), ro = roadPaths.filter(r => LAYERS.road && roadOn(r, t)), key = ra.length + ':' + ro.map(r => r.kind[0]).join('') + ':' + (t >= 1920) + (t >= 1950);
  if (key === groundKey) return; groundKey = key;
  for (const o of [railRib, roadRib]) if (o) { scene.remove(o); o.geometry.dispose(); }
  railRib = ribbon(ra.map(r => [r, R * (r.hsr ? .080 : .068), r.hsr ? 1 : 0])); roadRib = ribbon(ro.map(r => [r, R * (r.kind === 'motorway' ? .15 : r.kind === 'road' ? .085 : .07), r.kind === 'motorway' ? 4 : t < 1920 || r.kind === 'trail' && t < 1950 ? 2 : 3]));
  if (railRib) railRib.renderOrder = 1.2;
  [railRib, roadRib].forEach(o => o && scene.add(o)); requestRender();
}
function updateRailLines(t) {
  ensureRails(); updateGround(t); const key = LAYERS.rail + ':' + railPaths.filter(r => t >= r.y0).length + ':' + (t >= 1950); if (key === railKey) return; railKey = key;
  if (railLines) { scene.remove(railLines); railLines.geometry.dispose(); const mi = flowMats.indexOf(railLines.material); if (mi >= 0) flowMats.splice(mi, 1); railLines.material.dispose(); }
  if (!LAYERS.rail) { railLines = null; return; }
  const segs = []; for (const r of railPaths) { if (t < r.y0) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; segs.push([[a[0], a[2] + .5, a[1], r.cum[i - 1]], [b[0], b[2] + .5, b[1], r.cum[i]]]); } }
  railLines = segs.length ? flowLines(segs, t >= 1950 ? '#ffd27a' : '#e0a060', R * 1.6, R * 10, 0.55) : null; if (railLines) scene.add(railLines);
}
// glowing route lines with light pulses running along them (the layers panel turns them on and off)
const LAYERS = (() => { try { return Object.assign({ rail: 1, road: 1, sea: 1, air: 1, night: 0, power: 0, battles: 0 }, JSON.parse(localStorage.getItem('aw-layers') || '{}')); } catch (e) { return { rail: 1, sea: 1, air: 1 }; } })();
window.setLayer = (k, on) => { LAYERS[k] = on ? 1 : 0; try { localStorage.setItem('aw-layers', JSON.stringify(LAYERS)); } catch (e) {} railKey = ''; seaKey = ''; airKey = ''; nightKey = ''; groundKey = ''; pwKey = ''; pwLineKey = ''; canalKey = ''; needs = true; if (!active && window.draw) draw(); if (k === 'night' && scene) { applyNight(); updateNight(view.year); requestRender(); } window.drawLayersUI && drawLayersUI(); };
window.mapLayers = () => LAYERS;
window.netPaths = () => { ensureRails(); return { rails: railPaths, roads: roadPaths, roadOn }; };
window.layerCounts = t => { ensureLanes(); ensureRails(); return { rail: railPaths.filter(r => t >= r.y0).length, road: roadPaths.filter(r => roadOn(r, t)).length, sea: lanePaths.filter(l => t >= l.y0 && t <= l.y1).length, air: AIR.filter((a, k) => t >= airOpen(k)).length }; };
const flowMats = [];
function flowLines(segs, color, speed, spacing, k = 1) { // segs: [[x,y,z,d], ...] pairs
  const pos = [], dd = []; for (const [a, b] of segs) { pos.push(a[0], a[1], a[2], b[0], b[1], b[2]); dd.push(a[3], b[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dd, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uS: { value: speed }, uP: { value: spacing }, uK: { value: k } },
    vertexShader: 'attribute float aD; varying float vD; void main(){ vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uT; uniform vec3 uC; uniform float uS; uniform float uP; uniform float uK; varying float vD; void main(){ float f = fract((vD - uT*uS)/uP); float p = smoothstep(0.0,0.08,f)*(1.0-smoothstep(0.08,0.35,f)); gl_FragColor = vec4(uC*(0.35+1.6*p)*uK, (0.32+0.6*p)*uK); }' });
  flowMats.push(m); return new THREE.LineSegments(g, m);
}
let seaLines = null, airLines = null, seaKey = '', airKey = '';
function rebuild(obj, make) { if (obj) { scene.remove(obj); obj.geometry.dispose(); flowMats.splice(flowMats.indexOf(obj.material), 1); obj.material.dispose(); } const o = make(); if (o) scene.add(o); return o; }
function updateRouteLines(t) {
  ensureLanes();
  const sk = LAYERS.sea + ':' + lanePaths.filter(l => t >= l.y0 && t <= l.y1).length;
  if (sk !== seaKey) { seaKey = sk; seaLines = rebuild(seaLines, () => { if (!LAYERS.sea) return null; const s = [];
    for (const L of lanePaths) { if (t < L.y0 || t > L.y1) continue; for (let i = 1; i < L.pts.length; i++) if (!L.jump[i]) s.push([[L.pts[i - 1][0], -1.2, L.pts[i - 1][1], L.cum[i - 1]], [L.pts[i][0], -1.2, L.pts[i][1], L.cum[i]]]); }
    return s.length ? flowLines(s, '#7cc4ff', R * 1.2, R * 14) : null; }); }
  const ck = LAYERS.sea + ':' + (typeof CANALS === 'undefined' ? 0 : CANALS.filter(c => t >= c[1] && (!c[2] || t < c[2])).length) + (TOP ? 'T' : '');
  if (ck !== canalKey) { canalKey = ck; canalLines = rebuild(canalLines, () => { if (!LAYERS.sea || typeof CANALS === 'undefined') return null; const s = []; // canals along their real waypoints, from their opening year
    for (const c of CANALS) { if (t < c[1] || (c[2] && t >= c[2])) continue; const P = c[3].map(([la, lo]) => projectLL(lo, la)); let d = 0;
      for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (R * 0.5)));
        for (let k = 0; k < n; k++) { const f0 = k / n, f1 = (k + 1) / n, x0 = ax + (bx - ax) * f0, z0 = az + (bz - az) * f0, x1 = ax + (bx - ax) * f1, z1 = az + (bz - az) * f1, h = (x, z) => Math.max(0, groundAt(x, z)) + 0.5;
          s.push([[x0, h(x0, z0), z0, d + L * f0], [x1, h(x1, z1), z1, d + L * f1]]); } d += L; } }
    return s.length ? flowLines(s, '#58b6ff', R * 0.5, R * 1.6, 0.9) : null; }); }
  const ak = LAYERS.air + ':' + AIR.filter((a, k) => t >= airOpen(k)).length + ':' + (typeof airportEraSig === 'function' ? airportEraSig(t) : '');
  if (ak !== airKey) { airKey = ak; airLines = rebuild(airLines, () => { if (!LAYERS.air) return null; const s = [];
    for (const [k, [a, b, y0]] of AIR.entries()) { if (t < airOpen(k)) continue; const C1 = CITIES.find(c => c.n === a), C2 = CITIES.find(c => c.n === b); if (!C1 || !C2) continue; const A = airportOf(C1), B = airportOf(C2), L = Math.hypot(B.x - A.x, B.z - A.z), climb = R * 6; // airport to airport, with the climb and descent
      let prev = null; for (let k = 0; k <= 48; k++) { const s2 = k / 48, f = Math.min(1, Math.min(s2, 1 - s2) * L / climb), fe = f * f * (3 - 2 * f), p = [A.x + (B.x - A.x) * s2, A.g + (B.g - A.g) * s2 + 0.8 + fe * (60 + Math.sin(Math.PI * s2) * (L * .08 + 40)), A.z + (B.z - A.z) * s2, s2 * L]; if (prev) s.push([prev, p]); prev = p; } }
    return s.length ? flowLines(s, '#ffe2a6', R * 6, R * 30) : null; }); }
}
// ---------- improvements: farms, mines, oil, wind and sun ----------
// Real places and dates: coalfields, iron ranges, oilfields, North Sea platforms and the first wind and solar farms appear
// when they opened and go when the last mine closed. Farmland spreads round every city, in the style of its age.
// [kind, name, lat, lon, from, until (0 = still working), hexes]
const SITES = [
  ['coal', 'South Wales coalfield', 51.70, -3.40, 1750, 2008, 4], ['coal', 'Durham & Northumberland coalfield', 54.85, -1.60, 1700, 2005, 3],
  ['coal', 'Yorkshire coalfield', 53.60, -1.40, 1750, 2015, 3], ['coal', 'Lancashire coalfield', 53.55, -2.60, 1750, 1993, 2],
  ['coal', 'Nord-Pas-de-Calais coalfield', 50.45, 2.80, 1734, 1990, 3], ['coal', 'Borinage & Charleroi coalfields', 50.43, 4.20, 1700, 1984, 2],
  ['coal', 'Ruhr coalfield', 51.50, 7.20, 1840, 2018, 4], ['coal', 'Saar coalfield', 49.35, 7.00, 1850, 2012, 2],
  ['coal', 'Upper Silesian coalfield', 50.25, 18.90, 1790, 0, 3], ['coal', 'Donbas coalfield', 48.00, 38.00, 1870, 0, 4],
  ['coal', 'Asturias coalfield', 43.30, -5.70, 1850, 2018, 2], ['coal', 'Cape Breton coalfield', 46.15, -60.20, 1830, 2001, 2],
  ['coal', 'Pennsylvania anthracite', 40.85, -76.10, 1820, 0, 3], ['coal', 'Appalachian coalfield', 37.90, -81.50, 1880, 0, 4],
  ['coal', 'Illinois coal basin', 38.40, -89.00, 1870, 0, 3], ['coal', 'Powder River Basin', 43.80, -105.50, 1970, 0, 3],
  ['iron', 'Mesabi Range', 47.50, -92.50, 1892, 0, 3], ['iron', 'Kiruna iron mine', 67.85, 20.20, 1900, 0, 1],
  ['iron', 'Lorraine iron basin', 49.30, 6.00, 1870, 1997, 2], ['iron', 'Biscay iron mines', 43.25, -2.95, 1860, 1993, 1],
  ['iron', 'Kryvyi Rih iron basin', 47.90, 33.40, 1881, 0, 2], ['iron', 'Labrador Trough', 54.80, -66.80, 1954, 0, 2],
  ['oil', 'Pennsylvania oil region (Drake Well)', 41.63, -79.67, 1859, 1930, 2], ['oil', 'Ploiești oilfields', 44.95, 26.00, 1857, 0, 2],
  ['oil', 'Kern County oilfields', 35.40, -119.00, 1899, 0, 2], ['oil', 'Spindletop', 30.00, -94.10, 1901, 0, 1],
  ['oil', 'Oklahoma oilfields', 36.00, -96.00, 1905, 0, 2], ['oil', 'Golden Lane (Tampico)', 21.50, -97.60, 1910, 0, 2],
  ['oil', 'Permian Basin', 31.90, -102.10, 1921, 0, 4], ['oil', 'East Texas oilfield', 32.40, -94.90, 1930, 0, 2],
  ['oil', 'Leduc oilfield', 53.30, -113.60, 1947, 0, 2], ['oil', 'Groningen gas field', 53.25, 6.75, 1963, 2024, 2],
  ['oil', 'Athabasca oil sands', 57.00, -111.50, 1967, 0, 3], ['oil', 'Bakken shale', 47.90, -103.30, 2008, 0, 3],
  ['rig', 'Gulf of Mexico offshore', 28.60, -90.50, 1947, 0, 4], ['rig', 'Ekofisk', 56.55, 3.20, 1971, 0, 1], ['rig', 'Forties', 57.70, 0.97, 1975, 0, 1],
  ['rig', 'Brent', 61.10, 1.70, 1976, 2021, 1], ['rig', 'Statfjord', 61.25, 1.85, 1979, 0, 1], ['rig', 'Cantarell', 19.40, -92.20, 1979, 0, 2],
  ['rig', 'Troll', 60.65, 3.70, 1996, 0, 1], ['rig', 'Hibernia', 46.75, -48.78, 1997, 0, 1],
  ['wind', 'Altamont Pass wind farm', 37.73, -121.65, 1981, 0, 1], ['wind', 'Tehachapi wind farms', 35.05, -118.30, 1982, 0, 2],
  ['wind', 'Jutland wind turbines', 56.30, 8.50, 1990, 0, 2], ['wind', 'Schleswig-Holstein wind farms', 54.40, 9.30, 1995, 0, 2],
  ['wind', 'Navarre wind farms', 42.70, -1.60, 2000, 0, 1], ['wind', 'Horse Hollow wind farm', 32.20, -100.00, 2006, 0, 2],
  ['wind', 'Iowa wind farms', 42.50, -94.50, 2008, 0, 2], ['wind', 'Whitelee wind farm', 55.68, -4.27, 2009, 0, 1],
  ['wind', 'Fântânele-Cogealac wind farm', 44.60, 28.60, 2012, 0, 1],
  ['owind', 'Vindeby (first offshore wind farm)', 54.97, 11.13, 1991, 2017, 1], ['owind', 'Horns Rev', 55.50, 7.85, 2002, 0, 1],
  ['owind', 'Walney', 54.05, -3.50, 2011, 0, 1], ['owind', 'London Array', 51.63, 1.50, 2013, 0, 1], ['owind', 'Block Island', 41.12, -71.50, 2016, 0, 1],
  ['owind', 'Gemini', 54.00, 6.00, 2017, 0, 1], ['owind', 'Hywind Scotland (floating)', 57.48, -1.35, 2017, 0, 1], ['owind', 'Hornsea', 53.90, 1.80, 2019, 0, 2],
  ['owind', 'Dogger Bank', 54.75, 2.00, 2023, 0, 3], ['owind', 'Vineyard Wind', 41.00, -70.50, 2024, 0, 1],
  ['solar', 'Andasol solar plant', 37.23, -3.07, 2008, 0, 1], ['solar', 'Gemasolar', 37.56, -5.33, 2011, 0, 1], ['solar', 'Ivanpah solar plant', 35.57, -115.47, 2014, 0, 1],
  ['solar', 'Agua Caliente solar', 32.95, -113.49, 2014, 0, 1], ['solar', 'Topaz solar farm', 35.38, -120.07, 2014, 0, 1], ['solar', 'Solar Star', 34.83, -118.40, 2015, 0, 1],
  ['solar', 'Cestas solar farm', 44.73, -0.78, 2015, 0, 1], ['solar', 'Núñez de Balboa solar', 38.60, -6.00, 2020, 0, 1],
  // older works of Europe, and the rest of the world: the year each went into work
  ['iron', 'Erzberg iron mine', 47.53, 14.90, 1700, 0, 1], ['iron', 'Dannemora iron mine', 60.20, 17.85, 1700, 1992, 1], ['iron', 'Cleveland Hills ironstone', 54.50, -1.05, 1850, 1964, 1], ['oil', 'Boryslav oilfield', 49.30, 23.40, 1854, 0, 1],
  ['iron', 'Urals ironworks', 57.90, 60.00, 1701, 0, 2], ['iron', 'Kursk Magnetic Anomaly', 51.25, 37.60, 1952, 0, 2],
  ['coal', 'Kuznetsk Basin', 54.30, 86.70, 1898, 0, 3], ['coal', 'Pechora coal basin', 67.40, 63.80, 1939, 0, 1], ['coal', 'Karaganda coalfield', 49.80, 73.10, 1930, 0, 2], ['coal', 'Ekibastuz coalfield', 51.70, 75.40, 1954, 0, 1],
  ['oil', 'Baku oilfields', 40.40, 49.70, 1871, 0, 2], ['oil', 'Grozny oilfields', 43.35, 45.70, 1893, 0, 1], ['oil', 'Volga-Urals oilfields', 54.80, 52.40, 1948, 0, 3], ['oil', 'Samotlor oilfield', 61.10, 76.70, 1969, 0, 4], ['oil', 'Urengoy gas field', 66.00, 76.90, 1978, 0, 2], ['oil', 'Okha oilfields', 53.50, 142.90, 1923, 0, 1], ['oil', 'Tengiz oilfield', 46.10, 53.40, 1991, 0, 1],
  ['rig', 'Oil Rocks', 40.20, 50.90, 1951, 0, 1], ['rig', 'Sakhalin offshore', 52.50, 143.90, 1999, 0, 1],
  ['coal', 'Zonguldak coalfield', 41.35, 31.80, 1848, 0, 1], ['oil', 'Batman oilfields', 37.90, 41.15, 1948, 0, 1],
  ['oil', 'Masjed Soleyman oilfield', 31.95, 49.30, 1908, 0, 1], ['oil', 'Khuzestan oilfields', 30.80, 50.10, 1940, 0, 2], ['oil', 'Kirkuk oilfield', 35.45, 44.10, 1934, 0, 1], ['oil', 'Rumaila oilfield', 30.40, 47.30, 1954, 0, 1], ['oil', 'Burgan oilfield', 28.95, 47.95, 1946, 0, 1],
  ['oil', 'Dammam oilfield', 26.40, 49.90, 1938, 0, 1], ['oil', 'Ghawar oilfield', 25.00, 49.20, 1951, 0, 3], ['oil', 'Dukhan oilfield', 25.40, 50.80, 1949, 0, 1], ['oil', 'Murban oilfields', 23.80, 53.70, 1963, 0, 1], ['oil', 'Fahud oilfield', 22.30, 56.50, 1967, 0, 1],
  ['rig', 'Safaniya', 28.10, 48.90, 1957, 0, 1], ['rig', 'North Field', 26.10, 51.90, 1991, 0, 1],
  ['coal', 'Raniganj coalfield', 23.55, 87.10, 1774, 0, 1], ['coal', 'Jharia coalfield', 23.75, 86.40, 1894, 0, 2], ['coal', 'Singareni coalfield', 17.60, 80.40, 1889, 0, 1], ['coal', 'Korba coalfield', 22.40, 82.70, 1959, 0, 1], ['iron', 'Singhbhum iron mines', 22.10, 85.50, 1911, 0, 2], ['iron', 'Bailadila iron mines', 18.65, 81.20, 1968, 0, 1],
  ['oil', 'Digboi oilfield', 27.40, 95.60, 1889, 0, 1], ['rig', 'Bombay High', 19.40, 71.30, 1976, 0, 1], ['oil', 'Yenangyaung oilfield', 20.45, 94.90, 1887, 0, 1],
  ['coal', 'Kailuan coal mines', 39.70, 118.20, 1881, 0, 1], ['coal', 'Datong coalfield', 40.00, 113.10, 1907, 0, 2], ['coal', 'Fushun coal mine', 41.85, 123.90, 1901, 2019, 1], ['coal', 'Shenfu-Dongsheng coalfield', 39.20, 110.20, 1985, 0, 3],
  ['iron', 'Daye iron mine', 30.15, 114.90, 1890, 0, 1], ['iron', 'Anshan iron mines', 41.05, 123.00, 1917, 0, 1], ['iron', 'Bayan Obo mine', 41.80, 110.00, 1957, 0, 1],
  ['oil', 'Yumen oilfield', 39.80, 97.50, 1939, 0, 1], ['oil', 'Karamay oilfield', 45.60, 84.90, 1955, 0, 1], ['oil', 'Daqing oilfield', 46.60, 125.00, 1960, 0, 2], ['oil', 'Shengli oilfield', 37.50, 118.50, 1964, 0, 1],
  ['coal', 'Chikuho coalfield', 33.65, 130.75, 1880, 1976, 1], ['coal', 'Ishikari coalfield', 43.20, 142.00, 1889, 1995, 1], ['coal', 'Hồng Gai coalfield', 21.10, 107.10, 1888, 0, 1], ['rig', 'Bạch Hổ', 9.70, 108.00, 1986, 0, 1],
  ['oil', 'Pangkalan Brandan oilfields', 4.00, 98.20, 1892, 0, 1], ['oil', 'Minas and Duri oilfields', 1.00, 101.30, 1952, 0, 2], ['coal', 'Ombilin coal mine', -0.70, 100.80, 1892, 2019, 1], ['coal', 'East Kalimantan coalfields', 0.60, 117.30, 1991, 0, 2], ['oil', 'Miri oilfield', 4.35, 114.00, 1910, 1972, 1], ['oil', 'Seria oilfield', 4.60, 114.50, 1932, 0, 1], ['rig', 'Tapis', 5.50, 105.00, 1978, 0, 1],
  ['coal', 'Hunter Valley coalfield', -32.60, 151.10, 1801, 0, 2], ['coal', 'Latrobe Valley brown coal', -38.20, 146.40, 1924, 0, 1], ['coal', 'Bowen Basin', -22.40, 148.00, 1967, 0, 3], ['iron', 'Iron Knob', -32.70, 137.10, 1900, 0, 1], ['iron', 'Pilbara iron mines', -22.70, 118.40, 1966, 0, 4], ['rig', 'Bass Strait', -38.70, 148.20, 1969, 0, 1], ['rig', 'North West Shelf', -19.60, 116.10, 1984, 0, 2], ['rig', 'Maui gas field', -39.60, 173.20, 1979, 0, 1],
  ['oil', 'Hassi Messaoud oilfield', 31.70, 6.10, 1958, 0, 2], ['oil', "Hassi R'Mel gas field", 32.90, 3.30, 1961, 0, 1], ['oil', 'Zelten oilfield', 28.90, 19.80, 1961, 0, 2], ['oil', 'Ras Gharib oilfield', 28.30, 32.90, 1938, 0, 1], ['rig', 'Zohr', 32.00, 32.40, 2017, 0, 1],
  ['oil', 'Niger Delta oilfields', 4.90, 6.30, 1958, 0, 2], ['rig', 'Bonga', 4.40, 4.60, 2005, 0, 1], ['rig', 'Cabinda offshore', -5.50, 11.80, 1968, 0, 1], ['rig', 'Girassol', -7.70, 11.70, 2001, 0, 1], ['oil', 'Heglig and Unity oilfields', 9.90, 29.40, 1999, 0, 1], ['iron', 'Nimba iron mine', 7.40, -8.60, 1963, 1992, 1],
  ['coal', 'Witbank coalfield', -25.90, 29.30, 1895, 0, 2], ['coal', 'Hwange coalfield', -18.40, 26.50, 1903, 0, 1], ['iron', 'Sishen iron mine', -27.70, 23.00, 1953, 0, 1],
  ['oil', 'Lake Maracaibo oilfields', 10.20, -71.20, 1914, 0, 2], ['oil', 'Orinoco Belt', 8.60, -64.50, 2001, 0, 2], ['iron', 'Cerro Bolívar', 7.45, -63.40, 1954, 0, 1], ['oil', 'Barrancabermeja oilfields', 7.00, -73.70, 1918, 0, 1], ['coal', 'Cerrejón coal mine', 11.00, -72.70, 1985, 0, 1], ['oil', 'Lago Agrio oilfield', 0.10, -76.80, 1972, 0, 1],
  ['oil', 'Talara oilfields', -4.50, -81.00, 1890, 0, 1], ['oil', 'Camiri oilfield', -20.00, -63.50, 1927, 0, 1], ['coal', 'Lota coal mines', -37.10, -73.00, 1852, 1997, 1], ['oil', 'Comodoro Rivadavia oilfields', -45.80, -67.80, 1907, 0, 2], ['oil', 'Vaca Muerta', -38.40, -69.00, 2013, 0, 2],
  ['iron', 'Itabira iron mines', -19.70, -43.20, 1942, 0, 2], ['iron', 'Carajás iron mine', -6.10, -50.20, 1985, 0, 2], ['oil', 'Recôncavo oilfields', -12.60, -38.60, 1941, 0, 1], ['rig', 'Campos Basin', -22.60, -40.30, 1977, 0, 2], ['rig', 'Santos Basin pre-salt', -25.50, -42.80, 2010, 0, 2],
  ['wind', 'Muppandal wind farm', 8.30, 77.60, 1986, 0, 1], ['wind', 'Jaisalmer wind park', 26.90, 70.90, 2001, 0, 1], ['wind', 'Dabancheng wind farm', 43.40, 88.20, 1989, 0, 1], ['wind', 'Gansu wind farm', 40.20, 96.90, 2009, 0, 3], ['wind', 'Zafarana wind farm', 29.10, 32.60, 2001, 0, 1], ['wind', 'Tarfaya wind farm', 27.90, -12.80, 2014, 0, 1], ['wind', 'Lake Turkana wind farm', 2.50, 36.80, 2018, 0, 1], ['wind', 'La Ventosa wind farms', 16.60, -95.00, 2009, 0, 1], ['wind', 'Osório wind farm', -29.90, -50.40, 2006, 0, 1], ['wind', 'Rio Grande do Norte wind farms', -5.40, -36.40, 2011, 0, 2],
  ['owind', 'Donghai Bridge', 30.75, 122.10, 2010, 0, 1], ['owind', 'Jiangsu offshore wind', 33.20, 121.20, 2016, 0, 2], ['owind', 'Yangjiang offshore wind', 21.40, 111.80, 2020, 0, 1], ['owind', 'Formosa 1', 24.70, 120.70, 2017, 0, 1],
  ['solar', 'Bhadla solar park', 27.50, 71.90, 2017, 0, 2], ['solar', 'Pavagada solar park', 14.10, 77.30, 2018, 0, 1], ['solar', 'Longyangxia solar park', 36.15, 100.50, 2013, 0, 1], ['solar', 'Tengger Desert solar park', 37.60, 105.10, 2016, 0, 1], ['solar', 'Benban solar park', 24.40, 32.70, 2019, 0, 1], ['solar', 'Noor Ouarzazate', 31.00, -6.90, 2016, 0, 1],
  ['solar', 'Mohammed bin Rashid solar park', 24.75, 55.40, 2013, 0, 1], ['solar', 'Jasper solar plant', -28.30, 23.40, 2014, 0, 1], ['solar', 'Atacama solar plants', -22.60, -69.30, 2014, 0, 2], ['solar', 'Nyngan solar plant', -31.55, 147.20, 2015, 0, 1], ['solar', 'Villanueva solar park', 25.60, -103.00, 2018, 0, 1],
];
const SITE_ISO = { 'Groningen gas field': 'NLD', 'Ruhr coalfield': 'DEU', 'Saar coalfield': 'DEU', 'Nord-Pas-de-Calais coalfield': 'FRA', 'Borinage & Charleroi coalfields': 'BEL', 'Lorraine iron basin': 'FRA', 'Upper Silesian coalfield': 'POL', 'Schleswig-Holstein wind farms': 'DEU', 'Jutland wind turbines': 'DNK',
  Ekofisk: 'NOR', Statfjord: 'NOR', Troll: 'NOR', Forties: 'GBR', Brent: 'GBR', 'Hywind Scotland (floating)': 'GBR', Hornsea: 'GBR', 'Dogger Bank': 'GBR', 'London Array': 'GBR', Walney: 'GBR',
  'Horns Rev': 'DNK', 'Vindeby (first offshore wind farm)': 'DNK', Gemini: 'NLD', 'Gulf of Mexico offshore': 'USA', Cantarell: 'MEX', Hibernia: 'CAN', 'Block Island': 'USA', 'Vineyard Wind': 'USA',
  'Boryslav oilfield': 'UKR', 'Baku oilfields': 'AZE', 'Oil Rocks': 'AZE', 'Grozny oilfields': 'RUS', 'Sakhalin offshore': 'RUS', 'Kirkuk oilfield': 'IRQ', 'Rumaila oilfield': 'IRQ', 'Burgan oilfield': 'KWT', 'Ghawar oilfield': 'SAU', 'Dammam oilfield': 'SAU', Safaniya: 'SAU', 'North Field': 'QAT', 'Dukhan oilfield': 'QAT', 'Murban oilfields': 'ARE', 'Fahud oilfield': 'OMN', 'Mohammed bin Rashid solar park': 'ARE', 'Bombay High': 'IND',
  'Bạch Hổ': 'VNM', 'Miri oilfield': 'MYS', Tapis: 'MYS', 'Seria oilfield': 'BRN', 'Bass Strait': 'AUS', 'North West Shelf': 'AUS', 'Maui gas field': 'NZL', Zohr: 'EGY', Bonga: 'NGA', 'Cabinda offshore': 'AGO', Girassol: 'AGO', 'Heglig and Unity oilfields': 'SDN', 'Nimba iron mine': 'LBR', 'Cerrejón coal mine': 'COL', 'Lake Maracaibo oilfields': 'VEN', 'Lago Agrio oilfield': 'ECU', 'Campos Basin': 'BRA', 'Santos Basin pre-salt': 'BRA',
  'Donghai Bridge': 'CHN', 'Jiangsu offshore wind': 'CHN', 'Yangjiang offshore wind': 'CHN', 'Formosa 1': 'TWN', 'Talara oilfields': 'PER', 'Camiri oilfield': 'BOL', 'Tarfaya wind farm': 'MAR' };
const KIND_TXT = { coal: 'Coal mining', iron: 'Iron-ore mining', oil: 'Oil & gas', rig: 'Offshore oil & gas', wind: 'Wind farm', owind: 'Offshore wind farm', solar: 'Solar power' };
let siteHex = null, impMeshes = {}, bladeMesh = null, sailMesh = null, blades = [], sails = [], kImp = '';
function placeSites() { // each site claims its own hex and the nearest suitable ones around it
  siteHex = new Map();
  for (const s of SITES) { const [kind, , lat, lon, , , n] = s, [x, y] = projectLL(lon, lat), h = pickHex(x, y); if (h < 0 || Math.hypot(HX[h] - x, HY[h] - y) > R * 2.5) continue;
    // a basin on a border keeps to its own country (the hex grid is coarser than the real frontier)
    const iso = SITE_ISO[s[1]], ci = kind === 'rig' || kind === 'owind' ? -1 : iso ? CTAB.indexOf(iso) : CTY[h];
    const want = i => kind === 'rig' || kind === 'owind' ? TER[i] <= 1 : TER[i] >= 3 && TER[i] !== 12 && TER[i] !== 10 && (ci < 0 || CTY[i] === ci);
    const seen = new Set([h]), q = [h], got = [];
    while (q.length && got.length < n) { const i = q.shift(); if (want(i) && !CHEX[i] && !siteHex.has(i)) got.push(i); if (seen.size < 60) for (const j of neighbors(i)) if (!seen.has(j)) { seen.add(j); q.push(j); } }
    // offshore sites count for whoever holds the nearest coast
    let land = -1; if (kind === 'rig' || kind === 'owind') { const sn = new Set([h]), qq = [h]; while (qq.length && sn.size < 4000) { const i = qq.shift(); if (TER[i] >= 3 && (!iso || CTY[i] === CTAB.indexOf(iso))) { land = i; break; } for (const j of neighbors(i)) if (!sn.has(j)) { sn.add(j); qq.push(j); } } }
    got.forEach((i, k) => siteHex.set(i, { s, k, land: land >= 0 ? land : i })); }
}
window.siteEntries = () => { if (!siteHex) placeSites(); return siteHex; };
const spanOf = s => typeof siteSpan === 'function' ? siteSpan(s) : [s[4], s[5]];
function siteAt(i, t) { if (!siteHex) placeSites(); const v = siteHex.get(i); if (!v) return null; const [kind, name] = v.s, [y0, y1] = spanOf(v.s); return t >= y0 && (!y1 || t <= y1) ? { kind, name, y0, y1, txt: KIND_TXT[kind] } : { kind, name, y0, y1, txt: KIND_TXT[kind], off: true }; }
window.siteAt = siteAt;
const WU = .42; // size of one model unit of mapkit's works on the map
function buildImprovements() {
  placeSites();
  const part = (g, x, y, z, col) => { g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(col); for (let i = 0; i < n; i++) c.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); return g; };
  const box = (w, h, d, x, y, z, c) => part(new THREE.BoxGeometry(w, h, d), x, y, z, c), cyl = (r1, r2, h, s, x, y, z, c) => part(new THREE.CylinderGeometry(r1, r2, h, s), x, y, z, c), lean = (g, ax, a) => { g.applyMatrix4(new THREE.Matrix4().makeRotationAxis(ax, a)); return g; }, r = R;
  const W_ = works(WU), G_ = { windmill: W_.windmill, farm: W_.farm, barn: W_.barn, coal: W_.coal, iron: W_.iron, derrick: W_.derrick, pump: W_.pump, rig: W_.rig, portA: W_.portA, portB: W_.portB, portC: W_.portC, aeroA: W_.aeroA, aeroB: W_.aeroB,
    tower: mergeGeometries([cyl(.010 * r, .022 * r, .8 * r, 10, 0, .4 * r, 0, '#f3f5f7'), box(.07 * r, .035 * r, .035 * r, -.015 * r, .8 * r, 0, '#f3f5f7')]),
    otower: mergeGeometries([cyl(.03 * r, .03 * r, .14 * r, 10, 0, -.03 * r, 0, '#f2c230'), cyl(.010 * r, .02 * r, .76 * r, 10, 0, .42 * r, 0, '#f3f5f7'), box(.07 * r, .035 * r, .035 * r, -.015 * r, .8 * r, 0, '#f3f5f7')]),
    solar: mergeGeometries([-.30, -.21, -.12, -.03, .06, .15, .24].flatMap(z => [-.16, 0, .16].flatMap(x => [lean(box(.15 * r, .006 * r, .055 * r, 0, 0, 0, '#17305c'), new THREE.Vector3(1, 0, 0), .45).translate(x * r, .035 * r, z * r), lean(box(.146 * r, .007 * r, .003 * r, 0, 0, 0, '#9fb4cc'), new THREE.Vector3(1, 0, 0), .45).translate(x * r, .0355 * r, z * r)]))),
    csp: mergeGeometries([cyl(.022 * r, .035 * r, .5 * r, 10, 0, .25 * r, 0, '#d9d9d9'), cyl(.05 * r, .05 * r, .06 * r, 12, 0, .5 * r, 0, '#ffe9a0'), ...[.16, .24, .32, .40].flatMap((q, i) => Array.from({ length: 10 + i * 5 }, (_, k) => { const a = (k + i * .5) / (10 + i * 5) * Math.PI * 2; return lean(box(.045 * r, .004 * r, .032 * r, 0, 0, 0, '#a9cdec'), new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), .35).translate(Math.cos(a) * q * r, .02 * r, Math.sin(a) * q * r); }))]) };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .04 }); WK = {}; for (const k in G_) WK[k] = new Flock(scene, G_[k], mat, { shadow: k !== 'solar' });
  for (const k of ['gab', 'hip', 'flat', 'tier', 'hut', 'church', 'mosque', 'onion', 'pagoda', 'shikhara', 'basil', 'tree']) WK['v_' + k] = new Flock(scene, TW[k].geo, TW[k].mat, { roof: true }); // villages
  // turning parts: a windmill's four sails and a turbine's three blades
  const sailG = mergeGeometries([0, 1, 2, 3].flatMap(k => [lean(box(.012 * r, .3 * r, .008 * r, 0, .15 * r, 0, '#6b4a33'), new THREE.Vector3(0, 0, 1), k * Math.PI / 2), lean(box(.05 * r, .24 * r, .004 * r, .030 * r, .175 * r, 0, '#f2e9d2'), new THREE.Vector3(0, 0, 1), k * Math.PI / 2)]));
  const bladeG = mergeGeometries([0, 1, 2].map(k => lean(box(.018 * r, .38 * r, .006 * r, 0, .19 * r, 0, '#ffffff'), new THREE.Vector3(0, 0, 1), k * Math.PI * 2 / 3)));
  sailMesh = new THREE.InstancedMesh(sailG, mat, 2400); bladeMesh = new THREE.InstancedMesh(bladeG, mat, 800); impMeshes = { on: 1 };
  [sailMesh, bladeMesh].forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); });
}
let landShow = true;
function updateImprovements(t) {
  if (!impMeshes.on) return;
  const show = landShow = view.lens === 'political' || view.lens === 'terrain', key = Math.floor(t / 5) + ':' + show + ':' + view.ovVer + ':' + (typeof siteSpanKey === 'function' ? siteSpanKey() : '') + (window.cityStyle ? 'r' : '');
  sailMesh.visible = bladeMesh.visible = show; if (key === kImp) return; kImp = key; if (!show) return;
  const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); }, tilled = paintFarms(LAND, Math.floor(t / 5) * 5, window.cityStyle), REG = ['med', 'north', 'med', 'na', 'latam', 'ortho', 'islam', 'south', 'east', 'africa'], cache = new Map(), col = s => { let v = cache.get(s); if (!v) cache.set(s, v = new THREE.Color(s)); return v; };
  for (const k in WK) if (!/^(port|aero)/.test(k)) WK[k].begin(); blades = []; sails = [];
  const put = (k, x, z, yaw = 0, s = 1, y) => { WK[k].add(x, y === undefined ? groundC(x, z) - .05 : y, z, yaw, s, s, s); };
  // the countryside: farmsteads, windmills, barns with their silos, and villages of the region's own houses
  for (let i = 0; i < N; i++) { const a = tilled[i]; if (a < .22 || CHEX[i] || (siteHex && siteHex.has(i))) continue; const reg = REG[LAND.freg[i]] || 'med', q = rnd(i, 41); if (TER[i] === 12) continue;
    const at = (n, d) => { const an = rnd(i, n) * 6.283, rr = R * d; return [HX[i] + Math.cos(an) * rr, HY[i] + Math.sin(an) * rr]; }, am = reg === 'na' || reg === 'latam' && t > 1880;
    if (q < a * (am ? .10 : .34)) { const [x, z] = at(42, .34), st = TSTY[reg], n = 4 + (rnd(i, 43) * 5 | 0), y0 = groundC(x, z); if (y0 < SEA + .9) continue; const chief = st.m === 'palace' ? null : st.m;
      if (chief && rnd(i, 44) < .62) { const c0 = groundC(x, z); WK['v_' + chief].add(x, c0 - .2, z, rnd(i, 45) * 6.28, 1.9, chief === 'church' ? 3.4 : 2.7, 1.9, col(st.w[i % st.w.length]), col(st.mr[i % st.mr.length])); }
      for (let k = 0; k < n; k++) { const b = k / n * 6.283 + rnd(i, k + 50), d = 2.9 + 2.2 * rnd(i, k + 60), hx = x + Math.cos(b) * d, hz = z + Math.sin(b) * d, y = groundC(hx, hz); if (y < SEA + .8) continue; const kind = st.h[k % st.h.length]; WK['v_' + kind].add(hx, y - .2, hz, b + 1.57, 1.8, 1.55 + .5 * rnd(i, k + 70), 1.5, col(st.w[(i + k) % st.w.length]), col(st.r[(i + k * 3) % st.r.length])); if (k % 2) WK.v_tree.add(hx + 1.6, y - .1, hz + .8, k, 1.3, 1.7, 1.3, col('#5a8a3f'), col('#000')); } }
    else if (am && t >= 1850 && q < .34 * a + .1) { const [x, z] = at(46, .5); put('barn', x, z, rnd(i, 47) * 6.28, .72); } else if (q > .72 && q < .72 + a * .22 && reg !== 'africa') { const [x, z] = at(46, .5); put('farm', x, z, rnd(i, 47) * 6.28, .62); }
    if (t < 1925 && !am && reg !== 'east' && reg !== 'africa' && reg !== 'south' && rnd(i, 48) < a * .12) { const [x, z] = at(49, .58), y = groundC(x, z); put('windmill', x, z, 0, .85); sails.push([x, y + 15.6 * WU * .85, z + 3.5 * WU * .85, rnd(i, 9), .26]); } }
  // real sites
  for (const [i, { s, k }] of siteHex) { const [kind] = s, [y0, y1] = spanOf(s); if (t < y0 || (y1 && t > y1)) continue; const yaw = rnd(i, 2) * Math.PI * 2, x = HX[i], z = HY[i];
    if (kind === 'coal') { put('coal', x, z, yaw, 1.25); if (t < 1990) WK.v_gab.add(x + 9, groundC(x + 9, z + 4) - .1, z + 4, .4, 5, 1.6, 1.5, col('#a8553a'), col('#5a5f66')); }
    else if (kind === 'iron') put('iron', x, z, yaw, 1.15);
    else if (kind === 'oil') for (let q = 0; q < 6; q++) put(t < 1932 ? 'derrick' : 'pump', x + (rnd(i, q) - .5) * R * 1.2, z + (rnd(i, q + 5) - .5) * R * 1.1, yaw, .75);
    else if (kind === 'rig') put('rig', x, z, yaw, 1.05, SEA);
    else if (kind === 'solar') { if (/Andasol|Gemasolar|Ivanpah/.test(s[1])) put('csp', x, z, 0, 1.1); else for (const [ox, oz] of [[-.32, -.28], [.34, -.24], [0, .34]]) put('solar', x + ox * R, z + oz * R, 0, .85); }
    else { const off = kind === 'owind', n = off ? 7 : 6; for (let q = 0; q < n; q++) { const a = q / (n - 1) * Math.PI * 2 + rnd(i, 4), d = q ? R * .56 : 0, tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d, y = off ? SEA : groundC(tx, tz); put(off ? 'otower' : 'tower', tx, tz, 0, .46, y); blades.push([tx, y + .8 * R * .46, tz + .03 * R * .46, rnd(i, q + 11), .46]); } } }
  for (const k in WK) if (!/^(port|aero)/.test(k)) WK[k].end();
  requestRender();
}
// harbours: wooden jetties and sailing ships, then stone quays with steam cranes, then container gantries
function placePorts(t) { if (!WK) return; for (const k of ['portA', 'portB', 'portC']) WK[k].begin(); const k = t < 1850 ? 'portA' : t < 1962 ? 'portB' : 'portC'; for (const [x, z, yaw, lg] of ports) { const s = .50 + lg * .15; WK[k].add(x, SEA + .15, z, yaw, s, s, s); } for (const k of ['portA', 'portB', 'portC']) WK[k].end(); }
const spinQ = new THREE.Quaternion(), zAx = new THREE.Vector3(0, 0, 1);
function updateBlades(time) { // the windmills turn slowly, the turbines faster
  if (!sailMesh || !sailMesh.visible) return;
  sails.forEach(([x, y, z, ph, s], k) => { if (k >= 2400) return; spinQ.setFromAxisAngle(zAx, time * .9 + ph * 6); tmpM.compose(tmpP.set(x, y, z), spinQ, tmpS.setScalar(s)); sailMesh.setMatrixAt(k, tmpM); });
  blades.forEach(([x, y, z, ph, s], k) => { if (k >= 800) return; spinQ.setFromAxisAngle(zAx, time * 2.2 + ph * 6); tmpM.compose(tmpP.set(x, y, z), spinQ, tmpS.setScalar(s)); bladeMesh.setMatrixAt(k, tmpM); });
  sailMesh.count = Math.min(2400, sails.length); bladeMesh.count = Math.min(800, blades.length); sailMesh.instanceMatrix.needsUpdate = bladeMesh.instanceMatrix.needsUpdate = true;
}
// ---------- night: city lights from real populations and incomes ----------
// Brightness = city size × how lit a city of that income was in that year: oil lamps and gas before 1880, then electric light
// spreading with income per person. Colour follows the lamps: warm gas, orange sodium (1950s on), white LED (2010s on). An estimate, not a satellite record.
function applyNight() {
  if (!hemi) return; const on = !!LAYERS.night;
  hemi.intensity = on ? 1.5 : 1.1; hemi.color.set(on ? '#5a78c0' : '#d8e8ff'); sun.intensity = on ? 0.55 : 2.2; sun.color.set(on ? '#8fa8ff' : '#fff0d6');
  townU.uLit.value = on ? 1.05 : 0; wayU.uNt.value = on ? 1 : 0; scene.background.set(on ? '#03070e' : '#31526e'); scene.fog.color.set(on ? '#03070e' : '#31526e'); renderer.toneMappingExposure = on ? 1.25 : 1.05;
  document.body.classList.toggle('night3d', on);
}
function litFactor(t, gpc) {
  const gas = t < 1810 ? 0.16 : Math.min(0.36, 0.16 + (t - 1810) / 70 * 0.2);
  if (t < 1880) return gas;
  const rich = 1 / (1 + Math.exp(-(Math.log10(Math.max(gpc, 100)) - 3.55) * 4)), spread = Math.min(1, (t - 1880) / 55);
  return gas + 1.25 * rich * spread;
}
function lampColor(t) { return t < 1880 ? [1, .62, .28] : t < 1950 ? [1, .78, .48] : t < 2010 ? [1, .66, .3] : [1, .86, .66]; }
function updateNight(t) {
  if (!scene) return; const on = !!LAYERS.night;
  if (nightPts) nightPts.visible = on; if (!on) return;
  const key = Math.floor(t / 5) + ':' + view.ovVer; if (key === nightKey) return; nightKey = key;
  if (nightPts) { scene.remove(nightPts); nightPts.geometry.dispose(); }
  const si = snapIndex(t), inc = {}, pos = [], col = [], sz = [], c0 = lampColor(t);
  const rnd = (i, k) => { const x = Math.sin(i * 91.7 + k * 13.1) * 43758.5; return x - Math.floor(x); };
  for (const c of CITIES) { const pk = cityPop(c, t); if (pk < 5) continue;
    const p = polAt(si, c.h); if (!(p in inc)) { const st = p >= 0 ? polityStats(p, t) : null; inc[p] = st && st.pop ? st.gdp / st.pop : 600; }
    const L = litFactor(t, inc[p]), lg = Math.log10(pk), top = TOP[c.h] + 1.5, br = 0.55 + 0.45 * Math.min(1, L);
    const push = (x, z, s, k) => { pos.push(x, top, z); col.push(c0[0] * br * k, c0[1] * br * k, c0[2] * br * k); sz.push(s); };
    push(c.x, c.y, R * (0.9 + 1.1 * lg) * (0.45 + L), 1);
    const n = Math.min(40, Math.floor(pk / 60 * L)); for (let k = 0; k < n; k++) { const a = rnd(c.k, k) * 6.283, d = R * (0.3 + rnd(c.k, k + 50) * (0.5 + 0.35 * lg));
      push(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, R * (0.45 + 0.3 * rnd(c.k, k + 9)) * (0.6 + L), 0.7); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(sz, 1));
  if (!nightMat) nightMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 500 } },
    vertexShader: 'attribute float aS; attribute vec3 color; varying vec3 vC; uniform float uScale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); float d = -mv.z; gl_PointSize = clamp(aS * uScale / d * pow(clamp(d / 2500.0, 1.0, 4.0), 0.75), 2.0, 220.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d,d)*4.0; float a = exp(-r2*3.4)*0.20 + exp(-r2*30.0)*0.75; gl_FragColor = vec4(vC*a, a); }' });
  nightMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  nightPts = new THREE.Points(g, nightMat); nightPts.frustumCulled = false; nightPts.renderOrder = 5; scene.add(nightPts); requestRender();
}
// ---------- airports: every city with an open air route gets one on a land tile beside it; planes take off and land there ----------
const APT = new Map(), UPV = new THREE.Vector3(0, 1, 0); let aptMesh = null, aptKey = '';
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function airportOf(C) { const real = typeof airportAt === 'function' ? airportAt(C.n, view.year) : null, key = C.n + '#' + (real ? real.era : 0); if (APT.has(key)) return APT.get(key); const hs = hashStr(C.n);
  if (real) { const [x, z] = projectLL(real.lon, real.lat), j = pickHex(x, z); // the real airport of that year (Croydon, then Heathrow; Le Bourget, Orly, then Charles de Gaulle…)
    const a = { x, z, g: TOP && j >= 0 && TER[j] >= 3 ? TOP[j] : (TOP && C.h >= 0 ? TOP[C.h] : 0), ang: (hashStr(real.name || C.n) % 180) * Math.PI / 180, name: real.name }; APT.set(key, a); return a; }
  const nb = neighbors(C.h).filter(j => TER[j] >= 3 && !CHEX[j]);
  const j = nb.length ? nb[hs % nb.length] : C.h, x = C.x + (HX[j] - C.x) * 0.7, z = C.y + (HY[j] - C.y) * 0.7, g = groundAt(x, z);
  const a = { x, z, g, ang: (hs % 180) * Math.PI / 180 }; APT.set(key, a); return a; }
let aptTop = false, aptYear = NaN, aptSig = '';
function updateAirports(t) { if (TOP && !aptTop) { aptTop = true; APT.clear(); aptKey = ''; airKey = ''; } // heights are known once the terrain is built
  const yi = Math.floor(t); if (yi !== aptYear) { aptYear = yi; aptSig = typeof airportEraSig === 'function' ? airportEraSig(t) : ''; } // a city's airport can move with the years
  aptMesh = WK.aeroB;
  const open = []; AIR.forEach(([a, b], k) => { if (t >= airOpen(k)) for (const n of [a, b]) if (!open.includes(n)) open.push(n); });
  const key = open.join('|') + (TOP ? 'T' : '') + aptSig + (t < 1948); if (key === aptKey) return; aptKey = key; let n = 0; WK.aeroA.begin(); WK.aeroB.begin(); const ak = t < 1948 ? 'aeroA' : 'aeroB';
  for (const name of open) { const C = cityByName(name); if (!C || n >= 300) continue; const ap = airportOf(C); n++; WK[ak].add(ap.x, Math.max(groundAt(ap.x, ap.z), SEA + .4) + .06, ap.z, ap.ang, 1, 1, 1); } WK.aeroA.end(); WK.aeroB.end(); }
// ---------- power stations (WRI Global Power Plant Database + landmark stations) and schematic links to the cities they serve ----------
const PW_KIND = { C: 'tower', N: 'nuke', G: 'stack', O: 'stack', B: 'stack', H: 'dam', W: 'wind', S: 'solar' };
const PW_COL = { C: '#55575c', N: '#eceae4', G: '#b8bcc2', O: '#8a6d4a', B: '#7d8f4a', H: '#a7b0b6', W: '#f4f4f4', S: '#22334f' };
let pwMeshes = null, pwKey = '', pwLines = null, pwLineKey = '', canalLines = null, canalKey = '', btMesh = null, btRing = null;
function pwGeo() { const tower = () => new THREE.LatheGeometry([[1.0, 0], [0.72, 1.1], [0.62, 1.7], [0.7, 2.2]].map(([r, y]) => new THREE.Vector2(r, y)), 14); // a cooling tower's waisted shell
  return { tower: mergeGeometries([tower(), new THREE.CylinderGeometry(0.12, 0.16, 3.2, 8).translate(1.3, 1.6, 0), new THREE.BoxGeometry(1.2, 0.7, 0.9).translate(-1.2, 0.35, 0)]),
    nuke: mergeGeometries([tower().translate(-0.95, 0, 0), tower().translate(0.95, 0, 0), new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0, 1.3)]), // twin towers and a reactor dome
    stack: mergeGeometries([new THREE.BoxGeometry(1.8, 0.8, 1.0).translate(0, 0.4, 0), new THREE.CylinderGeometry(0.14, 0.18, 2.6, 8).translate(0.6, 1.3, 0), new THREE.CylinderGeometry(0.14, 0.18, 2.6, 8).translate(-0.2, 1.3, 0)]),
    dam: mergeGeometries([new THREE.BoxGeometry(2.6, 1.1, 0.35).translate(0, 0.55, 0), new THREE.BoxGeometry(0.8, 0.5, 0.6).translate(0, 0.25, 0.5)]),
    wind: mergeGeometries([new THREE.CylinderGeometry(0.05, 0.08, 2.4, 6).translate(0, 1.2, 0), ...[0, 2.09, 4.19].map(a => new THREE.BoxGeometry(0.08, 1.1, 0.04).translate(0, 0.55, 0).rotateZ(a).translate(0, 2.4, 0.06))]),
    solar: new THREE.BoxGeometry(2.4, 0.12, 1.4).translate(0, 0.06, 0) }; }
function pwOn(e, t) { return t >= e[4] && (!e[5] || t < e[5]); }
function updatePower(t) {
  if (typeof POWER === 'undefined') return;
  if (!pwMeshes) { const G_ = pwGeo(); pwMeshes = {}; for (const k in G_) { const m = new THREE.InstancedMesh(G_[k], new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.1 }), 900); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); pwMeshes[k] = m; } const ring = new THREE.InstancedMesh(new THREE.RingGeometry(2.0, 2.28, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: 0.6, depthWrite: false }), 1200); ring.count = 0; ring.frustumCulled = false; ring.renderOrder = 2; scene.add(ring); pwMeshes.ring = ring; } // a glowing ring marks each station
  const on = !!LAYERS.power, yk = Math.floor(t); for (const k in pwMeshes) pwMeshes[k].visible = on;
  const key = on + ':' + yk + (TOP ? 'T' : ''); if (key === pwKey) return; pwKey = key; if (!on) { if (pwLines) pwLines.visible = false; return; }
  const n = {}, col = new THREE.Color(); for (const k in pwMeshes) n[k] = 0; pwEmit.length = 0;
  for (const e of POWER) { if (!pwOn(e, t)) continue; const k = PW_KIND[e[3]] || 'stack', m = pwMeshes[k]; if (n[k] >= 900) continue;
    const [x, z] = projectLL(e[1], e[0]), j = pickHex(x, z), g = groundAt(x, z), sz = R * 0.3 * Math.max(0.55, Math.min(1.7, 0.75 + 0.33 * Math.log10(Math.max(1, e[2]) / 300)));
    tmpM.compose(tmpP.set(x, g + 0.05, z), tmpQ.setFromAxisAngle(UPV, (hashStr(e[6]) % 360) * Math.PI / 180), tmpS.set(sz, sz, sz)); m.setMatrixAt(n[k], tmpM); m.setColorAt(n[k], col.set(PW_COL[e[3]] || '#999')); n[k]++;
    if (n.ring < 1200) { tmpM.compose(tmpP.set(x, g + 0.4, z), tmpQ, tmpS); pwMeshes.ring.setMatrixAt(n.ring++, tmpM); }
    if (k === 'tower' || k === 'nuke') pwEmit.push([x, g + sz * 2.2, z, sz]); }
  for (const k in pwMeshes) { const m = pwMeshes[k]; m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  // schematic links: each station to the nearest city of 50,000+ that year (not surveyed line routes)
  const lk = Math.floor(t / 5); if (lk !== pwLineKey || !pwLines) { pwLineKey = lk; pwLines = rebuild(pwLines, () => { const segs = [], big = CITIES.filter(c => cityPop(c, t) >= 50);
    for (const e of POWER) { if (!pwOn(e, t) || t < 1890) continue; const [x, z] = projectLL(e[1], e[0]); let best = null, bd = R * 9;
      for (const c of big) { const d = Math.hypot(c.x - x, c.y - z); if (d < bd) { bd = d; best = c; } }
      if (best && bd > R * 0.4) { const j = pickHex(x, z), g = groundAt(x, z), gc = TOP && best.h >= 0 ? TOP[best.h] : 0; segs.push([[x, g + R * 0.25, z, 0], [best.x, gc + R * 0.25, best.y, bd]]); } }
    return segs.length ? flowLines(segs, t < 1950 ? '#ffb45a' : '#ffd84d', R * 2.5, R * 3, 0.7) : null; }); }
  if (pwLines) pwLines.visible = on; }
// ---------- battlefields: positions from OpenStreetMap (historic=battlefield) where tagged, each from its year, pulsing while recent ----------
function updateBattles(t, time) {
  if (typeof BATTLES === 'undefined') return; const on = !!LAYERS.battles;
  if (!btMesh) { btMesh = new THREE.InstancedMesh(mergeGeometries([new THREE.CylinderGeometry(0.18, 0.3, 1.6, 6).translate(0, 0.8, 0), new THREE.ConeGeometry(0.34, 0.5, 6).translate(0, 1.85, 0)]), new THREE.MeshStandardMaterial({ color: '#8f2a22', roughness: 0.6, metalness: 0.15 }), BATTLES.length); btMesh.frustumCulled = false; btMesh.castShadow = true; scene.add(btMesh);
    btRing = new THREE.InstancedMesh(new THREE.RingGeometry(1.0, 1.35, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.9, depthWrite: false }), BATTLES.length); btRing.frustumCulled = false; scene.add(btRing);
  }
  btMesh.visible = btRing.visible = on;
  let n = 0, nr = 0; const sz = R * 0.26;
  BATTLES.forEach((b, i) => { const vis = on && t >= b[1]; if (!vis) return;
    const [x, z] = projectLL(b[3], b[2]), j = pickHex(x, z), g = Math.max(0, groundAt(x, z));
    tmpM.compose(tmpP.set(x, g, z), tmpQ.identity(), tmpS.set(sz, sz, sz)); btMesh.setMatrixAt(n++, tmpM);
    const age = t - b[1]; if (age < 3) { const pulse = 1 + 0.35 * Math.sin(time * 4); tmpM.compose(tmpP.set(x, g + 0.3, z), tmpQ.identity(), tmpS.set(sz * 1.4 * pulse, 1, sz * 1.4 * pulse)); btRing.setMatrixAt(nr++, tmpM); } // recent: a pulsing ring
  });
  btMesh.count = n; btRing.count = nr; btMesh.instanceMatrix.needsUpdate = true; btRing.instanceMatrix.needsUpdate = true; }
// ---------- steam over cooling towers and smoke over a battle being fought: soft puffs that rise, swell and thin out ----------
const pwEmit = []; let puffSteam = null, puffSmoke = null, puffFlash = null, puffMill = null;
function updatePuffs(t, time) {
  if (!puffSteam) { const geo = new THREE.IcosahedronGeometry(1, 1), mk = (c, o, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), n); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; };
    puffSteam = mk('#f4f6f8', 0.5, 480); puffSmoke = mk('#4a4744', 0.55, 160); puffFlash = mk('#ffb347', 0.95, 40); puffMill = mk('#6a655f', 0.34, 480); }
  const dist = camera.position.distanceTo(controls.target), cx = controls.target.x, cz = controls.target.z, night = LAYERS.night ? 0.45 : 1; puffSteam.material.opacity = 0.5 * night;
  let n = 0; if (LAYERS.power && dist < 4200) { const reach = dist * 1.3; for (const [x, y, z, sz] of pwEmit) { if (n >= 476 || Math.abs(x - cx) > reach || Math.abs(z - cz) > reach) continue;
      for (let k = 0; k < 4; k++) { const ph = (time * 0.11 + k / 4 + (x * 0.013 + z * 0.007) % 1) % 1, s = sz * (0.45 + ph * 1.5) * (1 - ph * ph * 0.55); // rise, swell, then thin away
        tmpM.compose(tmpP.set(x + ph * sz * 2.4, y + ph * sz * 4.2, z + Math.sin(ph * 5 + k) * sz * 0.25), tmpQ.identity(), tmpS.set(s, s * 0.8, s)); puffSteam.setMatrixAt(n++, tmpM); } } }
  puffSteam.count = n; puffSteam.instanceMatrix.needsUpdate = true;
  { let m = 0; if (dist < 1500 && landShow) { const reach = dist * 1.2 + 80; for (const [x, y, z, sz] of smoke) { if (m >= 474 || Math.abs(x - cx) > reach || Math.abs(z - cz) > reach) continue; for (let k = 0; k < 6; k++) { const ph = (time * .10 + k / 6 + (x * .013 + z * .007) % 1 + 1) % 1, s = sz * (.22 + ph * 1.15) * (1 - ph * ph * .55); tmpM.compose(tmpP.set(x + ph * sz * 4.6, y + ph * sz * 4.6 - ph * ph * 1.4, z + Math.sin(ph * 5 + k) * .3), tmpQ.identity(), tmpS.set(s, s * .85, s)); puffMill.setMatrixAt(m++, tmpM); } } } puffMill.count = m; puffMill.instanceMatrix.needsUpdate = true; if (m) n = 1; }
  let ns = 0, nf = 0; if (LAYERS.battles && typeof BATTLES !== 'undefined' && dist < 6000) for (const b of BATTLES) { const age = t - b[1]; if (age < 0 || age >= 1.5 || ns >= 152) continue; // the year it is fought
      const [x, z] = projectLL(b[3], b[2]), j = pickHex(x, z), g = Math.max(0, groundAt(x, z)), h = hashStr(b[0]);
      for (let k = 0; k < 8; k++) { const a = (h % 628) / 100 + k * 2.4, rr = R * (0.25 + (k % 3) * 0.18), ph = (time * 0.16 + k / 8) % 1, s = R * (0.1 + ph * 0.3) * (1 - ph * 0.4);
        tmpM.compose(tmpP.set(x + Math.cos(a) * rr + ph * R * 0.35, g + R * 0.1 + ph * R * 0.9, z + Math.sin(a) * rr), tmpQ.identity(), tmpS.set(s, s * 0.85, s)); puffSmoke.setMatrixAt(ns++, tmpM);
        if (k < 3 && nf < 40) { const fl = Math.sin(time * 9 + k * 2.1 + h) > 0.82 ? 1 : 0; if (fl) { const fs = R * 0.07; tmpM.compose(tmpP.set(x + Math.cos(a) * rr, g + R * 0.1, z + Math.sin(a) * rr), tmpQ.identity(), tmpS.set(fs, fs, fs)); puffFlash.setMatrixAt(nf++, tmpM); } } } } // cannon flashes
  puffSmoke.count = ns; puffFlash.count = nf; puffSmoke.instanceMatrix.needsUpdate = true; puffFlash.instanceMatrix.needsUpdate = true;
  if (n || ns) needs = true; }
window.battleCounts = t => typeof BATTLES === 'undefined' ? 0 : BATTLES.filter(b => t >= b[1]).length;
window.canalCounts = t => typeof CANALS === 'undefined' ? 0 : CANALS.filter(c => t >= c[1] && (!c[2] || t < c[2])).length;
window.powerCounts = t => { if (typeof POWER === 'undefined') return { n: 0, gw: 0 }; let n = 0, mw = 0; for (const e of POWER) if (pwOn(e, t)) { n++; mw += e[2]; } return { n, gw: Math.round(mw / 1000), mw: Math.round(mw) }; };
// trains, cars, ships and aircraft outside the picture are not drawn
const sightF = new THREE.Frustum(), sightM = new THREE.Matrix4(), sightS = new THREE.Sphere(); function lookOut() { camera.updateMatrixWorld(); sightF.setFromProjectionMatrix(sightM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); } const inSight = (x, y, z, r) => { sightS.center.set(x, y, z); sightS.radius = r; return sightF.intersectsSphere(sightS); };
function updateTransport(time) {
  if (!trainMesh) return; const t = view.year; updateBattles(t, time); updatePuffs(t, time); if (railPaths) retime(); updateRailLines(t); updateRouteLines(t); for (const m of flowMats) m.uniforms.uT.value = time;
  const dist = camera.position.distanceTo(controls.target), near = dist < 4500; // small traffic is only drawn when close enough to see it
  trainMesh.visible = hsrMesh.visible = !!LAYERS.rail; [wagonMesh, carMesh, truckMesh].forEach(m => m.visible = !!LAYERS.road && near); planeMesh.visible = propMesh.visible = !!LAYERS.air;
  [shipSail, shipSteam, shipBox, shipTank, wakeMesh].forEach(m => m && (m.visible = !!LAYERS.sea)); if (wakeMesh) wakeMesh.visible = wakeMesh.visible && dist < 3600; { const lo = dist > 430, g = t < 1950 ? lo ? VH_.steamLo : VH_.steam : t < 1985 ? lo ? VH_.dieselLo : VH_.diesel : lo ? VH_.emuLo : VH_.emu; lookOut(); if (trainMesh.geometry !== g) trainMesh.geometry = g; const c = t < 1928 ? VH_.oldcar : VH_.car; if (carMesh.geometry !== c) carMesh.geometry = c; const p = t < 1934 ? VH_.biplane : VH_.prop; if (propMesh.geometry !== p) propMesh.geometry = p; } const seen = (x, z) => inSight(x, SEA + 14, z, 46);
  const Y = new THREE.Vector3(0, 1, 0), size = R * Math.max(.33, Math.min(1, dist / 2600)), tsz = R * Math.max(.26, Math.min(.85, dist / 3600)), uw = wayU.uW.value; // trains and cars shrink with their tracks as you come closer
  // trains: steam (dark), then diesel and electric liveries, then high-speed trains on their own lines
  const liv = t < 1950 ? ['#a8342a', '#2f6e4c', '#9a6a36', '#7a2f3a'] : t < 1985 ? ['#8a2b22', '#2a5d8f', '#4c5b2f', '#b8860b'] : ['#c9ccd2', '#1f5fa8', '#b03a2e', '#e8e8e8'];
  let n = 0, h = 0;
  for (const [k, r] of railPaths.entries()) { if (t < r.y0 || !LAYERS.rail) continue;
    const per = r.hsr ? 3 : t < 1870 ? 1 : t < 1920 ? 2 : 3, sp = R * (r.hsr ? 4.2 : t < 1900 ? .8 : t < 1960 ? 1.3 : 2);
    for (let q = 0; q < per; q++) { const back = (k + q) % 2, u = (time * sp / r.len + k * .29 + q / per) % 1, d = (back ? 1 - u : u) * r.len, [x, z, y, ang] = along(r, d);
      if (q === 0 && follow && follow.kind === 'rail' && follow.r === r) { follow.pos.set(x, y, z); follow.has = true; } if (!seen(x, z)) continue;
      tmpM.compose(tmpP.set(x, y + .25, z), tmpQ.setFromAxisAngle(Y, ang + (back ? Math.PI : 0)), tmpS.set(tsz, tsz, tsz));
      if (r.hsr) { if (h < 200) { hsrMesh.setColorAt(h, LINER[k % 4]); hsrMesh.setMatrixAt(h++, tmpM); } } else if (n < 700) { trainMesh.setMatrixAt(n, tmpM); trainMesh.setColorAt(n, tmpC.set(liv[(k + q) % liv.length])); n++; } } }
  trainMesh.count = n; hsrMesh.count = h; trainMesh.instanceMatrix.needsUpdate = hsrMesh.instanceMatrix.needsUpdate = true; if (hsrMesh.instanceColor) hsrMesh.instanceColor.needsUpdate = true; if (trainMesh.instanceColor) trainMesh.instanceColor.needsUpdate = true;
  // road traffic: wagons and coaches, then cars and lorries; motorways busiest
  let w = 0, c = 0, tr = 0;
  if (LAYERS.road && near) for (const [k, r] of roadPaths.entries()) { if (!roadOn(r, t)) continue;
    const motor = t >= 1910 && r.kind !== 'trail' || t >= 1930, cars = !motor ? 0 : r.kind === 'motorway' ? (t >= 1980 ? 7 : 4) : t >= 1950 ? 3 : 2, trucks = !motor ? 0 : r.kind === 'motorway' ? (t >= 1980 ? 3 : 2) : 1, wag = motor ? 0 : t < 1800 ? 1 : 2;
    const sp = R * (motor ? (r.kind === 'motorway' ? 2.6 : 1.6) : .35), tot = cars + trucks + wag;
    for (let q = 0; q < tot; q++) { const back = q % 2, u = (time * sp * (1 + (q % 3) * .08) / r.len + k * .41 + q / tot) % 1, d = (back ? 1 - u : u) * r.len, [x, z, y, ang] = along(r, d), a = ang + (back ? Math.PI : 0), lane = R * uw * (r.kind === 'motorway' ? .15 * (q % 3 ? .31 : .70) : (r.kind === 'road' ? .085 : .07) * .45);
      tmpM.compose(tmpP.set(x + Math.sin(a) * lane, y + .2, z + Math.cos(a) * lane), tmpQ.setFromAxisAngle(Y, a), tmpS.set(size, size, size));
      if (follow && follow.kind === 'road' && follow.r === r && q === (cars ? wag + trucks : 0)) { follow.pos.set(x + Math.sin(a) * lane, y, z + Math.cos(a) * lane); follow.has = true; follow.veh = cars ? 'car' : 'wagon'; }
      if (!seen(x, z)) continue; if (q < wag) { if (w < 600) wagonMesh.setMatrixAt(w++, tmpM); } else if (q < wag + trucks) { if (tr < 1400) { truckMesh.setColorAt(tr, LORRY[(k + q) % 5]); truckMesh.setMatrixAt(tr++, tmpM); } } else if (c < 3200) { carMesh.setColorAt(c, CARS[(k * 3 + q * 7) % 10]); carMesh.setMatrixAt(c++, tmpM); } } }
  wagonMesh.count = w; carMesh.count = c; truckMesh.count = tr; [wagonMesh, carMesh, truckMesh].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  // aircraft: biplanes and propeller airliners, then jets; more of them every decade
  const zf = Math.max(0.14, Math.min(1, dist / 3600)); // aircraft shrink as you zoom in, so they never swamp the map
  let m = 0, pr = 0; const jet = t >= 1958, perR = t < 1958 ? 1 : t < 1980 ? 2 : t < 2000 ? 3 : 4;
  updateAirports(t); updatePower(t);
  if (LAYERS.air) for (const [k, [a, b, y0]] of AIR.entries()) { if (t < airOpen(k)) continue; const C1 = cityByName(a), C2 = cityByName(b); if (!C1 || !C2) continue; const A = airportOf(C1), B = airportOf(C2);
    const L = Math.hypot(B.x - A.x, B.z - A.z), spd = R * (jet ? 6 : 3), climb = R * (jet ? 6 : 4);
    for (let q = 0; q < perR; q++) { const u = (time * spd / L + k * .37 + q / perR) % 1, back = (k + q) % 2, s2 = back ? 1 - u : u, x = A.x + (B.x - A.x) * s2, z = A.z + (B.z - A.z) * s2,
      f = Math.min(1, Math.min(s2, 1 - s2) * L / climb), fe = f * f * (3 - 2 * f), y = A.g + (B.g - A.g) * s2 + 0.8 + fe * ((jet ? 60 : 30) + Math.sin(Math.PI * s2) * (L * (jet ? .08 : .04) + (jet ? 40 : 20))); // take off, cruise, land
      const ang = Math.atan2(-(B.z - A.z), B.x - A.x) + (back ? Math.PI : 0); if (q === 0 && follow && follow.kind === 'air' && follow.k === k) { follow.pos.set(x, y, z); follow.has = true; } if (!inSight(x, y, z, 60)) continue; tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromAxisAngle(Y, ang), tmpS.set(R * 1.6 * zf, R * 1.6 * zf, R * 1.6 * zf));
      if (jet) { if (m < 400) planeMesh.setMatrixAt(m++, tmpM); } else if (pr < 200) propMesh.setMatrixAt(pr++, tmpM); } }
  planeMesh.count = m; propMesh.count = pr; planeMesh.instanceMatrix.needsUpdate = propMesh.instanceMatrix.needsUpdate = true;
}
// ---------- ride along: the camera follows one real train, plane or ship of this year ----------
let follow = null;
const RIDE_KINDS = ['rail', 'road', 'air', 'sea'], RIDE_IC = { rail: '🚂', road: '🚗', air: '✈️', sea: '🚢' };
function rideLabel(f) { const t = Math.round(view.year), nm0 = n => { const c = cityByName(n); return c ? cityName(c, t) : n; }; // the names of the year
  if (f.kind === 'rail') return `${RIDE_IC.rail} ${f.r.hsr ? 'High-speed train' : t < 1900 ? 'Steam train' : t < 1960 ? 'Express train' : 'Train'} · ${nm0(f.r.a)} – ${nm0(f.r.b)} · ${f.r.ck ? 'your line, ' : ''}line opened ${f.r.y00}`;
  if (f.kind === 'road') { const r = f.r, cc = cityByName(r.a)?.c, MW = { USA: r.y0 >= 1956 ? 'Interstate' : 'Turnpike', DEU: 'Autobahn', AUT: 'Autobahn', PRU: 'Autobahn', FRA: 'Autoroute', ITA: 'Autostrada', ESP: 'Autopista', MEX: 'Autopista', CAN: 'Highway', GBR: 'Motorway', NLD: 'Snelweg' }, nm = r.kind === 'motorway' ? MW[cc] || 'Motorway' : r.kind === 'road' ? (cc === 'USA' ? 'US Highway' : 'Highway') : 'Post road'; return `${t < 1910 || r.kind === 'trail' && t < 1930 ? '🐎 Stagecoach' : RIDE_IC.road + (t < 1950 ? ' Motor car' : ' Car')} · ${nm} · ${nm0(r.a)} – ${nm0(r.b)} · open since ${r.y0}`; }
  if (f.kind === 'air') { const [a, b] = AIR[f.k], pa = typeof airportAt === 'function' && airportAt(a, t), pb = typeof airportAt === 'function' && airportAt(b, t), nm = (c, p) => p && p.name ? `${nm0(c)} (${p.name})` : nm0(c); return `${RIDE_IC.air} ${t < 1958 ? 'Propeller airliner' : 'Jet airliner'} · ${nm(a, pa)} – ${nm(b, pb)} · ${AIR[f.k].ck ? 'your airline, ' : ''}route opened ${airOpen(f.k)}`; }
  const L = f.L; return `${RIDE_IC.sea} ${t < 1860 ? 'Sailing ship' : t < 1965 ? 'Steamship' : 'Container ship'} · ${nm0(L.a)} – ${nm0(L.b)}`; }
function rideBar() { let el = document.getElementById('ride'); if (!el) { el = document.createElement('div'); el.id = 'ride'; document.body.appendChild(el); }
  if (!follow) { el.style.display = 'none'; return; } el.style.display = '';
  el.innerHTML = `<span>${rideLabel(follow)}</span>` + RIDE_KINDS.map(k => `<button class="${follow.kind === k ? 'on' : ''}" title="Ride a ${k === 'rail' ? 'train' : k === 'road' ? 'car' : k === 'air' ? 'plane' : 'ship'}" onclick="V3.ride('${k}', true)">${RIDE_IC[k]}</button>`).join('') + `<button title="Stop (Esc)" onclick="V3.ride(null)">✕</button>`; }
function ride(kind, next) { // kind: 'rail' | 'air' | 'sea' | null to stop; next picks the following vehicle of that kind
  if (!active) return null;
  if (!kind) { follow = null; rideBar(); window.dispatchEvent(new Event('ride-change')); return null; }
  const t = view.year, tg = controls.target, cand = [];
  const near = pts => { let m = 1e12; for (let i = 0; i < pts.length; i += 3) { const d = Math.hypot(pts[i][0] - tg.x, pts[i][1] - tg.z); if (d < m) m = d; } return m; };
  if (kind === 'rail') { ensureRails(); retime(); for (const r of railPaths) if (t >= r.y0) cand.push([near(r.pts), { kind, r }]); }
  if (kind === 'road') { ensureRails(); retime(); for (const r of roadPaths) if (roadOn(r, t)) cand.push([near(r.pts) + (r.kind === 'motorway' ? 0 : r.kind === 'road' ? R * 2 : R * 4), { kind, r }]); }
  if (kind === 'air') AIR.forEach(([a, b], k) => { if (t < airOpen(k)) return; const A = cityByName(a), B = cityByName(b); if (A && B) cand.push([near([[A.x, A.y], [(A.x + B.x) / 2, (A.y + B.y) / 2], [B.x, B.y]]), { kind, k }]); });
  if (kind === 'sea') { ensureLanes(); for (const L of lanePaths) if (t >= L.y0 && t <= L.y1) cand.push([near(L.pts), { kind, L }]); }
  if (!cand.length) { follow = null; rideBar(); window.dispatchEvent(new Event('ride-change')); window.toast && toast(kind === 'road' ? `No roads here in ${Math.round(t)}.` : kind === 'air' ? `No airliners fly yet in ${Math.round(t)}.` : kind === 'rail' ? `No railways run yet in ${Math.round(t)}.` : `No ships sail here in ${Math.round(t)}.`); return null; }
  cand.sort((p, q) => p[0] - q[0]); let i = 0;
  if (next && follow && follow.kind === kind) { const id = o => o.r || o.L || 'k' + o.k, cur = cand.findIndex(c => id(c[1]) === id(follow)); i = (cur + 1) % Math.min(cand.length, 12); }
  if (kind === 'rail') LAYERS.rail || setLayer('rail', 1); if (kind === 'air') LAYERS.air || setLayer('air', 1); if (kind === 'sea') LAYERS.sea || setLayer('sea', 1); if (kind === 'road') LAYERS.road || setLayer('road', 1);
  follow = Object.assign(cand[i][1], { pos: new THREE.Vector3(), has: false, t0: performance.now(), dist: kind === 'air' ? R * 34 : kind === 'sea' ? R * 22 : kind === 'road' ? R * 8 : R * 13 });
  zoomTo = null; rideBar(); window.dispatchEvent(new Event('ride-change')); needs = true; return rideLabel(follow); }
let rideRing = null;
function followStep(dt) { if (rideRing) rideRing.visible = !!(follow && follow.has); if (!follow) return; if (!follow.has) { ride(null); return; }
  if (!rideRing) { rideRing = new THREE.Mesh(new THREE.RingGeometry(R * .55, R * .75, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5d37a, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide })); rideRing.renderOrder = 5; scene.add(rideRing); }
  { const ph = performance.now() / 1000, sc = 1 + 0.18 * Math.sin(ph * 4); rideRing.position.copy(follow.pos); rideRing.position.y += follow.kind === 'sea' ? 1.6 : .6; rideRing.scale.setScalar(sc * (follow.kind === 'air' ? 1.6 : follow.kind === 'road' ? .45 : 1)); rideRing.material.opacity = .65 + .3 * Math.sin(ph * 4); }
  const tg = controls.target, want = follow.pos.clone(); if (follow.kind !== 'air') want.y = 0; else want.y *= 0.6;
  const k = performance.now() - follow.t0 < 1200 ? Math.min(1, dt * 4) : Math.min(1, dt * 10), d = want.sub(tg).multiplyScalar(k);
  tg.add(d); camera.position.add(d);
  if (!follow.d0) follow.d0 = camera.position.distanceTo(tg);
  { const e = Math.min(1, (performance.now() - follow.t0) / 1600); if (e < 1 || !follow.zoomed) { const w = e * e * (3 - 2 * e), off = camera.position.clone().sub(tg); off.setLength(follow.d0 + (follow.dist - follow.d0) * w); camera.position.copy(tg).add(off); if (e >= 1) follow.zoomed = true; } }
  controls.update(); needs = true; if (Math.round(view.year) !== follow.yr) { follow.yr = Math.round(view.year); rideBar(); } }
window.addEventListener('keydown', e => { if (e.key === 'Escape' && follow) ride(null); });
// on a slow graphics card the picture grows coarser step by step until the map moves freely again
let slowT = 0, slowN = 0, eased = 0;
function lighter(ms) { if (document.hidden || ms > 900 || eased > 4 || window.V3_KEEP) return; slowT += ms; if (++slowN < 50) return; const m = slowT / slowN; slowT = slowN = 0; if (m < 40) return; eased++;
  const pr = renderer.getPixelRatio(), dn = (m > 75 ? [1] : [1.5, 1.2, 1]).find(v => v < pr - .05), sh = sun.shadow; if (dn) { renderer.setPixelRatio(dn); resize3d(); } else if (sh.mapSize.x > 1024) { sh.mapSize.set(sh.mapSize.x / 2, sh.mapSize.x / 2); if (sh.map) { sh.map.dispose(); sh.map = null; } shKey = ''; } needs = true; }
function frame(now) {
  if (!active) return; raf = requestAnimationFrame(frame);
  if (window.BV_OPEN || window.TITLE_COVER || window.CityView && CityView.active || window.STAGE_BUSY && !follow && document.querySelector('.modal.open')) { t0 = now; return; } // a battle scene or a city covers the map, or a card's picture is in the making: leave the processor to it
  lighter(now - t0); const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
  if (document.body.classList.contains('mode-start') && !introOn) { const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(camera.up, dt * 0.012); camera.position.copy(controls.target).add(off); needs = true; } // the title screen: the map turns slowly
  // keyboard pan / rotate
  if (Object.keys(keys).length) { const d = camera.position.distanceTo(controls.target) * dt * 0.9, fw = new THREE.Vector3(), rt = new THREE.Vector3();
    camera.getWorldDirection(fw); fw.y = 0; fw.normalize(); rt.crossVectors(fw, camera.up).normalize(); const mv = new THREE.Vector3();
    if (keys.w || keys.ArrowUp) mv.add(fw); if (keys.s || keys.ArrowDown) mv.sub(fw); if (keys.d || keys.ArrowRight) mv.add(rt); if (keys.a || keys.ArrowLeft) mv.sub(rt);
    mv.multiplyScalar(d); camera.position.add(mv); controls.target.add(mv);
    if (keys.q || keys.e) { const ang = (keys.q ? 1 : -1) * dt * 1.2, off = camera.position.clone().sub(controls.target); off.applyAxisAngle(camera.up, ang); camera.position.copy(controls.target).add(off); }
    needs = true; }
  if (zoomTo) { // ease toward the wanted distance, scaling the view about the point under the cursor
    const d = camera.position.distanceTo(controls.target), nd = d + (zoomTo.d - d) * Math.min(1, dt * 11), k = nd / d, A = zoomTo.a;
    camera.position.sub(A).multiplyScalar(k).add(A); controls.target.sub(A).multiplyScalar(k).add(A); controls.target.y = 0;
    if (Math.abs(nd - zoomTo.d) < zoomTo.d * 0.002) zoomTo = null; needs = true; }
  controls.update();
  if (follow) follow.has = false; updateShips(now / 1000); updateTransport(now / 1000); updateBlades(now / 1000); followStep(dt);
  // sun & shadow box follow the view
  const tg = controls.target, dist = camera.position.distanceTo(tg), box = Math.min(9000, Math.max(500, Math.pow(1.25, Math.ceil(Math.log(dist * 1.25) / Math.log(1.25)))));
  { const tx = box * 2 / sun.shadow.mapSize.x, sx = Math.round(tg.x / tx) * tx, sz = Math.round(tg.z / tx) * tx; // move the shadow map only in whole texels, so shadows do not crawl
    sun.position.set(sx - box * .6, box * 1.1, sz - box * .9); sun.target.position.set(sx, 0, sz); }
  { const nr = Math.max(2, Math.min(60, dist * 0.02)), fr = Math.max(4000, dist * 6), dk = Math.round(Math.log(nr) * 8) + ':' + Math.round(Math.log(fr) * 8);
    if (dk !== depthKey) { depthKey = dk; camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); } }
  const sc = sun.shadow.camera; if (sc.right !== box) { sc.left = -box; sc.right = box; sc.top = box; sc.bottom = -box; sc.near = 1; sc.far = box * 4; sc.updateProjectionMatrix(); }
  scene.fog.near = dist * 1.4; scene.fog.far = dist * 4.5;
  { const k = sun.target.position.x + ':' + sun.target.position.z + ':' + box; if (k !== shKey || ++shN > 5) { shKey = k; shN = 0; renderer.shadowMap.needsUpdate = true; } } // shadows are redrawn when the view moves, otherwise a few times a second
  wayU.uW.value = Math.max(.42, Math.min(1.3, .32 + dist / 3700)); wayU.uT.value = now / 1000 % 3600;
  if (TW) { const nh = dist < 3300, sh = dist < 1700; for (const k in TW) { const hs = HOUSES.includes(k), tow = k === 'tower' || k === 'step' || k === 'taper' || k === 'slab'; TW[k].show(tow ? dist < 7500 : hs ? nh : dist < 4300); TW[k].cast(tow ? dist < 4300 : sh || !hs && dist < 2600); }
    for (const k in WK) { const v = k[0] === 'v' && k[1] === '_', big = /tower|rig|solar|csp|coal|iron|pump|derrick/.test(k); WK[k].show(k.startsWith('port') ? dist < 4600 : k.startsWith('aero') ? !!LAYERS.air && dist < 4600 : landShow && dist < (v ? 1900 : big ? 5200 : 2500)); if (k !== 'solar') WK[k].cast(dist < 1700 || big && dist < 3000); } if (sailMesh) sailMesh.visible = landShow && dist < 2500; }
  if (!LAYERS.night) { const h = Math.max(0, Math.min(1, (dist - 500) / 4500)), q = 1 - (1 - h) * (1 - h); scene.background.set('#9dbacb').lerp(tmpC.set('#31526e'), q); scene.fog.color.copy(scene.background); townU.uSky.value.set('#bcd4e6'); }
  if (nmMesh) { const m = nmMesh.material.uniforms, u = Math.max(0, Math.min(1, (dist - 3300) / 2900)); nmMesh.visible = nmShown(); m.uPx.value = glCanvas.clientHeight / (2 * Math.tan(FOV / 2 * Math.PI / 180)); m.uK.value = (.42 + .50 * u * u * (3 - 2 * u)) * (LAYERS.night ? .6 : 1); }
  tickWonders(now / 1000, dist); tickTerrain(LAND, now / 1000, dist, !!LAYERS.night, sunDir.copy(sun.position).sub(sun.target.position), camera.position);
  renderer.render(scene, camera);
  if (needs) { updateLabels(); needs = false; }
}
function resize3d() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (nightMat) nightMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  selLine.material.resolution.set(w, h); requestRender();
}
const sunDir = new THREE.Vector3(); let shKey = '', shN = 0;
// where a ray from the camera meets the ground or the water: step along it, then halve the last step
function landHit(ray) {
  const o = ray.origin, d = ray.direction; if (d.y > -1e-4) return null; let t = Math.max(0, (o.y - 160) / -d.y); const end = (o.y + 14) / -d.y, st = Math.max(1, (end - t) / 240); let last = t;
  const under = t => o.y + d.y * t < groundAt(o.x + d.x * t, o.z + d.z * t);
  for (; t <= end + st; t += st) { if (under(t)) { let a = last, b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; } return [o.x + d.x * b, o.z + d.z * b, b]; } last = t; }
  return null;
}
function pick(e) {
  const r = glCanvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(m, camera);
  // a wonder: its medallion from far off, its model close to
  { let bw = null, bd = 13; if (wPins.visible) for (const u of wSpots) { if (u.w.mark) continue; tmpP.set(u.x, u.y + u.top + 5, u.z).project(camera); if (tmpP.z > 1) continue; const d = Math.hypot((tmpP.x - m.x) * r.width / 2, (tmpP.y - m.y) * r.height / 2); if (d < bd) { bd = d; bw = u; } }
    if (!bw && camera.position.distanceTo(controls.target) < WNEAR * 1.3) { const near = wGroup.children.filter(o => o.visible && rc.ray.distanceToPoint(tmpP.set(o.userData.u.x, o.userData.u.y + o.userData.u.top / 2, o.userData.u.z)) < o.userData.u.rad + o.userData.u.top * .6), h = rc.intersectObjects(near, false)[0]; if (h) bw = h.object.userData.u; }
    if (bw) { view.sel = bw.h; if (bw.w.mark) showCity(bw.w.city); else showWonder(bw.w); update(); return; } }
  const hit = camera.position.distanceTo(controls.target) < 2600 ? rc.intersectObjects(Object.values(TW).flatMap(f => f.meshes()), false)[0] : null, g = landHit(rc.ray), first = hit && (!g || hit.distance < g[2] + R * .3);
  const wand = (x, z) => { const u = Math.max(0, Math.min(1, ((camera.position.distanceTo(controls.target) - 900) / 4200 - .1) / .52)), k = .26 + .74 * u * u * (3 - 2 * u), [a, b] = window.MapGL ? MapGL.wander(x, z) : [0, 0], h = pickHex(x + a * k, z + b * k); return h >= 0 && TER[h] > 2 ? h : pickHex(x, z); }, hx = first ? pickHex(hit.point.x, hit.point.z) : g ? wand(g[0], g[1]) : -1;
  if (hx < 0 || (!first && TER[hx] === 0)) return;
  const w = WONDERS.find(wd => wonderOwner(wd, view.year) && pickHex(...wonderXY(wd)) === hx);
  view.sel = hx;
  if (w && !(CHEX[hx] && cityPop(CHEX[hx], view.year) > 0)) showWonder(w); else if (CHEX[hx] && cityPop(CHEX[hx], view.year) > 0) showCity(CHEX[hx]); else showHex(hx);
  update();
}

// ---------- public ----------
function update() { if (!active) return; updateColors(); updateBorders(); updateNames(); updateCities(); updateImprovements(view.year); updateNight(view.year); updateHL(); requestRender(); drawMiniLegend(); }
function enter() {
  if (!renderer) init();
  active = true; view.is3D = true; document.body.classList.add('is3d'); resize3d();
  const dist = Math.min(controls.maxDistance, VH / cam.s / (2 * Math.tan(FOV / 2 * Math.PI / 180)));
  controls.target.set(cam.x, 0, cam.y); const pol = 0.85;
  camera.position.set(cam.x, Math.cos(pol) * dist, cam.y + Math.sin(pol) * dist); controls.update();
  kColors = kBorders = kCities = ''; kHL = null; kSel = -2; update();
  t0 = performance.now(); raf = requestAnimationFrame(frame);
}
// opening shot: the camera drops from high above, through a layer of cloud, down to the map
let introOn = false;
function intro(ms = 4200) {
  if (!active || introOn) return; introOn = true;
  const endP = camera.position.clone(), endT = controls.target.clone(), off = endP.clone().sub(endT), d = off.length();
  const startT = endT.clone().add(new THREE.Vector3(-d * .25, 0, d * .35)), startP = startT.clone().add(new THREE.Vector3(d * .15, d * 3.2, d * .5));
  const cl = document.createElement('div'); cl.id = 'clouds'; cl.style.setProperty('--ms', ms + 'ms');
  cl.innerHTML = Array.from({ length: 18 }, () => `<i style="left:${(Math.random() * 120 - 10).toFixed(0)}%;top:${(Math.random() * 120 - 10).toFixed(0)}%;width:${(25 + Math.random() * 35).toFixed(0)}vmax;height:${(14 + Math.random() * 18).toFixed(0)}vmax;animation-delay:${(Math.random() * 0.25 * ms).toFixed(0)}ms"></i>`).join('');
  document.body.appendChild(cl); setTimeout(() => cl.remove(), ms + 400);
  const t0i = performance.now(), ease = u => 1 - Math.pow(1 - u, 3);
  controls.enabled = false;
  (function step(now) { const u = Math.min(1, (now - t0i) / ms), e = ease(u);
    controls.target.lerpVectors(startT, endT, e); camera.position.lerpVectors(startP, endP, e);
    camera.lookAt(controls.target); needs = true;
    if (u < 1) requestAnimationFrame(step); else { controls.enabled = true; controls.update(); introOn = false; } })(t0i);
}
function exit() { if (follow) { follow = null; rideBar(); }
  active = false; view.is3D = false; cancelAnimationFrame(raf); document.body.classList.remove('is3d');
  const dist = camera.position.distanceTo(controls.target); cam.x = controls.target.x; cam.y = controls.target.z;
  cam.s = VH / (2 * Math.tan(FOV / 2 * Math.PI / 180) * dist); clampCam(); baseKey = ''; resize(); drawNow();
}
function sync() { if (!active) return; const dist = Math.min(controls.maxDistance, VH / cam.s / (2 * Math.tan(FOV / 2 * Math.PI / 180))), off = camera.position.clone().sub(controls.target).setLength(dist);
  controls.target.set(cam.x, 0, cam.y); camera.position.copy(controls.target).add(off); controls.update(); requestRender(); }
function flyTo(x, z) { if (!active) return; const from = controls.target.clone(), to = new THREE.Vector3(x, 0, z), off = camera.position.clone().sub(controls.target), s = performance.now();
  (function st(now) { const u = Math.min(1, (now - s) / 600), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(from, to, e); camera.position.copy(controls.target).add(off); requestRender(); if (u < 1) requestAnimationFrame(st); })(s); }
// a slow cinematic move to a new view: target, distance and a small turn of the heading, eased
function glide(x, z, dist, ms, turn = 0) { if (!active) return Promise.resolve(); zoomTo = null;
  const t0 = controls.target.clone(), off0 = camera.position.clone().sub(t0), d0 = off0.length(), t1 = new THREE.Vector3(x, 0, z), s0 = performance.now();
  const dir0 = off0.clone().normalize(), dir1 = new THREE.Vector3(-.3, .8, .6).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
  return new Promise(res => { (function st(now) { const u = Math.min(1, (now - s0) / ms), e = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, lift = Math.sin(Math.PI * u) * Math.max(0, Math.min(1, t0.distanceTo(t1) / 4000)) * 0.6;
    controls.target.lerpVectors(t0, t1, e); const d = Math.exp(Math.log(d0) * (1 - e) + Math.log(dist) * e) * (1 + lift), dir = dir0.clone().lerp(dir1, e).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, d); controls.update(); needs = true; if (u < 1 && active) requestAnimationFrame(st); else res(); })(performance.now()); }); }
window.V3 = { _s: () => scene, stats: () => ({ land: LAND && LAND.ms, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries }), enter, exit, update, sync, flyTo, intro, glide, ride, get center() { return active ? [controls.target.x, controls.target.z] : null; }, get riding() { return follow ? follow.kind : null; }, _ride: () => follow && [follow.pos.toArray(), controls.target.toArray(), camera.position.distanceTo(controls.target)], get active() { return active; }, _lanes: () => (ensureLanes(), lanePaths.map(l => l.pts.length)), _look: (x, z, d) => { controls.target.set(x, 0, z); camera.position.set(x - d * .3, d * .8, z + d * .6); controls.update(); needs = true; }, _rails: () => (ensureRails(), railPaths.length), _wp: (a, b) => { const p = waterPath(a, b); return p ? p.length : null; }, _cam: () => [camera.position.toArray(), controls.target.toArray()], _perf: (n = 60) => { const t0 = performance.now(); for (let k = 0; k < n; k++) { updateShips(k * .05); updateTransport(k * .05); } return { ms: (performance.now() - t0) / n, trains: trainMesh.count + hsrMesh.count, cars: carMesh.count + truckMesh.count + wagonMesh.count, planes: planeMesh.count + propMesh.count, ships: [shipSail, shipSteam, shipBox].reduce((a, m) => a + m.count, 0) }; } };
// WebGL can be missing (blocked graphics drivers, old devices): then the game stays on its 2D map and the 3D button is switched off
const HAS_GL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
window.HAS_GL = HAS_GL;
function no3D() { const b = document.getElementById('btn3d'); if (b) { b.disabled = true; b.title = '3D needs WebGL, which this browser has switched off'; b.style.opacity = '.4'; } }
if (!HAS_GL) (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', no3D) : no3D());
window.toggle3D = () => { if (!active && !HAS_GL) { no3D(); return; } if (!active) { try { enter(); } catch (e) { console.warn('3D unavailable:', e && e.message); active = false; view.is3D = false; document.body.classList.remove('is3d'); no3D(); return; } } else exit(); const b = document.getElementById('btn3d'); if (b) b.textContent = active ? '2D' : '3D'; try { localStorage.setItem('atlantic-3d', active ? '1' : '0'); } catch (e) {} };
document.dispatchEvent(new Event('v3ready'));
