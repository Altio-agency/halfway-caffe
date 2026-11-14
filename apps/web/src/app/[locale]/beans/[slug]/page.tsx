import { loc } from '@/lib/page';
import { safeJson } from '@/lib/jsonld';
import { locales, L, isLocale } from '@/i18n';
import { BeanDetail } from '@/components/detail/Details';
import { beans, beanById } from '@/data/beans';

// Beans created later in the admin have no pre-built page: they are served by the generic "_" page, which loads the data in the browser.
export function generateStaticParams() { return locales.flatMap((locale) => [...beans.map((b) => b.id), '_'].map((slug) => ({ locale, slug }))); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; const b = beanById(slug);
  if (!b || !isLocale(locale)) return { title: 'Beans', robots: { index: false } };
  return { title: L(b.name, locale), description: L(b.desc, locale), alternates: { canonical: `/${locale}/beans/${slug}/`, languages: Object.fromEntries(locales.map((x) => [x, `/${x}/beans/${slug}/`])) },
    openGraph: { images: [`/images/${b.img}-1200.webp`] } };
}

export default async function BeanPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  await loc(params);
  const b = beanById(slug);
  const ld = b ? { '@context': 'https://schema.org', '@type': 'Product', name: b.name.en, description: b.desc.en, image: `/images/${b.img}-1200.webp`, offers: { '@type': 'Offer', priceCurrency: 'MAD', price: b.prices[250], availability: 'https://schema.org/InStock' } } : null;
  return (
    <>
      <BeanDetail slug={slug} />
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />}
    </>
  );
}
