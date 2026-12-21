// Battle scenes: an animated period-style battle map with the phases of the fight, the people who mattered and what decided it.
// Data: BATTLE_INFO (battles1.js, battles2.js) and BATTLES (history.js). Open with openBattle(name).
(function () {
  const FW = 100, FH = 60; let el = null, cv = null, g = null, B = null, info = null, ph = 0, u = 1, playing = true, hold = 0, raf = 0, last = 0, paper = null, W = 0, H = 0, sc = 1, offX = 0, offY = 0, tick = 0;
  const css = `
  .bv{position:fixed;inset:0;z-index:60;background:rgba(6,9,15,.94);display:none;grid-template-columns:minmax(0,1fr) 380px;grid-template-rows:auto minmax(0,1fr);color:var(--ink,#e9e4d6);font:14px/1.45 Inter,system-ui,sans-serif}
  .bv.open{display:grid}
  .bv-head{grid-column:1/-1;display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid rgba(212,175,55,.3);background:linear-gradient(#141c2c,#0c121e)}
  .bv-head h2{margin:0;font:700 22px Cinzel,Georgia,serif;color:#f1d98a;letter-spacing:.04em}.bv-head .d{color:#b9b3a2;font-style:italic;font-family:Georgia,serif}
  .bv-head .sp{flex:1}.bv-x{background:none;border:1px solid rgba(255,255,255,.2);color:inherit;border-radius:8px;padding:6px 12px;font:inherit;cursor:pointer}
  .bv-stage{position:relative;min-height:0;display:flex;flex-direction:column;padding:14px;gap:10px}
  .bv-cw{position:relative;flex:1;min-height:0;display:grid;place-items:center}.bv-cw canvas{border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.6),0 0 0 1px rgba(90,66,16,.8)}
  .bv-cap{background:linear-gradient(#18233a,#0d1524);border:1px solid rgba(212,175,55,.3);border-radius:10px;padding:10px 14px;display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:center}
  .bv-ctl{display:flex;gap:6px;grid-row:span 2}.bv-ctl button{width:36px;height:36px;border-radius:50%;border:1px solid rgba(212,175,55,.5);background:#1b2538;color:#f1d98a;font-size:15px;cursor:pointer}
  .bv-cap b{font:600 15px Cinzel,Georgia,serif;color:#f5e7c0}.bv-cap span{color:#cfc9b8;font-size:13.5px}
  .bv-dots{display:flex;gap:6px;margin-left:10px}.bv-dots i{width:22px;height:4px;border-radius:2px;background:rgba(255,255,255,.18);cursor:pointer}.bv-dots i.on{background:#d4af37}
  .bv-side{overflow:auto;padding:14px 18px 30px;border-left:1px solid rgba(212,175,55,.2);background:#0d1422}
  .bv-sides{display:grid;gap:8px;margin-bottom:14px}.bv-s{border:1px solid rgba(255,255,255,.12);border-left:6px solid var(--c);border-radius:8px;padding:8px 10px;background:rgba(255,255,255,.03)}
  .bv-s b{font:600 14px Cinzel,Georgia,serif;color:#f5e7c0}.bv-s .win{float:right;font:700 10px Inter;letter-spacing:.1em;color:#10151f;background:#e8c766;border-radius:3px;padding:2px 6px}
  .bv-s div{color:#cfc9b8;font-size:12.5px}.bv-s .n{color:#9fb7d6;font-size:12px}
  .bv-side h3{font:700 11px Inter;letter-spacing:.16em;text-transform:uppercase;color:#e8c766;margin:16px 0 6px}
  .bv-f{margin:0 0 8px;padding:0 0 0 10px;border-left:2px solid rgba(212,175,55,.4)}.bv-f b{color:#f5e7c0}.bv-f span{display:block;color:#cfc9b8;font-size:13px}
  .bv-k{margin:0;padding-left:18px;color:#d8d2c0;font-size:13px}.bv-k li{margin-bottom:4px}
  .bv-o{margin-top:14px;padding:10px 12px;border-radius:8px;background:rgba(212,175,55,.1);border:1px solid rgba(212,175,55,.3);color:#efe6cc;font-family:Georgia,serif;font-style:italic}
  .bv-note{margin-top:12px;color:#7f8796;font-size:11px}
  .bv-list button .yr{color:#e8c766;font-weight:700;margin-right:8px}
  @media (max-width:859px){.bv{grid-template-columns:1fr;grid-template-rows:auto auto minmax(0,1fr);overflow:hidden}.bv-head{padding:8px 12px;gap:8px}.bv-head h2{font-size:17px}.bv-x .w{display:none}.bv-x{padding:6px 10px;white-space:nowrap}.bv-head .d{font-size:12px}
    .bv-stage{padding:8px}.bv-cw{flex:none}.bv-side{border-left:0;border-top:1px solid rgba(212,175,55,.2);padding:10px 14px 40px}.bv-cap{grid-template-columns:1fr;padding:8px 10px}.bv-ctl{grid-row:auto}.bv-cap span{font-size:13px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, X = x => offX + x * sc, Y = y => offY + y * sc;
  function mkPaper(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = '#e6d8b8'; q.fillRect(0, 0, w, h);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; // fixed seed: the same paper every time
    for (let i = 0; i < 2600; i++) { q.fillStyle = `rgba(${rnd() < .5 ? '120,90,40' : '255,250,230'},${(rnd() * .05).toFixed(3)})`; q.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    for (let i = 0; i < 26; i++) { q.strokeStyle = `rgba(110,80,40,${(0.02 + rnd() * .03).toFixed(3)})`; q.lineWidth = 1 + rnd() * 2; q.beginPath(); const y0 = rnd() * h; q.moveTo(0, y0); q.bezierCurveTo(w * .3, y0 + rnd() * 30 - 15, w * .6, y0 + rnd() * 30 - 15, w, y0 + rnd() * 20 - 10); q.stroke(); }
    const v = q.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,60,20,.38)'); q.fillStyle = v; q.fillRect(0, 0, w, h); return c; }
  function label(t, x, y, opt = {}) { if (!t) return; if (DEFER) { DEFER.push([t, x, y, opt]); return; } g.font = `${opt.it ? 'italic ' : ''}${opt.b ? '700' : '600'} ${Math.max(8, sc * (opt.s || 1.7))}px ${opt.f || 'Cinzel, Georgia, serif'}`; g.textAlign = opt.al || 'center'; g.textBaseline = 'middle';
    g.lineWidth = Math.max(2.5, sc * .5); g.strokeStyle = opt.halo || 'rgba(236,224,196,.92)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = opt.c || '#4a3418'; g.fillText(t, x, y);
    if (BOX) { const w = g.measureText(t).width, hh = Math.max(8, sc * (opt.s || 1.7)), al = opt.al || 'center', x0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x; BOX.push([x0 - 2, y - hh * .6, x0 + w + 2, y + hh * .6]); } }
  // labels and unit flags drawn this frame, so a unit's name can be moved off anything it would cover
  let BOX = null, DEFER = null; const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  function placeLabel(t, x, y, opt) { g.font = `${opt.it ? 'italic ' : ''}${opt.b ? '700' : '600'} ${Math.max(8, sc * (opt.s || 1.7))}px ${opt.f || 'Cinzel, Georgia, serif'}`; const tw = g.measureText(t).width, th = Math.max(8, sc * (opt.s || 1.7)), al = opt.al || 'center', cx0 = al === 'center' ? x : al === 'right' || al === 'end' ? x - tw / 2 : x + tw / 2;
    const C = [[0, 0], [0, th * 1.3], [0, -th * 1.3], [tw * .35, th * 1.3], [-tw * .35, th * 1.3], [0, th * 2.4], [0, -th * 2.4]];
    const m = sc * 1.2 + 6, lo = tw / 2 + m, hi = W - tw / 2 - m, fit = v => hi > lo ? Math.min(hi, Math.max(lo, v)) : W / 2;
    let best = C[0], bs = 1e18; for (let [dx, dy] of C) { dx = fit(cx0 + dx) - cx0; const cx = cx0 + dx, cy = y + dy, r = [cx - tw / 2 - 2, cy - th * .6, cx + tw / 2 + 2, cy + th * .6]; let s = 0; for (const q of BOX) s += over(r, q); if (s < bs) { bs = s; best = [dx, dy]; } if (!s) break; }
    label(t, x + best[0], y + best[1], opt); }
  function unitLabel(t, px, py, w, h, opt) { if (!t) return; g.font = `600 ${Math.max(8, sc * opt.s)}px ${opt.f}`; const tw = g.measureText(t).width, th = Math.max(8, sc * opt.s), d = sc * 1.35;
    const C = [[px, py + h * .5 + d], [px, py - h * .5 - d], [px + w * .5 + tw / 2 + sc * .8, py], [px - w * .5 - tw / 2 - sc * .8, py], [px, py + h * .5 + d + th * 1.1], [px, py - h * .5 - d - th * 1.1]];
    let best = C[0], bs = 1e18; for (const [cx, cy] of C) { const r = [cx - tw / 2 - 2, cy - th * .6, cx + tw / 2 + 2, cy + th * .6]; let s = 0; for (const q of BOX) s += over(r, q); if (r[0] < 4 || r[2] > W - 4 || r[1] < 4 || r[3] > H - 4) s += 1e6; if (s < bs) { bs = s; best = [cx, cy]; } if (!s) break; }
    label(t, best[0], best[1], opt); }
  function terrain(T) { for (const t of T) { const k = t[0];
      if (k === 'sea') { const [, x, y, w, h, n] = t; g.fillStyle = 'rgba(96,142,170,.5)'; g.fillRect(X(x), Y(y), w * sc, h * sc); g.strokeStyle = 'rgba(60,100,130,.35)'; g.lineWidth = 1;
        for (let yy = y + 2; yy < y + h; yy += 3.2) { g.beginPath(); for (let xx = x; xx <= x + w; xx += 2) { const py = Y(yy + Math.sin(xx * .9 + yy + tick * .6) * .35); xx === x ? g.moveTo(X(xx), py) : g.lineTo(X(xx), py); } g.stroke(); }
        label(n, X(x + w / 2), Y(y + Math.min(h / 2, 5)), { it: 1, c: '#2f5a78', f: 'Georgia, serif', s: 1.9 }); }
      else if (k === 'river') { const [, P, n] = t; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [col, lw] of [['rgba(60,100,130,.8)', .95], ['rgba(140,185,208,.95)', .6]]) { g.strokeStyle = col; g.lineWidth = Math.max(2, sc * lw); g.beginPath(); P.forEach(([x, y], i) => { if (!i) g.moveTo(X(x), Y(y)); else { const [px, py] = P[i - 1]; g.quadraticCurveTo(X(px + (x - px) * .5 + (y - py) * .12), Y(py + (y - py) * .5 - (x - px) * .12), X(x), Y(y)); } }); g.stroke(); }
        const m = P[Math.floor(P.length / 2)]; label(n, X(m[0] + 3.5), Y(m[1] - 1.8), { it: 1, c: '#2f5a78', f: 'Georgia, serif', s: 1.5 }); }
      else if (k === 'ridge') { const [, x, y, w, h, n] = t; g.fillStyle = 'rgba(150,112,60,.22)'; g.beginPath(); g.ellipse(X(x + w / 2), Y(y + h / 2), w * sc * .56, h * sc * .62, 0, 0, 6.2832); g.fill(); g.strokeStyle = 'rgba(110,78,36,.6)'; g.lineWidth = Math.max(1, sc * .14);
        const n2 = Math.max(8, Math.round((w + h) * .9)); for (let i = 0; i < n2; i++) { const a = i / n2 * 6.2832, cx = X(x + w / 2) + Math.cos(a) * w * sc * .5, cy = Y(y + h / 2) + Math.sin(a) * h * sc * .55; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * sc * 1.1, cy + Math.sin(a) * sc * 1.1); g.stroke(); } // hachures
        label(n, X(x + w / 2), Y(y + h / 2), { it: 1, c: '#6b4a1e', f: 'Georgia, serif', s: 1.45 }); }
      else if (k === 'wood') { const [, x, y, r, n] = t; let s = Math.round(x * 31 + y * 17); const rnd = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
        for (let i = 0; i < r * 5; i++) { const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * r; g.fillStyle = `rgba(${70 + rnd() * 30 | 0},${105 + rnd() * 30 | 0},60,.5)`; g.beginPath(); g.arc(X(x + Math.cos(a) * d), Y(y + Math.sin(a) * d * .8), sc * (.7 + rnd() * .6), 0, 6.2832); g.fill(); }
        label(n, X(x), Y(y + r * .8 + 1.6), { it: 1, c: '#3e5a2c', f: 'Georgia, serif', s: 1.4 }); }
      else if (k === 'town') { const [, x, y, n] = t; let s = Math.round(x * 13 + y * 7); const rnd = () => (s = (s * 16807 + 3) % 2147483647) / 2147483647; g.fillStyle = '#8c3b2a'; g.strokeStyle = '#4a2418'; g.lineWidth = 1;
        for (let i = 0; i < 7; i++) { const w = sc * (.9 + rnd() * .7), px = X(x + (rnd() - .5) * 3.4), py = Y(y + (rnd() - .5) * 2.4); g.fillRect(px, py, w, w * .8); g.strokeRect(px, py, w, w * .8); }
        label(n, X(x), Y(y + 3.3), { s: 1.6 }); }
      else if (k === 'fort') { const [, x, y, n] = t; g.strokeStyle = '#4a3418'; g.fillStyle = 'rgba(120,92,52,.35)'; g.lineWidth = Math.max(1.5, sc * .25); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 - .39, r = sc * (i % 2 ? 1.1 : 1.9); i ? g.lineTo(X(x) + Math.cos(a) * r, Y(y) + Math.sin(a) * r) : g.moveTo(X(x) + Math.cos(a) * r, Y(y) + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
        label(n, X(x), Y(y + 3.4), { s: 1.5 }); }
      else if (k === 'road') { const [, P] = t; g.strokeStyle = 'rgba(120,88,44,.55)'; g.lineWidth = Math.max(1.2, sc * .28); g.setLineDash([sc * 1.2, sc * .8]); g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke(); g.setLineDash([]); } } }
  const posOf = (U, k) => U[3 + Math.min(k, U.length - 4)];
  function unit(U, x, y, flag, moving) { const side = info.s[U[0]], col = side[1], ty = U[1], w = sc * 5.2, h = sc * 3.1, px = X(x), py = Y(y), gone = flag === 'x', rout = flag === 'r';
    g.save(); g.globalAlpha = gone ? .42 : rout ? .62 : 1; g.translate(px, py); if (moving) g.translate(0, Math.sin(tick * 9 + x) * sc * .12);
    g.shadowColor = 'rgba(40,24,6,.45)'; g.shadowBlur = sc * 1.2; g.shadowOffsetY = sc * .5; g.fillStyle = gone ? '#8a857a' : col; g.strokeStyle = '#1e1408'; g.lineWidth = Math.max(1.2, sc * .22);
    if (ty === 's') { g.beginPath(); g.moveTo(-w * .5, -h * .2); g.quadraticCurveTo(0, -h * .75, w * .55, 0); g.quadraticCurveTo(0, h * .75, -w * .5, h * .2); g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.stroke(); g.strokeStyle = '#f4efe2'; g.lineWidth = Math.max(1, sc * .2); for (const mx of [-w * .2, w * .05, w * .28]) { g.beginPath(); g.moveTo(mx, -h * .34); g.lineTo(mx, h * .34); g.stroke(); } }
    else { g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.shadowColor = 'transparent'; g.stroke(); g.strokeStyle = '#f4efe2'; g.fillStyle = '#f4efe2'; g.lineWidth = Math.max(1.1, sc * .24); g.beginPath();
      if (ty === 'i') { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.moveTo(w / 2, -h / 2); g.lineTo(-w / 2, h / 2); g.stroke(); }
      else if (ty === 'c') { g.moveTo(-w / 2, h / 2); g.lineTo(w / 2, -h / 2); g.stroke(); }
      else if (ty === 'a') { g.arc(0, 0, h * .2, 0, 6.2832); g.fill(); }
      else if (ty === 't') { g.ellipse(0, 0, w * .32, h * .26, 0, 0, 6.2832); g.stroke(); }
      else if (ty === 'p') { g.moveTo(-w * .3, h * .12); g.quadraticCurveTo(-w * .15, -h * .3, 0, h * .12); g.quadraticCurveTo(w * .15, -h * .3, w * .3, h * .12); g.stroke(); } }
    if (gone) { g.strokeStyle = '#3a2a16'; g.lineWidth = Math.max(1.5, sc * .3); g.beginPath(); g.moveTo(-w * .6, h * .7); g.lineTo(w * .6, -h * .7); g.stroke(); // struck from the map
      g.fillStyle = '#fbf8ef'; g.strokeStyle = '#3a2a16'; g.lineWidth = 1; g.beginPath(); g.moveTo(w * .3, -h * .6); g.lineTo(w * .3, -h * 1.5); g.lineTo(w * .78, -h * 1.25); g.lineTo(w * .3, -h * 1.02); g.fill(); g.stroke(); } // white flag
    g.restore(); BOX.push([px - w * .6, py - h * .6, px + w * .6, py + h * .6]); return [U[2], px, py, w, h, gone]; }
  function arrow(x0, y0, x1, y1, col, f, a) { const d = Math.hypot(x1 - x0, y1 - y0); if (d < 1.5) return; const mx = (x0 + x1) / 2 + (y1 - y0) * .14, my = (y0 + y1) / 2 - (x1 - x0) * .14, q = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1];
    g.strokeStyle = col; g.fillStyle = col; g.globalAlpha = a; g.lineWidth = Math.max(2, sc * .55); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 16; i++) { const [x, y] = q(i / 16 * f); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.stroke();
    const [ex, ey] = q(f), [bx, by] = q(Math.max(0, f - .08)), an = Math.atan2(ey - by, ex - bx), r = sc * 1.5; g.beginPath(); g.moveTo(X(ex) + Math.cos(an) * r, Y(ey) + Math.sin(an) * r); g.lineTo(X(ex) + Math.cos(an + 2.5) * r, Y(ey) + Math.sin(an + 2.5) * r); g.lineTo(X(ex) + Math.cos(an - 2.5) * r, Y(ey) + Math.sin(an - 2.5) * r); g.fill(); g.globalAlpha = 1; }
  function draw() { if (!g) return; g.setTransform(DPRb, 0, 0, DPRb, 0, 0); g.drawImage(paper, 0, 0, W, H); BOX = []; DEFER = []; terrain(info.t || []); const places = DEFER; DEFER = null;
    const e = ease(Math.min(1, u)), cur = [];
    for (const U of info.u) { const a = posOf(U, Math.max(0, ph - 1)), b = posOf(U, ph); cur.push([U, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, u >= 1 ? b[2] : (a[2] === 'x' ? 'x' : null), a, b]); }
    if (ph > 0) for (const [U, , , , a, b] of cur) { if (a[2] === 'x') continue; arrow(a[0], a[1], b[0], b[1], b[2] ? 'rgba(70,60,50,1)' : info.s[U[0]][1], e, b[2] ? .35 : .55); }
    // where the lines meet: smoke and flashes
    if (ph > 0 && u > .35) for (let i = 0; i < cur.length; i++) for (let j = i + 1; j < cur.length; j++) { const A = cur[i], C = cur[j]; if (A[0][0] === C[0][0] || A[3] === 'x' || C[3] === 'x') continue; const d = Math.hypot(A[1] - C[1], A[2] - C[2]); if (d > 11) continue;
        const mx = (A[1] + C[1]) / 2, my = (A[2] + C[2]) / 2, k = (i * 7 + j * 13) % 10; for (let n = 0; n < 4; n++) { const t = (tick * .5 + n / 4 + k * .1) % 1; g.fillStyle = `rgba(90,84,76,${(.34 * (1 - t)).toFixed(3)})`; g.beginPath(); g.arc(X(mx + Math.sin(n * 2.1 + k) * 2.2 + t * 1.5), Y(my + Math.cos(n * 1.7 + k) * 1.4 - t * 3), sc * (.8 + t * 1.8), 0, 6.2832); g.fill(); }
        if (Math.sin(tick * 11 + k * 3) > .55) { g.fillStyle = 'rgba(255,170,60,.95)'; g.beginPath(); const r = sc * .9; for (let n = 0; n < 10; n++) { const a = n / 10 * 6.2832, rr = n % 2 ? r * .45 : r; n ? g.lineTo(X(mx) + Math.cos(a) * rr, Y(my) + Math.sin(a) * rr) : g.moveTo(X(mx) + Math.cos(a) * rr, Y(my) + Math.sin(a) * rr); } g.fill(); } }
    const names = []; for (const [U, x, y, fl] of cur) names.push(unit(U, x, y, fl, u < 1));
    for (const [t, x, y, opt] of places) placeLabel(t, x, y, opt);
    for (const [t, px, py, w, h, gone] of names) { g.globalAlpha = gone ? .6 : 1; unitLabel(t, px, py, w, h, { s: 1.35, c: gone ? '#6d675c' : '#2c1e0c', f: 'Inter, system-ui, sans-serif' }); } g.globalAlpha = 1; BOX = null;
    // compass and border
    g.strokeStyle = '#4a3418'; g.fillStyle = '#4a3418'; g.lineWidth = 1.4; const cx = W - sc * 5, cy = sc * 6; g.beginPath(); g.moveTo(cx, cy + sc * 2.4); g.lineTo(cx, cy - sc * 2.4); g.moveTo(cx - sc * .9, cy - sc * 1.2); g.lineTo(cx, cy - sc * 2.6); g.lineTo(cx + sc * .9, cy - sc * 1.2); g.stroke(); label('N', cx, cy - sc * 3.8, { s: 1.7 });
    g.strokeStyle = 'rgba(74,52,24,.8)'; g.lineWidth = 2; g.strokeRect(5, 5, W - 10, H - 10); g.lineWidth = .8; g.strokeRect(9, 9, W - 18, H - 18);
    if (ph === info.p.length && u >= 1) { const t = info.w < 0 ? 'No clear victor' : `${info.s[info.w][0]} victory`; g.font = `700 ${Math.max(13, sc * 2.6)}px Cinzel, Georgia, serif`; const tw = g.measureText(t).width + sc * 5; g.fillStyle = 'rgba(30,20,8,.82)'; g.fillRect(sc * 2, sc * 2, tw, sc * 4.6); label(t, sc * 2 + tw / 2, sc * 4.35, { s: 2.6, c: '#f1d98a', halo: 'rgba(0,0,0,0)', b: 1 }); } }
  let DPRb = 1;
  function size() { if (!el) return; const box = el.querySelector('.bv-cw'), phone = innerWidth < 860, bw = box.clientWidth, bh = phone ? bw * .6 : box.clientHeight; const k = Math.min(bw / FW, bh / FH); W = Math.floor(FW * k); H = Math.floor(FH * k); DPRb = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * DPRb; cv.height = H * DPRb; cv.style.width = W + 'px'; cv.style.height = H + 'px'; sc = W / FW; offX = 0; offY = 0; paper = mkPaper(W, H); draw(); }
  function cap() { const P = info.p, c = el.querySelector('.bv-cap'); const t = ph === 0 ? ['The armies', `${info.s[0][0]}: ${info.s[0][3]}. ${info.s[1][0]}: ${info.s[1][3]}.`] : P[ph - 1];
    c.querySelector('b').firstChild.nodeValue = ph === 0 ? t[0] : `${ph}. ${t[0]}`; c.querySelector('span.tx').textContent = t[1]; el.querySelectorAll('.bv-dots i').forEach((d, i) => d.classList.toggle('on', i <= ph)); el.querySelector('.bv-pp').textContent = playing ? '❚❚' : '▶'; }
  function go(n, anim = true) { ph = Math.max(0, Math.min(info.p.length, n)); u = anim && ph > 0 ? 0 : 1; hold = 0; cap(); draw(); }
  function frame(now) { if (!el || !el.classList.contains('open')) return; raf = requestAnimationFrame(frame); const dt = Math.min(.2, (now - last) / 1000); last = now; tick += dt;
    if (u < 1) u = Math.min(1, u + dt / 2.6); else if (playing) { hold += dt; const need = ph === 0 ? 2.6 : Math.max(4.2, (info.p[ph - 1][1].length) * .05); if (hold > need && ph < info.p.length) go(ph + 1); }
    draw(); }
  window.openBattle = function (name) { info = BATTLE_INFO[name]; B = (typeof BATTLES !== 'undefined' ? BATTLES : []).find(b => b[0] === name); if (!info) { if (window.toast && B) toast(`⚔ ${B[0]}, ${B[1]} — ${B[4]}`); return; }
    if (!el) { el = document.createElement('div'); el.className = 'bv'; document.body.appendChild(el); addEventListener('resize', () => el.classList.contains('open') && size());
      addEventListener('keydown', e => { if (!el.classList.contains('open')) return; if (e.key === 'Escape') { closeBattle(); e.stopPropagation(); } else if (e.key === 'ArrowRight') { playing = false; go(ph + 1); } else if (e.key === 'ArrowLeft') { playing = false; go(ph - 1, false); } else if (e.key === ' ') { playing = !playing; cap(); e.preventDefault(); } }, true); }
    const E = window.esc || (s => s), yr = B ? B[1] : '';
    el.innerHTML = `<div class="bv-head"><h2>⚔ ${E(name)}</h2><span class="d">${E(info.d)}</span><span class="sp"></span><button class="bv-x" onclick="battleList()">All<span class="w"> battles</span></button><button class="bv-x" onclick="closeBattle()">✕<span class="w"> Close</span></button></div>
      <div class="bv-stage"><div class="bv-cw"><canvas></canvas></div>
        <div class="bv-cap"><div class="bv-ctl"><button title="Back" onclick="bvStep(-1)">◀</button><button class="bv-pp" title="Play or pause" onclick="bvPlay()">❚❚</button><button title="Next" onclick="bvStep(1)">▶</button></div>
          <b> <span class="bv-dots" style="display:inline-flex;vertical-align:middle">${[0, ...info.p].map((_, i) => `<i onclick="bvGo(${i})"></i>`).join('')}</span></b><span class="tx"></span></div></div>
      <div class="bv-side"><div class="bv-sides">${info.s.map((s, i) => `<div class="bv-s" style="--c:${s[1]}">${info.w === i ? '<span class="win">VICTOR</span>' : ''}<b>${E(s[0])}</b><div>${E(s[2])}</div><div class="n">${E(s[3])}</div></div>`).join('')}</div>
        <h3>Who was instrumental</h3>${info.f.map(f => `<p class="bv-f"><b>${E(f[0])}</b><span>${E(f[1])}</span></p>`).join('')}
        <h3>What decided it</h3><ul class="bv-k">${info.k.map(k => `<li>${E(k)}</li>`).join('')}</ul>
        <div class="bv-o">${E(info.o)}</div>
        <div class="bv-note">Schematic map, north at the top: positions and movements are simplified, and strengths are rounded. ✕ infantry · ⟋ cavalry · ● artillery · ◯ armour · ⌒ airborne or aircraft · hulls are ships. Faded units have broken; a white flag marks units destroyed or surrendered.</div></div>`;
    el.classList.add('open'); window.BV_OPEN = true; cv = el.querySelector('canvas'); g = cv.getContext('2d'); playing = true; ph = 0; u = 1; hold = 0; size(); cap(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); if (window.sfx) try { sfx('click'); } catch (e) {} };
  window.closeBattle = () => { if (el) el.classList.remove('open'); window.BV_OPEN = false; cancelAnimationFrame(raf); if (window.V3 && V3.active && V3.update) V3.update(); };
  window.bvStep = d => { playing = false; go(ph + d, d > 0); }; window.bvGo = n => { playing = false; go(n, false); }; window.bvPlay = () => { if (ph === info.p.length && u >= 1) { playing = true; go(0); return; } playing = !playing; cap(); };
  // every battle, by year
  window.battleList = function () { closeBattle(); if (typeof openPanel !== 'function' || typeof BATTLES === 'undefined') return; const E = window.esc || (s => s);
    openPanel(`<div class="kicker">${BATTLES.length} battles · ${Math.min(...BATTLES.map(x => x[1]))}–${Math.max(...BATTLES.map(x => x[1]))}</div><h2 class="title">How they were fought</h2><p class="dim" style="margin:0 0 10px">Each opens an animated map of the battle, with the people who mattered and what decided it.</p>
      <div class="list bv-list">${BATTLES.map(b => { const i = BATTLE_INFO[b[0]]; return `<button onclick="closePanel();openBattle('${b[0].replace(/'/g, "\\'")}')"><span><span class="yr">${b[1]}</span>${E(b[0])}</span><span>${i ? (i.w < 0 ? 'no clear victor' : E(i.s[i.w][0])) : ''}</span></button>`; }).join('')}</div>`); };
  window._bv = { state: () => ({ ph, u, playing, n: info && info.p.length }), go };
})();
