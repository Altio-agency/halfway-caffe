import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { pino } from 'pino';
import { pinoHttp } from 'pino-http';
import { ZodError } from 'zod';
import multer from 'multer';
import { env } from './env.js';
import { prisma } from './db.js';
import { applySecurity, jsonOnly, limits } from './security.js';
import { clearCache } from './lib/cache.js';
import { HttpError, safeEqual } from './lib/util.js';
import { pub } from './routes/public.js';
import { ops } from './routes/admin-ops.js';
import { content } from './routes/admin-content.js';
import { buildRobots, buildSitemap } from './seo.js';
import { runMaintenance } from './lib/maintenance.js';
import { blobUrl, useBlob } from './lib/storage.js';

export const log = pino({ level: env.isTest ? 'silent' : env.isProd ? 'info' : 'warn', redact: ['req.headers.cookie', 'req.headers.authorization'] });

export function createApp() {
  const app = express();
  applySecurity(app);
  app.use(compression({ filter: (req, res) => !req.path.endsWith('/stream') && compression.filter(req, res) }));
  app.use(pinoHttp({ logger: log, autoLogging: !env.isTest && env.isProd }));
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));
  app.use(limits.global);
  // Any write can change time-slot capacity (orders, cancellations, settings): drop the short-lived slots cache after it.
  app.use('/api', (req, res, next) => { if (req.method !== 'GET') res.on('finish', clearCache); next(); });

  /* ---------- API */
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex'); next(); });
  app.use('/api/public', jsonOnly, pub);
  app.use('/api/admin', jsonOnly, limits.admin, ops, content);
  // Vercel Cron calls this daily with "Authorization: Bearer $CRON_SECRET" (set CRON_SECRET in the project).
  app.get('/api/cron/maintenance', async (req, res, next) => {
    try {
      if (!process.env.CRON_SECRET || !safeEqual(req.get('authorization') ?? '', `Bearer ${process.env.CRON_SECRET}`)) throw new HttpError(401, 'Unauthorized', 'unauthorized');
      res.json({ ok: true, ...(await runMaintenance()) });
    } catch (e) { next(e); }
  });
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found', 'not_found')));

  /* ---------- SEO files generated from the database */
  app.get('/sitemap.xml', async (_req, res, next) => { try { res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(await buildSitemap()); } catch (e) { next(e); } });
  app.get('/robots.txt', (_req, res) => { res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(buildRobots()); });

  /* ---------- uploaded photos (random names, safe to cache hard) + static website */
  // The site may live on another origin (e.g. the static site on its own Vercel project), so photos must be embeddable cross-origin.
  app.use('/uploads', (_req, res, next) => { res.set('Cross-Origin-Resource-Policy', 'cross-origin'); next(); });
  if (useBlob) {
    app.get(/^\/uploads\/([a-zA-Z0-9]+-\d+\.webp)$/, async (req, res, next) => {
      try { const u = await blobUrl(req.params[0]); u ? res.set('Cache-Control', 'public, max-age=31536000, immutable').redirect(302, u) : next(new HttpError(404, 'Not found', 'not_found')); } catch (e) { next(e); }
    });
  }
  app.use('/uploads', express.static(env.uploads, { maxAge: '365d', immutable: true, index: false, dotfiles: 'deny', setHeaders: (r) => r.setHeader('X-Content-Type-Options', 'nosniff') }));
  if (fs.existsSync(env.webOut)) {
    app.use((req, res, next) => { if (req.path.startsWith('/admin')) { res.set('X-Robots-Tag', 'noindex, nofollow'); res.set('Cache-Control', 'no-store'); } next(); });
    app.use(express.static(env.webOut, {
      extensions: ['html'], index: 'index.html', dotfiles: 'deny',
      setHeaders: (res, file) => {
        if (file.includes(`${path.sep}_next${path.sep}static${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        else if (/[\\/]images[\\/]/.test(file) || /\.(woff2?|svg|ico)$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=2592000');
        else if (file.includes(`${path.sep}admin${path.sep}`)) res.setHeader('Cache-Control', 'no-store');
        else if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    }));
    // New beans / events / journal posts created in the admin have no pre-built page: serve the generic one, the browser loads the data.
    app.get(/^\/(en|fr|ar)\/(beans|cuppings|journal)\/([a-z0-9-]+)\/?$/, (req, res, next) => {
      const f = path.join(env.webOut, req.params[0], req.params[1], '_', 'index.html');
      fs.existsSync(f) ? res.set('Cache-Control', 'no-cache').sendFile(f) : next();
    });
    app.use((req, res) => {
      const f = path.join(env.webOut, '404.html');
      res.status(404).set('Cache-Control', 'no-cache');
      fs.existsSync(f) ? res.sendFile(f) : res.type('text').send('Not found');
    });
  }

  /* ---------- errors: never leak stack traces or SQL */
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return void res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
    if (err instanceof ZodError) return void res.status(400).json({ error: { code: 'validation', message: 'Invalid input' } });
    if (err instanceof multer.MulterError) return void res.status(400).json({ error: { code: 'bad_file', message: err.code === 'LIMIT_FILE_SIZE' ? 'The image is larger than 8 MB' : 'Upload failed' } });
    const e = err as { type?: string; status?: number };
    if (e?.type === 'entity.parse.failed') return void res.status(400).json({ error: { code: 'bad_json', message: 'Malformed JSON' } });
    if (e?.type === 'entity.too.large') return void res.status(413).json({ error: { code: 'too_large', message: 'Request too large' } });
    log.error({ err, url: req.originalUrl }, 'unhandled error');
    res.status(500).json({ error: { code: 'server_error', message: 'Something went wrong on our side' } });
  });
  return app;
}

export { prisma };
