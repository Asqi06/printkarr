import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { COPY, getHreflangAlternates, SUPPORTED_LANGS } from '../i18n';
import { INNER_COPY } from '../i18n/pages';
import { LOCAL_SERVICE_LIST } from './local-services';
import { NATIONAL_SERVICE_LIST } from './national-services';
import { buildLocalBusinessNode, buildOrganizationNode, buildProductOfferNode, BUSINESS_NAP } from './schema';

function renderedTitleLength(title: string): number {
  return title.includes('PrintKarr') ? title.length : title.length + ' | PrintKarr'.length;
}

describe('SEO title & local service metadata invariants', () => {
  it('keeps home and inner page titles within 60 chars across all languages', () => {
    for (const lang of SUPPORTED_LANGS) {
      const homeLen = renderedTitleLength(COPY[lang].home.metaTitle);
      expect(homeLen, `home (${lang}): ${COPY[lang].home.metaTitle}`).toBeLessThanOrEqual(60);

      for (const [key, page] of Object.entries(INNER_COPY[lang])) {
        const len = renderedTitleLength(page.metaTitle);
        expect(len, `${lang}.${key}: ${page.metaTitle}`).toBeLessThanOrEqual(60);
        expect(page.metaDesc.length, `${lang}.${key} metaDesc`).toBeGreaterThanOrEqual(60);
      }
    }
  });

  it('keeps all local service pages valid and within title/description bounds', () => {
    for (const service of LOCAL_SERVICE_LIST) {
      expect(renderedTitleLength(service.metaTitle), service.slug).toBeLessThanOrEqual(60);
      expect(service.metaDesc.length, `${service.slug} metaDesc`).toBeLessThanOrEqual(165);
      expect(service.faqs.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('emits unified LocalBusiness NAP and Product schema with required Rich Result fields', () => {
    const biz = buildLocalBusinessNode();
    expect(biz['@id']).toBe('https://printkarr.in/#localbusiness');
    expect(biz.address.postalCode).toBe(BUSINESS_NAP.postalCode);
    expect(biz.geo.latitude).toBe(BUSINESS_NAP.lat);

    const prod = buildProductOfferNode({
      name: 'Test Service',
      description: 'Test Desc',
      sku: 'PK-TEST',
      url: 'https://printkarr.in/printing-in-vapi',
      lowPrice: '1.50',
      highPrice: '6.00',
      offerCount: '3',
    });
    expect(prod.image).toBe(BUSINESS_NAP.heroImage);
    expect(BUSINESS_NAP.heroImage.endsWith('.webp')).toBe(true);
    expect(prod.offers.priceCurrency).toBe('INR');
  });

  it('omits AggregateRating from LocalBusiness and aligns 24x7 online hours', () => {
    const biz = buildLocalBusinessNode() as Record<string, any>;
    expect('aggregateRating' in biz).toBe(false);
    expect(biz.openingHoursSpecification[0].opens).toBe('00:00');
    expect(biz.openingHoursSpecification[0].closes).toBe('23:59');
  });

  it('keeps hreflang strictly ISO 639-1 + ISO 3166-1 and excludes noindex /gu and utility routes', () => {
    const homeAlts = getHreflangAlternates('/', 'https://printkarr.in');
    expect(homeAlts.map((a) => a.hreflang)).toEqual(['en-IN', 'x-default']);
    expect(getHreflangAlternates('/order', 'https://printkarr.in')).toEqual([]);
    expect(getHreflangAlternates('/track', 'https://printkarr.in')).toEqual([]);
    const sitemapSrc = readFileSync(resolve(process.cwd(), 'src/pages/sitemap.xml.js'), 'utf8');
    expect(sitemapSrc).not.toContain('hreflang="gu-IN"');
  });

  it('protects private paths across AI crawlers in robots.txt and avoids blocking /order noindex', () => {
    const robots = readFileSync(resolve(process.cwd(), 'public/robots.txt'), 'utf8');
    expect(robots).not.toContain('Disallow: /order$');
    expect(robots).not.toContain('Disallow: /track$');
    const aiSection = robots.split('User-agent: OAI-SearchBot')[1] || '';
    expect(aiSection).toContain('Disallow: /admin/');
    expect(aiSection).toContain('Disallow: /api/');
    expect(robots).toContain('User-agent: DuckDuckBot');
    expect(robots).toContain('User-agent: Yandex');
    expect(robots).toContain('Sitemap: https://printkarr.in/rss.xml');
  });

  it('publishes complete A-to-Z AI knowledge files, IndexNow key, and OfferCatalog schema', () => {
    const biz = buildLocalBusinessNode() as Record<string, any>;
    expect(biz.hasOfferCatalog?.itemListElement?.length).toBeGreaterThanOrEqual(7);

    const llms = readFileSync(resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    const llmsFull = readFileSync(resolve(process.cwd(), 'public/llms-full.txt'), 'utf8');
    const indexNowKey = readFileSync(resolve(process.cwd(), 'public/pk94indexnow2026vapi.txt'), 'utf8').trim();

    expect(llms).toContain('Doorstep Delivery');
    expect(llms).toContain('walk-in pickup closed');
    expect(llms).not.toContain('Same-Day Delivery');
    const localSrc = readFileSync(resolve(process.cwd(), 'src/lib/seo/local-services.ts'), 'utf8');
    expect(localSrc).not.toMatch(/₹0\s+(?:Chala\s+|hub\s+|self-)?pickup/i);
    expect(localSrc).not.toMatch(/Same-Day\s+Delivery/i);
    const localView = readFileSync(resolve(process.cwd(), 'src/components/pages/LocalServiceView.astro'), 'utf8');
    expect(localView).not.toContain('buildProductOfferNode');
    const nationalView = readFileSync(resolve(process.cwd(), 'src/components/pages/NationalServiceView.astro'), 'utf8');
    expect(nationalView).not.toContain('buildProductOfferNode');
    for (const rel of ['src/components/pages/VapiView.astro', 'src/components/pages/DamanView.astro', 'src/components/pages/PricesView.astro']) {
      expect(readFileSync(resolve(process.cwd(), rel), 'utf8')).not.toContain('buildProductOfferNode');
    }
    expect(readFileSync(resolve(process.cwd(), 'src/components/marketing/ClosingCta.astro'), 'utf8')).not.toContain('Hub Pickup');
    expect(llms).toContain('/pricing.md');
    expect(llms).toContain('/photo-printing-vapi');
    expect(llms).toContain('/custom-stickers-vapi');
    expect(llms).toContain('/certificate-card-printing-vapi');
    expect(llms).not.toContain('https://printkarr.in/hinglish');
    expect(llmsFull).toContain('21 × 29.7 cm');
    expect(indexNowKey).toBe('pk94indexnow2026vapi');
  });

  it('keeps Pan-India commercial pages valid, linked in sitemap/llms/IndexNow, without diluting Vapi LocalBusiness', () => {
    expect(NATIONAL_SERVICE_LIST.length).toBeGreaterThanOrEqual(4);
    const sitemapSrc = readFileSync(resolve(process.cwd(), 'src/pages/sitemap.xml.js'), 'utf8');
    const llms = readFileSync(resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    const llmsFull = readFileSync(resolve(process.cwd(), 'public/llms-full.txt'), 'utf8');
    const indexNow = readFileSync(resolve(process.cwd(), 'scripts/ping-indexnow.mjs'), 'utf8');

    for (const service of NATIONAL_SERVICE_LIST) {
      expect(renderedTitleLength(service.metaTitle), service.slug).toBeLessThanOrEqual(60);
      expect(service.metaDesc.length, `${service.slug} metaDesc`).toBeGreaterThanOrEqual(110);
      expect(service.metaDesc.length, `${service.slug} metaDesc`).toBeLessThanOrEqual(165);
      expect(service.faqs.length, `${service.slug} faqs`).toBeGreaterThanOrEqual(4);
      expect(service.directAnswer.length, `${service.slug} directAnswer`).toBeGreaterThanOrEqual(80);
      expect(sitemapSrc).toContain(`'/${service.slug}'`);
      expect(llms).toContain(`/${service.slug}`);
      expect(llmsFull).toContain(`/${service.slug}`);
      expect(indexNow).toContain(`'/${service.slug}'`);
    }

    const org = buildOrganizationNode();
    expect(org.contactPoint.areaServed).toContain('India');
    expect(org.contactPoint.areaServed).toContain('Vapi');

    const biz = buildLocalBusinessNode();
    expect(biz.address.addressLocality).toBe('Vapi');
    expect(biz.address.postalCode).toBe('396191');
    expect(biz.hasMap).toBe('https://maps.google.com/?cid=17968441840201713949');
    expect(biz.sameAs).toContain(BUSINESS_NAP.gbpReviewUrl);
    expect(org.sameAs).toContain(BUSINESS_NAP.mapUrl);
    expect(sitemapSrc).toContain("'/blogs/admit-card-printing-checklist'");
  });

  it('keeps the standalone Admit Card checklist guide live, returns 410 on trending-decor, and aligns delivery schema', () => {
    const mw = readFileSync(resolve(process.cwd(), 'src/middleware/index.ts'), 'utf8');
    expect(mw).not.toContain("'/blogs/admit-card-printing-checklist': '/admit-card-printing'");
    expect(mw).toContain("GONE_PATHS = new Set(['/collections/trending-decor'])");
    expect(mw).toContain("status: 410");
    expect(mw).toContain("pathname.endsWith('/')");

    const biz = buildLocalBusinessNode() as Record<string, any>;
    const deliveryOffer = biz.hasOfferCatalog.itemListElement.find((o: any) =>
      String(o?.itemOffered?.name || '').includes('FREE above')
    );
    expect(deliveryOffer?.itemOffered?.name).toContain('₹20 base');
    expect(deliveryOffer?.itemOffered?.name).toContain('₹149');
    expect(deliveryOffer?.itemOffered?.name).not.toContain('pickup');
  });
});
