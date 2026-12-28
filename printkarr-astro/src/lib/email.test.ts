import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildOrderFileUrl,
  createOrderFileToken,
  sendCustomerOrderConfirmationEmail,
  sendNewOrderEmail,
  sendNewOrderEmailFromDb,
  verifyOrderFileToken,
} from './email';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('order file signed links', () => {
  const env = {
    SESSION_SECRET: 'test-secret-for-order-file-links-32chars',
    PUBLIC_SITE_URL: 'https://printkarr.in',
  };

  it('creates and verifies valid signed tokens and rejects tampering or expiry', async () => {
    const { exp, sig } = await createOrderFileToken('PK-1234ABCD', env, 3600);
    expect(await verifyOrderFileToken('PK-1234ABCD', exp, sig, env)).toBe(true);

    // Wrong order ID
    expect(await verifyOrderFileToken('PK-OTHER', exp, sig, env)).toBe(false);

    // Tampered signature
    const badSig = (sig[0] === 'a' ? 'b' : 'a') + sig.slice(1);
    expect(await verifyOrderFileToken('PK-1234ABCD', exp, badSig, env)).toBe(false);

    // Expired timestamp
    expect(await verifyOrderFileToken('PK-1234ABCD', Math.floor(Date.now() / 1000) - 10, sig, env)).toBe(false);
  });

  it('builds a verifiable download URL', async () => {
    const rawUrl = await buildOrderFileUrl('PK-SPLIT99', env, 600);
    const parsed = new URL(rawUrl);
    expect(parsed.origin).toBe('https://printkarr.in');
    expect(parsed.pathname).toBe('/api/order/file/PK-SPLIT99');

    const ok = await verifyOrderFileToken(
      'PK-SPLIT99',
      parsed.searchParams.get('exp'),
      parsed.searchParams.get('sig'),
      env
    );
    expect(ok).toBe(true);
  });
});

describe('sendNewOrderEmail', () => {
  it('skips cleanly when no Resend API key is configured', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const sent = await sendNewOrderEmail(
      { PUBLIC_SITE_URL: 'https://printkarr.in' },
      {
        orderId: 'PK-NOKEY01',
        customerName: 'Aarav',
        document: 'notes.pdf',
        pages: 5,
        total: 10,
        paymentMethod: 'cod',
      }
    );
    expect(sent).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sends complete order metadata and signed document links via Resend', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'email_123' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const sent = await sendNewOrderEmail(
      {
        RESEND_API_KEY: 're_test_123',
        SMTP_FROM: 'PrintKarr <team@printkarr.in>',
        ADMIN_EMAIL: 'owner@printkarr.in',
        PUBLIC_SITE_URL: 'https://printkarr.in',
        SESSION_SECRET: 'test-secret-for-order-file-links-32chars',
      },
      {
        orderId: 'PK-MAIN01',
        purchaseId: 'PUR-01',
        customerName: 'Riya Patel',
        customerPhone: '9876543210',
        deliveryMode: 'standard',
        deliveryZone: 'Vapi',
        address: 'Plot 12, GIDC Phase 2',
        area: 'Vapi East',
        pin: '396195',
        document: 'Brochure [Colour p.1-2].pdf',
        pages: 2,
        copies: 3,
        printType: 'Split (color + bw)',
        sides: 'single',
        paperGsm: '100gsm',
        orientation: 'portrait',
        binding: 'spiral',
        notes: 'Deliver before 5 PM',
        gstin: '24AAAAA0000A1Z5',
        companyName: 'Apex Industries',
        total: 145,
        paymentMethod: 'upi',
        paymentStatus: 'paid',
        splitOrder: {
          orderId: 'PK-MAIN01-BW',
          pages: 10,
          printType: 'bw',
          total: 35,
        },
      }
    );

    expect(sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer re_test_123');

    const body = JSON.parse(String(init?.body));
    expect(body.to).toEqual(['owner@printkarr.in']);
    expect(body.subject).toContain('PK-MAIN01 + PK-MAIN01-BW');
    expect(body.subject).toContain('Riya Patel');
    expect(body.text).toContain('9876543210');
    expect(body.text).toContain('Plot 12, GIDC Phase 2, Vapi East, PIN 396195');
    expect(body.text).toContain('24AAAAA0000A1Z5');
    expect(body.text).toContain('https://printkarr.in/api/order/file/PK-MAIN01?');
    expect(body.text).toContain('https://printkarr.in/api/order/file/PK-MAIN01-BW?');
    expect(body.html).toContain('Open / Download Document (PK-MAIN01)');
    expect(body.html).toContain('Open Split Doc (PK-MAIN01-BW)');
  });
});

describe('sendNewOrderEmailFromDb', () => {
  it('loads order, address, shop, and split sibling rows from D1', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'email_db_1' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const fakeDb = {
      prepare(sql: string) {
        return {
          bind(...args: unknown[]) {
            return {
              async first() {
                if (sql.includes('FROM orders o')) {
                  expect(args).toEqual(['PK-QR001']);
                  return {
                    id: 'PK-QR001',
                    purchase_id: null,
                    shop_id: 'shop_1',
                    shop_name: 'Chala Express Copy',
                    token_number: 'A-14',
                    addr_name: 'Karan Shah',
                    addr_phone: '9988776655',
                    delivery_mode: 'pickup',
                    delivery_zone: 'Chala Express Copy (Chala)',
                    addr_address: 'Shop Counter Pickup',
                    addr_area: 'Chala',
                    addr_pin: '396191',
                    document: 'assignment.pdf',
                    pages: 18,
                    copies: 2,
                    print_type: 'bw',
                    sides: 'double',
                    paper_gsm: 80,
                    orientation: 'portrait',
                    binding: 'staple',
                    notes: 'URGENT',
                    subtotal: 40,
                    delivery_fee: 0,
                    total: 50,
                    payment_method: 'upi',
                    payment_status: 'paid',
                    addons_json: JSON.stringify([{ label: 'Urgent Print', price: 10 }]),
                  };
                }
                return null;
              },
            };
          },
        };
      },
    } as unknown as D1Database;

    const sent = await sendNewOrderEmailFromDb(
      {
        DB: fakeDb,
        RESEND_API_KEY: 're_live_mock',
        PUBLIC_SITE_URL: 'https://printkarr.in',
      },
      {
        orderId: 'PK-QR001',
        shopId: 'shop_1',
        tokenNumber: 'A-14',
        customerName: 'Karan Shah',
        document: 'assignment.pdf',
        pages: 18,
        total: 50,
        paymentMethod: 'upi',
      }
    );

    expect(sent).toBe(true);
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.subject).toContain('Token A-14 (Chala Express Copy)');
    expect(body.text).toContain('Urgent Print (₹10)');
    expect(body.text).toContain('https://printkarr.in/api/order/file/PK-QR001?');
  });
});

describe('sendCustomerOrderConfirmationEmail', () => {
  it('skips guest placeholder addresses and sends receipt to real customer emails', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'email_cust_1' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const env = { RESEND_API_KEY: 're_test_123', PUBLIC_SITE_URL: 'https://printkarr.in' };

    expect(await sendCustomerOrderConfirmationEmail(env, 'usr-g-123@guest.printkarr.in', { orderId: 'PK-1', total: 50 })).toBe(false);
    expect(await sendCustomerOrderConfirmationEmail(env, '', { orderId: 'PK-1', total: 50 })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    const ok = await sendCustomerOrderConfirmationEmail(env, 'customer@example.com', {
      orderId: 'PK-CONFIRM1',
      customerName: 'Riya',
      document: 'thesis.pdf',
      total: 120,
      paymentMethod: 'razorpay',
    });
    expect(ok).toBe(true);
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.to).toEqual(['customer@example.com']);
    expect(body.subject).toContain('PK-CONFIRM1');
    expect(body.text).toContain('https://printkarr.in/track?order=PK-CONFIRM1');
  });
});
