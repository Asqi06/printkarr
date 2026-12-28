import { CATALOG_PRODUCTS } from '../lib/catalog';

export const prerender = false;

const BASE_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/printing-prices', priority: '0.9', changefreq: 'weekly' },
  { path: '/how-it-works', priority: '0.8', changefreq: 'monthly' },
  { path: '/printing-in-vapi', priority: '0.95', changefreq: 'weekly' },
  { path: '/printing-in-daman', priority: '0.95', changefreq: 'weekly' },
  { path: '/admit-card-printing', priority: '0.9', changefreq: 'weekly' },
  { path: '/custom-printing-vapi', priority: '0.8', changefreq: 'weekly' },
  { path: '/for-shops', priority: '0.7', changefreq: 'weekly' },
  { path: '/faq', priority: '0.7', changefreq: 'monthly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
];

const LEGAL_ROUTES = [
  { path: '/shipping-policy', priority: '0.5', changefreq: 'monthly' },
  { path: '/refund-policy', priority: '0.5', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.4', changefreq: 'yearly' },
  { path: '/terms', priority: '0.4', changefreq: 'yearly' },
];

const LOCAL_SERVICE_ROUTES = [
  { path: '/packs', priority: '0.85', changefreq: 'weekly' },
  { path: '/blogs/admit-card-printing-checklist', priority: '0.85', changefreq: 'weekly' },
  { path: '/business-printing-india', priority: '0.75', changefreq: 'weekly' },
  { path: '/brochure-printing-india', priority: '0.75', changefreq: 'weekly' },
  { path: '/custom-sticker-printing-india', priority: '0.75', changefreq: 'weekly' },
  { path: '/online-bulk-printing-india', priority: '0.75', changefreq: 'weekly' },
  { path: '/refer-and-earn', priority: '0.8', changefreq: 'weekly' },
  { path: '/printing-services-vapi', priority: '0.85', changefreq: 'weekly' },
  { path: '/spiral-binding-vapi', priority: '0.85', changefreq: 'weekly' },
  { path: '/photo-printing-vapi', priority: '0.85', changefreq: 'weekly' },
  { path: '/custom-stickers-vapi', priority: '0.85', changefreq: 'weekly' },
  { path: '/certificate-card-printing-vapi', priority: '0.85', changefreq: 'weekly' },
];

const SITEMAP_LASTMOD = '2026-12-28';

const PACK_PRODUCT_ROUTES = CATALOG_PRODUCTS.map((p) => ({
  path: `/packs/${p.slug}`,
  priority: '0.8',
  changefreq: 'weekly',
}));

export async function GET() {
  const siteUrl = (import.meta.env.PUBLIC_SITE_URL || 'https://printkarr.in').replace(/\/$/, '');

  const localizedEntries = BASE_ROUTES.flatMap((r) => {
    const enPath = r.path;
    const guPath = r.path === '/' ? '/gu' : `/gu${r.path}`;

    const alternates = `    <xhtml:link rel="alternate" hreflang="en-IN" href="${siteUrl}${enPath}" />
    <xhtml:link rel="alternate" hreflang="gu-IN" href="${siteUrl}${guPath}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}${enPath}" />`;

    return [enPath, guPath].map(
      (locPath) => `  <url>
    <loc>${siteUrl}${locPath}</loc>
${alternates}
    <lastmod>${SITEMAP_LASTMOD}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
    );
  });

  const singleLocaleEntries = [...LOCAL_SERVICE_ROUTES, ...PACK_PRODUCT_ROUTES, ...LEGAL_ROUTES].map(
    (r) => `  <url>
    <loc>${siteUrl}${r.path}</loc>
    <lastmod>${SITEMAP_LASTMOD}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...localizedEntries, ...singleLocaleEntries].join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
