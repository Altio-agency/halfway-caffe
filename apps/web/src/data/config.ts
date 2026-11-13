// Brand + business configuration. In the full product this is edited in admin (Settings) and served by the API.
export const brand = {
  name: 'halfway',
  city: 'Tangier',
  address: '12 Rue de la Liberté, Tangier 90000, Morocco',
  phone: '+212 5 39 00 00 00',
  whatsapp: '212600000000', // placeholder number, replace in admin
  email: 'hello@halfway.example',
  timezone: 'Africa/Casablanca',
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://halfway.example').replace(/\/$/, ''),
  social: { instagram: '@halfway.tangier', facebook: 'halfwaytangier', tiktok: '@halfway.tangier' },
};

/** day index 0=Sunday ... 6=Saturday, hours in 24h "HH:MM" */
export const hours: Record<number, [string, string]> = {
  0: ['08:30', '23:00'],
  1: ['07:30', '22:00'],
  2: ['07:30', '22:00'],
  3: ['07:30', '22:00'],
  4: ['07:30', '22:00'],
  5: ['07:30', '23:00'],
  6: ['08:30', '23:00'],
};
export const lunch = { from: '12:00', to: '15:30', cutoff: '12:00' };
export const ordering = { slotMinutes: 10, perSlot: 6, leadMinutes: 8, holdMinutes: 15, cutoffBeforeClose: 15, vatRate: 0.1 };
export const deliveryZones = [
  { id: 'center', name: { en: 'City centre and Marshan', fr: 'Centre-ville et Marshan', ar: 'وسط المدينة ومرشان' }, fee: 0, min: 80 },
  { id: 'malabata', name: { en: 'Malabata and Iberia', fr: 'Malabata et Iberia', ar: 'مالاباطا وإيبيريا' }, fee: 15, min: 100 },
  { id: 'california', name: { en: 'California and Boubana', fr: 'California et Boubana', ar: 'كاليفورنيا وبوبانة' }, fee: 20, min: 120 },
];

export const nav = [
  { href: '/menu', key: 'nav.menu' },
  { href: '/lunch', key: 'nav.lunch' },
  { href: '/club', key: 'nav.club' },
  { href: '/beans', key: 'nav.beans' },
  { href: '/visit', key: 'nav.visit' },
] as const;

export function parseHM(s: string) { const [h, m] = s.split(':').map(Number); return h * 60 + m; }

/** Current minutes since midnight and weekday in the cafe timezone. */
export function nowInCafe(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: brand.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const mins = Number(get('hour')) % 24 * 60 + Number(get('minute'));
  return { day: wd, mins };
}

export function openStatus(date = new Date()) {
  const { day, mins } = nowInCafe(date);
  const [o, c] = hours[day];
  const open = mins >= parseHM(o) && mins < parseHM(c);
  return { open, closeAt: c, openAt: o, day, mins };
}
