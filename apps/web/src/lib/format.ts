import type { Locale } from '@/i18n';

/** Prices: "28 MAD" in EN/FR, "28 د.م." in AR. Western digits everywhere so staff and guests read the same number. */
export function money(n: number, locale: Locale) {
  return locale === 'ar' ? `${n} د.م.` : `${n} MAD`;
}

const tag = (l: Locale) => (l === 'ar' ? 'ar-MA-u-nu-latn' : l === 'fr' ? 'fr-MA' : 'en-GB');

/**
 * Cafe time. Browsers ship different time-zone data for Morocco (UTC+1 all year, UTC+0 during Ramadan), so the server tells us the
 * current offset and we shift to it ourselves. Until it is known we fall back to the browser's own data.
 */
let OFFSET: number | null = null;
export const setCafeOffset = (minutes: number | undefined) => { if (typeof minutes === 'number') OFFSET = minutes; };
const shifted = (d: Date) => (OFFSET === null ? { date: d, tz: 'Africa/Casablanca' } : { date: new Date(d.getTime() + OFFSET * 60_000), tz: 'UTC' });

export function cafeParts(d = new Date()) {
  const s = shifted(d);
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: s.tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(s.date);
  const g = (x: string) => p.find((y) => y.type === x)?.value ?? '';
  return { wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), mins: (Number(g('hour')) % 24) * 60 + Number(g('minute')), date: `${g('year')}-${g('month')}-${g('day')}` };
}

export function fmtTime(d: Date, l: Locale) {
  const s = shifted(d);
  return new Intl.DateTimeFormat(tag(l), { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: s.tz }).format(s.date);
}
export function fmtDate(d: Date, l: Locale, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const s = shifted(d);
  return new Intl.DateTimeFormat(tag(l), { ...opts, timeZone: s.tz }).format(s.date);
}
export const addDays = (n: number, from = new Date()) => new Date(from.getTime() + n * 86_400_000);

/** Accepts 06 12 34 56 78, +212 612345678, 00212612345678, 612345678. */
export const isMoroccanPhone = (v: string) => /^[5-7]\d{8}$/.test(v.replace(/[\s.()-]/g, '').replace(/^(\+212|00212|0)/, ''));
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const normPhone = (v: string) => {
  const d = v.replace(/[^\d]/g, '').replace(/^(00)?212/, '').replace(/^0/, '');
  return `+212 ${d}`;
};
