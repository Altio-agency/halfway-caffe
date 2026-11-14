import type { MetadataRoute } from 'next';
import { brand } from '@/data/config';
import { locales } from '@/i18n';
import { beans } from '@/data/beans';
import { cuppings } from '@/data/cuppings';
import { posts } from '@/data/content';
import { legalDocs } from '@/data/legal';

export const dynamic = 'force-static';

const PAGES = ['', '/menu', '/lunch', '/club', '/beans', '/cuppings', '/book', '/story', '/visit', '/gift-cards', '/journal', '/faq'];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...PAGES.map((p) => ({ p, priority: p === '' ? 1 : 0.7 })),
    ...beans.map((b) => ({ p: `/beans/${b.id}`, priority: 0.6 })),
    ...cuppings.map((c) => ({ p: `/cuppings/${c.id}`, priority: 0.6 })),
    ...posts.map((x) => ({ p: `/journal/${x.id}`, priority: 0.6 })),
    ...legalDocs.map((d) => ({ p: `/legal/${d.slug}`, priority: 0.2 })),
  ];
  const url = (l: string, p: string) => `${brand.siteUrl}/${l}${p}/`;
  return paths.flatMap(({ p, priority }) => locales.map((l) => ({
    url: url(l, p),
    priority,
    alternates: { languages: { ...Object.fromEntries(locales.map((x) => [x, url(x, p)])), 'x-default': url('en', p) } },
  })));
}
