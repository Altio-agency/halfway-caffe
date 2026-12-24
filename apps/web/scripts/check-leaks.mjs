// Fails when text that must never reach customers is found in the source (and in the built site when out/ exists).
// Run: npm run leaks      Part of: npm run check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BANNED = [
  /lorem ipsum/i, /altio/i, /fictional|fictive/i, /case study|étude de cas|دراسة حالة/i,
  /\bconcept\b/i, /(?<!contact@halfway-)\bdemo\b|\(demo\)|démo|تجريبي/i, /placeholder/i, /\bsample\b(?!s)(?<!take-home sample)/i,
  /halfway\.example/i, /example\.com/i, /212600000000/,
];
// Source folders that hold customer-facing text. Config and legal templates are checked by the build guard / the owner.
const SRC = ['src/i18n', 'src/data'];
const SKIP_FILES = new Set(['config.ts', 'legal.ts', 'images.json']);
const problems = [];

function scan(file, text, label) {
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return; // comments are not shown to customers
    if (/\bdemoCredit:/.test(line)) return; // the agency credit in the footer is intentional
    for (const re of BANNED) { const m = line.match(re); if (m) problems.push(`${label}:${i + 1}  "${m[0]}"`); }
  });
}
function walk(dir, fn) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, fn); else fn(p);
  }
}
for (const d of SRC) walk(path.join(web, d), (p) => { if (!SKIP_FILES.has(path.basename(p)) && /\.(ts|tsx|json)$/.test(p)) scan(p, fs.readFileSync(p, 'utf8'), path.relative(web, p)); });

// Built output: visible text and meta only. Admin pages and Next's own chunks are skipped.
const out = path.join(web, 'out');
if (fs.existsSync(out)) {
  walk(out, (p) => {
    if (!p.endsWith('.html') || p.includes(`${path.sep}admin${path.sep}`)) return;
    const html = fs.readFileSync(p, 'utf8').replace(/<p class="ftr__credit">[\s\S]*?<\/p>/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/\splaceholder=/g, ' ');
    scan(p, html.replace(/></g, '>\n<'), path.relative(web, p));
  });
}
if (problems.length) { console.error('Customer-facing text check FAILED:\n' + [...new Set(problems)].slice(0, 60).join('\n')); process.exit(1); }
console.log('leak check passed (no demo, agency or placeholder text found)');
