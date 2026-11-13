import { prisma } from './db.js';
import { env } from './env.js';

const LOCALES = ['en', 'fr', 'ar'] as const;
const STATIC_PAGES = ['', '/menu', '/lunch', '/club', '/beans', '/cuppings', '/book', '/story', '/visit', '/gift-cards', '/journal', '/faq',
  '/legal/privacy', '/legal/terms', '/legal/sale', '/legal/cookies', '/legal/allergens', '/legal/accessibility', '/legal/notice', '/legal/choices'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function buildSitemap() {
  const [beans, cuppings, posts] = await Promise.all([
    prisma.bean.findMany({ where: { active: true }, select: { slug: true } }),
    prisma.cupping.findMany({ where: { active: true, startsAt: { gte: new Date() } }, select: { slug: true, startsAt: true } }),
    prisma.post.findMany({ where: { published: true }, select: { slug: true, publishedAt: true } }),
  ]);
  const paths: Array<{ p: string; lastmod?: Date; prio: string }> = [
    ...STATIC_PAGES.map((p) => ({ p, prio: p === '' ? '1.0' : p.startsWith('/legal') ? '0.2' : '0.7' })),
    ...beans.map((b) => ({ p: `/beans/${b.slug}`, prio: '0.6' })),
    ...cuppings.map((c) => ({ p: `/cuppings/${c.slug}`, prio: '0.6', lastmod: c.startsAt })),
    ...posts.map((x) => ({ p: `/journal/${x.slug}`, prio: '0.6', lastmod: x.publishedAt })),
  ];
  const url = (loc: string, p: string) => `${env.siteOrigin}/${loc}${p}/`;
  const body = paths.flatMap(({ p, lastmod, prio }) => LOCALES.map((l) => `  <url>
    <loc>${esc(url(l, p))}</loc>${lastmod ? `\n    <lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}
    <priority>${prio}</priority>
${LOCALES.map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${esc(url(a, p))}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(url('en', p))}"/>
  </url>`)).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

export function buildRobots() {
  return ['User-agent: *', 'Allow: /', 'Disallow: /admin/', 'Disallow: /api/', 'Disallow: /*/checkout/', 'Disallow: /*/order/', '', `Sitemap: ${env.siteOrigin}/sitemap.xml`, ''].join('\n');
}
