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
let roofMeshes = null; let renderer, scene, camera, controls, glCanvas, labelBox;
let hexMesh, instHex = [], hexInst = new Int32Array(0), TOP;
let mtnMesh, snowMesh, treeMesh, pineMesh, cityMesh, plateMesh, wonderMesh, waterMat, sun;
let zoomTo = null, labelPrev = new Set(), depthKey = '';
let borderLine, hlLine, selLine, hemi, nightPts = null, nightKey = '', nightMat = null;
let keys = {}, active = false, raf = 0, t0 = performance.now();
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpY = new THREE.Vector3(0, 1, 0);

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
  if (G.world) { // graticule on the sea: parallels and meridians every 30 degrees, the equator, tropics and polar circles a little brighter, and the edge of the map
    const seg = (pts, arr) => { for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; if (Math.abs(a[0] - b[0]) > HW * 8) continue; arr.push(a[0], -1.1, a[1], b[0], -1.1, b[1]); } };
    const par = la => { const p = []; for (let lo = -169; lo <= 191; lo += 2) p.push(projectLL(lo > 180 ? lo - 360 : lo, la)); return p; }, mer = lo => { const p = []; for (let la = -56; la <= 84; la += 2) p.push(projectLL(lo, la)); return p; };
    const thin = [], bold = [];
    for (const la of [-30, 30, 60]) seg(par(la), thin); for (let lo = -150; lo <= 180; lo += 30) seg(mer(lo), thin);
    for (const la of [0, 23.44, -23.44, 66.56]) seg(par(la), bold); seg(mer(-168.999), bold); seg(mer(190.999 - 360), bold);
    const mk = (arr, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: op, depthWrite: false })); l.renderOrder = 2; scene.add(l); };
    mk(thin, 0.10); mk(bold, 0.22); }

  buildHexes(); buildTerrainProps(); buildShips(); buildTransport(); buildImprovements(); applyNight();
  const lm = (w, c) => { const m = new LineMaterial({ linewidth: w, vertexColors: !c, color: c || 0xffffff, worldUnits: false, transparent: true, depthTest: true }); return m; };
  borderLine = new LineSegments2(new LineSegmentsGeometry(), lm(2.6)); borderLine.renderOrder = 3; scene.add(borderLine);
  hlLine = new LineSegments2(new LineSegmentsGeometry(), lm(3.2, 0xffe08a)); hlLine.renderOrder = 4; scene.add(hlLine);
  selLine = new LineSegments2(new LineSegmentsGeometry(), lm(3.5, 0xffffff)); selLine.renderOrder = 5; scene.add(selLine);
  // cities & wonders
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  cityMesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 }), 8000); cityMesh.castShadow = true; cityMesh.receiveShadow = true; cityMesh.count = 0; scene.add(cityMesh);
  const plate = new THREE.CylinderGeometry(R * 0.8, R * 0.8, 1.2, 6); plate.translate(0, 0.6, 0);
  plateMesh = new THREE.InstancedMesh(plate, new THREE.MeshStandardMaterial({ roughness: 0.9 }), 900); plateMesh.receiveShadow = true; plateMesh.count = 0; scene.add(plateMesh);
  // roofs for the world map's city models, by region (gable, dome, tiered pyramid, thatched cone)
  const gab = new THREE.BufferGeometry(); gab.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, .5, .5, 0, .5, .5, 1, 0, -.5, 0, .5, .5, 1, 0, -.5, 1, 0, .5, 0, -.5, -.5, 0, -.5, -.5, 1, 0, .5, 0, -.5, -.5, 1, 0, .5, 1, 0, -.5, 0, -.5, -.5, 0, .5, -.5, 1, 0, .5, 0, .5, .5, 0, -.5, .5, 1, 0], 3)); gab.computeVertexNormals();
  const dome = new THREE.SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), pyr = new THREE.ConeGeometry(.75, 1, 4); pyr.rotateY(Math.PI / 4); pyr.translate(0, .5, 0); const thatch = new THREE.ConeGeometry(.6, 1, 8); thatch.translate(0, .5, 0);
  roofMeshes = [gab, dome, pyr, thatch].map(g => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.75 }), 8000); m.castShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  const ob = new THREE.ConeGeometry(4.5, 1, 4); ob.translate(0, 0.5, 0);
  wonderMesh = new THREE.InstancedMesh(ob, new THREE.MeshStandardMaterial({ color: '#ffcf4d', emissive: '#7a5200', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 }), 60); wonderMesh.castShadow = true; wonderMesh.count = 0; scene.add(wonderMesh);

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
  const t = view.year, key = (window.cityStyle ? 'r' : '') + Math.round(t) + ':' + (view.playerHexes ? view.playerHexes.length : 0) + ':' + (state ? Object.keys(state.wonders).length : 0) + ':' + snapIndex(t) + ':' + view.ovVer;
  if (key === kCities) return; kCities = key;
  const si = snapIndex(t), era = Math.max(0, Math.min(1, (t - 1800) / 200));
  const stone = new THREE.Color('#d9c29a').lerp(new THREE.Color('#c9d6e6'), era), glass = new THREE.Color('#8fb3d9');
  // regional look before steel and glass: wall colour, roof kind (0 gable, 1 dome, 2 tiered pyramid, 3 thatch, -1 flat) and roof colour; the main building gets the region's landmark roof
  const STY = { north: ['#cbb89c', 0, '#6b5a50', 0], med: ['#ead9b5', 0, '#b5583a', 0], na: ['#d6c3a2', 0, '#6f5a4a', 0], latam: ['#ecdcbc', 0, '#b5583a', 1], ortho: ['#e2d6c0', 0, '#5f7a6a', 1],
    islam: ['#e6d3ad', -1, '#7fb3b8', 1], south: ['#e4cba2', -1, '#f2ece0', 1], east: ['#d8cfc0', 2, '#4a4f55', 2], africa: ['#b98a5a', 3, '#8a7a50', 3] };
  const old = Math.max(0, Math.min(1, (1960 - t) / 80)), rc = [0, 0, 0, 0], tmpW = new THREE.Color(), tmpR = new THREE.Color();
  let n = 0, np = 0;
  for (const c of CITIES) { const popK = cityPop(c, t); if (popK < 1) continue;
    if (np >= 900) break; const h = c.h, top = TOP[h], lg = Math.log10(popK + 1);
    const pp = polAt(si, h); tmpC.setStyle(pp >= 0 ? pcolor(pp) : '#888'); if (view.playerHexSet && view.playerHexSet.has(h)) tmpC.set('#ffd166');
    tmpM.compose(tmpP.set(c.x, top, c.y), tmpQ.identity(), tmpS.set(Math.min(1, .45 + lg * .14), 1, Math.min(1, .45 + lg * .14))); plateMesh.setMatrixAt(np, tmpM); plateMesh.setColorAt(np, tmpC); np++;
    const towers = Math.max(1, Math.min(14, Math.round(lg * 2.4 - 2) + (popK > 8000 ? Math.min(5, Math.round(popK / 6000)) : 0))), Hmax = 4 + lg * lg * (t > 1880 ? 3.4 : 1.6);
    for (let k = 0; k < towers && n < 8000; k++) { const a = k * 2.399, rr = k === 0 ? 0 : R * (.16 + .09 * Math.sqrt(k));
      const hh = Hmax * (k === 0 ? 1 : .35 + .55 * ((Math.sin(c.k * 7 + k * 3.1) + 1) / 2)), w = R * (.13 + .03 * (k === 0));
      const px = c.x + Math.cos(a) * rr, pz = c.y + Math.sin(a) * rr, st = window.cityStyle ? STY[window.cityStyle(c)] || STY.med : null, modern = t > 1930 && k < 3;
      tmpM.compose(tmpP.set(px, top + 1.2, pz), tmpQ.identity(), tmpS.set(w, hh, w)); cityMesh.setMatrixAt(n, tmpM);
      if (modern) tmpC.copy(glass); else if (st) tmpC.copy(stone).lerp(tmpW.setStyle(st[0]), old); else tmpC.copy(stone);
      cityMesh.setColorAt(n, tmpC.offsetHSL(0, 0, ((k * 37) % 10 - 5) * .01)); n++;
      const kind = st && !modern && old > 0.25 ? (k === 0 ? st[3] : st[1]) : -1;
      if (kind >= 0 && rc[kind] < 8000) { const m = roofMeshes[kind], rh = kind === 1 ? w * 1.0 : kind === 0 ? w * .45 : w * .7;
        tmpM.compose(tmpP.set(px, top + 1.2 + hh, pz), tmpQ.setFromAxisAngle(tmpY, (c.k + k) % 2 ? Math.PI / 2 : 0), tmpS.set(kind === 1 ? w * .9 : w * 1.08, rh, kind === 1 ? w * .9 : w * 1.08)); m.setMatrixAt(rc[kind], tmpM);
        m.setColorAt(rc[kind]++, tmpR.setStyle(st[2])); } }
  }
  roofMeshes.forEach((m, i) => { m.count = rc[i]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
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
function cityFirst(c) { if (c._f0 === undefined) { c._f0 = 0; for (let y = 1700; y <= 2060; y++) if (cityPop(c, y) >= 1) { c._f0 = y; break; } } return c._f0; }
window.cityFirst = cityFirst;
// seats of government that ended: the state was annexed or merged, and the city kept no capital role worth the tag
const GOV_END = { 'Kokand': 1876, 'Jodhpur': 1949, 'Karlsruhe': 1945, 'Sibiu': 1867, 'Kassel': 1945, 'Brunswick': 1946, 'Kandy': 1815, 'Gondar': 1855, 'Murshidabad': 1772, 'Ayutthaya': 1767, 'Mandalay': 1885, 'Hue': 1945, 'Sokoto': 1903, 'Benin City': 1897, 'Kumasi': 1902, 'Mysore': 1947 };
function cityTag(c, t) { const f0 = cityFirst(c); if (f0 > 1700 && t >= f0 && t - f0 < 15) return 'New city · ' + (c.f || f0); const has = new Set((c.d || []).filter(d => d[1] <= t && !(d[0] === 'GOV' && t >= (GOV_END[c.n] || 1e9))).map(d => d[0])); for (const [k, n] of SPEC) if (has.has(k)) return k === 'FINANCE' ? (has.has('GOV') ? 'Finance capital' : 'Finance city') : k === 'PHARMA' ? (t < 1950 ? 'Chemical city' : t < 1980 ? 'Pharma city' : n) : n; return ''; }   // the word for that industry in that year
function cityGrowth(c, t) { const a = cityPop(c, Math.max(1700, t - 10)), b = cityPop(c, t); return a > 0 && t - 10 >= 1700 ? (Math.pow(b / a, 1 / 10) - 1) * 100 : null; }
window.cityTag = cityTag; window.cityGrowth = cityGrowth;
const uiRects = { t: 0, w: 0, r: [] }; // interface boxes, measured at most every 300 ms
function updateLabels() {
  const t = view.year, si = snapIndex(t), list = [];
  for (const c of CITIES) { const p = cityPop(c, t); if (p >= 1) list.push([c, p]); }
  list.sort((a, b) => b[1] * (labelPrev.has(b[0]) ? 1.6 : 1) - a[1] * (labelPrev.has(a[0]) ? 1.6 : 1)); const shown = new Set();
  const dist = camera.position.distanceTo(controls.target), maxN = Math.round(Math.max(16, Math.min(220, 150 * Math.pow(2500 / dist, 0.85))));
  const W = glCanvas.clientWidth, H = glCanvas.clientHeight, placed = []; let k = 0;
  const topEl = document.getElementById('topstats'), hudB = topEl && topEl.offsetParent ? topEl.getBoundingClientRect().bottom + 4 : 0; // keep names out from under the stat chips
  const now = performance.now(); if (!uiRects.t || now - uiRects.t > 300 || uiRects.w !== W) { uiRects.t = now; uiRects.w = W; uiRects.r = []; } const ui = uiRects.r; if (!ui.length) for (const el of document.querySelectorAll('#layers button, #top > *, .side, #ride, .lens, #bottom > :not(#lenses), #panel, #toasts > *, #start > * > *')) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || (el.id === 'panel' && cs.transform !== 'none') || (el.parentElement && el.parentElement.id === 'toasts' && getComputedStyle(el.parentElement).opacity === '0')) continue; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.right > 0 && r.left < W) ui.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } // names never sit under the interface
  for (const [c, p] of list) { if (k >= maxN) break;
    const lg = Math.log10(p + 1), hh = 4 + lg * lg * (t > 1880 ? 3.4 : 1.6);
    tmpP.set(c.x, TOP[c.h] + hh + 8, c.y).project(camera);
    if (tmpP.z > 1 || tmpP.x < -1.1 || tmpP.x > 1.1 || tmpP.y < -1.1 || tmpP.y > 1.1) continue;
    const tag0 = dist < 6500 ? cityTag(c, t) : '', tag = k < 30 || tag0.startsWith('New city') ? tag0 : '', gr = dist < 6500 ? cityGrowth(c, t) : null;
    const sx = (tmpP.x + 1) / 2 * W, sy = (1 - tmpP.y) / 2 * H, nm = cityName(c, t), bw = (nm.length * 7.6 + 58 + (gr != null ? 38 : 0)), bt = tag ? 11 : 0; // a tag sits above the banner
    // over the city; a big city whose spot is taken tries just below, then just above, so London's banner can't hide Paris
    let bx = NaN, by = NaN;
    for (const [dx, dy] of p >= 500 ? [[0, 0], [0, 26 + bt], [0, -30 - bt], [-bw / 2 - 6, 0], [bw / 2 + 6, 0]] : [[0, 0]]) {
      const x0 = sx - bw / 2 + dx, y0 = sy - 18 + dy;
      if (y0 < hudB && x0 + bw > 0) continue;
      if (ui.some(r => x0 < r[2] && x0 + bw > r[0] && y0 - 12 < r[3] && y0 + 17 > r[1])) continue;
      if (placed.some(q => x0 < q[0] + q[2] && x0 + bw > q[0] && y0 - bt < q[1] + 17 && y0 + 17 > q[1] - q[3])) continue;
      bx = x0; by = y0; break; }
    if (isNaN(bx)) continue; placed.push([bx, by, bw, bt]); shown.add(c);
    let el = pool[k]; if (!el) { el = document.createElement('div'); el.className = 'l3'; el.innerHTML = '<i></i><b></b><span></span><em></em><u></u>'; labelBox.appendChild(el); pool[k] = el; }
    const pp = polAt(si, c.h); el.style.display = ''; el.style.transform = `translate(${bx.toFixed(0)}px,${by.toFixed(0)}px)`;
    const col = pp >= 0 ? pcolor(pp) : '#888'; el.style.setProperty('--oc', col);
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
  const [g1, g2, g3] = shipGeoms(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), n = 400;
  [shipSail, shipSteam, shipBox] = [g1, g2, g3].map(g => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
}
function ensureLanes() {
  if (lanePaths) return; lanePaths = [];
  for (const [a, b, y0, y1, k, canal] of LANES.concat(typeof SEA_LANES !== 'undefined' ? SEA_LANES : [])) { const p = waterPath(a, b, canal); if (!p || p.length < 4) continue; // a sixth item marks a lane through a ship canal (Suez, Panama)
    const pts = p.map(i => [HX[i], HY[i]]), cum = [0], jump = [false]; for (let i = 1; i < pts.length; i++) { const dd = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), jp = dd > HW * 4; jump.push(jp); cum.push(cum[i - 1] + (jp ? HW : dd)); } // a step across the map edge counts as one hex
    lanePaths.push({ pts, cum, jump, len: cum[cum.length - 1], y0, y1, k, a, b, seed: lanePaths.length * 0.37 }); }
}
function updateShips(time) {
  if (!shipSail) return; ensureLanes();
  const t = view.year, mesh = t < 1860 ? shipSail : t < 1965 ? shipSteam : shipBox, zs = Math.max(0.5, Math.min(1, camera.position.distanceTo(controls.target) / 3000)), size = R * (t < 1860 ? 1.1 : t < 1965 ? 1.3 : 1.5) * zs, speed = R * (t < 1860 ? 0.9 : t < 1965 ? 1.6 : 2.2);
  [shipSail, shipSteam, shipBox].forEach(m => { if (m !== mesh) m.count = 0; });
  let n = 0;
  for (const L of lanePaths) { if (t < L.y0 || t > L.y1) continue;
    const kk = Math.max(1, Math.round(L.k * (t < 1830 ? 1 : t < 1900 ? 1.5 : t < 1960 ? 2 : 2.5)));
    for (let s = 0; s < kk && n < 400; s++) { const back = s % 2 === 1; let d = ((time * speed / L.len + L.seed + s / kk) % 1) * L.len; if (back) d = L.len - d;
      let i = 1; while (i < L.cum.length - 1 && L.cum[i] < d) i++;
      if (L.jump[i]) continue; // between the two edges of the map
      const [x0, z0] = L.pts[i - 1], [x1, z1] = L.pts[i], u = (d - L.cum[i - 1]) / Math.max(1e-6, L.cum[i] - L.cum[i - 1]), x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      const ang = Math.atan2(-(z1 - z0), x1 - x0) + (back ? Math.PI : 0);
      tmpM.compose(tmpP.set(x, -1.4 + Math.sin(time * 1.7 + s) * 0.15, z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), tmpS.set(size, size, size)); mesh.setMatrixAt(n++, tmpM);
      if (s === 0 && follow && follow.kind === 'sea' && follow.L === L) { follow.pos.set(x, 0, z); follow.has = true; } } }
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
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
  const P = pathObj(pts.map(([x, z]) => [x, z, 0])); liftPath(P); return P;
}
function liftPath(P) { if (!TOP || P.lifted) return; for (const p of P.pts) { const h = pickHex(p[0], p[1]); p[2] = (h >= 0 ? (TER[h] < 3 ? -1.2 : TOP[h]) : 0) + 0.45; } P.lifted = true; }
function pathObj(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
function along(P, d) { let lo = 1, hi = P.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P.cum[m] < d) lo = m + 1; else hi = m; } const i = Math.max(1, lo), a = P.pts[i - 1], b = P.pts[i], u = (d - P.cum[i - 1]) / Math.max(1e-6, P.cum[i] - P.cum[i - 1]);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * u, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; }
function buildTransport() {
  const part = (g, x, y, z, col) => { g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(col); for (let i = 0; i < n; i++) c.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const B = (w, h, d, x, y, z, c) => part(new THREE.BoxGeometry(w, h, d), x, y, z, c), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  // a locomotive and three coaches (white parts take the era's livery from the instance colour)
  trainMesh = new THREE.InstancedMesh(mergeGeometries([B(.3, .2, .15, .5, .1, 0, '#ffffff'), B(.1, .12, .1, .62, .24, 0, '#333333'), B(.28, .18, .15, .17, .09, 0, '#ffffff'), B(.28, .18, .15, -.13, .09, 0, '#ffffff'), B(.28, .18, .15, -.43, .09, 0, '#ffffff'),
    B(.02, .04, .155, .17, .14, 0, '#e8d9a8'), B(.02, .04, .155, -.13, .14, 0, '#e8d9a8'), B(.02, .04, .155, -.43, .14, 0, '#e8d9a8')]), mat, 700);
  hsrMesh = new THREE.InstancedMesh(mergeGeometries([part(new THREE.CylinderGeometry(.075, .075, 1.3, 8).rotateZ(Math.PI / 2), 0, .08, 0, '#f4f6f8'), part(new THREE.ConeGeometry(.075, .25, 8).rotateZ(-Math.PI / 2), .77, .08, 0, '#f4f6f8'),
    B(1.3, .025, .152, 0, .1, 0, '#c0392b')]), mat, 200);
  wagonMesh = new THREE.InstancedMesh(mergeGeometries([B(.2, .06, .1, 0, .06, 0, '#6b4a2e'), part(new THREE.CylinderGeometry(.055, .055, .2, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), 0, .09, 0, '#efe6d2'), B(.08, .06, .05, .2, .05, 0, '#3b2b1d')]), mat, 600);
  carMesh = new THREE.InstancedMesh(mergeGeometries([B(.16, .05, .08, 0, .04, 0, '#ffffff'), B(.08, .04, .07, -.01, .085, 0, '#cfd8e3')]), mat, 3200);
  truckMesh = new THREE.InstancedMesh(mergeGeometries([B(.07, .08, .09, .13, .06, 0, '#ffffff'), B(.22, .09, .09, -.04, .065, 0, '#e9e9e9')]), mat, 1400);
  planeMesh = new THREE.InstancedMesh(mergeGeometries([part(new THREE.CylinderGeometry(.05, .06, 1, 8).rotateZ(Math.PI / 2), 0, 0, 0, '#f2f4f6'), B(.24, .02, .9, -.02, 0, 0, '#dfe3e8'), B(.12, .02, .32, -.42, .02, 0, '#dfe3e8'), B(.1, .2, .02, -.44, .1, 0, '#c0392b')]), mat, 400);
  propMesh = new THREE.InstancedMesh(mergeGeometries([part(new THREE.CylinderGeometry(.045, .04, .7, 8).rotateZ(Math.PI / 2), 0, 0, 0, '#c9c3b5'), B(.14, .015, .8, .05, .02, 0, '#b8b0a0'), B(.1, .015, .26, -.3, .03, 0, '#b8b0a0'), B(.08, .14, .015, -.32, .08, 0, '#8b2a1e')]), mat, 200);
  [trainMesh, hsrMesh, wagonMesh, carMesh, truckMesh, planeMesh, propMesh].forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); });
  const pal = ['#c0392b', '#2e86c1', '#f4f4f4', '#1f2a36', '#d4ac0d', '#7f8c8d', '#117864', '#e67e22', '#6c3483', '#b3b6b7'];
  for (let k = 0; k < carMesh.count || k < 1600; k++) carMesh.setColorAt(k, tmpC.set(pal[(k * 7) % pal.length]));
  for (let k = 0; k < 700; k++) truckMesh.setColorAt(k, tmpC.set(['#d35400', '#2c3e50', '#f4f4f4', '#1a5276', '#922b21'][k % 5]));
}
function ensureRails() {
  if (railPaths) { if (TOP && !railPaths.lifted) { railPaths.concat(roadPaths).forEach(liftPath); railPaths.lifted = true; } return; } railPaths = []; roadPaths = [];
  for (const [a, b, y0, kind] of RAILS) { const p = routePath(a, b); if (p && p.length > 1) railPaths.push({ ...smoothPath(p, kind === 'hsr' ? R * .16 : 0), y0, y00: y0, hsr: kind === 'hsr', a, b }); }
  for (const [a, b, y0, y1, kind] of ROADW) { const p = routePath(a, b); if (p && p.length > 1) roadPaths.push({ ...smoothPath(p, kind === 'motorway' ? -R * .34 : -R * .24), y0, y00: y0, y1, kind, a, b }); }
}
// rails and roads laid on the ground as thin ribbons
function ribbon(list) { // list of [path, width, colour]
  const pos = [], col = [], c = new THREE.Color();
  for (const [P, w, color] of list) { c.set(color); const p = P.pts;
    for (let k = 1; k < p.length; k++) { const [x0, z0, y0] = p[k - 1], [x1, z1, y1] = p[k], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      pos.push(x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x1 + nx, y1, z1 + nz, x0 - nx, y0, z0 - nz, x1 - nx, y1, z1 - nz); for (let q = 0; q < 6; q++) col.push(c.r, c.g, c.b); } }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; return m;
}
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
  ensureRails(); retime(); const ra = railPaths.filter(r => LAYERS.rail && t >= r.y0), ro = roadPaths.filter(r => LAYERS.road && roadOn(r, t)), key = ra.length + ':' + ro.map(r => r.kind[0]).join('') + ':' + (t >= 1920);
  if (key === groundKey) return; groundKey = key;
  for (const o of [railRib, roadRib]) if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
  railRib = ribbon(ra.map(r => [r, R * (r.hsr ? .17 : .13), r.hsr ? '#d5dae1' : t < 1900 ? '#4a3a2c' : '#3a3634']));
  roadRib = ribbon(ro.map(r => [r, R * (r.kind === 'motorway' ? .3 : r.kind === 'road' ? .16 : .12), r.kind === 'motorway' ? '#5d6066' : r.kind === 'road' ? (t < 1920 ? '#a08a68' : '#7f8288') : (t < 1920 ? '#b89a6a' : '#8f8a80')]));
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
        for (let k = 0; k < n; k++) { const f0 = k / n, f1 = (k + 1) / n, x0 = ax + (bx - ax) * f0, z0 = az + (bz - az) * f0, x1 = ax + (bx - ax) * f1, z1 = az + (bz - az) * f1, h = (x, z) => { const j = pickHex(x, z); return Math.max(0, TOP && j >= 0 ? TOP[j] : 0) + 0.35; };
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
// ---------- airports: every city with an open air route gets one on a land tile beside it; planes take off and land there ----------
const APT = new Map(), UPV = new THREE.Vector3(0, 1, 0); let aptMesh = null, aptKey = '';
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function airportOf(C) { const real = typeof airportAt === 'function' ? airportAt(C.n, view.year) : null, key = C.n + '#' + (real ? real.era : 0); if (APT.has(key)) return APT.get(key); const hs = hashStr(C.n);
  if (real) { const [x, z] = projectLL(real.lon, real.lat), j = pickHex(x, z); // the real airport of that year (Croydon, then Heathrow; Le Bourget, Orly, then Charles de Gaulle…)
    const a = { x, z, g: TOP && j >= 0 && TER[j] >= 3 ? TOP[j] : (TOP && C.h >= 0 ? TOP[C.h] : 0), ang: (hashStr(real.name || C.n) % 180) * Math.PI / 180, name: real.name }; APT.set(key, a); return a; }
  const nb = neighbors(C.h).filter(j => TER[j] >= 3 && !CHEX[j]);
  const j = nb.length ? nb[hs % nb.length] : C.h, x = C.x + (HX[j] - C.x) * 0.7, z = C.y + (HY[j] - C.y) * 0.7, g = TOP ? (j >= 0 ? TOP[j] : 0) : 0;
  const a = { x, z, g, ang: (hs % 180) * Math.PI / 180 }; APT.set(key, a); return a; }
let aptTop = false, aptYear = NaN, aptSig = '';
function updateAirports(t) { if (TOP && !aptTop) { aptTop = true; APT.clear(); aptKey = ''; airKey = ''; } // heights are known once the terrain is built
  const yi = Math.floor(t); if (yi !== aptYear) { aptYear = yi; aptSig = typeof airportEraSig === 'function' ? airportEraSig(t) : ''; } // a city's airport can move with the years
  if (!aptMesh) { const run = new THREE.BoxGeometry(R * 1.3, 0.25, R * 0.15), run2 = new THREE.BoxGeometry(R * 0.85, 0.24, R * 0.12).rotateY(0.9).translate(R * 0.15, 0, -R * 0.12), apron = new THREE.BoxGeometry(R * 0.36, 0.3, R * 0.24).translate(-R * 0.1, 0, R * 0.24); // two runways and an apron, in light concrete
    aptMesh = new THREE.InstancedMesh(mergeGeometries([run, run2, apron]), new THREE.MeshStandardMaterial({ color: '#c4c8cc', roughness: 0.85 }), 300); aptMesh.receiveShadow = true; aptMesh.frustumCulled = false; scene.add(aptMesh); }
  const open = []; AIR.forEach(([a, b], k) => { if (t >= airOpen(k)) for (const n of [a, b]) if (!open.includes(n)) open.push(n); });
  const key = open.join('|') + (TOP ? 'T' : '') + aptSig; aptMesh.visible = !!LAYERS.air && open.length > 0; if (key === aptKey) return; aptKey = key; let n = 0;
  for (const name of open) { const C = cityByName(name); if (!C || n >= 300) continue; const ap = airportOf(C); tmpM.compose(tmpP.set(ap.x, ap.g + 0.15, ap.z), tmpQ.setFromAxisAngle(UPV, ap.ang), tmpS.set(1, 1, 1)); aptMesh.setMatrixAt(n++, tmpM); }
  aptMesh.count = n; aptMesh.instanceMatrix.needsUpdate = true; }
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
    const [x, z] = projectLL(e[1], e[0]), j = pickHex(x, z), g = TOP && j >= 0 ? TOP[j] : 0, sz = R * 0.3 * Math.max(0.55, Math.min(1.7, 0.75 + 0.33 * Math.log10(Math.max(1, e[2]) / 300)));
    tmpM.compose(tmpP.set(x, g + 0.05, z), tmpQ.setFromAxisAngle(UPV, (hashStr(e[6]) % 360) * Math.PI / 180), tmpS.set(sz, sz, sz)); m.setMatrixAt(n[k], tmpM); m.setColorAt(n[k], col.set(PW_COL[e[3]] || '#999')); n[k]++;
    if (n.ring < 1200) { tmpM.compose(tmpP.set(x, g + 0.4, z), tmpQ, tmpS); pwMeshes.ring.setMatrixAt(n.ring++, tmpM); }
    if (k === 'tower' || k === 'nuke') pwEmit.push([x, g + sz * 2.2, z, sz]); }
  for (const k in pwMeshes) { const m = pwMeshes[k]; m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  // schematic links: each station to the nearest city of 50,000+ that year (not surveyed line routes)
  const lk = Math.floor(t / 5); if (lk !== pwLineKey || !pwLines) { pwLineKey = lk; pwLines = rebuild(pwLines, () => { const segs = [], big = CITIES.filter(c => cityPop(c, t) >= 50);
    for (const e of POWER) { if (!pwOn(e, t) || t < 1890) continue; const [x, z] = projectLL(e[1], e[0]); let best = null, bd = R * 9;
      for (const c of big) { const d = Math.hypot(c.x - x, c.y - z); if (d < bd) { bd = d; best = c; } }
      if (best && bd > R * 0.4) { const j = pickHex(x, z), g = TOP && j >= 0 ? TOP[j] : 0, gc = TOP && best.h >= 0 ? TOP[best.h] : 0; segs.push([[x, g + R * 0.25, z, 0], [best.x, gc + R * 0.25, best.y, bd]]); } }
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
    const [x, z] = projectLL(b[3], b[2]), j = pickHex(x, z), g = Math.max(0, TOP && j >= 0 ? TOP[j] : 0);
    tmpM.compose(tmpP.set(x, g, z), tmpQ.identity(), tmpS.set(sz, sz, sz)); btMesh.setMatrixAt(n++, tmpM);
    const age = t - b[1]; if (age < 3) { const pulse = 1 + 0.35 * Math.sin(time * 4); tmpM.compose(tmpP.set(x, g + 0.3, z), tmpQ.identity(), tmpS.set(sz * 1.4 * pulse, 1, sz * 1.4 * pulse)); btRing.setMatrixAt(nr++, tmpM); } // recent: a pulsing ring
  });
  btMesh.count = n; btRing.count = nr; btMesh.instanceMatrix.needsUpdate = true; btRing.instanceMatrix.needsUpdate = true; }
// ---------- steam over cooling towers and smoke over a battle being fought: soft puffs that rise, swell and thin out ----------
const pwEmit = []; let puffSteam = null, puffSmoke = null, puffFlash = null;
function updatePuffs(t, time) {
  if (!puffSteam) { const geo = new THREE.IcosahedronGeometry(1, 1), mk = (c, o, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), n); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; };
    puffSteam = mk('#f4f6f8', 0.5, 480); puffSmoke = mk('#4a4744', 0.55, 160); puffFlash = mk('#ffb347', 0.95, 40); }
  const dist = camera.position.distanceTo(controls.target), cx = controls.target.x, cz = controls.target.z, night = LAYERS.night ? 0.45 : 1; puffSteam.material.opacity = 0.5 * night;
  let n = 0; if (LAYERS.power && dist < 4200) { const reach = dist * 1.3; for (const [x, y, z, sz] of pwEmit) { if (n >= 476 || Math.abs(x - cx) > reach || Math.abs(z - cz) > reach) continue;
      for (let k = 0; k < 4; k++) { const ph = (time * 0.11 + k / 4 + (x * 0.013 + z * 0.007) % 1) % 1, s = sz * (0.45 + ph * 1.5) * (1 - ph * ph * 0.55); // rise, swell, then thin away
        tmpM.compose(tmpP.set(x + ph * sz * 2.4, y + ph * sz * 4.2, z + Math.sin(ph * 5 + k) * sz * 0.25), tmpQ.identity(), tmpS.set(s, s * 0.8, s)); puffSteam.setMatrixAt(n++, tmpM); } } }
  puffSteam.count = n; puffSteam.instanceMatrix.needsUpdate = true;
  let ns = 0, nf = 0; if (LAYERS.battles && typeof BATTLES !== 'undefined' && dist < 6000) for (const b of BATTLES) { const age = t - b[1]; if (age < 0 || age >= 1.5 || ns >= 152) continue; // the year it is fought
      const [x, z] = projectLL(b[3], b[2]), j = pickHex(x, z), g = Math.max(0, TOP && j >= 0 ? TOP[j] : 0), h = hashStr(b[0]);
      for (let k = 0; k < 8; k++) { const a = (h % 628) / 100 + k * 2.4, rr = R * (0.25 + (k % 3) * 0.18), ph = (time * 0.16 + k / 8) % 1, s = R * (0.1 + ph * 0.3) * (1 - ph * 0.4);
        tmpM.compose(tmpP.set(x + Math.cos(a) * rr + ph * R * 0.35, g + R * 0.1 + ph * R * 0.9, z + Math.sin(a) * rr), tmpQ.identity(), tmpS.set(s, s * 0.85, s)); puffSmoke.setMatrixAt(ns++, tmpM);
        if (k < 3 && nf < 40) { const fl = Math.sin(time * 9 + k * 2.1 + h) > 0.82 ? 1 : 0; if (fl) { const fs = R * 0.07; tmpM.compose(tmpP.set(x + Math.cos(a) * rr, g + R * 0.1, z + Math.sin(a) * rr), tmpQ.identity(), tmpS.set(fs, fs, fs)); puffFlash.setMatrixAt(nf++, tmpM); } } } } // cannon flashes
  puffSmoke.count = ns; puffFlash.count = nf; puffSmoke.instanceMatrix.needsUpdate = true; puffFlash.instanceMatrix.needsUpdate = true;
  if (n || ns) needs = true; }
window.battleCounts = t => typeof BATTLES === 'undefined' ? 0 : BATTLES.filter(b => t >= b[1]).length;
window.canalCounts = t => typeof CANALS === 'undefined' ? 0 : CANALS.filter(c => t >= c[1] && (!c[2] || t < c[2])).length;
window.powerCounts = t => { if (typeof POWER === 'undefined') return { n: 0, gw: 0 }; let n = 0, mw = 0; for (const e of POWER) if (pwOn(e, t)) { n++; mw += e[2]; } return { n, gw: Math.round(mw / 1000), mw: Math.round(mw) }; };
function updateTransport(time) {
  if (!trainMesh) return; const t = view.year; updateBattles(t, time); updatePuffs(t, time); if (railPaths) retime(); updateRailLines(t); updateRouteLines(t); for (const m of flowMats) m.uniforms.uT.value = time;
  const dist = camera.position.distanceTo(controls.target), near = dist < 4500; // small traffic is only drawn when close enough to see it
  trainMesh.visible = hsrMesh.visible = !!LAYERS.rail; if (aptMesh) aptMesh.visible = !!LAYERS.air; [wagonMesh, carMesh, truckMesh].forEach(m => m.visible = !!LAYERS.road && near); planeMesh.visible = propMesh.visible = !!LAYERS.air;
  [shipSail, shipSteam, shipBox].forEach(m => m && (m.visible = !!LAYERS.sea));
  const Y = new THREE.Vector3(0, 1, 0), size = R * 1.0;
  // trains: steam (dark), then diesel and electric liveries, then high-speed trains on their own lines
  const liv = t < 1950 ? ['#2a2c31', '#3d2b22', '#244232'] : t < 1985 ? ['#8a2b22', '#2a5d8f', '#4c5b2f', '#b8860b'] : ['#c9ccd2', '#1f5fa8', '#b03a2e', '#e8e8e8'];
  let n = 0, h = 0;
  for (const [k, r] of railPaths.entries()) { if (t < r.y0 || !LAYERS.rail) continue;
    const per = r.hsr ? 3 : t < 1870 ? 1 : t < 1920 ? 2 : 3, sp = R * (r.hsr ? 4.2 : t < 1900 ? .8 : t < 1960 ? 1.3 : 2);
    for (let q = 0; q < per; q++) { const back = (k + q) % 2, u = (time * sp / r.len + k * .29 + q / per) % 1, d = (back ? 1 - u : u) * r.len, [x, z, y, ang] = along(r, d);
      if (q === 0 && follow && follow.kind === 'rail' && follow.r === r) { follow.pos.set(x, y, z); follow.has = true; }
      tmpM.compose(tmpP.set(x, y + .25, z), tmpQ.setFromAxisAngle(Y, ang + (back ? Math.PI : 0)), tmpS.set(size, size, size));
      if (r.hsr) { if (h < 200) hsrMesh.setMatrixAt(h++, tmpM); } else if (n < 700) { trainMesh.setMatrixAt(n, tmpM); trainMesh.setColorAt(n, tmpC.set(liv[(k + q) % liv.length])); n++; } } }
  trainMesh.count = n; hsrMesh.count = h; trainMesh.instanceMatrix.needsUpdate = hsrMesh.instanceMatrix.needsUpdate = true; if (trainMesh.instanceColor) trainMesh.instanceColor.needsUpdate = true;
  // road traffic: wagons and coaches, then cars and lorries; motorways busiest
  let w = 0, c = 0, tr = 0;
  if (LAYERS.road && near) for (const [k, r] of roadPaths.entries()) { if (!roadOn(r, t)) continue;
    const motor = t >= 1910 && r.kind !== 'trail' || t >= 1930, cars = !motor ? 0 : r.kind === 'motorway' ? (t >= 1980 ? 7 : 4) : t >= 1950 ? 3 : 2, trucks = !motor ? 0 : r.kind === 'motorway' ? (t >= 1980 ? 3 : 2) : 1, wag = motor ? 0 : t < 1800 ? 1 : 2;
    const sp = R * (motor ? (r.kind === 'motorway' ? 2.6 : 1.6) : .35), tot = cars + trucks + wag;
    for (let q = 0; q < tot; q++) { const back = q % 2, u = (time * sp * (1 + (q % 3) * .08) / r.len + k * .41 + q / tot) % 1, d = (back ? 1 - u : u) * r.len, [x, z, y, ang] = along(r, d), a = ang + (back ? Math.PI : 0), lane = R * (r.kind === 'motorway' ? .07 : .035);
      tmpM.compose(tmpP.set(x + Math.sin(a) * lane, y + .2, z + Math.cos(a) * lane), tmpQ.setFromAxisAngle(Y, a), tmpS.set(size, size, size));
      if (follow && follow.kind === 'road' && follow.r === r && q === (cars ? wag + trucks : 0)) { follow.pos.set(x + Math.sin(a) * lane, y, z + Math.cos(a) * lane); follow.has = true; follow.veh = cars ? 'car' : 'wagon'; }
      if (q < wag) { if (w < 600) wagonMesh.setMatrixAt(w++, tmpM); } else if (q < wag + trucks) { if (tr < 1400) truckMesh.setMatrixAt(tr++, tmpM); } else if (c < 3200) carMesh.setMatrixAt(c++, tmpM); } }
  wagonMesh.count = w; carMesh.count = c; truckMesh.count = tr; [wagonMesh, carMesh, truckMesh].forEach(m => m.instanceMatrix.needsUpdate = true);
  // aircraft: biplanes and propeller airliners, then jets; more of them every decade
  const zf = Math.max(0.22, Math.min(1, dist / 3600)); // aircraft shrink as you zoom in, so they never swamp the map
  let m = 0, pr = 0; const jet = t >= 1958, perR = t < 1958 ? 1 : t < 1980 ? 2 : t < 2000 ? 3 : 4;
  updateAirports(t); updatePower(t);
  if (LAYERS.air) for (const [k, [a, b, y0]] of AIR.entries()) { if (t < airOpen(k)) continue; const C1 = cityByName(a), C2 = cityByName(b); if (!C1 || !C2) continue; const A = airportOf(C1), B = airportOf(C2);
    const L = Math.hypot(B.x - A.x, B.z - A.z), spd = R * (jet ? 6 : 3), climb = R * (jet ? 6 : 4);
    for (let q = 0; q < perR; q++) { const u = (time * spd / L + k * .37 + q / perR) % 1, back = (k + q) % 2, s2 = back ? 1 - u : u, x = A.x + (B.x - A.x) * s2, z = A.z + (B.z - A.z) * s2,
      f = Math.min(1, Math.min(s2, 1 - s2) * L / climb), fe = f * f * (3 - 2 * f), y = A.g + (B.g - A.g) * s2 + 0.8 + fe * ((jet ? 60 : 30) + Math.sin(Math.PI * s2) * (L * (jet ? .08 : .04) + (jet ? 40 : 20))); // take off, cruise, land
      const ang = Math.atan2(-(B.z - A.z), B.x - A.x) + (back ? Math.PI : 0); if (q === 0 && follow && follow.kind === 'air' && follow.k === k) { follow.pos.set(x, y, z); follow.has = true; } tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromAxisAngle(Y, ang), tmpS.set(R * 1.6 * zf, R * 1.6 * zf, R * 1.6 * zf));
      if (jet) { if (m < 400) planeMesh.setMatrixAt(m++, tmpM); } else if (pr < 200) propMesh.setMatrixAt(pr++, tmpM); } }
  planeMesh.count = m; propMesh.count = pr; planeMesh.instanceMatrix.needsUpdate = propMesh.instanceMatrix.needsUpdate = true;
}
// ---------- ride along: the camera follows one real train, plane or ship of this year ----------
let follow = null;
const RIDE_KINDS = ['rail', 'road', 'air', 'sea'], RIDE_IC = { rail: '🚂', road: '🚗', air: '✈️', sea: '🚢' };
function rideLabel(f) { const t = Math.round(view.year);
  if (f.kind === 'rail') return `${RIDE_IC.rail} ${f.r.hsr ? 'High-speed train' : t < 1900 ? 'Steam train' : t < 1960 ? 'Express train' : 'Train'} · ${f.r.a} – ${f.r.b} · ${f.r.ck ? 'your line, ' : ''}line opened ${f.r.y00}`;
  if (f.kind === 'road') { const r = f.r, cc = cityByName(r.a)?.c, MW = { USA: r.y0 >= 1956 ? 'Interstate' : 'Turnpike', DEU: 'Autobahn', AUT: 'Autobahn', PRU: 'Autobahn', FRA: 'Autoroute', ITA: 'Autostrada', ESP: 'Autopista', MEX: 'Autopista', CAN: 'Highway', GBR: 'Motorway', NLD: 'Snelweg' }, nm = r.kind === 'motorway' ? MW[cc] || 'Motorway' : r.kind === 'road' ? (cc === 'USA' ? 'US Highway' : 'Highway') : 'Post road'; return `${t < 1910 || r.kind === 'trail' && t < 1930 ? '🐎 Stagecoach' : RIDE_IC.road + (t < 1950 ? ' Motor car' : ' Car')} · ${nm} · ${r.a} – ${r.b} · open since ${r.y0}`; }
  if (f.kind === 'air') { const [a, b] = AIR[f.k], pa = typeof airportAt === 'function' && airportAt(a, t), pb = typeof airportAt === 'function' && airportAt(b, t), nm = (c, p) => p && p.name ? `${c} (${p.name})` : c; return `${RIDE_IC.air} ${t < 1958 ? 'Propeller airliner' : 'Jet airliner'} · ${nm(a, pa)} – ${nm(b, pb)} · ${AIR[f.k].ck ? 'your airline, ' : ''}route opened ${airOpen(f.k)}`; }
  const L = f.L; return `${RIDE_IC.sea} ${t < 1860 ? 'Sailing ship' : t < 1965 ? 'Steamship' : 'Container ship'} · ${L.a} – ${L.b}`; }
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
function frame(now) {
  if (!active) return; raf = requestAnimationFrame(frame);
  if (window.BV_OPEN) { t0 = now; return; } // a battle scene covers the map: leave the processor to it
  const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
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
  waterMat.uniforms.uTime.value = now / 1000;
  if (follow) follow.has = false; updateShips(now / 1000); updateTransport(now / 1000); updateBlades(now / 1000); followStep(dt);
  // sun & shadow box follow the view
  const tg = controls.target, dist = camera.position.distanceTo(tg), box = Math.min(9000, Math.max(500, Math.pow(1.25, Math.ceil(Math.log(dist * 1.25) / Math.log(1.25)))));
  { const tx = box * 2 / 4096, sx = Math.round(tg.x / tx) * tx, sz = Math.round(tg.z / tx) * tx; // move the shadow map only in whole texels, so shadows do not crawl
    sun.position.set(sx - box * .6, box * 1.1, sz - box * .9); sun.target.position.set(sx, 0, sz); }
  { const nr = Math.max(2, Math.min(60, dist * 0.02)), fr = Math.max(4000, dist * 6), dk = Math.round(Math.log(nr) * 8) + ':' + Math.round(Math.log(fr) * 8);
    if (dk !== depthKey) { depthKey = dk; camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); } }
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
window.V3 = { enter, exit, update, sync, flyTo, intro, glide, ride, get center() { return active ? [controls.target.x, controls.target.z] : null; }, get riding() { return follow ? follow.kind : null; }, _ride: () => follow && [follow.pos.toArray(), controls.target.toArray(), camera.position.distanceTo(controls.target)], get active() { return active; }, _lanes: () => (ensureLanes(), lanePaths.map(l => l.pts.length)), _look: (x, z, d) => { controls.target.set(x, 0, z); camera.position.set(x - d * .3, d * .8, z + d * .6); controls.update(); needs = true; }, _rails: () => (ensureRails(), railPaths.length), _wp: (a, b) => { const p = waterPath(a, b); return p ? p.length : null; }, _cam: () => [camera.position.toArray(), controls.target.toArray()], _perf: (n = 60) => { const t0 = performance.now(); for (let k = 0; k < n; k++) { updateShips(k * .05); updateTransport(k * .05); } return { ms: (performance.now() - t0) / n, trains: trainMesh.count + hsrMesh.count, cars: carMesh.count + truckMesh.count + wagonMesh.count, planes: planeMesh.count + propMesh.count, ships: [shipSail, shipSteam, shipBox].reduce((a, m) => a + m.count, 0) }; } };
// WebGL can be missing (blocked graphics drivers, old devices): then the game stays on its 2D map and the 3D button is switched off
const HAS_GL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
window.HAS_GL = HAS_GL;
function no3D() { const b = document.getElementById('btn3d'); if (b) { b.disabled = true; b.title = '3D needs WebGL, which this browser has switched off'; b.style.opacity = '.4'; } }
if (!HAS_GL) (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', no3D) : no3D());
window.toggle3D = () => { if (!active && !HAS_GL) { no3D(); return; } if (!active) { try { enter(); } catch (e) { console.warn('3D unavailable:', e && e.message); active = false; view.is3D = false; document.body.classList.remove('is3d'); no3D(); return; } } else exit(); const b = document.getElementById('btn3d'); if (b) b.textContent = active ? '2D' : '3D'; try { localStorage.setItem('atlantic-3d', active ? '1' : '0'); } catch (e) {} };
document.dispatchEvent(new Event('v3ready'));
