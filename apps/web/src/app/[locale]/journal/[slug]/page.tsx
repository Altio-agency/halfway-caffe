import { loc } from '@/lib/page';
import { safeJson } from '@/lib/jsonld';
import { locales, L, isLocale } from '@/i18n';
import { PostView } from '@/components/detail/Details';
import { posts, postById } from '@/data/content';
import { brand } from '@/data/config';

export function generateStaticParams() { return locales.flatMap((locale) => [...posts.map((p) => p.id), '_'].map((slug) => ({ locale, slug }))); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; const p = postById(slug);
  if (!p || !isLocale(locale)) return { title: 'Journal', robots: { index: false } };
  return { title: L(p.title, locale), description: L(p.excerpt, locale), alternates: { canonical: `/${locale}/journal/${slug}/`, languages: Object.fromEntries(locales.map((x) => [x, `/${x}/journal/${slug}/`])) },
    openGraph: { type: 'article', images: [`/images/${p.img}-1200.webp`], publishedTime: p.date } };
}

export default async function PostPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  const { locale } = await loc(params);
  const p = postById(slug);
  const ld = p ? { '@context': 'https://schema.org', '@type': 'Article', headline: L(p.title, locale), datePublished: p.date, image: `/images/${p.img}-1200.webp`, author: { '@type': 'Person', name: p.author }, publisher: { '@type': 'Organization', name: brand.name } } : null;
  return (
    <>
      <PostView slug={slug} />
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />}
    </>
  );
}
