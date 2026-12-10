// ===================== 3D VIEW (three.js) =====================
// Hex prisms raised by real elevation, towers sized by city population, mountains, forests,
// translucent water over shallow shelves, sun shadows. Shares all data & panels with the 2D map.
import * as THREE from 'three';
import { MapControls } from './vendor/jsm/controls/MapControls.js';
import { LineSegments2 } from './vendor/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from './vendor/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from './vendor/jsm/lines/LineMaterial.js';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';

const EXAG = 9;           // vertical exaggeration of elevation
const BASE = -14;         // sea floor / bottom of prisms
const FOV = 38;
let renderer, scene, camera, controls, glCanvas, labelBox;
let hexMesh, instHex = [], hexInst = new Int32Array(0), TOP;
let mtnMesh, snowMesh, treeMesh, pineMesh, cityMesh, plateMesh, wonderMesh, waterMat, sun;
let borderLine, hlLine, selLine, hemi, nightPts = null, nightKey = '', nightMat = null;
let keys = {}, active = false, raf = 0, t0 = performance.now();
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();

function topOf(i) {
  const t = TER[i];
  if (t === 0) return -9; if (t === 1) return -5; if (t === 2) return 0.5;
  return 2.5 + (G.elev[i] * 10 / 1000) * EXAG;
}

function init() {
  glCanvas = document.createElement('canvas'); glCanvas.id = 'gl';
  document.body.insertBefore(glCanvas, document.getElementById('map').nextSibling);
  labelBox = document.createElement('div'); labelBox.id = 'labels3d'; document.body.insertBefore(labelBox, glCanvas.nextSibling);
  renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 2.5;
  scene.add(sun); scene.add(sun.target);

  // sea floor + water
  const W = MAPW * 1.8, Hh = MAPH * 1.8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), new THREE.MeshStandardMaterial({ color: '#0b2440', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(MAPW / 2, BASE, MAPH / 2); floor.receiveShadow = true; scene.add(floor);
  waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: 'varying vec2 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: 'uniform float uTime; varying vec2 vW;\n#include <fog_pars_fragment>\nfloat h(vec2 p){ return .5*sin(p.x*.0047+uTime*.5)*sin(p.y*.0061-uTime*.37)+.3*sin((p.x*.8+p.y)*.0113+uTime*.8)+.2*sin((p.x-p.y*1.3)*.0171-uTime*.6); }\nvoid main(){ float w = h(vW); vec3 c = mix(vec3(.05,.18,.32), vec3(.12,.34,.52), .5+.25*w); c += vec3(.8,.9,1.)*smoothstep(.55,.95,w)*.05; gl_FragColor = vec4(c,.74);\n#include <fog_fragment>\n}' });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh, 1, 1), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(MAPW / 2, -1.5, MAPH / 2); water.renderOrder = 2; scene.add(water);

  buildHexes(); buildTerrainProps(); buildShips(); buildTransport(); buildImprovements(); applyNight();
  const lm = (w, c) => { const m = new LineMaterial({ linewidth: w, vertexColors: !c, color: c || 0xffffff, worldUnits: false, transparent: true, depthTest: true }); return m; };
  borderLine = new LineSegments2(new LineSegmentsGeometry(), lm(2.6)); borderLine.renderOrder = 3; scene.add(borderLine);
  hlLine = new LineSegments2(new LineSegmentsGeometry(), lm(3.2, 0xffe08a)); hlLine.renderOrder = 4; scene.add(hlLine);
  selLine = new LineSegments2(new LineSegmentsGeometry(), lm(3.5, 0xffffff)); selLine.renderOrder = 5; scene.add(selLine);
  // cities & wonders
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  cityMesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 }), 1600); cityMesh.castShadow = true; cityMesh.receiveShadow = true; cityMesh.count = 0; scene.add(cityMesh);
  const plate = new THREE.CylinderGeometry(R * 0.8, R * 0.8, 1.2, 6); plate.translate(0, 0.6, 0);
  plateMesh = new THREE.InstancedMesh(plate, new THREE.MeshStandardMaterial({ roughness: 0.9 }), 200); plateMesh.receiveShadow = true; plateMesh.count = 0; scene.add(plateMesh);
  const ob = new THREE.ConeGeometry(4.5, 1, 4); ob.translate(0, 0.5, 0);
  wonderMesh = new THREE.InstancedMesh(ob, new THREE.MeshStandardMaterial({ color: '#ffcf4d', emissive: '#7a5200', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 }), 60); wonderMesh.castShadow = true; wonderMesh.count = 0; scene.add(wonderMesh);

  // picking
  let down = null;
  glCanvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  glCanvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; pick(e); });
  window.addEventListener('resize', () => { if (active) resize3d(); });
  window.addEventListener('keydown', e => { if (!active) return; if (['w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && !/input|select|textarea/i.test(e.target.tagName)) { keys[e.key] = 1; requestRender(); } });
  window.addEventListener('keyup', e => { delete keys[e.key]; });
}

function buildHexes() {
  TOP = new Float32Array(N); for (let i = 0; i < N; i++) TOP[i] = topOf(i);
  instHex = []; hexInst = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) if (TER[i] !== 0) { hexInst[i] = instHex.length; instHex.push(i); }
  const g = new THREE.CylinderGeometry(R * 0.985, R * 0.985, 1, 6, 1); g.translate(0, 0.5, 0);
  hexMesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, flatShading: true }), instHex.length);
  hexMesh.castShadow = true; hexMesh.receiveShadow = true;
  instHex.forEach((i, k) => { const h = TOP[i] - BASE; tmpM.compose(tmpP.set(HX[i], BASE, HY[i]), tmpQ.identity(), tmpS.set(1, h, 1)); hexMesh.setMatrixAt(k, tmpM); hexMesh.setColorAt(k, tmpC.set('#777')); });
  scene.add(hexMesh);
}
function buildTerrainProps() {
  const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
  const mt = [], tr = [], pn = [];
  for (let i = 0; i < N; i++) {
    const t = TER[i]; if (t < 3) continue; const top = TOP[i];
    if (t === 12) { mt.push([HX[i] - R * .18, top, HY[i] + R * .08, 1.0 + rnd(i, 1) * .4]); mt.push([HX[i] + R * .32, top, HY[i] - R * .2, .6 + rnd(i, 2) * .3]); }
    else if (t === 11) mt.push([HX[i] + (rnd(i, 3) - .5) * R * .5, top, HY[i] + (rnd(i, 4) - .5) * R * .5, .38]);
    else if (t === 5 || t === 7) for (let k = 0; k < 5; k++) tr.push([HX[i] + (rnd(i, k * 2) - .5) * R * 1.1, top, HY[i] + (rnd(i, k * 2 + 1) - .5) * R * 1.1, .8 + rnd(i, k + 9) * .5, t]);
    else if (t === 6) for (let k = 0; k < 6; k++) pn.push([HX[i] + (rnd(i, k * 2) - .5) * R * 1.1, top, HY[i] + (rnd(i, k * 2 + 1) - .5) * R * 1.1, .8 + rnd(i, k + 9) * .5]);
  }
  const cone = new THREE.ConeGeometry(R * .55, R * 1.0, 5); cone.translate(0, R * .5, 0);
  mtnMesh = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ color: '#97887a', roughness: 1, flatShading: true }), mt.length);
  const cap = new THREE.ConeGeometry(R * .55 * .36, R * .36, 5); cap.translate(0, R * (1 - .36) + R * .18, 0);
  snowMesh = new THREE.InstancedMesh(cap, new THREE.MeshStandardMaterial({ color: '#f4f7fb', roughness: .8, flatShading: true }), mt.length);
  mt.forEach(([x, y, z, s], k) => { tmpM.compose(tmpP.set(x, y - 1, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k), tmpS.set(s, s, s)); mtnMesh.setMatrixAt(k, tmpM); snowMesh.setMatrixAt(k, s > .5 ? tmpM : tmpM.makeScale(0, 0, 0)); });
  mtnMesh.castShadow = snowMesh.castShadow = true; mtnMesh.receiveShadow = true; scene.add(mtnMesh, snowMesh);
  const tree = new THREE.IcosahedronGeometry(R * .13, 0); tree.translate(0, R * .17, 0);
  treeMesh = new THREE.InstancedMesh(tree, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), tr.length);
  tr.forEach(([x, y, z, s, t], k) => { tmpM.compose(tmpP.set(x, y, z), tmpQ.identity(), tmpS.set(s, s * (t === 7 ? 1.1 : 1.3), s)); treeMesh.setMatrixAt(k, tmpM); treeMesh.setColorAt(k, tmpC.set(t === 7 ? '#1f5a2a' : '#2f5f2c').offsetHSL(0, 0, (s - 1) * .05)); });
  const pine = new THREE.ConeGeometry(R * .09, R * .42, 5); pine.translate(0, R * .21, 0);
  pineMesh = new THREE.InstancedMesh(pine, new THREE.MeshStandardMaterial({ color: '#1f4430', roughness: 1, flatShading: true }), pn.length);
  pn.forEach(([x, y, z, s], k) => { tmpM.compose(tmpP.set(x, y, z), tmpQ.identity(), tmpS.set(s, s, s)); pineMesh.setMatrixAt(k, tmpM); });
  treeMesh.castShadow = pineMesh.castShadow = true; scene.add(treeMesh, pineMesh);
}

// ---------- dynamic layers ----------
let kColors = '', kBorders = '', kCities = '', kHL = null, kSel = -2;
function updateColors() {
  const t = view.year, si = snapIndex(t), key = view.lens + ':' + (view.lens === 'political' || view.lens === 'terrain' ? si : Math.round(t)) + ':' + view.ovVer;
  if (key === kColors) return; kColors = key;
  for (let k = 0; k < instHex.length; k++) { const i = instHex[k]; let c;
    if (TER[i] === 1) c = '#3f8fa8'; else if (TER[i] === 2) c = '#4a90c0'; else c = hexFill(i, si, t);
    hexMesh.setColorAt(k, tmpC.setStyle(c)); }
  hexMesh.instanceColor.needsUpdate = true;
  const showVeg = view.lens === 'political' || view.lens === 'terrain'; treeMesh.visible = pineMesh.visible = showVeg;
}
function edgeSeg(i, j, inset, lift) {
  const a = Math.atan2(HY[j] - HY[i], HX[j] - HX[i]), r = R * 0.985, cx = HX[i] - Math.cos(a) * inset, cz = HY[i] - Math.sin(a) * inset, y = TOP[i] + lift;
  return [cx + Math.cos(a - Math.PI / 6) * r, y, cz + Math.sin(a - Math.PI / 6) * r, cx + Math.cos(a + Math.PI / 6) * r, y, cz + Math.sin(a + Math.PI / 6) * r];
}
function updateBorders() {
  const si = snapIndex(view.year), key = view.lens + ':' + si + ':' + view.ovVer; if (key === kBorders) return; kBorders = key;
  const pos = [], col = [], pol = view.lens === 'political';
  if (view.lens !== 'terrain') for (let i = 0; i < N; i++) { if (!isLand(i)) continue; const p = polAt(si, i); if (p < 0) continue;
    for (const j of neighbors(i)) { const q = isLand(j) ? polAt(si, j) : -2; if (q === p) continue;
      pos.push(...edgeSeg(i, j, pol ? 2.5 : 0, 0.8));
      tmpC.setStyle(pol ? (NATIVE.has(p) ? '#5c4630' : pcolor(p)) : '#1a140d'); if (pol && !NATIVE.has(p)) tmpC.offsetHSL(0, 0.1, 0.06);
      col.push(tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b); } }
  const g = new LineSegmentsGeometry(); if (pos.length) { g.setPositions(pos); g.setColors(col); }
  borderLine.geometry.dispose(); borderLine.geometry = g; borderLine.material.linewidth = pol ? 2.6 : 1.1; borderLine.visible = pos.length > 0;
}
function outline(set, lift) {
  const pos = []; const S = set instanceof Set ? set : new Set(set);
  for (const i of S) for (const j of neighbors(i)) if (!S.has(j)) pos.push(...edgeSeg(i, j, 0, lift));
  const g = new LineSegmentsGeometry(); if (pos.length) g.setPositions(pos); return g;
}
function updateHL() {
  if (view.highlight !== kHL) { kHL = view.highlight; hlLine.geometry.dispose(); hlLine.geometry = outline(kHL || [], 1.6); hlLine.visible = !!(kHL && kHL.length); }
  if (view.sel !== kSel) { kSel = view.sel; selLine.geometry.dispose(); selLine.geometry = outline(kSel != null ? [kSel] : [], 2.2); selLine.visible = kSel != null; }
}
function updateCities() {
  const t = view.year, key = Math.round(t) + ':' + (view.playerHexes ? view.playerHexes.length : 0) + ':' + (state ? Object.keys(state.wonders).length : 0) + ':' + snapIndex(t) + ':' + view.ovVer;
  if (key === kCities) return; kCities = key;
  const si = snapIndex(t), era = Math.max(0, Math.min(1, (t - 1800) / 200));
  const stone = new THREE.Color('#d9c29a').lerp(new THREE.Color('#c9d6e6'), era), glass = new THREE.Color('#8fb3d9');
  let n = 0, np = 0;
  for (const c of CITIES) { const popK = cityPop(c, t); if (popK < 1) continue;
    const h = c.h, top = TOP[h], lg = Math.log10(popK + 1);
    const pp = polAt(si, h); tmpC.setStyle(pp >= 0 ? pcolor(pp) : '#888'); if (view.playerHexSet && view.playerHexSet.has(h)) tmpC.set('#ffd166');
    tmpM.compose(tmpP.set(c.x, top, c.y), tmpQ.identity(), tmpS.set(Math.min(1, .45 + lg * .14), 1, Math.min(1, .45 + lg * .14))); plateMesh.setMatrixAt(np, tmpM); plateMesh.setColorAt(np, tmpC); np++;
    const towers = Math.max(1, Math.min(9, Math.round(lg * 2.4 - 2))), Hmax = 4 + lg * lg * (t > 1880 ? 3.4 : 1.6);
    for (let k = 0; k < towers && n < 1600; k++) { const a = k * 2.399, rr = k === 0 ? 0 : R * (.16 + .09 * Math.sqrt(k));
      const hh = Hmax * (k === 0 ? 1 : .35 + .55 * ((Math.sin(c.k * 7 + k * 3.1) + 1) / 2)), w = R * (.13 + .03 * (k === 0));
      tmpM.compose(tmpP.set(c.x + Math.cos(a) * rr, top + 1.2, c.y + Math.sin(a) * rr), tmpQ.identity(), tmpS.set(w, hh, w)); cityMesh.setMatrixAt(n, tmpM);
      cityMesh.setColorAt(n, (t > 1930 && k < 3 ? tmpC.copy(glass) : tmpC.copy(stone)).offsetHSL(0, 0, ((k * 37) % 10 - 5) * .01)); n++; }
  }
  cityMesh.count = n; plateMesh.count = np; [cityMesh, plateMesh].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  let w = 0; for (const wd of WONDERS) { if (!wonderOwner(wd, t)) continue; const [x, y] = wonderXY(wd), h = pickHex(x, y);
    tmpM.compose(tmpP.set(x, TOP[h] + 1, y), tmpQ.identity(), tmpS.set(1, 26, 1)); wonderMesh.setMatrixAt(w++, tmpM); }
  wonderMesh.count = w; wonderMesh.instanceMatrix.needsUpdate = true;
}

// ---------- labels ----------
const pool = [];
// what a city is known for in a given year, from its real districts
const SPEC = [['TECH', 'Tech city'], ['FINANCE', 'Finance'], ['MOTOR', 'Motor city'], ['PHARMA', 'Biotech city'], ['MEDIA', 'Media city'], ['ENT', 'Entertainment city'], ['INDUSTRY', 'Industrial city'],
  ['MINING', 'Mining town'], ['MIL', 'Military town'], ['PORT', 'Port city'], ['CAMPUS', 'University city'], ['FAITH', 'Holy city'], ['CULTURE', 'City of the arts'], ['RAIL', 'Rail hub'], ['GOV', 'Capital']];
function cityTag(c, t) { const has = new Set((c.d || []).filter(d => d[1] <= t).map(d => d[0])); for (const [k, n] of SPEC) if (has.has(k)) return k === 'FINANCE' ? (has.has('GOV') ? 'Finance capital' : 'Finance city') : n; return ''; }
function cityGrowth(c, t) { const a = cityPop(c, Math.max(1700, t - 10)), b = cityPop(c, t); return a > 0 && t - 10 >= 1700 ? (Math.pow(b / a, 1 / 10) - 1) * 100 : null; }
window.cityTag = cityTag; window.cityGrowth = cityGrowth;
function updateLabels() {
  const t = view.year, si = snapIndex(t), list = [];
  for (const c of CITIES) { const p = cityPop(c, t); if (p >= 1) list.push([c, p]); }
  list.sort((a, b) => b[1] - a[1]);
  const dist = camera.position.distanceTo(controls.target), maxN = dist > 9000 ? 18 : dist > 5000 ? 35 : dist > 2500 ? 70 : 145;
  const W = glCanvas.clientWidth, H = glCanvas.clientHeight, placed = []; let k = 0;
  const topEl = document.getElementById('topstats'), hudB = topEl && topEl.offsetParent ? topEl.getBoundingClientRect().bottom + 4 : 0; // keep names out from under the stat chips
  for (const [c, p] of list) { if (k >= maxN) break;
    const lg = Math.log10(p + 1), hh = 4 + lg * lg * (t > 1880 ? 3.4 : 1.6);
    tmpP.set(c.x, TOP[c.h] + hh + 8, c.y).project(camera);
    if (tmpP.z > 1 || tmpP.x < -1.1 || tmpP.x > 1.1 || tmpP.y < -1.1 || tmpP.y > 1.1) continue;
    const tag = k < 30 && dist < 6500 ? cityTag(c, t) : '', gr = dist < 6500 ? cityGrowth(c, t) : null;
    const sx = (tmpP.x + 1) / 2 * W, sy = (1 - tmpP.y) / 2 * H, bw = (c.n.length * 7.6 + 58 + (gr != null ? 38 : 0)), bx = sx - bw / 2, by = sy - 18;
    if (by < hudB && bx + bw > 0) continue;
    const bt = tag ? 11 : 0; // a tag sits above the banner
    if (placed.some(b => bx < b[0] + b[2] && bx + bw > b[0] && by - bt < b[1] + 17 && by + 17 > b[1] - b[3])) continue; placed.push([bx, by, bw, bt]);
    let el = pool[k]; if (!el) { el = document.createElement('div'); el.className = 'l3'; el.innerHTML = '<i></i><b></b><span></span><em></em><u></u>'; labelBox.appendChild(el); pool[k] = el; }
    const pp = polAt(si, c.h); el.style.display = ''; el.style.transform = `translate(${bx.toFixed(0)}px,${by.toFixed(0)}px)`;
    const col = pp >= 0 ? pcolor(pp) : '#888'; el.style.setProperty('--oc', col);
    el.children[0].textContent = fmtN(p * 1000); el.children[1].textContent = c.n.toUpperCase(); el.children[2].textContent = '';
    el.children[3].textContent = gr == null ? '' : (gr >= 0 ? '+' : '') + gr.toFixed(1) + '%'; el.children[3].className = gr != null && gr < 0 ? 'dn' : '';
    el.children[4].textContent = tag; el.children[4].style.display = tag ? '' : 'none';
    el.onclick = () => { view.sel = c.h; showCity(c); requestRender(); }; k++; }
  for (let j = k; j < pool.length; j++) pool[j].style.display = 'none';
}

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
let shipSail, shipSteam, shipBox, lanePaths = null;
function shipGeoms() {
  const part = (g, x, y, z, col) => { g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(col); for (let i = 0; i < n; i++) c.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
  const hull = (l, w, h, col) => part(new THREE.BoxGeometry(l, h, w), 0, h / 2, 0, col);
  const sail = mergeGeometries([hull(1, .32, .16, '#5a3e26'), part(new THREE.BoxGeometry(.03, .7, .5), -.2, .5, 0, '#efe6cf'), part(new THREE.BoxGeometry(.03, .85, .55), .15, .58, 0, '#f4ecd8'), part(new THREE.BoxGeometry(.03, .45, .3), .42, .38, 0, '#efe6cf')]);
  const steam = mergeGeometries([hull(1, .26, .16, '#2b2f36'), part(new THREE.BoxGeometry(.5, .12, .2), -.05, .22, 0, '#e8e2d4'), part(new THREE.CylinderGeometry(.06, .06, .3, 8), 0, .38, 0, '#b3352b')]);
  const cbox = [hull(1.3, .3, .14, '#2f4b6e')]; const cols = ['#c0392b', '#2e86c1', '#d68910', '#1e8449', '#7d3c98'];
  for (let k = 0; k < 5; k++) cbox.push(part(new THREE.BoxGeometry(.18, .12, .24), -.4 + k * .2, .2, 0, cols[k]));
  cbox.push(part(new THREE.BoxGeometry(.14, .24, .26), .55, .26, 0, '#f2f2f2'));
  return [sail, steam, mergeGeometries(cbox)];
}
function waterPath(a, b) { return waterPath1(a, b, i => TER[i] <= 1) || strait(a, b); }
// the hex map closes a few narrow straits (Gibraltar, the Dardanelles, the Danish sounds, the St Lawrence):
// cheapest path where sea costs 1 and a coastal land tile costs 12, so ships cross only short necks of land
function strait(a, b) {
  const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b); if (!A || !B) return null;
  const wet = i => TER[i] <= 2, coastal = i => !wet(i) && neighbors(i).some(wet), cost = i => wet(i) ? 1 : coastal(i) ? 12 : 0;
  const dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), buckets = [];
  const push = (i, d) => { (buckets[d] = buckets[d] || []).push(i); };
  dist[A.h] = 0; push(0 + 0, 0); buckets[0] = [A.h];
  for (let d = 0; d < buckets.length && d < 4000; d++) { const bk = buckets[d]; if (!bk) continue;
    for (const i of bk) { if (dist[i] !== d) continue; if (i === B.h) { const p = []; for (let k = i; k >= 0; k = prev[k]) p.push(k); p.reverse(); return p.filter(wet).length > 3 ? p : null; }
      for (const j of neighbors(i)) { const c = j === B.h ? 1 : cost(j); if (!c) continue; const nd = d + c; if (nd < dist[j]) { dist[j] = nd; prev[j] = i; push(j, nd); } } } }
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
    for (const j of neighbors(i)) if (prev[j] === -2 && sea(j)) { prev[j] = i; q[qt++] = j; } }
  return null;
}
function buildShips() {
  const [g1, g2, g3] = shipGeoms(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), n = 60;
  [shipSail, shipSteam, shipBox] = [g1, g2, g3].map(g => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
}
function ensureLanes() {
  if (lanePaths) return; lanePaths = [];
  for (const [a, b, y0, y1, k] of LANES) { const p = waterPath(a, b); if (!p || p.length < 4) continue;
    const pts = p.map(i => [HX[i], HY[i]]), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    lanePaths.push({ pts, cum, len: cum[cum.length - 1], y0, y1, k, seed: lanePaths.length * 0.37 }); }
}
function updateShips(time) {
  if (!shipSail) return; ensureLanes();
  const t = view.year, mesh = t < 1860 ? shipSail : t < 1965 ? shipSteam : shipBox, size = R * (t < 1860 ? 1.1 : t < 1965 ? 1.3 : 1.5), speed = R * (t < 1860 ? 0.9 : t < 1965 ? 1.6 : 2.2);
  [shipSail, shipSteam, shipBox].forEach(m => { if (m !== mesh) m.count = 0; });
  let n = 0;
  for (const L of lanePaths) { if (t < L.y0 || t > L.y1) continue;
    for (let s = 0; s < L.k && n < 60; s++) { const back = s % 2 === 1; let d = ((time * speed / L.len + L.seed + s / L.k) % 1) * L.len; if (back) d = L.len - d;
      let i = 1; while (i < L.cum.length - 1 && L.cum[i] < d) i++;
      const [x0, z0] = L.pts[i - 1], [x1, z1] = L.pts[i], u = (d - L.cum[i - 1]) / Math.max(1e-6, L.cum[i] - L.cum[i - 1]), x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      const ang = Math.atan2(-(z1 - z0), x1 - x0) + (back ? Math.PI : 0);
      tmpM.compose(tmpP.set(x, -1.4 + Math.sin(time * 1.7 + s) * 0.15, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), tmpS.set(size, size, size)); mesh.setMatrixAt(n++, tmpM); } }
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
}

// ---------- railways and airliners ----------
const RAILS = [['Liverpool', 'Manchester', 1830], ['Baltimore', 'Washington', 1835], ['Brussels', 'Antwerp', 1835], ['London', 'Birmingham', 1838], ['Philadelphia', 'Baltimore', 1838],
  ['Leipzig', 'Dresden', 1839], ['Vienna', 'Prague', 1845], ['Berlin', 'Hamburg', 1846], ['Paris', 'Brussels', 1846], ['Moscow', 'St. Petersburg', 1851], ['New York', 'Chicago', 1853],
  ['Turin', 'Genoa', 1853], ['Paris', 'Lyon', 1856], ['Montreal', 'Toronto', 1856], ['Milan', 'Venice', 1857], ['Stockholm', 'Gothenburg', 1862], ['Lisbon', 'Porto', 1864],
  ['Chicago', 'San Francisco', 1869], ['Mexico City', 'Veracruz', 1873], ['Montreal', 'Vancouver', 1886], ['Paris', 'Istanbul', 1889]];
const AIR = [['London', 'New York', 1958], ['Paris', 'New York', 1959], ['New York', 'Los Angeles', 1959], ['Amsterdam', 'New York', 1960], ['Madrid', 'Mexico City', 1962],
  ['London', 'Moscow', 1959], ['Moscow', 'New York', 1968], ['Toronto', 'London', 1960], ['Frankfurt', 'Chicago', 1961], ['Rome', 'New York', 1960]];
let railLines = null, railPaths = null, trainMesh, planeMesh, railKey = '';
function landPath(a, b) {
  const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b); if (!A || !B) return null;
  const land = i => TER[i] >= 3, prev = new Int32Array(N).fill(-2), q = new Int32Array(N); let qh = 0, qt = 0; prev[A.h] = -1; q[qt++] = A.h;
  while (qh < qt) { const i = q[qh++]; if (i === B.h) { const p = []; for (let k = i; k >= 0; k = prev[k]) p.push(k); p.reverse(); return p; }
    for (const j of neighbors(i)) if (prev[j] === -2 && land(j)) { prev[j] = i; q[qt++] = j; } }
  return null;
}
function pathObj(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
function along(P, d) { let i = 1; while (i < P.cum.length - 1 && P.cum[i] < d) i++; const a = P.pts[i - 1], b = P.pts[i], u = (d - P.cum[i - 1]) / Math.max(1e-6, P.cum[i] - P.cum[i - 1]);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * u, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; }
function buildTransport() {
  const part = (g, x, y, z, col) => { g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(col); for (let i = 0; i < n; i++) c.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  trainMesh = new THREE.InstancedMesh(mergeGeometries([part(new THREE.BoxGeometry(.34, .2, .16), .34, .1, 0, '#cfd3d8'), part(new THREE.BoxGeometry(.3, .2, .16), 0, .1, 0, '#cfd3d8'), part(new THREE.BoxGeometry(.3, .2, .16), -.34, .1, 0, '#cfd3d8')]), mat, 40);
  planeMesh = new THREE.InstancedMesh(mergeGeometries([part(new THREE.CylinderGeometry(.05, .06, 1, 8).rotateZ(Math.PI / 2), 0, 0, 0, '#f2f4f6'), part(new THREE.BoxGeometry(.24, .02, .9), -.02, 0, 0, '#dfe3e8'), part(new THREE.BoxGeometry(.12, .02, .32), -.42, .02, 0, '#dfe3e8'), part(new THREE.BoxGeometry(.1, .2, .02), -.44, .1, 0, '#c0392b')]), mat, 30);
  [trainMesh, planeMesh].forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); });
}
function ensureRails() {
  if (railPaths) return; railPaths = [];
  for (const [a, b, y0] of RAILS) { const p = landPath(a, b); if (p && p.length > 1) railPaths.push({ ...pathObj(p.map(i => [HX[i], HY[i], TOP[i]])), y0 }); }
}
function updateRailLines(t) {
  ensureRails(); const key = LAYERS.rail + ':' + railPaths.filter(r => t >= r.y0).length + ':' + (t >= 1950); if (key === railKey) return; railKey = key;
  if (railLines) { scene.remove(railLines); railLines.geometry.dispose(); const mi = flowMats.indexOf(railLines.material); if (mi >= 0) flowMats.splice(mi, 1); railLines.material.dispose(); }
  if (!LAYERS.rail) { railLines = null; return; }
  const segs = []; for (const r of railPaths) { if (t < r.y0) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; segs.push([[a[0], a[2] + .7, a[1], r.cum[i - 1]], [b[0], b[2] + .7, b[1], r.cum[i]]]); } }
  railLines = segs.length ? flowLines(segs, t >= 1950 ? '#ffd27a' : '#e0a060', R * 1.6, R * 10) : null; if (railLines) scene.add(railLines);
}
// glowing route lines with light pulses running along them (the layers panel turns them on and off)
const LAYERS = (() => { try { return Object.assign({ rail: 1, sea: 1, air: 1, night: 0 }, JSON.parse(localStorage.getItem('aw-layers') || '{}')); } catch (e) { return { rail: 1, sea: 1, air: 1 }; } })();
window.setLayer = (k, on) => { LAYERS[k] = on ? 1 : 0; try { localStorage.setItem('aw-layers', JSON.stringify(LAYERS)); } catch (e) {} railKey = ''; seaKey = ''; airKey = ''; nightKey = ''; needs = true; if (k === 'night' && scene) { applyNight(); updateNight(view.year); requestRender(); } window.drawLayersUI && drawLayersUI(); };
window.mapLayers = () => LAYERS;
window.layerCounts = t => { ensureLanes(); ensureRails(); return { rail: railPaths.filter(r => t >= r.y0).length, sea: lanePaths.filter(l => t >= l.y0 && t <= l.y1).length, air: AIR.filter(a => t >= a[2]).length }; };
const flowMats = [];
function flowLines(segs, color, speed, spacing) { // segs: [[x,y,z,d], ...] pairs
  const pos = [], dd = []; for (const [a, b] of segs) { pos.push(a[0], a[1], a[2], b[0], b[1], b[2]); dd.push(a[3], b[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dd, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uS: { value: speed }, uP: { value: spacing } },
    vertexShader: 'attribute float aD; varying float vD; void main(){ vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uT; uniform vec3 uC; uniform float uS; uniform float uP; varying float vD; void main(){ float f = fract((vD - uT*uS)/uP); float p = smoothstep(0.0,0.08,f)*(1.0-smoothstep(0.08,0.35,f)); gl_FragColor = vec4(uC*(0.35+1.6*p), 0.32+0.6*p); }' });
  flowMats.push(m); return new THREE.LineSegments(g, m);
}
let seaLines = null, airLines = null, seaKey = '', airKey = '';
function rebuild(obj, make) { if (obj) { scene.remove(obj); obj.geometry.dispose(); flowMats.splice(flowMats.indexOf(obj.material), 1); obj.material.dispose(); } const o = make(); if (o) scene.add(o); return o; }
function updateRouteLines(t) {
  ensureLanes();
  const sk = LAYERS.sea + ':' + lanePaths.filter(l => t >= l.y0 && t <= l.y1).length;
  if (sk !== seaKey) { seaKey = sk; seaLines = rebuild(seaLines, () => { if (!LAYERS.sea) return null; const s = [];
    for (const L of lanePaths) { if (t < L.y0 || t > L.y1) continue; for (let i = 1; i < L.pts.length; i++) s.push([[L.pts[i - 1][0], -1.2, L.pts[i - 1][1], L.cum[i - 1]], [L.pts[i][0], -1.2, L.pts[i][1], L.cum[i]]]); }
    return s.length ? flowLines(s, '#7cc4ff', R * 1.2, R * 14) : null; }); }
  const ak = LAYERS.air + ':' + AIR.filter(a => t >= a[2]).length;
  if (ak !== airKey) { airKey = ak; airLines = rebuild(airLines, () => { if (!LAYERS.air) return null; const s = [];
    for (const [a, b, y0] of AIR) { if (t < y0) continue; const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b); if (!A || !B) continue; const L = Math.hypot(B.x - A.x, B.y - A.y);
      let prev = null; for (let k = 0; k <= 48; k++) { const s2 = k / 48, p = [A.x + (B.x - A.x) * s2, 60 + Math.sin(Math.PI * s2) * (L * .08 + 40), A.y + (B.y - A.y) * s2, s2 * L]; if (prev) s.push([prev, p]); prev = p; } }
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
  ['rig', 'Brent', 61.10, 1.70, 1976, 0, 1], ['rig', 'Statfjord', 61.25, 1.85, 1979, 0, 1], ['rig', 'Cantarell', 19.40, -92.20, 1979, 0, 2],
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
];
const SITE_ISO = { 'Groningen gas field': 'NLD', 'Ruhr coalfield': 'DEU', 'Saar coalfield': 'DEU', 'Nord-Pas-de-Calais coalfield': 'FRA', 'Borinage & Charleroi coalfields': 'BEL', 'Lorraine iron basin': 'FRA', 'Upper Silesian coalfield': 'POL', 'Schleswig-Holstein wind farms': 'DEU', 'Jutland wind turbines': 'DNK',
  Ekofisk: 'NOR', Statfjord: 'NOR', Troll: 'NOR', Forties: 'GBR', Brent: 'GBR', 'Hywind Scotland (floating)': 'GBR', Hornsea: 'GBR', 'Dogger Bank': 'GBR', 'London Array': 'GBR', Walney: 'GBR',
  'Horns Rev': 'DNK', 'Vindeby (first offshore wind farm)': 'DNK', Gemini: 'NLD', 'Gulf of Mexico offshore': 'USA', Cantarell: 'MEX', Hibernia: 'CAN', 'Block Island': 'USA', 'Vineyard Wind': 'USA' };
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
function buildImprovements() {
  placeSites();
  const part = (g, x, y, z, col) => { g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(col); for (let i = 0; i < n; i++) c.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); return g; };
  const box = (w, h, d, x, y, z, c) => part(new THREE.BoxGeometry(w, h, d), x, y, z, c), cyl = (r1, r2, h, s, x, y, z, c) => part(new THREE.CylinderGeometry(r1, r2, h, s), x, y, z, c);
  const lean = (g, ax, a) => { g.applyMatrix4(new THREE.Matrix4().makeRotationAxis(ax, a)); return g; };
  const r = R, G_ = {
    field: mergeGeometries([box(.46 * r, .04, .3 * r, 0, .02, 0, '#ffffff')]),
    windmill: mergeGeometries([cyl(.07 * r, .1 * r, .34 * r, 8, 0, .17 * r, 0, '#cbb894'), part(new THREE.ConeGeometry(.085 * r, .1 * r, 8), 0, .39 * r, 0, '#6b4a33')]),
    barn: mergeGeometries([box(.18 * r, .1 * r, .12 * r, 0, .05 * r, 0, '#9b2f24'), lean(box(.13 * r, .015 * r, .13 * r, 0, 0, 0, '#4a3a33'), new THREE.Vector3(1, 0, 0), 0).translate(0, .115 * r, 0), cyl(.045 * r, .045 * r, .22 * r, 10, .15 * r, .11 * r, 0, '#c9ccd0'), part(new THREE.SphereGeometry(.045 * r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), .15 * r, .22 * r, 0, '#aab0b6')]),
    pivot: mergeGeometries([cyl(.4 * r, .4 * r, .03, 24, 0, .02, 0, '#5f9a3c'), cyl(.04 * r, .04 * r, .05, 8, 0, .04, 0, '#c9ccd0'), box(.38 * r, .015 * r, .015 * r, .19 * r, .05 * r, 0, '#d9dde2')]),
    coal: mergeGeometries([lean(box(.02 * r, .36 * r, .02 * r, 0, 0, 0, '#2b2b2b'), new THREE.Vector3(0, 0, 1), .32).translate(-.05 * r, .17 * r, 0), lean(box(.02 * r, .36 * r, .02 * r, 0, 0, 0, '#2b2b2b'), new THREE.Vector3(0, 0, 1), -.32).translate(.05 * r, .17 * r, 0),
      cyl(.05 * r, .05 * r, .02 * r, 10, 0, .34 * r, 0, '#3a3a3a'), box(.16 * r, .1 * r, .12 * r, .1 * r, .05 * r, .06 * r, '#6e4b3a'), part(new THREE.ConeGeometry(.2 * r, .16 * r, 7), -.2 * r, .08 * r, -.14 * r, '#262626')]),
    iron: mergeGeometries([part(new THREE.ConeGeometry(.26 * r, .12 * r, 8), 0, .06 * r, 0, '#9a4a2a'), part(new THREE.ConeGeometry(.15 * r, .1 * r, 8), .05 * r, .17 * r, .02 * r, '#7c3a22'), box(.1 * r, .08 * r, .08 * r, .26 * r, .04 * r, .1 * r, '#5b5b5b')]),
    derrick: mergeGeometries([part(new THREE.ConeGeometry(.07 * r, .42 * r, 4, 1, true), 0, .21 * r, 0, '#3d3a36'), box(.03 * r, .03 * r, .03 * r, 0, .43 * r, 0, '#3d3a36'), cyl(.07 * r, .07 * r, .1 * r, 12, .18 * r, .05 * r, .08 * r, '#d8d2c4')]),
    rig: mergeGeometries([...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(.015 * r, .015 * r, .5 * r, 6, a * .1 * r, -.08 * r, b * .1 * r, '#c9b26a')), box(.3 * r, .04 * r, .3 * r, 0, .18 * r, 0, '#d5d7da'),
      box(.12 * r, .08 * r, .1 * r, -.07 * r, .24 * r, .05 * r, '#e0a83a'), part(new THREE.ConeGeometry(.04 * r, .26 * r, 4, 1, true), .06 * r, .33 * r, -.05 * r, '#8a8f96'), lean(cyl(.008 * r, .008 * r, .22 * r, 4, 0, 0, 0, '#9aa0a6'), new THREE.Vector3(0, 0, 1), -.7).translate(.2 * r, .26 * r, 0)]),
    tower: mergeGeometries([cyl(.012 * r, .022 * r, .8 * r, 8, 0, .4 * r, 0, '#f3f5f7'), box(.07 * r, .035 * r, .035 * r, -.015 * r, .8 * r, 0, '#f3f5f7')]),
    otower: mergeGeometries([cyl(.03 * r, .03 * r, .14 * r, 8, 0, -.03 * r, 0, '#f2c230'), cyl(.012 * r, .02 * r, .76 * r, 8, 0, .42 * r, 0, '#f3f5f7'), box(.07 * r, .035 * r, .035 * r, -.015 * r, .8 * r, 0, '#f3f5f7')]),
    solar: mergeGeometries([...[-.2, -.07, .06, .19].map(z => lean(box(.46 * r, .01 * r, .09 * r, 0, 0, 0, '#1f3e6e'), new THREE.Vector3(1, 0, 0), -.45).translate(0, .05 * r, z * r))]),
    csp: mergeGeometries([cyl(.025 * r, .035 * r, .5 * r, 8, 0, .25 * r, 0, '#d9d9d9'), cyl(.05 * r, .05 * r, .06 * r, 10, 0, .5 * r, 0, '#ffd36b'), ...Array.from({ length: 14 }, (_, k) => { const a = k / 14 * Math.PI * 2; return lean(box(.06 * r, .006 * r, .04 * r, 0, 0, 0, '#9fc3e6'), new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), .35).translate(Math.cos(a) * .3 * r, .02 * r, Math.sin(a) * .3 * r); })]),
  };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: .05, flatShading: true });
  for (const [k, g] of Object.entries(G_)) { const m = new THREE.InstancedMesh(g, mat, k === 'field' ? 9000 : k === 'barn' || k === 'pivot' || k === 'windmill' ? 1200 : 400); m.count = 0; m.castShadow = k !== 'field' && k !== 'pivot' && k !== 'solar'; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); impMeshes[k] = m; }
  // turning parts: a windmill's four sails and a turbine's three blades, both facing the prevailing westerly wind
  const sailG = mergeGeometries([0, 1, 2, 3].map(k => lean(box(.035 * r, .3 * r, .006 * r, 0, .15 * r, 0, '#eee3c7'), new THREE.Vector3(0, 0, 1), k * Math.PI / 2)));
  const bladeG = mergeGeometries([0, 1, 2].map(k => lean(box(.018 * r, .38 * r, .006 * r, 0, .19 * r, 0, '#ffffff'), new THREE.Vector3(0, 0, 1), k * Math.PI * 2 / 3)));
  sailMesh = new THREE.InstancedMesh(sailG, mat, 1200); bladeMesh = new THREE.InstancedMesh(bladeG, mat, 800);
  [sailMesh, bladeMesh].forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); });
}
function updateImprovements(t) {
  if (!impMeshes.field) return;
  const show = view.lens === 'political' || view.lens === 'terrain', key = Math.floor(t / 5) + ':' + show + ':' + view.ovVer + ':' + (typeof siteSpanKey === 'function' ? siteSpanKey() : '');
  Object.values(impMeshes).forEach(m => m.visible = show); sailMesh.visible = bladeMesh.visible = show;
  if (key === kImp) return; kImp = key; if (!show) return;
  const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
  const cnt = {}; for (const k in impMeshes) cnt[k] = 0; blades = []; sails = [];
  const put = (k, x, y, z, yaw = 0, s = 1, col) => { const m = impMeshes[k]; if (cnt[k] >= m.instanceMatrix.count) return; tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), tmpS.set(s, s, s)); m.setMatrixAt(cnt[k], tmpM); if (col) m.setColorAt(cnt[k], tmpC.setStyle(col)); cnt[k]++; };
  const FIELD = t < 1880 ? ['#b8a45a', '#7d8c45', '#9b7b4d', '#c7b46a'] : t < 1950 ? ['#c9b057', '#6f9440', '#a88a4f', '#d4c070'] : ['#d6bd5a', '#5f9a3c', '#b39252', '#88b04b'];
  const used = new Set();
  // farmland: ring 1 and 2 around each city, more of it for bigger places
  for (const c of CITIES) { const pk = cityPop(c, t); if (pk < 4) continue;
    const want = Math.min(16, Math.round(Math.log10(pk) * (t < 1850 ? 3 : 4.5))); let got = 0;
    const ring = [...neighbors(c.h)], seen = new Set([c.h, ...ring]); for (const j of neighbors(c.h)) for (const q of neighbors(j)) if (!seen.has(q)) { seen.add(q); ring.push(q); }
    const am = c.x < projectLL(-30, 50)[0], plains = am && (() => { const [lx, ly] = [c.x, c.y], [ax] = projectLL(-105, 40), [bx] = projectLL(-95, 40); return lx > ax && lx < bx; })();
    for (const i of ring) { if (got >= want) break; if ((TER[i] !== 3 && TER[i] !== 4) || CHEX[i] || used.has(i) || (siteHex && siteHex.has(i))) continue; used.add(i); got++;
      const top = TOP[i], yaw = rnd(i, 7) * Math.PI;
      if (plains && t >= 1960 && rnd(i, 3) < .7) { put('pivot', HX[i], top, HY[i], 0, 1, rnd(i, 5) < .5 ? '#6aa443' : '#8fb04e'); continue; }
      const big = t >= 1950 ? 1 : 0; for (let q = 0; q < (big ? 2 : 4); q++) { const ox = ((q & 1) - .5) * R * (big ? .02 : .5), oz = (((q >> 1) & 1) - .5) * R * (big ? .62 : .34) + (big ? (q - .5) * R * .62 : 0);
        const ca = Math.cos(yaw), sa = Math.sin(yaw); put('field', HX[i] + ox * ca - oz * sa, top, HY[i] + ox * sa + oz * ca, yaw, big ? 1.7 : 1, FIELD[(q + Math.floor(rnd(i, 1) * 4)) % 4]); }
      if (!am && t < 1920 && got % 4 === 1) { const x = HX[i] + R * .32, z = HY[i] - R * .1; put('windmill', x, top, z, 0, 1, '#ffffff'); sails.push([x, top + .37 * R, z - .1 * R, rnd(i, 9)]); }
      if (am && t >= 1880 && got % 3 === 1) put('barn', HX[i] - R * .3, top, HY[i] + R * .2, yaw, 1, '#ffffff'); } }
  // real sites
  for (const [i, { s, k }] of siteHex) { const [kind] = s, [y0, y1] = spanOf(s); if (t < y0 || (y1 && t > y1)) continue; const top = TER[i] <= 1 ? -1.5 : TOP[i], yaw = rnd(i, 2) * Math.PI * 2;
    if (kind === 'coal') put('coal', HX[i], top, HY[i], yaw, 1.3, '#ffffff');
    else if (kind === 'iron') put('iron', HX[i], top, HY[i], yaw, 1.3, '#ffffff');
    else if (kind === 'oil') for (let q = 0; q < 3; q++) put('derrick', HX[i] + (rnd(i, q) - .5) * R * .9, top, HY[i] + (rnd(i, q + 5) - .5) * R * .9, yaw, 1.1, '#ffffff');
    else if (kind === 'rig') put('rig', HX[i], top, HY[i], yaw, 1.4, '#ffffff');
    else if (kind === 'solar') { if (/Andasol|Gemasolar|Ivanpah/.test(s[1])) put('csp', HX[i], top, HY[i], 0, 1.4, '#ffffff'); else for (let q = 0; q < 3; q++) put('solar', HX[i] + (q - 1) * R * .05, top, HY[i] + (q - 1) * R * .5, 0, 1, '#ffffff'); }
    else { const off = kind === 'owind', n = off ? 5 : 4; for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2 + rnd(i, 4), d = q ? R * .5 : 0, x = HX[i] + Math.cos(a) * d, z = HY[i] + Math.sin(a) * d;
      put(off ? 'otower' : 'tower', x, top, z, 0, 1, '#ffffff'); blades.push([x, top + .8 * R, z - .035 * R, rnd(i, q + 11)]); } } }
  for (const k in impMeshes) { const m = impMeshes[k]; m.count = cnt[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  requestRender();
}
const spinQ = new THREE.Quaternion(), zAx = new THREE.Vector3(0, 0, 1);
function updateBlades(time) { // the windmills turn slowly, the turbines faster
  if (!sailMesh || !sailMesh.visible) return;
  sails.forEach(([x, y, z, ph], k) => { spinQ.setFromAxisAngle(zAx, time * .9 + ph * 6); tmpM.compose(tmpP.set(x, y, z), spinQ, tmpS.set(1, 1, 1)); sailMesh.setMatrixAt(k, tmpM); });
  blades.forEach(([x, y, z, ph], k) => { spinQ.setFromAxisAngle(zAx, time * 2.2 + ph * 6); tmpM.compose(tmpP.set(x, y, z), spinQ, tmpS.set(1, 1, 1)); bladeMesh.setMatrixAt(k, tmpM); });
  sailMesh.count = sails.length; bladeMesh.count = blades.length; sailMesh.instanceMatrix.needsUpdate = bladeMesh.instanceMatrix.needsUpdate = true;
}
// ---------- night: city lights from real populations and incomes ----------
// Brightness = city size × how lit a city of that income was in that year: oil lamps and gas before 1880, then electric light
// spreading with income per person. Colour follows the lamps: warm gas, orange sodium (1950s on), white LED (2010s on). An estimate, not a satellite record.
function applyNight() {
  if (!hemi) return; const on = !!LAYERS.night;
  hemi.intensity = on ? 0.34 : 1.1; hemi.color.set(on ? '#5d73a8' : '#d8e8ff'); sun.intensity = on ? 0.22 : 2.2; sun.color.set(on ? '#8fa8ff' : '#fff0d6');
  scene.background.set(on ? '#03070e' : '#0d1b2c'); scene.fog.color.set(on ? '#03070e' : '#0d1b2c'); renderer.toneMappingExposure = on ? 1.25 : 1.05; if (borderLine) borderLine.material.opacity = on ? 0.45 : 1;
  document.body.classList.toggle('night3d', on);
}
function litFactor(t, gpc) {
  const gas = t < 1810 ? 0.16 : Math.min(0.36, 0.16 + (t - 1810) / 70 * 0.2);
  if (t < 1880) return gas;
  const rich = 1 / (1 + Math.exp(-(Math.log10(Math.max(gpc, 100)) - 3.55) * 4)), spread = Math.min(1, (t - 1880) / 55);
  return gas + 1.25 * rich * spread;
}
function lampColor(t) { return t < 1880 ? [1, .62, .28] : t < 1950 ? [1, .78, .48] : t < 2010 ? [1, .66, .3] : [.95, .9, .82]; }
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
  if (!nightMat) nightMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 500 } },
    vertexShader: 'attribute float aS; attribute vec3 color; varying vec3 vC; uniform float uScale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); float d = -mv.z; gl_PointSize = clamp(aS * uScale / d * pow(clamp(d / 2500.0, 1.0, 4.0), 0.75), 2.0, 220.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d,d)*4.0; float a = exp(-r2*3.0)*0.55 + exp(-r2*22.0)*0.9; gl_FragColor = vec4(vC*a, a); }' });
  nightMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  nightPts = new THREE.Points(g, nightMat); nightPts.frustumCulled = false; nightPts.renderOrder = 5; scene.add(nightPts); requestRender();
}
function updateTransport(time) {
  if (!trainMesh) return; const t = view.year; updateRailLines(t); updateRouteLines(t); for (const m of flowMats) m.uniforms.uT.value = time;
  trainMesh.visible = !!LAYERS.rail; planeMesh.visible = !!LAYERS.air; [shipSail, shipSteam, shipBox].forEach(m => m && (m.visible = !!LAYERS.sea));
  const col = new THREE.Color(t < 1950 ? '#24262b' : t < 1981 ? '#8a2b22' : '#f0f2f4'), size = R * 1.0;
  let n = 0;
  for (const [k, r] of railPaths.entries()) { if (t < r.y0) continue; const sp = R * (t < 1900 ? .8 : t < 1981 ? 1.3 : 2.4), u = ((time * sp / r.len + k * .29) % 1), back = k % 2, d = (back ? 1 - u : u) * r.len;
    const [x, z, h, ang] = along(r, d); tmpM.compose(tmpP.set(x, h + .9, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang + (back ? Math.PI : 0)), tmpS.set(size, size, size)); trainMesh.setMatrixAt(n, tmpM); trainMesh.setColorAt(n, col); n++; }
  trainMesh.count = n; trainMesh.instanceMatrix.needsUpdate = true; if (trainMesh.instanceColor) trainMesh.instanceColor.needsUpdate = true;
  let m = 0;
  for (const [k, [a, b, y0]] of AIR.entries()) { if (t < y0) continue; const A = CITIES.find(c => c.n === a), B = CITIES.find(c => c.n === b); if (!A || !B) continue;
    const L = Math.hypot(B.x - A.x, B.y - A.y), u = (time * R * 6 / L + k * .37) % 1, back = k % 2, s = back ? 1 - u : u, x = A.x + (B.x - A.x) * s, z = A.y + (B.y - A.y) * s, y = 60 + Math.sin(Math.PI * s) * (L * .08 + 40);
    const ang = Math.atan2(-(B.y - A.y), B.x - A.x) + (back ? Math.PI : 0); tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), tmpS.set(R * 1.6, R * 1.6, R * 1.6)); planeMesh.setMatrixAt(m++, tmpM); }
  planeMesh.count = m; planeMesh.instanceMatrix.needsUpdate = true;
}
function frame(now) {
  if (!active) return; raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
  // keyboard pan / rotate
  if (Object.keys(keys).length) { const d = camera.position.distanceTo(controls.target) * dt * 0.9, fw = new THREE.Vector3(), rt = new THREE.Vector3();
    camera.getWorldDirection(fw); fw.y = 0; fw.normalize(); rt.crossVectors(fw, camera.up).normalize(); const mv = new THREE.Vector3();
    if (keys.w || keys.ArrowUp) mv.add(fw); if (keys.s || keys.ArrowDown) mv.sub(fw); if (keys.d || keys.ArrowRight) mv.add(rt); if (keys.a || keys.ArrowLeft) mv.sub(rt);
    mv.multiplyScalar(d); camera.position.add(mv); controls.target.add(mv);
    if (keys.q || keys.e) { const ang = (keys.q ? 1 : -1) * dt * 1.2, off = camera.position.clone().sub(controls.target); off.applyAxisAngle(camera.up, ang); camera.position.copy(controls.target).add(off); }
    needs = true; }
  controls.update();
  waterMat.uniforms.uTime.value = now / 1000;
  updateShips(now / 1000); updateTransport(now / 1000); updateBlades(now / 1000);
  // sun & shadow box follow the view
  const tg = controls.target, dist = camera.position.distanceTo(tg), box = Math.min(9000, Math.max(500, dist * 1.25));
  sun.position.set(tg.x - box * .6, box * 1.1, tg.z - box * .9); sun.target.position.copy(tg);
  const sc = sun.shadow.camera; if (sc.right !== box) { sc.left = -box; sc.right = box; sc.top = box; sc.bottom = -box; sc.near = 1; sc.far = box * 4; sc.updateProjectionMatrix(); }
  scene.fog.near = dist * 1.4; scene.fog.far = dist * 4.5;
  renderer.render(scene, camera);
  if (needs) { updateLabels(); needs = false; }
}
function resize3d() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (nightMat) nightMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  [borderLine, hlLine, selLine].forEach(l => l.material.resolution.set(w, h)); requestRender();
}
function pick(e) {
  const r = glCanvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(m, camera);
  const hit = rc.intersectObjects([hexMesh, cityMesh, plateMesh, wonderMesh], false)[0]; if (!hit) return;
  let hx = -1;
  if (hit.object === hexMesh) hx = instHex[hit.instanceId]; else hx = pickHex(hit.point.x, hit.point.z);
  if (hx < 0) return;
  const w = WONDERS.find(wd => wonderOwner(wd, view.year) && pickHex(...wonderXY(wd)) === hx);
  view.sel = hx;
  if (hit.object === wonderMesh && w) showWonder(w); else if (CHEX[hx] && cityPop(CHEX[hx], view.year) > 0) showCity(CHEX[hx]); else showHex(hx);
  update();
}

// ---------- public ----------
function update() { if (!active) return; updateColors(); updateBorders(); updateCities(); updateImprovements(view.year); updateNight(view.year); updateHL(); requestRender(); drawMiniLegend(); }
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
function exit() {
  active = false; view.is3D = false; cancelAnimationFrame(raf); document.body.classList.remove('is3d');
  const dist = camera.position.distanceTo(controls.target); cam.x = controls.target.x; cam.y = controls.target.z;
  cam.s = VH / (2 * Math.tan(FOV / 2 * Math.PI / 180) * dist); clampCam(); baseKey = ''; resize(); drawNow();
}
function sync() { if (!active) return; const dist = Math.min(controls.maxDistance, VH / cam.s / (2 * Math.tan(FOV / 2 * Math.PI / 180))), off = camera.position.clone().sub(controls.target).setLength(dist);
  controls.target.set(cam.x, 0, cam.y); camera.position.copy(controls.target).add(off); controls.update(); requestRender(); }
function flyTo(x, z) { if (!active) return; const from = controls.target.clone(), to = new THREE.Vector3(x, 0, z), off = camera.position.clone().sub(controls.target), s = performance.now();
  (function st(now) { const u = Math.min(1, (now - s) / 600), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(from, to, e); camera.position.copy(controls.target).add(off); requestRender(); if (u < 1) requestAnimationFrame(st); })(s); }
window.V3 = { enter, exit, update, sync, flyTo, intro, get active() { return active; }, _lanes: () => (ensureLanes(), lanePaths.map(l => l.pts.length)), _look: (x, z, d) => { controls.target.set(x, 0, z); camera.position.set(x - d * .3, d * .8, z + d * .6); controls.update(); needs = true; }, _rails: () => (ensureRails(), railPaths.length), _wp: (a, b) => { const p = waterPath(a, b); return p ? p.length : null; }, _cam: () => [camera.position.toArray(), controls.target.toArray()] };
window.toggle3D = () => { active ? exit() : enter(); const b = document.getElementById('btn3d'); if (b) b.textContent = active ? '2D' : '3D'; try { localStorage.setItem('atlantic-3d', active ? '1' : '0'); } catch (e) {} };
document.dispatchEvent(new Event('v3ready'));
