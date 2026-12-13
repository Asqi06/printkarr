import { describe, expect, it } from 'vitest';
import {
  classifyAcquisition,
  inferIntentTopic,
  sanitizeClickLabel,
  stageFromEvent,
} from './analytics';

describe('Funnel & attribution engine', () => {
  it('classifies AI search engines accurately', () => {
    const gpt = classifyAcquisition({
      referrer: 'https://chatgpt.com/',
      landingPage: '/printing-in-vapi',
    });
    expect(gpt.channel).toBe('AI Search');
    expect(gpt.sourceName).toBe('ChatGPT');
    expect(gpt.intentTopic).toBe('Local SEO · Printing in Vapi & GIDC');

    const pplx = classifyAcquisition({
      referrer: 'https://www.perplexity.ai/search/best-printout-vapi?q=printout+delivery+in+vapi',
      landingPage: '/order',
    });
    expect(pplx.channel).toBe('AI Search');
    expect(pplx.sourceName).toBe('Perplexity');
    expect(pplx.keyword).toBe('printout delivery in vapi');

    const gemini = classifyAcquisition({
      referrer: 'https://gemini.google.com/',
      landingPage: '/admit-card-printing',
    });
    expect(gemini.channel).toBe('AI Search');
    expect(gemini.sourceName).toBe('Google Gemini');
  });

  it('classifies Google Search, Google Ads, GBP Maps, and WhatsApp cleanly', () => {
    const organic = classifyAcquisition({
      referrer: 'https://www.google.co.in/',
      landingPage: '/printing-prices',
    });
    expect(organic.channel).toBe('Google Search');
    expect(organic.sourceName).toBe('Google Organic');

    const gbp = classifyAcquisition({
      landingUrl: 'https://printkarr.in/?utm_source=gbp&utm_medium=maps&utm_term=xerox+near+chala',
      landingPage: '/',
    });
    expect(gbp.channel).toBe('Google Maps / GBP');
    expect(gbp.keyword).toBe('xerox near chala');

    const wa = classifyAcquisition({
      referrer: 'https://l.whatsapp.com/',
      landingPage: '/gu/order',
    });
    expect(wa.channel).toBe('WhatsApp');
    expect(inferIntentTopic('/gu/order')).toBe('Direct Online Print Upload');
  });

  it('maps funnel events and pages to ordered stages and sanitizes click labels', () => {
    expect(stageFromEvent('page_view', '/')).toBe(1);
    expect(stageFromEvent('cta_click', '/')).toBe(2);
    expect(stageFromEvent('chat_open', '/')).toBe(2);
    expect(stageFromEvent('page_view', '/order')).toBe(3);
    expect(stageFromEvent('file_selected', '/order')).toBe(4);
    expect(stageFromEvent('page_view', '/order/options')).toBe(5);
    expect(stageFromEvent('checkout_started', '/order/options')).toBe(6);
    expect(stageFromEvent('order_completed', '/order/success')).toBe(7);

    expect(sanitizeClickLabel('  Upload   <script>PDF</script> Now  ')).toBe('Upload scriptPDF/script Now');
  });
});
