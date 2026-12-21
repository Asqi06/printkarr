import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildNurtureEmail,
  captureGrowthLead,
  resetGrowthLeadsSchemaCacheForTest,
  sendLeadNurtureEmail,
} from './leads';

function makeMockDb() {
  const leads = new Map<string, any>();
  const enquiries: any[] = [];

  const db: any = {
    async batch(stmts: any[]) {
      for (const s of stmts) {
        if (s?.run) await s.run();
      }
      return [];
    },
    prepare(sql: string) {
      let args: any[] = [];
      const stmt: any = {
        bind(...b: any[]) {
          args = b;
          return stmt;
        },
        async first() {
          if (sql.includes('FROM growth_leads WHERE LOWER(email)')) {
            for (const v of leads.values()) {
              if (v.email.toLowerCase() === String(args[0]).toLowerCase() || v.whatsapp === args[1]) {
                return v;
              }
            }
            return null;
          }
          if (sql.includes('FROM growth_leads WHERE id = ?')) {
            return leads.get(args[0]) || null;
          }
          return null;
        },
        async run() {
          if (sql.includes('INSERT INTO growth_leads')) {
            leads.set(args[0], {
              id: args[0],
              name: args[1],
              whatsapp: args[2],
              email: args[3],
              interest: args[4],
              source: args[5],
              coupon_code: args[6],
              marketing_opt_in: args[7],
              emails_sent: 0,
              status: 'new',
            });
          } else if (sql.includes('INSERT OR IGNORE INTO contact_enquiries')) {
            enquiries.push(args);
          } else if (sql.includes('SET emails_sent = emails_sent + 1')) {
            const id = args[args.length - 1];
            const row = leads.get(id);
            if (row) {
              row.emails_sent += 1;
              row.last_emailed_at = args[0];
            }
          }
          return { meta: { changes: 1 } };
        },
        async all() {
          return { results: Array.from(leads.values()) };
        },
      };
      return stmt;
    },
  };

  return { db, leads, enquiries };
}

describe('growth leads capture & nurture emails', () => {
  beforeEach(() => {
    resetGrowthLeadsSchemaCacheForTest();
    vi.restoreAllMocks();
  });

  it('rejects invalid phone or email', async () => {
    const { db } = makeMockDb();
    const badPhone = await captureGrowthLead({ DB: db }, { name: 'Riya', whatsapp: '12345', email: 'riya@example.com' });
    expect(badPhone.ok).toBe(false);

    const badEmail = await captureGrowthLead({ DB: db }, { name: 'Riya', whatsapp: '9876543210', email: 'not-an-email' });
    expect(badEmail.ok).toBe(false);
  });

  it('stores lead, sends welcome email, and increments count on nurture follow-up', async () => {
    const { db, leads, enquiries } = makeMockDb();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));

    const res = await captureGrowthLead(
      { DB: db, RESEND_API_KEY: 're_test_123', PUBLIC_SITE_URL: 'https://printkarr.in' },
      { name: 'Riya Patel', whatsapp: '9876543210', email: 'riya@example.com', interest: 'student' }
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.couponCode).toBe('FIRST10');
    expect(res.emailSent).toBe(true);
    expect(enquiries.length).toBe(1);
    expect(leads.get(res.leadId)?.emails_sent).toBe(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2); // Welcome email to user + alert to admin

    const nurture = await sendLeadNurtureEmail(
      { DB: db, RESEND_API_KEY: 're_test_123', PUBLIC_SITE_URL: 'https://printkarr.in' },
      res.leadId,
      'why_printkarr'
    );
    expect(nurture.ok).toBe(true);
    expect(nurture.sent).toBe(true);
    expect(leads.get(res.leadId)?.emails_sent).toBe(2);
  });

  it('builds comparison nurture email without naming any competitor', () => {
    const mail = buildNurtureEmail('why_printkarr', { name: 'Meet', interest: 'student' });
    expect(mail.subject.toLowerCase()).not.toContain('blinkit');
    expect(mail.text.toLowerCase()).not.toContain('blinkit');
    expect(mail.html.toLowerCase()).not.toContain('blinkit');
    expect(mail.text).toContain('FIRST10');
  });
});
