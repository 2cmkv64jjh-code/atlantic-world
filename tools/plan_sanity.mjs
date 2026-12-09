import fs from 'fs';
const s = fs.readFileSync('cityview.js', 'utf8'); const i = s.indexOf('const PLANS'); const j = s.indexOf('\n};', i);
const PLANS = eval('(' + s.slice(s.indexOf('{', i), j + 2) + ')');
const idx = JSON.parse(fs.readFileSync('geo/index.json')); const map = Array.isArray(idx) ? Object.fromEntries(idx) : idx;
const out = [];
for (const [city, P] of Object.entries(PLANS)) {
  const slug = map[city]; if (!slug) { out.push(`${city}: no geo`); continue; }
  const g = JSON.parse(fs.readFileSync(`geo/${slug}.json`)); const kx = 111.32 * Math.cos(g.lat * Math.PI / 180), R = g.R / 1000;
  const d = (la, lo) => Math.hypot((lo - g.lon) * kx, (la - g.lat) * 110.54);
  const names = new Set();
  for (const it of P.items || []) {
    const pts = it.c ? [it.c] : it.pts || []; const far = Math.max(...pts.map(p => d(p[0], p[1])));
    const flags = [];
    if (far > R) flags.push(`outside city (${far.toFixed(1)} km > R ${R.toFixed(1)})`);
    if (it.ry && it.ry > 2500) flags.push(`huge park ry ${it.ry}`);
    if (it.since && it.since > 2026) flags.push(`future year ${it.since}`);
    if (it.name && names.has(it.name)) flags.push('duplicate'); names.add(it.name);
    if (flags.length) out.push(`${city} · ${it.name} (${it.since}): ${flags.join('; ')}`);
  }
}
console.log(out.length + ' flags'); console.log(out.join('\n'));
