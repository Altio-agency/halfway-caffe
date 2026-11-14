import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@/styles/globals.scss';
import { AppProviders } from '@/components/AppProviders';
import { DataProvider } from '@/components/DataProvider';
import { UtilityBar, Header, BagDrawer, ConsentBanner, Reveal, StickyBag } from '@/components/layout/Chrome';
import { Footer } from '@/components/layout/Footer';
import { dirOf, getFlat, getT, isLocale, locales, type Locale } from '@/i18n';
import { brand } from '@/data/config';

export const dynamicParams = false;
export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

// viewportFit "cover" lets the page use the iPhone notch / Dynamic Island area, so env(safe-area-inset-*) is real.
export const viewport: Viewport = { themeColor: '#1c1612', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

const OG_LOCALE = { en: 'en_US', fr: 'fr_FR', ar: 'ar_MA' } as const;
export const SHARE_IMAGE = { url: '/og-share.webp', width: 1200, height: 630, alt: `${brand.name} · ${brand.city}`, type: 'image/webp' };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = (isLocale(locale) ? locale : 'en') as Locale;
  const t = getT(l);
  return {
    metadataBase: new URL(brand.siteUrl),
    title: { default: t('seo.siteName'), template: `%s · ${brand.name}` },
    description: t('home.metaDescription'),
    alternates: { canonical: `/${l}/`, languages: { ...Object.fromEntries(locales.map((x) => [x, `/${x}/`])), 'x-default': '/en/' } },
    openGraph: { siteName: brand.name, type: 'website', locale: OG_LOCALE[l], url: `/${l}/`, title: t('seo.siteName'), description: t('home.metaDescription'), images: [SHARE_IMAGE] },
    twitter: { card: 'summary_large_image', title: t('seo.siteName'), description: t('home.metaDescription'), images: [SHARE_IMAGE.url] },
    icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }], apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] },
    manifest: '/manifest.webmanifest',
    appleWebApp: { capable: true, title: brand.name, statusBarStyle: 'black-translucent' },
    formatDetection: { telephone: false },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : 'en') as Locale;
  const flat = getFlat(locale);
  const t = getT(locale);
  return (
    <html lang={locale} dir={dirOf(locale)}>
      <body>
        <AppProviders locale={locale} flat={flat}>
          <DataProvider>
          <a className="skip" href="#main">{t('header.skip')}</a>
          <span id="top" />
          <UtilityBar />
          <Header />
          <main id="main">{children}</main>
          <Footer locale={locale} />
          <StickyBag />
          <BagDrawer />
          <ConsentBanner />
          <Reveal />
          </DataProvider>
        </AppProviders>
      </body>
    </html>
  );
}
