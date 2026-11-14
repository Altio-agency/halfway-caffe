import type { Metadata } from 'next';
import { brand } from '@/data/config';
import { getT, isLocale, locales, type Locale } from '@/i18n';
import { notFound } from 'next/navigation';

/** Resolve and validate the [locale] param inside a page. */
export async function loc(params: Promise<{ locale: string }>): Promise<{ locale: Locale; t: ReturnType<typeof getT> }> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { locale, t: getT(locale) };
}

/** Per-page metadata with hreflang alternates. `path` is the page path without the locale, e.g. "/menu". */
export function pageMeta(titleKey: string, descKey: string, path: string, noindex = false) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    const l = (isLocale(locale) ? locale : 'en') as Locale;
    const t = getT(l);
    return {
      title: t(titleKey), description: t(descKey), ...(noindex ? { robots: { index: false, follow: false } } : {}),
      openGraph: { siteName: brand.name, type: 'website', locale: ({ en: 'en_US', fr: 'fr_FR', ar: 'ar_MA' } as const)[l], url: `/${l}${path}/`, title: `${t(titleKey)} · ${brand.name}`, description: t(descKey), images: [{ url: '/og-share.webp', width: 1200, height: 630, alt: `${brand.name} · ${brand.city}`, type: 'image/webp' }] },
      twitter: { card: 'summary_large_image', title: `${t(titleKey)} · ${brand.name}`, description: t(descKey), images: ['/og-share.webp'] },
      alternates: { canonical: `/${l}${path}/`, languages: Object.fromEntries(locales.map((x) => [x, `/${x}${path}/`])) },
    };
  };
}
