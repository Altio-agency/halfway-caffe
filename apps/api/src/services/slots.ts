import { prisma, type Tx } from '../db.js';
import { getSettings } from '../lib/settings.js';
import { dayString, hm, parseHM, tzParts, zonedToUtc } from '../lib/time.js';
import { bad, conflict } from '../lib/util.js';

export interface SlotInfo { ts: string; label: string; left: number }
export interface SlotDay { date: string; open: boolean; reason?: 'closed' | 'paused' | 'disabled' | 'past'; slots: SlotInfo[] }

/** Slots for "today + dayOffset" in cafe time. Capacity comes from settings, usage from SlotUsage. */
export async function listSlots(type: 'pickup' | 'delivery' | 'table', dayOffset: number, now = new Date()): Promise<SlotDay> {
  const s = await getSettings();
  const tz = s.business.timezone;
  const { date, wd } = dayString(dayOffset, tz, now);
  if (!s.ordering[type]) return { date, open: false, reason: 'disabled', slots: [] };
  if (s.today.kitchen === 'paused') return { date, open: false, reason: 'paused', slots: [] };
  const [o, c] = s.hours.days[String(wd)] ?? ['00:00', '00:00'];
  const open = parseHM(o), close = parseHM(c) - s.ordering.cutoffBeforeClose;
  const step = s.ordering.slotMinutes;
  const lead = s.ordering.leadMinutes + (s.today.kitchen === 'busy' ? s.today.busyMinutes : 0) + (type === 'delivery' ? 15 : 0);
  const p = tzParts(now, tz);
  const nowMin = dayOffset === 0 ? p.hh * 60 + p.mm : -1;
  const startFrom = dayOffset === 0 ? Math.max(open, nowMin + lead) : open;
  const first = Math.ceil(startFrom / step) * step;
  const times: number[] = [];
  for (let m = first; m <= close; m += step) times.push(m);
  if (!times.length) return { date, open: false, reason: dayOffset === 0 ? 'past' : 'closed', slots: [] };
  const starts = times.map((m) => zonedToUtc(date, hm(m), tz));
  const used = await prisma.slotUsage.findMany({ where: { slotStart: { in: starts } } });
  const usedMap = new Map(used.map((u) => [u.slotStart.getTime(), u.used]));
  const cap = s.ordering.perSlot;
  return { date, open: true, slots: starts.map((d, i) => ({ ts: d.toISOString(), label: hm(times[i]), left: Math.max(0, cap - (usedMap.get(d.getTime()) ?? 0)) })) };
}

/** Atomically take one seat in a slot. Throws a 409 with the next free slots if it is full or invalid. */
export async function reserveSlot(tx: Tx, type: 'pickup' | 'delivery' | 'table', slotIso: string, now = new Date()) {
  const start = new Date(slotIso);
  if (Number.isNaN(start.getTime())) throw bad('Invalid time slot', 'bad_slot');
  const s = await getSettings();
  const tz = s.business.timezone;
  const today = dayString(0, tz, now).date;
  const target = tzParts(start, tz);
  const targetDate = `${target.y}-${String(target.m).padStart(2, '0')}-${String(target.d).padStart(2, '0')}`;
  const offset = Math.round((Date.parse(targetDate) - Date.parse(today)) / 86_400_000);
  if (offset < 0 || offset > 3) throw bad('That time is not available', 'bad_slot');
  const day = await listSlots(type, offset, now);
  const slot = day.slots.find((x) => x.ts === start.toISOString());
  if (!slot) throw bad('That time is not available', 'bad_slot');
  await tx.slotUsage.upsert({ where: { slotStart: start }, create: { slotStart: start, used: 0 }, update: {} });
  const r = await tx.slotUsage.updateMany({ where: { slotStart: start, used: { lt: s.ordering.perSlot } }, data: { used: { increment: 1 } } });
  if (r.count === 0) {
    const next = day.slots.filter((x) => x.left > 0 && x.ts !== slot.ts).slice(0, 4);
    throw conflict('That time just filled up', 'slot_full', { next });
  }
  return start;
}

export async function releaseSlot(tx: Tx, start: Date) {
  await tx.slotUsage.updateMany({ where: { slotStart: start, used: { gt: 0 } }, data: { used: { decrement: 1 } } });
}
