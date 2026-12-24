// Brand + business configuration. In the full product this is edited in admin (Settings) and served by the API.
export const brand = {
  name: 'halfway',
  city: 'Tangier',
  street: '12 Rue de la Liberté',
  postalCode: '90000',
  address: '12 Rue de la Liberté, Tangier 90000, Morocco',
  geo: { lat: 35.7726, lng: -5.8099 }, // replace with the real pin (right-click the place in Google Maps)
  priceRange: 'MAD 15–90',
  phone: '+212 000 000 000',
  whatsapp: '212000000000', // digits only, with country code
  email: 'contact@halfway-demo.com',
  /** false: the last step of every order and booking answers "just taken" and nothing is sent. true: orders go to the API. */
  acceptOrders: false as boolean,
  timezone: 'Africa/Casablanca',
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://halfway.example').replace(/\/$/, ''),
  social: { instagram: '@halfway.tangier', facebook: 'halfwaytangier', tiktok: '@halfway.tangier' },
  /** Public profile URLs built from the handles above. Empty handles are skipped. */
  get socialUrls() {
    const u: string[] = [];
    if (this.social.instagram) u.push(`https://www.instagram.com/${this.social.instagram.replace(/^@/, '')}/`);
    if (this.social.facebook) u.push(`https://www.facebook.com/${this.social.facebook.replace(/^@/, '')}`);
    if (this.social.tiktok) u.push(`https://www.tiktok.com/@${this.social.tiktok.replace(/^@/, '')}`);
    return u;
  },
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

/**
 * Legal pages. Replace each value with the business's real details, then have the pages reviewed locally.
 * Empty values keep the [bracketed] placeholder visible. Set showReviewNotice to false once a professional has reviewed them.
 */
export const legal = {
  showReviewNotice: true,
  updated: '',
  fields: {
    '[Legal entity name]': '',
    '[legal form]': '',
    '[registration number]': '',
    '[register]': '',
    '[amount]': '',
    '[address]': '',
    '[email]': '',
    '[phone]': '',
    '[privacy email]': '',
    '[accessibility email]': '',
    '[Name]': '',
    '[Hosting provider name and address]': '',
    '[Agency name]': '',
  } as Record<string, string>,
};

/** Stamps needed for the free drink, and the stock level at which "N left" is shown on a menu item. */
export const STAMPS_FOR_REWARD = 8;
export const LOW_STOCK_AT = 6;
