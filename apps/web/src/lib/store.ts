import { useSyncExternalStore } from 'react';
import type { LText } from '@/i18n';

/** One line in the bag. Prices are MAD, VAT included. Server re-prices everything in the real backend. */
export interface BagLine {
  key: string;
  kind: 'menu' | 'bean' | 'gift' | 'combo';
  itemId: string;
  qty: number;
  unit: number;
  name: LText;
  labels?: LText; // chosen options, precomputed per language
  note?: string;
  img?: string;
  api?: ApiLine; // what the server needs to price this line itself
}

export type ApiLine =
  | { kind: 'menu'; item: string; size?: string; milk?: string; extras?: string[]; note?: string }
  | { kind: 'combo'; sandwich: string; drink: string }
  | { kind: 'bean'; bean: string; size: '250' | '1000'; grind: string; mode: 'collect' | 'deliver' };

const KEY = 'halfway.bag.v2';
const EMPTY: BagLine[] = [];
let lines: BagLine[] = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) lines = JSON.parse(raw) as BagLine[];
  } catch { /* storage blocked: stay in memory */ }
}
function commit(next: BagLine[]) {
  lines = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  subs.forEach((f) => f());
}
function subscribe(cb: () => void) {
  load();
  subs.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { loaded = false; load(); cb(); } };
  window.addEventListener('storage', onStorage);
  return () => { subs.delete(cb); window.removeEventListener('storage', onStorage); };
}
const getSnapshot = () => { load(); return lines; };
const getServerSnapshot = () => EMPTY;

export function useBag() {
  const l = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const count = l.reduce((n, x) => n + x.qty, 0);
  const total = l.reduce((n, x) => n + x.qty * x.unit, 0);
  return { lines: l, count, total };
}

export const bag = {
  add(line: Omit<BagLine, 'qty'> & { qty?: number }) {
    load();
    const qty = line.qty ?? 1;
    const i = lines.findIndex((x) => x.key === line.key);
    if (i >= 0) commit(lines.map((x, j) => (j === i ? { ...x, qty: Math.min(20, x.qty + qty) } : x)));
    else commit([...lines, { ...line, qty }]);
  },
  setQty(key: string, qty: number) {
    load();
    commit(qty <= 0 ? lines.filter((x) => x.key !== key) : lines.map((x) => (x.key === key ? { ...x, qty: Math.min(20, qty) } : x)));
  },
  remove(key: string) { load(); commit(lines.filter((x) => x.key !== key)); },
  clear() { commit([]); },
  qtyOf(itemId: string) { return lines.filter((x) => x.itemId === itemId).reduce((n, x) => n + x.qty, 0); },
};

/** Quantity of a given menu item currently in the bag (re-renders on change). */
export function useQty(itemId: string) {
  const { lines: l } = useBag();
  return l.filter((x) => x.itemId === itemId).reduce((n, x) => n + x.qty, 0);
}
