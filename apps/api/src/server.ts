import { env } from './env.js';
import { createApp, log } from './app.js';
import { prisma } from './db.js';
import { getSettings } from './lib/settings.js';
import { changeStatus } from './services/orders.js';

const app = createApp();
const server = app.listen(env.port, () => log.warn(`halfway API + site on ${env.siteOrigin.replace(/:\d+$/, '')}:${env.port}`));

// Every minute: orders left ready past the hold time become no-shows (frees the slot, counts toward the block limit).
const job = setInterval(async () => {
  try {
    const hold = (await getSettings()).ordering.holdMinutes;
    const stale = await prisma.order.findMany({ where: { status: 'ready', type: { not: 'delivery' }, slotStart: { lt: new Date(Date.now() - hold * 60_000) } }, select: { id: true }, take: 20 });
    for (const o of stale) await changeStatus(o.id, 'no_show', 'system', `not collected within ${hold} minutes`).catch(() => undefined);
    await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  } catch (e) { log.error(e, 'maintenance job failed'); }
}, 60_000);

const stop = () => { clearInterval(job); server.close(() => prisma.$disconnect().then(() => process.exit(0))); setTimeout(() => process.exit(1), 8000).unref(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
