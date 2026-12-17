import { SEO_PAGES, SITE } from '../data/site';

const LASTMOD = '2026-12-17';

export function GET() {
  const siteUrl = SITE.domain;

  const homeAlternates = `    <xhtml:link rel="alternate" hreflang="en-IN" href="${siteUrl}/" />
    <xhtml:link rel="alternate" hreflang="gu-IN" href="${siteUrl}/gu" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}/" />`;

  const entries: string[] = [
    `  <url>
    <loc>${siteUrl}/</loc>
${homeAlternates}
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>`,
    `  <url>
    <loc>${siteUrl}/gu</loc>
${homeAlternates}
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>`,
  ];

  for (const page of SEO_PAGES) {
    const enPath = `/${page.slug}`;
    if (page.localized) {
      const guPath = `/gu/${page.slug}`;
      const alts = `    <xhtml:link rel="alternate" hreflang="en-IN" href="${siteUrl}${enPath}" />
    <xhtml:link rel="alternate" hreflang="gu-IN" href="${siteUrl}${guPath}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}${enPath}" />`;
      entries.push(
        `  <url>
    <loc>${siteUrl}${enPath}</loc>
${alts}
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`,
        `  <url>
    <loc>${siteUrl}${guPath}</loc>
${alts}
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
      );
    } else {
      entries.push(
        `  <url>
    <loc>${siteUrl}${enPath}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
