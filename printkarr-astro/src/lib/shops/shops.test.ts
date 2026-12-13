import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  buildAgentOrderPayload,
  calculateShopQuote,
  createPartnerSessionToken,
  getPartnerFromRequest,
  getShopEntitlements,
  isAgentOnline,
  isValidShopSlug,
  normalizeShopSlug,
  sha256Hex,
} from './index';
import {
  buildIdCardPdf,
  buildPassportSheetPdf,
  countPdfPages,
  extractPdfPageRange,
  formatPageList,
  mergeFilesToPdf,
  parsePageRange,
  resolveMixedPagePlan,
  splitPdfByPages,
} from '../pdf';
import type { Order } from '../db';

describe('multi-shop SaaS helpers', () => {
  it('normalizes and validates shop slugs strictly', () => {
    expect(normalizeShopSlug('  Sharma Xerox!!  ')).toBe('sharma-xerox');
    expect(isValidShopSlug('pilot')).toBe(true);
    expect(isValidShopSlug('sharma-xerox-1')).toBe(true);
    expect(isValidShopSlug('a')).toBe(false);
    expect(isValidShopSlug('-bad-')).toBe(false);
  });

  it('computes authoritative integer-paise quotes with duplex discount and binding', () => {
    const shop = { bw_price: 2, color_price: 5, duplex_discount: 0.5 };
    const bwSingle = calculateShopQuote({ pages: 10, copies: 2, printType: 'bw', sides: 'single', binding: 'staple', shop });
    expect(bwSingle.perPageRate).toBe(2);
    expect(bwSingle.printSubtotal).toBe(40);
    expect(bwSingle.bindingFee).toBe(10);
    expect(bwSingle.total).toBe(50);

    const colorDouble = calculateShopQuote({ pages: 4, copies: 1, printType: 'color', sides: 'double', binding: 'spiral', shop });
    expect(colorDouble.perPageRate).toBe(4.5);
    expect(colorDouble.printSubtotal).toBe(18);
    expect(colorDouble.bindingFee).toBe(30);
    expect(colorDouble.total).toBe(48);
  });

  it('hashes agent tokens deterministically and detects online heartbeat window', async () => {
    const h1 = await sha256Hex('pka_test_secret_123456');
    const h2 = await sha256Hex('pka_test_secret_123456');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);

    const now = Date.now();
    expect(isAgentOnline(new Date(now - 5_000).toISOString(), now)).toBe(true);
    expect(isAgentOnline(new Date(now - 35_000).toISOString(), now)).toBe(false);
    expect(isAgentOnline(null, now)).toBe(false);
  });

  it('round-trips partner JWT session cookies safely', async () => {
    const env = { SESSION_SECRET: 'test-session-secret-with-at-least-32-chars' };
    const token = await createPartnerSessionToken(
      { shopId: 'SHP-PILOT', slug: 'pilot', name: 'PrintKarr Pilot Desk' },
      env
    );
    const req = new Request('https://printkarr.in/api/partner/orders', {
      headers: { cookie: `pk_partner=${encodeURIComponent(token)}` },
    });
    const parsed = await getPartnerFromRequest(req, env);
    expect(parsed).toEqual({ shopId: 'SHP-PILOT', slug: 'pilot', name: 'PrintKarr Pilot Desk' });

    const tampered = new Request('https://printkarr.in/api/partner/orders', {
      headers: { cookie: `pk_partner=${encodeURIComponent(token + 'x')}` },
    });
    expect(await getPartnerFromRequest(tampered, env)).toBeNull();
  });

  it('builds print-agent.mjs compatible camelCase order payloads', () => {
    const order = {
      id: 'PK-1234ABCD',
      document: 'notes.pdf',
      file_ext: 'pdf',
      pages: 12,
      copies: 2,
      print_type: 'bw',
      sides: 'double',
      bw_pages: 24,
      color_pages: 0,
      paper_gsm: '75gsm',
      delivery_mode: 'pickup',
      token_number: 'T-05',
    } as Order;

    const payload = buildAgentOrderPayload(order, { name: 'Pilot Desk', slug: 'pilot' });
    expect(payload).toMatchObject({
      id: 'PK-1234ABCD',
      document: 'notes.pdf',
      fileExt: 'pdf',
      pages: 12,
      filePages: 12,
      copies: 2,
      printType: 'bw',
      sides: 'double',
      paper: 'A4',
      splitMixed: false,
      skipCover: true,
      tokenNumber: 'T-05',
      shopName: 'Pilot Desk',
    });

    const deliveryPayload = buildAgentOrderPayload({ ...order, delivery_mode: 'address' }, { name: 'Pilot Desk', slug: 'pilot' });
    expect(deliveryPayload.skipCover).toBe(false);
  });

  it('counts pages accurately in compressed /ObjStm PDFs', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.addPage();
    const compressedBytes = await doc.save({ useObjectStreams: true });
    expect(await countPdfPages(compressedBytes)).toBe(2);
  });

  it('calculates counter upsells, urgent priority, ID card and passport sheet quotes', () => {
    const shop = {
      bw_price: 2,
      color_price: 5,
      duplex_discount: 0,
      id_card_price: 15,
      passport_sheet_price: 40,
      addons: [
        { id: 'folder', label: 'Clear Folder', price: 15, enabled: true },
        { id: 'urgent', label: 'Urgent Print', price: 10, enabled: true, priority: true },
        { id: 'disabled', label: 'Hidden', price: 99, enabled: false },
      ],
    };

    const docQuote = calculateShopQuote({
      pages: 3,
      copies: 1,
      printType: 'bw',
      sides: 'single',
      binding: 'none',
      selectedAddonIds: ['folder', 'urgent', 'disabled', 'spoofed'],
      shop,
    });
    expect(docQuote.addonsFee).toBe(25);
    expect(docQuote.isUrgent).toBe(true);
    expect(docQuote.selectedAddons.map((a) => a.id)).toEqual(['folder', 'urgent']);
    expect(docQuote.total).toBe(31);

    const idQuote = calculateShopQuote({
      pages: 1,
      copies: 2,
      printType: 'color',
      sides: 'single',
      binding: 'none',
      jobMode: 'id_card',
      selectedAddonIds: ['folder'],
      shop,
    });
    expect(idQuote.total).toBe(45);

    const passQuote = calculateShopQuote({
      pages: 1,
      copies: 1,
      printType: 'color',
      sides: 'single',
      binding: 'none',
      jobMode: 'passport',
      passportCount: 8,
      shop,
    });
    expect(passQuote.total).toBe(40);

    const passQuote4 = calculateShopQuote({
      pages: 1,
      copies: 1,
      printType: 'color',
      sides: 'single',
      binding: 'none',
      jobMode: 'passport',
      passportCount: 4,
      shop,
    });
    expect(passQuote4.total).toBe(20);

    const passQuote20 = calculateShopQuote({
      pages: 1,
      copies: 1,
      printType: 'color',
      sides: 'single',
      binding: 'none',
      jobMode: 'passport',
      passportCount: 20,
      shop,
    });
    expect(passQuote20.total).toBe(100);

    const glossyQuote = calculateShopQuote({
      pages: 3,
      copies: 2,
      printType: 'color',
      sides: 'single',
      paperGsm: 'glossy',
      binding: 'none',
      jobMode: 'document',
      shop,
    });
    expect(glossyQuote.perPageRate).toBe(17);
    expect(glossyQuote.total).toBe(102);
  });

  it('extracts PDF page ranges, merges multi-file uploads, and builds ID/Passport PDFs', async () => {
    // 5-page source PDF
    const src = await PDFDocument.create();
    for (let i = 0; i < 5; i++) src.addPage();
    const srcBytes = await src.save();

    expect(parsePageRange('1-2, 5', 5)).toEqual([1, 2, 5]);
    const sliced = await extractPdfPageRange(srcBytes, '1-2, 5');
    expect(sliced.pages).toBe(3);
    expect(await countPdfPages(sliced.bytes)).toBe(3);

    // Valid 1x1 PNG bytes
    const tinyPng = Uint8Array.from(
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64'
      )
    );

    const merged = await mergeFilesToPdf([
      { bytes: sliced.bytes, mime: 'application/pdf', name: 'a.pdf' },
      { bytes: tinyPng, mime: 'image/png', name: 'b.png' },
    ]);
    expect(merged.pages).toBe(4);
    expect(await countPdfPages(merged.bytes)).toBe(4);

    const idPdf = await buildIdCardPdf(
      { bytes: tinyPng, mime: 'image/png' },
      { bytes: tinyPng, mime: 'image/png' }
    );
    expect(idPdf.pages).toBe(1);
    expect(await countPdfPages(idPdf.bytes)).toBe(1);

    const passportPdf = await buildPassportSheetPdf({ bytes: tinyPng, mime: 'image/png' }, 20);
    expect(passportPdf.pages).toBe(1);
    expect(await countPdfPages(passportPdf.bytes)).toBe(1);
  });

  it('plans and splits mixed Colour + B&W PDFs without overlap', async () => {
    expect(formatPageList([1, 2, 3, 5, 7, 8])).toBe('1-3, 5, 7-8');

    const plan = resolveMixedPagePlan({
      totalPages: 6,
      printType: 'mixed',
      colorRange: '1, 6',
      bwRange: '2-5',
    });
    expect(plan.effectivePrintType).toBe('mixed');
    expect(plan.colorPages).toEqual([1, 6]);
    expect(plan.bwPages).toEqual([2, 3, 4, 5]);
    expect(plan.isSubset).toBe(false);

    // Auto-complement when only colorRange is given
    const autoComplement = resolveMixedPagePlan({
      totalPages: 5,
      printType: 'mixed',
      colorRange: '1, 4',
    });
    expect(autoComplement.colorPages).toEqual([1, 4]);
    expect(autoComplement.bwPages).toEqual([2, 3, 5]);

    // Rejects overlapping Colour & B&W pages
    expect(() =>
      resolveMixedPagePlan({ totalPages: 5, printType: 'mixed', colorRange: '1-3', bwRange: '3-5' })
    ).toThrow(/cannot be in both/i);

    // Real PDF split into 2 separate documents
    const src = await PDFDocument.create();
    for (let i = 0; i < 6; i++) src.addPage();
    const srcBytes = await src.save();
    const colorDoc = await splitPdfByPages(srcBytes, plan.colorPages);
    const bwDoc = await splitPdfByPages(srcBytes, plan.bwPages);
    expect(colorDoc.pages).toBe(2);
    expect(bwDoc.pages).toBe(4);
    expect(await countPdfPages(colorDoc.bytes)).toBe(2);
    expect(await countPdfPages(bwDoc.bytes)).toBe(4);
  });

  it('enforces 15-day full trial, expiry lock, and Basic / Premium / Advanced tiers', () => {
    const now = Date.parse('2026-12-01T00:00:00Z');
    const in10Days = new Date(now + 10 * 86_400_000).toISOString();
    const yesterday = new Date(now - 86_400_000).toISOString();

    const activeTrial = getShopEntitlements({ plan: 'trial', trial_ends_at: in10Days, subscription_ends_at: null }, now);
    expect(activeTrial.isActive).toBe(true);
    expect(activeTrial.isTrial).toBe(true);
    expect(activeTrial.daysLeft).toBe(10);
    expect(activeTrial.canAutoPrint).toBe(true);
    expect(activeTrial.canPrintPasses).toBe(true);

    const expiredTrial = getShopEntitlements({ plan: 'trial', trial_ends_at: yesterday, subscription_ends_at: null }, now);
    expect(expiredTrial.isActive).toBe(false);
    expect(expiredTrial.expired).toBe(true);
    expect(expiredTrial.canAutoPrint).toBe(false);

    const basic = getShopEntitlements({ plan: 'basic', trial_ends_at: yesterday, subscription_ends_at: in10Days }, now);
    expect(basic.isActive).toBe(true);
    expect(basic.canAutoPrint).toBe(false);
    expect(basic.canUpsells).toBe(false);
    expect(basic.canPrintPasses).toBe(false);

    const premium = getShopEntitlements({ plan: 'premium', trial_ends_at: yesterday, subscription_ends_at: in10Days }, now);
    expect(premium.isActive).toBe(true);
    expect(premium.canAutoPrint).toBe(true);
    expect(premium.canUpsells).toBe(true);
    expect(premium.canHisaab).toBe(true);
    expect(premium.canPrintPasses).toBe(false);

    const advanced = getShopEntitlements({ plan: 'advanced', trial_ends_at: yesterday, subscription_ends_at: in10Days }, now);
    expect(advanced.isActive).toBe(true);
    expect(advanced.canAutoPrint).toBe(true);
    expect(advanced.canPhotoStudio).toBe(true);
    expect(advanced.canPrintPasses).toBe(true);
    expect(advanced.canCsvExport).toBe(true);
  });
});
