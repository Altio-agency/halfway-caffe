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

export const viewport: Viewport = { themeColor: '#1c1612', width: 'device-width', initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = (isLocale(locale) ? locale : 'en') as Locale;
  const t = getT(l);
  return {
    metadataBase: new URL(brand.siteUrl),
    title: { default: t('seo.siteName'), template: `%s · ${brand.name}` },
    description: t('home.metaDescription'),
    alternates: { canonical: `/${l}/`, languages: { ...Object.fromEntries(locales.map((x) => [x, `/${x}/`])), 'x-default': '/en/' } },
    openGraph: { siteName: brand.name, type: 'website', locale: l, images: ['/images/hero-latte-1200.webp'] },
    icons: { icon: '/favicon.svg' },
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
