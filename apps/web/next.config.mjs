import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

// A production build must never ship the example domain, phone or WhatsApp number (they end up in canonical links,
// structured data and the WhatsApp buttons). Set them in apps/web/.env.production, or build with ALLOW_PLACEHOLDER_BUILD=1 for a demo.
if (process.argv.includes('build') && !process.env.ALLOW_PLACEHOLDER_BUILD) {
  const problems = [];
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  if (!/^https:\/\//.test(site) || /example\.|localhost/.test(site)) problems.push('NEXT_PUBLIC_SITE_URL must be the real https address, for example https://www.your-cafe.com');
  if (!/^\d{8,15}$/.test(process.env.NEXT_PUBLIC_WHATSAPP ?? '') || /^2126{1}0{8,}$/.test(process.env.NEXT_PUBLIC_WHATSAPP ?? '')) problems.push('NEXT_PUBLIC_WHATSAPP must be digits only with the country code, for example 212612345678');
  if (!process.env.NEXT_PUBLIC_PHONE) problems.push('NEXT_PUBLIC_PHONE is missing');
  if (!process.env.NEXT_PUBLIC_EMAIL || /example\./.test(process.env.NEXT_PUBLIC_EMAIL)) problems.push('NEXT_PUBLIC_EMAIL must be the real contact address');
  if (problems.length) throw new Error('Cannot build with placeholder business details:\n - ' + problems.join('\n - ') + '\nSee apps/web/.env.example.');
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',          // fully static site (step 1: no backend)
  trailingSlash: true,
  images: { unoptimized: true }, // images are already responsive WebP (scripts/optimize-images.mjs)
  reactStrictMode: true,
  poweredByHeader: false,
  compiler: { removeConsole: { exclude: ['error', 'warn'] } },
  experimental: { globalNotFound: true },
  outputFileTracingRoot: path.join(root, '../..'),
  webpack(config) {
    config.resolve.alias['@'] = path.join(root, 'src');
    return config;
  },
};
export default nextConfig;
