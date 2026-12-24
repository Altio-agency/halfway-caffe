import type { Site } from '@/components/DataProvider';
import { brand } from '@/data/config';
import { api } from './api';
import { addDays, cafeParts } from './format';

/**
 * When brand.acceptOrders is false the site works on its own: times are worked out from the opening hours,
 * forms answer without a server, and the last step of an order or booking is always refused with TAKEN.
 */
export const TAKEN = {
  time: { en: 'Someone just took this time. Please choose another one.', fr: 'Quelqu’un vient de prendre ce créneau. Choisissez-en un autre.', ar: 'حجز شخص آخر هذا الوقت للتو. يرجى اختيار وقت آخر.' },
  seat: { en: 'Someone just took the last seat. Please choose another date.', fr: 'Quelqu’un vient de prendre la dernière place. Choisissez une autre date.', ar: 'حجز شخص آخر آخر مقعد للتو. يرجى اختيار موعد آخر.' },
  day: { en: 'Someone just took the last place for this day. Please choose another day.', fr: 'Quelqu’un vient de prendre la dernière place pour ce jour. Choisissez un autre jour.', ar: 'حجز شخص آخر آخر مكان في هذا اليوم للتو. يرجى اختيار يوم آخر.' },
} as const;

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const toHM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Times the visitor tried: shown as full from then on. */
const taken = new Set<string>();
export const markTaken = (key: string) => { taken.add(key); };

/** Order times for today + day, in cafe time. */
export function orderSlots(site: Site, type: 'pickup' | 'delivery' | 'table', day: number) {
  const { date, wd } = cafeParts(addDays(day));
  const [open, close] = site.hours.days[String(wd)];
  const step = site.ordering.slotMinutes;
  const lead = site.ordering.leadMinutes + (type === 'delivery' ? 15 : 0);
  const from = day === 0 ? Math.max(toMin(open), cafeParts().mins + lead) : toMin(open);
  const slots: Array<{ ts: string; label: string; left: number }> = [];
  for (let m = Math.ceil(from / step) * step; m <= toMin(close) - 15; m += step) {
    const ts = `${date}T${toHM(m)}`;
    slots.push({ ts, label: toHM(m), left: taken.has(ts) ? 0 : 2 + ((m / step) % 5) });
  }
  return { date, open: slots.length > 0, slots };
}

/** Half-hour table times for today + day. */
export const tableKey = (day: number, time: string) => `table ${cafeParts(addDays(day)).date}T${time}`;
export function tableSlots(site: Site, day: number) {
  const { wd } = cafeParts(addDays(day));
  const [open, close] = site.hours.days[String(wd)];
  const from = day === 0 ? cafeParts().mins + 60 : 0;
  const slots: Array<{ time: string; full: boolean }> = [];
  for (let m = Math.ceil(Math.max(toMin(open), 9 * 60) / 30) * 30; m <= toMin(close) - site.ordering.tableBooking.durationMin; m += 30) {
    if (m >= from) slots.push({ time: toHM(m), full: taken.has(tableKey(day, toHM(m))) });
  }
  return slots;
}

/** Contact, club, newsletter and data request forms: they answer at once when the site runs on its own. */
export const sendForm = (path: string, body: unknown): Promise<unknown> => (brand.acceptOrders ? api.post(path, body) : Promise.resolve({ ok: true }));
