import { describe, it, expect } from 'vitest';
import { COPY, SUPPORTED_LANGS } from '../i18n';
import { INNER_COPY } from '../i18n/pages';
import { LOCAL_SERVICE_LIST } from './local-services';
import { buildLocalBusinessNode, buildProductOfferNode, BUSINESS_NAP } from './schema';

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
    expect(prod.offers.priceCurrency).toBe('INR');
  });
});
