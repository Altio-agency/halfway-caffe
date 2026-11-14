import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* no .env: rely on the real environment */ }

const list = (v: string | undefined, d: string[]) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : d);

export const env = {
  root,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT ?? 4000),
  // How many reverse proxies sit in front of the app (nginx = 1, Cloudflare + nginx = 2). Wrong values break rate limiting.
  trustProxy: Number(process.env.TRUST_PROXY_HOPS ?? (process.env.NODE_ENV === 'production' ? 1 : 0)),
  siteOrigin: (process.env.SITE_ORIGIN ?? 'http://localhost:4000').replace(/\/$/, ''),
  corsOrigins: list(process.env.CORS_ORIGINS, ['http://localhost:3100']),
  // 'none' is needed when the site and the API are on different domains (e.g. two *.vercel.app projects); it requires HTTPS.
  cookieSameSite: (process.env.COOKIE_SAMESITE === 'none' ? 'none' : 'lax') as 'none' | 'lax',
  sessionSecret: process.env.SESSION_SECRET ?? '',
  ipSalt: process.env.IP_HASH_SALT ?? '',
  adminEmail: process.env.ADMIN_EMAIL ?? 'owner@halfway.example',
  adminPassword: process.env.ADMIN_PASSWORD ?? '',
  adminName: process.env.ADMIN_NAME ?? 'Owner',
  webOut: path.resolve(root, '../web/out'),
  uploads: path.resolve(root, process.env.UPLOAD_DIR ?? 'uploads'),
  publicImages: path.resolve(root, '../web/public/images'),
};

if (env.isProd && (env.sessionSecret.length < 32 || env.ipSalt.length < 16 || /change-me/.test(env.sessionSecret))) {
  throw new Error('Set strong SESSION_SECRET (32+ chars) and IP_HASH_SALT in the environment before running in production.');
}
