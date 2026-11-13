// Converts assets-src/pexels/<id>.jpg into responsive WebP files in public/images
// and writes src/data/images.json (sizes, blur placeholder, alt). Run: npm run images
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '..');
const srcDir = path.resolve(web, '../../assets-src/pexels');
const outDir = path.join(web, 'public/images');
const photos = JSON.parse(fs.readFileSync(path.join(here, 'photos.json'), 'utf8'));
const WIDTHS = [480, 800, 1200, 1600];
const QUALITY = 80;
fs.mkdirSync(outDir, { recursive: true });
const manifest = {};
let total = 0;

for (const [name, meta] of Object.entries(photos)) {
  const file = path.join(srcDir, `${meta.id}.jpg`);
  if (!fs.existsSync(file)) { console.warn('missing source', file); continue; }
  const input = sharp(file).rotate();
  const info = await input.metadata();
  const aspect = meta.aspect ?? info.width / info.height;
  // crop once to the aspect we need (attention-based), then resize to each width
  let cropW = info.width, cropH = Math.round(info.width / aspect);
  if (cropH > info.height) { cropH = info.height; cropW = Math.round(info.height * aspect); }
  let cropped;
  if (meta.focus) {
    const left = Math.max(0, Math.min(info.width - cropW, Math.round(meta.focus[0] * info.width - cropW / 2)));
    const top = Math.max(0, Math.min(info.height - cropH, Math.round(meta.focus[1] * info.height - cropH / 2)));
    cropped = await sharp(file).rotate().extract({ left, top, width: cropW, height: cropH }).toBuffer();
  } else {
    cropped = await sharp(file).rotate().resize(cropW, cropH, { fit: 'cover', position: sharp.strategy.attention }).toBuffer();
  }
  const widths = WIDTHS.filter((w) => w <= cropW);
  if (!widths.length) widths.push(cropW);
  for (const w of widths) {
    const out = path.join(outDir, `${name}-${w}.webp`);
    await sharp(cropped).resize(w).webp({ quality: QUALITY, effort: 5 }).toFile(out);
    total += fs.statSync(out).size;
  }
  const blur = await sharp(cropped).resize(16).webp({ quality: 40 }).toBuffer();
  manifest[name] = {
    widths, w: widths.at(-1), h: Math.round(widths.at(-1) / aspect),
    blur: `data:image/webp;base64,${blur.toString('base64')}`, alt: meta.alt, source: `https://www.pexels.com/photo/${meta.id}/`,
  };
  console.log(name.padEnd(20), widths.join('/'));
}
fs.writeFileSync(path.join(web, 'src/data/images.json'), JSON.stringify(manifest, null, 1));
console.log('total KB', Math.round(total / 1024));
