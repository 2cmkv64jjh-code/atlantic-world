// ===================== CITY VIEW =====================
// A procedurally generated, animated 3D city for any city in any year, built from the game's real data:
// population sets size & density, the year sets the architecture and technology, the city's real districts
// become landmarks, the map supplies coastline, rivers, mountains and climate, and nearby wonders appear.
import * as THREE from 'three';
import { makeNoise } from './terrain3d.js?v=af9489d985';
import { OrbitControls } from './vendor/jsm/controls/OrbitControls.js';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';
import { Sky } from './vendor/jsm/objects/Sky.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from './vendor/jsm/postprocessing/ShaderPass.js';

// ---------- shared state ----------
let R3, scene, camera, controls, root, sky, skyScene, pmrem, envRT, sunL, moonL, hemi, stars;
let overlay, canvas, raf = 0, active = false, last = 0, envTimer = 0;
let city = null, year = 1900, tod = 0.40, season = '172' /* opens in midsummer light; the menu also has today's date */, autoTime = true, autoRot = true, lastInteract = 0;
let systems = [], pick = [], built = null;
const U = { uNight: { value: 0 }, uTime: { value: 0 }, uShop: { value: 1 }, uLight: { value: 1 }, uSett: { value: 0 } };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), E = new THREE.Euler(), CC = new THREE.Color();

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seedOf(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const lerp = (a, b, u) => a + (b - a) * u, clamp01 = u => Math.max(0, Math.min(1, u)), smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- geometry kit (vertex-coloured, merged) ----------
function paint(g, col) { g = g.index ? g.toNonIndexed() : g; const c = C(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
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
// surface detail for plain-coloured things: blades in the grass, setts and worn asphalt underfoot, courses of tile on roofs, grain on walls, leaves on trees
function detail(m) { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { if (prev) prev.call(m, sh, rr); sh.uniforms.uNz = { value: makeNoise() }; sh.uniforms.uSett = U.uSett;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDw, vDn;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ mat4 dM = modelMatrix;
#ifdef USE_INSTANCING
 dM = modelMatrix * instanceMatrix;
#endif
 vDw = (dM * vec4(transformed, 1.)).xyz; vDn = mat3(dM) * objectNormal; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNz; uniform float uSett; varying vec3 vDw, vDn;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 n = normalize(vDn), p = vDw; float up = abs(n.y), dz = length(cameraPosition - p), nr = 1. - smoothstep(25., 160., dz); vec3 c = diffuseColor.rgb; float gn = c.g - max(c.r, c.b), hi = max(c.r, max(c.g, c.b));
  vec2 q = up > .92 ? p.xz : vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y); vec4 a = texture2D(uNz, q * .013), b = texture2D(uNz, q * .11 + .4), e = texture2D(uNz, q * .9); if (gn > .025) c *= vec3(1.22, 1.0, .72); c *= .84 + .30 * a.g; c *= mix(1., .82 + .36 * b.g, .4 + .6 * nr);
  if (gn > .025) { c *= mix(1., .70 + .62 * e.a, .85 * nr); c = mix(c, c * vec3(1.30, 1.10, .62), smoothstep(.45, .75, b.r) * .5); if (up > .92) { float bl = texture2D(uNz, p.xz * vec2(1.7, 1.1)).a; c *= mix(1., .72 + .56 * bl, nr); } }
  else if (up > .92 && p.y < 1.2) { if (uSett > .5) { vec2 s = p.xz / vec2(.46, .30); s.x += .5 * mod(floor(s.y), 2.); vec2 f = abs(fract(s) - .5), w = fwidth(s); float j = max(smoothstep(.36, .47, f.x), smoothstep(.34, .47, f.y)) * (1. - smoothstep(.3, .9, max(w.x, w.y))); float h = fract(sin(dot(floor(s), vec2(12.9, 78.2))) * 43758.5); c *= mix(1., (.84 + .30 * h) * (1. - .42 * j), step(.0, 1.)); } else { c *= mix(1., .86 + .28 * e.a, nr); float cr = smoothstep(.93, .99, texture2D(uNz, p.xz * .05).b); c *= 1. - .3 * cr * nr; } }
  else if (up > .28 && up < .92 && p.y > 3.) { float row = p.y / .42 / max(.3, sqrt(1. - up * up)) * .55, w = fwidth(row), al = abs(n.x) > abs(n.z) ? p.z : p.x; float t = fract(row), id = fract(sin(dot(floor(vec2(al / .8 + .5 * mod(floor(row), 2.), row)), vec2(12.9, 78.2))) * 43758.5); c *= mix(1., (.80 + .32 * id) * (.70 + .42 * smoothstep(0., .35, t)), 1. - smoothstep(.25, .8, w)); }
  else c *= mix(1., .90 + .2 * e.a, nr * .7);
  diffuseColor.rgb = c; }`); }; return m; }
const vmat = (o = {}) => detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, ...o }));
// a clump of leaves: a faceted, slightly uneven ball, darker below
const leafy = (r, col, x, y, z, sy = 1, sd = 1) => { const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed(), p = g.attributes.position, c = C(col), a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .17 * Math.sin(X * 3.1 / r + sd) * Math.cos(Z * 2.7 / r + sd * 2) + .10 * Math.sin(Y * 4.3 / r + sd * 3); p.setXYZ(i, X * k, Y * k * sy, Z * k); const l = .66 + .44 * (Y / r * .5 + .5); a[i * 3] = c.r * l; a[i * 3 + 1] = c.g * l; a[i * 3 + 2] = c.b * l * .95; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); g.translate(x, y, z); return g; };

// ---------- facade shader: windows drawn in world space, lit at night ----------
function facadeMat(o) {
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.85, metalness: o.metal ?? 0.05, envMapIntensity: o.env ?? 0.6 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uShop: U.uShop, uLight: U.uLight, uMull: { value: o.mull ?? 0 }, uNight: U.uNight, uFloorH: { value: o.floorH }, uColW: { value: o.colW }, uWinW: { value: o.winW }, uWinH: { value: o.winH }, uGlass: { value: C(o.glass) }, uLitP: { value: o.lit }, uWarm: { value: C(o.warm || '#ffcf7a') }, uGlassy: { value: o.glassy ?? 0 }, uNz: { value: makeNoise() }, uBrick: { value: o.brick ?? 0 } });
    sh.vertexShader = 'varying vec3 vCvW; varying vec3 vCvN; varying vec2 vCvSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 cvM = modelMatrix;
      #ifdef USE_INSTANCING
        cvM = modelMatrix * instanceMatrix;
      #endif
      vCvW = (cvM * vec4(transformed, 1.0)).xyz; vCvN = normalize(mat3(cvM) * objectNormal); vCvSeed = (cvM * vec4(0., 0., 0., 1.)).xz;`);
    sh.fragmentShader = `uniform sampler2D uNz; uniform float uBrick, uShop, uLight, uMull, uNight, uFloorH, uColW, uWinW, uWinH, uLitP, uGlassy; uniform vec3 uGlass, uWarm; varying vec3 vCvW; varying vec3 vCvN; varying vec2 vCvSeed;
      float cvHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 cvn = normalize(vCvN); float cvWall = 1.0 - step(0.6, abs(cvn.y));
        float cvAlong = abs(cvn.x) > abs(cvn.z) ? vCvW.z : vCvW.x;
        vec2 cvF = vec2(cvAlong / uColW, vCvW.y / uFloorH); vec2 cvCell = floor(cvF); vec2 cvFr = fract(cvF);
        float cvWin = step(0.5 - uWinW * 0.5, cvFr.x) * step(cvFr.x, 0.5 + uWinW * 0.5) * step(0.28, cvFr.y) * step(cvFr.y, 0.28 + uWinH) * cvWall * step(0.6, vCvW.y);
        // ground floor: shopfronts with big panes (from the 1800s on)
        float cvG = cvWall * step(0.6, vCvW.y) * step(vCvW.y, uFloorH) * uShop;
        float cvShop = step(0.07, cvFr.x) * step(cvFr.x, 0.93) * step(0.1, cvFr.y) * step(cvFr.y, 0.8) * cvG;
        cvWin = mix(cvWin, cvShop, cvG);
        // window frames and glazing bars on older buildings
        vec2 cvWl = vec2((cvFr.x - 0.5) / max(uWinW, 0.01) + 0.5, (cvFr.y - 0.28) / max(uWinH, 0.01));
        float cvBar = cvWin * (1.0 - cvG) * uMull * max(step(abs(cvWl.x - 0.5), 0.05), step(abs(cvWl.y - 0.55), 0.04));
        float cvFrame = cvWin * (1.0 - cvG) * max(max(step(cvWl.x, 0.07), step(0.93, cvWl.x)), max(step(cvWl.y, 0.06), step(0.94, cvWl.y))) * (0.4 + 0.6 * uMull);
        float cvSlab = cvWall * step(cvFr.y, 0.045) * step(1.0, cvCell.y) * (1.0 - cvWin);
        float cvFade = clamp(2.2 - max(fwidth(cvF.x), fwidth(cvF.y)) * 5.0, 0.0, 1.0);
        float cvH = cvHash(cvCell + floor(vCvSeed * 0.37));
        vec3 cvWallC = diffuseColor.rgb, cvAvg = mix(cvWallC, uGlass, uWinW * uWinH * cvWall * 0.9);
        // street-level detail: sky in the glass by day, curtains, sills, a plinth, shop signs and doors
        float cvPy = mix(cvWl.y, (cvFr.y - 0.1) / 0.7, cvG);
        vec3 cvGl = uGlass * (0.85 + 0.3 * cvH) + (1.0 - uNight) * vec3(0.10, 0.14, 0.19) * clamp(cvPy, 0.0, 1.0);
        float cvCur = cvWin * (1.0 - cvG) * step(0.5, uMull) * step(0.5, cvHash(cvCell * 2.3 + 1.0)) * step(cvWl.y, 0.48);
        cvGl = mix(cvGl, vec3(0.80, 0.76, 0.68), cvCur * 0.6);
        vec3 cvPane = mix(cvGl, cvWallC * 1.25 + 0.08, cvFrame);
        cvPane = mix(cvPane, cvWallC * 0.55, cvBar);
        float cvSill = cvWall * (1.0 - cvG) * (1.0 - cvWin) * step(uFloorH * uShop + 0.6, vCvW.y) * step(abs(cvFr.x - 0.5), uWinW * 0.5 + 0.05) * step(0.235, cvFr.y) * step(cvFr.y, 0.28) * step(0.3, uMull);
        float cvPlinth = cvWall * step(vCvW.y, 0.6);
        float cvHs = cvHash(vec2(floor(cvCell.x * 0.5), 3.0) + floor(vCvSeed * 0.37));
        vec3 cvSignC = cvHs < 0.25 ? vec3(0.10, 0.22, 0.16) : cvHs < 0.5 ? vec3(0.36, 0.10, 0.10) : cvHs < 0.75 ? vec3(0.09, 0.14, 0.28) : vec3(0.70, 0.64, 0.50);
        float cvSign = cvG * step(0.83, cvFr.y) * step(cvFr.y, 0.965);
        float cvLet = cvSign * step(abs(cvFr.y - 0.9), 0.028) * step(0.18, cvFr.x) * step(cvFr.x, 0.82) * step(0.45, cvHash(vec2(floor(cvAlong * 5.0), cvHs)));
        float cvDoor = cvShop * step(0.6, cvHash(cvCell + 5.0 + floor(vCvSeed * 0.37))) * step(abs(cvFr.x - 0.5), 0.15) * step(cvFr.y, 0.72);
        vec3 cvWallD = cvWallC * (1.0 - 0.16 * cvSlab) * (1.0 + 0.2 * cvSill) * (1.0 - 0.2 * cvPlinth);
        { vec4 wn = texture2D(uNz, vec2(cvAlong, vCvW.y) * .031), wm = texture2D(uNz, vec2(cvAlong * .22, vCvW.y * .035) + .3), wf = texture2D(uNz, vec2(cvAlong, vCvW.y) * .6); cvWallD *= .80 + .34 * wn.g; cvWallD *= .88 + .2 * wm.r; cvWallD *= .93 + .14 * wf.a; cvWallD *= .82 + .18 * smoothstep(0., 5., vCvW.y); // weathering, rain streaks and soot near the ground
          if (uBrick > .0) { vec2 bq = vec2(cvAlong / .52, vCvW.y / .17); bq.x += .5 * mod(floor(bq.y), 2.); vec2 bw = fwidth(bq), bf = abs(fract(bq) - .5); float jo = max(smoothstep(.42, .48, bf.x), smoothstep(.36, .46, bf.y)); cvWallD *= mix(1., (.86 + .26 * cvHash(floor(bq))) * mix(1., 1.35, jo), uBrick * smoothstep(.03, .14, cvWallC.r - cvWallC.b) * (1. - smoothstep(.25, .8, max(bw.x, bw.y))) * (1. - uGlassy)); } }
        cvWallD = mix(cvWallD, mix(cvSignC, cvHs < 0.75 ? vec3(0.83, 0.69, 0.30) : vec3(0.15, 0.12, 0.10), cvLet), cvSign);
        vec3 cvDet = mix(cvWallD, cvPane, cvWin);
        cvDet = mix(cvDet, cvSignC * 0.85 + 0.04 + 0.05 * step(abs(cvFr.x - 0.5), 0.11) * step(0.2, cvFr.y) * step(cvFr.y, 0.62), cvDoor);
        diffuseColor.rgb = mix(cvAvg, cvDet, cvFade);
        float cvL = cvHash(vec2(floor(cvCell.x / 3.0), cvCell.y) + floor(vCvSeed * 0.37) * 1.3);
        float cvLitP = mix(uLitP, 0.75, cvG);
        vec3 cvEmit = cvWin * (1.0 - cvDoor) * (1.0 - cvFrame) * (1.0 - cvBar * 0.8) * step(1.0 - cvLitP, cvL) * uNight * uWarm * uLight * (0.55 + 0.45 * cvHash(cvCell * 1.7)) * (1.0 + 0.5 * cvG);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.12, mix(uWinW * uWinH, cvWin, cvFade) * uGlassy);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += cvEmit * 1.05 + cvWin * uNight * uGlassy * vec3(0.02, 0.035, 0.06);`);
  };
  return m;
}
let MATS = null;
function materials() {
  if (MATS) return MATS;
  MATS = {
    old: facadeMat({ mull: 1, floorH: 3.2, colW: 3.0, winW: 0.38, winH: 0.46, glass: '#2a2c33', lit: 0.45, warm: '#ffb860' }),
    brick: facadeMat({ brick: 1, mull: 1, floorH: 3.6, colW: 3.2, winW: 0.38, winH: 0.48, glass: '#262a31', lit: 0.5, warm: '#ffc070' }),
    stone: facadeMat({ brick: .35, mull: 0.7, floorH: 3.8, colW: 3.4, winW: 0.46, winH: 0.52, glass: '#2b3440', lit: 0.55, warm: '#ffd590', env: 0.8 }),
    glass: facadeMat({ floorH: 3.9, colW: 2.6, winW: 0.82, winH: 0.66, glass: '#3b5a78', lit: 0.32, warm: '#fff0cc', rough: 0.4, metal: 0.4, env: 1.4, glassy: 1 }),
    adobe: facadeMat({ mull: 0.6, floorH: 3.6, colW: 5.5, winW: 0.22, winH: 0.42, glass: '#3a2e26', lit: 0.4, warm: '#ffb860' }),
    roof: detail(new THREE.MeshStandardMaterial({ roughness: 0.9 })),
    plate: detail(new THREE.MeshStandardMaterial({ roughness: 0.95 })),
    v: vmat(), vShiny: vmat({ roughness: 0.4, metalness: 0.3 }),
  };
  return MATS;
}

// ---------- site from the real map ----------
const ISLAM = new Set(['TUR', 'EGY', 'DZA', 'TUN', 'MAR', 'IRN', 'IRQ', 'SYR', 'AZE', 'LBY', 'JOR', 'SAU', 'PAK', 'AFG', 'BGD', 'IDN', 'MYS', 'BRN', 'ARE', 'KWT', 'QAT', 'BHR', 'OMN', 'YEM', 'UZB', 'TKM', 'TJK', 'KGZ', 'KAZ', 'SDN', 'SOM', 'MLI', 'NER', 'SEN', 'MRT', 'TCD', 'DJI', 'GMB', 'GIN', 'PSE', 'MDV', 'COM']);
const HUMID_ISLAM = new Set(['BGD', 'IDN', 'MYS', 'BRN', 'MDV', 'COM', 'SEN', 'GMB', 'GIN']);   // mosques, but green country and pitched roofs
const EAST_ASIA = new Set(['CHN', 'JPN', 'KOR', 'PRK', 'TWN', 'VNM', 'MNG', 'HKG', 'MAC', 'SGP']);
const SOUTH_ASIA = new Set(['IND', 'NPL', 'LKA', 'THA', 'MMR', 'KHM', 'LAO', 'BTN']);
const NEW_WORLD = new Set(['AUS', 'NZL', 'ZAF']);
const ORTHO = new Set(['RUS', 'UKR', 'BLR', 'GRC', 'BGR', 'SRB', 'ROU', 'GEO', 'ARM', 'MDA']);
function siteOf(c) {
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
  const faith = ISLAM.has(c.c) ? 'islam' : ORTHO.has(c.c) ? 'ortho' : EAST_ASIA.has(c.c) ? 'east' : SOUTH_ASIA.has(c.c) ? 'south' : 'church';
  const reg = HUMID_ISLAM.has(c.c) ? 'south' : faith !== 'church' ? faith : NEW_WORLD.has(c.c) ? 'na' : c.c === 'PHL' ? 'latam' : lon > -20 && lon < 52 && lat < 16 ? 'africa' : lon < -50 ? (lat < 26 ? 'latam' : 'na') : (lat < 44.5 ? 'med' : 'north');
  return { lat, lon, water, river, mtn: emax > 900 ? { e: emax, x: ex, z: ez } : null, desert: desert > ring.size * 0.3 || reg === 'islam' && lat < 36, reg, faith, ds, elev: (G.elev[h] || 0) * 10 };
}
function eraOf(y) { return y < 1780 ? 0 : y < 1870 ? 1 : y < 1940 ? 2 : y <= 2025 ? 3 : 4; }
const ERA_NAME = ['Age of Enlightenment', 'Industrial Revolution', 'Age of Steel & Electricity', 'Modern Era', 'Projected Future'];

// ---------- palettes ----------
const PAL = {
  wall: {
    north: [['#e8dcc4', '#d9c7a5', '#c9b48f', '#efe6d3', '#b89c74'], ['#8e4b36', '#9b5a3f', '#7c3f2e', '#a86a4c', '#c9b89a'], ['#b9ab94', '#a89c88', '#c7bba4', '#8f857a', '#d2c6b0'], ['#a8a29a', '#c4bfb6', '#8c8780', '#d8d2c8', '#b5aea2'], ['#e8ece6', '#d0d8d4', '#c0c9c4']],
    med: [['#e9d2a6', '#e5c08a', '#f0e0c0', '#d9a87a', '#e7c9a0'], ['#e2b98a', '#d7a173', '#efd8b4', '#c98d64'], ['#e4cfa9', '#d8b88e', '#efe2c8', '#c4a27c'], ['#e6dfd2', '#d9cbb3', '#c7b9a3', '#efe9de'], ['#f0ede4', '#dfe6dc']],
    na: [['#b88a6a', '#c9a27e', '#e6dccb', '#a5694f'], ['#9a4f3a', '#8a4632', '#b06a4e', '#d8cdb8'], ['#a8634a', '#c9b79a', '#b4a58e', '#8e5644', '#d6cbb5'], ['#9aa1a8', '#b8bcc0', '#7e868e', '#c9c2b4'], ['#e8ece6', '#d0d8d4']],
    latam: [['#f0d9b0', '#e7b98d', '#d98e6b', '#f3e7cf', '#8fb7b3', '#e0a5a0'], ['#efd2a3', '#e3a07a', '#9cc2bd', '#f2e4c9'], ['#efd8b0', '#e0a882', '#a9cbc6', '#f0e6d2'], ['#e8e0d0', '#d2c6b2', '#bfc8c6'], ['#f0ede4', '#dfe6dc']],
    islam: [['#e6d3ae', '#dcc59c', '#efe2c4', '#cdb58c'], ['#e2cca2', '#d8bf92', '#efe2c4'], ['#e1cfac', '#d4c19c', '#ece0c6'], ['#e3dccd', '#d3c8b2', '#c4b8a1'], ['#f0ede4', '#e0e6dc']],
    east: [['#efe6d3', '#e3d6bb', '#8e6a4a', '#a37a55', '#e8dcc4'], ['#e3d6bb', '#9a735a', '#c9b89a', '#8e5a44', '#d9c7a5'], ['#c7bba4', '#b9ab94', '#d2c6b0', '#a89c88'], ['#b5b2ac', '#c9c6c0', '#9a9892', '#d8d4cc'], ['#e8ece6', '#d0d8d4', '#c0c9c4']],
    africa: [['#c9a06a', '#b98a55', '#d9b98c', '#a87848', '#e2c79a'], ['#d2ac78', '#c0925e', '#e6d2ac', '#b5835a', '#efe2c4'], ['#e9dcc0', '#d9c29a', '#e7c9a0', '#cfdccb', '#f0e6d0'], ['#e6dfd2', '#d9cbb3', '#e9c9a0', '#cdd6d2', '#f2ead8'], ['#f0ede4', '#dfe6dc', '#e8d8c0']],
    south: [['#f0e0c0', '#e9d2a6', '#e7b98d', '#f3e7cf', '#d9a87a'], ['#efd8b4', '#e2b98a', '#f2e4c9', '#d7a173', '#c9d6c2'], ['#efe2c8', '#e4cfa9', '#d8b88e', '#cfdccb'], ['#e6dfd2', '#d9cbb3', '#c7b9a3', '#cdd6d2'], ['#f0ede4', '#dfe6dc']],
    ortho: [['#e8d9b8', '#d9c29a', '#c9ad84', '#efe6cf', '#b7c7a8'], ['#d9b98c', '#c9a37a', '#e2d0ae', '#b5c3b4'], ['#c9b596', '#d6c6a8', '#a99880', '#e0d4bb'], ['#a9a59d', '#c3beb4', '#8e8a83'], ['#e8ece6', '#d0d8d4']],
  },
  roof: { north: ['#6b3a2e', '#4f4a4a', '#5b5f66', '#7a4535'], med: ['#b5583a', '#c2653f', '#a94d33', '#cf7a50'], na: ['#5b4a42', '#4a4f55', '#6a5242', '#3f4247'], latam: ['#b5583a', '#c46e47', '#a04a33'], islam: ['#d8c49e', '#cdb68e'], east: ['#4a4f55', '#5b5f66', '#3f4247', '#6a6f72'], africa: ['#b89a5a', '#a8a39a', '#8f5a44', '#b9b4aa', '#a88a4c'], south: ['#a9553a', '#b5623f', '#8e4a34', '#c2704a'], ortho: ['#3f6b5a', '#6b3a2e', '#556b4a', '#7a4535'] },
};
const pickP = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];


// ===================== REAL GEOGRAPHY =====================
let PLANS_MORE = null; const GEO = {}; let GEOIDX = null; let GEOPACK = null; const COREPACK = {}; let STPACKIDX = null; const STPACK = {}; // base geometry of every city in one file (the per-city files remain for the build tools)
window.__cvGEO = GEO;
async function loadGeo(c) {
  if (GEO[c.n] !== undefined) return GEO[c.n];
  if (!PLANS_MORE) { PLANS_MORE = await fetchGzJson('geo/plans.json').catch(() => ({})); for (const k in PLANS_MORE) if (!PLANS[k]) PLANS[k] = PLANS_MORE[k]; } // dated parks and squares for 276 more cities (tools/plans/wdpts.py)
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
// real street plans from OpenStreetMap, only for cities listed in geo/streets/index.json
const STREETS = {}; let STIDX = null;
let CORE = {}, COREIDX = null;
async function loadCore(c) { // real building footprints of the centre (OpenStreetMap), used from 2000 on
  if (CORE[c.n] !== undefined) return CORE[c.n];
  try { if (!COREIDX) COREIDX = await fetch(vq('geo/core/index.json')).then(r => r.ok ? r.json() : []); const slug = GEOIDX && GEOIDX[c.n];
    if (slug && COREIDX.includes(slug)) { const k = [...slug].reduce((t, ch) => t + ch.charCodeAt(0), 0) % 16;   // centre buildings come in 16 packs (tools/world/pack_geo.py)
      const pk = COREPACK[k] || (COREPACK[k] = await fetchGzJson('geo/core/p' + k + '.json')); CORE[c.n] = pk[slug] || null; } else CORE[c.n] = null; }
  catch (e) { CORE[c.n] = null; }
  return CORE[c.n];
}
async function loadStreets(c) {
  if (STREETS[c.n] !== undefined) return STREETS[c.n];
  try { if (!STIDX) STIDX = await fetch(vq('geo/streets/index.json')).then(r => r.ok ? r.json() : []); const slug = GEOIDX && GEOIDX[c.n];
    if (slug && STIDX.includes(slug)) { if (!STPACKIDX) STPACKIDX = await fetch(vq('geo/streets/packidx.json')).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      const k = STPACKIDX[slug];   // cities share files, geo/streets/q<k>.json (tools/world/pack_geo.py)
      if (k === undefined) STREETS[c.n] = null;   // every street city is packed (tools/world/pack_geo.py)
      else { const pk = STPACK[k] || (STPACK[k] = await fetchGzJson('geo/streets/q' + k + '.json')); STREETS[c.n] = pk[slug] || null; } }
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
    { k: 'ring', c: [52.3770, 4.8990], r: 650, a0: 250, a1: 470, w: 25, canal: 1, since: 1700, name: 'Herengracht' },
    { k: 'ring', c: [52.3770, 4.8990], r: 800, a0: 250, a1: 470, w: 28, canal: 1, since: 1700, name: 'Keizersgracht' },
    { k: 'ring', c: [52.3770, 4.8990], r: 960, a0: 248, a1: 472, w: 25, canal: 1, since: 1700, name: 'Prinsengracht' },
    { k: 'ring', c: [52.3770, 4.8990], r: 1250, a0: 245, a1: 475, w: 40, canal: 1, since: 1700, name: 'Singelgracht' },
    { k: 'canal', pts: [[52.3450, 4.9100], [52.3560, 4.9050], [52.3620, 4.9020], [52.3680, 4.8980]], w: 90, since: 1700, name: 'Amstel' },
    { k: 'park', c: [52.3580, 4.8686], rx: 900, ry: 180, rot: 70, since: 1865, name: 'Vondelpark' }] },
  'Venice': { items: [
    { k: 'canal', pts: [[45.4410, 12.3210], [45.4395, 12.3250], [45.4400, 12.3300], [45.4400, 12.3340], [45.4380, 12.3359], [45.4355, 12.3340], [45.4330, 12.3300], [45.4312, 12.3285], [45.4310, 12.3320], [45.4316, 12.3370], [45.4320, 12.3405]], w: 55, since: 1700, name: 'Grand Canal' },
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
    { k: 'wall', pts: [[41.0050, 28.9230], [41.0150, 28.9220], [41.0300, 28.9200], [41.0420, 28.9260], [41.0440, 28.9340]], w: 70, since: 1700, name: 'Theodosian Walls' },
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
    { k: 'wall', pts: [[50.8590, 4.3550], [50.8550, 4.3700], [50.8460, 4.3730], [50.8390, 4.3640], [50.8360, 4.3530], [50.8400, 4.3410], [50.8470, 4.3360], [50.8560, 4.3430], [50.8590, 4.3550]], w: 70, until: 1818, name: 'City walls' },
    { k: 'blvd', pts: [[50.8590, 4.3550], [50.8550, 4.3700], [50.8460, 4.3730], [50.8390, 4.3640], [50.8360, 4.3530], [50.8400, 4.3410], [50.8470, 4.3360], [50.8560, 4.3430], [50.8590, 4.3550]], w: 60, tree: 1, since: 1840, name: 'Small Ring' },
    { k: 'park', c: [50.8467, 4.3524], r: 60, plaza: 1, since: 1700, name: 'Grand-Place' },
    { k: 'park', c: [50.8448, 4.3640], rx: 220, ry: 160, since: 1780, name: 'Parc de Bruxelles' },
    { k: 'blvd', pts: [[50.8360, 4.3530], [50.8280, 4.3610], [50.8200, 4.3700], [50.8120, 4.3750]], w: 45, tree: 1, since: 1864, name: 'Avenue Louise' },
    { k: 'park', c: [50.8100, 4.3780], r: 600, since: 1862, name: 'Bois de la Cambre' },
    { k: 'park', c: [50.8410, 4.3930], rx: 450, ry: 250, since: 1880, name: 'Cinquantenaire' }] },
  'Milan': { items: [
    { k: 'ring', c: [45.4642, 9.1900], r: 1650, w: 80, wall: 1, until: 1880, name: 'Spanish Walls (Bastioni)' },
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
    { k: 'wall', pts: [[55.6740, 12.5640], [55.6800, 12.5660], [55.6860, 12.5730], [55.6890, 12.5820], [55.6910, 12.5900]], w: 80, until: 1856, name: 'City ramparts' },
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
    { k: 'wall', pts: [[46.8070, -71.2190], [46.8110, -71.2160], [46.8150, -71.2110], [46.8160, -71.2060]], w: 60, since: 1745, name: 'Fortifications of Québec' },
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
    { k: 'wall', pts: [[23.1430, -82.3570], [23.1400, -82.3590], [23.1350, -82.3570], [23.1320, -82.3530], [23.1310, -82.3480]], w: 60, until: 1863, name: 'City walls' },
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
    else if (it.k === 'star') { const [cx, cy] = ll(...it.c); for (let i = 0; i < it.n; i++) { const b = (i / it.n * 360 + 15) * R2D; reals.push([[cx + Math.sin(b) * 40, cy + Math.cos(b) * 40], [cx + Math.sin(b) * it.len, cy + Math.cos(b) * it.len]]); } }
    if (it.k === 'park' || it.k === 'lake') { const [cx, cy] = ll(...it.c), rx = it.rx ?? it.r, ry = it.ry ?? it.r, ro = (it.rot || 0) * R2D, pr = [];
      // the metro is squeezed to fit, so landmark parks keep a readable size: at least ~a block across, at most a third of the city
      const [sx, sz] = warp(cx, cy), sc = Math.min(Rc * 0.2 / Math.max(rx, ry), Math.max(fd(Math.hypot(cx, cy)), (it.plaza ? 24 : 34) / Math.min(rx, ry)));
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; pr.push([sx + (ex * Math.cos(ro) + ey * Math.sin(ro)) * sc, sz - (-ex * Math.sin(ro) + ey * Math.cos(ro)) * sc]); }
      res.polys.push({ k: it.k, plaza: !!it.plaza, pts: it.k === 'lake' ? toScene(pr.map(([x, z]) => [cx + (x - sx) / sc, cy - (z - sz) / sc])) : pr, name: it.name }); if (it.k === 'park') res.names.push(it.name); continue; }
    const kind = it.canal ? 'canal' : it.glacis ? 'green' : it.wall ? 'wall' : it.k === 'ring' || it.k === 'star' ? 'blvd' : it.k;
    for (const real of reals) res.lines.push({ k: kind, tree: !!it.tree, pts: toScene(real), w: sw(real, it.w, kind === 'canal' ? 14 : kind === 'green' ? 40 : kind === 'wall' ? 30 : kind === 'blvd' ? 18 : 12), name: it.name });
    res.names.push(it.name); }
  if (P.grid && (P.gridSince == null || y >= P.gridSince)) { const [ax, ay] = ll(P.grid[0], P.grid[1]), [bx, by] = ll(P.grid[2], P.grid[3]); res.theta = Math.atan2(-(by - ay), bx - ax); }
  res.names = [...new Set(res.names)];
  return res;
}
// ---------- painted ground: meadow, ploughland with hedges, woods and dunes round the city; earth or paving under it ----------
function groundMat(params, site, era, Rc) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 1 }, params)), u = m.userData.u = { uNz: { value: makeNoise() }, uUrb: { value: null }, uHasU: { value: 0 }, uS: { value: 1 }, uRc: { value: Rc }, uRb: { value: Rc }, uDry: { value: site.desert ? 1 : 0 }, uCold: { value: site.lat > 58 ? 1 : 0 }, uEraG: { value: era } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uNz, uUrb; uniform float uHasU, uS, uRc, uRb, uDry, uCold, uEraG; varying vec3 vGw; float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vGw.xz; vec4 n1 = texture2D(uNz, p * .00031), n2 = texture2D(uNz, p * .0021 + .3), n3 = texture2D(uNz, p * .019 + .6), n4 = texture2D(uNz, p * .17); float d = length(p), dist = length(cameraPosition - vGw);
  vec3 b = diffuseColor.rgb; b *= .74 + .5 * n1.r; b *= .84 + .32 * n2.g; b *= .88 + .24 * n3.r; b *= .90 + .2 * n4.a;
  float urb = 0., park = 0.; if (uHasU > .5) { vec2 uv = (p + uS) / (2. * uS); if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec4 t = texture2D(uUrb, uv); urb = t.r * (1. - smoothstep(uRc * 1.0, uRc * 1.28, d)); park = t.g; } }
  // fields: strips of differing crops in blocks that turn with the lie of the land
  float country = smoothstep(uRc * 1.02, uRc * 1.25, d + (n2.r - .5) * uRc * .4) * (1. - urb) * (1. - park);
  if (country > .01) { vec2 bl = floor(p / 420. + (n1.rg - .5) * 1.1); float a = gH(bl) * 3.14159; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 q = R * p; float fw = uEraG < 1.5 ? 46. : uEraG < 2.5 ? 70. : 115.; vec2 sz = vec2(fw, fw * (1.4 + gH(bl + 7.))); vec2 f = q / sz, id = floor(f), fr = fract(f); float h = gH(id + bl * 13.), h2 = gH(id * 1.7 + bl);
    vec3 crop = h < .22 ? vec3(.50, .42, .16) : h < .42 ? vec3(.26, .36, .11) : h < .58 ? vec3(.36, .27, .15) : h < .8 ? vec3(.33, .42, .15) : vec3(.56, .49, .24); crop = mix(crop, vec3(.62, .50, .30) * (.8 + .4 * h), uDry * .75); crop = mix(crop, vec3(.24, .33, .17), uCold * .4);
    crop *= .86 + .28 * n3.r; float fur = sin(q.x * (.9 + h2)) * .5 + .5; crop *= 1. - .16 * fur * (1. - smoothstep(300., 1200., dist)); vec2 ed = min(fr, 1. - fr) * sz; float hedge = 1. - smoothstep(1.6, 3.4, min(ed.x, ed.y) + (n4.r - .5) * 2.); crop = mix(crop, mix(vec3(.10, .17, .06), vec3(.42, .34, .20), uDry), hedge * .8);
    float farm = smoothstep(.40, .52, n1.g + (n2.b - .4) * .2) * (1. - .75 * uDry) * (1. - .5 * uCold); b = mix(b, crop, farm * country);
    float wood = smoothstep(.57, .66, n1.r + (n2.g - .5) * .30) * (1. - uDry); vec3 wc = mix(vec3(.055, .125, .045), vec3(.12, .21, .075), smoothstep(.35, .75, n4.g)) * (.75 + .5 * n3.g); b = mix(b, wc, wood * country * .95);
    float dune = sin(p.x * .021 + p.y * .034 + n2.r * 9.) * .5 + .5; b *= mix(1., .86 + .24 * dune, uDry * country); }
  // the outer metropolis beyond the modelled streets: painted roofs, gardens and streets
  float core = 1. - smoothstep(uRb * .94, uRb * 1.06, d); if (urb * (1. - core) > .01) { vec2 bl = floor(p / 520. + (n1.rg - .5) * .7); float a = floor(gH(bl) * 4.) * .39 + .2; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p, sz = vec2(74., 44.), f = q / sz, fr = fract(f); vec2 e2 = min(fr, 1. - fr) * sz; float st = 1. - smoothstep(2.6, 4.2, min(e2.x, e2.y));
    vec2 lt = (fr * sz - 4.) / vec2(13.2, 18.), li = floor(lt), lf = fract(lt); float h = gH(li + floor(f) * 9.1), rf = step(.12, lf.x) * step(lf.x, .84) * step(.14 + .2 * h, lf.y) * step(lf.y, .82); vec3 roof = uDry > .5 ? mix(vec3(.62, .54, .42), vec3(.74, .68, .58), h) : uEraG < 2.5 ? mix(vec3(.30, .13, .09), vec3(.20, .19, .20), step(.6, h)) : mix(vec3(.33, .33, .35), vec3(.42, .24, .18), step(.68, h)); roof *= .75 + .5 * gH(li * 1.3 + bl); roof *= lf.y < .5 ? 1.12 : .82;
    vec3 sub = mix(b * .85, roof, rf); sub = mix(sub, vec3(.09, .15, .06), smoothstep(.60, .70, n4.g) * (1. - rf) * (1. - uDry)); sub = mix(sub, vec3(.23, .23, .235), st * .9); b = mix(b, mix(sub, mix(b * .8, roof, .42), smoothstep(1400., 3600., dist) * .8), urb * (1. - core) * (1. - park)); }
  vec3 earth = uEraG < 1.5 ? vec3(.36, .28, .185) : uEraG < 2.5 ? vec3(.30, .275, .24) : vec3(.27, .275, .27); earth = mix(earth, vec3(.55, .44, .29), uDry * .6); earth *= .72 + .34 * n3.r + .22 * n4.a; float gr = smoothstep(.50, .62, n3.g) * .55 * (1. - uDry); earth = mix(earth, b * .9, gr);
  b = mix(b, earth, urb * core * (1. - park) * .92); diffuseColor.rgb = b; }`); };
  return m; }
// sea and rivers: clear and pale at the edge, deep in the middle, two sets of ripples, foam along the shore
function waterMaterial(site) {
  const m = new THREE.MeshStandardMaterial({ color: site.lat < 30 ? '#1f6d86' : '#235a74', roughness: 0.10, metalness: 0.0, envMapIntensity: 1.15, normalMap: waterNormals(), normalScale: new THREE.Vector2(0.20, 0.20) }), u = m.userData.u = { uNz: { value: makeNoise() }, uSh: { value: null }, uHas: { value: 0 }, uS: { value: 1 }, uT: U.uTime, uWarmW: { value: site.lat < 35 ? 1 : 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNz, uSh; uniform float uHas, uS, uT, uWarmW; varying vec3 vGw;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vGw.xz; vec4 a = texture2D(uNz, p * .0011 + uT * .0004), c = texture2D(uNz, p * .012 - uT * .003); float sh = 0.; if (uHas > .5) { vec2 uv = (p + uS) / (2. * uS); if (uv.x > .005 && uv.x < .995 && uv.y > .005 && uv.y < .995) sh = texture2D(uSh, uv).r; }
  vec3 deep = diffuseColor.rgb * mix(.55, .8, a.r), sha = mix(vec3(.17, .33, .31), vec3(.16, .50, .50), uWarmW); vec3 w = mix(deep, sha, smoothstep(.10, .52, sh) * .62); w *= .9 + .2 * c.r;
  float fo = smoothstep(.43, .53, sh + .06 * sin(uT * .7 + a.g * 20.) + (c.g - .5) * .16); w = mix(w, vec3(.82, .88, .88), fo * .38); diffuseColor.rgb = w; }`)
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
function geoSetup(c, y, Rc, popK, site, era, grass, waterMat, extra = {}) {
  const geo = GEO[c.n], popRef = Math.max(1, c.p[7]);
  const out = { theta: null };
  if (!geo) { // fallback: synthetic site
    const wob = a => 1 + 0.16 * Math.sin(a * 3) + 0.1 * Math.sin(a * 5 + 1.3);
    out.isWater = () => false; out.inUrban = (x, z) => Math.hypot(x, z) < Rc * wob(Math.atan2(z, x)); out.k = 1; out.S = 6000;
    const g = new THREE.Mesh(new THREE.CircleGeometry(12000, 48), groundMat({ color: grass }, site, era, Rc)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; root.add(g); site.water = null; site.river = null; return out;
  }
  const RrealY = Math.max(700, geo.R * Math.min(1.6, Math.max(0.035, Math.sqrt(Math.max(popK, 1) / popRef))));
  // Then & Now: the earlier photo borrows the later year's projection, so coast and rivers line up; the city itself keeps its own size
  const Rreal = LOCK ? LOCK.Rreal : RrealY, RcW = LOCK ? LOCK.Rc : Rc;
  // fisheye mapping: near true scale at the centre, the outer metro compressed so the whole city fits
  const r0 = Rreal * 0.1, LN = Math.log(1 + Rreal / r0), f = r => RcW * Math.log(1 + r / r0) / LN, fd = r => RcW / (LN * (r0 + r));
  const warp = (xr, yr) => { const rr = Math.hypot(xr, yr); if (rr < 1e-6) return [0, 0]; const q = f(rr) / rr; return [xr * q, -yr * q]; };
  const S = Math.min(9000, Math.max(RcW * 3, f(geo.W))), N = 2048;
  if (LOCK) Rc = Math.max(40, f(RrealY)); out.RcEff = Rc; // this year's city, measured in the borrowed projection
  out.k = fd(0); out.S = S; out.Rreal = Rreal; out.warp = warp; out.scaleAt = rr => fd(rr);
  const P = (xr, yr) => { const [x, z] = warp(xr, yr); return [(x + S) / (2 * S) * N, (z + S) / (2 * S) * N]; };
  const ll = (la, lo) => [(lo - (geo.lon ?? lo)) * Math.cos((geo.lat ?? la) * Math.PI / 180) * 111320, (la - (geo.lat ?? la)) * 110540]; out.ll = (la, lo) => warp(...ll(la, lo));
  let plan = planShapes(c.n, y, warp, fd, ll, Rc);
  if (extra.boulevards) { plan = plan || { lines: [], polys: [], names: [] }; const ring = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; ring.push([Math.cos(a) * Rc * 0.42, Math.sin(a) * Rc * 0.42]); }
    plan.lines.push({ k: 'blvd', tree: true, pts: ring, w: 22, name: 'Your Grand Boulevards' }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; plan.lines.push({ k: 'blvd', tree: true, pts: [[Math.cos(a) * Rc * 0.1, Math.sin(a) * Rc * 0.1], [Math.cos(a) * Rc * 0.92, Math.sin(a) * Rc * 0.92]], w: 20 }); } }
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
  if (geo.coastal) { g.fillStyle = '#fff'; for (const poly of geo.land) { g.beginPath(); for (const ring of poly) path(g, ring); g.fill('evenodd'); } }
  if (geo.coastal) { // beyond the data window: carry each direction's land/sea outwards so the horizon isn't a fake sea
    const fW = f(geo.W) * 0.97, im = g.getImageData(0, 0, N, N).data, cxp = N / 2, rpx = fW / (2 * S) * N;
    if (rpx < N * 0.7) for (let i = 0; i < 360; i++) { const a0 = i / 360 * 6.2832, a1 = (i + 1.3) / 360 * 6.2832, px = Math.round(cxp + Math.cos(a0) * rpx), py = Math.round(cxp + Math.sin(a0) * rpx);
      const land = px >= 0 && py >= 0 && px < N && py < N ? im[(py * N + px) * 4] > 128 : false; g.fillStyle = land ? '#fff' : '#000';
      g.beginPath(); g.moveTo(cxp + Math.cos(a0) * rpx, cxp + Math.sin(a0) * rpx); g.lineTo(cxp + Math.cos(a0) * N * 2, cxp + Math.sin(a0) * N * 2); g.lineTo(cxp + Math.cos(a1) * N * 2, cxp + Math.sin(a1) * N * 2); g.lineTo(cxp + Math.cos(a1) * rpx, cxp + Math.sin(a1) * rpx); g.closePath(); g.fill(); } }
  g.fillStyle = '#000'; for (const poly of geo.lakes) { g.beginPath(); for (const ring of poly) path(g, ring); g.fill('evenodd'); }
  const rivers = [];
  g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round';
  for (const rv of geo.rivers) { const sw = rv[0], rank = rv[1], realW = 70 + sw * 320; let rmin = 1e12; for (let i = 2; i < rv.length; i += 2) rmin = Math.min(rmin, Math.hypot(rv[i], rv[i + 1]));
    const sceneW = Math.max(realW * fd(rmin), 16 + Math.max(0, 9 - rank) * 3.2);
    g.lineWidth = Math.max(1.6, sceneW / (2 * S) * N); g.beginPath(); for (let i = 2; i < rv.length; i += 2) { const [px, py] = P(rv[i], rv[i + 1]); i > 2 ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    const pts = []; for (let i = 2; i < rv.length; i += 2) { const a = rv[i], b = rv[i + 1], c2 = i + 2 < rv.length ? [rv[i + 2], rv[i + 3]] : null; pts.push(warp(a, b)); if (c2) for (let t = 1; t < 4; t++) pts.push(warp(a + (c2[0] - a) * t / 4, b + (c2[1] - b) * t / 4)); }
    rivers.push({ pts, w: sceneW, rank }); }
  if (plan) { g.fillStyle = g.strokeStyle = '#000'; for (const p of plan.polys) if (p.k === 'lake') fillScene(g, N, p.pts); for (const l of plan.lines) if (l.k === 'canal') { strokeScene(g, N, l.pts, l.w); rivers.push({ pts: l.pts, w: l.w, rank: 9, canal: true }); } }
  const mask = g.getImageData(0, 0, N, N).data;
  const at = (x, z) => { const px = Math.floor((x + S) / (2 * S) * N), py = Math.floor((z + S) / (2 * S) * N); if (px < 0 || py < 0 || px >= N || py >= N) return -1; return mask[(py * N + px) * 4]; };
  out.isWater = (x, z) => { const v = at(x, z); return v < 0 ? !!geo.coastal && false : v < 128; };
  // --- ground: a coloured map texture (grass, shores) with the water cut out ---
  const cm = document.createElement('canvas'); cm.width = cm.height = N; const h = cm.getContext('2d');
  h.fillStyle = grass; h.fillRect(0, 0, N, N);
  for (let i = 0; i < 2400; i++) { h.fillStyle = `rgba(${i % 2 ? '255,255,230' : '20,40,10'},0.035)`; const rr = 8 + (i * 37 % 60); h.beginPath(); h.arc((i * 7919) % N, (i * 104729) % N, rr, 0, 7); h.fill(); }
  h.strokeStyle = era >= 2 ? '#9a968c' : '#cdbb92'; h.lineWidth = Math.max(2, 6 / (2 * S) * N * 2);
  if (geo.coastal) for (const poly of geo.land) { h.beginPath(); for (const ring of poly) path(h, ring); h.stroke(); }
  for (const poly of geo.lakes) { h.beginPath(); for (const ring of poly) path(h, ring); h.stroke(); }
  // real parks, squares, green belts and boulevards from the city plan
  const pk = document.createElement('canvas'); pk.width = pk.height = 1024; const pg = pk.getContext('2d'); pg.fillStyle = '#000'; pg.fillRect(0, 0, 1024, 1024); pg.lineCap = pg.lineJoin = 'round';
  out.parkTrees = []; const prng = rng(seedOf(c.n) + 77);
  if (plan) {
    for (const p of plan.polys) if (p.k === 'park') { h.fillStyle = p.plaza ? (era >= 2 ? '#cbc3b1' : '#bfae8a') : '#3d6e31'; fillScene(h, N, p.pts); pg.fillStyle = p.plaza ? '#808080' : '#fff'; fillScene(pg, 1024, p.pts);
      if (!p.plaza) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        const n = Math.min(1600, Math.round((x1 - x0) * (z1 - z0) / 260)); for (let i = 0; i < n; i++) { const x = x0 + prng() * (x1 - x0), z = z0 + prng() * (z1 - z0); out.parkTrees.push([x, z, 0.8 + prng() * 0.9, 1]); } } }
    for (const l of plan.lines) if (l.k === 'green') { h.strokeStyle = '#3d6e31'; h.lineCap = 'round'; strokeScene(h, N, l.pts, l.w); pg.strokeStyle = '#fff'; strokeScene(pg, 1024, l.pts, l.w);
      for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t < L; t += 14) { const nx = -(bz - az) / L, nz = (bx - ax) / L, o = (prng() - 0.5) * l.w * 0.9; out.parkTrees.push([ax + (bx - ax) * t / L + nx * o, az + (bz - az) * t / L + nz * o, 0.8 + prng() * 0.7, 1]); } } }
  }
  const pkd = pg.getImageData(0, 0, 1024, 1024).data;
  out.inPark = (x, z) => { const px = Math.floor((x + S) / (2 * S) * 1024), py = Math.floor((z + S) / (2 * S) * 1024); if (px < 0 || py < 0 || px >= 1024 || py >= 1024) return 0; const v = pkd[(py * 1024 + px) * 4]; return v > 200 ? 1 : v > 60 ? 2 : 0; };
  out.parkTrees = out.parkTrees.filter(([x, z]) => out.inPark(x, z) === 1);
  const tex = new THREE.CanvasTexture(cm); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const alpha = new THREE.CanvasTexture(cv);
  const landMesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), groundMat({ map: tex, alphaMap: alpha, alphaTest: 0.5 }, site, era, Rc));
  landMesh.rotation.x = -Math.PI / 2; landMesh.position.y = 0.0; landMesh.receiveShadow = true; root.add(landMesh);
  const wq = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), waterMat); wq.rotation.x = -Math.PI / 2; wq.position.y = -0.25; wq.receiveShadow = true; root.add(wq);
  const outer = new THREE.Mesh(new THREE.RingGeometry(S * 0.999, 30000, 64, 1), geo.coastal && (() => { let w = 0; for (let i = 0; i < N; i += 16) for (const [px, py] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) if (mask[(py * N + px) * 4] < 128) w++; return w > N / 16 * 2; })() ? waterMat : groundMat({ color: grass }, site, era, Rc));
  outer.rotation.x = -Math.PI / 2; outer.rotation.z = Math.PI / 4; outer.position.y = -0.3; root.add(outer);
  // --- the real built-up footprint, scaled to the city of this year ---
  const s = RrealY / geo.R, U = 1024, cu = document.createElement('canvas'); cu.width = cu.height = U; const u = cu.getContext('2d');
  const PU = (xr, yr) => { const [x, z] = warp(xr * s, yr * s); return [(x + S) / (2 * S) * U, (z + S) / (2 * S) * U]; };
  u.fillStyle = '#000'; u.fillRect(0, 0, U, U); u.fillStyle = '#fff';
  if (geo.urban.length) for (const poly of geo.urban) { u.beginPath(); for (const ring of poly) { for (let i = 0; i < ring.length; i += 2) { const [px, py] = PU(ring[i], ring[i + 1]); i ? u.lineTo(px, py) : u.moveTo(px, py); } u.closePath(); } u.fill('evenodd'); }
  else { u.beginPath(); u.arc(U / 2, U / 2, Rc / (2 * S) * U, 0, 7); u.fill(); }
  u.beginPath(); u.arc(U / 2, U / 2, Rc * 0.32 / (2 * S) * U, 0, 7); u.fill(); // the historic core is always there
  const um = u.getImageData(0, 0, U, U).data;
  { // the same footprint and the parks, softened, tell the ground where the town is; the coast, softened, tells the water where the shallows are
    const mk = document.createElement('canvas'); mk.width = mk.height = 1024; const q = mk.getContext('2d'), im = q.createImageData(1024, 1024), R2 = Rc * 1.9; for (let i = 0; i < 1024 * 1024; i++) { const x = (i % 1024 + .5) / 1024 * 2 * S - S, z = ((i >> 10) + .5) / 1024 * 2 * S - S; im.data[i * 4] = um[i * 4] > 128 && Math.hypot(x, z) < R2 ? 255 : 0; im.data[i * 4 + 1] = pkd[i * 4] > 200 ? 255 : 0; im.data[i * 4 + 3] = 255; } q.putImageData(im, 0, 0);
    const soft = (src, px, size) => { const o = document.createElement('canvas'); o.width = o.height = size; const w = o.getContext('2d'); w.filter = `blur(${px}px)`; w.drawImage(src, 0, 0, size, size); const t = new THREE.CanvasTexture(o); t.flipY = false; return t; };
    out.landMat = landMesh.material; const mu = landMesh.material.userData.u; mu.uUrb.value = soft(mk, 1.5, 1024); mu.uHasU.value = 1; mu.uS.value = S; mu.uRc.value = Rc; const wu = waterMat.userData.u; if (wu) { wu.uSh.value = soft(cv, Math.max(1, 9 / (2 * S) * 1024), 1024); wu.uHas.value = 1; wu.uS.value = S; } }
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
  if (plan) { hm.strokeStyle = '#fff'; for (const l of plan.lines) if (l.k === 'blvd' || l.k === 'road' || l.k === 'wall') strokeScene(hm, 1024, l.pts, l.w + 8); }
  const hmd = hm.getImageData(0, 0, 1024, 1024).data;
  out.onMotorway = (x, z) => { const px = Math.floor((x + S) / (2 * S) * 1024), py = Math.floor((z + S) / (2 * S) * 1024); return px >= 0 && py >= 0 && px < 1024 && py < 1024 && hmd[(py * 1024 + px) * 4] > 100; };
  const ribbons = [], col = era >= 2 ? '#6d6a63' : '#b59f77';
  for (const rd of (era >= 3 && y >= 1955 ? motor : out.roads.filter(r => !r.exp && r.rank <= 4 && r.pts.some(([x, z]) => Math.hypot(x, z) < Rc * 2.2)))) { const w = rd.exp && era >= 3 ? 22 : era >= 2 ? 8 : 6; ribbons.push(ribbon(rd.pts, w, rd.exp && era >= 3 ? 0.9 : 0.16, era >= 3 && rd.exp ? '#44464b' : col)); }
  const extraG = [];
  if (plan) for (const l of plan.lines) {
    if (l.k === 'blvd' || l.k === 'road') { ribbons.push(ribbon(l.pts, l.w, 0.22, era >= 3 ? '#4a4b4f' : era === 2 ? '#77736a' : '#b8a67f'));
      if (l.tree || l.k === 'blvd') for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
        if (l.tree) for (let t = 0; t < L; t += 11) for (const sd of [-1, 1]) out.parkTrees.push([ax + (bx - ax) * t / L + nx * sd * (l.w / 2 - 2), az + (bz - az) * t / L + nz * sd * (l.w / 2 - 2), 0.75, 1]);
        if (l.w > 30) extraG.push(ribbon([[ax, az], [bx, bz]], 3, 0.32, era >= 2 ? '#d8d3c6' : '#a89870')); } }
    if (l.k === 'wall' && /Berlin Wall/.test(l.name || '')) { ribbons.push(ribbon(l.pts, l.w, 0.24, '#c9c6bd')); for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, a = Math.atan2(bz - az, bx - ax), nx = -(bz - az) / L, nz = (bx - ax) / L;
        for (const o of [-l.w * 0.35, l.w * 0.35]) extraG.push(box(L + 1, 3.6, 0.6, '#e4e1d8', 0, 0, 0).rotateY(-a).translate((ax + bx) / 2 + nx * o, 0, (az + bz) / 2 + nz * o));
        for (let t = 0; t < L; t += 160) extraG.push(box(4, 11, 4, '#d6d2c6', ax + (bx - ax) * t / L, 0, az + (bz - az) * t / L)); }
      built.notes.push('The Berlin Wall and its death strip (1961–1989)'); }
    else if (l.k === 'wall') { // older masonry walls and ramparts: an earth glacis, a stone curtain wall and towers
      const stone = '#b9a888', ww = Math.min(14, Math.max(6, l.w * 0.22));
      ribbons.push(ribbon(l.pts, l.w, 0.2, '#8f9a6a'));
      for (let i = 0; i + 1 < l.pts.length; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, a = Math.atan2(bz - az, bx - ax);
        extraG.push(box(L + ww * 0.6, 9, ww, stone, 0, 0, 0).rotateY(-a).translate((ax + bx) / 2, 0, (az + bz) / 2));
        for (let t = 0; t < L; t += 110) extraG.push(box(ww * 1.8, 14, ww * 1.8, '#a8977a', ax + (bx - ax) * t / L, 0, az + (bz - az) * t / L)); }
      built.notes.push(`${l.name}: the old fortifications, on their real line`); } }
  ribbons.push(...extraG);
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
  systems = []; pick = []; emitters = [];
  if (root) { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); scene.remove(root); }
  root = new THREE.Group(); scene.add(root);
}
function build(c, y) {
  clearScene();
  const r = rng(seedOf(c.n) + 1), rs = rng(seedOf(c.n)); // stable across years so the city grows in place
  const popK = cityPop(c, y), era = eraOf(y), site = siteOf(c), M = materials();
  const fp = c.d.filter(d => d[1] <= y).map(d => d[0]); const ds = new Set(fp);
  const firstY = (() => { for (let yy = 1700; yy <= 2060; yy += 5) if (cityPop(c, yy) >= 1) return yy; return null; })();
  built = { c, y, popK, era, site, ds, notes: [], firstY, landmarks: [] };
  // ----- your city: in a campaign, the player's own research and civics shape their cities (ahead of or behind history) -----
  const PZ = (() => { try { if (typeof mode === 'undefined' || mode !== 'campaign' || !state || Math.abs(y - state.year) > 4) return null; if (!playerCities(state.year).includes(c)) return null; return { techs: state.techs, civics: state.civics, nat: state.nat }; } catch (e) { return null; } })();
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
  const solarOn = (T('solar', 2012) && y >= 1960) || !!WK.solar;
  U.uSett.value = era <= 2 ? 1 : 0; U.uLight.value = T('electricity', 1882) ? 1.15 : y >= 1810 ? 0.8 : 0.55; U.uShop.value = era === 0 ? 0.45 : era === 1 ? 0.8 : 1;
  // ----- real geography (Natural Earth 10m around this city), scaled to the simulated city -----
  let Rc = popK > 0 ? 70 + 60 * Math.pow(popK, 0.28) : 60;
  built.Rc = Rc;
  const grass = site.desert ? '#c9b48a' : site.lat > 58 ? '#5a7350' : site.lat < 24 ? '#5d8a4a' : site.reg === 'med' || site.reg === 'islam' ? '#9a9a63' : '#6f8f4f';
  const waterMat = waterMaterial(site);
  const nRoot = root.children.length;
  let G0 = geoSetup(c, y, Rc, popK, site, era, grass, waterMat, WK);
  if (LOCK && G0.RcEff) { Rc = G0.RcEff; built.Rc = Rc; }
  { // harbour and island cities lose much of their disc to water: give them more room so the land part is as big as it should be
    let land = 0, tot = 0; for (let a = 0; a < 48; a++) for (let rr = 0.15; rr < 1; rr += 0.12) { tot++; if (!G0.isWater(Math.cos(a / 48 * 6.283) * Rc * rr, Math.sin(a / 48 * 6.283) * Rc * rr)) land++; }
    const lf = land / tot; if (lf < 0.8 && popK > 30 && !LOCK) { while (root.children.length > nRoot) root.remove(root.children[root.children.length - 1]); built.notes.length = 0; Rc = Rc / Math.sqrt(Math.max(0.42, lf)); built.Rc = Rc; G0 = geoSetup(c, y, Rc, popK, site, era, grass, waterMat, WK); } }
  built.G0 = G0;
  const isWater = G0.isWater; built.isWater = isWater; built.geo = G0;
  const thetaGrid = G0.theta != null ? G0.theta : (rs() - 0.5) * 0.6 + (site.water ? Math.atan2(site.water.z, site.water.x) : 0);
  // mountains on the horizon
  if (site.mtn) { root.add(horizonRange(site, seedOf(c.n) + 3)); built.notes.push(`Mountains on the horizon (about ${Math.round(site.mtn.e / 100) * 100} m nearby)`); }
  if (popK < 1) { built.notes.push(firstY ? `Not founded yet — the city appears in the data from about ${firstY}.` : 'No settlement here.'); scatterNature(r, 0, site, isWater); return; }

  // ----- street grid -----
  const B = [34, 42, 52, 64, 64][era], road = [6, 8, 11, 15, 15][era], ct = Math.cos(thetaGrid), st = Math.sin(thetaGrid);
  const toW = (u, v) => [u * ct - v * st, u * st + v * ct];
  built.toW = toW; built.B = B; built.theta = thetaGrid;
  const inside = (x, z) => G0.inUrban(x, z) && !isWater(x, z);
  const reserved = [];
  const reserve = (x, z, rad) => reserved.push([x, z, rad]);
  const isRes = (x, z, pad = 0) => reserved.some(([a, b, rr]) => Math.hypot(x - a, z - b) < rr + pad);
  // district slots
  const landSpot = (rmin, rmax, avoidWater = true, nearWater = false, tries = 80) => {
    for (let k = 0; k < tries; k++) { const a = r() * Math.PI * 2, d = Rc * lerp(rmin, rmax, r()), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (isWater(x, z)) continue; if (nearWater && !isWater(x + (site.water ? site.water.x : -st) * 70, z + (site.water ? site.water.z : ct) * 70) && !isWater(x - (site.water ? 0 : -st) * 70, z - (site.water ? 0 : ct) * 70)) continue;
      if (isRes(x, z, 30)) continue; return [x, z]; }
    return null;
  };
  // ----- landmarks for districts -----
  const L = landmarkKit(era, site, c, y, r), lmScale = Math.max(0.85, Math.min(1.4, 0.85 + 0.14 * Math.log10(popK / 50 + 1)));
  const DIST = [
    ['GOV', 0.05, 0.22, 60], ['FAITH', 0.08, 0.3, 45], ['CULTURE', 0.1, 0.35, 45], ['CAMPUS', 0.25, 0.55, 75], ['FINANCE', 0, 0, 0],
    ['PORT', 0.3, 0.9, 0], ['INDUSTRY', 0.55, 0.95, 85], ['MOTOR', 0.6, 1.0, 110], ['RAIL', 0.3, 0.6, 70], ['ENERGY', 0.85, 1.2, 100],
    ['AERO', 1.45, 1.7, 0], ['MIL', 0.7, 1.0, 70], ['ENT', 0.45, 0.8, 80], ['MEDIA', 0.35, 0.7, 30], ['PHARMA', 0.55, 0.9, 60], ['TECH', 0.65, 1.0, 90], ['MINING', 1.1, 1.4, 70]];
  for (const [k, a, b, rad] of DIST) {
    if (!ds.has(k) || k === 'FINANCE') continue;
    if (k === 'PORT') { if (site.water || site.river || (built.geo.rivers || []).length) L.port(root, Rc, built, systems, reserve, isWater, r); continue; }
    if (k === 'AERO') { if (T('flight', 1915) || WK.airport) L.airport(root, Rc, built, systems, reserve, isWater, r); continue; }
    const spot = landSpot(a, b) || landSpot(a, b * 1.6);
    if (!spot) continue; reserve(spot[0], spot[1], rad * lmScale);
    const g = L[k] ? L[k](spot[0], spot[1]) : null; if (g) { if (!['ENERGY', 'MINING', 'MOTOR', 'INDUSTRY'].includes(k)) g.scale.setScalar(lmScale); root.add(g); built.landmarks.push({ k, x: spot[0], z: spot[1], obj: g }); }
  }
  // generic landmarks every city has: a church / mosque near the centre, a market square
  if (!ds.has('FAITH') && popK > 5) { const s = landSpot(0.05, 0.25); if (s) { reserve(s[0], s[1], 35); const g = L.FAITH(s[0], s[1], 0.7); root.add(g); built.landmarks.push({ k: 'FAITH_LOCAL', x: s[0], z: s[1], obj: g }); } }
  if (!ds.has('GOV') && popK > 40) { const s = landSpot(0.02, 0.2); if (s) { reserve(s[0], s[1], 45); const g = L.hall(s[0], s[1]); root.add(g); built.landmarks.push({ k: 'HALL', x: s[0], z: s[1], obj: g }); } }
  for (const [qx, qz, qr] of reserved) if (Math.hypot(qx, qz) < Rc * 0.6 && qr < 90) { const sq = new THREE.Mesh(new THREE.BoxGeometry(qr * 1.9, 0.5, qr * 1.9), new THREE.MeshStandardMaterial({ color: era >= 2 ? '#bdb7ab' : '#b3a487', roughness: 1 })); sq.position.set(qx, 0.2, qz); sq.rotation.y = -thetaGrid; sq.receiveShadow = true; root.add(sq); }
  // parish churches / mosques punctuate the skyline, most of all before the age of towers
  const nLocal = Math.min(era <= 2 ? 16 : 8, Math.floor(popK / (era <= 2 ? 90 : 350)));
  for (let k = 0; k < nLocal; k++) { const s = landSpot(0.12, 0.85); if (!s) break; reserve(s[0], s[1], 20); root.add(L.FAITH(s[0], s[1], 0.42 + r() * 0.2)); }
  if (nLocal > 2) built.notes.push(site.faith === 'islam' ? 'Neighbourhood mosques and minarets' : site.faith === 'ortho' ? 'Onion-domed parish churches' : site.faith === 'east' ? 'Neighbourhood temples and pagodas' : site.faith === 'south' ? 'Neighbourhood temples' : 'Parish church spires');
  built.haze = (era === 1 || era === 2) && (ds.has('INDUSTRY') || ds.has('ENERGY')) && site.reg !== 'med';
  if ((era === 0 || y < 1815) && popK > 30 && !site.water && site.reg !== 'na' && site.reg !== 'latam') { L.walls(root, Rc * 0.9, inside, isWater); built.notes.push('City walls and gates (pre-industrial fortifications)'); }
  // wonders in this city
  for (const w0 of WONDERS) { const own = wonderOwner(w0, y); if (!own || (w0.until && y >= w0.until)) continue; const mv = (w0.site || []).filter(m => y >= m[0]).pop(), w = mv ? { ...w0, lat: mv[1], lon: mv[2] } : w0; const [wx, wy] = wonderXY(w); const dkm = Math.hypot(wx - c.x, wy - c.y); if (dkm > R * 1.9) continue;
    let s = null, ry = 0, island = false;
    { const [dx, dz] = G0.ll ? G0.ll(w.lat, w.lon) : [Rc * 0.3, 0]; // real offset from the centre
      if (Math.hypot(dx, dz) < Rc * 2.2) { s = [dx, dz]; if (isWater(dx, dz)) { if (w.id === 'liberty') island = true; else if (!['brooklyn', 'golden_gate', 'chunnel', 'ponte25', 'bosphorus', 'oresund', 'maria_pia', 'afsluitdijk', 'delta_works', 'harbourbridge'].includes(w.id)) { let ok = null; for (let rr = 10; rr < 300 && !ok; rr += 10) for (let a2 = 0; a2 < 12 && !ok; a2++) { const qx = dx + Math.cos(a2 * 0.52) * rr, qz = dz + Math.sin(a2 * 0.52) * rr; if (!isWater(qx, qz)) ok = [qx, qz]; } s = ok || s; } } } }
    if (['brooklyn', 'golden_gate', 'ponte25', 'bosphorus', 'oresund', 'maria_pia'].includes(w.id) && s) { const ri = built.riverInfo; ry = ri ? Math.atan2(-ri.ca, -ri.sa) : site.water ? Math.atan2(-site.water.z, site.water.x) : 0; }
    if (!s) s = landSpot(0.1, 0.55) || [Rc * 0.3, 0];
    reserve(s[0], s[1], ['eiffel', 'empire_state', 'stpauls', 'schonbrunn', 'peterhof', 'crystal_palace', 'un_hq', 'cern', 'lhc', 'hoover', 'apollo', 'british_museum', 'brandenburg', 'capitol', 'winter_palace', 'royal_palace_madrid', 'dolmabahce', 'vienna_opera', 'bellas_artes', 'mexico_cathedral', 'cologne', 'cn_tower', 'guggenheim', 'amalienborg', 'galleria', 'mole', 'vittoriano', 'todaiji', 'chehelsotoun', 'yuanmingyuan', 'grandpalace', 'muhammadali', 'teatrocolon', 'harbourbridge', 'operahouse', 'aswan', 'itaipu', 'threegorges'].includes(w.id) ? 60 : w.id === 'hwaseong' ? 100 : 24); const g = L.wonder(w, s[0], s[1]); if (!g) continue; g.rotation.y = ry;
    if (island) g.add(new THREE.Mesh(new THREE.CylinderGeometry(34, 38, 3, 24), new THREE.MeshStandardMaterial({ color: '#7a8a5a' })));
    root.add(g); built.landmarks.push({ k: 'WONDER', w, x: s[0], z: s[1], obj: g }); }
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
  if (hasRail) L.railway(root, Rc, built, systems, isWater, reserve, railTo);
  if (hasRail && ['USA', 'CAN', 'MEX'].includes(c.c) && y >= 1940) built.notes = built.notes.map(n => n.replace(/^Electric trains/, 'Diesel trains')); // North American railways went diesel, not electric

  // ----- blocks & buildings -----
  const isNA = site.reg === 'na', growth = cityPop(c, y) / Math.max(0.1, cityPop(c, y - 10));
  const finance = ds.has('FINANCE');
  // how tall can it get? (real-world pattern: North American downtowns early; Europe kept historic cores low, towers in business districts)
  const towerCap = (() => {
    if (era <= 1) return 4;
    if (era === 2) return isNA && popK > 600 && y > 1890 ? Math.min(102, 16 + (y - 1890) * 2.2 * Math.min(1, popK / 5000)) : 9;
    const base = isNA ? 32 + 30 * Math.log10(popK / 500 + 1) : finance && y >= 1965 ? 22 + 24 * Math.log10(popK / 800 + 1) : (y >= 1990 && popK > 3000 ? 24 : 14);
    return Math.min(era === 4 ? 150 : 115, base * (era === 4 ? 1.3 : 1));
  })();
  let towerN = era >= 2 ? Math.round(Math.pow(Math.max(0, popK - 200) / 1000, 0.75) * (isNA ? (finance ? 14 : 6) : finance ? 8 : 3) * (era === 2 ? (isNA ? 0.6 : 0) : 1)) : 0;
  if (WK.skyline || WK.arcology) towerN = Math.max(Math.round(towerN * 2.2), era >= 2 ? 10 : 0);
  arcoOn = !!WK.arcology;
  const lists = { neon: [], old: [], adobe: [], brick: [], stone: [], glass: [], roof: [], mansard: [], plate: [], street: [], park: [], tank: [], deco: [] };
  const ottoman = site.reg === 'islam' && site.lat >= 36.5;
  const walls = ottoman && era <= 2 ? ['#b98a5e', '#a8794f', '#d9b98c', '#8e5a3a', '#e2cfa8', '#c9a27e'] : PAL.wall[site.reg][era], roofs = ottoman ? PAL.roof.med : PAL.roof[site.reg], flatRoofs = (site.reg === 'islam' && site.lat < 36.5) || (site.reg === 'latam' && era <= 2);
  const mansardCity = ['FRA', 'BEL'].includes(c.c) && era >= 1;
  const rail = built.rail;
  const onRail = (x, z) => rail && Math.abs((x - rail.px) * -rail.sa + (z - rail.pz) * rail.ca) < B * 0.55;
  const N = Math.ceil(Rc * 1.25 / B), blocks = [];
  const SR = STREETS[c.n] && G0.warp ? realLayout(STREETS[c.n], G0, B, road) : null;
  const gridN = (() => { let n = 0; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const [x, z] = toW(i * B, j * B); if (inside(x, z)) n++; } return n; })();
  let realOK = false;
  if (SR) {
    SR.forEach((q, k) => {
      const tower = q.hmax >= 60 && y >= 1995;
      if (tower && isWater(q.x, q.z)) { // the drawn river is wider than life: a real tower on its bank is nudged back onto land
        let ok = null; for (let rr = 6; rr <= 48 && !ok; rr += 6) for (let a = 0; a < 12 && !ok; a++) { const tx = q.x + Math.cos(a * 0.5236) * rr, tz = q.z + Math.sin(a * 0.5236) * rr; if (!isWater(tx, tz) && G0.inUrban(tx, tz)) ok = [tx, tz]; }
        if (!ok) return; q.x = ok[0]; q.z = ok[1]; q.w = Math.min(q.w, 14); q.h = Math.min(q.h, 14); }
      if (!inside(q.x, q.z) || isRes(q.x, q.z, Math.min(q.w, q.h) * 0.3) || (!tower && (onRail(q.x, q.z) || (G0.onMotorway && G0.onMotorway(q.x, q.z))))) return;
      const qc = Math.cos(q.rot), qs = Math.sin(q.rot);
      if (!tower && ![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b2]) => !isWater(q.x + (a * q.w * qc - b2 * q.h * qs) * 0.45, q.z + (a * q.w * qs + b2 * q.h * qc) * 0.45))) return;
      const d = Math.hypot(q.x, q.z) / Rc; blocks.push({ i: k, j: 99999, x: q.x, z: q.z, d, core: Math.exp(-d * d / 0.16), real: q }); });
    // real blocks must cover the city about as well as the generated grid would; where the map has gaps (e.g. lanes tagged only as footpaths) fall back
    const area = blocks.reduce((t, b) => t + b.real.w * b.real.h, 0); realOK = area >= gridN * B * B * 0.1;
    built.realCover = +(area / Math.max(1, gridN * B * B)).toFixed(2);
    if (realOK) built.notes.push(`Streets and blocks from today's real street plan (OpenStreetMap), trimmed to the city's ${y} size`); else blocks.length = 0;
  }
  built.realStreets = realOK;
  if (!realOK)
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const [x, z] = toW(i * B, j * B); if (!inside(x, z)) continue; if (isRes(x, z, B * 0.4) || onRail(x, z) || (G0.onMotorway && G0.onMotorway(x, z))) continue;
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => !isWater(...toW(i * B + a * B * 0.45, j * B + b * B * 0.45)));
    if (!corner) continue;
    const d = Math.hypot(x, z) / Rc; blocks.push({ i, j, x, z, d, core: Math.exp(-d * d / 0.16) });
  }
  blocks.sort((a, b) => a.d - b.d); built.blocks = blocks;
  // where do the towers go? NA: downtown core. Elsewhere: an off-centre business district (La Défense / Canary Wharf pattern)
  let towerBlocks;
  if (isNA || site.reg === 'latam') towerBlocks = blocks.filter(b => b.d < 0.55).slice(0, towerN);
  else { const a0 = rs() * Math.PI * 2, cx = Math.cos(a0) * Rc * 0.55, cz = Math.sin(a0) * Rc * 0.55; towerBlocks = blocks.filter(b => b.d > 0.3).sort((p, q) => Math.hypot(p.x - cx, p.z - cz) - Math.hypot(q.x - cx, q.z - cz)).slice(0, towerN); }
  // today's real skyline: towers where the tallest real buildings stand, at their real height (from 1995; earlier years and your own research keep the generated skyline)
  const useRealH = realOK && y >= 1995 && towerCap > 9 && (STREETS[c.n].h || []).length >= 200;
  if (useRealH) { const wonderAt = built.landmarks.filter(l => l.k === 'WONDER'), tall = blocks.filter(b => b.real.hmax >= 90 && !(b.real.hyear > y) && !wonderAt.some(l => Math.hypot(l.x - b.x, l.z - b.z) < 90)) /* skip where a wonder already stands (Eiffel Tower, Empire State) */.sort((p, q) => q.real.hmax - p.real.hmax).slice(0, 180); if (tall.length >= 3) { towerBlocks = tall; built.realSkyline = tall.length; } }
  const realTowerKeys = new Set(built.realSkyline ? towerBlocks.map(b => b.i + ',' + b.j) : []);
  // before 1995: real towers whose completion year is recorded rise in that year, among the generated ones
  if (!built.realSkyline && realOK && y >= 1885 && towerCap > 9) {
    const wonderAt = built.landmarks.filter(l => l.k === 'WONDER'), dated = blocks.filter(b => b.real.hmax >= 90 && b.real.hyear && b.real.hyear <= y && !wonderAt.some(l => Math.hypot(l.x - b.x, l.z - b.z) < 90));
    if (dated.length) { const keys = new Set(dated.map(b => b.i + ',' + b.j)); towerBlocks = dated.concat(towerBlocks.filter(b => !keys.has(b.i + ',' + b.j)).slice(0, Math.max(0, towerBlocks.length - dated.length))); dated.forEach(b => realTowerKeys.add(b.i + ',' + b.j)); built.datedTowers = dated.length; }
  }
  const towerRank = new Map(towerBlocks.map((b, k) => [b.i + ',' + b.j, k]));
  const parkBig = popK > 1500 && era >= 2 ? blocks.filter(b => b.d > 0.25 && b.d < 0.55).slice(0, Math.round(blocks.length * 0.03)) : [];
  const parkSet = new Set(parkBig.map(b => b.i + ',' + b.j));
  if (WK.park) { const cen = blocks.find(b => b.d > 0.25 && b.d < 0.5 && !towerRank.has(b.i + ',' + b.j)) || blocks[Math.floor(blocks.length / 3)];
    if (cen) for (const b of blocks) if (Math.hypot(b.x - cen.x, b.z - cen.z) < B * 1.75) parkSet.add(b.i + ',' + b.j); }
  if (WK.cathedral) { const cb = blocks.find(b => b.d > 0.1 && b.d < 0.3 && !towerRank.has(b.i + ',' + b.j)); if (cb) { blocks.splice(blocks.indexOf(cb), 1); reserve(cb.x, cb.z, B * 0.9); const g = L.FAITH(cb.x, cb.z, 1.25); root.add(g); built.landmarks.push({ k: 'FAITH', x: cb.x, z: cb.z, obj: g }); } }
  let cranes = 0; const craneSpots = [], chimneys = [];
  const bw = B - road, streetCol = era >= 3 ? '#45474b' : era === 2 ? '#66635d' : '#86785f', walkCol = era >= 3 ? '#b9b5ad' : era === 2 ? '#a9a398' : '#9e9078';
  const deco = lists.deco;
  const CR = y >= 2000 && realOK && G0.warp && CORE[c.n] && CORE[c.n].b.length >= 40 ? CORE[c.n] : null, CORE_RC = CR ? Math.hypot(...G0.warp(CR.r * 0.98, 0)) : 0;
  for (const b of blocks) {
    const r = rng(seedOf(c.n) ^ Math.imul(b.i + 999, 73856093) ^ Math.imul(b.j + 999, 19349663)); r(); r();
    const key = b.i + ',' + b.j;
    // historic cores are irregular: nudge and twist blocks a little
    const RB = b.real, bx = RB ? RB.w : bw, bz = RB ? RB.h : bw; // a real block is a rectangle of its own size and angle
    const organic = !RB && (era <= 1 || (!isNA && b.d < 0.42)), rj = organic ? (r() - 0.5) * 0.22 : 0, rot = RB ? RB.rot : thetaGrid + rj;
    const px = b.x + (organic ? (r() - 0.5) * road * 0.8 : 0), pz = b.z + (organic ? (r() - 0.5) * road * 0.8 : 0);
    const cr = Math.cos(rot), sr = Math.sin(rot), sc = (lu, lv) => [px + lu * cr - lv * sr, pz + lu * sr + lv * cr];
    lists.street.push(RB ? [b.x, 0.06, b.z, bx + road, 0.12, bz + road, rot, streetCol] : [b.x, 0.06, b.z, B + 0.6, 0.12, B + 0.6, thetaGrid, streetCol]);
    const pkv = G0.inPark ? G0.inPark(b.x, b.z) : 0; if (pkv === 2) continue; // a real square stays open
    const isPark = pkv === 1 || parkSet.has(key) || (RB ? RB.park : (!G0.plan && r() < (era >= 2 ? 0.05 : 0.025) && b.d > 0.15) || (G0.plan && r() < 0.015 && b.d > 0.2));
    lists.plate.push([px, 0.12, pz, RB ? bx : bw + 3, 0.4, RB ? bz : bw + 3, rot, isPark ? '#5f8a4c' : b.d > 0.72 && era >= 2 ? '#7d9a5a' : walkCol]);
    if (isPark) { const nt = Math.round(bx * bz / 220); for (let k = 0; k < nt; k++) lists.park.push([...sc((r() - 0.5) * bx * 0.9, (r() - 0.5) * bz * 0.9), 0.7 + r() * 0.8]); continue; }
    // street trees on boulevards
    if (era >= 2 && b.d < 0.8 && (b.i % 3 === 0) && bz > 12) for (let k = -1; k <= 1; k++) { const lu = -bx / 2 - road / 2, lv = k * bz / 3; lists.park.push([...sc(lu, lv), 0.55]); }
    if (CR && Math.hypot(px, pz) < CORE_RC) continue; // real buildings stand here (below)
    const suburb = b.d > 0.72 && era >= 2, lowRise = b.d > 0.5 || era === 0;
    if (towerRank.has(key)) { buildTower(lists, px, pz, RB ? Math.min(bx, bz) : bw, rot, towerRank.get(key), towerBlocks.length, towerCap, era, isNA, r, y, realTowerKeys.has(key) && RB ? Math.min(RB.hmax, era === 4 ? 700 : 560) : 0, RB ? RB.hyear : 0); continue; }
    const historicCore = !isNA && era >= 2 && b.d < 0.45;
    if (suburb && ((site.reg === 'ortho' && y >= 1958 && !PZ) || (CIV('planned') && era >= 3))) { // Soviet-era microdistrict: prefab panel slabs among trees
      const fl = y < 1970 ? 5 : 9 + Math.floor(r() * 8), slabCol = pickP(['#d8d4c8', '#c9c4b8', '#e0dcd2', '#bcc4c8'], r);
      for (const o of [-0.25, 0.25]) { const lu = 0, lv = o * bz; lists.stone.push([px + lu * cr - lv * sr, 0, pz + lu * sr + lv * cr, bx * 0.85, fl * 2.9, bz * 0.16, rot, slabCol]); lists.plate.push([px + lu * cr - lv * sr, fl * 2.9, pz + lu * sr + lv * cr, bx * 0.86, 0.6, bz * 0.17, rot, '#7a7a76']); }
      for (let k = 0; k < 4; k++) lists.park.push([...sc((r() - 0.5) * bx * 0.8, (r() - 0.5) * bz * 0.2), 0.7]);
      continue;
    }
    const terraces = suburb && era === 2 && (site.reg === 'north' || c.c === 'GBR');
    const n = terraces ? 3 : suburb ? 2 : era <= 1 && !flatRoofs ? 3 : 2, cellT = bw / n;
    const nx = RB ? Math.max(1, Math.round(bx / cellT)) : n, nz = RB ? Math.max(1, Math.round(bz / cellT)) : n, cellx = bx / nx, cellz = bz / nz, cell = Math.min(cellx, cellz);
    for (let a = 0; a < nx; a++) for (let bb = 0; bb < nz; bb++) {
      if (suburb && !terraces && r() < 0.15) continue;
      if (RB && nx > 2 && nz > 2 && a > 0 && a < nx - 1 && bb > 0 && bb < nz - 1 && !suburb && r() < 0.6) continue; // courtyards inside big perimeter blocks
      const lu = (a - (nx - 1) / 2) * cellx, lv = (bb - (nz - 1) / 2) * cellz, x = px + lu * cr - lv * sr, z = pz + lu * sr + lv * cr;
      let floors, kind;
      if (terraces) { floors = 2; kind = 'row'; }
      else if (suburb) { floors = 1 + (r() < 0.4 ? 1 : 0); kind = 'house'; }
      else if (era === 0) { floors = 2 + Math.round(r() * 2 * b.core + r()); kind = 'house'; }
      else if (era === 1) { floors = 2 + Math.round((2 + r() * 2) * b.core + r() * 1.5); kind = b.d < 0.6 ? 'row' : 'house'; }
      else if (historicCore) { floors = 4 + Math.round(r() * 3 * b.core + 1); kind = 'mid'; }
      else if (era === 2) { floors = 3 + Math.round((5 + r() * 4) * b.core + r() * 2); kind = lowRise ? 'row' : 'mid'; }
      else { floors = 3 + Math.round((8 + r() * 10) * b.core * b.core + r() * 3); kind = lowRise ? (b.d > 0.65 ? 'house' : 'mid') : (r() < 0.45 ? 'glass' : 'mid'); }
      if (useRealH && RB && RB.hmed) { floors = Math.max(1, Math.round(RB.hmed / 3.4 * (0.85 + r() * 0.3))); if (floors >= 7 && (kind === 'house' || kind === 'row')) kind = 'mid'; else if (floors <= 2 && kind === 'mid') kind = 'row'; }
      if (popK < 60) floors = Math.min(floors, 3);
      // terraces fill the plot; detached houses leave gardens
      const fill = terraces ? 0.94 : suburb ? 0.5 : kind === 'house' && era >= 2 ? 0.7 : 0.94;
      const fh = kind === 'glass' ? 3.9 : 3.4, h = floors * fh * (0.92 + r() * 0.16), w = cellx * fill * (0.9 + r() * 0.1), dd = cellz * fill * (0.9 + r() * 0.1);
      const col = pickP(walls, r);
      if (kind === 'house') {
        if (flatRoofs && !suburb) { // courtyard house: four wings around a patio
          const t = Math.min(w, dd) * 0.3, cr2 = Math.cos(rot), sr2 = Math.sin(rot), off = (u, v) => [x + u * cr2 - v * sr2, z + u * sr2 + v * cr2];
          for (const [u, v, ww, wd] of [[0, -(dd - t) / 2, w, t], [0, (dd - t) / 2, w, t], [-(w - t) / 2, 0, t, dd - 2 * t], [(w - t) / 2, 0, t, dd - 2 * t]]) { const [qx, qz] = off(u, v); lists.adobe.push([qx, 0, qz, ww, h, wd, rot, col]); lists.plate.push([qx, h, qz, ww + 0.4, 0.7, wd + 0.4, rot, col]); }
          if (r() < 0.5) lists.park.push([x, z, 0.45]);
        } else {
        lists[era <= 1 ? 'old' : 'brick'].push([x, 0, z, w, h, dd, rot, col]);
        if (flatRoofs) lists.plate.push([x, h, z, w, 0.8, dd, rot, col]);
        else { lists.roof.push([x, h, z, w * 1.06, Math.max(2.5, Math.min(w, dd) * 0.42), dd * 1.06, rot + (r() < 0.5 ? 0 : Math.PI / 2), pickP(roofs, r)]); if (era <= 2 && y >= 1780 && (site.reg === 'north' || site.reg === 'na' || site.reg === 'ortho') && r() < 0.5) chimneys.push([x + w * 0.25 * cr, h + Math.min(w, dd) * 0.42, z + w * 0.25 * sr]); }
        }
        if (suburb && era >= 3) for (let k = 0; k < 2; k++) lists.park.push([x + (r() - 0.5) * cellx * 0.9, z + (r() - 0.5) * cellz * 0.9, 0.5 + r() * 0.4]);
      } else if (kind === 'row') {
        lists.brick.push([x, 0, z, w, h, dd, rot, era === 1 && site.reg !== 'med' && !flatRoofs ? pickP(PAL.wall[site.reg][1], r) : col]);
        if (site.reg === 'na' && era >= 2) { lists.plate.push([x, h, z, w * 1.04, 0.9, dd * 1.04, rot, '#6a5a4e']); if (solarOn && r() < 0.5) lists.plate.push([x, h + 0.9, z, w * 0.7, 0.35, dd * 0.6, rot, '#1d3352']); }
        else if (!flatRoofs) { lists.roof.push([x, h, z, w * 1.03, Math.max(2, dd * 0.3), dd * 1.03, rot, pickP(roofs, r)]); if ((site.reg === 'north' || site.reg === 'na' || site.reg === 'ortho') && y >= 1780 && r() < 0.6) chimneys.push([x, h + 2, z]); }
        else lists.plate.push([x, h, z, w, 0.8, dd, rot, col]);
      } else if (kind === 'mid') {
        const mc = historicCore ? pickP(PAL.wall[site.reg][2], r) : col; lists.stone.push([x, 0, z, w, h, dd, rot, mc]);
        signs(lists.neon, x, z, w, dd, h, rot, b.d, r);
        if (mansardCity && (historicCore || era <= 2)) lists.mansard.push([x, h, z, w * 1.02, 4.5, dd * 1.02, rot, '#4d545c']);
        else if (historicCore && !flatRoofs) lists.roof.push([x, h, z, w * 1.02, Math.max(3, dd * 0.28), dd * 1.02, rot, pickP(roofs, r)]);
        else { lists.plate.push([x, h, z, w * 1.04, 0.9, dd * 1.04, rot, '#8a847a']); if (solarOn && r() < 0.55) lists.plate.push([x, h + 0.9, z, w * 0.72, 0.35, dd * 0.62, rot, '#1d3352']); }
        if (isNA && era === 2 && floors > 6 && r() < 0.5) lists.tank.push([x, h, z]);
      } else lists.glass.push([x, 0, z, w, h, dd, rot, pickP(['#8fa6b8', '#a9b6bd', '#7d8f8a', '#b9c3c8', '#b5a690'], r)]);
      if (growth > 1.1 && y >= 1880 && cranes < 8 && b.d < 0.7 && r() < 0.05) { cranes++; craneSpots.push([x, z, h]); }
    }
  }
  // domestic coal smoke in pre-1940 northern cities
  if (era <= 2 && chimneys.length) { const k = Math.min(60, chimneys.length); for (let i = 0; i < k; i++) { const ch = chimneys[Math.floor(r() * chimneys.length)]; emitters.push({ x: ch[0], z: ch[2], h: ch[1] + 1, small: 1 }); } if (site.reg !== 'med') built.notes.push('Coal smoke from household chimneys'); }
  if (CR) { // real footprints and heights in the centre (today's buildings)
    const wonders = built.landmarks.filter(l => l.k === 'WONDER'), known = CR.b.filter(q => q[0]).map(q => q[0] / 10).sort((a, b) => a - b);
    const medH = known.length >= 20 ? known[Math.floor(known.length / 2)] : (isNA ? 18 : 16);
    const G = { stone: { p: [], n: [], c: [] }, glass: { p: [], n: [], c: [] } }, col = new THREE.Color(), rr = rng(seedOf(c.n) ^ 0x5eed);
    const tri = (o, a, b2, cc, nx, ny, nz, cl) => { // push a triangle facing (nx, ny, nz)
      const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = cc[0] - a[0], vy = cc[1] - a[1], vz = cc[2] - a[2];
      const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx; const pts = gx * nx + gy * ny + gz * nz < 0 ? [a, cc, b2] : [a, b2, cc];
      for (const q of pts) { o.p.push(q[0], q[1], q[2]); o.n.push(nx, ny, nz); o.c.push(cl.r, cl.g, cl.b); } };
    let nB = 0, nH = 0; const skip = built.coreSkip = {};
    for (const q of CR.b) {
      let x = q[2], yy = q[3]; const real = [[x, yy]]; for (let i = 4; i < q.length; i += 2) { x += q[i]; yy += q[i + 1]; real.push([x, yy]); }
      let mx = 0, my = 0; for (const [a, b2] of real) { mx += a; my += b2; } mx /= real.length; my /= real.length;
      const [cx, cz] = G0.warp(mx, my), why = Math.hypot(cx, cz) > CORE_RC ? 'far' : isWater(cx, cz) ? 'water' : isRes(cx, cz, 1) ? 'res' : wonders.some(l => Math.hypot(l.x - cx, l.z - cz) < 45) ? 'wonder' : G0.inPark && G0.inPark(cx, cz) === 2 ? 'square' : '';
      if (why) { skip[why] = (skip[why] || 0) + 1; continue; }
      const sc2 = real.map(([a, b2]) => G0.warp(a, b2));
      let A = 0; for (let i = 0; i < sc2.length; i++) { const [x1, z1] = sc2[i], [x2, z2] = sc2[(i + 1) % sc2.length]; A += x1 * z2 - x2 * z1; }
      if (Math.abs(A) < 0.25) { skip.small = (skip.small || 0) + 1; continue; }
      const hReal = q[0] / 10, h = Math.min(era === 4 ? 700 : 560, hReal || medH * (0.75 + rr() * 0.5)); if (hReal) nH++;
      const glassy = (q[1] & 2 && h > 25) || h >= 50, worship = q[1] & 1, o = glassy && !worship ? G.glass : G.stone;
      col.set(worship ? '#cfc6b2' : glassy ? pickP(['#8fa6b8', '#a9b6bd', '#7d8f8a', '#b9c3c8', '#9fb0bf'], rr) : pickP(walls, rr));
      const roofCol = glassy || worship || h >= 30 || flatRoofs ? col.clone().multiplyScalar(0.72) : new THREE.Color(mansardCity ? '#5a6068' : pickP(roofs, rr)), sgn = A > 0 ? 1 : -1;
      for (let i = 0; i < sc2.length; i++) { const [x1, z1] = sc2[i], [x2, z2] = sc2[(i + 1) % sc2.length]; let nx = (z2 - z1) * sgn, nz = -(x2 - x1) * sgn; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
        const a = [x1, 0.1, z1], b2 = [x2, 0.1, z2], c2 = [x2, h, z2], d2 = [x1, h, z1]; tri(o, a, b2, c2, nx, 0, nz, col); tri(o, a, c2, d2, nx, 0, nz, col); }
      const faces = THREE.ShapeUtils.triangulateShape(sc2.map(([a, b2]) => new THREE.Vector2(a, b2)), []);
      for (const [i0, i1, i2] of faces) tri(o, [sc2[i0][0], h, sc2[i0][1]], [sc2[i1][0], h, sc2[i1][1]], [sc2[i2][0], h, sc2[i2][1]], 0, 1, 0, roofCol);
      nB++;
    }
    for (const [k, o] of Object.entries(G)) { if (!o.p.length) continue;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
      const m = new THREE.Mesh(geo, coreMats()[k]); m.castShadow = !PHONE; m.receiveShadow = true; root.add(m); }
    built.coreBuildings = nB;
    if (nB) built.notes.push(`Real buildings in the centre: ${nB} footprints from OpenStreetMap, ${nH} at their mapped height (today's buildings; the rest are estimated)`);
  }
  if (G0.parkTrees) for (const t of G0.parkTrees) if (!isWater(t[0], t[1]) && Math.hypot(t[0], t[1]) < Rc * 2.4) lists.park.push([t[0], t[1], t[2]]);
  const inst = (geo, mat, arr, fn, shadow = true) => { if (!arr.length) return null; const m = new THREE.InstancedMesh(geo, mat, arr.length); arr.forEach((a, k) => { fn(a, k, m); }); m.castShadow = shadow; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; root.add(m); return m; };
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const place = ([x, y0, z, w, h, d, rot, col], i, m) => { M4.compose(P3.set(x, y0, z), Q.setFromEuler(E.set(0, -rot, 0)), S3.set(w, h, d)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(col)); };
  for (const k of ['old', 'adobe', 'brick', 'stone', 'glass']) inst(unitBox, M[k], lists[k], place);
  if (lists.neon.length) { const nm = new THREE.MeshBasicMaterial({ color: '#ffffff' }), mm = inst(unitBox, nm, lists.neon, place, false);
    systems.push({ update: () => { nm.color.setScalar(0.45 + U.uNight.value * 1.9); } });
    built.notes.push(y >= 2030 ? 'Holographic signs and light banners (projected)' : y >= 1950 ? 'Neon signs on the shopping streets' : 'Electric signs on the theatres and shops'); }
  const roofG = prism(1, 1, 1, '#ffffff'); roofG.deleteAttribute('color');
  inst(roofG, M.roof, lists.roof, place);
  const mansG = new THREE.CylinderGeometry(0.62, 0.71, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0); // hipped mansard
  inst(mansG, M.roof, lists.mansard, place);
  { const ds2 = lists.plate.filter(q => q[1] < 1).map(q => Math.hypot(q[0], q[2])).sort((a, b) => a - b); if (ds2.length > 20 && G0.landMat) G0.landMat.userData.u.uRb.value = ds2[Math.floor(ds2.length * .97)] + 25; } // how far the modelled streets reach
  inst(unitBox, M.plate, lists.plate, place, false);
  inst(unitBox, M.plate, lists.street, place, false);
  const tankG = merge([cyl(1.6, 1.6, 3.2, '#7a5a44', 0, 1.6), cone(1.9, 1.4, '#5a4434', 0, 4.8), cyl(0.15, 0.15, 1.6, '#3a3a3a', 1.2, 0), cyl(0.15, 0.15, 1.6, '#3a3a3a', -1.2, 0)]);
  inst(tankG, M.v, lists.tank, ([x, y0, z], i, m) => { M4.compose(P3.set(x, y0, z), Q.identity(), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); });
  if (deco.length) { const dm = new THREE.Mesh(merge(deco), M.vShiny); dm.castShadow = true; root.add(dm); }
  if (built.datedTowers) built.notes.push(`${built.datedTowers} real tower${built.datedTowers > 1 ? 's' : ''} standing by ${y}, at their real heights (completion years from OpenStreetMap)`);
  if (useRealH) built.notes.push(built.realSkyline ? `Skyline: ${built.realSkyline} real towers at their real heights, and real block heights where mapped (OpenStreetMap)` : 'Real block heights where mapped (OpenStreetMap)');
  if (towerBlocks.length) built.notes.push(era === 2 ? 'Early skyscrapers (setback towers)' : isNA ? 'Downtown skyline' : 'High-rise business district outside the historic centre');
  if (mansardCity) built.notes.push('Mansard roofs (Haussmann-style blocks)');
  if (((site.reg === 'ortho' && y >= 1958 && !PZ) || (CIV('planned') && era >= 3)) && era >= 3) built.notes.push('Prefabricated housing estates (microdistricts)');
  if (era === 2 && (site.reg === 'north' || c.c === 'GBR')) built.notes.push('Terraced streets in the inner suburbs');
  const lines = realOK ? realLines(STREETS[c.n], G0, thetaGrid, inside) : roadLines(blocks, B, toW, inside); built.lines = lines; bridges(lines, era, isWater);
  if (c.c === 'NLD' || c.n === 'Venice') { // canal city: some streets are water
    const wm = new THREE.MeshStandardMaterial({ color: '#2f5a6e', roughness: 0.1, metalness: 0.1, envMapIntensity: 1.2 }), parts = [];
    for (const l of lines) { if (Math.round(l.u / B) % 2 || Math.abs(l.u) > Rc * 0.75) continue; const [mx, mz] = l.pt((l.v0 + l.v1) / 2); parts.push(at(new THREE.BoxGeometry(road * 0.75, 0.3, l.len), mx, 0.2, mz, 0, l.ang - thetaGrid)); }
    if (parts.length) { const cm = new THREE.Mesh(mergeGeometries(parts.map(g => { g.deleteAttribute('uv'); return g; })), wm); root.add(cm); built.notes.push('Canals'); }
  }
  // trees
  plantTrees(lists.park, era);
  // nature outside the city
  scatterNature(r, Rc, site, isWater, era);
  // cranes
  craneSpots.forEach(([x, z, h]) => L.crane(root, systems, x, z, h + 20 + r() * 30, r));
  if (craneSpots.length) built.notes.push(`${craneSpots.length} construction crane${craneSpots.length > 1 ? 's' : ''}: the city grew ${Math.round((growth - 1) * 100)}% in ten years`);
  // ----- life -----
  traffic(lines, era, popK, site, r);
  streetLamps(lines, era, Rc, r);
  streetFurniture(lines, era, Rc, r, y, c.c, isWater);
  if (site.water || site.river) boats(era, Rc, site, isWater, r, ds.has('PORT'));
  smoke();
  clouds(r, Rc);
  if (era <= 1 && (site.reg === 'north' || site.reg === 'med') && site.lat > 43) L.windmills(root, systems, Rc, isWater, r, 'mill');
  if (WK.solar || (PZ ? (era >= 3 && (CIV('green_deal') || T('solar'))) : (era === 4 || (era === 3 && y >= 2005 && (site.reg === 'north' || site.reg === 'na'))))) L.windmills(root, systems, Rc, isWater, r, 'turbine');
  if (era === 4) drones(Rc, r);
}


// ---------- skyscrapers ----------
let arcoOn = false;
// shop fascias and blade signs: theatre bulbs (1910s+), neon (1950s+), LED (1990s+), holograms (2030s+)
function signs(L, x, z, w, d, h, rot, dist, r) {
  const y = built.y; if (y < 1910 || dist > (y >= 1950 ? 0.6 : 0.3) || r() > (y >= 1950 ? 0.3 : 0.12)) return;
  const pal = y >= 2030 ? ['#5ff6ff', '#ff5fe0', '#9d7bff', '#5fffb0'] : y >= 1990 ? ['#ffffff', '#ff3b6b', '#3bd4ff', '#ffd23b'] : y >= 1950 ? ['#ff3b6b', '#ffd23b', '#3bd4ff', '#ff7a2b', '#b45cff', '#5dff7a'] : ['#ffe9a8', '#fff3cf'];
  const cr = Math.cos(rot), sr = Math.sin(rot), off = (u, v) => [x + u * cr - v * sr, z + u * sr + v * cr], col = pal[Math.floor(r() * pal.length)];
  const [fx, fz] = off(0, d / 2 + 0.2); L.push([fx, 3.4, fz, w * 0.7, 1.9, 0.25, rot, col]);
  if (r() < 0.6 && h > 10) { const [bx, bz] = off(w * 0.38, d / 2 + 1.3); L.push([bx, 5, bz, 0.4, Math.min(h - 6, 5 + r() * 7), 3, rot, pal[Math.floor(r() * pal.length)]]); }
  if (y >= 2030 && h > 14 && r() < 0.4) { const [hx, hz] = off(0, d / 2 + 0.4); L.push([hx, h * 0.35, hz, w * 0.7, h * 0.4, 0.15, rot, col]); }
}
function buildTower(L, x, z, bw, rot, rank, total, cap, era, isNA, r, y, hReal = 0, hYear = 0) { // hReal: the real tallest building on this block, in metres
  const g = 1 - 0.7 * (rank / Math.max(1, total)), fl = hReal ? hReal / 3.9 : Math.max(10, cap * g * (0.5 + 0.5 * r())), H = fl * 3.9, cr = Math.cos(rot), sr = Math.sin(rot), D = L.deco;
  if (era === 2 || y < 1958 || (hReal && hYear && hYear < 1960)) { // setback masonry towers of the 1910s-50s (real ones too: Woolworth, the Seven Sisters)
    const col = pickP(['#d8cbb0', '#cdbf9f', '#c4b494', '#e0d6c2', '#b88a6a'], r), w = bw * (0.72 + r() * 0.2), d = bw * (0.72 + r() * 0.2); let y0 = 0;
    for (const [sc, f] of [[1, 0.48], [0.8, 0.27], [0.6, 0.15], [0.42, 0.1]]) { L.stone.push([x, y0, z, w * sc, H * f, d * sc, rot, col]); y0 += H * f; }
    const cr2 = r(); if (cr2 < 0.1) D.push(cone(w * 0.15, H * 0.14, '#d8dcdc', x, y0, z, 8)); else if (cr2 < 0.26) D.push(at(paint(new THREE.ConeGeometry(w * 0.3, H * 0.07, 4), '#6f8f8a'), x, y0 + H * 0.035, z, 0, Math.PI / 4 - rot)); else L.stone.push([x, y0, z, w * 0.22, 4, d * 0.22, rot, '#8a8f96']);
    if (isNA) L.tank.push([x + w * 0.3 * cr, H * 0.48, z + w * 0.3 * sr]);
    return;
  }
  const cols = era === 4 ? ['#8fb0b4', '#a9c0bc', '#7f9fae', '#93a9a0', '#b7bfb4'] : ['#8fa6b8', '#6f8798', '#a9b6bd', '#5d7486', '#b9c3c8', '#7d8f8a', '#9a8a70', '#4f6272'];
  const wMin = hReal ? Math.min(bw * 1.8, H / 10) : 0; // real supertalls get a believable footprint (about 1:7), even on a small block
  const col = pickP(cols, r), shape = r(), w = Math.max(wMin, bw * (0.62 + r() * 0.28)), d = Math.max(wMin, bw * (0.62 + r() * 0.28));
  if (era === 3 && y < 1985 && r() < 0.35) { L.stone.push([x, 0, z, w, H * 0.8, d * 0.6, rot, pickP(['#b9b6ae', '#a8a59c', '#c9c4b8'], r)]); return; } // concrete slab of the 1960s-70s
  if (shape < 0.42) L.glass.push([x, 0, z, w, H, d, rot, col]);
  else if (shape < 0.68) { L.glass.push([x, 0, z, w, H * 0.6, d, rot, col]); L.glass.push([x, H * 0.6, z, w * 0.76, H * 0.25, d * 0.76, rot, col]); L.glass.push([x, H * 0.85, z, w * 0.5, H * 0.15, d * 0.5, rot, col]); }
  else if (shape < 0.85) { const n = 12; for (let k = 0; k < n; k++) L.glass.push([x, H * k / n, z, w * 0.82, H / n + 0.05, d * 0.82, rot + k * (era === 4 ? 0.09 : 0.05), col]); } // twisting tower
  else D.push(at(paint(new THREE.CylinderGeometry(w * 0.42, w * 0.5, H, 24), col), x, H / 2, z));
  if (rank < 3) D.push(cyl(0.5, 1.2, H * 0.14, '#d8d8d8', x, H, z, 6));
  else if (r() < 0.6) L.stone.push([x, H, z, w * 0.4, 3.5, d * 0.4, rot, '#8a8f96']); // rooftop plant
  if (era === 4 && L.neon && r() < 0.35) { const cr0 = Math.cos(rot), sr0 = Math.sin(rot), dd0 = d / 2 + 0.5; L.neon.push([x - dd0 * sr0, H * 0.45, z + dd0 * cr0, w * 0.5, H * 0.3, 0.2, rot, r() < 0.5 ? '#5ff6ff' : '#ff5fe0']); }
  if (era === 4 || arcoOn) for (let k = 1; k < fl / 8; k++) { const o = (k % 2 ? 1 : -1) * w * 0.45; L.park.push([x + o * cr, z + o * sr, 0.6, H * k / (fl / 8)]); }
}
// ---------- bridges where streets cross water ----------
function bridges(lines, era, isWater) {
  const parts = [], col = era <= 1 ? '#b5a88f' : era === 2 ? '#5a6068' : '#a3a39d', B = built.B;
  for (const l of lines) { if (!l.main && Math.round(l.u / B) % 3) continue;
    let inW = false, s0 = 0;
    const ext = l.real ? 0 : B * 2; for (let v = l.v0 - ext; v <= l.v1 + ext; v += 4) { const [x, z] = l.pt(v), w = isWater(x, z);
      if (w && !inW) { inW = true; s0 = v; }
      else if (!w && inW) { inW = false; const len = v - s0; if (len > 8 && len < [150, 240, 480, 700, 900][era]) { const [mx, mz] = l.pt((s0 + v) / 2), ang = l.ang - built.theta;
        parts.push(at(paint(new THREE.BoxGeometry(Math.min(16, B * 0.2), 2.2, len + 14), col), mx, 6, mz, 0, ang));
        const np = Math.max(1, Math.round(len / 34)); for (let k = 1; k < np; k++) { const [qx, qz] = l.pt(s0 + k * len / np); parts.push(cyl(2.4, 2.8, 6, col, qx, 0, qz, 8)); }
        if (era === 2 && len > 100) for (const o of [-1, 1]) { const [ax, az] = l.pt(s0 + len * 0.2), [bx, bz] = l.pt(v - len * 0.2); parts.push(box(2.5, 34, 2.5, col, ax, 6, az), box(2.5, 34, 2.5, col, bx, 6, bz)); }
      } } } }
  if (parts.length) { const m = new THREE.Mesh(merge(parts), materials().v); m.castShadow = m.receiveShadow = true; root.add(m); built.notes.push(era <= 1 ? 'Stone bridges' : era === 2 ? 'Steel bridges' : 'Road bridges'); }
}

// ---------- helpers for nature & trees ----------
function plantTrees(list, era) {
  if (!list.length) return;
  const g = merge([cyl(0.22, 0.38, 3.2, '#5a4030', 0, 0, 0, 5), leafy(2.1, '#5b8a3e', 0, 5.1, 0, 1.05, 1), leafy(1.55, '#4a7834', 1.35, 4.2, 0.5, .95, 2), leafy(1.5, '#527f38', -1.1, 4.0, -0.9, .95, 3)]);
  const m = new THREE.InstancedMesh(g, materials().v, list.length);
  list.forEach(([x, z, s, y0 = 0], i) => { M4.compose(P3.set(x, y0, z), Q.identity(), S3.set(s, s * (0.9 + (i % 5) * 0.06), s)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.setHSL(0.27 + (i % 7) * 0.012, 0.35, 0.55 + (i % 3) * 0.08)); });
  m.castShadow = true; root.add(m);
}
function scatterNature(r, Rc, site, isWater, era = 0) {
  const fields = [], trees = [], R0 = Math.max(120, Rc * 1.3), R1 = Math.max(1000, Rc * 3.4);
  const fc = site.desert ? ['#c2a873', '#b89c68', '#a99560', '#9a8f5a'] : site.lat > 55 ? ['#6f8a4a', '#8a9a55', '#5f7a45', '#7f8f52'] : ['#a8a35a', '#c9b968', '#7f9a4f', '#9aa860', '#b5a25c', '#6f8f4f', '#8c7a4a'];
  if (era <= 3) for (let k = 0; k < 46; k++) { // farm clusters: adjacent fields in a little grid, hedges between
    const a = r() * Math.PI * 2, d = lerp(R0, R1, Math.sqrt(r())), cx = Math.cos(a) * d, cz = Math.sin(a) * d, ro = r() * Math.PI, nx = 2 + Math.floor(r() * 3), nz = 2 + Math.floor(r() * 3), fw = 38 + r() * 34, fd = 38 + r() * 34;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u = (i - (nx - 1) / 2) * (fw + 3), v = (j - (nz - 1) / 2) * (fd + 3), x = cx + u * Math.cos(ro) - v * Math.sin(ro), z = cz + u * Math.sin(ro) + v * Math.cos(ro);
      if (isWater(x, z) || Math.hypot(x, z) < R0) continue; r(); /* the fields themselves are painted on the ground */ if (r() < 0.35) trees.push([x + fw / 2 * Math.cos(ro), z + fw / 2 * Math.sin(ro), 0.7, 2]); } }
  for (let k = 0; k < 70; k++) { const a = r() * Math.PI * 2, d = lerp(R0, R1 * 1.1, Math.sqrt(r())), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!isWater(x, z)) trees.push([x, z, 0.8 + r() * 1.2, 10]); }
  if (fields.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), fields.length);
    fields.forEach(([x, z, w, d, rot, col], i) => { M4.compose(P3.set(x, 0.15, z), Q.setFromEuler(E.set(0, rot, 0)), S3.set(w, 1, d)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.set(col)); }); m.receiveShadow = true; root.add(m); }
  const tg = site.lat > 52 ? merge([cyl(0.2, 0.3, 2, '#5a4030', 0, 0, 0, 5), cone(2.3, 4.6, '#2c5236', 0, 1.3, 0, 7), cone(1.7, 4.2, '#376343', 0, 3.8, 0, 7)]) : merge([cyl(0.25, 0.4, 3, '#5a4030', 0, 0, 0, 5), leafy(2.6, '#5d8a40', 0, 5.4, 0, 1, 4), leafy(1.9, '#4a7534', 1.7, 4.1, 0.6, .95, 5)]);
  const all = []; trees.forEach(([x, z, s, n]) => { for (let k = 0; k < n; k++) all.push([x + (r() - 0.5) * (n > 2 ? 60 : 10), z + (r() - 0.5) * (n > 2 ? 60 : 10), s * (0.7 + r() * 0.6)]); });
  if (all.length) { const m = new THREE.InstancedMesh(tg, materials().v, all.length); all.forEach(([x, z, s], i) => { M4.compose(P3.set(x, 0, z), Q.identity(), S3.setScalar(s)); m.setMatrixAt(i, M4); m.setColorAt(i, CC.setHSL(0.28 + (i % 5) * 0.015, 0.4, 0.42 + (i % 4) * 0.05)); }); m.castShadow = true; root.add(m); }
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
function realLayout(S, G0, B, road) {
  const warp = G0.warp, D = Math.PI / 1800, MIN = 7, gap = road * 0.45, out = [];
  const toScene = (x, y, w, h, a) => { const t = a * D, ux = Math.cos(t) * w / 2, uy = Math.sin(t) * w / 2, vx = -Math.sin(t) * h / 2, vy = Math.cos(t) * h / 2;
    const [cx, cz] = warp(x, y), [ax, az] = warp(x + ux, y + uy), [bx, bz] = warp(x - ux, y - uy), [px, pz] = warp(x + vx, y + vy), [qx, qz] = warp(x - vx, y - vy);
    return { x: cx, z: cz, w: Math.hypot(ax - bx, az - bz), h: Math.hypot(px - qx, pz - qz), rot: Math.atan2(az - bz, ax - bx) }; };
  const read = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
  const HT = new Map(); for (let i = 0; i + 3 < (S.h || []).length; i += 4) HT.set(S.h[i], [S.h[i + 1], S.h[i + 2], S.h[i + 3]]);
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
// main streets as straight pieces in the same shape as the generated grid's street lines (traffic, lamps, bridges, street view)
function realLines(S, G0, theta, inside) {
  const lines = [], warp = G0.warp;
  for (const wy of S.w) { const cls = wy[0], pts = []; for (let i = 1; i + 1 < wy.length; i += 2) pts.push(warp(wy[i], wy[i + 1]));
    for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0); if (len < 12) continue;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (!inside(mx, mz)) continue;
      const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      lines.push({ o: 0, real: true, cls, u: Math.hypot(mx, mz), v0: 0, v1: len, len, main: cls <= 2, ang: Math.atan2(dx, dz) + theta,
        pt: (v, off = 0) => [x0 + dx * v + dz * off, z0 + dz * v - dx * off] }); } }
  return lines;
}
function roadLines(blocks, B, toW, inside) {
  const set = new Set(blocks.map(b => b.i + ',' + b.j)), lines = [];
  for (const o of [0, 1]) {
    const ks = new Set(blocks.map(b => o ? b.j : b.i));
    for (const k of ks) { const u = (k + 0.5) * B; const vs = blocks.filter(b => (o ? b.j : b.i) === k).map(b => (o ? b.i : b.j) * B); if (vs.length < 2) continue;
      const v0 = Math.min(...vs) - B / 2, v1 = Math.max(...vs) + B / 2; lines.push({ o, u, v0, v1, len: v1 - v0, main: k % 4 === 0 }); }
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
function traffic(lines, era, popK, site, r) {
  if (!lines.length) return;
  const nCar = Math.min(era <= 1 ? 140 : era === 2 ? 260 : 900, Math.round(Math.sqrt(popK) * [3, 4, 6, 12, 10][era]));
  const kinds = era <= 1 ? [['cart', nCar]] : era === 2 ? [['car', Math.round(nCar * 0.7)], ['cart', Math.round(nCar * 0.15)], ['tram', Math.min(24, Math.round(nCar * 0.08))]] : era === 3 ? [['car', nCar], ['bus', Math.min(40, Math.round(nCar * 0.05))]] : [['pod', nCar], ['tram', Math.min(30, Math.round(nCar * 0.04))]];
  const hasCars = built.T ? built.T('automobile', 1900) : true, hasTram = built.T ? built.T('electricity', 1885) : true;
  if (built.WK && built.WK.metro && hasTram && !kinds.some(k => k[0] === 'tram')) kinds.push(['tram', Math.min(30, Math.round(nCar * 0.12) + 6)]);
  for (const kk of kinds) { if (kk[0] === 'car' && !hasCars) kk[0] = 'cart'; if (kk[0] === 'bus' && !hasCars) kk[0] = hasTram ? 'tram' : 'cart'; if (kk[0] === 'tram' && !hasTram) kk[1] = 0; }
  const carCols = era === 2 ? ['#1d1d1f', '#2b2f36', '#3a2a22', '#20302a', '#5a1f1f'] : era === 3 ? ['#c9ccd1', '#f2f2f2', '#1f2328', '#8c1d1d', '#26466d', '#6a6f75', '#b5a27a', '#2f5d3a'] : ['#f4f6f6', '#d9eef0', '#e8e8e8'];
  for (const [kind, n] of kinds) {
    if (!n) continue;
    const m = new THREE.InstancedMesh(vehicleGeo(era, kind), materials().vShiny, n); m.castShadow = true;
    const ag = [];
    for (let i = 0; i < n; i++) { const pool = kind === 'tram' ? lines.filter(l => l.main) : lines; const l = (pool.length ? pool : lines)[Math.floor(r() * (pool.length || lines.length))];
      ag.push({ l, v: lerp(l.v0, l.v1, r()), dir: r() < 0.5 ? 1 : -1, sp: (kind === 'cart' ? 3 : kind === 'tram' ? 7 : 10) * (0.7 + r() * 0.6) });
      m.setColorAt(i, CC.set(kind === 'tram' ? (era === 4 ? '#e8f4f0' : '#d9a23a') : kind === 'bus' ? '#c43b2c' : kind === 'cart' ? '#ffffff' : pickP(carCols, r))); }
    root.add(m);
    systems.push({ update: (dt) => { for (let i = 0; i < n; i++) { const a = ag[i]; a.v += a.dir * a.sp * dt * 2.2; if (a.v > a.l.v1 || a.v < a.l.v0) { a.dir *= -1; a.v = Math.max(a.l.v0, Math.min(a.l.v1, a.v)); }
      const [x, z] = a.l.pt(a.v, a.dir * 2.2); M4.compose(P3.set(x, 0.1, z), Q.setFromEuler(E.set(0, a.l.ang - built.theta + (a.dir > 0 ? 0 : Math.PI), 0)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; } });
  }
  // pedestrians near the centre
  const core = lines.filter(l => Math.abs(l.u) < built.Rc * 0.7), np = Math.min(700, Math.round(Math.sqrt(popK) * 6));
  if (core.length && np) {
    // figures in the dress of the age: long coats and gowns, then trousers; heads (with hats or hair) are a second mesh so skin and cloth keep their own colours
    const arm = sd => at(paint(new THREE.CapsuleGeometry(.055, .5, 2, 5), '#dcdcdc'), sd * .25, 1.12, 0, 0, 0, sd * .12), leg = (sd, z) => at(paint(new THREE.CapsuleGeometry(.075, .62, 2, 5), '#8f8f94'), sd * .1, .42, z, sd * z * 1.4, 0, 0);
    const pg = era <= 2 ? merge([cyl(.17, .36, .92, '#e9e9e9', 0, .04, 0, 8), cyl(.21, .17, .5, '#ffffff', 0, .94, 0, 8), arm(1), arm(-1)]) : merge([leg(1, .09), leg(-1, -.09), cyl(.22, .17, .62, '#ffffff', 0, .84, 0, 8), arm(1), arm(-1)]);
    const hat = era <= 1 ? [cyl(.27, .27, .03, '#1c1a1a', 0, 1.74, 0, 9), cyl(.12, .14, .13, '#1c1a1a', 0, 1.76, 0, 8)] : era === 2 ? [cyl(.2, .2, .03, '#2c2826', 0, 1.74, 0, 9), cyl(.12, .13, .12, '#2c2826', 0, 1.76, 0, 8)] : [sph(.135, '#2e221a', 0, 1.65, -.03, .95, 7)];
    const hg = merge([sph(.12, '#ffffff', 0, 1.6, 0, 1.15, 8), cyl(.05, .06, .1, '#ffffff', 0, 1.42, 0, 6), ...hat]), hm = new THREE.InstancedMesh(hg, materials().v, np), SKIN = { africa: ['#6b4630', '#7d5338', '#58382a'], south: ['#a97750', '#8f623f', '#bb8a62'], islam: ['#c99a72', '#b5845c', '#d8b08a'], east: ['#e2b98f', '#d3a57b'] }[site.reg] || ['#e6bd9d', '#d9ab88', '#c0906a', '#8a5d42'];
    const m = new THREE.InstancedMesh(pg, materials().v, np), ag = []; m.castShadow = true;
    const cloth = era <= 1 ? ['#3a3048', '#5a2f2a', '#2f3d55', '#6b5a3a', '#e8e0d0', '#7a2f2f'] : era === 2 ? ['#2a2a2e', '#3b3a3e', '#4a3b2f', '#1f2a3a', '#6b6258'] : ['#c43b2c', '#2a6db0', '#e8d24a', '#2f2f33', '#e8e8e8', '#3c8a5a', '#d07a3a'];
    for (let i = 0; i < np; i++) { const l = core[Math.floor(r() * core.length)]; ag.push({ l, v: lerp(l.v0, l.v1, r()), dir: r() < 0.5 ? 1 : -1, sp: 0.9 + r() * 0.7, side: r() < 0.5 ? 1 : -1 }); m.setColorAt(i, CC.set(pickP(cloth, r))); hm.setColorAt(i, CC.set(SKIN[(i * 7) % SKIN.length])); }
    root.add(m, hm);
    const off = [4, 5, 7, 9, 9][era];
    systems.push({ update: (dt) => { for (let i = 0; i < np; i++) { const a = ag[i]; a.v += a.dir * a.sp * dt * 1.6; if (a.v > a.l.v1 || a.v < a.l.v0) a.dir *= -1;
      const [x, z] = a.l.pt(a.v, a.side * off); const k = .93 + (i % 9) * .018, st = a.v * 3.4 + i; M4.compose(P3.set(x, 0.42 + Math.abs(Math.sin(st)) * .05, z), Q.setFromEuler(E.set(0, a.l.ang - built.theta + (a.dir > 0 ? 0 : Math.PI), Math.sin(st) * .045)), S3.set(k, k, k)); m.setMatrixAt(i, M4); hm.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = hm.instanceMatrix.needsUpdate = true; } });
  }
  built.notes.push(era <= 1 || !hasCars ? (era >= 2 && hasTram ? 'Electric trams, horse carts and pedestrians' : 'Horse-drawn carts and pedestrians') : era === 2 ? 'Early motor cars, trams and the last horse carts' : era === 3 ? 'Car traffic and city buses' : 'Autonomous pods, light rail and delivery drones (projected)');
}
function streetLamps(lines, era, Rc, r) {
  const pts = [], step = [60, 40, 30, 24, 24][era];
  for (const l of lines) { if (era <= 1 && Math.abs(l.u) > Rc * 0.5) continue; for (let v = l.v0; v < l.v1; v += step) { const [x, z] = l.pt(v, 6); pts.push(x, 5, z); } }
  if (!pts.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.PointsMaterial({ size: era <= 1 ? 7 : 9, map: glowTex(), color: era <= 1 ? '#ffb050' : era === 2 ? '#ffd080' : era === 3 ? '#ffb86a' : '#e8f4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  root.add(new THREE.Points(g, mat));
  const pool = []; for (let i = 0; i < pts.length; i += 6) pool.push(pts[i], 1.2, pts[i + 2]);
  // pools of light lie flat on the street (decals), so they never flare up in front of the street-level camera
  const pm = new THREE.MeshBasicMaterial({ map: glowTex(), color: mat.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const pg2 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pn = pool.length / 3, pim = new THREE.InstancedMesh(pg2, pm, pn), pd = era <= 1 ? 16 : 26, M5 = new THREE.Matrix4();
  for (let i = 0; i < pn; i++) { M5.makeScale(pd, 1, pd).setPosition(pool[i * 3], 0.45, pool[i * 3 + 2]); pim.setMatrixAt(i, M5); }
  pim.renderOrder = 2; root.add(pim);
  systems.push({ update: () => { mat.opacity = U.uNight.value * 0.95; pm.opacity = U.uNight.value * (era <= 1 ? 0.28 : era === 4 ? 0.14 : 0.3); } });
  built.notes.push(U.uLight.value > 1 ? 'Electric street lighting' : U.uLight.value > 0.7 ? 'Gas street lamps' : 'Oil lanterns in the old centre');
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
  const core = lines.filter(l => Math.abs(l.u) < Rc * (era <= 1 ? 0.45 : 0.6) && l.cls !== 1);
  if (!core.length) return;
  const kinds = {}, add = (k, x, z, ang) => (kinds[k] = kinds[k] || []).push([x, z, ang]);
  const W = isWater || (() => false), mains = core.filter(l => l.main || !l.real), light = U.uLight.value;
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
      if (y >= 1850 && q < 0.62) add('bench', x, z, ang);
    }
  }
  const pole = era >= 3 ? '#5c6168' : '#23262a';
  const G = {
    lampO: () => merge([box(0.22, 3.6, 0.22, '#3a2c20'), box(0.55, 0.7, 0.55, '#d8b060', 0, 3.6)]),
    lampG: () => merge([cyl(0.12, 0.2, 4.2, '#1f2326', 0, 0, 0, 6), box(0.6, 0.8, 0.6, '#efe2b0', 0, 4.2), cone(0.5, 0.4, '#1f2326', 0, 5.0, 0, 4)]),
    lampE: () => era >= 3 ? merge([cyl(0.1, 0.16, 7.5, pole, 0, 0, 0, 6), box(0.2, 0.2, 2.2, pole, 0, 7.4, -1), box(0.5, 0.18, 0.9, '#f4f0e0', 0, 7.25, -2)])
      : merge([cyl(0.12, 0.2, 5.4, '#1f2326', 0, 0, 0, 6), sph(0.42, '#f4ecd0', 0, 5.8, 0, 1, 8)]),
    stall: () => merge([box(3.2, 0.9, 1.6, '#7a5a3a'), box(3.6, 0.15, 2.2, '#c9b48a', 0, 2.2), box(0.12, 2.2, 0.12, '#5a4028', -1.6, 0, -0.9), box(0.12, 2.2, 0.12, '#5a4028', 1.6, 0, -0.9)]),
    pump: () => merge([box(0.45, 1.5, 0.45, '#4a4a48'), box(0.12, 0.12, 0.7, '#4a4a48', 0, 1.3, 0.35), cyl(0.5, 0.55, 0.35, '#6a6a66', 0, 0, 0.8, 8)]),
    barrel: () => merge([cyl(0.38, 0.38, 0.9, '#6b4a2e', 0, 0, 0, 8), cyl(0.38, 0.38, 0.9, '#6b4a2e', 0.85, 0, 0.2, 8)]),
    post: () => cyl(0.32, 0.36, 1.6, '#ffffff', 0, 0, 0, 10),
    column: () => merge([cyl(0.6, 0.65, 3.4, '#e9e3cf', 0, 0, 0, 14), cyl(0.75, 0.7, 0.35, '#2f4a3a', 0, 3.4, 0, 14), cone(0.55, 0.6, '#2f4a3a', 0, 3.75, 0, 14)]),
    k2: () => merge([box(1.0, 2.6, 1.0, '#c0231e'), box(1.1, 0.3, 1.1, '#c0231e', 0, 2.6), box(0.7, 1.5, 1.02, '#e8e2c8', 0, 0.9)]),
    booth: () => merge([box(0.9, 2.3, 0.9, '#9aa3a8'), box(0.92, 1.6, 0.92, '#c8dde6', 0, 0.5), box(1.0, 0.2, 1.0, '#3a4046', 0, 2.3)]),
    kiosk: () => merge([cyl(1.2, 1.2, 2.4, '#2f5a3a', 0, 0, 0, 8), cone(1.5, 0.9, '#2f5a3a', 0, 2.4, 0, 8), box(1.6, 0.5, 0.2, '#e8d8a8', 0, 1.6, 1.15)]),
    shelter: () => merge([box(3.6, 0.15, 1.4, '#3a4046', 0, 2.5), box(3.6, 2.4, 0.08, '#b8d0da', 0, 0, -0.65), box(0.12, 2.5, 0.12, '#3a4046', -1.75, 0, 0.6), box(0.12, 2.5, 0.12, '#3a4046', 1.75, 0, 0.6), box(2.2, 0.45, 0.4, '#6a6f75', 0, 0, -0.4)]),
    bikes: () => { const p = [box(4.8, 0.25, 0.25, '#5c6168'), box(0.3, 1.1, 0.3, '#5c6168', -2.4), box(0.3, 1.1, 0.3, '#5c6168', 2.4)];
      const wheel = (x, z, col) => at(paint(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 10), col), x, 0.36, z, 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) { const x = -2 + i, col = ['#3a8a5a', '#2a6db0', '#c43b2c'][i % 3]; p.push(wheel(x, 0.35, '#202326'), wheel(x, 1.45, '#202326'), at(paint(new THREE.BoxGeometry(0.06, 0.08, 1.1), col), x, 0.75, 0.9), box(0.06, 0.4, 0.06, col, x, 0.75, 0.5), box(0.4, 0.06, 0.06, '#202326', x, 1.15, 1.35)); }
      return merge(p); },
    cafe: () => { const p = []; for (const [a, b] of [[-1.3, 0], [1.3, 0]]) p.push(cyl(0.4, 0.4, 0.75, '#e8e2d8', a, 0, b, 8), cyl(0.04, 0.04, 2.2, '#5a4a3a', a, 0, b, 4), cone(1.3, 0.5, ['#c43b2c', '#e8e2d8'][a < 0 ? 0 : 1], a, 2.1, b, 8)); return merge(p); },
    bench: () => merge([box(1.8, 0.1, 0.5, '#6b4a2e', 0, 0.45), box(1.8, 0.45, 0.08, '#6b4a2e', 0, 0.55, -0.22), box(0.08, 0.45, 0.45, '#2a2a2a', -0.8), box(0.08, 0.45, 0.45, '#2a2a2a', 0.8)]),
  };
  let total = 0; const seen = [];
  for (const [k, arr] of Object.entries(kinds)) {
    const n = Math.min(arr.length, k.startsWith('lamp') ? (PHONE ? 900 : 2200) : 500); if (!n) continue;
    const m = new THREE.InstancedMesh(G[k](), materials().v, n); m.castShadow = !k.startsWith('lamp') && !PHONE; m.receiveShadow = false;
    for (let i = 0; i < n; i++) { const [x, z, a] = arr[Math.floor(i * arr.length / n)]; M4.compose(P3.set(x, 0.3, z), Q.setFromEuler(E.set(0, a, 0)), S3.set(1, 1, 1)); m.setMatrixAt(i, M4); if (k === 'post') m.setColorAt(i, CC.set(pbCol)); }
    root.add(m); total += n; seen.push(k);
  }
  const has = k => seen.includes(k), bits = [];
  if (has('stall')) bits.push('market stalls'); if (has('pump')) bits.push('street pumps');
  if (has('post')) bits.push(uk ? (y >= 1859 && y < 1874 ? 'green pillar boxes (1859–74)' : 'red pillar boxes') : cc === 'USA' ? (y < 1955 ? 'green mail boxes' : y < 1971 ? 'red-white-blue mail boxes' : 'blue mail boxes') : 'post boxes');
  if (has('column')) bits.push(cc === 'FRA' ? 'Morris advertising columns' : 'advertising columns');
  if (has('k2')) bits.push('red telephone kiosks'); if (has('booth')) bits.push('phone booths'); if (has('kiosk')) bits.push('newspaper kiosks');
  if (has('shelter')) bits.push('bus shelters'); if (has('bikes')) bits.push('bike-share docks'); if (has('cafe')) bits.push('café terraces'); if (has('bench')) bits.push('benches');
  if (bits.length) built.notes.push('Street furniture: ' + bits.join(', '));
}
let _coreMats = null;
function coreMats() { // facade materials for merged real-building meshes (vertex colours instead of instance colours)
  if (_coreMats) return _coreMats;
  const st = facadeMat({ mull: 0.7, floorH: 3.8, colW: 3.4, winW: 0.46, winH: 0.52, glass: '#2b3440', lit: 0.55, warm: '#ffd590', env: 0.8 }), gl = facadeMat({ floorH: 3.9, colW: 2.6, winW: 0.82, winH: 0.66, glass: '#3b5a78', lit: 0.32, warm: '#fff0cc', rough: 0.4, metal: 0.4, env: 1.4, glassy: 1 });
  st.vertexColors = true; gl.vertexColors = true; return (_coreMats = { stone: st, glass: gl });
}
function glowTex() { if (glowTex.t) return glowTex.t; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (glowTex.t = new THREE.CanvasTexture(cv)); }
function puffTex() { if (puffTex.t) return puffTex.t; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); for (let k = 0; k < 7; k++) { const a = k * 0.9, d = k ? 14 : 0, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr = k ? 30 : 40, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } return (puffTex.t = new THREE.CanvasTexture(cv)); }

// ---------- boats, smoke, clouds, drones ----------
function shipGeo(era, kind) {
  if (kind === 'sail') return merge([box(5, 3, 22, '#5a3a24', 0, -1), box(5.2, 0.6, 22.2, '#2a1e14', 0, 1.9), cyl(0.3, 0.3, 20, '#3a2a1a', 0, 2, -5, 6), cyl(0.3, 0.3, 24, '#3a2a1a', 0, 2, 2, 6), cyl(0.3, 0.3, 16, '#3a2a1a', 0, 2, 8, 6),
    box(0.3, 9, 7, '#efe8d8', 0, 8, -5), box(0.3, 11, 8, '#efe8d8', 0, 9, 2), box(0.3, 7, 6, '#efe8d8', 0, 7, 8)]);
  if (kind === 'steam') return merge([box(6, 3, 30, '#2a2a2e', 0, -1), box(6.2, 0.8, 30.2, '#8a2a24', 0, -1.2), box(4.5, 3, 10, '#e8e0d0', 0, 2, 2), cyl(1, 1.1, 6, '#c8a040', 0, 5, -2, 10), cyl(1.05, 1.05, 1.2, '#1a1a1a', 0, 10.5, -2, 10), cyl(0.2, 0.2, 14, '#3a2a1a', 0, 2, 10, 6)]);
  if (kind === 'container') { const parts = [box(16, 6, 110, '#24384c', 0, -2), box(16.2, 1, 110.2, '#8a2a24', 0, -2.4), box(14, 12, 10, '#f2f2f2', 0, 4, 46)]; const cols = ['#c43b2c', '#2a6db0', '#e8a33a', '#3c8a5a', '#8a8f96', '#6b3a8a'];
    for (let k = 0; k < 8; k++) for (let h = 0; h < 3; h++) parts.push(box(14, 2.6, 11, cols[(k * 3 + h) % cols.length], 0, 4 + h * 2.7, -42 + k * 11.5)); return merge(parts); }
  if (kind === 'barge') return merge([box(4.5, 1.8, 28, '#3a2a1a', 0, -0.8), box(4, 1.4, 18, '#7a6a48', 0, 1, -3), box(3, 2.6, 4, '#e8e0d0', 0, 1, 10)]);
  if (kind === 'tour') return merge([box(5.5, 1.8, 30, '#f2f2f2', 0, -0.8), box(4.8, 2.4, 22, '#9ec9d8', 0, 1, 0), box(5.6, 0.3, 30.1, '#1f3c6b', 0, 0.4)]);
  if (kind === 'ferry') return merge([box(9, 3, 40, '#f2f2f2', 0, -1), box(9.1, 1, 40.1, '#1f3c6b', 0, -1), box(7.5, 5, 26, '#f2f2f2', 0, 2), box(7.6, 1.2, 26.1, '#26303a', 0, 4.2), box(3, 3, 3, '#f2c94c', 0, 7, -6)]);
  return merge([box(7, 2.5, 30, '#f4f6f6', 0, -1), box(6, 3, 14, '#dfe8ea', 0, 1.5, 2), box(7.2, 0.4, 14, '#2a6db0', 0, 4.6, 2)]); // electric ferry with solar roof
}
function boats(era, Rc, site, isWater, r, port) {
  const kinds = !site.water ? (era <= 1 ? ['barge', 'barge', 'sail'] : era === 2 ? ['barge', 'steam'] : era === 3 ? ['tour', 'barge'] : ['eferry', 'tour'])
    : era === 0 || built.y < 1820 ? ['sail'] : era === 1 ? ['sail', 'steam', 'steam'] : era === 2 ? ['steam', 'steam', 'ferry'] : era === 3 ? (built.y >= 1970 ? ['container', 'ferry', 'ferry'] : ['steam', 'ferry', 'ferry']) : ['eferry', 'container'];
  const n = (port ? 10 : 4) + Math.round(Rc / 200), byKind = {};
  for (let i = 0; i < n; i++) { const k = kinds[i % kinds.length]; (byKind[k] = byKind[k] || []).push(i); }
  for (const k in byKind) {
    const cnt = byKind[k].length, m = new THREE.InstancedMesh(shipGeo(era, k), materials().v, cnt), ag = []; m.castShadow = true;
    const rivs = (built.geo.rivers || []).filter(rv => rv.pts.length > 1);
    for (let i = 0; i < cnt; i++) { let ok = false, cx = 0, cz = 0, ax = 1, az = 0, rad = 200, path = null;
      for (let t = 0; t < 80 && !ok; t++) {
        if (!site.water && rivs.length) { const rv = rivs[Math.floor(r() * rivs.length)], j = Math.floor(r() * (rv.pts.length - 1)), [x0, z0] = rv.pts[j]; if (Math.hypot(x0, z0) > Rc * 2) continue; path = rv.pts; cx = x0; cz = z0; ok = isWater(cx, cz); if (ok) ag.push({ i, path, s: j + r(), dir: r() < 0.5 ? 1 : -1, sp: 0.25 + r() * 0.3 }); continue; }
        const a = r() * 6.283, d = Rc * (0.3 + r() * 2.0); cx = Math.cos(a) * d; cz = Math.sin(a) * d; const b2 = r() * 6.283; ax = Math.cos(b2); az = Math.sin(b2); rad = 80 + r() * 380;
        ok = [-1, -0.5, 0, 0.5, 1].every(f => isWater(cx + ax * rad * f, cz + az * rad * f)); if (ok) ag.push({ i, cx, cz, ax, az, rad, ph: r() * 6.28, sp: (k === 'sail' ? 0.05 : 0.08) * (0.6 + r() * 0.8) * (300 / rad) }); }
    }
    root.add(m);
    if (k === 'steam') ag.forEach(a => emitters.push({ ref: a, h: 14, kind: 'steam' }));
    systems.push({ update: (dt, t) => { for (const a of ag) { let x, z, heading;
      if (a.path) { a.s += a.dir * a.sp * dt; if (a.s <= 0 || a.s >= a.path.length - 1.001) { a.dir *= -1; a.s = Math.max(0, Math.min(a.path.length - 1.001, a.s)); } const j = Math.floor(a.s), f = a.s - j, [x0, z0] = a.path[j], [x1, z1] = a.path[j + 1]; x = x0 + (x1 - x0) * f; z = z0 + (z1 - z0) * f; heading = Math.atan2((x1 - x0) * a.dir, (z1 - z0) * a.dir); a.x = x; a.z = z;
        M4.compose(P3.set(x, 1, z), Q.setFromEuler(E.set(0, heading, 0)), S3.set(0.8, 0.8, 0.8)); m.setMatrixAt(a.i, M4); continue; }
      const s = Math.sin(t * a.sp + a.ph); x = a.cx + a.ax * s * a.rad; z = a.cz + a.az * s * a.rad; heading = Math.atan2(a.ax, a.az) + (Math.cos(t * a.sp + a.ph) < 0 ? Math.PI : 0);
      a.x = x; a.z = z; if (!built.isWater(x, z)) { continue; } M4.compose(P3.set(x, 1 + Math.sin(t * 1.3 + a.ph) * 0.2, z), Q.setFromEuler(E.set(0, heading, Math.sin(t + a.ph) * 0.02)), S3.set(1, 1, 1)); m.setMatrixAt(a.i, M4); }
      for (let i = 0; i < cnt; i++) if (!ag.find(a => a.i === i)) { M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; } });
  }
  if (!site.water) { built.notes.push(era <= 2 ? 'River barges' : era === 3 ? 'River barges and tour boats' : 'Electric river boats (projected)'); return; }
  built.notes.push(era === 0 || built.y < 1820 ? 'Sailing ships in the harbour' : era === 1 ? 'Sail and the first steamships' : era === 2 ? 'Steamships and ferries' : era === 3 ? (built.y >= 1970 ? 'Container ships and ferries' : 'Cargo steamers and ferries') : 'Electric ferries (projected)');
}
let emitters = [];
function smoke() {
  const N = 900, pos = new Float32Array(N * 3), life = new Float32Array(N), src = new Int16Array(N).fill(-1), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 64, map: puffTex(), color: '#b8b4ae', transparent: true, opacity: 0.7, depthWrite: false });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; root.add(pts);
  let k = 0, acc = 0;
  systems.push({ update: (dt, t) => {
    const em = emitters; if (!em.length) { pts.visible = false; return; } pts.visible = true;
    acc += dt * Math.min(240, em.length * 9);
    while (acc > 1) { acc--; const e = em[Math.floor(Math.random() * em.length)], x = e.ref ? e.ref.x : e.x, z = e.ref ? e.ref.z : e.z; if (x == null) continue;
      pos[k * 3] = x + (Math.random() - 0.5) * 2; pos[k * 3 + 1] = e.h; pos[k * 3 + 2] = z + (Math.random() - 0.5) * 2; life[k] = 0; src[k] = 1; k = (k + 1) % N; }
    for (let i = 0; i < N; i++) { if (src[i] < 0) continue; life[i] += dt; pos[i * 3] += dt * (6 + life[i] * 2); pos[i * 3 + 1] += dt * 7; pos[i * 3 + 2] += dt * 2.5; if (life[i] > 9) { src[i] = -1; pos[i * 3 + 1] = -999; } }
    g.attributes.position.needsUpdate = true; mat.color.set(built.era <= 1 ? '#8a8680' : built.era === 2 ? '#a8a49e' : '#e8e8e8').multiplyScalar(1 - U.uNight.value * 0.82);
  } });
}
function clouds(r, Rc) {
  const n = 14, mat = new THREE.SpriteMaterial({ map: puffTex(), color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }), arr = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(mat); const sc = 600 + r() * 900; s.scale.set(sc, sc * 0.45, 1); s.position.set((r() - 0.5) * 6000, 650 + r() * 500, (r() - 0.5) * 6000); root.add(s); arr.push(s); }
  systems.push({ update: (dt) => { for (const s of arr) { s.position.x += dt * 12; if (s.position.x > 3500) s.position.x = -3500; } mat.color.setScalar(1 - U.uNight.value * 0.8); } });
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
  const flag = (x, h, z) => { const pole = mk([cyl(0.25, 0.3, h, '#d8d8d8', x, 0, z, 6)]); const f = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.5, 8, 1), new THREE.MeshStandardMaterial({ color: flagCol, side: THREE.DoubleSide, roughness: 0.8 }));
    f.position.set(x + 3.6, h - 2.5, z); const p0 = f.geometry.attributes.position.array.slice(); systems.push({ update: (dt, t) => { const a = f.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const px = p0[i * 3]; a.array[i * 3 + 2] = Math.sin(px * 0.9 - t * 5) * 0.5 * (px + 3.5) / 7; } a.needsUpdate = true; } }); const gg = new THREE.Group(); gg.add(pole, f); return gg; };
  // --- government ---
  K.GOV = (x, z) => {
    if (site.faith === 'east' && era <= 1) { // palace hall on a stone terrace, double-eaved roof (imperial yellow tiles in China)
      const roof = c.c === 'CHN' ? '#c9a23a' : '#4a4f55', red = c.c === 'JPN' ? '#efe6d3' : '#a8322a', q = [box(74, 4, 46, '#e8e2d2'), box(66, 1.2, 40, '#d6cfbd', 0, 4), box(56, 11, 28, red, 0, 5), prism(64, 6, 36, roof).translate(0, 16, 0), box(42, 6, 18, red, 0, 21), prism(52, 8, 26, roof).translate(0, 27, 0), box(14, 5, 6, '#e8e2d2', 0, 0, 24)];
      for (let k = -4; k <= 4; k++) q.push(cyl(0.9, 0.9, 11, '#7a2a22', k * 6.4, 5, 14.5, 8));
      return grp(x, z, mk(q), flag(0, 44, 0)); }
    if (era <= 1 && (site.faith === 'south' || ['PAK', 'AFG', 'BGD'].includes(c.c))) { // red sandstone fort-palace with a marble dome and corner pavilions
      const rs = '#b5553f', mb = '#efe6d3', q = [box(64, 14, 38, rs), box(66, 2, 40, '#9a4634', 0, 14), box(16, 20, 5, '#c2664c', 0, 0, 19), box(7, 13, 5.4, '#3a2a22', 0, 0, 19.2), cyl(9, 9, 6, mb, 0, 16), sph(10, mb, 0, 25, 0, 1.15), cone(1, 5, '#d4a52a', 0, 35)];
      for (const [mx, mz] of [[-28, -15], [28, -15], [-28, 15], [28, 15]]) q.push(cyl(3, 3, 5, mb, mx, 16, mz, 8), sph(3.4, mb, mx, 22, mz, 1.1));
      return grp(x, z, mk(q), flag(0, 50, 0)); }
    if (era <= 1 && site.faith === 'islam') { // palace behind crenellated walls: a tall tiled gateway (pishtaq), an arcaded audience hall and its dome
      const sand = '#e3cfa6', dark = '#3a2c22', tile = ['IRN', 'UZB', 'AFG', 'IRQ'].includes(c.c) ? '#3f9fa6' : ['MAR', 'DZA', 'TUN', 'LBY'].includes(c.c) ? '#2f7d5a' : '#8a949a';
      const q = [box(78, 7, 54, sand)];
      for (let k = -9; k <= 9; k += 2) q.push(box(2.4, 2.2, 2.4, sand, k * 4.2, 7, -27), box(2.4, 2.2, 2.4, sand, k * 4.2, 7, 27)); // merlons
      for (let k = -6; k <= 6; k += 2) q.push(box(2.4, 2.2, 2.4, sand, -39, 7, k * 4.2), box(2.4, 2.2, 2.4, sand, 39, 7, k * 4.2));
      for (const [tx, tz] of [[-39, -27], [39, -27], [-39, 27], [39, 27]]) q.push(cyl(4, 4.4, 11, sand, tx, 0, tz, 10), cyl(4.8, 4.8, 1.2, '#cdb88e', tx, 11, tz, 10));
      q.push(box(22, 22, 7, sand, 0, 0, 27.5), box(14, 15, 1, tile, 0, 4, 31.2), box(8, 11, 1.2, dark, 0, 0, 31.6), box(4, 3, 1.2, dark, 0, 11, 31.6)); // gateway, tiled frame, arch
      q.push(box(46, 13, 24, '#efe2c4', 0, 7, -4), box(48, 1.2, 26, '#cdb88e', 0, 20, -4));
      for (let k = -5; k <= 5; k++) q.push(box(2.6, 7, 0.8, dark, k * 4, 9, 8.3)); // arcade
      q.push(cyl(9, 9, 6, '#efe2c4', 0, 21, -4, 16), sph(9.6, tile, 0, 27, -4, 1.25), cyl(0.5, 0.5, 4, '#d4b44a', 0, 38, -4, 6));
      return grp(x, z, mk(q), flag(0, 48, -4)); }
    const p = [box(60, 16, 34, stone), box(62, 1.5, 36, '#bfb39c', 0, 16), cyl(12, 12, 14, stone, 0, 17), hemiG(12.5, era >= 2 ? '#d9dfe0' : '#8fa39a', 0, 31), cyl(2, 2, 6, stone, 0, 42.5), cone(2.4, 4, '#c9a24a', 0, 48)];
    for (let k = -3; k <= 3; k++) p.push(cyl(0.9, 1, 14, '#efe8d8', k * 4.2, 0, 19, 8)); p.push(box(30, 3, 6, stone, 0, 14, 19)); p.push(prism(30, 5, 6, stone).translate(0, 17, 19));
    return grp(x, z, mk(p), flag(0, 58, 0)); };
  K.HALL = (x, z) => { const p = [box(34, 14, 20, stone), prism(34, 8, 20, PAL.roof[site.reg][0]).translate(0, 14, 0), box(6, 30, 6, stone, 0, 0, -13), cone(4.4, 10, PAL.roof[site.reg][0], 0, 30, -13, 4)]; return grp(x, z, mk(p), flag(0, 44, -13)); };
  K.hall = K.HALL;
  // --- faith ---
  K.FAITH = (x, z, sc = 1) => {
    let p;
    if (site.faith === 'east') { // temple hall with a five-storey pagoda
      p = [box(34, 2, 24, '#c9c2b4', 0, 0, 8), box(30, 9, 18, '#b23a2a', 0, 2, 8), cone(26, 7, '#4a4f55', 0, 11, 8, 4).rotateY(Math.PI / 4), box(8, 3, 6, '#efe6d3', 0, 2, 18)];
      for (let i = 0; i < 5; i++) { const w = 13 - i * 1.9; p.push(box(w, 6, w, i % 2 ? '#efe6d3' : '#b23a2a', 0, i * 8, -16), cone(w * 1.05, 2.6, '#4a4f55', 0, i * 8 + 6, -16, 4).rotateY(Math.PI / 4)); }
      p.push(cyl(0.3, 0.5, 9, '#d4b44a', 0, 40, -16, 6)); }
    else if (site.faith === 'south') { // temple: pillared hall and a stepped tower
      const st = '#e2c9a0'; p = [box(30, 3, 46, '#cdb58c'), box(24, 9, 22, st, 0, 3, 10), box(27, 1.6, 25, '#cdb58c', 0, 12, 10)];
      for (let i = 0; i < 7; i++) { const w = 18 - i * 2.2; p.push(box(w, 5, w, i % 2 ? '#d6b98c' : st, 0, 3 + i * 5, -12)); }
      p.push(sph(2.6, '#d4a52a', 0, 40, -12, 1.2)); for (const sx of [-10, 10]) p.push(cyl(1, 1.1, 9, '#f0e6d0', sx, 3, 22, 8)); }
    else if (site.faith === 'islam') { p = [box(34, 14, 34, '#e9dcc0'), cyl(13, 15, 5, '#e9dcc0', 0, 14), hemiG(14, '#8fb0b8', 0, 19), cone(1.2, 3, '#d4b44a', 0, 33)];
      for (const [mx, mz] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) p.push(cyl(1.6, 1.8, 46, '#f0e6d0', mx, 0, mz, 10), cyl(2.4, 2.4, 1.4, '#e0d2b4', mx, 36, mz, 10), cone(1.8, 8, '#8fb0b8', mx, 46, mz, 10)); }
    else if (site.faith === 'ortho') { p = [box(26, 18, 30, '#f2ece0'), cyl(6, 6, 10, '#f2ece0', 0, 18), sph(7.5, '#d4a52a', 0, 33, 0, 1.3), cone(3, 9, '#d4a52a', 0, 40)];
      for (const [mx, mz] of [[-9, -10], [9, -10], [-9, 10], [9, 10]]) p.push(cyl(3.2, 3.2, 6, '#f2ece0', mx, 18, mz), sph(4.2, '#3f6b5a', mx, 28, mz, 1.3), cone(1.6, 5, '#d4a52a', mx, 33, mz)); }
    else if (era >= 1 && (site.reg === 'na' || r() < 0.3)) { p = [box(18, 16, 40, stone), prism(18, 10, 40, '#5b5f66').rotateY(Math.PI / 2).translate(0, 16, 0), box(10, 34, 10, stone, 0, 0, -24), cone(6, 34, '#5b5f66', 0, 34, -24, 8)]; }
    else { p = [box(24, 22, 56, stone), prism(24, 12, 56, '#5b5f66').rotateY(Math.PI / 2).translate(0, 22, 0), box(28, 12, 14, stone, 0, 0, 0), box(10, 52, 10, stone, -8, 0, -30), box(10, 52, 10, stone, 8, 0, -30), cone(5.6, 26, '#5b5f66', -8, 52, -30, 8), cone(5.6, 26, '#5b5f66', 8, 52, -30, 8)]; }
    const m = mk(p); m.scale.setScalar(sc); return grp(x, z, m); };
  // --- culture: opera house / theatre ---
  K.CULTURE = (x, z) => {
    if (era <= 1 && (site.faith === 'east' || site.faith === 'south')) { // an open-fronted playhouse: raised stage hall under a tiled roof
      const east = site.faith === 'east', wall = east ? '#8e3a2c' : '#e2c9a0', roof = east ? '#4a4f55' : '#a9553a', q = [box(46, 3, 34, '#d9d2c0'), box(34, 10, 22, wall, 0, 3, -3), prism(42, 7, 28, roof).translate(0, 13, -3), box(22, 1.2, 10, '#b89a6a', 0, 3, 12)];
      for (const sx of [-10, 10]) q.push(cyl(0.8, 0.8, 9, east ? '#7a2a22' : '#f0e6d0', sx, 4.2, 16, 8)); q.push(prism(26, 4, 12, roof).translate(0, 13.2, 12));
      return grp(x, z, mk(q)); }
    if (era <= 1 && site.faith === 'islam') { // a garden pavilion (talar) for music and poetry: slender wooden columns under a flat roof, facing a long pool
      const tile = ['IRN', 'UZB', 'AFG', 'IRQ'].includes(c.c) ? '#3f9fa6' : '#2f7d5a', q = [box(52, 0.4, 48, '#5f8a4c'), box(10, 0.6, 26, '#3f7f9a', 0, 0.2, 13), box(36, 3, 20, '#e3cfa6', 0, 0, -12), box(30, 11, 8, '#efe2c4', 0, 3, -18), box(12, 8, 0.8, tile, 0, 4, -13.8), box(38, 1.6, 22, '#8a6a48', 0, 13, -12)];
      for (let k = -3; k <= 3; k++) q.push(cyl(0.6, 0.7, 10, '#a07a52', k * 5, 3, -3, 8)); return grp(x, z, mk(q)); }
    const p = [box(46, 18, 36, '#e8dcc0'), box(48, 2, 38, '#c9b79a', 0, 18), hemiG(11, era >= 2 ? '#7fa596' : '#9a8a6a', 0, 20), box(30, 6, 8, '#e8dcc0', 0, 0, 22)];
    for (let k = -4; k <= 4; k++) p.push(cyl(0.8, 0.9, 14, '#f4ecd8', k * 3.4, 4, 21, 8)); for (const s of [-1, 1]) p.push(sph(1.6, '#d4a52a', s * 18, 22, 14)); return grp(x, z, mk(p)); };
  // --- campus ---
  K.CAMPUS = (x, z) => { const p = [box(70, 0.4, 70, '#5f8a4c', 0, 0)]; const bc = era >= 3 && site.reg === 'na' ? '#9a4f3a' : stone;
    for (const [bx, bz, w, d] of [[0, -30, 60, 12], [0, 30, 60, 12], [-30, 0, 12, 46], [30, 0, 12, 46]]) { p.push(box(w, 12, d, bc, bx, 0, bz)); p.push(prism(w, 5, d, '#5b5f66').translate(bx, 12, bz)); }
    p.push(box(7, 34, 7, bc, 0, 0, -30), cone(5, 8, '#5b5f66', 0, 34, -30, 4), cyl(2.6, 2.6, 0.5, '#f2f2f2', 0, 28, -33.6, 16).rotateX(Math.PI / 2));
    const m = mk(p); return grp(x, z, m); };
  // --- industry ---
  K.INDUSTRY = (x, z) => { const p = [], chim = []; const brick = era >= 3 ? '#9a9a96' : '#8e4b36';
    for (let k = 0; k < 4; k++) { p.push(box(16, 12, 60, brick, k * 18 - 27, 0, 0)); for (let s = 0; s < 6; s++) p.push(prism(16, 5, 10, '#4a4f55').rotateY(Math.PI / 2).translate(k * 18 - 27, 12, s * 10 - 25)); }
    const nC = era <= 2 ? 3 : era === 3 ? 2 : 0; for (let k = 0; k < nC; k++) { const cx = k * 16 - 16, cz = 40; p.push(cyl(2, 3, 48 + k * 8, era <= 2 ? '#7a3f2e' : '#b0b0ac', cx, 0, cz, 10)); chim.push([cx, 48 + k * 8, cz]); }
    if (era >= 3) p.push(cyl(9, 9, 22, '#c9ccd1', 30, 0, 40, 16), cyl(9, 9, 22, '#c9ccd1', 30, 0, 18, 16));
    if (era === 4) { for (let k = 0; k < 4; k++) p.push(box(16, 0.6, 60, '#20406a', k * 18 - 27, 17.5, 0)); }
    const g = grp(x, z, mk(p)); chim.forEach(([cx, h, cz]) => emitters.push({ x: x + cx, z: z + cz, h })); if (nC) built.notes.push(era <= 1 ? 'Coal smoke from the mills' : era === 2 ? 'Factory smokestacks' : 'Industrial plant'); if (era === 4) built.notes.push('Solar-roofed clean factories (projected)'); return g; };
  K.MOTOR = (x, z) => { const p = [box(90, 14, 50, era >= 3 ? '#c9ccd1' : '#8e4b36', 0, 0, -20), box(92, 1, 52, '#6a6f75', 0, 14, -20)]; const cars = ['#c43b2c', '#2a6db0', '#f2f2f2', '#1f2328', '#c9ccd1'];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) p.push(box(1.8, 1.4, 4, cars[(i + j) % 5], -40 + i * 7, 0, 18 + j * 6));
    const track = new THREE.Mesh(new THREE.TorusGeometry(46, 3, 4, 48), new THREE.MeshStandardMaterial({ color: '#3a3b3f' })); track.rotation.x = -Math.PI / 2; track.position.set(0, 0.3, 90); track.scale.set(1, 0.45, 1);
    if (era <= 1) return null; if (era >= 2) emitters.push({ x: x + 30, z: z - 40, h: 30 }); built.notes.push('Car factory with finished cars in the yard and a test track'); return grp(x, z, mk(p), track); };
  K.RAIL = (x, z) => { const p = [box(70, 16, 24, era >= 2 ? '#b8ad98' : '#9b5a3f'), cyl(12, 12, 70, '#3c4c5a', 0, 8, 0, 16).rotateZ(Math.PI / 2).translate(0, 4, 0)]; for (let k = -3; k <= 3; k++) p.push(box(6, 22, 26, '#b8ad98', k * 11, 0, 0)); return grp(x, z, mk(p)); };
  K.ENERGY = (x, z) => { const p = [];
    if (era === 4) { for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) p.push(at(paint(new THREE.BoxGeometry(10, 0.3, 6), '#1f3c6b'), -40 + i * 11, 2, -18 + j * 8, -0.35)); built.notes.push('Solar farm (projected)'); return grp(x, z, mk(p, true)); }
    for (let k = 0; k < 5; k++) { const dx = (k % 3) * 22 - 22, dz = Math.floor(k / 3) * 26 - 12; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(at(paint(new THREE.CylinderGeometry(0.3, 0.3, 26, 4), '#2a2a2a'), dx + a * 2.5, 13, dz + b * 2.5, b * 0.1, 0, -a * 0.1)); p.push(box(1.2, 1.2, 1.2, '#2a2a2a', dx, 26, dz)); }
    if (era >= 2) for (let k = 0; k < 4; k++) p.push(cyl(7, 7, 10, '#e8e8e4', 40 + (k % 2) * 16, 0, -12 + Math.floor(k / 2) * 16, 18));
    if (era >= 3) { p.push(cyl(1, 1, 40, '#6a6f75', -40, 0, 20, 8)); emitters.push({ x: x - 40, z: z + 20, h: 42 }); }
    built.notes.push(era >= 2 ? 'Oil field and storage tanks' : 'Coal and energy works'); return grp(x, z, mk(p)); };
  K.MIL = (x, z) => { const p = []; const n = 5, rr = 32; for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n, a2 = (k + 1) * Math.PI * 2 / n, mx = (Math.cos(a) + Math.cos(a2)) / 2 * rr, mz = (Math.sin(a) + Math.sin(a2)) / 2 * rr, len = 2 * rr * Math.sin(Math.PI / n);
    p.push(at(paint(new THREE.BoxGeometry(len, 8, 4), '#9a8a6a'), mx, 4, mz, 0, -(a + a2) / 2 + Math.PI / 2)); p.push(at(paint(new THREE.ConeGeometry(9, 8, 4), '#8a7a5a'), Math.cos(a) * (rr + 4), 4, Math.sin(a) * (rr + 4), 0, a)); }
    p.push(box(20, 8, 10, '#b5a27a')); return grp(x, z, mk(p), flag(0, 26, 0)); };
  K.ENT = (x, z) => { const p = []; if (era <= 1) { p.push(cyl(30, 30, 10, '#c9b79a', 0, 0, 0, 24)); return grp(x, z, mk(p)); }
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(48, 36, 18, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#d8d8d8', side: THREE.DoubleSide, roughness: 0.7 })); bowl.position.y = 9; bowl.castShadow = true;
    const pitch = new THREE.Mesh(new THREE.CircleGeometry(34, 40), new THREE.MeshStandardMaterial({ color: '#4f8a3c' })); pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.5; pitch.scale.set(1, 0.65, 1);
    for (const [a, b] of [[-40, -30], [40, -30], [-40, 30], [40, 30]]) p.push(cyl(0.8, 1, 34, '#c9ccd1', a, 0, b, 6), box(6, 3, 1, '#ffffff', a, 34, b));
    const lights = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-40, 36, -30, 40, 36, -30, -40, 36, 30, 40, 36, 30], 3)), new THREE.PointsMaterial({ size: 40, map: glowTex(), color: '#f4f8ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    systems.push({ update: () => { lights.material.opacity = U.uNight.value; } }); built.notes.push('Stadium (floodlit at night)'); return grp(x, z, bowl, pitch, mk(p), lights); };
  K.MEDIA = (x, z) => { if (era <= 1) return grp(x, z, mk([box(20, 12, 16, '#c9b79a')]));
    const p = [box(24, 18, 18, '#b9c3c8')]; for (let k = 0; k < 10; k++) p.push(cyl(2.4 - k * 0.2, 2.6 - k * 0.2, 14, k % 2 ? '#c43b2c' : '#f2f2f2', 0, 18 + k * 14, 0, 6));
    const beacon = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 162, 0], 3)), new THREE.PointsMaterial({ size: 26, map: glowTex(), color: '#ff3030', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    systems.push({ update: (dt, t) => { beacon.material.opacity = (Math.sin(t * 3) > 0 ? 1 : 0.15) * (0.4 + U.uNight.value * 0.6); } }); return grp(x, z, mk(p), beacon); };
  K.PHARMA = (x, z) => { const p = [box(50, 14, 30, '#eef0ee', 0, 0, 0), box(30, 22, 20, '#e6ecee', 30, 0, 18), hemiG(9, '#c9d6de', -12, 14, 0), hemiG(7, '#c9d6de', 12, 14, 0)]; return grp(x, z, mk(p, true)); };
  K.TECH = (x, z) => { if (era <= 2) return grp(x, z, mk([box(40, 12, 24, '#b8ad98')]));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(34, 8, 8, 56), materials().glass); ring.rotation.x = -Math.PI / 2; ring.position.y = 8; ring.scale.set(1, 1, 1.6); ring.castShadow = true;
    const p = [box(70, 0.4, 70, '#5f8a4c')]; for (let k = 0; k < 4; k++) p.push(box(14, 10, 22, '#dfe6ea', -60 + k * 2, 0, -50 + k * 30)); built.notes.push('Tech campus'); return grp(x, z, mk(p, true), ring); };
  K.MINING = (x, z) => { const p = [cone(26, 22, '#5a4f44', -20, 0, 10, 9), cone(18, 15, '#6a5f54', 18, 0, -14, 9), box(10, 8, 10, '#8a7a5a', 0, 0, 0)]; for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) p.push(at(paint(new THREE.CylinderGeometry(0.4, 0.4, 30, 4), '#3a3a3a'), a, 15, b)); p.push(cyl(3, 3, 0.8, '#3a3a3a', 0, 30, 0, 12)); return grp(x, z, mk(p)); };
  K.PORTX = null;
  // --- walls ---
  K.walls = (root, rad, inside, isWater) => { const p = []; const n = 64; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, a2 = (k + 1) / n * Math.PI * 2, x1 = Math.cos(a) * rad, z1 = Math.sin(a) * rad, x2 = Math.cos(a2) * rad, z2 = Math.sin(a2) * rad;
      if (isWater(x1, z1) || isWater(x2, z2)) continue; const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, len = Math.hypot(x2 - x1, z2 - z1) + 1; p.push(at(paint(new THREE.BoxGeometry(len, 9, 3), '#a89a7c'), mx, 4.5, mz, 0, -Math.atan2(z2 - z1, x2 - x1)));
      if (k % 6 === 0) p.push(cyl(5, 5.5, 14, '#a1937a', x1, 0, z1, 10), cone(6, 6, PAL.roof[site.reg][0], x1, 14, z1, 10)); }
    if (p.length) { const m = mk(p); root.add(m); } };
  // --- port ---
  K.port = (root, Rc, built, systems, reserve, isWater, r) => {
    const p = [], spots = [];
    for (let k = 0; k < 900 && spots.length < 7; k++) { const a = r() * 6.283, d = Rc * (0.15 + r() * 1.0), x = Math.cos(a) * d, z = Math.sin(a) * d; if (isWater(x, z)) continue;
      for (let q = 0; q < 8; q++) { const dx = Math.cos(q * 0.785), dz = Math.sin(q * 0.785); if (isWater(x + dx * 22, z + dz * 22) && isWater(x + dx * 60, z + dz * 60) && !isWater(x - dx * 25, z - dz * 25)) {
        if (spots.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > 90)) spots.push([x, z, dx, dz]); break; } } }
    for (const [sx, sz, dx, dz] of spots) {
      const ang = Math.atan2(dx, dz), L = era >= 3 ? 90 : 50, px = -dz, pz = dx;
      p.push(at(paint(new THREE.BoxGeometry(era >= 3 ? 30 : 10, 2.4, L), era >= 2 ? '#8a8680' : '#6b5440'), sx + dx * L / 2, 0.8, sz + dz * L / 2, 0, ang));
      p.push(at(paint(new THREE.BoxGeometry(26, 10, 14), era >= 2 ? '#9b5a3f' : '#7a5a44'), sx - dx * 14, 5, sz - dz * 14, 0, ang));
      if (era >= 3 && built.y >= 1970) { for (let c2 = 0; c2 < 2; c2++) { const cx = sx + dx * (20 + c2 * 35), cz = sz + dz * (20 + c2 * 35); for (const o of [-1, 1]) p.push(at(paint(new THREE.BoxGeometry(1.2, 40, 1.2), '#c43b2c'), cx + px * o * 6, 20, cz + pz * o * 6));
          p.push(at(paint(new THREE.BoxGeometry(2, 2, 60), '#c43b2c'), cx, 41, cz, 0, ang)); }
        const cols = ['#c43b2c', '#2a6db0', '#e8a33a', '#3c8a5a', '#8a8f96']; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) p.push(at(paint(new THREE.BoxGeometry(5, 5, 12), cols[(i + j * 2) % 5]), sx - dx * (30 + j * 6) + px * (i - 3) * 6, 2.5 + (i % 2) * 5, sz - dz * (30 + j * 6) + pz * (i - 3) * 6, 0, ang)); }
      else if (era >= 1) { p.push(at(paint(new THREE.BoxGeometry(1, 22, 1), era >= 2 ? '#3a3a3a' : '#5a3a24'), sx + dx * 10, 11, sz + dz * 10)); p.push(at(paint(new THREE.BoxGeometry(1, 1, 16), era >= 2 ? '#3a3a3a' : '#5a3a24'), sx + dx * 16, 21, sz + dz * 16, 0, ang)); }
      reserve(sx - dx * 20, sz - dz * 20, 34);
      if (!built.landmarks.some(l => l.k === 'PORT')) built.landmarks.push({ k: 'PORT', x: sx, z: sz });
    }
    if (p.length) { const m = mk(p); root.add(m); built.notes.push(era >= 3 && built.y >= 1970 ? 'Container port with gantry cranes' : 'Harbour piers and warehouses'); } };
  // --- airport ---
  K.airport = (root, Rc, built, systems, reserve, isWater, r) => {
    let ax = 0, az = 0, ok = false; for (let k = 0; k < 40 && !ok; k++) { const a = r() * Math.PI * 2, d = Rc * (1.4 + r() * 0.5); ax = Math.cos(a) * d; az = Math.sin(a) * d; ok = !isWater(ax, az) && !isWater(ax + 300, az) && !isWater(ax - 300, az); }
    if (!ok) return; const len = era <= 2 ? 300 : 700, wide = era <= 2 ? 18 : 40, ang = 0.3;
    const g = new THREE.Group(); g.position.set(ax, 0, az); g.rotation.y = ang;
    const rw = new THREE.Mesh(new THREE.BoxGeometry(len, 0.4, wide), new THREE.MeshStandardMaterial({ color: era <= 2 ? '#7a8a5a' : '#2f3236' })); rw.position.y = 0.3; g.add(rw);
    if (era >= 3) { const stripes = []; for (let k = -len / 2 + 20; k < len / 2 - 20; k += 30) stripes.push(box(12, 0.1, 1, '#f2f2f2', k, 0.5, 0)); g.add(mk(stripes)); }
    g.add(mk([box(era <= 2 ? 40 : 140, era <= 2 ? 8 : 16, era <= 2 ? 16 : 40, era <= 2 ? '#d8cdb8' : '#c9d3da', 0, 0, wide + 30), cyl(4, 5, era <= 2 ? 16 : 40, '#e8e8e8', len / 2 - 60, 0, wide + 24, 10), cyl(7, 6, 6, '#3b5a78', len / 2 - 60, era <= 2 ? 16 : 40, wide + 24, 10)], true));
    root.add(g); reserve(ax, az, len / 2 + 40); built.landmarks.push({ k: 'AERO', x: ax, z: az });
    const plane = era <= 2 ? merge([box(2.4, 2.4, 14, '#c9ccd1', 0, 0), box(22, 0.5, 3.6, '#c9ccd1', 0, 1.4, 1), box(7, 0.4, 2, '#c9ccd1', 0, 1.8, -6), box(0.4, 3, 2, '#c9ccd1', 0, 2, -6.4)]) :
      era === 3 ? merge([cyl(2.6, 2.6, 46, '#f2f2f2', 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0, 2.6, 0), at(paint(new THREE.BoxGeometry(44, 0.8, 7), '#e8e8e8'), 0, 2.4, 2, 0, 0, 0), box(16, 0.6, 4, '#e8e8e8', 0, 4, -20), box(0.6, 9, 5, '#2a6db0', 0, 4, -21), cyl(1.3, 1.3, 6, '#c9ccd1', 9, 0.4, 3, 10).rotateX(Math.PI / 2), cyl(1.3, 1.3, 6, '#c9ccd1', -9, 0.4, 3, 10).rotateX(Math.PI / 2)]) :
        merge([box(8, 2, 8, '#f4f6f6', 0, 0), box(26, 0.4, 2, '#2a333c', 0, 2), box(2, 0.4, 26, '#2a333c', 0, 2)]);
    const n = era === 4 ? 10 : era === 3 ? 3 : 2, m = new THREE.InstancedMesh(plane, materials().vShiny, n); m.castShadow = true; root.add(m);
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
  K.railway = (root, Rc, built, systems, isWater, reserve, lines) => {
    lines = lines && lines.length ? lines : [{ ang: built.theta + Math.PI / 2 + 0.35 }];
    const a0 = lines[0].ang, off = Rc * 0.18, L = Math.max(1500, Rc * 3), elevated = era === 4 ? 9 : 0;
    const sx = -Math.sin(a0) * off, sz = Math.cos(a0) * off; built.rail = { px: sx, pz: sz, ca: Math.cos(a0), sa: Math.sin(a0) };
    const bed = [], baseKind = era === 1 || (era === 2 && built.y < 1925) ? 'steam' : era === 4 ? 'maglev' : 'electric';
    // the station, along the first line
    bed.push(at(paint(new THREE.BoxGeometry(80, 12, 22), era >= 3 ? '#c9d3da' : '#b8ad98'), sx - Math.sin(a0) * 18, 6, sz + Math.cos(a0) * 18, 0, -a0)); bed.push(at(paint(new THREE.CylinderGeometry(10, 10, 80, 14, 1, false, 0, Math.PI), era >= 3 ? '#8fa6b8' : '#4a5a66'), sx, 10, sz, 0, -a0, Math.PI / 2));
    const GEO = {
      steam: [merge([box(3, 3.2, 12, '#1d1d1f', 0, 1), cyl(1.6, 1.6, 9, '#1d1d1f', 0, 2.4, 0, 10).rotateX(Math.PI / 2).translate(0, 3.2, 1), cyl(0.6, 0.8, 3, '#1d1d1f', 0, 4.6, 4, 8), box(3.2, 3.5, 3.5, '#2a2016', 0, 2.6, -4), box(3.4, 0.6, 12.2, '#8a2a24', 0, 0.6)]), merge([box(3, 3, 12, '#5a2f24', 0, 1), box(3.2, 0.5, 12.4, '#2a2016', 0, 4)]), 13, 30, 6],
      electric: [merge([box(3.2, 3.8, 18, era === 3 ? '#c43b2c' : '#3c5a3a', 0, 0.6), box(3.3, 1, 18.1, '#e8e0cc', 0, 2.6)]), merge([box(3.2, 3.6, 18, '#9aa1a8', 0, 0.6), box(3.3, 1, 18.1, '#e8e0cc', 0, 2.4)]), 19, 55, 8],
      hsr: [merge([box(3.4, 3.4, 22, '#f4f6f6', 0, 0.6), box(3.5, 0.7, 22.1, '#b8262c', 0, 1.6), cone(1.8, 7, '#f4f6f6', 0, -1, 14.5, 4).rotateX(Math.PI / 2).translate(0, 2.2, 0)]), merge([box(3.4, 3.4, 22, '#f4f6f6', 0, 0.6), box(3.5, 0.7, 22.1, '#b8262c', 0, 1.6)]), 23, 120, 8],
      maglev: [merge([box(3.4, 3.6, 24, '#f4f6f6', 0, 0.6), box(3.5, 1, 24.1, '#2a6db0', 0, 2.4), cone(1.9, 6, '#f4f6f6', 0, -1, 14, 4).rotateX(Math.PI / 2).translate(0, 2.4, 0)]), merge([box(3.4, 3.6, 24, '#f4f6f6', 0, 0.6), box(3.5, 1, 24.1, '#2a6db0', 0, 2.4)]), 25, 140, 8] };
    const runs = [];
    lines.forEach((ln, li) => { const ca = Math.cos(ln.ang), sa = Math.sin(ln.ang), kind = ln.hsr && era >= 3 ? 'hsr' : baseKind, s0 = li === 0 && lines.length === 1 ? -L : 0, el = kind === 'maglev' ? elevated : 0;
      for (let s = s0; s < L; s += 20) { const x = sx + ca * s, z = sz + sa * s; if (isWater(x, z)) continue; bed.push(at(paint(new THREE.BoxGeometry(20.5, 0.6, 7), kind === 'hsr' ? '#8a8f94' : '#6a6258'), x, 0.3 + el, z, 0, -ln.ang), at(paint(new THREE.BoxGeometry(20.5, 0.25, 15), kind === 'hsr' ? '#b9bec2' : '#4a3d33'), x, 0.12, z, 0, -ln.ang)); if (el && Math.round(s) % 60 === 0) bed.push(at(paint(new THREE.BoxGeometry(2, el, 2), '#d8dcdc'), x, el / 2, z)); }
      for (const o of [-1.5, 1.5]) for (let s = s0; s < L; s += 60) { const x = sx + ca * s - sa * o, z = sz + sa * s + ca * o; bed.push(at(paint(new THREE.BoxGeometry(60, 0.4, 0.3), '#3a3a3a'), x, 0.8 + el, z, 0, -ln.ang)); }
      runs.push({ ca, sa, ang: ln.ang, kind, s0, el, n: li === 0 ? 2 : 1 }); });
    const m0 = mk(bed); root.add(m0); reserve(sx, sz, 40);
    for (const run of runs) { const [loco, car, len, spd, cars] = GEO[run.kind], ml = new THREE.InstancedMesh(loco, materials().vShiny, run.n), mc = new THREE.InstancedMesh(car, materials().vShiny, run.n * cars); ml.castShadow = mc.castShadow = true; root.add(ml, mc);
      const trs = Array.from({ length: run.n }, (_, k) => ({ s: k ? L * 0.5 : L * 0.8, d: k ? 1 : -1, e: { x: 0, z: 0 } })); if (run.kind === 'steam') trs.forEach(tr => emitters.push({ ref: tr.e, h: 9 + run.el }));
      systems.push({ update: (dt) => { trs.forEach((tr, ti) => { const near = Math.abs(tr.s) < 90; tr.s += tr.d * spd * dt * (near ? 0.3 : 1);
        if (tr.s > L) { if (run.s0 < 0) tr.s = -L; else tr.d = -1; } if (tr.s < run.s0) { if (run.s0 < 0) tr.s = L; else tr.d = 1; } // trains on a branch arrive, wait and go back out
        const o = tr.d > 0 ? 1.5 : -1.5, put = (mesh, idx, s) => { const x = sx + run.ca * s - run.sa * o, z = sz + run.sa * s + run.ca * o; M4.compose(P3.set(x, 0.9 + run.el, z), Q.setFromEuler(E.set(0, -run.ang + Math.PI / 2 + (tr.d < 0 ? Math.PI : 0), 0)), S3.set(1, 1, 1)); mesh.setMatrixAt(idx, M4); return [x, z]; };
        const [lx, lz] = put(ml, ti, tr.s); tr.e.x = lx + run.ca * 4 * tr.d; tr.e.z = lz + run.sa * 4 * tr.d; for (let k = 0; k < cars; k++) put(mc, ti * cars + k, tr.s - tr.d * len * (k + 1)); }); ml.instanceMatrix.needsUpdate = mc.instanceMatrix.needsUpdate = true; } }); }
    built.landmarks.push({ k: 'RAILSTN', x: sx, z: sz });
    const named = lines.filter(l => l.to); const hs = named.filter(l => l.hsr && era >= 3);
    built.notes.push((baseKind === 'steam' ? 'Steam trains and a railway station' : baseKind === 'maglev' ? 'Elevated maglev line (projected)' : 'Electric trains and a central station') + (named.length ? ': lines to ' + named.slice().sort((p, q) => p.y - q.y).map(l => l.to + (l.y ? ' (' + l.y + ')' : '')).join(', ') : ''));
    if (hs.length) built.notes.push('High-speed trains to ' + hs.map(l => l.to).join(', '));
  };

  // --- windmills & turbines ---
  K.windmills = (root, systems, Rc, isWater, r, kind) => {
    const n = kind === 'mill' ? 5 : 10, rotors = []; const body = kind === 'mill' ? merge([cyl(4, 6, 16, '#d8ccb4', 0, 0, 0, 8), cone(5, 6, '#5a4434', 0, 16, 0, 8)]) : merge([cyl(1.2, 2, 90, '#f4f6f6', 0, 0, 0, 10), box(3, 3, 7, '#f4f6f6', 0, 89, 1)]);
    const blade = kind === 'mill' ? merge([box(1.6, 26, 0.4, '#efe8d8', 0, 0), box(26, 1.6, 0.4, '#efe8d8', 0, 0)].map(g => g.translate(0, -13, 0))) : merge([0, 1, 2].map(k => at(paint(new THREE.BoxGeometry(2.2, 44, 0.5), '#f4f6f6'), Math.sin(k * 2.094) * 22, Math.cos(k * 2.094) * 22, 0, 0, 0, -k * 2.094)));
    const bm = new THREE.InstancedMesh(body, materials().v, n), rm = new THREE.InstancedMesh(blade, materials().v, n); bm.castShadow = rm.castShadow = true; const pos = [];
    for (let i = 0; i < n; i++) { let x, z, t = 0; do { const a = r() * 6.28, d = kind === 'turbine' && site.water ? Rc * (1.6 + r()) : Rc * (1.2 + r() * 0.8); x = Math.cos(a) * d; z = Math.sin(a) * d; t++; } while (t < 30 && (kind === 'turbine' && site.water ? !isWater(x, z) : isWater(x, z)));
      pos.push([x, z]); M4.compose(P3.set(x, 0, z), Q.identity(), S3.set(1, 1, 1)); bm.setMatrixAt(i, M4); }
    root.add(bm, rm); const hub = kind === 'mill' ? 16 : 90;
    systems.push({ update: (dt, t) => { pos.forEach(([x, z], i) => { M4.compose(P3.set(x, hub, z + (kind === 'mill' ? 6 : 4.5)), Q.setFromEuler(E.set(0, 0, t * (kind === 'mill' ? 0.6 : 1.1) + i)), S3.set(1, 1, 1)); rm.setMatrixAt(i, M4); }); rm.instanceMatrix.needsUpdate = true; } });
    built.notes.push(kind === 'mill' ? 'Windmills grinding grain' : 'Wind turbines');
  };
  K.crane = (root, systems, x, z, h, r) => { const mast = mk([box(2, h, 2, '#e8b02a'), box(3, 3, 3, '#e8b02a', 0, h)]); mast.position.set(x, 0, z); root.add(mast);
    const jib = mk([box(60, 1.6, 1.6, '#e8b02a', 18, 0), box(8, 3, 3, '#6a6f75', -12, -1), cyl(0.1, 0.1, 30, '#333333', 30, -30, 0, 4)]); jib.position.set(x, h + 3, z); root.add(jib); const sp = 0.1 + r() * 0.15, ph = r() * 6;
    systems.push({ update: (dt, t) => { jib.rotation.y = Math.sin(t * sp + ph) * 1.6; } }); };
  // --- world wonders (real landmarks) ---
  K.wonder = (w, x, z) => {
    let p, extra = [];
    switch (w.id) {
      case 'eiffel': { p = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(at(paint(new THREE.CylinderGeometry(1.2, 4, 64, 4), '#6b5a44'), a * 18, 30, b * 18, b * 0.28, 0, -a * 0.28));
        p.push(box(46, 3, 46, '#6b5a44', 0, 57), at(paint(new THREE.CylinderGeometry(4, 11, 120, 4), '#6b5a44'), 0, 118, 0, 0, Math.PI / 4), box(16, 3, 16, '#6b5a44', 0, 112), cyl(0.5, 0.8, 26, '#6b5a44', 0, 178, 0, 6)); break; }
      case 'liberty': p = [box(22, 6, 22, '#8a8476'), at(paint(new THREE.CylinderGeometry(7, 9, 26, 8), '#bdb3a0'), 0, 19, 0), cyl(3.5, 5, 26, '#5fa592', 0, 32, 0, 10), sph(3.2, '#5fa592', 0, 61, 0), at(paint(new THREE.CylinderGeometry(0.9, 1.2, 16, 8), '#5fa592'), 3.5, 64, 0, 0, 0, -0.25), cone(1.8, 3, '#e8b02a', 5.6, 71.5, 0, 8)]; break;
      case 'empire_state': p = [box(40, 80, 30, '#c9bfa8'), box(32, 140, 24, '#c9bfa8', 0, 80), box(22, 50, 18, '#c9bfa8', 0, 220), box(12, 30, 10, '#d2c8b2', 0, 270), cyl(2.5, 3.5, 30, '#d8d8d8', 0, 300, 0, 8), cyl(0.4, 0.6, 26, '#d8d8d8', 0, 330, 0, 6)]; break;
      case 'stpauls': p = [box(24, 24, 80, '#e6ddc8'), box(50, 20, 22, '#e6ddc8'), cyl(16, 16, 16, '#e6ddc8', 0, 24), hemiG(16.5, '#7f8c8c', 0, 40), cyl(2.4, 2.4, 10, '#e6ddc8', 0, 56), sph(1.6, '#d4a52a', 0, 68), box(10, 40, 10, '#e6ddc8', -14, 0, 44), box(10, 40, 10, '#e6ddc8', 14, 0, 44)]; break;
      case 'brandenburg': { p = [box(64, 4, 14, '#e6ddc8', 0, 22), box(56, 6, 14, '#e6ddc8', 0, 26)]; for (let k = 0; k < 6; k++) p.push(cyl(1.4, 1.5, 22, '#efe8d8', -27 + k * 10.8, 0, 0, 10)); p.push(box(10, 6, 5, '#3f6b5a', 0, 32)); break; }
      case 'capitol': return K.GOV(x, z);
      case 'brooklyn': case 'golden_gate': case 'ponte25': case 'bosphorus': case 'oresund': case 'maria_pia': { const c2 = w.id === 'golden_gate' || w.id === 'ponte25' ? '#c0392b' : w.id === 'maria_pia' ? '#7a5a40' : w.id === 'brooklyn' ? '#a8977a' : '#c8c8c8'; p = [box(12, 90, 8, c2, -90, 0), box(12, 90, 8, c2, 90, 0), box(250, 3, 20, '#5a5a5a', 0, 30)]; for (let k = -12; k <= 12; k++) { const xx = k * 7.5, hh = 30 + Math.pow(Math.abs(xx) / 90, 2) * 56; p.push(box(0.3, 90 - hh + 2, 0.3, '#3a3a3a', xx, hh, -8), box(0.3, 90 - hh + 2, 0.3, '#3a3a3a', xx, hh, 8)); } break; }
      case 'un_hq': p = [box(26, 150, 80, '#8fb0c0'), box(70, 18, 40, '#e8e8e8', 50, 0, 30)]; break;
      case 'crystal_palace': p = [box(160, 22, 40, '#cfe0ea'), cyl(20, 20, 160, '#cfe0ea', 0, 22, 0, 16).rotateZ(Math.PI / 2).translate(0, 22, 0), cyl(18, 18, 40, '#cfe0ea', 0, 22, 0, 16).rotateX(Math.PI / 2).translate(0, 22, 0)]; break;
      case 'british_museum': { p = [box(80, 22, 30, '#e6ddc8'), prism(40, 8, 12, '#e6ddc8').translate(0, 22, 18)]; for (let k = 0; k < 9; k++) p.push(cyl(1.2, 1.3, 22, '#f2ece0', -20 + k * 5, 0, 18, 8)); break; }
      case 'schonbrunn': case 'peterhof': p = [box(140, 20, 24, w.id === 'peterhof' ? '#e8d9a0' : '#f0d27a'), box(40, 26, 30, w.id === 'peterhof' ? '#e8d9a0' : '#f0d27a'), box(144, 2, 26, '#5b6a6a', 0, 20), hemiG(8, '#d4a52a', 0, 26)]; break;
      case 'cern': case 'lhc': { const ring = new THREE.Mesh(new THREE.TorusGeometry(80, 2, 4, 64), new THREE.MeshStandardMaterial({ color: '#2a6db0' })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1; extra.push(ring); p = [sph(20, '#7a5a3a', 0, 0, 0, 1, 24), box(40, 10, 20, '#e8e8e8', 40, 0, 0)]; break; }
      case 'hoover': p = [box(140, 60, 20, '#d8d2c4')]; break;
      case 'afsluitdijk': case 'delta_works': p = [box(300, 8, 26, '#8c8c84')]; if (w.id === 'delta_works') for (let k = -4; k <= 4; k++) p.push(box(6, 30, 30, '#6a6e72', k * 32, 0)); break;
      case 'winter_palace': case 'royal_palace_madrid': case 'dolmabahce': case 'vienna_opera': { const cc = { winter_palace: '#8fb8a8', royal_palace_madrid: '#ece6d6', dolmabahce: '#f2efe6', vienna_opera: '#d9cfb8' }[w.id];
        p = [box(w.id === 'vienna_opera' ? 70 : 140, 22, w.id === 'vienna_opera' ? 90 : 28, cc), box(40, 28, 34, cc), box(w.id === 'vienna_opera' ? 74 : 144, 2, w.id === 'vienna_opera' ? 94 : 30, '#5b6a6a', 0, 22)];
        if (w.id === 'winter_palace') for (let k = 0; k < 14; k++) p.push(cyl(0.9, 1, 20, '#f4f1ea', -63 + k * 9.7, 0, 15, 8)); break; }
      case 'bellas_artes': p = [box(60, 26, 80, '#f1ede4'), hemiG(14, '#d98b2a', 0, 30), hemiG(6, '#d98b2a', -22, 26), hemiG(6, '#d98b2a', 22, 26)]; break;
      case 'mexico_cathedral': case 'cologne': { const cc = w.id === 'cologne' ? '#6e675d' : '#c9b79a', h = w.id === 'cologne' ? 157 : 64;
        p = [box(44, w.id === 'cologne' ? 44 : 30, 120, cc), box(14, h * 0.62, 14, cc, -15, 0, -60), box(14, h * 0.62, 14, cc, 15, 0, -60), cone(w.id === 'cologne' ? 8 : 6, h * 0.38, cc, -15, h * 0.62, -60, 8), cone(w.id === 'cologne' ? 8 : 6, h * 0.38, cc, 15, h * 0.62, -60, 8)];
        if (w.id === 'mexico_cathedral') p.push(hemiG(9, '#b9a988', 0, 30, 20)); break; }
      case 'encyclopedie': p = [box(56, 18, 30, '#e8dfcc'), prism(56, 9, 30, '#5a6068').translate(0, 18, 0), box(12, 24, 12, '#e8dfcc', 0, 0, 16), prism(12, 5, 12, '#5a6068').translate(0, 24, 16)]; break;
      case 'lmr': { p = [box(70, 12, 30, '#a8553a'), prism(70, 6, 30, '#5a4a40').translate(0, 12, 0)]; for (const zz of [-24, -20]) p.push(box(220, 0.8, 0.6, '#4a4a4a', 0, 0.2, zz)); for (let k = -10; k <= 10; k++) p.push(box(1.4, 0.4, 7, '#5a4632', k * 10.5, 0, -22));
        p.push(at(paint(new THREE.CylinderGeometry(1.6, 1.6, 7, 12), '#d4a52a'), 40, 4, -22, 0, 0, Math.PI / 2), cyl(0.5, 0.5, 6, '#2a2a2a', 43, 5, -22, 8), box(3, 4, 3, '#d4a52a', 36, 2, -22)); break; }
      case 'concorde': { const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([-12, 0, 0, 22, 0, -13, 22, 0, 13, -12, 0, 0, 22, 0, 13, 22, 0, -13], 3)); wing.computeVertexNormals();
        p = [at(paint(new THREE.CylinderGeometry(1.5, 1.8, 62, 12), '#f4f4f4'), 0, 6, 0, 0, 0, Math.PI / 2), at(paint(new THREE.ConeGeometry(1.5, 8, 12), '#f4f4f4'), -35, 6, 0, 0, 0, Math.PI / 2), at(paint(wing.toNonIndexed(), '#eeeeee'), 0, 5.5, 0), box(8, 10, 0.6, '#f4f4f4', 26, 6, 0), box(2, 5, 2, '#9a9a9a', 0, 0, -6), box(2, 5, 2, '#9a9a9a', 0, 0, 6), box(70, 1, 40, '#55585c', 0, 0)]; break; }
      case 'transsib': p = [box(70, 18, 30, '#ece4cf'), box(20, 30, 20, '#ece4cf', 0, 0, 6), prism(20, 16, 20, '#3f7a5a').translate(0, 30, 6), box(80, 7, 40, '#7a7f85', 0, 0, -40)]; break;
      case 'moscow_metro': p = [box(26, 10, 16, '#d8ccb4'), hemiG(6, '#d8ccb4', 0, 10), box(1.4, 9, 1.4, '#c0392b', -4, 12, 9), box(1.4, 9, 1.4, '#c0392b', 4, 12, 9), at(paint(new THREE.BoxGeometry(1.4, 6, 1.4), '#c0392b'), -2, 17.5, 9, 0, 0, 0.6), at(paint(new THREE.BoxGeometry(1.4, 6, 1.4), '#c0392b'), 2, 17.5, 9, 0, 0, -0.6)]; break;
      case 'iter': case 'step': p = [box(90, 60, 70, '#cfd4d8'), box(40, 30, 60, '#b8c0c6', 65, 0), cyl(14, 16, 70, '#e8e8e8', -60, 0, 0, 20)]; break;
      case 'amalienborg': p = [-1, 1].flatMap(sx => [-1, 1].map(sz => box(46, 18, 24, '#e8dcc4', sx * 48, 0, sz * 40))).concat([box(2, 10, 2, '#5c6b5a', 0, 0, 0)]); break;
      case 'galleria': p = [box(200, 24, 14, '#d9cbb0'), box(14, 24, 200, '#d9cbb0'), hemiG(18, '#9fb4bf', 0, 26)]; break;
      case 'mole': p = [box(40, 46, 40, '#c49a6c'), prism(40, 24, 40, '#7a7f85').translate(0, 46, 0), cone(3, 90, '#a8aeb4', 0, 70, 0, 8)]; break;
      case 'vittoriano': p = [box(135, 50, 40, '#f4f2ec'), box(135, 8, 60, '#f4f2ec', 0, 0, 20)]; for (let k = 0; k < 16; k++) p.push(cyl(1.2, 1.3, 15, '#ffffff', -60 + k * 8, 50, -12, 8)); break;
      case 'cn_tower': p = [cyl(5, 10, 450, '#cfcfcf', 0, 0, 0, 12), cyl(18, 18, 22, '#9a9a9a', 0, 335, 0, 16), cyl(1, 2, 100, '#d8d8d8', 0, 450, 0, 6)]; break;
      case 'guggenheim': p = [sph(26, '#c8ccd0', 0, 10, 0, 1, 12), sph(18, '#b8bec4', 34, 8, 10, 1, 12), box(60, 18, 24, '#d9cfb8', -40, 0), box(14, 50, 14, '#c8ccd0', 60, 0, -10)]; break;
      case 'apollo': p = [box(40, 120, 40, '#f2f2f2'), cyl(4, 4, 90, '#f2f2f2', 40, 0, 0, 12), cone(4, 12, '#f2f2f2', 40, 90, 0, 12)]; break;
      // landmarks of the wider world, each a simple model of the real thing rather than the generic obelisk
      case 'todaiji': { p = [box(90, 4, 64, '#d6cfbd'), box(76, 22, 52, '#7a2a22', 0, 4), box(80, 1.5, 56, '#5a3a2a', 0, 26), prism(96, 16, 70, '#3e434a').translate(0, 27, 0), box(60, 10, 38, '#7a2a22', 0, 34), prism(74, 14, 50, '#3e434a').translate(0, 44, 0), box(4, 4, 4, '#d4a52a', -30, 58), box(4, 4, 4, '#d4a52a', 30, 58)]; break; }
      case 'chehelsotoun': { p = [box(70, 0.4, 90, '#5f8a4c'), box(16, 0.6, 50, '#3f7f9a', 0, 0.2, 30), box(54, 4, 40, '#e3cfa6', 0, 0, -14), box(46, 16, 14, '#efe2c4', 0, 4, -27), box(16, 12, 1, '#3f9fa6', 0, 6, -19.8), box(56, 2.4, 34, '#8a6a48', 0, 20, -12)];
        for (let i = 0; i < 5; i++) for (const zz of [0, -8]) p.push(cyl(0.9, 1.1, 16, '#a07a52', -20 + i * 10, 4, zz, 8)); break; } // twenty wooden columns, doubled by the pool into forty
      case 'fasilghebbi': { const s = '#9a8a74'; p = [box(40, 22, 28, s), box(42, 2, 30, '#7d6f5e', 0, 22)]; for (const [cx, cz] of [[-20, -14], [20, -14], [-20, 14], [20, 14]]) p.push(cyl(6, 6.5, 30, s, cx, 0, cz, 14), hemiG(6.5, '#8a7a64', cx, 30, cz)); p.push(box(10, 36, 10, s, 8, 0, -4), box(11, 2, 11, '#7d6f5e', 8, 36, -4)); break; }
      case 'jantarmantar': { const r2 = '#e8c9a0'; p = [box(80, 1, 60, '#d9c4a0'), at(paint(new THREE.BoxGeometry(6, 40, 40), r2), 0, 20, 0, -0.47, 0, 0), box(6, 3, 40, '#c9a880', 0, 0, 0)]; for (const sx of [-28, 28]) p.push(cyl(10, 10, 8, r2, sx, 0, 18, 24)); p.push(hemiG(9, '#c9a880', -28, -8, -18), hemiG(9, '#c9a880', 28, -8, -18)); break; } // the great sundial's sloping gnomon and bowl dials
      case 'yuanmingyuan': { p = [box(120, 0.4, 90, '#5f8a4c'), box(70, 0.6, 30, '#3f7f9a', 0, 0.2, 20)]; for (const [hx, hz] of [[-40, -20], [0, -26], [40, -20]]) p.push(box(26, 3, 18, '#e8e2d2', hx, 0, hz), box(20, 9, 12, '#a8322a', hx, 3, hz), prism(26, 6, 16, '#c9a23a').translate(hx, 12, hz)); p.push(box(24, 14, 14, '#efe8dc', 10, 0, 34), box(26, 2, 16, '#d8d0c0', 10, 14, 34)); break; } // halls by the lakes, and the European pavilions
      case 'grandpalace': { p = [box(80, 3, 60, '#f2efe6')]; for (const [hx, hz, hw] of [[-18, 0, 30], [18, 6, 26]]) { p.push(box(hw, 12, 16, '#f2efe6', hx, 3, hz)); for (let k = 0; k < 3; k++) p.push(prism(hw - k * 6, 6, 18 - k * 4, k % 2 ? '#2f7d5a' : '#c0392b').translate(hx, 15 + k * 5, hz)); }
        p.push(cyl(5, 7, 14, '#e8c84a', 0, 3, -18, 12), cone(5, 28, '#e8c84a', 0, 17, -18, 12)); break; } // tiered red and green roofs, a golden spire
      case 'hwaseong': { const s = '#a8a090'; p = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2, r1 = 95, x0 = Math.cos(a) * r1, z0 = Math.sin(a) * r1, x1 = Math.cos(b) * r1, z1 = Math.sin(b) * r1, L = Math.hypot(x1 - x0, z1 - z0);
          p.push(at(paint(new THREE.BoxGeometry(L, 9, 4), s), (x0 + x1) / 2, 4.5, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0), 0)); }
        for (const a of [0, Math.PI]) { const gx = Math.cos(a) * 95, gz = Math.sin(a) * 95; p.push(box(22, 12, 14, s, gx, 0, gz), box(18, 7, 10, '#7a2a22', gx, 12, gz), prism(24, 6, 14, '#3e434a').translate(gx, 19, gz)); } break; } // the wall ring with its two great gates
      case 'muhammadali': { const s = '#e9e2d2'; p = [box(56, 18, 56, s), cyl(14, 15, 8, s, 0, 18), hemiG(15, '#8a949a', 0, 26), cone(1, 5, '#d4b44a', 0, 41)]; for (const [hx, hz] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) p.push(hemiG(7, '#8a949a', hx, 18, hz)); for (const mx of [-30, 30]) p.push(cyl(2, 2.4, 70, s, mx, 0, 30, 10), cone(2.4, 12, '#8a949a', mx, 70, 30, 10)); break; } // Ottoman domes and two pencil minarets
      case 'teatroamazonas': { p = [box(40, 18, 56, '#e9b7a7'), box(42, 2, 58, '#f2efe6', 0, 18), cyl(10, 10, 6, '#f2efe6', 0, 20, -8, 20), hemiG(11, '#2f6fb0', 0, 26, -8), box(30, 14, 8, '#f2efe6', 0, 0, 30)]; for (let k = -3; k <= 3; k++) p.push(cyl(0.9, 1, 14, '#f7f3ea', k * 4, 0, 33, 8)); break; } // rose walls, the dome of Brazilian-flag tiles
      case 'teatrocolon': { p = [box(64, 30, 70, '#efe6d0'), box(66, 3, 72, '#b8a888', 0, 30), prism(60, 10, 40, '#6e7a7a').translate(0, 33, -6), box(40, 20, 8, '#efe6d0', 0, 0, 38)]; for (let k = -4; k <= 4; k++) p.push(cyl(1, 1.1, 20, '#f6f0e2', k * 4.4, 0, 41, 8)); break; }
      case 'cristoredentor': { p = [cone(70, 120, '#4f7a46', 0, 0, 0, 14), box(10, 8, 10, '#d8d4cc', 0, 120), cyl(3, 4.5, 26, '#e6e2da', 0, 128, 0, 10), box(50, 4, 3.5, '#e6e2da', 0, 148), sph(3, '#e6e2da', 0, 158)]; break; } // the statue on Corcovado
      case 'harbourbridge': { const g = '#8a8f94', arc = xx => 30 + 80 * (1 - Math.pow(xx / 100, 2)); p = [box(16, 40, 14, '#c9bfa8', -110, 0), box(16, 40, 14, '#c9bfa8', 110, 0), box(236, 3, 16, '#5a5f66', 0, 30)];
        for (let k = 0; k < 24; k++) { const x0 = -100 + k * (200 / 24), x1 = x0 + 200 / 24, y0 = arc(x0), y1 = arc(x1), L = Math.hypot(x1 - x0, y1 - y0) + 0.6, a = Math.atan2(y1 - y0, x1 - x0);
          for (const zz of [-6, 6]) p.push(at(paint(new THREE.BoxGeometry(L, 4, 3), g), (x0 + x1) / 2, (y0 + y1) / 2, zz, 0, 0, a));
          if (k % 2 === 0 && k > 0) { const hh = Math.max(0.5, y0 - 33); for (const zz of [-6, 6]) p.push(box(0.9, hh, 0.9, g, x0, 33, zz)); } } break; } // the steel arch over the deck
      case 'aswan': case 'itaipu': case 'threegorges': { const L = w.id === 'threegorges' ? 260 : w.id === 'itaipu' ? 220 : 200; p = [box(L, 44, 26, '#b9b4aa'), box(L, 3, 30, '#8f8a80', 0, 44)]; if (w.id !== 'aswan') for (let k = 0; k < 10; k++) p.push(box(8, 30, 4, '#8f8a80', -L / 2 + 14 + k * (L - 28) / 9, 0, 14)); break; } // a dam wall with its spillway piers
      case 'operahouse': { p = [box(70, 8, 110, '#c9a88a')]; for (const [zz, s] of [[30, 1], [6, 0.85], [-16, 0.7]]) for (const xx of [-16, 16]) p.push(at(paint(new THREE.SphereGeometry(20 * s, 16, 8, 0, Math.PI, 0, Math.PI / 2), '#f4f1ea'), xx, 8, zz, -Math.PI / 2, 0, 0, 1, 1.6, 1)); break; } // the white sail shells
      case 'skytree': { p = [cyl(12, 26, 120, '#e8eef2', 0, 0, 0, 3), cyl(9, 12, 200, '#e8eef2', 0, 120, 0, 12), cyl(13, 13, 14, '#cfd8de', 0, 260, 0, 16), cyl(10, 10, 10, '#cfd8de', 0, 300, 0, 16), cyl(2, 5, 120, '#e8eef2', 0, 320, 0, 8)]; break; }
      case 'erie': case 'suez': case 'transcon': case 'kiel': case 'panama': case 'chunnel': case 'gota': case 'cpr': case 'seaway': case 'great_belt': return null; // routes, not buildings: drawn as canals and railways
      default: p = [box(14, 6, 14, '#c9bfa8'), at(paint(new THREE.CylinderGeometry(1.5, 4, 50, 4), '#e8d6a0'), 0, 31, 0, 0, Math.PI / 4)];
    }
    built.notes.push(`World wonder: ${w.n}`);
    const g = grp(x, z, mk(p), ...extra);
    return g;
  };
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
  R3.setPixelRatio(Math.min(window.devicePixelRatio || 1, PHONE ? 1.5 : 2)); R3.shadowMap.enabled = true; R3.shadowMap.autoUpdate = false; R3.shadowMap.type = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  R3.toneMapping = THREE.ACESFilmicToneMapping; R3.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#b8c8d8', 1500, 9000);
  camera = new THREE.PerspectiveCamera(45, 1, 1, 30000);
  controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.48; controls.minDistance = 8; controls.screenSpacePanning = false;
  controls.addEventListener('start', () => { lastInteract = performance.now(); autoRotPause = true; });
  controls.addEventListener('end', () => { lastInteract = performance.now(); autoRotPause = false; });
  sky = new Sky(); sky.scale.setScalar(20000); sky.material.fragmentShader = sky.material.fragmentShader.replace(/gl_FragColor = vec4\( ?retColor, 1\.0 ?\);/, 'float hz = smoothstep(.0, .42, normalize(vWorldPosition - cameraPosition).y); gl_FragColor = vec4(retColor * mix(vec3(.74, .84, .96), vec3(.50, .66, .92), hz), 1.0);'); scene.add(sky);
  const su = sky.material.uniforms; su.turbidity.value = 3.2; su.rayleigh.value = 1.9; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8;
  skyScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000); skyScene.add(sky2); skyScene.userData.sky = sky2;
  pmrem = new THREE.PMREMGenerator(R3);
  sunL = new THREE.DirectionalLight('#fff4e0', 2.6); sunL.castShadow = true; sunL.shadow.mapSize.set(PHONE ? 2048 : 4096, PHONE ? 2048 : 4096); sunL.shadow.bias = -0.0005; sunL.shadow.normalBias = 1.2; scene.add(sunL, sunL.target);
  moonL = new THREE.DirectionalLight('#8aa4d6', 0.25); scene.add(moonL);
  hemi = new THREE.HemisphereLight('#cfe0ff', '#5a4a38', 0.9); scene.add(hemi);
  const sp = []; for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.3 + 0.08, d = 15000; sp.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ size: 22, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); scene.add(stars);
  // UI wiring
  overlay.querySelector('#cv-close').onclick = close;
  const sl = overlay.querySelector('#cv-slider'); let deb = 0; sl.oninput = () => { overlay.querySelector('#cv-year').textContent = sl.value; clearTimeout(deb); deb = setTimeout(() => setYear(+sl.value), 180); };
  overlay.querySelector('#cv-tod').oninput = e => { tod = +e.target.value; autoTime = false; overlay.querySelector('#cv-auto').checked = false; };
  overlay.querySelector('#cv-auto').onchange = e => { autoTime = e.target.checked; };
  overlay.querySelector('#cv-season').onchange = e => { season = e.target.value; sunUpdate(true); };
  overlay.querySelector('#cv-glow').onchange = e => { glowOn = e.target.checked; };
  overlay.querySelector('#cv-film').onchange = e => { if (grade) grade.enabled = e.target.checked; };
  overlay.querySelector('#cv-rot').onchange = e => { autoRot = e.target.checked; };
  overlay.querySelector('#cv-play').onclick = togglePlay;
  overlay.querySelector('#cv-street').onclick = streetView;
  overlay.querySelector('#cv-over').onclick = () => { leaveStreet(true); flyCam(0, 0, built.Rc * 1.9, 0.8, 0.95); };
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
function snap(y) { year = y; emitters = []; build(city, y); setGrade(y); controls.update(); sunUpdate(true); if (!composer) makeComposer(); bloom.enabled = glowOn; R3.shadowMap.needsUpdate = true; composer.render(); return canvas.toDataURL('image/jpeg', 0.88); }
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
    LOCK = built.geo && built.geo.Rreal ? { Rc: built.Rc, Rreal: built.geo.Rreal } : null; let imgA; try { imgA = snap(a); } finally { LOCK = null; } const imgB = snap(now); year = now; hud(); autoTime = keepAuto; controls.autoRotate = keepRot;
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
  const lock = built.geo && built.geo.Rreal ? { Rc: built.Rc, Rreal: built.geo.Rreal } : null; let stop = false;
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
  const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: PHONE ? 0 : 4 });
  composer = new EffectComposer(R3, rt); composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.55, 0.85); composer.addPass(bloom); composer.addPass(new OutputPass());
  grade = new ShaderPass(GradeShader); composer.addPass(grade); setGrade(year || 2000);
}
// ---------- the look of each age: a period colour grade on top of the render ----------
// engraving/oil-painting warmth for the 1700s, sepia photographs in the 1800s, early colour film, Kodachrome, clean digital, a cool projected future
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uSep: { value: 0 }, uSat: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uVig: { value: 0.2 }, uGrain: { value: 0 }, uTime: { value: 0 }, uLift: { value: 0 }, uFut: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSep, uSat, uVig, uGrain, uTime, uLift, uFut; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb; float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat);
      vec3 sep = vec3(l * 1.07 + 0.03, l * 0.92 + 0.02, l * 0.72); col = mix(col, sep, uSep);
      col *= uTint; col = col * (1.0 - uLift) + uLift * vec3(0.92, 0.88, 0.8);
      vec2 d = vUv - 0.5; float v = 1.0 - uVig * smoothstep(0.25, 0.85, length(d * vec2(1.25, 1.0))); col *= v;
      col += (h(vUv * 913.0 + fract(uTime) * 37.0) - 0.5) * uGrain;
      col += uFut * vec3(-0.012, 0.004, 0.016) * (1.0 - l);
      gl_FragColor = vec4(col, c.a); }`
};
let grade = null;
function setGrade(y) { if (!grade) return; const K = [ // year, sepia, saturation, tint, vignette, grain, lift
    [1700, 0.10, 1.06, [1.05, 1.015, 0.95], 0.32, 0.03, 0.015], [1790, 0.10, 1.04, [1.045, 1.015, 0.955], 0.32, 0.03, 0.015], [1850, 0.13, 0.98, [1.04, 1.01, 0.955], 0.34, 0.035, 0.015],
    [1900, 0.13, 0.92, [1.04, 1.01, 0.95], 0.32, 0.03, 0.01], [1935, 0.05, 1.0, [1.04, 1.0, 0.92], 0.3, 0.03, 0.01], [1965, 0.0, 1.08, [1.04, 1.0, 0.94], 0.26, 0.022, 0.0],
    [1995, 0.0, 1.0, [1.0, 1.0, 0.98], 0.2, 0.008, 0], [2025, 0.0, 1.02, [1.0, 1.0, 1.0], 0.18, 0, 0], [2060, 0.0, 1.06, [0.94, 1.01, 1.07], 0.22, 0, 0]];
  let a = K[0], b = K[K.length - 1]; for (let i = 0; i + 1 < K.length; i++) if (y >= K[i][0] && y <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
  const t = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), L = (p, q) => p + (q - p) * t, u = grade.uniforms;
  u.uSep.value = L(a[1], b[1]); u.uSat.value = L(a[2], b[2]); u.uTint.value.set(L(a[3][0], b[3][0]), L(a[3][1], b[3][1]), L(a[3][2], b[3][2]));
  u.uVig.value = L(a[4], b[4]); u.uGrain.value = L(a[5], b[5]); u.uLift.value = L(a[6], b[6]); u.uFut.value = Math.max(0, Math.min(1, (y - 2030) / 25)); }
function resize() { const w = window.innerWidth, h = window.innerHeight; R3.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(R3.getPixelRatio()); composer.setSize(w, h); } }
function setYear(y) { leaveStreet(true); year = y; const keep = camera.position.clone().sub(controls.target); emitters = []; build(city, year); camera.position.copy(controls.target).add(keep.setLength(Math.min(keep.length(), built.Rc * 7))); hud(); }
function sunUpdate(force) {
  const lat = built && built.site ? built.site.lat : (city ? llOf(city.h)[1] : 45), d = sunDir(lat, season === 'today' ? dayOfYear() : +season, tod * 24), dir = v3(d[0], d[1], d[2]).normalize(); // the real sun for this latitude, season and hour
  sky.material.uniforms.sunPosition.value.copy(dir);
  const day = smooth(-0.12, 0.25, dir.y), night = 1 - smooth(-0.18, 0.06, dir.y);
  U.uNight.value = night;
  const camD = camera.position.distanceTo(controls.target), span = Math.max(220, Math.min(2000, camD * 0.95));
  sunL.position.copy(dir).multiplyScalar(3000).add(controls.target); sunL.target.position.copy(controls.target); sunL.intensity = 2.8 * day; sunL.color.setHSL(0.09, 0.8, lerp(0.62, 0.95, smooth(0, 0.5, dir.y)));
  const sc = sunL.shadow.camera; if (Math.abs(sc.right - span) > span * 0.06) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 10; sc.far = 7000; sc.updateProjectionMatrix(); }
  moonL.position.set(-dir.x, Math.max(0.3, -dir.y), -dir.z).multiplyScalar(3000); moonL.intensity = 0.35 * night;
  hemi.intensity = 0.25 + 0.62 * day; hemi.color.setHSL(0.6, 0.5, lerp(0.25, 0.85, day));
  stars.material.opacity = night * 0.9;
  const fogC = new THREE.Color().setHSL(0.57, lerp(0.25, 0.42, day), lerp(0.06, 0.74, day)); if (dir.y < 0.2 && dir.y > -0.1) fogC.lerp(C('#f0a070'), 0.35 * (1 - Math.abs(dir.y - 0.05) / 0.15));
  const haze = built && built.haze ? 0.4 : 0; if (haze) fogC.lerp(C('#9a8a70'), haze * day);
  scene.fog.color.copy(fogC); scene.fog.near = camD * (haze ? 0.5 : 1.05); scene.fog.far = Math.max(haze ? 4200 : 6500, camD * (haze ? 3.6 : 7));
  R3.toneMappingExposure = lerp(0.9, 0.47, day) + night * 0.35;
  if (bloom) { const near = Math.min(1, camD / 900); bloom.strength = lerp(lerp(0.32, 0.6, near), 0.07, day) * (sky.visible && dir.y > -0.25 && dir.y < 0.2 ? 0.35 : 1); bloom.threshold = lerp(lerp(0.82, 0.62, near), 0.97, day); bloom.radius = lerp(0.45, 0.3, day); }
  scene.background = night > 0.6 ? new THREE.Color().setHSL(0.62, 0.45, 0.05 + 0.03 * (1 - night)) : null; sky.visible = night < 0.9;
  if (force || performance.now() - envTimer > 1500) { envTimer = performance.now(); const s2 = skyScene.userData.sky; s2.material.uniforms.sunPosition.value.copy(dir); s2.material.uniforms.turbidity.value = 3.2; s2.material.uniforms.rayleigh.value = 1.9;
    if (envRT) envRT.dispose(); envRT = pmrem.fromScene(skyScene, 0, 1, 2000); scene.environment = envRT.texture; scene.environmentIntensity = 0.15 + 0.62 * day; }
}
let shTick = 0;
function frame(now) {
  if (!active) return; raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const t = now / 1000; U.uTime.value = t;
  if (autoTime) { tod = (tod + dt / 150) % 1; overlay.querySelector('#cv-tod').value = tod; }
  sunUpdate(false);
  controls.autoRotate = autoRot && !autoRotPause && now - lastInteract > 4000; controls.autoRotateSpeed = 0.35; controls.update(); streetStep(dt);
  for (const s of systems) s.update(dt, t);
  if (!composer) makeComposer(); bloom.enabled = glowOn; if (grade) grade.uniforms.uTime.value = t; if (++shTick % 3 === 0 || shTick < 4) R3.shadowMap.needsUpdate = true; composer.render();
}
function clickPick(e) {
  const rct = canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - rct.left) / rct.width * 2 - 1, -((e.clientY - rct.top) / rct.height) * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(m, camera);
  const objs = built.landmarks.filter(l => l.obj).map(l => l.obj), hit = rc.intersectObjects(objs, true)[0]; if (!hit) return;
  let o = hit.object; while (o && !built.landmarks.find(l => l.obj === o)) o = o.parent; const lm = built.landmarks.find(l => l.obj === o); if (lm) focusLm(lm);
}
let streetIdx = 0;
function streetSpots() { // dry, open street spots: no water, not inside a building, a clear view ahead (rays against the scene)
  if (built.spots) return built.spots;
  const W = built.isWater || (() => false), vAt = l => Math.max(l.v0 + 40, Math.min(l.v1 - 160, -60));
  const dry = l => { const v = vAt(l); for (let s = v - 30; s <= Math.min(l.v1, v + 160); s += 8) if (W(...l.pt(s, 0))) return false; return true; };
  const ls = (built.lines || []).filter(l => l.len > (l.real ? 60 : 260) && Math.abs(l.u) < built.Rc * 0.6 && l.cls !== 1 && dry(l)).sort((a, b) => (a.cls === 2 ? 0 : 1) - (b.cls === 2 ? 0 : 1) || Math.abs(a.u) - Math.abs(b.u));
  const rc = new THREE.Raycaster(), objs = [], out = []; root.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o.visible) objs.push(o); }); // every mesh, landmarks in groups too
  for (const l of ls.slice(0, 40)) { if (out.length >= 8) break;
    for (const v of [vAt(l), l.v0 + 20, (l.v0 + l.v1) / 2]) { if (v + 60 > l.v1) continue;
      const [cx, cz] = l.pt(v, 0), [tx, tz] = l.pt(v + 120, 0);
      rc.set(v3(cx, 120, cz), v3(0, -1, 0)); rc.far = 200; const down = rc.intersectObjects(objs, false)[0]; if (down && down.point.y > 1.5) continue; // inside or under something
      const dir = v3(tx - cx, 0, tz - cz).normalize(); rc.set(v3(cx, 3, cz), dir); rc.far = 70; if (rc.intersectObjects(objs, false).length) continue; // blocked view
      const side = k => { rc.set(v3(cx, 3, cz), v3(-dir.z * k, 0, dir.x * k)); rc.far = 30; return rc.intersectObjects(objs, false).length ? 1 : 0; };
      out.push({ cx, cz, tx, tz, l, v, sc: side(1) + side(-1) }); break; } }
  out.sort((a, b) => b.sc - a.sc); // streets with houses on both sides first
  return (built.spots = out);
}
// ---------- street level: walk a real street at eye height, look around, hop to another street ----------
let street = null; const EYE = 3.4, WALK = 11, walkRay = new THREE.Raycaster();
function streetPose(S) { const [x, z] = S.l.pt(S.v, S.lat), [ax, az] = S.l.pt(S.v + S.dir * 10, S.lat), base = Math.atan2(az - z, ax - x), a = base + S.yaw, bob = S.walking ? Math.sin(S.t * 7.5) * 0.09 : 0;
  return { p: v3(x, EYE + bob, z), t: v3(x + Math.cos(a) * 40, EYE + bob + Math.tan(S.pitch) * 40, z + Math.sin(a) * 40) }; }
function streetView() { // each press picks another street
  const sp = streetSpots(); if (!sp.length) return flyCam(0, 0, 90, 0.8, 1.2);
  const spot = sp[streetIdx++ % sp.length], S = { l: spot.l, v: spot.v, dir: 1, lat: 0, yaw: 0, pitch: 0.04, walking: false, t: 0, n: sp.length };
  const pose = streetPose(S), s0 = performance.now(), fromT = controls.target.clone(), fromP = camera.position.clone(); street = null; lastInteract = s0 + 1e9; autoRot = false; overlay.querySelector('#cv-rot').checked = false; controls.enabled = false;
  overlay.classList.add('street'); walkHud(S);
  (function st(now) { if (!active) return; const u = Math.min(1, (now - s0) / 1500), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(fromT, pose.t, e); camera.position.lerpVectors(fromP, pose.p, e);
    if (u < 1) requestAnimationFrame(st); else { street = S; S.walking = true; walkHud(S); } })(s0);
}
function streetStep(dt) { const S = street; if (!S) return; S.t += dt;
  if (S.walking) { const nv = S.v + S.dir * WALK * dt, [nx, nz] = S.l.pt(nv + S.dir * 6, S.lat), end = nv > S.l.v1 - 12 || nv < S.l.v0 + 12 || (built.isWater && built.isWater(nx, nz));
    S.rayT = (S.rayT || 0) + dt; let hit = false; if (S.rayT > 0.3) { S.rayT = 0; const [px, pz] = S.l.pt(S.v, S.lat), [qx, qz] = S.l.pt(S.v + S.dir * 10, S.lat); walkRay.set(v3(px, 2.2, pz), v3(qx - px, 0, qz - pz).normalize()); walkRay.far = 11; // something in the way: a tree, a kiosk, a wall
      hit = walkRay.intersectObjects(S.objs || (S.objs = root.children.filter(o => o.isMesh || o.isInstancedMesh)), false).some(h => h.point.y > 0.6); }
    if (end || hit) { S.dir *= -1; S.yaw = 0; S.turns = (S.turns || 0) + 1; if (S.turns > 3 && S.t < 6) { S.walking = false; walkHud(S); } } else S.v = nv; } // at the end of the street, turn round and walk back
  if (keysCv.ArrowLeft || keysCv.a) S.yaw -= dt * 1.3; if (keysCv.ArrowRight || keysCv.d) S.yaw += dt * 1.3;
  const pose = streetPose(S); camera.position.copy(pose.p); controls.target.copy(pose.t); camera.lookAt(pose.t); }
function leaveStreet(quiet) { if (!street && !overlay.classList.contains('street')) return; street = null; overlay.classList.remove('street'); controls.enabled = true; lastInteract = performance.now(); if (!quiet && built) flyCam(0, 0, built.Rc * 1.9, 0.8, 0.95); }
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
  const from = controls.target.clone(), to = v3(lm.x, 0, lm.z), off = camera.position.clone().sub(from), want = off.clone().setLength(Math.max(140, Math.min(off.length(), 420))), s0 = performance.now(); lastInteract = s0;
  (function st(now) { const u = Math.min(1, (now - s0) / 900), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; controls.target.lerpVectors(from, to, e); camera.position.copy(controls.target).add(off.clone().lerp(want, e)); if (u < 1) requestAnimationFrame(st); })(s0);
  const name = lm.k === 'WONDER' ? '★ ' + lm.w.n : lm.k === 'RAILSTN' ? 'Railway station' : lm.k === 'HALL' ? 'Town hall' : lm.k === 'FAITH_LOCAL' ? ({ islam: 'Mosque', east: 'Temple and pagoda', south: 'Temple' }[built && built.site && built.site.faith] || 'Parish church') : (DISTRICTS[lm.k] || [lm.k])[0];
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
    ${b.landmarks.filter(l => l.k === 'WONDER').map(l => `<span class="dchip" style="--c:#ffd166" onclick="CityView.focus('W:${l.w.id}')">★ ${esc(l.w.n)}</span>`).join('')}</div>
    <div class="sec">Population 1700–2060</div>${spark(yrs.map(yy => cityPop(c, yy) * 1000), yrs, y)}${worksHtml()}`;
  hudNotes();
}
function worksHtml() {
  try { if (typeof mode === 'undefined' || mode !== 'campaign' || !state || typeof WORKS === 'undefined') return '';
    if (!playerCities(state.year).includes(city)) return `<div class="sec">City works</div><div class="note">Not one of your cities in ${state.year}.</div>`;
    if (Math.abs(year - state.year) > 4) return `<div class="sec">City works</div><div class="note">Return to ${state.year} to build here.</div>`;
    return `<div class="sec">City works · ⚒ ${fmtP(state.prod)} stored</div><div class="works">` + WORKS.map(w => { const st = workStatus(city, w);
      if (st.built) return `<div class="wk done"><b>✓ ${esc(w.n)}</b><em>built ${st.built}</em></div>`;
      if (st.lock) return `<div class="wk lock"><b>${esc(w.n)}</b><em>${esc(st.lock)}</em></div>`;
      return `<div class="wk"><b>${esc(w.n)}</b><em>${esc(w.d)}</em><button ${state.prod >= st.cost ? '' : 'disabled'} onclick="CityView.buildHere('${w.id}')">Build · ${fmtP(st.cost)} ⚒</button></div>`; }).join('') + '</div>';
  } catch (e) { return ''; } }
function buildHere(id) { if (!city || typeof buildWork !== 'function') return; if (buildWork(city.n, id)) { setYear(year); const w = WORKS.find(x => x.id === id); const lm = { park: null }[id]; overlay.querySelector('#cv-notes').dataset.focus = 'Built: ' + w.n; hudNotes(); } }
function hudNotes() { const el = overlay.querySelector('#cv-notes'), f = el.dataset.focus; el.innerHTML = (f ? `<div class="cv-focus">📍 ${esc(f)}</div>` : '') + `<div class="kicker">What you're seeing</div>` + [...new Set(built.notes)].map(n => `<div>· ${esc(n)}</div>`).join('') + `<div class="note">Generated from this city's real population, districts and geography for ${year}. ${built.realStreets ? 'Streets and blocks follow today\'s real plan (map data © OpenStreetMap contributors); the buildings on them are illustrative.' : 'Buildings and street layout are illustrative, not a survey.'}</div>`; }
function focus(k) { const lm = k.startsWith('W:') ? built.landmarks.find(l => l.k === 'WONDER' && l.w.id === k.slice(2)) : built.landmarks.find(l => l.k === k); if (lm) focusLm(lm); }

// ---------- open / close ----------
let openSeq = 0; // closing (or opening another city) while one is still loading cancels the first
async function open(c, y) {
  if (window.HAS_GL === false) { window.toast ? toast(`🏙 ${cityName(c, y || view.year)}: walking the city needs WebGL, which this browser has switched off.`) : console.warn('Walking the city needs WebGL.'); return; }
  try { window.Sound && Sound.fx('whoosh'); } catch (e) {}
  if (!R3) { try { init(); } catch (e) { console.warn('city view unavailable:', e && e.message); window.toast && toast('Walking the city needs WebGL, which this browser has switched off.'); return; } }
  overlay.classList.add('open'); document.body.classList.add('cv-open'); overlay.querySelector('#cv-card').innerHTML = '<div class="kicker">Loading the city…</div>'; { const yy = Math.round(y || view.year); overlay.querySelector('#cv-year').textContent = yy; overlay.querySelector('#cv-slider').value = yy; }
  const seq = ++openSeq; await loadGeo(c); await loadStreets(c); await loadCore(c); if (seq !== openSeq) return;
  city = c; year = Math.round(y || view.year); active = true; overlay.classList.add('open'); document.body.classList.add('cv-open');
  overlay.querySelector('#cv-notes').dataset.focus = ''; resize(); emitters = []; build(c, year);
  const Rc = built.Rc; controls.target.set(0, 0, 0); controls.maxDistance = Math.max(1200, Rc * 7);
  const away = built.site.water ? Math.atan2(-built.site.water.z, -built.site.water.x) : 0.8; // look from land towards the water
  camera.position.set(Math.cos(away) * Rc * 1.5, Rc * 0.8 + 70, Math.sin(away) * Rc * 1.5);
  tod = 0.36; autoTime = overlay.querySelector('#cv-auto').checked; sunUpdate(true); hud(); last = performance.now(); raf = requestAnimationFrame(frame);
}
function close() { if (!overlay) return; openSeq++; leaveStreet(true); setTimeout(() => window.dispatchEvent(new Event('cityview-close')), 0); const cw = overlay.querySelector('#cv-cmpw'); if (cw._stopLapse) cw._stopLapse(); cw.className = 'cv-cmpw'; active = false; cancelAnimationFrame(raf); if (playT) togglePlay(); overlay.classList.remove('open'); document.body.classList.remove('cv-open'); clearScene(); if (typeof draw === 'function') draw(); }
window.cityStyle = c => c._reg || (c._reg = (() => { try { return siteOf(c).reg; } catch (e) { return 'med'; } })()); // the city's regional building style, for the world map's city models too
window.CityView = { buildHere, thenNow, _built: () => built, _top: (h = 1900) => { controls.target.set(0, 0, 0); camera.position.set(0, h, 1); controls.update(); },  open, close, focus, get active() { return active; } };
