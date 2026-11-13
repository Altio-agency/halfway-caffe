import en from './en';
import fr from './fr';
import ar from './ar';

export const locales = ['en', 'fr', 'ar'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
export const localeNames: Record<Locale, string> = { en: 'English', fr: 'Français', ar: 'العربية' };
export const localeShort: Record<Locale, string> = { en: 'EN', fr: 'FR', ar: 'العربية' };
export const dirOf = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);

type Tree = { [k: string]: string | Tree };
const dicts: Record<Locale, Tree> = { en: en as Tree, fr: fr as Tree, ar: ar as Tree };

/** Flatten one locale over the English fallback, so the client gets a single lookup table. */
export function getFlat(locale: Locale): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (t: Tree, prefix: string) => {
    for (const [k, v] of Object.entries(t)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'string') out[key] = v;
      else walk(v, key);
    }
  };
  walk(dicts.en, '');
  if (locale !== 'en') walk(dicts[locale], '');
  return out;
}

export type TFn = (key: string, vars?: Record<string, string | number>) => string;

export function makeT(flat: Record<string, string>): TFn {
  return (key, vars) => {
    let s = flat[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

export const getT = (locale: Locale): TFn => makeT(getFlat(locale));

/** Pick a localized value from a {en, fr, ar} object (data files). */
export type LText = { en: string; fr?: string; ar?: string };
export const L = (v: LText | string, locale: Locale): string =>
  typeof v === 'string' ? v : v[locale] ?? v.en;
