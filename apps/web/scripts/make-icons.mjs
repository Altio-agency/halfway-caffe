// Builds the home-screen icons and the social-share image from favicon.svg and a photo.
// Run: npm run icons   (re-run after changing public/favicon.svg or the share photo)
// The three PNG files are the only non-WebP images in the project: iOS and Android home-screen icons must be PNG.
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(web, 'public');
const svg = path.join(pub, 'favicon.svg');

// apple-touch-icon is drawn on an opaque background (iOS fills transparency with black).
await sharp(svg, { density: 600 }).resize(180, 180).flatten({ background: '#f5f0e8' }).png({ compressionLevel: 9 }).toFile(path.join(pub, 'apple-touch-icon.png'));
await sharp(svg, { density: 600 }).resize(192, 192).png({ compressionLevel: 9 }).toFile(path.join(pub, 'icon-192.png'));
await sharp(svg, { density: 600 }).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(pub, 'icon-512.png'));

// Social share image, 1200x630 WebP (Facebook, X, LinkedIn, WhatsApp and Slack all read WebP).
await sharp(path.join(pub, 'images/interior-cafe-1600.webp'))
  .resize(1200, 630, { fit: 'cover', position: sharp.strategy.attention })
  .webp({ quality: 80, effort: 5 })
  .toFile(path.join(pub, 'og-share.webp'));

console.log('icons and og-share.webp written to public/');
