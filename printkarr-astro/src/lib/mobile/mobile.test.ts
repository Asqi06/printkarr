import { describe, expect, it } from 'vitest';
import { createMobileToken, getMobileAuth, notifyContactEnquiryCreated, sendFcmPushToTokens, verifyMobileToken } from './index';

describe('mobile auth & push helpers', () => {
  const env = { SESSION_SECRET: 'test-printkarr-mobile-secret-key-32-chars!!' };

  it('signs and verifies mobile tokens for admin, shop_owner, and rider roles', async () => {
    const adminToken = await createMobileToken(
      { role: 'admin', userId: 'USR-ADMIN-1', name: 'PrintKarr Admin', email: 'admin@printkarr.in' },
      env
    );
    const admin = await verifyMobileToken(adminToken, env);
    expect(admin?.role).toBe('admin');
    expect(admin?.userId).toBe('USR-ADMIN-1');

    const shopToken = await createMobileToken(
      { role: 'shop_owner', shopId: 'SHP-PILOT', slug: 'pilot', name: 'Chala Pilot Shop', phone: '+919016703180' },
      env
    );
    const shop = await verifyMobileToken(shopToken, env);
    expect(shop?.role).toBe('shop_owner');
    expect(shop?.shopId).toBe('SHP-PILOT');
    expect(shop?.slug).toBe('pilot');

    const riderToken = await createMobileToken(
      { role: 'rider', userId: 'USR-RIDER-1', name: 'Raju Rider', phone: '+919876543210' },
      env
    );
    const req = new Request('https://printkarr.in/api/mobile/feed', {
      headers: { Authorization: `Bearer ${riderToken}` },
    });
    const rider = await getMobileAuth(req, env);
    expect(rider?.role).toBe('rider');
    expect(rider?.userId).toBe('USR-RIDER-1');
  });

  it('rejects tampered or missing tokens', async () => {
    const token = await createMobileToken({ role: 'admin', userId: 'USR-1', name: 'Admin' }, env);
    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifyMobileToken(tampered, env)).toBeNull();
    expect(await verifyMobileToken(token, { SESSION_SECRET: 'different-secret-key-32-chars-minimum!' })).toBeNull();
    expect(await getMobileAuth(new Request('https://printkarr.in/api/mobile/feed'), env)).toBeNull();
  });

  it('gracefully skips FCM push when Firebase service account is not configured yet', async () => {
    const res = await sendFcmPushToTokens({ DB: {} as any }, ['fake-fcm-token-1234567890123456'], {
      title: 'Test Order',
      body: '₹42',
    });
    expect(res).toEqual({ sent: 0, skipped: true });
  });

  it('safely handles notifyContactEnquiryCreated when no admin push tokens exist', async () => {
    const fakeDb = {
      prepare: () => ({ all: async () => ({ results: [] }) }),
    } as any;
    await expect(
      notifyContactEnquiryCreated({ DB: fakeDb }, {
        enquiryId: 'CTC-TEST1',
        topic: 'Brochures quote',
        name: 'Test Buyer',
        phone: '+919016703180',
      })
    ).resolves.toBeUndefined();
  });
});
