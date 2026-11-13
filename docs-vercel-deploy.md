# Deploying on Vercel (free): ONE project, site + API on the same origin

Root `vercel.json` builds the Prisma client, exports the site (`apps/web/out`) and serves the Express API from `api/index.ts`
(`/api/*`, `/uploads/*`, `/sitemap.xml`, `/robots.txt`). Root Directory stays empty. No CORS, no NEXT_PUBLIC_API_URL.

## One-time setup in the existing `halfway-caffe` project
1. Storage tab: add **Neon Postgres** (sets DATABASE_URL) and a **Blob** store (sets BLOB_READ_WRITE_TOKEN).
2. Environment Variables: `DB_PROVIDER=postgresql`, `NODE_ENV=production`, `SESSION_SECRET` (48+ random chars), `IP_HASH_SALT`,
   `SITE_ORIGIN=https://halfway-caffe.vercel.app`, `CORS_ORIGINS=https://halfway-caffe.vercel.app`, `CRON_SECRET`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`. Make sure `NEXT_PUBLIC_API_URL` is NOT set.
3. Create tables + data once from your PC, pointing at Neon:
   ```
   cd apps/api
   DB_PROVIDER=postgresql DATABASE_URL="<neon url>" npx tsx scripts/make-schema.ts
   DB_PROVIDER=postgresql DATABASE_URL="<neon url>" npx prisma db push --skip-generate --schema prisma/generated/schema.prisma
   DB_PROVIDER=postgresql DATABASE_URL="<neon url>" npm run db:seed -- --catalog
   ```
4. Push to `main` / redeploy.

## Limits
- Hobby plan is non-commercial. For the real client use the VPS.
- Live order streaming (SSE) is unreliable on serverless.
- The no-show job runs once a day (Hobby cron limit).
