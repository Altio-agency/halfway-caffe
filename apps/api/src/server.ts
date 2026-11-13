import { env } from './env.js';
import { createApp, log } from './app.js';
import { prisma } from './db.js';
import { runMaintenance } from './lib/maintenance.js';

const app = createApp();
const server = app.listen(env.port, () => log.warn(`halfway API + site on ${env.siteOrigin.replace(/:\d+$/, '')}:${env.port}`));

// Every minute: orders left ready past the hold time become no-shows (frees the slot, counts toward the block limit).
const job = setInterval(() => { runMaintenance().catch((e) => log.error(e, 'maintenance job failed')); }, 60_000);

const stop = () => { clearInterval(job); server.close(() => prisma.$disconnect().then(() => process.exit(0))); setTimeout(() => process.exit(1), 8000).unref(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
