export const prerender = false;

const PUBLIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/printing-prices', priority: '0.9', changefreq: 'weekly' },
  { path: '/how-it-works', priority: '0.8', changefreq: 'monthly' },
  { path: '/printing-in-vapi', priority: '0.9', changefreq: 'weekly' },
  { path: '/printing-in-daman', priority: '0.9', changefreq: 'weekly' },
  { path: '/admit-card-printing', priority: '0.9', changefreq: 'weekly' },
  { path: '/custom-printing-vapi', priority: '0.8', changefreq: 'weekly' },
  { path: '/faq', priority: '0.7', changefreq: 'monthly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
  { path: '/shipping-policy', priority: '0.5', changefreq: 'monthly' },
  { path: '/refund-policy', priority: '0.5', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.4', changefreq: 'yearly' },
  { path: '/terms', priority: '0.4', changefreq: 'yearly' },
];

export async function GET() {
  const siteUrl = (import.meta.env.PUBLIC_SITE_URL || 'https://printkarr.in').replace(/\/$/, '');
  const lastmod = new Date().toISOString().slice(0, 10);

  const urls = PUBLIC_ROUTES.map(
    (r) => `  <url>
    <loc>${siteUrl}${r.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
