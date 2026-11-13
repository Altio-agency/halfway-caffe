import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',          // fully static site (step 1: no backend)
  trailingSlash: true,
  images: { unoptimized: true }, // images are already responsive WebP (scripts/optimize-images.mjs)
  reactStrictMode: true,
  experimental: { globalNotFound: true },
  outputFileTracingRoot: path.join(root, '../..'),
  webpack(config) {
    config.resolve.alias['@'] = path.join(root, 'src');
    return config;
  },
};
export default nextConfig;
