import type { NextConfig } from 'next';
import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { oldBlogSlugs, oldSitePages } from '@vsmedu/contracts/old-site-links';

// The web workspace runs from apps/web; share the root environment file used
// by the API and admin while preserving variables supplied by the process.
loadEnv({ path: resolve(process.cwd(), '../../.env') });

// Next's dev runtime needs eval (source maps) and a websocket for HMR; production stays strict.
const isDev = process.env.NODE_ENV !== 'production';
const portArgIndex = process.argv.findIndex((argument) => argument === '-p' || argument === '--port');
const devPort = portArgIndex >= 0 ? process.argv[portArgIndex + 1] : process.env.PORT ?? '3000';
// Analytics hosts used by the SEO Studio tracking codes (GA4, Tag Manager, Meta Pixel, Clarity).
const trackingScriptHosts = 'https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://www.clarity.ms https://*.clarity.ms';
const scriptSrc = `script-src 'self' 'unsafe-inline' ${trackingScriptHosts}${isDev ? " 'unsafe-eval'" : ''}`;
const apiBase = process.env.API_BASE_URL ?? 'http://localhost:4000';
// Keep browser-side public API calls allowed in deployments where the API uses a
// different host from the website. The old localhost-only source silently blocked
// CMS-backed client requests behind CSP outside local development.
const apiOrigins = [...new Set([apiBase, process.env.NEXT_PUBLIC_API_BASE_URL ?? apiBase].map((url) => new URL(url).origin))];
const connectSrc = `connect-src 'self' ${apiOrigins.join(' ')} https:${isDev ? ' ws:' : ''}`;

const config: NextConfig = {
  // Isolate each dev server by port so parallel local instances cannot delete each other's route output.
  distDir: isDev ? `.next-dev-${devPort}` : '.next',
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@vsmedu/contracts'],
  async redirects() {
    // The Full-time / Visiting faculty pages were merged back into /faculty/.
    const faculty = ['full-time-faculty', 'visiting-faculty'].map((slug) => ({ source: `/faculty/${slug}`, destination: '/faculty/', permanent: true }));
    // Addresses of the old WordPress site, still used by search engines and bookmarks.
    const movedPages = Object.entries(oldSitePages).map(([source, destination]) => ({ source, destination, permanent: true }));
    const blogPosts = oldBlogSlugs.map((slug) => ({ source: `/${slug}`, destination: `/blogs/${slug}/`, permanent: true }));
    return [...faculty, ...movedPages, ...blogPosts];
  },
  async rewrites() {
    return [
      { source: '/api/v1/public/:path*', destination: `${apiBase}/api/v1/public/:path*` },
      { source: '/cms-media/:path*', destination: `${apiBase}/cms-media/:path*` },
      { source: '/robots.txt', destination: `${apiBase}/api/v1/public/seo/robots.txt` },
      { source: '/sitemap.xml', destination: `${apiBase}/api/v1/public/seo/sitemap.xml` },
      { source: '/blog-sitemap.xml', destination: `${apiBase}/api/v1/public/seo/blog-sitemap.xml` },
      { source: '/gallery-sitemap.xml', destination: `${apiBase}/api/v1/public/seo/gallery-sitemap.xml` },
    ];
  },
  images: {
    formats: ['image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      { protocol: 'https', hostname: 'vsmedu.com', pathname: '/wp-content/uploads/**' },
      // Thumbnails for YouTube videos added in the CMS (see lib/video-url.ts).
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' },
      { protocol: 'https', hostname: 'img.youtube.com', pathname: '/vi/**' },
    ],
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; media-src 'self' https://vsmedu.com https://youtube.com https://www.youtube.com; frame-src https://www.google.com https://www.googletagmanager.com https://www.youtube.com https://www.youtube-nocookie.com; ${connectSrc}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'` },
    ] }, {
      // Public site images may be read cross-origin so the CMS image cropper can re-edit them.
      source: '/images/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
    }];
  },
};
export default config;
