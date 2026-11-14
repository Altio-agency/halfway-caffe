// Builds a clean copy of the template for delivery: no secrets, databases, build output, photo originals or node_modules.
// Run: npm run package        Output: ../halfway-caffe-template/  (zip that folder and send it)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dest = path.resolve(root, '..', 'halfway-caffe-template');

const EXCLUDED_DIRS = new Set(['node_modules', '.next', 'out', '.git', 'assets-src', 'uploads', 'coverage', '.vercel']);
const EXCLUDED_FILES = [/^\.env$/, /^\.env\..*\.local$/, /^\.env\.local$/, /^\.env\.production$/, /\.db$/, /\.db-journal$/, /^\.first-login\.txt$/, /\.tsbuildinfo$/, /^next-env\.d\.ts$/, /\.log$/, /^\.DS_Store$/];
// prisma/client and prisma/generated are rebuilt by npm run db:push, so only skip them inside apps/api/prisma.
const inPrismaGenerated = (rel) => /apps[\\/]api[\\/]prisma[\\/](client|generated)([\\/]|$)/.test(rel);

let copied = 0;
function copy(src, rel = '') {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.isDirectory()) {
      if (EXCLUDED_DIRS.has(e.name)) continue;
      if (inPrismaGenerated(r)) continue;
      copy(path.join(src, e.name), r);
    } else {
      if (EXCLUDED_FILES.some((re) => re.test(e.name))) continue;
      const to = path.join(dest, r);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(path.join(src, e.name), to);
      copied++;
    }
  }
}

fs.rmSync(dest, { recursive: true, force: true });
copy(root);
console.log(`Copied ${copied} files to ${dest}`);
console.log('Not included on purpose: .env files, databases, first-login file, node_modules, build output, photo originals.');
