import type { MetadataRoute } from 'next';
import { brand } from '@/data/config';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin/', '/api/', '/*/checkout/', '/*/order/'] }],
    sitemap: `${brand.siteUrl}/sitemap.xml`,
  };
}
