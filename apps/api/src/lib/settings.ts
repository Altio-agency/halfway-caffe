import { prisma } from '../db.js';

export type LTextJ = { en: string; fr?: string; ar?: string };

export const DEFAULTS = {
  business: {
    name: 'halfway', legalName: '[Legal entity name]', address: '12 Rue de la Liberté, Tangier 90000, Morocco', phone: '+212 000 000 000',
    whatsapp: '212000000000', email: 'contact@halfway-demo.com', timezone: 'Africa/Casablanca', currency: 'MAD', vat: 10,
    socials: { instagram: '@halfway.tangier', facebook: 'halfwaytangier', tiktok: '@halfway.tangier' },
    nextRoast: { en: 'Tue 07:00, batch 32', fr: 'Mar 07h00, lot 32', ar: 'الثلاثاء 07:00، الدفعة 32' } as LTextJ,
  },
  hours: {
    days: { 0: ['08:30', '23:00'], 1: ['07:30', '22:00'], 2: ['07:30', '22:00'], 3: ['07:30', '22:00'], 4: ['07:30', '22:00'], 5: ['07:30', '23:00'], 6: ['08:30', '23:00'] } as Record<string, [string, string]>,
    lunch: { from: '12:00', to: '15:30', cutoff: '12:00' },
  },
  ordering: {
    pickup: true, delivery: true, table: true, whatsapp: true,
    slotMinutes: 10, perSlot: 6, leadMinutes: 8, holdMinutes: 15, cutoffBeforeClose: 15, maxOpenPerPhone: 2, noShowBlockAt: 3,
    tableBooking: { maxPerSlot: 3, minGuests: 6, maxGuests: 14, durationMin: 90 },
  },
  today: {
    sandwichOfDay: 'chermoula', combo: { price: 62, saves: 10 },
    kitchen: 'accepting' as 'accepting' | 'busy' | 'paused', busyMinutes: 10,
    espresso: { en: 'Ethiopia Guji, washed', fr: 'Éthiopie Guji, lavé', ar: 'إثيوبيا غوجي، مغسول' } as LTextJ,
  },
  brand: { accent: '#F2B233', ink: '#1C1612', page: '#F5F0E8', languages: ['en', 'fr', 'ar'], defaultLang: 'en', displayCurrency: 'MAD' },
  legal: { updated: '', cookieBanner: true, dataRequestDays: 30 },
};
export type SettingKey = keyof typeof DEFAULTS;
export const SETTING_KEYS = Object.keys(DEFAULTS) as SettingKey[];

function merge<T>(base: T, over: unknown): T {
  if (over && typeof over === 'object' && !Array.isArray(over) && base && typeof base === 'object' && !Array.isArray(base)) {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(over as Record<string, unknown>)) out[k] = k in out ? merge(out[k], v) : v;
    return out as T;
  }
  return (over === undefined ? base : over) as T;
}

let cache: { at: number; map: Record<string, unknown> } | null = null;
export const clearSettingsCache = () => { cache = null; };

export async function getSettings(): Promise<typeof DEFAULTS> {
  if (!cache || Date.now() - cache.at > 5000) {
    const rows = await prisma.setting.findMany();
    cache = { at: Date.now(), map: Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }
  const out = {} as Record<string, unknown>;
  for (const k of SETTING_KEYS) out[k] = merge(DEFAULTS[k], cache.map[k]);
  return out as typeof DEFAULTS;
}
export async function getSetting<K extends SettingKey>(key: K): Promise<(typeof DEFAULTS)[K]> { return (await getSettings())[key]; }

export async function putSetting(key: SettingKey, value: unknown) {
  await prisma.setting.upsert({ where: { key }, create: { key, value: value as object }, update: { value: value as object } });
  clearSettingsCache();
}
