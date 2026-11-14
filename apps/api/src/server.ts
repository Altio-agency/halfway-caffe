import { env } from './env.js';
import { createApp, log } from './app.js';
import { prisma } from './db.js';
import { runMaintenance } from './lib/maintenance.js';

const app = createApp();
const server = app.listen(env.port, () => log.warn(`halfway API + site on ${env.siteOrigin.replace(/:\d+$/, '')}:${env.port}`));

// Slow-connection (slowloris) protection. Streams stay open on purpose, so only the request phase is limited.
server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 5_000;
server.maxConnections = Number(process.env.MAX_CONNECTIONS ?? 1000);

// Every minute: orders left ready past the hold time become no-shows (frees the slot, counts toward the block limit).
const job = setInterval(() => { runMaintenance().catch((e) => log.error(e, 'maintenance job failed')); }, 60_000);

const stop = () => { clearInterval(job); server.close(() => prisma.$disconnect().then(() => process.exit(0))); setTimeout(() => process.exit(1), 8000).unref(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
