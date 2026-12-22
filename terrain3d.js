// ===================== TERRAIN (three.js) =====================
// One continuous sculpted landscape in place of separate hex prisms. Every hex is a small patch whose centre sits at its
// real elevation and whose corners average the three hexes that meet there, so land rolls, shores slope into the sea and
// biomes blend. Hills and mountains are raised with ridged noise that fades to nothing where a range ends, so patches of
// different detail always meet exactly. Nation colours, borders and data lenses come from small per-hex textures.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';

export const SEA = -1.5;
const EXAG = 9, C30 = Math.cos(Math.PI / 6), CX = [], CZ = [], DX = [], DZ = [];
for (let k = 0; k < 6; k++) { const a = (30 + 60 * k) * Math.PI / 180, d = 60 * k * Math.PI / 180; CX.push(Math.cos(a)); CZ.push(Math.sin(a)); DX.push(Math.cos(d)); DZ.push(Math.sin(d)); }

// natural ground colours by terrain code (the flat map keeps its own atlas colours)
const BIO = ['#c9b98a', '#c9b98a', '#a89a72', '#8c9f4c', '#a2a558', '#5d7e3c', '#53704a', '#3a7434', '#dcb97e', '#9c9b80', '#eaf1f6', '#8c9050', '#8b8070', '#64855a'];
const rnd2 = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };

// ---------- value noise from one random table, shared by the sculpting and the shaders ----------
const NS = 256, NT = new Float32Array(NS * NS); { let a = 1234567; for (let i = 0; i < NT.length; i++) { a = (a * 16807) % 2147483647; NT[i] = a / 2147483647; } }
function vn(x, y, p = NS) { let x0 = Math.floor(x), y0 = Math.floor(y); const fx = x - x0, fy = y - y0, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); x0 = ((x0 % p) + p) % p; y0 = ((y0 % p) + p) % p;
  const x1 = (x0 + 1) % p, y1 = (y0 + 1) % p, a = NT[y0 * NS + x0], b = NT[y0 * NS + x1], c = NT[y1 * NS + x0], d = NT[y1 * NS + x1]; return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; }
const ridge = v => { const r = 1 - Math.abs(2 * v - 1); return r * r; };
function peaks(x, z) { // 0..1 ridged relief in world units
  const s = 1 / R; let h = ridge(vn(x * s * .55 + 7, z * s * .55 + 3)) * .55; h += ridge(vn(x * s * 1.25 + 31, z * s * 1.25 + 17)) * .3 * (.4 + h); h += vn(x * s * 3.1, z * s * 3.1) * .15; return Math.min(1, h * 1.25); }
let noiseTex = null;
export function makeNoise() { // tileable: R soft clouds, G finer clouds, B ridges, A speckle
  if (noiseTex) return noiseTex; const n = 256, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let a = 0, b = 0, c = 0, w = .5;
    for (let o = 0, f = 4; o < 5; o++, f *= 2, w *= .5) { a += vn(u * f, v * f, f) * w; b += vn(u * f * 2 + 40, v * f * 2 + 9, f * 2) * w; if (o < 4) c += ridge(vn(u * f + 90, v * f + 60, f)) * w; }
    const k = (y * n + x) * 4; d[k] = Math.max(0, Math.min(255, (a - .5) * 1.9 * 255 + 127)); d[k + 1] = Math.max(0, Math.min(255, (b - .5) * 1.9 * 255 + 127)); d[k + 2] = Math.min(255, c * 1.25 * 255); d[k + 3] = NT[((y * 7) % NS) * NS + (x * 3) % NS] * 90 + NT[y * NS + x] * 165; }
  noiseTex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.anisotropy = 4; noiseTex.needsUpdate = true; return noiseTex; }

export function buildTerrain(scene) {
  const T = { group: new THREE.Group() }, FINE = Math.min(innerWidth, innerHeight) < 600 ? 3 : 4; scene.add(T.group);
  // neighbours in fixed order: east, south-east, south-west, west, north-west, north-east
  const NB = new Int32Array(N * 6).fill(-1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c, o = r & 1; [[0, 1], [1, o], [1, o - 1], [0, -1], [-1, o - 1], [-1, o]].forEach(([dr, dc], k) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) NB[i * 6 + k] = rr * COLS + cc; }); }
  T.NB = NB;
  const landTop = i => 2.6 + G.elev[i] * EXAG / 100;
  // lakes: one level per lake, just under the lowest shore
  const lakeY = new Float32Array(N).fill(NaN); T.lakeY = lakeY; const lakes = [];
  for (let i = 0; i < N; i++) { if (TER[i] !== 2 || !isNaN(lakeY[i])) continue; const comp = [i], seen = new Set(comp); let lo = 1e9, sea = false;
    for (let q = 0; q < comp.length; q++) for (let k = 0; k < 6; k++) { const j = NB[comp[q] * 6 + k]; if (j < 0) continue; if (TER[j] === 2) { if (!seen.has(j)) { seen.add(j); comp.push(j); } } else if (TER[j] >= 3) lo = Math.min(lo, landTop(j)); else sea = true; }
    const y = sea || lo > 1e8 ? SEA : Math.max(SEA, lo - 1.3); comp.forEach(j => { lakeY[j] = y; }); lakes.push({ comp, y }); }
  const H = new Float32Array(N); for (let i = 0; i < N; i++) { const t = TER[i]; H[i] = t === 0 ? -13 : t === 1 ? -4.2 : t === 2 ? lakeY[i] - 5 : landTop(i); }
  T.H = H;
  // relief: which hexes are raised, and how much; rivers and cities keep level ground
  const calm = new Uint8Array(N); for (const rv of G.rivers) for (let k = 1; k < rv.length; k += 2) { const h = pickHex(rv[k], rv[k + 1] + R); if (h >= 0) calm[h] = 1; }
  for (const c of CITIES) if (c.h >= 0) calm[c.h] = 2;
  const amp = new Float32Array(N), LV = new Uint8Array(N).fill(1);
  for (let i = 0; i < N; i++) { const t = TER[i]; if (t === 12) { amp[i] = calm[i] === 2 ? 0 : calm[i] ? R * .3 : R * (.95 + rnd2(i, 1) * .3); LV[i] = FINE; } else if (t === 11) { amp[i] = calm[i] === 2 ? 0 : calm[i] ? R * .1 : R * (.26 + rnd2(i, 2) * .14); LV[i] = FINE; } }
  // shores get finer patches and a little wobble so the coastline is not a row of straight edges
  const wob = new Float32Array(N); for (let i = 0; i < N; i++) { let l = 0, w = 0; for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j < 0) continue; if (TER[j] >= 3) l = 1; else w = 1; } if ((TER[i] >= 3 && w) || (TER[i] < 3 && l)) { wob[i] = 1; if (LV[i] === 1) LV[i] = 2; } }
  const bed = new Uint8Array(N); for (let i = 0; i < N; i++) { bed[i] = TER[i] !== 0 || wob[i] ? 1 : 0; if (!bed[i]) for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j >= 0 && TER[j] !== 0) { bed[i] = 1; break; } } }
  const cH = new Float32Array(N * 6), cA = new Float32Array(N * 6), cW = new Float32Array(N * 6), cGx = new Float32Array(N * 6), cGz = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { if (!bed[i]) continue;
    for (let k = 0; k < 6; k++) { const a = NB[i * 6 + k], b = NB[i * 6 + (k + 1) % 6], ha = a < 0 ? -13 : H[a], hb = b < 0 ? -13 : H[b], hi = H[i], q = i * 6 + k;
      cH[q] = (hi + ha + hb) / 3; const same = a >= 0 && b >= 0 && LV[a] === LV[i] && LV[b] === LV[i]; cA[q] = same ? Math.min(amp[i], amp[a], amp[b]) : 0; cW[q] = same && wob[a] && wob[b] && wob[i] ? 1 : 0;
      // slope of the plane through the three centres
      const x1 = DX[k] * HW, z1 = DZ[k] * HW, x2 = DX[(k + 1) % 6] * HW, z2 = DZ[(k + 1) % 6] * HW, d1 = ha - hi, d2 = hb - hi, det = x1 * z2 - x2 * z1; cGx[q] = (d1 * z2 - d2 * z1) / det; cGz[q] = (x1 * d2 - x2 * d1) / det; } }
  const wobble = (x, z) => (vn(x / R * 1.9 + 50, z / R * 1.9 + 80) - .5) * 3.4;
  // height anywhere: the same sum the mesh is built from
  T.heightAt = (x, z) => { const i = pickHex(x, z); if (i < 0) return -13; const lx = (x - HX[i]) / R, lz = (z - HY[i]) / R; if (!bed[i]) return -13;
    let s = Math.round(Math.atan2(lz, lx) / (Math.PI / 3)); s = (s + 6) % 6; const p = (s + 5) % 6, det = CX[p] * CZ[s] - CX[s] * CZ[p]; let wp = (lx * CZ[s] - CX[s] * lz) / det, ws = (CX[p] * lz - lx * CZ[p]) / det; wp = Math.max(0, wp); ws = Math.max(0, ws); const wc = Math.max(0, 1 - wp - ws), a = i * 6 + p, b = i * 6 + s;
    let y = wc * H[i] + wp * cH[a] + ws * cH[b]; const A = wc * amp[i] + wp * cA[a] + ws * cA[b]; if (A > 0) y += A * peaks(x, z); const W = wob[i] ? wc * .35 + wp * cW[a] + ws * cW[b] : 0; if (W > 0) y += W * wobble(x, z); return y; };
  // the visible surface: water where the ground is under it
  T.surfaceAt = (x, z) => { const h = T.heightAt(x, z), i = pickHex(x, z); if (i >= 0 && !isNaN(lakeY[i])) return Math.max(h, lakeY[i]); return Math.max(h, SEA); };
  T.cornerY = (i, k) => T.surfaceAt(HX[i] + CX[k] * R * .999, HY[i] + CZ[k] * R * .999);

  // ---------- ground colour, blended at the corners ----------
  const col = new Float32Array(N * 3), tc = new THREE.Color(), hex = BIO.map(h => { tc.set(h).convertLinearToSRGB(); return [tc.r, tc.g, tc.b]; });
  const done = new Uint8Array(N); for (let i = 0; i < N; i++) { const t = TER[i], v = .95 + rnd2(i, 5) * .1; if (t !== 11 && t !== 12) { done[i] = 1; for (let c = 0; c < 3; c++) col[i * 3 + c] = Math.min(1, hex[t][c] * v); } }
  for (let pass = 0; pass < 6; pass++) { const add = []; for (let i = 0; i < N; i++) { if (done[i]) continue; let n = 0; const s = [0, 0, 0]; for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j >= 0 && done[j] && TER[j] >= 3) { n++; for (let c = 0; c < 3; c++) s[c] += col[j * 3 + c]; } } if (n) add.push([i, s.map(v => v / n)]); }
    for (const [i, s] of add) { done[i] = 1; const m = TER[i] === 12 ? .3 : .12, h = hex[TER[i]]; for (let c = 0; c < 3; c++) col[i * 3 + c] = s[c] * (1 - m) + h[c] * m; } } // hills take the colour of the country around them: green in England, sand in Arabia
  for (let i = 0; i < N; i++) if (!done[i]) for (let c = 0; c < 3; c++) col[i * 3 + c] = hex[TER[i]][c];
  const veg = i => TER[i] === 7 ? 1 : TER[i] === 5 ? .85 : TER[i] === 6 ? .8 : TER[i] === 13 ? .3 : 0, dry = i => TER[i] === 8 ? 1 : TER[i] === 4 ? .25 : 0;
  const latOf = i => Math.min(1, Math.abs(llOf(i)[1]) / 90);

  // ---------- meshes, in chunks so only what is in view is drawn ----------
  const ringStart = L => { const o = [0]; for (let r = 1; r <= L; r++) o.push(r === 1 ? 1 : o[r - 1] + 6 * (r - 1)); return o; }, PAT = {};
  for (const L of [1, 2, FINE]) { const st = ringStart(L), V = (r, s, q) => r === 0 ? 0 : st[r] + ((s * r + q) % (6 * r)), vs = [[0, 0, 0, 0]], ix = [];
    for (let r = 1; r <= L; r++) for (let s = 0; s < 6; s++) for (let q = 0; q < r; q++) { const p = (s + 5) % 6; vs.push([p, s, r / L * (1 - q / r), r / L * (q / r)]); }
    for (let r = 1; r <= L; r++) for (let s = 0; s < 6; s++) for (let q = 0; q < r; q++) { ix.push(V(r, s, q), V(r - 1, s, q), V(r, s, q + 1)); if (q < r - 1) ix.push(V(r - 1, s, q), V(r - 1, s, q + 1), V(r, s, q + 1)); }
    PAT[L] = { vs, ix }; }
  const mat = T.mat = terrainMaterial(T), CW = 40, CR = 36; T.chunks = [];
  for (let cr = 0; cr < ROWS; cr += CR) for (let cc = 0; cc < COLS; cc += CW) { const ids = []; let nv = 0, ni = 0;
    for (let r = cr; r < Math.min(ROWS, cr + CR); r++) for (let c = cc; c < Math.min(COLS, cc + CW); c++) { const i = r * COLS + c; if (!bed[i]) continue; ids.push(i); nv += PAT[LV[i]].vs.length; ni += PAT[LV[i]].ix.length; }
    if (!ids.length) continue;
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), bio = new Uint8Array(nv * 4), ex = new Uint8Array(nv * 4), hx = new Uint16Array(nv * 2), lo = new Int16Array(nv * 2), idx = new Uint32Array(ni); let v = 0, q = 0;
    for (const i of ids) { const P = PAT[LV[i]], b0 = v, r = (i / COLS) | 0, c = i % COLS, lat = latOf(i); let cgx = 0, cgz = 0; for (let k = 0; k < 6; k++) { cgx += cGx[i * 6 + k] / 6; cgz += cGz[i * 6 + k] / 6; }
      const cc3 = [], cv = [], cd = []; for (let k = 0; k < 6; k++) { const js = [i, NB[i * 6 + k], NB[i * 6 + (k + 1) % 6]].filter(j => j >= 0 && (TER[i] < 3 || TER[j] >= 3)); const m = [0, 0, 0]; let fv = 0, fd = 0; for (const j of js) { for (let z = 0; z < 3; z++) m[z] += col[j * 3 + z]; fv += veg(j); fd += dry(j); } cc3.push(m.map(x => x / js.length)); cv.push(fv / js.length); cd.push(fd / js.length); }
      for (const [p, s, wp, ws] of P.vs) { const wc = 1 - wp - ws, lx = CX[p] * wp + CX[s] * ws, lz = CZ[p] * wp + CZ[s] * ws, x = HX[i] + lx * R, z = HY[i] + lz * R, a = i * 6 + p, b = i * 6 + s;
        let y = wc * H[i] + wp * cH[a] + ws * cH[b], gx = wc * cgx + wp * cGx[a] + ws * cGx[b], gz = wc * cgz + wp * cGz[a] + ws * cGz[b]; const A = wc * amp[i] + wp * cA[a] + ws * cA[b];
        if (A > 0) { const f = peaks(x, z), e = R * .1; y += A * f; gx += A * (peaks(x + e, z) - f) / e; gz += A * (peaks(x, z + e) - f) / e; // plus the fall of the range toward its foot
          const r2 = Math.hypot(lx, lz); if (r2 > .01) { const fall = f * (A - amp[i]) / (r2 * R); gx += fall * lx / r2; gz += fall * lz / r2; } }
        const W = wob[i] ? wc * .35 + wp * cW[a] + ws * cW[b] : 0; if (W > 0) y += W * wobble(x, z);
        pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; const nl = 126 / Math.hypot(gx, 1, gz); nor[v * 4] = -gx * nl; nor[v * 4 + 1] = nl; nor[v * 4 + 2] = -gz * nl;
        for (let k = 0; k < 3; k++) bio[v * 4 + k] = 255 * Math.min(1, wc * col[i * 3 + k] + wp * cc3[p][k] + ws * cc3[s][k]);
        ex[v * 4] = 255 * (wc * veg(i) + wp * cv[p] + ws * cv[s]); ex[v * 4 + 1] = 255 * lat; ex[v * 4 + 2] = 255 * (wc * dry(i) + wp * cd[p] + ws * cd[s]); ex[v * 4 + 3] = 255 * Math.min(1, A / R / 1.2); bio[v * 4 + 3] = isNaN(lakeY[i]) ? 0 : 255;
        hx[v * 2] = c; hx[v * 2 + 1] = r; lo[v * 2] = lx * 32000; lo[v * 2 + 1] = lz * 32000; v++; }
      for (const k of P.ix) idx[q++] = b0 + k; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aBio', new THREE.BufferAttribute(bio, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(ex, 4, true)); g.setAttribute('aHex', new THREE.BufferAttribute(hx, 2)); g.setAttribute('aL', new THREE.BufferAttribute(lo, 2, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; T.group.add(m); T.chunks.push(m); }

  buildWater(T, scene, lakes); buildRivers(T); buildTrees(T);
  T.landShown = i => TER[i] !== 0;
  return T;
}

// ---------- per-hex textures: nation or lens colour, and which edges are borders ----------
function hexTex() { const t = new THREE.DataTexture(new Uint8Array(N * 4), COLS, ROWS, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
const LAND_GLSL = /* glsl */`
uniform sampler2D uNoise, uPol, uEdge; uniform float uTime, uFar, uLens, uR, uGrid, uNight; varying vec3 vWp, vBioC, vNw; varying vec4 vEx; varying vec2 vLoc; varying float vLake; flat varying vec2 vHx;
uniform sampler2D uCity; vec2 gGrad = vec2(0.); float gRough = .93;
vec3 landColor() {
  vec2 q = vWp.xz / uR; vec4 nA = texture2D(uNoise, q * .043), nB = texture2D(uNoise, q * .27 + .3), nC = texture2D(uNoise, q * 1.45 + .7);
  float slope = 1. - normalize(vNw).y, y = vWp.y, veg = vEx.x, dry = vEx.z, mt = vEx.w, lat = vEx.y;
  vec3 b = vBioC; b *= .76 + .48 * nA.r; b = mix(b, b * vec3(1.16, 1.02, .74), nB.g * .55 * (1. - veg)); b *= .84 + .32 * nB.r; b *= .86 + .28 * nC.a;
  // woods: dark crowns with light between them
  float crown = smoothstep(.36, .62, nC.g) * veg; b = mix(b, b * vec3(.42, .52, .40), crown * .75); b *= 1. - .16 * veg;
  // dunes
  float du = sin((q.x * 1.3 + q.y * .7 + nB.r * 1.6) * 9.) * .5 + .5; b *= mix(1., .90 + .16 * du, dry * (1. - uFar));
  // rock on the slopes, scree below, snow above the snow line (which falls toward the poles)
  vec3 rock = mix(vec3(.24, .20, .165), vec3(.46, .41, .35), nB.b * .7 + nC.r * .4); rock = mix(rock, rock * vec3(1.35, 1.08, .8), dry);
  float rk = smoothstep(.10, .34, slope + mt * .20 + (nC.r - .5) * .16) * smoothstep(.12, .42, mt); b = mix(b, rock, rk);
  float line = mix(60., 9., smoothstep(.12, .78, lat)) + (nB.r - .5) * 9.; float sn = smoothstep(line, line + 7., y - slope * 9.); b = mix(b, vec3(.86, .91, .97) * (.86 + .2 * nC.r), sn);
  float e = .035; vec4 bx = texture2D(uNoise, (q + vec2(e, 0.)) * .27 + .3), bz = texture2D(uNoise, (q + vec2(0., e)) * .27 + .3), cx = texture2D(uNoise, (q + vec2(e, 0.)) * 1.45 + .7), cz = texture2D(uNoise, (q + vec2(0., e)) * 1.45 + .7);
  float wb = .05 + .42 * mt, wc = .035 + .05 * mt + .13 * veg; gGrad = (vec2(bx.b - nB.b, bz.b - nB.b) * wb + vec2(cx.g - nC.g, cz.g - nC.g) * wc) / e * mix(1., .5, uFar); gRough = mix(.95, .62, sn);
  return b; }
`;
const LAND_POL = /* glsl */`
  vec3 land = landColor(); float yy = vWp.y; ivec2 hc = ivec2(vHx + .5); vec4 pc = texelFetch(uPol, hc, 0), ed = texelFetch(uEdge, hc, 0); vec3 pcl = pow(pc.rgb, vec3(2.2)); pcl = max(vec3(0.), mix(vec3(dot(pcl, vec3(.3, .59, .11))), pcl, 1.12));
  float lvl = ${SEA.toFixed(1)}, onLand = step(.35, ed.a);
  // beach and sea bed
  float up = yy - lvl; if (vLake < .5) { float bn = texture2D(uNoise, vWp.xz / uR * .8).r; float beach = 1. - smoothstep(.5, 2.1 + bn, up); vec3 sand = vec3(.70, .60, .40) * (.8 + .35 * bn); land = mix(land, sand, beach * .85); land = mix(land, vec3(.09, .27, .31), smoothstep(.0, -3., up)); land = mix(land, vec3(.01, .06, .11), smoothstep(-3., -10., up)); }
  float lum = dot(land, vec3(.3, .59, .11)); float px = max(fwidth(vLoc.x), fwidth(vLoc.y));
  float d1 = 9., d2 = 9., dg = 9.; int bm = int(ed.r * 255. + .5), cm = int(ed.g * 255. + .5);
  for (int k = 0; k < 6; k++) { float a = float(k) * 1.0471976; float d = .8660254 - dot(vLoc, vec2(cos(a), sin(a))); dg = min(dg, d); if (((bm >> k) & 1) == 1) d1 = min(d1, d); if (((cm >> k) & 1) == 1) d2 = min(d2, d); }
  if (onLand > .5) {
    if (uLens > .5) { land = mix(land * .25, pcl * (.55 + 1.1 * lum), pc.a * .92); }
    else { vec3 tint = pcl * (.46 + 2.1 * lum); land = mix(land, tint, pc.a * mix(.27, .54, uFar)); float gl = max(1. - smoothstep(0., .5, d1), .45 * (1. - smoothstep(0., .34, d2))); land = mix(land, pcl * (.55 + .9 * lum), gl * gl * .72 * step(.7, pc.a)); }
    float w = max(.05, px * 1.7), ln = 1. - smoothstep(w * .75, w, d1), hair = 1. - smoothstep(px * .6, px * 1.5, d1);
    vec3 lc = uLens > .5 ? vec3(.03) : mix(vec3(.10, .07, .045), pcl * 1.25 + .05, step(.7, pc.a)); land = mix(land, lc, ln * (uLens > .5 ? .55 : mix(.35, .95, step(.7, pc.a)))); land = mix(land, vec3(.02), hair * .6);
    land = mix(land, land * .62, (1. - smoothstep(px * .7, px * 1.8, dg)) * .5 * uGrid); }
  // towns: beaten earth or paving under the houses, ringed in the nation's colour
  vec4 ct = texelFetch(uCity, hc, 0); if (ct.r > 0. && up > .3) { vec2 o = vLoc - (ct.gb * 2. - 1.); float nn = texture2D(uNoise, vWp.xz / uR * .6).g, r = length(o) + (nn - .5) * .10, md = step(.5, ct.a), pl = step(.2, fract(ct.a * 2. + .01)), ed0 = smoothstep(0., .05, dg);
    vec3 ub = mix(vec3(.40, .32, .22), vec3(.27, .28, .29), md) * (.75 + .5 * nn); vec2 gd = abs(fract(o * 7.) - .5); ub = mix(ub, mix(vec3(.52, .43, .30), vec3(.12, .125, .135), md), (1. - smoothstep(.05, .10, min(gd.x, gd.y))) * (1. - uFar) * .8);
    land = mix(land, ub, (1. - smoothstep(ct.r * .72, ct.r, r)) * .92 * ed0); float rg = 1. - smoothstep(.022 + px, .045 + px * 1.6, abs(length(o) - ct.r - .03)); land = mix(land, mix(pcl * 1.15 + .04, vec3(1., .62, .12), pl), rg * (.55 + .35 * uFar) * step(.3, pc.a) * ed0); }
  // surf where the ground meets the sea
  if (vLake < .5) { float t1 = texture2D(uNoise, vWp.xz / uR * 1.1 + vec2(uTime * .02, 0.)).r, s1 = .28 + .22 * sin(uTime * .9 + t1 * 9.); float fo = smoothstep(-.75, -.1, up) * (1. - smoothstep(s1, s1 + .45, up)); land = mix(land, vec3(.86, .93, .95), fo * .75 * (.45 + .8 * t1)); }
  float cs = smoothstep(.50, .78, texture2D(uNoise, vWp.xz / uR * .0105 + vec2(uTime * .0011, uTime * .0004)).r); land *= 1. - .26 * cs; // cloud shadows drift over
  diffuseColor.rgb = land;
`;
function terrainMaterial(T) {
  T.pol = hexTex(); T.edge = hexTex(); T.city = hexTex();
  const U = T.uniforms = { uNoise: { value: makeNoise() }, uPol: { value: T.pol }, uEdge: { value: T.edge }, uCity: { value: T.city }, uTime: { value: 0 }, uFar: { value: 1 }, uLens: { value: 0 }, uR: { value: R }, uGrid: { value: 0 }, uNight: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBio, aX; attribute vec2 aHex, aL; varying vec3 vWp, vBioC, vNw; varying vec4 vEx; varying vec2 vLoc; varying float vLake; flat varying vec2 vHx;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vBioC = pow(aBio.rgb, vec3(2.2)); vLake = aBio.a; vNw = normal; vEx = aX; vLoc = aL * (32767. / 32000.); vHx = aHex;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LAND_GLSL).replace('#include <color_fragment>', LAND_POL)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - mat3(viewMatrix) * vec3(gGrad.x, 0., gGrad.y));');
  };
  return m; }

// ---------- sea, lakes ----------
function buildWater(T, scene, lakes) {
  // how far each point is from land, softened, for the shallows and the colour of the deep
  const D = new Float32Array(N).fill(99), q = []; for (let i = 0; i < N; i++) if (TER[i] >= 3) { D[i] = 0; q.push(i); } for (let h = 0; h < q.length; h++) { const i = q[h]; if (D[i] >= 12) continue; for (let k = 0; k < 6; k++) { const j = T.NB[i * 6 + k]; if (j >= 0 && D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); } } }
  const tw = 1024, th = 512, a = new Float32Array(tw * th), W = MAPW, Hh = MAPH; for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = pickHex((x + .5) / tw * W, (y + .5) / th * Hh); a[y * tw + x] = i < 0 ? 12 : Math.min(12, D[i]); }
  const blur = (s, dx, dy) => { const o = new Float32Array(s.length); for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { let v = 0; for (let k = -2; k <= 2; k++) v += s[Math.min(th - 1, Math.max(0, y + k * dy)) * tw + Math.min(tw - 1, Math.max(0, x + k * dx))]; o[y * tw + x] = v / 5; } return o; };
  let b = blur(blur(a, 1, 0), 0, 1); const px = new Uint8Array(tw * th * 4); for (let k = 0; k < b.length; k++) px[k * 4] = Math.min(255, b[k] / 12 * 255);
  const ct = new THREE.DataTexture(px, tw, th, THREE.RGBAFormat); ct.magFilter = ct.minFilter = THREE.LinearFilter; ct.needsUpdate = true;
  const mat = T.waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true,
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uTime: { value: 0 }, uNoise: { value: makeNoise() }, uCoast: { value: ct }, uMap: { value: new THREE.Vector2(MAPW, MAPH) }, uR: { value: R }, uSun: { value: new THREE.Vector3(-.4, .75, -.55).normalize() }, uFar: { value: 1 }, uNight: { value: 0 }, uAge: { value: 0 } }),
    vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform float uTime, uR, uFar, uNight, uAge; uniform sampler2D uNoise, uCoast; uniform vec2 uMap; uniform vec3 uSun; varying vec3 vW;
#include <fog_pars_fragment>
void main(){ vec2 q = vW.xz / uR, m = vW.xz / uMap; float c = texture2D(uCoast, clamp(m, .001, .999)).r; { vec2 om = abs(m - .5) - .5; c = mix(c, 1., smoothstep(-.012, .012, max(om.x, om.y * .5))); }
  vec2 n1 = texture2D(uNoise, q * .16 + vec2(uTime * .006, uTime * .004)).rg - .5, n2 = texture2D(uNoise, q * .47 - vec2(uTime * .011, -uTime * .007)).gr - .5, n3 = texture2D(uNoise, q * .021 + uTime * .0006).rb;
  vec2 nn = n1 * .6 + n2 * .5; float near = 1. - uFar; vec3 N = normalize(vec3(nn.x * (.12 + .34 * near), 1., nn.y * (.12 + .34 * near)));
  vec3 V = normalize(cameraPosition - vW); float ndv = max(dot(N, V), 0.), fr = pow(1. - ndv, 4.);
  vec3 shal = vec3(.070, .330, .360), mid = vec3(.022, .150, .235), deep = vec3(.009, .052, .110);
  vec3 col = mix(shal, mid, smoothstep(.03, .17, c)); col = mix(col, deep, smoothstep(.13, .80, c)); col *= .80 + .42 * n3.x; col += (n1.x + n2.y) * .020 * (1. - .5 * uFar);
  col = mix(col, vec3(.30, .44, .56), fr * .55); vec3 H = normalize(uSun + V); float sp = pow(max(dot(N, H), 0.), 320.) * .30 * near + pow(max(dot(N, H), 0.), 40.) * .028; col += vec3(1., .90, .70) * sp * (1. - uNight);
  // long swells rolling in to the shore
  float wv = sin(c * 150. + uTime * .8 + n1.x * 5.); float surf = smoothstep(.80, 1., wv) * smoothstep(.150, .055, c) * (.3 + n2.x + .5); col = mix(col, vec3(.70, .85, .88), clamp(surf, 0., 1.) * .34);
  float cs = smoothstep(.50, .78, texture2D(uNoise, q * .0105 + vec2(uTime * .0011, uTime * .0004)).r); col *= 1. - .22 * cs; col *= 1. - .72 * uNight;
  gl_FragColor = vec4(col, mix(.50, 1., smoothstep(.030, .115, c)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}` });
  const g = new THREE.PlaneGeometry(MAPW * 3, MAPH * 3); g.rotateX(-Math.PI / 2); const sea = new THREE.Mesh(g, mat); sea.position.set(MAPW / 2, SEA, MAPH / 2); sea.renderOrder = 2; scene.add(sea); T.sea = sea;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(MAPW * 3, MAPH * 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#06182a' })); floor.position.set(MAPW / 2, -13.2, MAPH / 2); scene.add(floor); T.floor = floor;
  // lakes: a sheet over the lake and its shore ring; the land hides what lies under it
  const pos = [], one = (i, y) => { for (let k = 0; k < 6; k++) { const p = (k + 1) % 6; pos.push(HX[i], y, HY[i], HX[i] + CX[p] * R, y, HY[i] + CZ[p] * R, HX[i] + CX[k] * R, y, HY[i] + CZ[k] * R); } };
  for (const L of lakes) { if (L.y <= SEA + .01) continue; const s = new Set(L.comp); for (const i of L.comp) for (let k = 0; k < 6; k++) { const j = T.NB[i * 6 + k]; if (j >= 0 && TER[j] >= 3) s.add(j); } for (const i of s) one(i, L.y); }
  if (pos.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const lm = new THREE.Mesh(lg, mat); lm.renderOrder = 2; scene.add(lm); T.lakes = lm; }
}

// ---------- rivers: ribbons laid over the ground, wider toward the sea ----------
function buildRivers(T) {
  const make = (lo, hi) => { const pos = [], idx = [], nor = []; let base = 0;
    for (const rv of G.rivers) { if (rv[0] < lo || rv[0] > hi) continue; const raw = []; for (let k = 1; k < rv.length; k += 2) raw.push([rv[k], rv[k + 1] + R]); if (raw.length < 2) continue;
      const pts = []; const c = new THREE.CatmullRomCurve3(raw.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); let len = 0; for (let k = 1; k < raw.length; k++) len += Math.hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1]); const n = Math.max(2, Math.ceil(len / (R * .42)));
      for (let k = 0; k <= n; k++) pts.push(c.getPoint(k / n)); const w0 = (7.5 - rv[0]) * R * .0115;
      pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n, k + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, wob = 1 + .35 * (vn(p.x / R * 1.3, p.z / R * 1.3) - .5), w = w0 * (.55 + .6 * k / n) * wob, mx = Math.sin(k * 1.7) * R * .02, px = p.x - dz / l * mx, pz = p.z + dx / l * mx;
        const x1 = px - dz / l * w, z1 = pz + dx / l * w, x2 = px + dz / l * w, z2 = pz - dx / l * w, y = Math.max(T.surfaceAt(px, pz), T.surfaceAt(x1, z1), T.surfaceAt(x2, z2)) + .35; pos.push(x1, y, z1, x2, y, z2); nor.push(0, 1, 0, 0, 1, 0); if (k < n) idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); base += 2; }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#2f7f96', roughness: .22, metalness: .1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20 })); m.receiveShadow = true; T.group.add(m); return m; };
  T.riversBig = make(0, 3); T.riversSmall = make(4, 99);
}

// ---------- woods: real crowns close up, in chunks; from afar the ground shader paints them ----------
function treeGeo(kind) { const parts = [], add = (g, col, dark) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new THREE.Color(col), b = new THREE.Color(dark), t = new THREE.Color(), p = g.attributes.position; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; for (let i = 0; i < n; i++) { t.copy(b).lerp(a, (p.getY(i) - y0) / (y1 - y0 || 1)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); parts.push(g); };
  const u = R * .01, blob = (r, x, y, z, sy, c, d) => { const g = new THREE.IcosahedronGeometry(r * u, 0); g.rotateY(x + z); g.scale(1, sy, 1); g.translate(x * u, y * u, z * u); add(g, c, d); }, cone = (r, h, y, n, c, d) => { const g = new THREE.ConeGeometry(r * u, h * u, n, 1, true); g.translate(0, (y + h / 2) * u, 0); add(g, c, d); };
  if (kind === 'oak') { blob(11, 0, 14, 0, 1.05, '#ffffff', '#8a9a80'); blob(7.5, 8, 10, 3, .95, '#f0f4e0', '#7f8f76'); }
  else if (kind === 'pine') { cone(8.5, 17, 3, 6, '#dfeadb', '#7d8f86'); cone(6, 15, 14, 6, '#ffffff', '#93a59a'); }
  else if (kind === 'jungle') { blob(12, 0, 17, 0, .75, '#ffffff', '#6f8a6a'); blob(8, -8, 11, 5, .9, '#e2f0c8', '#64805f'); }
  else { for (let k = 0; k < 5; k++) { const g = new THREE.ConeGeometry(2.2 * u, 13 * u, 3); g.translate(0, 6.5 * u, 0); g.rotateX(1.95); g.rotateY(k * 1.257); g.translate(0, 21 * u, 0); add(g, '#ffffff', '#9fb07a'); } const t = new THREE.CylinderGeometry(.9 * u, 1.3 * u, 21 * u, 4, 1, true); t.translate(0, 10.5 * u, 0); add(t, '#b59a72', '#8a7354'); } // palm
  return mergeGeometries(parts); }
function buildTrees(T) {
  const geo = { oak: treeGeo('oak'), pine: treeGeo('pine'), jungle: treeGeo('jungle'), palm: treeGeo('palm') }, mat = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, flatShading: true });
  const CW = 24, B = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const PAL = { oak: ['#4f7a34', '#5f8a3a', '#6d8b3c', '#47702f'], pine: ['#2f5a3c', '#3a6644', '#2a4f38', '#446b45'], jungle: ['#2f7a34', '#3d8a3a', '#276a30', '#5a933c'], palm: ['#6f9a45', '#7da04a'] };
  const put = (i, kind, s, k) => { const a = rnd2(i, k * 3 + 11) * 6.283, d = Math.sqrt(rnd2(i, k * 3 + 12)) * R * .92, x = HX[i] + Math.cos(a) * d, z = HY[i] + Math.sin(a) * d, y = T.heightAt(x, z); if (y < SEA + 1.1) return; const key = kind + ':' + Math.floor((i % COLS) / CW) + ':' + Math.floor(((i / COLS) | 0) / CW); (B.get(key) || B.set(key, []).get(key)).push(x, y - .3, z, s * (.75 + rnd2(i, k * 3 + 13) * .6), rnd2(i, k + 40)); };
  const near = (i, f) => { for (let k = 0; k < 6; k++) { const j = T.NB[i * 6 + k]; if (j >= 0 && f(TER[j])) return true; } return false; };
  for (let i = 0; i < N; i++) { const t = TER[i]; if (t < 3 || CHEX[i]) continue; const la = Math.abs(llOf(i)[1]);
    if (t === 5) for (let k = 0; k < 11; k++) put(i, la > 52 && rnd2(i, k + 70) < .4 ? 'pine' : 'oak', 1, k); else if (t === 6) for (let k = 0; k < 12; k++) put(i, 'pine', 1, k); else if (t === 7) for (let k = 0; k < 13; k++) put(i, 'jungle', 1.05, k);
    else if (t === 13) for (let k = 0; k < 4; k++) put(i, 'oak', .7, k); else if ((t === 11 || t === 12) && near(i, u => u >= 5 && u <= 7)) for (let k = 0; k < 5; k++) put(i, la > 40 ? 'pine' : 'oak', .85, k); else if (t === 3 && rnd2(i, 6) < .55) for (let k = 0; k < 2; k++) put(i, la > 52 ? 'pine' : 'oak', .8, k); else if (t === 8 && rnd2(i, 6) < .06 || (la < 24 && t >= 3 && t <= 4 && near(i, u => u < 3) && rnd2(i, 9) < .6)) for (let k = 0; k < 3; k++) put(i, 'palm', .95, k); }
  T.trees = new THREE.Group(); T.group.add(T.trees);
  for (const [key, a] of B) { const kind = key.split(':')[0], n = a.length / 5, m = new THREE.InstancedMesh(geo[kind], mat, n), pal = PAL[kind]; for (let k = 0; k < n; k++) { const o = k * 5, s = a[o + 3], v = a[o + 4]; M.compose(P.set(a[o], a[o + 1], a[o + 2]), Q.setFromAxisAngle(Y, v * 40), S.set(s, s * (.85 + v * .4), s)); m.setMatrixAt(k, M); m.setColorAt(k, C.set(pal[Math.floor(v * 97) % pal.length]).offsetHSL((v - .5) * .02, 0, (v - .5) * .07)); } m.castShadow = true; m.computeBoundingSphere(); T.trees.add(m); }
}

// ---------- updates ----------
const pc = new THREE.Color();
export function paintTerrain(T, si, t) {
  const L = view.lens, d = T.pol.image.data, pol = L === 'political', cache = new Map();
  const parse = s => { let v = cache.get(s); if (!v) { pc.setStyle(s); pc.convertLinearToSRGB(); v = [pc.r * 255, pc.g * 255, pc.b * 255]; cache.set(s, v); } return v; };
  for (let i = 0; i < N; i++) { const k = i * 4; if (TER[i] < 3) { d[k + 3] = 0; continue; }
    if (L === 'terrain') { d[k + 3] = 0; continue; }
    if (pol) { const p = polAt(si, i); if (p < 0) { d[k + 3] = 0; continue; } const c = parse(pcolor(p)); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = NATIVE.has(p) ? 120 : 255; }
    else { const c = parse(hexFill(i, si, t)); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } }
  T.pol.needsUpdate = true; T.uniforms.uLens.value = pol || L === 'terrain' ? 0 : 1; T.trees.userData.show = pol || L === 'terrain';
}
export function paintBorders(T, si) {
  const d = T.edge.image.data, on = view.lens !== 'terrain';
  for (let i = 0; i < N; i++) { const k = i * 4; if (TER[i] < 3) { d[k] = d[k + 1] = d[k + 3] = 0; continue; } const p = on ? polAt(si, i) : -1; let b = 0, c = 0; for (let e = 0; e < 6; e++) { const j = T.NB[i * 6 + e]; if (j < 0) continue; if (TER[j] < 3) c |= 1 << e; else if (p >= 0 && polAt(si, j) !== p) b |= 1 << e; } d[k] = b; d[k + 1] = p >= 0 ? c : 0; d[k + 3] = 255; }
  T.edge.needsUpdate = true;
}
export function tickTerrain(T, time, dist, night, sunDir) {
  const far = Math.max(0, Math.min(1, (dist - 900) / 4200)), U = T.uniforms, W = T.waterMat.uniforms; U.uTime.value = W.uTime.value = time % 3600; U.uFar.value = W.uFar.value = far; U.uGrid.value = Math.max(0, Math.min(1, (2600 - dist) / 1400)); U.uNight.value = W.uNight.value = night ? 1 : 0; W.uSun.value.copy(sunDir).normalize();
  T.trees.visible = T.trees.userData.show !== false && dist < 2900; T.riversSmall.visible = dist < 4200;
}
// towns[]: { h, x, z, size 0..1, modern, mine }
export function paintTowns(T, towns) { const d = T.city.image.data; d.fill(0); for (const c of towns) { const k = c.h * 4; d[k] = 255 * c.size; d[k + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (c.x - HX[c.h]) / R)); d[k + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (c.z - HY[c.h]) / R)); d[k + 3] = (c.modern ? 128 : 0) + (c.mine ? 64 : 0); } T.city.needsUpdate = true; }
