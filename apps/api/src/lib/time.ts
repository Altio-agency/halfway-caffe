// Cafe-local time helpers. All stored datetimes are UTC; everything people see is in the cafe time zone.
export interface Parts { y: number; m: number; d: number; hh: number; mm: number; wd: number }

export function tzParts(date: Date, tz: string): Parts {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(date)) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, hh: +o.hour % 24, mm: +o.minute, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) };
}

/** Offset of tz from UTC in minutes at a given instant (e.g. 60 for Morocco outside Ramadan). */
export function offsetMinutes(date: Date, tz: string) {
  const p = tzParts(date, tz);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm) - Math.floor(date.getTime() / 60_000) * 60_000) / 60_000);
}

export const ymd = (p: Pick<Parts, 'y' | 'm' | 'd'>) => `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
export const hm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
export const parseHM = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

/** "2026-11-13" + "17:10" in tz => the UTC instant. Two passes handle DST/offset changes. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  let guess = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) {
    const p = tzParts(new Date(guess), tz);
    const shown = Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm);
    guess += Date.UTC(y, m - 1, d, hh, mm) - shown;
  }
  return new Date(guess);
}

/** Date string of "today + n days" in tz. */
export function dayString(offset: number, tz: string, now = new Date()): { date: string; wd: number } {
  const p = tzParts(now, tz);
  const base = new Date(Date.UTC(p.y, p.m - 1, p.d + offset, 12));
  return { date: `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, '0')}-${String(base.getUTCDate()).padStart(2, '0')}`, wd: base.getUTCDay() };
}

export const isDateString = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
