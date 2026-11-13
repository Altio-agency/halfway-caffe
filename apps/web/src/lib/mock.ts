// Browser-only mock persistence used while there is no backend (step 1). Replaced by the API in step 2.
import type { BagLine } from './store';

const read = <T,>(k: string, fallback: T): T => {
  try { const r = window.localStorage.getItem(k); return r ? (JSON.parse(r) as T) : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

/* ---------------- orders ---------------- */
export interface MockOrder {
  code: string;
  created: number;
  slotTs: number;
  slotLabel: string;
  type: 'pickup' | 'delivery' | 'table';
  pay: 'pickup' | 'cod';
  name: string;
  phone: string;
  note?: string;
  table?: string;
  lines: BagLine[];
  total: number;
  fee: number;
  stamp: boolean;
}
export type OrderStatus = 'received' | 'preparing' | 'ready';

export const demoOrder = (now = Date.now()): MockOrder => ({
  code: 'A27', created: now - 20_000, slotTs: now + 4 * 60_000, slotLabel: '', type: 'pickup', pay: 'pickup', name: 'Sara', phone: '+212 6 12 34 56 78',
  lines: [
    { key: 'flat-white', kind: 'menu', itemId: 'flat-white', qty: 1, unit: 28, name: { en: 'Flat white · oat', fr: 'Flat white · avoine', ar: 'فلات وايت · شوفان' } },
    { key: 'chermoula', kind: 'menu', itemId: 'chermoula', qty: 1, unit: 52, name: { en: 'Chicken chermoula', fr: 'Poulet chermoula', ar: 'دجاج بالشرمولة' } },
  ],
  total: 80, fee: 0, stamp: true,
});

export function saveOrder(o: MockOrder) {
  const list = read<MockOrder[]>('halfway.orders.v1', []);
  write('halfway.orders.v1', [o, ...list.filter((x) => x.code !== o.code)].slice(0, 10));
}
export function getOrder(code?: string | null): MockOrder | null {
  const list = read<MockOrder[]>('halfway.orders.v1', []);
  if (code) return list.find((x) => x.code === code) ?? null;
  return list[0] ?? null;
}
export function nextCode() {
  const n = read<number>('halfway.orderseq.v1', 27) + 1;
  write('halfway.orderseq.v1', n);
  return `A${n}`;
}
/** Demo timeline: received 10 s, preparing until 55 s, then ready. The real kitchen board drives this later. */
export function statusAt(o: MockOrder, now = Date.now()): OrderStatus {
  const s = (now - o.created) / 1000;
  return s < 10 ? 'received' : s < 55 ? 'preparing' : 'ready';
}

/* ---------------- club ---------------- */
interface Member { phone: string; stamps: number; since: number }
const norm = (p: string) => p.replace(/[^\d+]/g, '');
export function joinClub(phone: string): Member {
  const list = read<Member[]>('halfway.club.v1', []);
  const n = norm(phone);
  const existing = list.find((m) => m.phone === n);
  if (existing) return existing;
  const m = { phone: n, stamps: 0, since: Date.now() };
  write('halfway.club.v1', [...list, m]);
  return m;
}
export function getMember(phone: string): Member | null {
  const n = norm(phone);
  if (n.endsWith('78')) return { phone: n, stamps: 5, since: Date.now() - 86_400_000 * 90 }; // demo: any number ending in 78
  return read<Member[]>('halfway.club.v1', []).find((m) => m.phone === n) ?? null;
}

/* ---------------- generic bookings ---------------- */
export function saveBooking(kind: string, data: Record<string, unknown>) {
  const list = read<Array<Record<string, unknown>>>('halfway.bookings.v1', []);
  write('halfway.bookings.v1', [{ kind, ...data, at: Date.now() }, ...list].slice(0, 30));
}

/* ---------------- consent ---------------- */
export type Consent = { essential: true; analytics: boolean; maps: boolean; at: number };
export const getConsent = (): Consent | null => read<Consent | null>('halfway.consent.v1', null);
export const setConsent = (c: Consent) => write('halfway.consent.v1', c);
