import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const env = { ...process.env, NODE_ENV: 'test', DB_PROVIDER: 'sqlite', DATABASE_URL: 'file:../test.db', ADMIN_EMAIL: 'owner@test.example', ADMIN_PASSWORD: 'Owner-Passw0rd-Test', ADMIN_NAME: 'Test Owner', SESSION_SECRET: 'test-secret-test-secret-test-secret-123456', IP_HASH_SALT: 'test-salt-test-salt-1234' };
const run = (cmd: string) => execSync(cmd, { cwd: root, env, stdio: 'pipe' });

export default function setup() {
  for (const f of ['test.db', 'test.db-journal']) fs.rmSync(path.join(root, 'prisma', f), { force: true });
  run('node ../../node_modules/tsx/dist/cli.mjs scripts/make-schema.ts');
  run('node ../../node_modules/prisma/build/index.js db push --skip-generate --schema prisma/generated/schema.prisma');
  run('node ../../node_modules/tsx/dist/cli.mjs prisma/seed.ts --catalog');
}
