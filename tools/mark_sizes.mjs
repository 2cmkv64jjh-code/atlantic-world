// Width and height of every model of the sights, written into marks.js (SIZE), so that the world map can keep a place for one
// before its model is built: node tools/mark_sizes.mjs      (run it after adding or changing a model)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marks-'));
for (const f of fs.readdirSync(root)) if (f.endsWith('.js')) fs.copyFileSync(path.join(root, f), path.join(dir, f));
fs.cpSync(path.join(root, 'vendor'), path.join(dir, 'vendor'), { recursive: true }); fs.mkdirSync(path.join(dir, 'node_modules/three'), { recursive: true });
fs.copyFileSync(path.join(root, 'vendor/three.module.min.js'), path.join(dir, 'node_modules/three/index.js'));
fs.writeFileSync(path.join(dir, 'node_modules/three/package.json'), '{"name":"three","type":"module","main":"index.js"}'); fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
globalThis.window = { NO_WPIC: 1 }; globalThis.document = { createElement: () => ({ getContext: () => ({}), style: {} }), addEventListener() {}, querySelectorAll: () => [] };
const { SIGHTS, markGeo } = await import(pathToFileURL(path.join(dir, 'marks.js')).href), out = {};
for (const n in SIGHTS) for (const s of SIGHTS[n]) if (!s[0].startsWith('cm:') && !out[s[0]]) { const o = markGeo(s[0], Math.min(2030, s[5] - 1)); if (o) out[s[0]] = [Math.round(o.w), Math.round(o.h)]; }
const line = 'export const SIZE = { ' + Object.keys(out).map(k => `${/^\w+$/.test(k) ? k : JSON.stringify(k)}: [${out[k]}]`).join(', ') + ' }; // made by tools/mark_sizes.mjs';
const f = path.join(root, 'marks.js'); let t = fs.readFileSync(f, 'utf8'); t = /^export const SIZE = .*$/m.test(t) ? t.replace(/^export const SIZE = .*$/m, line) : t.trimEnd() + '\n' + line + '\n'; fs.writeFileSync(f, t);
fs.rmSync(dir, { recursive: true, force: true }); console.log(Object.keys(out).length, 'models measured');
