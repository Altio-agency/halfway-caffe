// Regenerates the table in CREDITS.md from src/data/images.json
import fs from 'node:fs';
const m = JSON.parse(fs.readFileSync(new URL('../src/data/images.json', import.meta.url), 'utf8'));
const f = new URL('../../../CREDITS.md', import.meta.url);
const head = fs.readFileSync(f, 'utf8').split('| File name')[0];
const rows = Object.entries(m).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `| \`${k}\` | ${v.alt} | ${v.source} |`).join('\n');
fs.writeFileSync(f, `${head}| File name | Description | Source page |\n|---|---|---|\n${rows}\n`);
console.log('CREDITS.md updated');
