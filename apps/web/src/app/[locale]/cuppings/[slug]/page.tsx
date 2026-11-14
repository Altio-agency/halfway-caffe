import { loc } from '@/lib/page';
import { safeJson } from '@/lib/jsonld';
import { locales, L, isLocale } from '@/i18n';
import { CuppingDetail } from '@/components/detail/Details';
import { cuppings, cuppingById } from '@/data/cuppings';
import { brand } from '@/data/config';

export function generateStaticParams() { return locales.flatMap((locale) => [...cuppings.map((c) => c.id), '_'].map((slug) => ({ locale, slug }))); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; const c = cuppingById(slug);
  if (!c || !isLocale(locale)) return { title: 'Cupping', robots: { index: false } };
  return { title: L(c.title, locale), description: L(c.desc, locale), alternates: { canonical: `/${locale}/cuppings/${slug}/`, languages: Object.fromEntries(locales.map((x) => [x, `/${x}/cuppings/${slug}/`])) } };
}

export default async function CuppingPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  await loc(params);
  const c = cuppingById(slug);
  const ld = c ? { '@context': 'https://schema.org', '@type': 'Event', name: c.title.en, description: c.desc.en, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
    location: { '@type': 'Place', name: brand.name, address: brand.address }, offers: { '@type': 'Offer', price: c.price, priceCurrency: 'MAD', availability: 'https://schema.org/InStock' }, organizer: { '@type': 'Organization', name: brand.name } } : null;
  return (
    <>
      <CuppingDetail slug={slug} />
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />}
    </>
  );
}
