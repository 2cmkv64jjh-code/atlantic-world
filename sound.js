// ===================== SOUND =====================
// Everything is synthesized with the Web Audio API: no sound files. A generative score in the
// manner of each age (harpsichord minuets, Romantic piano and strings, brass and timpani, electric
// piano, ambient synths) plus small effects for turns, discoveries, events, great people and wonders.
// Starts on the first tap or click (browsers forbid sound before that); the 🔊 button and the menu turn it off.
(function () {
  const KEY = 'aw-sound';
  const pref = (() => { try { return Object.assign({ music: 1, sfx: 1 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { music: 1, sfx: 1 }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {} };
  let ctx = null, comp, musicBus, sfxBus, revIn, noiseBuf, timer = 0, era = -1, wantEra = 0, nextT = 0, step = 0, bar = 0, motif = null;

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    const out = ctx.createGain(); out.gain.value = 0.8; comp.connect(out); out.connect(ctx.destination);
    // a soft hall: a decaying noise impulse
    const n = ctx.sampleRate * 2.8, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const rev = ctx.createConvolver(); rev.buffer = b; const rg = ctx.createGain(); rg.gain.value = 0.32; rev.connect(rg); rg.connect(comp); revIn = rev;
    musicBus = ctx.createGain(); musicBus.gain.value = pref.music ? 0.3 : 0; musicBus.connect(comp);
    const ms = ctx.createGain(); ms.gain.value = 0.55; musicBus.connect(ms); ms.connect(rev);
    sfxBus = ctx.createGain(); sfxBus.gain.value = pref.sfx ? 0.55 : 0; sfxBus.connect(comp);
    const ss = ctx.createGain(); ss.gain.value = 0.25; sfxBus.connect(ss); ss.connect(rev);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (pref.music || pref.sfx) ctx.resume(); });
    return true;
  }

  // ---------- voices ----------
  function env(g, t, a, peak, d, sus, rel, len) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + d); g.gain.setValueAtTime(Math.max(0.0001, peak * sus), t + len); g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel); }
  function osc(type, f, t, end, dest, detune) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune; o.connect(dest); o.start(t); o.stop(end); return o; }
  const V = {
    harpsi(bus, m, t, v) { const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.9); lp.Q.value = 2;
      g.connect(bus); lp.connect(g); env(g, t, 0.003, 0.22 * v, 0.9, 0.05, 0.3, 0.9); osc('sawtooth', f, t, t + 1.4, lp); osc('square', f * 2, t, t + 1.4, lp, 4); },
    piano(bus, m, t, v, len = 1.6) { const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 8), t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + len);
      g.connect(bus); lp.connect(g); env(g, t, 0.005, 0.3 * v, 0.4, 0.35, 0.8, len); osc('triangle', f, t, t + len + 1, lp); osc('sine', f * 2, t, t + len + 1, lp); osc('sine', f, t, t + len + 1, lp, 7); },
    pad(bus, ms, t, len, v, bright = 900) { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = bright; lp.Q.value = 0.6; g.connect(bus); lp.connect(g);
      env(g, t, Math.min(1.6, len * 0.4), 0.11 * v, 0.3, 0.85, 1.6, len); for (const m of ms) { const f = mtof(m); osc('sawtooth', f, t, t + len + 2, lp, -7); osc('sawtooth', f, t, t + len + 2, lp, 7); } },
    horn(bus, m, t, len, v) { const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.12); lp.frequency.linearRampToValueAtTime(1000, t + len);
      g.connect(bus); lp.connect(g); env(g, t, 0.07, 0.16 * v, 0.2, 0.75, 0.35, len); osc('sawtooth', f, t, t + len + 0.6, lp); osc('sawtooth', f, t, t + len + 0.6, lp, 6); },
    ep(bus, m, t, v, len = 1.2) { const f = mtof(m), g = ctx.createGain(), mod = ctx.createOscillator(), mg = ctx.createGain(); mod.frequency.value = f; mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.6);
      mod.connect(mg); g.connect(bus); env(g, t, 0.004, 0.22 * v, 0.5, 0.3, 0.6, len); const c = osc('sine', f, t, t + len + 1, g); mg.connect(c.frequency); mod.start(t); mod.stop(t + len + 1); },
    bell(bus, m, t, v, len = 2.2) { const f = mtof(m); [[1, 1], [2.76, 0.45], [5.4, 0.25], [8.93, 0.12]].forEach(([r, a]) => { const g = ctx.createGain(); g.connect(bus); env(g, t, 0.002, 0.16 * v * a, len / r, 0.0001, 0.1, len / r); osc('sine', f * r, t, t + len + 0.3, g); }); },
    bass(bus, m, t, len, v) { const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; g.connect(bus); lp.connect(g); env(g, t, 0.01, 0.3 * v, 0.3, 0.6, 0.25, len); osc('triangle', f, t, t + len + 0.5, lp); osc('sine', f / 2, t, t + len + 0.5, lp); },
    noise(bus, t, len, v, type = 'highpass', freq = 6000, q = 0.7) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain();
      s.connect(f); f.connect(g); g.connect(bus); env(g, t, 0.005, v, len, 0.0001, 0.05, len); s.start(t); s.stop(t + len + 0.2); return f; },
    timp(bus, t, v, m = 38) { const g = ctx.createGain(), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(mtof(m) * 1.5, t); o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.12); o.connect(g); g.connect(bus);
      env(g, t, 0.004, 0.45 * v, 1.2, 0.0001, 0.1, 1.2); o.start(t); o.stop(t + 1.5); V.noise(bus, t, 0.25, 0.08 * v, 'bandpass', 300, 1); },
  };

  // ---------- the score of each age ----------
  // degrees are scale steps from the root (0 = tonic); a progression has one chord a bar
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11];
  const ERAS = [
    { name: 'Enlightenment', bpm: 96, beats: 3, root: 62, scale: MAJ, prog: [0, 4, 5, 3, 0, 3, 4, 0], lead: 'harpsi', comp: 'alberti', pad: false },
    { name: 'Industry', bpm: 74, beats: 4, root: 55, scale: MAJ, prog: [0, 5, 3, 4, 0, 2, 3, 4], lead: 'piano', comp: 'arp', pad: 700 },
    { name: 'Empires & wars', bpm: 66, beats: 4, root: 48, scale: MIN, prog: [0, 5, 2, 6, 0, 3, 6, 4], lead: 'horn', comp: 'pad', pad: 900, timp: true },
    { name: 'Modern', bpm: 84, beats: 4, root: 57, scale: MIN, prog: [0, 5, 2, 6, 0, 5, 3, 4], lead: 'ep', comp: 'ep', pad: 1200, brush: true },
    { name: 'Projected', bpm: 60, beats: 4, root: 53, scale: LYD, prog: [0, 1, 5, 4, 0, 1, 3, 4], lead: 'bell', comp: 'pad', pad: 1600 },
  ];
  const deg = (E, d, oct = 0) => { const n = E.scale.length, o = Math.floor(d / n); return E.root + E.scale[((d % n) + n) % n] + 12 * (o + oct); };
  function makeMotif(E) { // a 2-bar phrase of scale steps (null = rest), reused over the chords so the music feels written
    const per = E.beats * 2, r = []; let d = 2;
    for (let i = 0; i < per * 2; i++) { if (i % 2 && Math.random() < 0.55) { r.push(null); continue; } d += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]; d = Math.max(0, Math.min(7, d)); r.push(d); }
    r[0] = 4; r[r.length - 2] = 2; r[r.length - 1] = null; return r;
  }
  function scheduleBar(E, t, b) {
    const spb = 60 / E.bpm, chordD = E.prog[b % E.prog.length], triad = [chordD, chordD + 2, chordD + 4];
    const mv = musicBus, len = spb * E.beats;
    V.bass(mv, deg(E, chordD, -2), t, len * 0.9, 0.8);
    if (E.pad) V.pad(mv, triad.map(d => deg(E, d, -1)), t, len, 0.8, E.pad);
    if (E.comp === 'alberti') { const pat = [0, 2, 1, 2, 0, 2]; for (let i = 0; i < E.beats * 2; i++) V.harpsi(mv, deg(E, triad[pat[i % pat.length]], -1), t + i * spb / 2, 0.3); }
    if (E.comp === 'arp') { const pat = [0, 1, 2, 1, 3, 1, 2, 1]; for (let i = 0; i < E.beats * 2; i++) V.piano(mv, deg(E, chordD + [0, 2, 4, 7][pat[i % 8]], -1), t + i * spb / 2, 0.4, spb); }
    if (E.comp === 'ep') [0, 1.5, 2.5].forEach(o => triad.forEach(d => V.ep(mv, deg(E, d, 0), t + o * spb, 0.35, spb * 0.8)));
    if (E.timp && b % 2 === 0) V.timp(mv, t, 0.5, deg(E, 0, -3));
    if (E.brush) for (let i = 0; i < E.beats; i++) V.noise(mv, t + i * spb + spb / 2, 0.06, 0.05, 'highpass', 7000);
    // the melody: the motif, moved to sit on this chord; every fourth bar breathes
    if (b % 4 !== 3) { const half = (b % 2) * E.beats * 2; for (let i = 0; i < E.beats * 2; i++) { const s = motif[half + i]; if (s == null) continue;
      const m = deg(E, s + (chordD % 3 === 0 ? 0 : chordD % 2 ? 1 : -1), 1), tt = t + i * spb / 2;
      if (E.lead === 'harpsi') V.harpsi(mv, m, tt, 0.5); else if (E.lead === 'piano') V.piano(mv, m, tt, 0.75, spb * 1.2); else if (E.lead === 'horn') V.horn(mv, m - 12, tt, spb * 0.9, 0.8);
      else if (E.lead === 'ep') V.ep(mv, m, tt, 0.6); else V.bell(mv, m, tt, 0.5, 3); } }
  }
  function tick() {
    if (!ctx || !pref.music) return;
    if (wantEra !== era) { // fade the old age out, the new one in
      const t = ctx.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setValueAtTime(musicBus.gain.value, t); musicBus.gain.linearRampToValueAtTime(0.0001, t + 1.2);
      musicBus.gain.linearRampToValueAtTime(0.3, t + 3.2); era = wantEra; motif = makeMotif(ERAS[era]); nextT = t + 1.4; bar = 0; }
    const E = ERAS[era], len = 60 / E.bpm * E.beats;
    while (nextT < ctx.currentTime + 0.4) { scheduleBar(E, nextT, bar++); nextT += len; if (bar % 16 === 0) motif = makeMotif(E); }
  }
  function eraOf(y) { return y < 1780 ? 0 : y < 1870 ? 1 : y < 1940 ? 2 : y <= 2025 ? 3 : 4; }

  // ---------- effects ----------
  const FX = {
    click(t) { V.bell(sfxBus, 96, t, 0.25, 0.25); },
    turn(t) { const f = V.noise(sfxBus, t, 0.6, 0.12, 'bandpass', 600, 1.2); f.frequency.exponentialRampToValueAtTime(3000, t + 0.5); V.bell(sfxBus, 79, t + 0.35, 0.5); V.bell(sfxBus, 86, t + 0.5, 0.45); },
    discover(t) { [84, 88, 91, 96].forEach((m, i) => V.bell(sfxBus, m, t + i * 0.07, 0.4, 1.4)); },
    event(t) { V.bell(sfxBus, 55, t, 0.9, 3.5); V.bell(sfxBus, 62, t + 0.02, 0.4, 3); },
    conflict(t) { V.timp(sfxBus, t, 0.9); V.timp(sfxBus, t + 0.28, 0.7); V.horn(sfxBus, 50, t + 0.1, 0.9, 0.8); V.horn(sfxBus, 57, t + 0.1, 0.9, 0.6); },
    disaster(t) { V.noise(sfxBus, t, 2.2, 0.25, 'lowpass', 180, 0.8); V.bell(sfxBus, 46, t, 0.7, 4); },
    society(t) { [67, 71, 74, 79].forEach((m, i) => V.piano(sfxBus, m, t + i * 0.09, 0.5, 1)); },
    diplomacy(t) { [62, 66, 69, 74, 78].forEach((m, i) => V.harpsi(sfxBus, m, t + i * 0.06, 0.6)); },
    great(t) { [60, 64, 67, 72].forEach((m, i) => V.horn(sfxBus, m, t + i * 0.13, i === 3 ? 1.1 : 0.3, 0.9)); V.bell(sfxBus, 84, t + 0.4, 0.4); },
    ambition(t) { V.pad(sfxBus, [60, 64, 67, 72], t, 1.6, 1.4, 2200); [79, 84, 88].forEach((m, i) => V.bell(sfxBus, m, t + 0.1 + i * 0.1, 0.5)); },
    wonder(t) { V.pad(sfxBus, [48, 55, 64, 67, 72], t, 2.4, 1.6, 1800); V.timp(sfxBus, t, 0.6); [72, 76, 79, 84].forEach((m, i) => V.bell(sfxBus, m, t + 0.5 + i * 0.12, 0.45)); },
    war(t) { for (let i = 0; i < 4; i++) V.timp(sfxBus, t + i * 0.16, 0.7 - i * 0.1); },
    whoosh(t) { const f = V.noise(sfxBus, t, 0.7, 0.14, 'bandpass', 300, 1.5); f.frequency.exponentialRampToValueAtTime(2500, t + 0.6); },
  };

  window.Sound = {
    get music() { return !!pref.music; }, get sfx() { return !!pref.sfx; },
    start() { if (!init()) return; if (ctx.state !== 'running' && (pref.music || pref.sfx)) ctx.resume(); if (!timer) timer = setInterval(tick, 120); },
    year(y) { wantEra = eraOf(y); },
    fx(name) { if (!ctx || !pref.sfx || !FX[name] || ctx.state !== 'running') return; try { FX[name](ctx.currentTime + 0.02); } catch (e) {} },
    setMusic(on) { pref.music = on ? 1 : 0; save(); if (ctx) { const t = ctx.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(on ? 0.3 : 0, t, 0.3); if (on) { era = -1; Sound.start(); } } refreshUI(); },
    setSfx(on) { pref.sfx = on ? 1 : 0; save(); if (ctx) sfxBus.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05); if (on) Sound.start(); refreshUI(); },
    toggleAll() { const on = !(pref.music || pref.sfx); Sound.setMusic(on); Sound.setSfx(on); },
    eraName(y) { return ERAS[eraOf(y)].name; },
    _probe() { if (!ctx) return null; if (!Sound._an) { Sound._an = ctx.createAnalyser(); Sound._an.fftSize = 2048; comp.connect(Sound._an); } const a = new Float32Array(2048); Sound._an.getFloatTimeDomainData(a); let r = 0, pk = 0; for (const v of a) { r += v * v; pk = Math.max(pk, Math.abs(v)); } return { state: ctx.state, rms: Math.sqrt(r / a.length), peak: pk, era }; },
  };
  function refreshUI() { const b = document.getElementById('btnSound'); if (b) { const on = pref.music || pref.sfx; b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); b.title = on ? 'Sound on (music and effects)' : 'Sound off'; } }
  // first gesture unlocks audio; a soft tick on buttons after that
  const unlock = () => { if (pref.music || pref.sfx) Sound.start(); };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && b.id !== 'btnSound' && !b.closest('.choices')) Sound.fx('click'); }, true);
  setInterval(() => { try { if (typeof view !== 'undefined' && view) Sound.year(typeof state !== 'undefined' && state && !state.over ? state.year : view.year); } catch (e) {} }, 1000);
  document.addEventListener('DOMContentLoaded', refreshUI); setTimeout(refreshUI, 500);
})();
