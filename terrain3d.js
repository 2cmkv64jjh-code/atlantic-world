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

export function buildTerrain(scene, ways) {
  const t00 = performance.now(), T = { group: new THREE.Group() }, FINE = Math.min(innerWidth, innerHeight) < 600 ? 3 : 4; scene.add(T.group);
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
  for (const c of CITIES) if (c.h >= 0) calm[c.h] = 2; for (const w of WONDERS) { const h = pickHex(w.x, w.yy); if (h >= 0) calm[h] = 2; } // towns and wonders stand on level ground
  const amp = new Float32Array(N), LV = new Uint8Array(N).fill(1); // LV: 1 a plain fan of six, or FINE for relief and shores
  for (let i = 0; i < N; i++) { const t = TER[i]; if (t === 12) { amp[i] = calm[i] === 2 ? 0 : calm[i] ? R * .3 : R * (.95 + rnd2(i, 1) * .3); LV[i] = FINE; } else if (t === 11) { amp[i] = calm[i] === 2 ? 0 : calm[i] ? R * .1 : R * (.26 + rnd2(i, 2) * .14); LV[i] = FINE; } }
  // The shores wander as on the flat map (mapgl.js): the ground at a spot is taken from where the drift carries it. Every hex a shore then runs through is built finely.
  const SH = window.MapGL && MapGL.shore || (() => null), S3 = 1.7320508, kind = i => TER[i] >= 3 ? 2 : TER[i] === 2 ? 1 : 0, edge0 = new Uint8Array(N);
  const bed = new Uint8Array(N); for (let i = 0; i < N; i++) { const k0 = kind(i); bed[i] = TER[i] !== 0 ? 1 : 0; for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j < 0) continue; if (kind(j) !== k0) edge0[i] = 1; if (TER[j] !== 0) bed[i] = 1; } }
  const c0H = new Float32Array(N * 6), c0A = new Float32Array(N * 6), c0x = new Float32Array(N * 6), c0z = new Float32Array(N * 6), g0x = new Float32Array(N), g0z = new Float32Array(N);
  for (let i = 0; i < N; i++) { if (!bed[i]) continue;
    for (let k = 0; k < 6; k++) { const a = NB[i * 6 + k], b = NB[i * 6 + (k + 1) % 6], ha = a < 0 ? -13 : H[a], hb = b < 0 ? -13 : H[b], hi = H[i], q = i * 6 + k; c0H[q] = (hi + ha + hb) / 3; c0A[q] = a >= 0 && b >= 0 ? Math.min(amp[i], amp[a], amp[b]) : 0;
      const x1 = DX[k] * HW, z1 = DZ[k] * HW, x2 = DX[(k + 1) % 6] * HW, z2 = DZ[(k + 1) % 6] * HW, d1 = ha - hi, d2 = hb - hi, det = x1 * z2 - x2 * z1; c0x[q] = (d1 * z2 - d2 * z1) / det; c0z[q] = (x1 * d2 - x2 * d1) / det; g0x[i] += c0x[q] / 6; g0z[i] += c0z[q] / 6; } } // slope of the plane through the three centres
  const hexOf = (x, z) => { const r = (z - R) / R / 1.5, q = x / R / S3 - r * .5, t = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(t), da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - t); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; if (b < 0 || b >= ROWS) return -1; const k = a + ((b - (b & 1)) >> 1); return k < 0 || k >= COLS ? -1 : b * COLS + k; }; // pickHex without the search
  // a spot within its hex: the two corners it lies between and its shares of them
  let lp = 0, ls = 0, wp = 0, ws = 0, wc = 0; const loc = (i, x, z) => { const lx = (x - HX[i]) / R, lz = (z - HY[i]) / R; ls = (Math.round(Math.atan2(lz, lx) / (Math.PI / 3)) + 6) % 6; lp = (ls + 5) % 6; const det = CX[lp] * CZ[ls] - CX[ls] * CZ[lp]; wp = Math.max(0, (lx * CZ[ls] - CX[ls] * lz) / det); ws = Math.max(0, (CX[lp] * lz - lx * CZ[lp]) / det); wc = Math.max(0, 1 - wp - ws); };
  // the ground there after the drift: height, relief, slope, and the hex it comes from (with lp, ls, wp, ws, wc set for that hex)
  let By = 0, Ba = 0, Bx = 0, Bz = 0, Bi = 0; const drift = (x, z) => { const w = SH(x, z); if (w) { x += w[0]; z += w[1]; } const i = Bi = hexOf(x, z); if (i < 0 || !bed[i]) { By = -13; Ba = Bx = Bz = 0; wc = 1; wp = ws = 0; lp = 0; ls = 1; return; } loc(i, x, z); const a = i * 6 + lp, b = i * 6 + ls; By = wc * H[i] + wp * c0H[a] + ws * c0H[b]; Ba = wc * amp[i] + wp * c0A[a] + ws * c0A[b]; Bx = wc * g0x[i] + wp * c0x[a] + ws * c0x[b]; Bz = wc * g0z[i] + wp * c0z[a] + ws * c0z[b]; };
  { const code = (x, z) => { drift(x, z); return (Bi < 0 ? 0 : kind(Bi)) * 2 + (By < SEA ? 1 : 0); };
    for (let i = 0; i < N; i++) { const e = edge0[i]; if (!e) { let nr = 0; for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j >= 0 && edge0[j]) { nr = 1; break; } } if (!nr) continue; } const k0 = kind(i), x = HX[i], z = HY[i]; let c0 = -1, hit = false; const see = (px, pz) => { const c = code(px, pz); if (c0 < 0) c0 = c; if (c !== c0 || c >> 1 !== k0) hit = true; };
      see(x, z); for (let k = 0; k < 6 && !hit; k++) { see(x + CX[k] * R, z + CZ[k] * R); if (e && !hit) see(x + DX[k] * HW / 2, z + DZ[k] * HW / 2); } if (hit) { LV[i] = FINE; bed[i] = 1; } } }
  // heights and slopes as built; m tells how far a spot may follow the drift: not at all along the side of a plain fan, whose edge is straight
  const fH = H.slice(), fC = c0H.slice(), fx = c0x.slice(), fz = c0z.slice(), gx0 = g0x.slice(), gz0 = g0z.slice(), cM = new Uint8Array(N * 6);
  for (let i = 0; i < N; i++) { if (!bed[i]) continue; const xi = LV[i] > 1; if (xi) { drift(HX[i], HY[i]); fH[i] = By; gx0[i] = Bx; gz0[i] = Bz; } for (let k = 0; k < 6; k++) { const a = NB[i * 6 + k], b = NB[i * 6 + (k + 1) % 6], xa = a >= 0 && LV[a] > 1, xb = b >= 0 && LV[b] > 1, q = i * 6 + k; if (xi || xa || xb) { drift(HX[i] + CX[k] * R, HY[i] + CZ[k] * R); fC[q] = By; fx[q] = Bx; fz[q] = Bz; } if (xi && xa && xb) cM[q] = 1; } }
  // height anywhere: the same sum the mesh is built from
  T.heightAt = (x, z) => { const i = hexOf(x, z); if (i < 0 || !bed[i]) return -13; loc(i, x, z); const a = i * 6 + lp, b = i * 6 + ls; let y = wc * fH[i] + wp * fC[a] + ws * fC[b]; if (LV[i] === 1) return y; const m = wc + wp * cM[a] + ws * cM[b]; if (m <= 0) return y; drift(x, z); y += (By - y) * m; if (Ba > 0) y += Ba * m * peaks(x, z); return y; };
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

  // colour, woods and dryness at the six corners and the centre of a hex; along the shores the water's hexes take those of the land beside them, for the land may reach into them
  const tones = new Map(), mixT = [0, 0, 0, 0, 0], one = (j, o, w) => { for (let c = 0; c < 3; c++) o[c] += col[j * 3 + c] * w; o[3] += veg(j) * w; o[4] += dry(j) * w; };
  const tone = i => { let K = tones.get(i); if (K) return K; K = new Float32Array(35); const sea = TER[i] < 3, shoreHex = sea && LV[i] > 1 || sea && edge0[i], t = [0, 0, 0, 0, 0];
    if (!sea || !shoreHex) one(i, t, 1); else { let L = []; for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j >= 0 && TER[j] >= 3) L.push(j); } if (!L.length) for (let k = 0; k < 6; k++) { const j = NB[i * 6 + k]; if (j >= 0) for (let q = 0; q < 6; q++) { const h = NB[j * 6 + q]; if (h >= 0 && TER[h] >= 3) L.push(h); } } if (L.length) for (const j of L) one(j, t, 1 / L.length); else for (let c = 0; c < 3; c++) t[c] = hex[3][c]; } K.set(t, 30);
    for (let k = 0; k < 6; k++) { const all = [i, NB[i * 6 + k], NB[i * 6 + (k + 1) % 6]].filter(j => j >= 0), dryL = all.filter(j => TER[j] >= 3), js = sea && !shoreHex ? all : dryL, o = [0, 0, 0, 0, 0]; if (js.length) for (const j of js) one(j, o, 1 / js.length); else for (let c = 0; c < 5; c++) o[c] = t[c]; K.set(o, k * 5); }
    tones.set(i, K); return K; };

  // ---------- meshes, in chunks so only what is in view is drawn ----------
  const ringStart = L => { const o = [0]; for (let r = 1; r <= L; r++) o.push(r === 1 ? 1 : o[r - 1] + 6 * (r - 1)); return o; }, PAT = {};
  for (const L of [1, FINE]) { const st = ringStart(L), V = (r, s, q) => r === 0 ? 0 : st[r] + ((s * r + q) % (6 * r)), vs = [[0, 0, 0, 0]], ix = [];
    for (let r = 1; r <= L; r++) for (let s = 0; s < 6; s++) for (let q = 0; q < r; q++) { const p = (s + 5) % 6; vs.push([p, s, r / L * (1 - q / r), r / L * (q / r)]); }
    for (let r = 1; r <= L; r++) for (let s = 0; s < 6; s++) for (let q = 0; q < r; q++) { ix.push(V(r, s, q), V(r - 1, s, q), V(r, s, q + 1)); if (q < r - 1) ix.push(V(r - 1, s, q), V(r - 1, s, q + 1), V(r, s, q + 1)); }
    PAT[L] = { n: vs.length, p: Int8Array.from(vs, v => v[0]), s: Int8Array.from(vs, v => v[1]), u: Float64Array.from(vs, v => v[2]), w: Float64Array.from(vs, v => v[3]), ix }; }
  const mat = T.mat = terrainMaterial(T), CW = 40, CR = 36; T.chunks = [];
  for (let cr = 0; cr < ROWS; cr += CR) for (let cc = 0; cc < COLS; cc += CW) { const ids = []; let nv = 0, ni = 0;
    for (let r = cr; r < Math.min(ROWS, cr + CR); r++) for (let c = cc; c < Math.min(COLS, cc + CW); c++) { const i = r * COLS + c; if (!bed[i]) continue; ids.push(i); nv += PAT[LV[i]].n; ni += PAT[LV[i]].ix.length; }
    if (!ids.length) continue;
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), bio = new Uint8Array(nv * 4), ex = new Uint8Array(nv * 4), hx = new Uint16Array(nv * 2), lo = new Int16Array(nv * 2), idx = new Uint32Array(ni); let v = 0, q = 0;
    for (const i of ids) { const P = PAT[LV[i]], b0 = v, r = (i / COLS) | 0, c = i % COLS, lat = latOf(i), K = tone(i), fine = LV[i] > 1;
      for (let vk = 0; vk < P.n; vk++) { const p = P.p[vk], s = P.s[vk], up = P.u[vk], us = P.w[vk], uc = 1 - up - us, lx = CX[p] * up + CX[s] * us, lz = CZ[p] * up + CZ[s] * us, x = HX[i] + lx * R, z = HY[i] + lz * R, a = i * 6 + p, b = i * 6 + s;
        let y = uc * fH[i] + up * fC[a] + us * fC[b], gx = uc * gx0[i] + up * fx[a] + us * fx[b], gz = uc * gz0[i] + up * fz[a] + us * fz[b], A = 0; for (let k = 0; k < 5; k++) mixT[k] = uc * K[30 + k] + up * K[p * 5 + k] + us * K[s * 5 + k];
        if (fine) { const m = uc + up * cM[a] + us * cM[b]; if (m > 0) { drift(x, z); y += (By - y) * m; gx += (Bx - gx) * m; gz += (Bz - gz) * m; A = Ba * m; if (Bi >= 0 && Bi !== i) { const Q = tone(Bi); for (let k = 0; k < 5; k++) mixT[k] += (wc * Q[30 + k] + wp * Q[lp * 5 + k] + ws * Q[ls * 5 + k] - mixT[k]) * m; }
            if (A > 0) { const f = peaks(x, z), e = R * .1; y += A * f; gx += A * (peaks(x + e, z) - f) / e; gz += A * (peaks(x, z + e) - f) / e; // plus the fall of the range toward its foot
              const r2 = Math.hypot(lx, lz); if (r2 > .01) { const fall = f * Math.min(0, A - amp[i]) / (r2 * R); gx += fall * lx / r2; gz += fall * lz / r2; } } } }
        pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; const nl = 126 / Math.hypot(gx, 1, gz); nor[v * 4] = -gx * nl; nor[v * 4 + 1] = nl; nor[v * 4 + 2] = -gz * nl;
        for (let k = 0; k < 3; k++) bio[v * 4 + k] = 255 * Math.min(1, mixT[k]);
        ex[v * 4] = 255 * mixT[3]; ex[v * 4 + 1] = 255 * lat; ex[v * 4 + 2] = 255 * mixT[4]; ex[v * 4 + 3] = 255 * Math.min(1, A / R / 1.2); bio[v * 4 + 3] = isNaN(lakeY[i]) ? 0 : Math.max(60, Math.min(255, 140 + (y - lakeY[i]) * 12)); // in a lake's hex: 140 is the water's level
        hx[v * 2] = c; hx[v * 2 + 1] = r; lo[v * 2] = lx * 32000; lo[v * 2 + 1] = lz * 32000; v++; }
      for (const k of P.ix) idx[q++] = b0 + k; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aBio', new THREE.BufferAttribute(bio, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(ex, 4, true)); g.setAttribute('aHex', new THREE.BufferAttribute(hx, 2)); g.setAttribute('aL', new THREE.BufferAttribute(lo, 2, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; T.group.add(m); T.chunks.push(m); }

  buildWater(T, scene, lakes); buildRivers(T, ways); buildTrees(T);
  T.landShown = i => TER[i] !== 0; tones.clear(); T.fine = LV; { const d = T.bio.image.data; for (let i = 0; i < N; i++) { const k = i * 4; if (TER[i] < 3) { d[k + 3] = 255; continue; } for (let c = 0; c < 3; c++) d[k + c] = 255 * Math.min(1, col[i * 3 + c]); d[k + 3] = Math.round(veg(i) * 14) * 16 + Math.round(dry(i) * 14); } T.bio.needsUpdate = true; } T.ms = Math.round(performance.now() - t00);
  return T;
}

// ---------- per-hex textures: nation or lens colour, and which edges are borders ----------
function hexTex() { const t = new THREE.DataTexture(new Uint8Array(N * 4), COLS, ROWS, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
const LAND_GLSL = /* glsl */`
uniform sampler2D uNoise, uPol, uEdge; uniform float uTime, uFar, uLens, uR, uGrid, uNight; varying vec3 vWp, vBioC, vNw; varying vec4 vEx; varying vec2 vLoc; varying float vLake; flat varying vec2 vHx;
uniform highp sampler2D uCity, uWn, uIds, uBio; uniform sampler2D uFarm;
// the frontiers wander over the land as they do on the flat map (mapgl.js), and settle onto the hexes as the eye comes near
vec4 wn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(uWn, (i + f + .5) / 256., 0.); }
ivec2 hOff(ivec2 a) { return clamp(ivec2(a.x + (a.y - (a.y & 1)) / 2, a.y), ivec2(0), ivec2(COLS_N, ROWS_N) - 1); }
ivec2 hAx(vec2 P, out vec2 l) { float r = P.y / 1.5, q = P.x / 1.7320508 - r * .5; vec3 c = vec3(q, r, -q - r), k = floor(c + .5), d = abs(k - c); if (d.x > d.y && d.x > d.z) k.x = -k.y - k.z; else if (d.y > d.z) k.y = -k.x - k.z; l = P - vec2(1.7320508 * (k.x + k.y * .5), 1.5 * k.y); return ivec2(k.xy); }
const ivec2 HNB[6] = ivec2[6](ivec2(1, 0), ivec2(0, 1), ivec2(-1, 1), ivec2(-1, 0), ivec2(0, -1), ivec2(1, -1));
float calmAt(vec2 P) { float r = P.y / 1.5, q = P.x / 1.7320508 - r * .5; vec2 f = vec2(q, r), i = floor(f); f -= i; ivec2 I = ivec2(i); vec3 w; ivec2 a, b = hOff(I + ivec2(1, 0)), c = hOff(I + ivec2(0, 1)); if (f.x + f.y < 1.) { a = hOff(I); w = vec3(1. - f.x - f.y, f.x, f.y); } else { a = hOff(I + 1); w = vec3(f.x + f.y - 1., 1. - f.y, 1. - f.x); } return dot(w, vec3(texelFetch(uIds, a, 0).b, texelFetch(uIds, b, 0).b, texelFetch(uIds, c, 0).b)); }
// the natural ground: colour, woods (a) and dryness from the three nearest places, after a drift of their own, so that no wood or desert ends along a row of hexes
void bioAt(vec2 xz, inout vec3 col, inout float veg, inout float dry) {
  vec2 P = vec2(xz.x, xz.y - uR) / uR; P += (wn(P * .83 + vec2(27.1, 9.4)).rg - .5) * 1.15 + (wn(P * 2.3 + vec2(3.3, 61.7)).rg - .5) * .62 + (wn(P * 6.7 + vec2(44.2, 18.9)).rg - .5) * .26;
  float r = P.y / 1.5, q = P.x / 1.7320508 - r * .5; vec2 f = vec2(q, r), i = floor(f); f -= i; ivec2 I = ivec2(i), h[3]; vec3 w; h[1] = hOff(I + ivec2(1, 0)); h[2] = hOff(I + ivec2(0, 1)); if (f.x + f.y < 1.) { h[0] = hOff(I); w = vec3(1. - f.x - f.y, f.x, f.y); } else { h[0] = hOff(I + 1); w = vec3(f.x + f.y - 1., 1. - f.y, 1. - f.x); }
  w = w * w * w; vec4 s = vec4(0.); float dr = 0., n = 0.; for (int k = 0; k < 3; k++) { vec4 t = texelFetch(uBio, h[k], 0); int m = int(t.a * 255. + .5); if (m == 255) continue; float wt = w[k]; s += vec4(pow(t.rgb, vec3(2.2)), float(m >> 4) / 14.) * wt; dr += float(m & 15) / 14. * wt; n += wt; }
  if (n > .004) { float k = smoothstep(.004, .03, n); s /= n; col = mix(col, s.rgb, k); veg = mix(veg, s.a, k); dry = mix(dry, dr / n, k); } }
// the place whose colour a spot takes, and how far off the nearest frontier runs
ivec2 wander(vec2 xz, ivec2 own, float amp, out float dB, out float dH, out bool lit) { // dH: how far off the edge of the lit country runs, and whether this spot is in it
  vec2 P = vec2(xz.x, xz.y - uR) / uR, l; float pe = max(fwidth(P.x), fwidth(P.y)); vec2 W = (wn(P * .42 + vec2(11.3, 3.1)).rg - .5) * 1.3 + (wn(P * 1.05 + vec2(5.7, 41.2)).rg - .5) * .72; if (pe < .6) W += (wn(P * 2.6 + vec2(71.9, 8.4)).rg - .5) * .36 * (1. - smoothstep(.25, .6, pe)); if (pe < .2) W += (wn(P * 6.1 + vec2(23.4, 57.7)).rg - .5) * .15 * (1. - smoothstep(.08, .2, pe));
  ivec2 H = hAx(P + W * amp * mix(1., .22, smoothstep(.25, .9, calmAt(P))), l), at = own; int id[7]; vec2 ce[7]; bool hl[7]; float best = 1e9; int ib = -1; dB = dH = 9.; lit = false;
  for (int k = 0; k < 7; k++) { ivec2 J = hOff(k == 0 ? H : H + HNB[k - 1]); vec4 q = texelFetch(uIds, J, 0); float an = float(k - 1) * 1.0471976; ce[k] = k == 0 ? vec2(0.) : 1.7320508 * vec2(cos(an), sin(an)); id[k] = q.a < .5 ? -1 : int(q.r * 255. + .5) + 256 * int(q.g * 255. + .5); hl[k] = q.a > .9; if (id[k] < 0) continue; vec2 d = l - ce[k]; float dd = dot(d, d); if (dd < best) { best = dd; ib = k; at = J; } }
  if (ib >= 0) { lit = hl[ib]; for (int k = 0; k < 7; k++) if (id[k] >= 0 && (id[k] != id[ib] || hl[k] != lit)) { vec2 d = l - ce[k]; float e = (dot(d, d) - best) / (2. * length(ce[k] - ce[ib])); if (id[k] != id[ib]) dB = min(dB, e); if (hl[k] != lit) dH = min(dH, e); } }
  return at; }
 vec2 gGrad = vec2(0.); float gRough = .93;
float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// farmland: blocks of field turned to the lie of the land, split into strips; how many blocks are under the plough follows the rural population of the year.
// style 0 open strips, 1 hedged fields, 2 big modern fields, 3 pivot circles, 4 rice paddies, 5 gardens watered from a river
vec3 fields(vec3 land, vec4 fm, float slope, float up, out float cover) {
  float st = floor(fm.g * 255. + .5), an = fm.b * 6.2831; vec2 p = vWp.xz / uR, w = texture2D(uNoise, p * .33).rg - .5; float sc = st < .5 ? 4.6 : st < 1.5 ? 4.3 : st < 2.5 ? 2.7 : st < 3.5 ? 2.1 : st < 4.5 ? 5.4 : 6.; float c0 = cos(an), s0 = sin(an);
  vec2 g = mat2(c0, -s0, s0, c0) * p * sc + w * (st < 1.5 ? .85 : st < 2.5 ? .42 : st < 3.5 ? .05 : .7), id = floor(g), f = fract(g), fw = fwidth(g); float bl = max(fw.x, fw.y), vis = 1. - smoothstep(.22, .7, bl), h = hs(id + 11.);
  float n = st < .5 ? 2. + floor(h * 4.) : st < 1.5 ? 1. + floor(h * 2.6) : st < 2.5 ? 1. + floor(h * 1.7) : st < 3.5 ? 1. : 2. + floor(h * 3.); bool ve = fract(h * 7.3) > .5; float q = (ve ? f.x : f.y) * n, lg = ve ? f.y : f.x, si = floor(q), hh = hs(id * 1.7 + si * 3.1 + 5.); q = fract(q);
  float on = step(hs(id + 3.), fm.r * 1.12); vec3 wheat = vec3(.56, .43, .13), green = vec3(.20, .33, .07), past = vec3(.17, .275, .068), plow = vec3(.30, .205, .105), hay = vec3(.44, .37, .13), c;
  if (st > 3.5 && st < 4.5) c = hh < .34 ? vec3(.16, .30, .27) : hh < .8 ? vec3(.21, .38, .085) : vec3(.40, .42, .12); else if (st > 4.5) c = hh < .55 ? vec3(.125, .245, .055) : hh < .8 ? vec3(.21, .33, .08) : vec3(.42, .33, .14);
  else { c = hh < .27 ? wheat : hh < .52 ? green : hh < .76 ? past : hh < .85 ? plow : hay; c *= .90 + .20 * hs(id + si + 17.); if (st > 1.5 && hh > .955) c = vec3(.66, .54, .045); }
  float fq = st < 1.5 ? 11. : st < 3.5 ? 16. : 7., row = q * fq, rw = fwidth(row), nz = texture2D(uNoise, p * 2.3).a; c *= mix(1., .86 + .28 * smoothstep(.25, .75, abs(fract(row) - .5) * 2.), 1. - smoothstep(.25, .8, rw)); c *= .86 + .26 * nz;
  float e1 = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)), e2 = min(q, 1. - q) / n, m = on;
  if (st > 2.5 && st < 3.5) { float rr = length(f - .5); m *= 1. - smoothstep(.465, .465 + fw.x * 1.5, rr); c = mix(c, c * .8, step(.5, fract(rr * 14.)) * vis * .5); }
  else { float hd = st > .5 && st < 1.5 ? 1. : 0., lw = hd > .5 ? .030 : .020; float ln = 1. - smoothstep(lw, lw + max(.018, bl * 1.2), e1), l2 = 1. - smoothstep(lw * .45, lw * .45 + max(.012, bl), e2); vec3 lc = hd > .5 ? vec3(.045, .095, .030) * (.7 + .8 * nz) : st > 3.5 ? vec3(.14, .22, .06) : vec3(.36, .28, .16); c = mix(c, lc, max(ln * .92, l2 * (hd > .5 ? .55 : .35))); }
  float ok = (1. - smoothstep(.07, .17, slope)) * smoothstep(.5, 1.1, up); cover = m * ok * vis; vec3 av = st > 3.5 ? vec3(.17, .28, .085) : vec3(.30, .30, .095); c = mix(av, c, vis); return mix(land, c, ok * mix(fm.r * .50, m * .94, vis)); }
vec3 landColor() {
  vec2 q = vWp.xz / uR; float pq = max(fwidth(q.x), fwidth(q.y)), far1 = smoothstep(.030, .115, pq); mat2 T1 = mat2(.80, .60, -.60, .80); // two sets of clouds at an angle, and the finest grain only where it can be told apart: no pattern repeats
  vec4 nA = texture2D(uNoise, q * .043), nB = (texture2D(uNoise, q * .27 + .3) + texture2D(uNoise, T1 * q * .173 + .1) - 1.) * .72 + .5, nC = mix(texture2D(uNoise, q * 1.45 + .7), vec4(.5) + (texture2D(uNoise, T1 * q * .61 + .4) - .5) * .8, far1);
  float slope = 1. - normalize(vNw).y, y = vWp.y, veg = vEx.x, dry = vEx.z, mt = vEx.w, lat = vEx.y;
  vec3 b = vBioC; if (vLake < .15) bioAt(vWp.xz, b, veg, dry); b *= .76 + .48 * nA.r; b = mix(b, b * vec3(1.16, 1.02, .74), nB.g * .55 * (1. - veg)); b *= .84 + .32 * nB.r; b *= .86 + .28 * nC.a;
  // woods: dark crowns with light between them
  float crown = smoothstep(.36, .62, nC.g) * veg; b = mix(b, b * vec3(.42, .52, .40), crown * .75); b *= 1. - .16 * veg;
  // dunes
  float du = sin((q.x * 1.3 + q.y * .7 + nB.r * 1.6) * 9.) * .5 + .5; b *= mix(1., .90 + .16 * du, dry * (1. - uFar));
  // rock on the slopes, scree below, snow above the snow line (which falls toward the poles)
  vec3 rock = mix(vec3(.24, .20, .165), vec3(.46, .41, .35), nB.b * .7 + nC.r * .4); rock = mix(rock, rock * vec3(1.35, 1.08, .8), dry);
  float rk = smoothstep(.10, .34, slope + mt * .20 + (nC.r - .5) * .16) * smoothstep(.12, .42, mt); b = mix(b, rock, rk);
  float line = mix(60., 9., smoothstep(.12, .78, lat)) + (nB.r - .5) * 9.; float sn = smoothstep(line, line + 7., y - slope * 9.); b = mix(b, vec3(.86, .91, .97) * (.86 + .2 * nC.r), sn);
  float e = .035; vec4 bx = texture2D(uNoise, (q + vec2(e, 0.)) * .27 + .3), bz = texture2D(uNoise, (q + vec2(0., e)) * .27 + .3), cx = texture2D(uNoise, (q + vec2(e, 0.)) * 1.45 + .7), cz = texture2D(uNoise, (q + vec2(0., e)) * 1.45 + .7);
  vec4 b0 = texture2D(uNoise, q * .27 + .3), c0 = texture2D(uNoise, q * 1.45 + .7); float wb = .05 + .42 * mt, wc = (.035 + .05 * mt + .13 * veg) * (1. - far1); gGrad = (vec2(bx.b - b0.b, bz.b - b0.b) * wb + vec2(cx.g - c0.g, cz.g - c0.g) * wc) / e * mix(1., .5, uFar); gRough = mix(.95, .62, sn);
  return b; }
`;
const LAND_POL = /* glsl */`
  vec3 land = landColor(), landRaw = land; float yy = vWp.y, dW = 9., dH = 9.; bool lit = false; ivec2 hc = ivec2(vHx + .5); vec4 ed = texelFetch(uEdge, hc, 0); bool lakeH = vLake > .15, dryS = lakeH ? vLake > .549 : yy > ${SEA.toFixed(1)}; ivec2 hw = ed.a > .35 || dryS ? wander(vWp.xz, hc, mix(.26, 1., smoothstep(.10, .62, uFar)), dW, dH, lit) : hc; vec4 pc = texelFetch(uPol, hw, 0); vec3 pcl = pow(pc.rgb, vec3(2.2)); pcl = max(vec3(0.), mix(vec3(dot(pcl, vec3(.3, .59, .11))), pcl, 1.12));
  float lvl = ${SEA.toFixed(1)}, onLand = ed.a > .35 || dryS && pc.a > .01 ? 1. : 0.;
  // beach and sea bed
  float up = yy - lvl; vec3 fc = cross(dFdy(vWp), dFdx(vWp)); float sd = up / max(length(fc.xz) / max(abs(fc.y), 1e-6), .035) / (1. + 2.2 * uFar); // how far inland, in the plane, by the slope of the ground here
  if (!lakeH) { float bn = texture2D(uNoise, vWp.xz / uR * .8).r; float beach = 1. - smoothstep(1.2, 5.5 + 3.5 * bn, sd); vec3 sand = vec3(.70, .60, .40) * (.8 + .35 * bn); land = mix(land, sand, beach * .85); land = mix(land, vec3(.09, .27, .31), smoothstep(.0, -3., up)); land = mix(land, vec3(.01, .06, .11), smoothstep(-3., -10., up)); }
  float lum = dot(land, vec3(.3, .59, .11)); float px = max(fwidth(vLoc.x), fwidth(vLoc.y));
  float d1 = 9., d2 = 9., dg = 9.; int cm = int(ed.g * 255. + .5);
  for (int k = 0; k < 6; k++) { float a = float(k) * 1.0471976; float d = .8660254 - dot(vLoc, vec2(cos(a), sin(a))); dg = min(dg, d); } d1 = dW; if (!lakeH) d2 = max(0., yy - lvl) * .16;
  if (onLand > .5) {
    if (uLens > .5) { land = mix(land * .25, pcl * (.55 + 1.1 * lum), pc.a * .92); }
    else { vec3 tint = pcl * (.46 + 2.1 * lum); land = mix(land, tint, pc.a * mix(.13, .52, uFar)); float gl = max(1. - smoothstep(0., .5, d1), .45 * (1. - smoothstep(0., .34, d2))); land = mix(land, pcl * (.55 + .9 * lum), gl * gl * .72 * step(.7, pc.a)); }
    float w = max(.05, px * 1.7), ln = 1. - smoothstep(w * .75, w, d1), hair = 1. - smoothstep(px * .6, px * 1.5, d1);
    vec3 lc = uLens > .5 ? vec3(.03) : mix(vec3(.10, .07, .045), pcl * 1.25 + .05, step(.7, pc.a)); land = mix(land, lc, ln * (uLens > .5 ? .55 : mix(.35, .95, step(.7, pc.a)))); land = mix(land, vec3(.02), hair * .6);
    land = mix(land, land * .62, (1. - smoothstep(px * .7, px * 1.8, dg)) * .5 * uGrid); }
  // fields, stopping raggedly where the farmland ends
  bool ownF = ed.a > .35; vec4 fm = texelFetch(uFarm, ownF ? hc : hw, 0); float cov = 0.; if (fm.r > .02 && (!lakeH || vLake > .57)) { int fk = int(fm.a * 255. + .5); float de = 9.; if (ownF) for (int k = 0; k < 6; k++) if (((fk >> k) & 1) == 0) { float a = float(k) * 1.0471976; de = min(de, .8660254 - dot(vLoc, vec2(cos(a), sin(a)))); } vec4 f2 = fm; f2.r *= smoothstep(-.02, .26, de + (texture2D(uNoise, vWp.xz / uR * .5).r - .5) * .34); f2.r = f2.r > .02 ? f2.r : 0.;
    if (uLens < .5) { vec3 fl = fields(landRaw, f2, 1. - normalize(vNw).y, yy - lvl, cov); vec3 ft = pcl * (.46 + 2.1 * dot(fl, vec3(.3, .59, .11))); fl = mix(fl, ft, pc.a * mix(.13, .50, uFar)); land = mix(land, fl, step(.02, f2.r)); } }
  // towns: beaten earth or paving under the houses, ringed in the nation's colour
  vec4 ct = texelFetch(uCity, hc, 0); if (ct.r > 0. && up > .3) { float fl = ct.a, md = mod(fl, 2.); fl = floor(fl / 2.); float pl = mod(fl, 2.); fl = floor(fl / 2.); float ai = mod(fl, 16.); fl = floor(fl / 16.); float arid = mod(fl, 2.); vec2 o = vLoc - ct.gb; vec4 nz = texture2D(uNoise, vWp.xz / uR * .6), n9 = texture2D(uNoise, vWp.xz / uR * 3.7); float r0 = length(o), r = r0 + (nz.g - .5) * .12, ed0 = smoothstep(0., .05, dg);
    float ca = cos(ai * .0981748), sa = sin(ai * .0981748); vec2 gc = mat2(ca, sa, -sa, ca) * o * uR / 3.5, wb = (nz.rb - .5) * mix(.24, .03, md); gc += wb; vec2 sd = abs(fract(gc) - .5), fw = fwidth(gc); float stw = mix(.10, .15, md), street = 1. - smoothstep(stw, stw + max(.05, fw.x * 1.2), min(sd.x, sd.y)), sv = 1. - smoothstep(.35, 1.1, max(fw.x, fw.y));
    float inn = 1. - smoothstep(ct.r * .30, ct.r * .72, r); vec3 yard = mix(mix(vec3(.155, .225, .065), vec3(.42, .32, .18), arid), mix(vec3(.36, .30, .22), vec3(.30, .295, .285), md), inn) * (.78 + .44 * n9.a), road = mix(mix(vec3(.36, .28, .18), vec3(.50, .39, .24), arid), vec3(.115, .118, .128), md) * (.85 + .3 * n9.g); vec3 ub = mix(yard, road, street * sv + (1. - sv) * .30);
    if (md > .5) ub = mix(ub, vec3(.55, .55, .52), (1. - smoothstep(.008, .008 + fw.x, min(sd.x, sd.y))) * step(.5, fract((sd.x < sd.y ? gc.y : gc.x) * 2.5)) * (1. - smoothstep(.02, .08, fw.x)) * .7);
    land = mix(land, ub, (1. - smoothstep(ct.r * .86, ct.r * 1.04, r)) * .95 * ed0); float rg = 1. - smoothstep(.022 + px, .045 + px * 1.6, abs(r0 - ct.r - .05)); vec3 pct = pow(texelFetch(uPol, hc, 0).rgb, vec3(2.2)); land = mix(land, mix(pct * 1.15 + .04, vec3(1., .62, .12), pl), rg * mix(pl * .55, .9, uFar) * step(.3, pc.a) * ed0); }
  // the player's country: a golden line along its frontiers and shores, and a glow within
  if (lit && onLand > .5) { float dh = min(dH, d2 * 1.5), w2 = max(.055, px * 1.9), lu = .45 + 1.6 * dot(land, vec3(.3, .59, .11)), gl2 = 1. - smoothstep(0., .62, dh); land = mix(land, vec3(1., .66, .16) * lu, .42 * gl2 * gl2); land = mix(land, vec3(1., .74, .24), .96 * (1. - smoothstep(w2 * .7, w2, dh))); }
  // surf where the ground meets the sea
  if (!lakeH) { float t1 = texture2D(uNoise, vWp.xz / uR * 1.1 + vec2(uTime * .02, 0.)).r, s1 = .5 + .7 * sin(uTime * .9 + t1 * 9.); float fo = smoothstep(-3.2, -.7, sd) * (1. - smoothstep(s1, s1 + 1.3, sd)); land = mix(land, vec3(.86, .93, .95), fo * .80 * (.35 + .95 * t1)); }
  float cs = smoothstep(.50, .78, texture2D(uNoise, vWp.xz / uR * .0105 + vec2(uTime * .0011, uTime * .0004)).r); land *= 1. - .26 * cs; // cloud shadows drift over
  diffuseColor.rgb = land;
`;
function terrainMaterial(T) {
  T.pol = hexTex(); T.edge = hexTex(); T.farm = hexTex(); T.ids = hexTex(); T.bio = hexTex(); { const nz = new Uint8Array(65536 * 4); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const o = (y * 256 + x) * 4; nz[o] = Math.round(MT[y * 256 + x] * 255); nz[o + 1] = Math.round(MT[((y + 17) & 255) * 256 + ((x + 37) & 255)] * 255); } T.wn = new THREE.DataTexture(nz, 256, 256, THREE.RGBAFormat); T.wn.wrapS = T.wn.wrapT = THREE.RepeatWrapping; T.wn.magFilter = T.wn.minFilter = THREE.LinearFilter; T.wn.needsUpdate = true; T.calm = new Uint8Array(N); for (const c of CITIES) if (c.h >= 0) T.calm[c.h] = 255; for (const w of WONDERS) if (w.h >= 0) T.calm[w.h] = 255; } T.city = new THREE.DataTexture(new Float32Array(N * 4), COLS, ROWS, THREE.RGBAFormat, THREE.FloatType); T.city.magFilter = T.city.minFilter = THREE.NearestFilter; T.city.generateMipmaps = false; T.city.needsUpdate = true;
  const U = T.uniforms = { uNoise: { value: makeNoise() }, uPol: { value: T.pol }, uEdge: { value: T.edge }, uCity: { value: T.city }, uFarm: { value: T.farm }, uIds: { value: T.ids }, uBio: { value: T.bio }, uWn: { value: T.wn }, uTime: { value: 0 }, uFar: { value: 1 }, uLens: { value: 0 }, uR: { value: R }, uGrid: { value: 0 }, uNight: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBio, aX; attribute vec2 aHex, aL; varying vec3 vWp, vBioC, vNw; varying vec4 vEx; varying vec2 vLoc; varying float vLake; flat varying vec2 vHx;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vBioC = pow(aBio.rgb, vec3(2.2)); vLake = aBio.a; vNw = normal; vEx = aX; vLoc = aL * (32767. / 32000.); vHx = aHex;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LAND_GLSL.replace('COLS_N', COLS).replace('ROWS_N', ROWS)).replace('#include <color_fragment>', LAND_POL)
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
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uTime: { value: 0 }, uNoise: { value: makeNoise() }, uCoast: { value: ct }, uMap: { value: new THREE.Vector2(MAPW, MAPH) }, uR: { value: R }, uSun: { value: new THREE.Vector3(-.4, .75, -.55).normalize() }, uFar: { value: 1 }, uNight: { value: 0 }, uAge: { value: 0 }, uLake: { value: 0 } }),
    vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform float uTime, uR, uFar, uNight, uAge, uLake; uniform sampler2D uNoise, uCoast; uniform vec2 uMap; uniform vec3 uSun; varying vec3 vW;
#include <fog_pars_fragment>
void main(){ vec2 q = vW.xz / uR, m = vW.xz / uMap; float c = texture2D(uCoast, clamp(m, .001, .999)).r; { vec2 om = abs(m - .5) - .5; c = mix(c, 1., smoothstep(-.012, .012, max(om.x, om.y * .5))); } c = mix(c, .115 + c * .55, uLake);
  vec2 n1 = texture2D(uNoise, q * .16 + vec2(uTime * .006, uTime * .004)).rg - .5, n2 = texture2D(uNoise, q * .47 - vec2(uTime * .011, -uTime * .007)).gr - .5, n3 = (texture2D(uNoise, q * .021 + uTime * .0006).rb + texture2D(uNoise, mat2(.6, .8, -.8, .6) * q * .0137 + .3).gr) * .5;
  vec2 nn = n1 * .6 + n2 * .5; float near = 1. - uFar, px = max(fwidth(q.x), fwidth(q.y)); vec4 w1 = texture2D(uNoise, q * .83 + uTime * .004) - .5; float f1 = 1. - smoothstep(.030, .075, px), f2 = 1. - smoothstep(.016, .042, px), f3 = 1. - smoothstep(.009, .024, px); // trains of small waves, as far off as they can be told apart
  vec2 rp = vec2(.86, .51) * cos(dot(q, vec2(.86, .51)) * 27. + w1.r * 5. + n1.x * 8. - uTime * 1.5) * .050 * f1 + vec2(.97, .24) * cos(dot(q, vec2(.97, .24)) * 47. + w1.g * 6. - n2.y * 5. - uTime * 2.1) * .046 * f2 + vec2(.60, .80) * cos(dot(q, vec2(.60, .80)) * 79. - w1.r * 7. + n1.y * 6. - uTime * 2.8) * .042 * f3; rp *= .55 + 1.1 * n3.y; vec3 N = normalize(vec3(nn.x * (.10 + .05 * near) + rp.x, 1., nn.y * (.10 + .05 * near) + rp.y));
  vec3 V = normalize(cameraPosition - vW); float ndv = max(dot(N, V), 0.), fr = pow(1. - ndv, 4.);
  vec3 shal = vec3(.070, .330, .360), mid = vec3(.022, .150, .235), deep = vec3(.009, .052, .110);
  vec3 col = mix(shal, mid, smoothstep(.03, .17, c)); col = mix(col, deep, smoothstep(.13, .80, c)); col *= .80 + .42 * n3.x; float farS = 1. - smoothstep(.02, .09, px); col += (n1.x * farS + n2.y * (1. - smoothstep(.01, .05, px))) * .020;
  col = mix(col, vec3(.30, .44, .56), fr * .55); vec3 H = normalize(uSun + V); float nh = max(dot(N, H), 0.), sp = pow(nh, 520.) * .42 * f1 + pow(nh, 26.) * .036; col += (rp.x + rp.y * .6) * vec3(.16, .26, .29); col += vec3(1., .90, .72) * sp * (1. - uNight);
  // long swells rolling in to the shore
  float wv = sin(c * 150. + uTime * .8 + n1.x * 5.); float surf = smoothstep(.80, 1., wv) * (1. - uLake) * smoothstep(.118, .052, c) * (.3 + n2.x + .5); col = mix(col, vec3(.70, .85, .88), clamp(surf, 0., 1.) * .34);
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
  if (pos.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const lakeM = mat.clone(); lakeM.uniforms = Object.assign({}, mat.uniforms, { uLake: { value: 1 } }); const lm = new THREE.Mesh(lg, lakeM); lm.renderOrder = 2; scene.add(lm); T.lakes = lm; }
}

// ---------- rivers: smoothed from the survey, given their bends, and laid over the ground, wider toward the sea ----------
function buildRivers(T, RW) {
  const L = [], done = []; const all = G.rivers.map(rv => { const p = []; for (let k = 1; k < rv.length; k += 2) p.push([rv[k], rv[k + 1] + R]); return { rank: rv[0], raw: p }; }).filter(r => r.raw.length > 1).sort((a, b) => a.rank - b.rank || b.raw.length - a.raw.length);
  for (const { rank, raw } of all) { // even steps, then a running average to take out the corners of the survey grid; the ends stay put
    const st = R * .30, p = [raw[0]]; for (let k = 1; k < raw.length; k++) { const [x0, z0] = raw[k - 1], [x1, z1] = raw[k], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / st)); for (let m = 1; m <= n; m++) p.push([x0 + (x1 - x0) * m / n, z0 + (z1 - z0) * m / n]); }
    let q = p; for (let pass = 0; pass < 3; pass++) q = q.map((c, k) => { const w = Math.min(3, k, q.length - 1 - k); if (!w) return c; let x = 0, z = 0; for (let e = -w; e <= w; e++) { x += q[k + e][0]; z += q[k + e][1]; } return [x / (2 * w + 1), z / (2 * w + 1)]; });
    const mx = (x, z) => [((vn(x / R * 1.15 + 11, z / R * 1.15 + 5) - .5) * .42 + (vn(x / R * 2.6 + 3, z / R * 2.6 + 8) - .5) * .20) * R, ((vn(x / R * 1.15 + 71, z / R * 1.15 + 45) - .5) * .42 + (vn(x / R * 2.6 + 33, z / R * 2.6 + 28) - .5) * .20) * R];
    q = q.map(([x, z]) => { const [a, b] = mx(x, z); return window.MapGL && MapGL.unshore ? MapGL.unshore(x + a, z + b) : [x + a, z + b]; });
    for (const e of [0, q.length - 1]) { let bd = R * .8, bp = null; for (const o of done) { if (q[e][0] < o.x0 - R || q[e][0] > o.x1 + R || q[e][1] < o.z0 - R || q[e][1] > o.z1 + R) continue; for (const c of o.q) { const dd = Math.hypot(c[0] - q[e][0], c[1] - q[e][1]); if (dd < bd) { bd = dd; bp = c; } } } if (bp) { const dx = bp[0] - q[e][0], dz = bp[1] - q[e][1], m = Math.min(7, q.length - 1); for (let k = 0; k < m; k++) { const g = e ? q.length - 1 - k : k, f = 1 - k / m; q[g] = [q[g][0] + dx * f, q[g][1] + dz * f]; } } } // a tributary meets the bank of its river
    const fine = []; for (let k = 0; k < q.length - 1; k++) { const a = q[Math.max(0, k - 1)], b = q[k], c = q[k + 1], d = q[Math.min(q.length - 1, k + 2)]; for (const u of [0, .5]) { const u2 = u * u, u3 = u2 * u; fine.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u3))); } } fine.push(q[q.length - 1]);
    done.push({ q, x0: Math.min(...q.map(c => c[0])), x1: Math.max(...q.map(c => c[0])), z0: Math.min(...q.map(c => c[1])), z1: Math.max(...q.map(c => c[1])) });
    const w0 = (7.8 - rank) * R * (rank <= 2 ? .0185 : rank <= 3 ? .0150 : .0122); L.push({ rank, w: w0, kind: 5, pts: fine.map(([x, z]) => { const e = w0 * .8; return [x, z, Math.max(T.surfaceAt(x, z), T.surfaceAt(x + e, z), T.surfaceAt(x - e, z), T.surfaceAt(x, z + e), T.surfaceAt(x, z - e)) + .22]; }), taper: (u, p) => (.16 + .98 * Math.pow(Math.min(1, u * 1.3), .6)) * (.82 + .36 * vn(p[0] / R * 1.3, p[1] / R * 1.3)) }); }
  const mat = RW.wayMat({ f: -3, u: -14 }); T.riversBig = RW.wayMesh(L.filter(l => l.rank <= 3), mat); T.riversSmall = RW.wayMesh(L.filter(l => l.rank > 3), mat); for (const m of [T.riversBig, T.riversSmall]) if (m) T.group.add(m); else T.riversSmall = new THREE.Group(); T.riverLines = L;
}

// ---------- woods: real crowns close up, in chunks; from afar the ground shader paints them ----------
function treeGeo(kind) { const parts = [], add = (g, col, dark) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new THREE.Color(col), b = new THREE.Color(dark), t = new THREE.Color(), p = g.attributes.position; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; for (let i = 0; i < n; i++) { t.copy(b).lerp(a, (p.getY(i) - y0) / (y1 - y0 || 1)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); parts.push(g); };
  const u = R * .01, blob = (r, x, y, z, sy, c, d) => { const g = new THREE.IcosahedronGeometry(r * u, 0); g.rotateY(x + z); g.scale(1, sy, 1); g.translate(x * u, y * u, z * u); add(g, c, d); }, cone = (r, h, y, n, c, d) => { const g = new THREE.ConeGeometry(r * u, h * u, n, 1, true); g.translate(0, (y + h / 2) * u, 0); add(g, c, d); };
  if (kind === 'oak') { blob(11, 0, 14, 0, 1.05, '#ffffff', '#8a9a80'); blob(7.5, 8, 10, 3, .95, '#f0f4e0', '#7f8f76'); }
  else if (kind === 'pine') { cone(8.5, 17, 3, 6, '#dfeadb', '#7d8f86'); cone(6, 15, 14, 6, '#ffffff', '#93a59a'); }
  else if (kind === 'jungle') { blob(12, 0, 17, 0, .75, '#ffffff', '#6f8a6a'); blob(8, -8, 11, 5, .9, '#e2f0c8', '#64805f'); }
  else { for (let k = 0; k < 5; k++) { const g = new THREE.ConeGeometry(2.2 * u, 13 * u, 3); g.translate(0, 6.5 * u, 0); g.rotateX(1.95); g.rotateY(k * 1.257); g.translate(0, 21 * u, 0); add(g, '#ffffff', '#9fb07a'); } const t = new THREE.CylinderGeometry(.9 * u, 1.3 * u, 21 * u, 4, 1, true); t.translate(0, 10.5 * u, 0); add(t, '#b59a72', '#8a7354'); } // palm
  return mergeGeometries(parts); }
// close up each tree becomes a small stand of them, in keeping with the size of the houses
function groveGeo(kind) { const parts = [], u = R * .01, a = new THREE.Color(), b = new THREE.Color(), t = new THREE.Color(), add = (g, x, z, s, col, dark) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.scale(s * u, s * u, s * u); g.translate(x * u, 0, z * u); const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; a.set(col); b.set(dark); for (let i = 0; i < n; i++) { t.copy(b).lerp(a, (p.getY(i) - y0) / (y1 - y0 || 1)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); parts.push(g); };
  const ico = (r, x, y, z, sy, tw) => { const g = new THREE.IcosahedronGeometry(r, 0); g.rotateY(tw); g.scale(1, sy, 1); g.translate(x, y, z); return g; }, cone = (r, h, y, n) => { const g = new THREE.ConeGeometry(r, h, n, 1, true); g.translate(0, y + h / 2, 0); return g; }, cyl = (r, h) => { const g = new THREE.CylinderGeometry(r * .7, r, h, 3, 1, true); g.translate(0, h / 2, 0); return g; };
  const P = [[0, 0, 1], [11, 4, .82], [-9, 7, .9], [4, -11, .86], [-7, -8, .74], [13, -8, .68], [-15, -1, .7], [2, 13, .72]];
  P.slice(0, kind === 'palm' ? 3 : kind === 'pine' ? 7 : 6).forEach(([x, z, s], i) => { const br = ['#ffffff', '#eef2dc', '#e2ecd2', '#f6f6e6'][i % 4];
    if (kind === 'oak') { add(cyl(.8, 4), x, z, s, '#7a6048', '#5a4636'); add(ico(5.2, 0, 7.2, 0, .95, i), x, z, s, br, '#7d8d74'); if (i < 3) add(ico(3.5, 3.2, 5.6, 1.4, .9, i * 2), x, z, s, br, '#76866e'); }
    else if (kind === 'pine') { add(cone(4.0, 7, 1.6, 5), x, z, s, '#dfeadb', '#7d8f86'); add(cone(2.9, 6.6, 5.6, 5), x, z, s, '#ffffff', '#93a59a'); }
    else if (kind === 'jungle') { add(cyl(.7, 7 + i % 3), x, z, s, '#8a7a62', '#6b5a48'); add(ico(5.8, 0, 9 + i % 3 * 1.6, 0, .58, i), x, z, s, br, '#6f8a6a'); }
    else { add(cyl(.55, 11), x, z, s, '#b59a72', '#8a7354'); for (let k = 0; k < 6; k++) { const g = new THREE.ConeGeometry(1.0, 6, 3); g.translate(0, 3, 0); g.rotateX(1.9); g.rotateY(k * 1.047 + i); g.translate(0, 11, 0); add(g, x, z, s, '#ffffff', '#9fb07a'); } } });
  return mergeGeometries(parts); }
// a cone's tip hides one empty face for every real one: they are left out
function lean(g) { const p = g.attributes.position, keep = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); if (B.cross(C).lengthSq() > 1e-9) keep.push(i); } if (keep.length * 3 === p.count) return g; const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const s = g.attributes[k], a = new Float32Array(keep.length * 3 * s.itemSize); keep.forEach((i, j) => a.set(s.array.subarray(i * s.itemSize, (i + 3) * s.itemSize), j * 3 * s.itemSize)); o.setAttribute(k, new THREE.BufferAttribute(a, s.itemSize)); } return o; }
// the same stand in a handful of faces, for the middle distance
function standGeo(kind) { const parts = [], u = R * .01, a = new THREE.Color(), b = new THREE.Color(), t = new THREE.Color(), add = (g, x, z, s, col, dark) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.scale(s * u, s * u, s * u); g.translate(x * u, 0, z * u); const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; a.set(col); b.set(dark); for (let i = 0; i < n; i++) { t.copy(b).lerp(a, (p.getY(i) - y0) / (y1 - y0 || 1)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); parts.push(g); };
  const P = [[0, 0, 1], [11, 4, .82], [-9, 7, .9], [4, -11, .86], [-7, -8, .74], [13, -8, .68], [-15, -1, .7], [2, 13, .72]];
  P.slice(0, kind === 'palm' ? 3 : kind === 'pine' ? 7 : 6).forEach(([x, z, s], i) => { const br = ['#ffffff', '#eef2dc', '#e2ecd2', '#f6f6e6'][i % 4]; let g;
    if (kind === 'oak') { g = new THREE.OctahedronGeometry(6.1, 0); g.rotateY(i * .7); g.scale(1, .95, 1); g.translate(0, 6.6, 0); add(g, x, z, s, br, '#76866e'); }
    else if (kind === 'pine') { g = new THREE.ConeGeometry(4.0, 11.4, 5, 1, true); g.translate(0, 6.8, 0); add(g, x, z, s, '#f4faf4', '#7d8f86'); }
    else if (kind === 'jungle') { g = new THREE.OctahedronGeometry(6.8, 0); g.rotateY(i * .7); g.scale(1, .62, 1); g.translate(0, 8.6 + i % 3 * 1.6, 0); add(g, x, z, s, br, '#6a8565'); }
    else { g = new THREE.CylinderGeometry(.4, .7, 11, 3, 1, true); g.translate(0, 5.5, 0); add(g, x, z, s, '#b59a72', '#8a7354'); g = new THREE.ConeGeometry(5.4, 2.6, 6, 1, true); g.translate(0, 10.6, 0); add(g, x, z, s, '#ffffff', '#8fa06a'); } });
  return mergeGeometries(parts); }
function buildTrees(T) {
  const geo = { oak: treeGeo('oak'), pine: treeGeo('pine'), jungle: treeGeo('jungle'), palm: treeGeo('palm') }, mat = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, flatShading: true });
  for (const k in geo) geo[k] = lean(geo[k]); const CW = 10, B = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const PAL = { oak: ['#4f7a34', '#5f8a3a', '#6d8b3c', '#47702f'], pine: ['#2f5a3c', '#3a6644', '#2a4f38', '#446b45'], jungle: ['#2f7a34', '#3d8a3a', '#276a30', '#5a933c'], palm: ['#6f9a45', '#7da04a'] };
  const put = (i, kind, s, k) => { const a = rnd2(i, k * 3 + 11) * 6.283, d = Math.sqrt(rnd2(i, k * 3 + 12)) * R * .92, x = HX[i] + Math.cos(a) * d, z = HY[i] + Math.sin(a) * d, y = T.heightAt(x, z); if (y < SEA + 1.1) return; const key = kind + ':' + Math.floor((i % COLS) / CW) + ':' + Math.floor(((i / COLS) | 0) / CW); (B.get(key) || B.set(key, []).get(key)).push(x, y - .3, z, s * (.75 + rnd2(i, k * 3 + 13) * .6), rnd2(i, k + 40), i, rnd2(i, k + 90)); };
  const near = (i, f) => { for (let k = 0; k < 6; k++) { const j = T.NB[i * 6 + k]; if (j >= 0 && f(TER[j])) return true; } return false; };
  for (let i = 0; i < N; i++) { const t = TER[i]; if (t < 3 || CHEX[i]) continue; const la = Math.abs(llOf(i)[1]);
    if (t === 5) for (let k = 0; k < 11; k++) put(i, la > 52 && rnd2(i, k + 70) < .4 ? 'pine' : 'oak', 1, k); else if (t === 6) for (let k = 0; k < 12; k++) put(i, 'pine', 1, k); else if (t === 7) for (let k = 0; k < 13; k++) put(i, 'jungle', 1.05, k);
    else if (t === 13) for (let k = 0; k < 4; k++) put(i, 'oak', .7, k); else if ((t === 11 || t === 12) && near(i, u => u >= 5 && u <= 7)) for (let k = 0; k < 5; k++) put(i, la > 40 ? 'pine' : 'oak', .85, k); else if (t === 3 && rnd2(i, 6) < .55) for (let k = 0; k < 2; k++) put(i, la > 52 ? 'pine' : 'oak', .8, k); else if (t === 8 && rnd2(i, 6) < .06 || (la < 24 && t >= 3 && t <= 4 && near(i, u => u < 3) && rnd2(i, 9) < .6)) for (let k = 0; k < 3; k++) put(i, 'palm', .95, k); }
  T.trees = new THREE.Group(); T.group.add(T.trees); T.treeG = [geo, { oak: groveGeo('oak'), pine: groveGeo('pine'), jungle: groveGeo('jungle'), palm: groveGeo('palm') }, { oak: standGeo('oak'), pine: standGeo('pine'), jungle: standGeo('jungle'), palm: standGeo('palm') }]; for (const s of T.treeG) for (const k in s) s[k] = lean(s[k]); T.treeN = -1;
  for (const [key, a] of B) { const kind = key.split(':')[0], n = a.length / 7, hx = new Int32Array(n), rk = new Float32Array(n), m = new THREE.InstancedMesh(geo[kind], mat, n), pal = PAL[kind]; for (let k = 0; k < n; k++) { const o = k * 7, s = a[o + 3], v = a[o + 4]; hx[k] = a[o + 5]; rk[k] = a[o + 6]; M.compose(P.set(a[o], a[o + 1], a[o + 2]), Q.setFromAxisAngle(Y, v * 40), S.set(s, s * (.85 + v * .4), s)); m.setMatrixAt(k, M); m.setColorAt(k, C.set(pal[Math.floor(v * 97) % pal.length]).offsetHSL((v - .5) * .02, 0, (v - .5) * .07)); } m.castShadow = true; m.computeBoundingSphere(); m.userData = { kind, hx, rk, n, shown: n, sig: 0, m0: m.instanceMatrix.array.slice(), c0: m.instanceColor.array.slice() }; T.trees.add(m); }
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
  const d = T.edge.image.data, on = view.lens !== 'terrain', q = T.ids.image.data; for (let i = 0; i < N; i++) { const k = i * 4, p = on && TER[i] > 2 ? polAt(si, i) + 1 : 0; q[k] = p & 255; q[k + 1] = p >> 8; q[k + 2] = T.calm[i]; q[k + 3] = TER[i] > 2 ? T.hl && T.hl[i] ? 255 : 170 : 0; } T.ids.needsUpdate = true;
  for (let i = 0; i < N; i++) { const k = i * 4; if (TER[i] < 3) { d[k] = d[k + 1] = d[k + 3] = 0; continue; } const p = on ? polAt(si, i) : -1; let b = 0, c = 0; for (let e = 0; e < 6; e++) { const j = T.NB[i * 6 + e]; if (j < 0) continue; if (TER[j] < 3) c |= 1 << e; else if (p >= 0 && polAt(si, j) !== p) b |= 1 << e; } d[k] = b; d[k + 1] = p >= 0 ? c : 0; d[k + 3] = 255; }
  T.edge.needsUpdate = true;
}
export function paintHighlight(T, set) { const h = T.hl = new Uint8Array(N), q = T.ids.image.data; if (set) for (const i of set) h[i] = 1; for (let i = 0; i < N; i++) if (TER[i] > 2) q[i * 4 + 3] = h[i] ? 255 : 170; T.ids.needsUpdate = true; }
export function tickTerrain(T, time, dist, night, sunDir, eye) { { const nr = dist < 1150 ? 1 : 0, sh = dist < 1900; const lc = dist < 5200; if (lc !== T.landS) { T.landS = lc; T.chunks.forEach(m => { m.castShadow = lc; }); } const key = nr * 2 + (sh ? 1 : 0), E = eye || { x: 0, y: 1e6, z: 0 }, L = T.treeE || (T.treeE = [1e9, 0, 0]); if (T.trees.visible && (key !== T.treeN || Math.hypot(E.x - L[0], E.y - L[1], E.z - L[2]) > 24)) { T.treeN = key; L[0] = E.x; L[1] = E.y; L[2] = E.z; /* near stands tree by tree, the next in few faces, the far woods as single crowns */ for (const m of T.trees.children) { const b = m.boundingSphere, d = Math.hypot(b.center.x - E.x, b.center.y - E.y, b.center.z - E.z) - b.radius * .8, q = nr ? d < 400 ? 1 : 2 : 0, g = T.treeG[q][m.userData.kind]; m.castShadow = sh && d < 1500; if (m.geometry !== g) m.geometry = g; } } }
  const far = Math.max(0, Math.min(1, (dist - 900) / 4200)), U = T.uniforms, W = T.waterMat.uniforms; U.uTime.value = W.uTime.value = time % 3600; U.uFar.value = W.uFar.value = far; U.uGrid.value = Math.max(0, Math.min(1, (2600 - dist) / 1400)); U.uNight.value = W.uNight.value = night ? 1 : 0; W.uSun.value.copy(sunDir).normalize();
  T.trees.visible = T.trees.userData.show !== false && dist < 2900; T.riversSmall.visible = dist < 4200;
}
// towns[]: { h, x, z, size (in hexes), modern, mine, ang 0..15, arid }
export function paintTowns(T, towns) { const d = T.city.image.data; d.fill(0); for (const c of towns) { const k = c.h * 4; d[k] = c.size; d[k + 1] = (c.x - HX[c.h]) / R; d[k + 2] = (c.z - HY[c.h]) / R; d[k + 3] = (c.modern ? 1 : 0) + (c.mine ? 2 : 0) + c.ang * 4 + (c.arid ? 64 : 0); } T.city.needsUpdate = true; }
// Farmland of the year: rural density (people per square kilometre of each country) and nearness to towns decide how much of each hex is tilled, its style the region and age.
export function paintFarms(T, t) {
  const { a, st, reg } = tillage(t), d = T.farm.image.data; d.fill(0); T.freg = reg; // worked out in mapart.js, for both maps
  for (let i = 0; i < N; i++) { if (!a[i]) continue; const k = i * 4;
    let m = 0; for (let e = 0; e < 6; e++) { const j = T.NB[i * 6 + e]; if (j >= 0 && a[j] > 0) m |= 1 << e; } const row = (i / COLS) | 0, col = i % COLS; d[k] = Math.max(6, a[i] * 255); d[k + 1] = st[i]; d[k + 2] = 255 * rnd2(((row / 2) | 0) * 997 + ((col / 2) | 0), 31); d[k + 3] = m; }
  T.farm.needsUpdate = true; T.tilled = a; clearTrees(T); return a; }
// woods give way to fields: in every hex the trees go in a fixed order as more of it is tilled
function clearTrees(T) { for (const m of T.trees.children) { const u = m.userData; if (!u.hx) continue; let n = 0, sig = 7; for (let k = 0; k < u.n; k++) if (u.rk[k] > T.tilled[u.hx[k]] * .90) { n++; sig = (sig * 31 + k) | 0; } if (sig === u.sig && n === u.shown) continue; u.sig = sig; u.shown = n; const A = m.instanceMatrix.array, B = m.instanceColor.array; let j = 0; for (let k = 0; k < u.n; k++) if (u.rk[k] > T.tilled[u.hx[k]] * .90) { for (let q = 0; q < 16; q++) A[j * 16 + q] = u.m0[k * 16 + q]; for (let q = 0; q < 3; q++) B[j * 3 + q] = u.c0[k * 3 + q]; j++; } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } } // only the trees that stand are drawn at all
