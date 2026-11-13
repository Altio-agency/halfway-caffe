// Checks that every literal t('key') used in src/ exists in English, and reports keys missing in FR / AR.
// Run: node scripts/check-i18n.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');

function load(file, cache = {}) {
  if (cache[file]) return cache[file].exports;
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText;
  const mod = { exports: {} }; cache[file] = mod;
  const req = (p) => {
    const dir = path.dirname(file);
    const cand = [path.join(dir, p + '.ts'), path.join(dir, p, 'index.ts')].find((c) => fs.existsSync(c));
    return cand ? load(cand, cache) : require(p);
  };
  vm.runInNewContext(out, { module: mod, exports: mod.exports, require: req, console });
  return mod.exports;
}
const flat = (o, p = '', acc = {}) => { for (const [k, v] of Object.entries(o)) { const key = p ? `${p}.${k}` : k; typeof v === 'string' ? (acc[key] = v) : flat(v, key, acc); } return acc; };
const dict = (l) => flat(load(path.join(src, 'i18n', l, 'index.ts')).default);
const en = dict('en'), fr = dict('fr'), ar = dict('ar');

const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(tsx?|mjs)$/.test(f.name) && !p.includes('i18n')) files.push(p); } })(src);
const used = new Set();
for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) used.add(m[1]);
const nav = ['nav.menu', 'nav.lunch', 'nav.club', 'nav.beans', 'nav.visit'];
let bad = 0;
for (const k of [...used, ...nav]) if (!(k in en)) { console.log('MISSING in EN:', k); bad++; }
const miss = (d, n) => { const m = Object.keys(en).filter((k) => !(k in d)); if (m.length) console.log(`${n}: ${m.length} keys fall back to English`, m.slice(0, 8)); };
miss(fr, 'FR'); miss(ar, 'AR');
console.log(`checked ${used.size} literal keys, ${Object.keys(en).length} EN keys, ${bad} missing`);
process.exit(bad ? 1 : 0);
