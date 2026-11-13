import { prisma } from '../db.js';
import { getSettings } from './settings.js';
import { changeStatus } from '../services/orders.js';

/** Orders left "ready" past the hold time become no-shows (frees the slot, counts toward the block limit); expired sessions are removed.
 *  Runs every minute from server.ts on a normal host, and once a day from Vercel Cron (/api/cron/maintenance). */
export async function runMaintenance() {
  const hold = (await getSettings()).ordering.holdMinutes;
  const stale = await prisma.order.findMany({ where: { status: 'ready', type: { not: 'delivery' }, slotStart: { lt: new Date(Date.now() - hold * 60_000) } }, select: { id: true }, take: 20 });
  for (const o of stale) await changeStatus(o.id, 'no_show', 'system', `not collected within ${hold} minutes`).catch(() => undefined);
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return { noShows: stale.length };
}
