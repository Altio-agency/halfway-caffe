// Renders prisma/generated/schema.prisma from schema.template.prisma for the engine in DB_PROVIDER (sqlite | mysql).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function renderSchema(provider: 'sqlite' | 'mysql' | 'postgresql' = (process.env.DB_PROVIDER as 'sqlite' | 'mysql' | 'postgresql') || 'sqlite') {
  const arg = process.argv.find((a) => a.startsWith('--provider='))?.split('=')[1] as typeof provider | undefined;
  if (arg) provider = arg;
  const tpl = fs.readFileSync(path.join(root, 'prisma/schema.template.prisma'), 'utf8');
  const out = tpl.replace('__PROVIDER__', provider);
  fs.mkdirSync(path.join(root, 'prisma/generated'), { recursive: true });
  fs.writeFileSync(path.join(root, 'prisma/generated/schema.prisma'), out);
  return provider;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) console.log('schema rendered for', renderSchema());
