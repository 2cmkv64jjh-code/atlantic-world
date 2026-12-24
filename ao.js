// ===================== SOFT CONTACT SHADOWS =====================
// Ambient occlusion from the depth buffer alone: corners, eaves, narrow streets and the feet of walls grow darker, as they do in life.
// Half-size, twelve taps on a turned spiral, then a blur that stops at edges. Works on any scene without drawing it a second time.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from './vendor/jsm/postprocessing/Pass.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = `uniform highp sampler2D tDepth; uniform vec4 uCam; uniform vec2 uTan;
  float vz(float d){ return uCam.x * uCam.y / ((uCam.y - uCam.x) * d - uCam.y); }
  // half-size pixels lie on the corners of the full-size ones: always read, and always reckon with, the middle of a full-size pixel, or level ground shows bands
  vec2 sn(vec2 u){ vec2 s = vec2(textureSize(tDepth, 0)); return (floor(u * s + .01) + .5) / s; }
  float zAt(vec2 u){ return vz(texture2D(tDepth, u).x); }
  vec3 pos(vec2 u, float z){ return vec3((u * 2. - 1.) * uTan * -z, z); }`;
export class DepthAO extends Pass {
  constructor(camera, w, h, o = {}) {
    super(); this.camera = camera; this.o = o; const rt = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.a = rt(); this.b = rt(); const cam = { value: new THREE.Vector4(1, 1000, 0, 0) }, tan = { value: new THREE.Vector2(1, 1) }, px = { value: new THREE.Vector2(1, 1) }, tD = { value: null }; this.u = { cam, tan, px, tD };
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: { tDepth: tD, uCam: cam, uTan: tan, uPx: px, ...u }, depthTest: false, depthWrite: false, toneMapped: false });
    this.ao = mk(DEPTH + `uniform vec2 uPx; uniform vec4 uR; varying vec2 vUv;
      void main(){ vec2 U = sn(vUv); float d = texture2D(tDepth, U).x; if (d >= 1.) { gl_FragColor = vec4(1.); return; } float z = vz(d); vec3 P = pos(U, z); vec2 q = 2. / vec2(textureSize(tDepth, 0));
        float zl = zAt(U - vec2(q.x, 0.)), zr = zAt(U + vec2(q.x, 0.)), zd = zAt(U - vec2(0., q.y)), zu = zAt(U + vec2(0., q.y));
        vec3 dx = abs(zl - z) < abs(zr - z) ? P - pos(U - vec2(q.x, 0.), zl) : pos(U + vec2(q.x, 0.), zr) - P, dy = abs(zd - z) < abs(zu - z) ? P - pos(U - vec2(0., q.y), zd) : pos(U + vec2(0., q.y), zu) - P; vec3 N = normalize(cross(dx, dy));
        float R = clamp(uR.x * -z + uR.y, uR.y, uR.z), rs = min(.075, R / (-z * uTan.y * 2.)), asp = uTan.y / uTan.x, sum = 0.; vec2 c = floor(gl_FragCoord.xy); float n = fract(52.9829189 * fract(dot(c, vec2(.06711056, .00583715)))), a0 = n * 6.2831;
        R = min(R, rs * -z * uTan.y * 2.); float R2 = R * R, bias = .012 * R + .00035 * -z;
        for (int i = 0; i < 12; i++) { float t = (float(i) + .5 + n * .6) / 12.6, a = a0 + float(i) * 2.39996; vec2 u = vUv + vec2(cos(a) * asp, sin(a)) * rs * (.08 + .92 * t * sqrt(t)); if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) continue; u = sn(u); vec3 v = pos(u, zAt(u)) - P; float d2 = dot(v, v); sum += max(0., dot(v, N) - bias) / (sqrt(d2) + .001) * max(0., 1. - d2 / R2); }
        float o = pow(clamp(1. - sum / 12. * uR.w, 0., 1.), 1.35); gl_FragColor = vec4(vec3(mix(o, 1., smoothstep(uCam.z * .5, uCam.z, -z))), 1.); }`, { uR: { value: new THREE.Vector4(.012, 2.2, 20, 2.4) } });
    this.blur = mk(DEPTH + `uniform sampler2D tA; uniform vec2 uDir; varying vec2 vUv; void main(){ float z = zAt(sn(vUv)), s = 0., w = 0.; for (int i = -3; i <= 3; i++) { vec2 u = vUv + uDir * float(i); float k = exp(-float(i * i) * .13) * exp(-abs(zAt(sn(u)) - z) / (.02 * -z + .25)); s += texture2D(tA, u).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`, { tA: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.mix = mk(`uniform sampler2D tC, tA; uniform float uK; uniform vec3 uTint; varying vec2 vUv; void main(){ vec4 c = texture2D(tC, vUv); float a = texture2D(tA, vUv).r, l = dot(c.rgb, vec3(.3, .6, .1)); a = mix(1., a, uK * (1. - smoothstep(1.2, 3.2, l))); c.rgb *= mix(uTint, vec3(1.), a); gl_FragColor = c; }`, { tC: { value: null }, tA: { value: null }, uK: { value: o.k ?? 1 }, uTint: { value: new THREE.Color(o.tint || '#4a4650') } });
    this.q = new FullScreenQuad(this.ao); if (o.r) this.ao.uniforms.uR.value.set(...o.r); this.far = o.far || 6000; this.setSize(w, h); }
  setSize(w, h) { const k = this.o.scale || .5; this.w = Math.max(2, Math.round(w * k)); this.h = Math.max(2, Math.round(h * k)); this.a.setSize(this.w, this.h); this.b.setSize(this.w, this.h); this.u.px.value.set(1 / this.w, 1 / this.h); }
  render(R, write, read) { const c = this.camera, q = this.q, D = read.depthTexture; if (!D) { this.enabled = false; return; } this.u.tD.value = D; this.u.cam.value.set(c.near, c.far, this.far, 0); const t = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1); this.u.tan.value.set(t * c.aspect, t);
    const auto = R.autoClear; R.autoClear = false; q.material = this.ao; R.setRenderTarget(this.a); q.render(R);
    q.material = this.blur; this.blur.uniforms.tA.value = this.a.texture; this.blur.uniforms.uDir.value.set(1.4 / this.w, 0); R.setRenderTarget(this.b); q.render(R); this.blur.uniforms.tA.value = this.b.texture; this.blur.uniforms.uDir.value.set(0, 1.4 / this.h); R.setRenderTarget(this.a); q.render(R);
    q.material = this.mix; this.mix.uniforms.tC.value = read.texture; this.mix.uniforms.tA.value = this.a.texture; R.setRenderTarget(this.renderToScreen ? null : write); q.render(R); R.autoClear = auto; }
  dispose() { this.a.dispose(); this.b.dispose(); [this.ao, this.blur, this.mix].forEach(m => m.dispose()); this.q.dispose(); } }
