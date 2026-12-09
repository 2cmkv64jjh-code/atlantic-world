import fs from 'fs';
const src = fs.readFileSync('content.js', 'utf8');
const g = {}; new Function('g', src + '\n;g.TECHS=TECHS;g.WONDERS=WONDERS;g.EVENTS=EVENTS;g.WORKS=WORKS;g.CIVICS=CIVICS;g.PROJECTS=PROJECTS;')(g);
const T = Object.fromEntries(g.TECHS.map(t => [t.id, t]));
const out = [];
for (const t of g.TECHS) for (const r of t.req) if (T[r].y > t.y) out.push(`tech ${t.id} ${t.y} needs ${r} ${T[r].y}`);
for (const w of g.WONDERS) if (w.tech && T[w.tech].y > w.y) out.push(`wonder ${w.n} ${w.y} needs ${w.tech} ${T[w.tech].y}`);
for (const k of ['WORKS', 'CIVICS', 'PROJECTS']) for (const w of g[k]) { const ts = [].concat(w.tech || [], w.req || []); for (const id of ts) if (T[id] && w.y && T[id].y > w.y) out.push(`${k} ${w.n || w.id} ${w.y} needs ${id} ${T[id].y}`); }
console.log(out.join('\n') || 'none'); console.log('events', g.EVENTS.length, Object.keys(g.EVENTS[0]).join(','));
console.log('works keys', Object.keys(g.WORKS[0]).join(','), '| civics keys', Object.keys(g.CIVICS[0]).join(','));
