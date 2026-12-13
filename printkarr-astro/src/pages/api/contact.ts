import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../lib/db';
import { isSpamOrHtmlProbe, isValidContactPhone } from '../../lib/compliance';
import { sendResendEmail } from '../../lib/email';
import { notifyContactEnquiryCreated } from '../../lib/mobile';

// API routes cannot be statically prerendered
export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, string | undefined>;

  try {
    const formData = await request.formData();

    // Honeypot check
    const website = formData.get('website')?.toString();
    if (website) {
      // Bot detected, silently succeed
      return redirect('/contact/thanks');
    }

    const topic = formData.get('topic')?.toString().trim().slice(0, 120);
    const name = formData.get('name')?.toString().trim().slice(0, 100);
    const phone = formData.get('phone')?.toString().trim().slice(0, 24);
    const email = formData.get('email')?.toString().trim().toLowerCase().slice(0, 254);
    const message = formData.get('message')?.toString().trim().slice(0, 4000);

    // Validation
    if (!topic || !name || !phone || !email || !message) {
      return redirect('/contact?error=missing_fields');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return redirect('/contact?error=invalid_email');
    }

    if (isSpamOrHtmlProbe({ topic, name, email, message })) {
      // Silently drop automated HTML/URL spam probes like the honeypot
      return redirect('/contact/thanks');
    }

    if (!isValidContactPhone(phone)) {
      return redirect('/contact?error=invalid_phone');
    }

    const now = new Date().toISOString();
    const id = `CTC-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;

    if (!env.DB) {
      return redirect('/contact?error=storage_unavailable');
    }

    // Deduplicate rapid-fire repeat submissions from the same email or phone within 2 minutes
    const twoMinutesAgo = new Date(Date.now() - 120_000).toISOString();
    const recentDup = await env.DB.prepare(
      'SELECT id FROM contact_enquiries WHERE (LOWER(email) = ? OR phone = ?) AND created_at >= ? LIMIT 1'
    )
      .bind(email, phone, twoMinutesAgo)
      .first();
    if (recentDup) {
      return redirect('/contact/thanks');
    }

    await env.DB.prepare(
      `INSERT INTO contact_enquiries (id, topic, name, phone, email, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, topic, name, phone, email, message, now).run();

    // Notify admin devices & team inbox without blocking redirect on third-party mail timeouts
    await Promise.allSettled([
      notifyContactEnquiryCreated(env as any, { enquiryId: id, topic, name, phone }),
      sendResendEmail(env, {
        replyTo: email,
        subject: `[PrintKarr Enquiry ${id}] ${topic} — ${name}`,
        text: [
          `Reference: ${id}`,
          `Topic: ${topic}`,
          `Name: ${name}`,
          `Phone: ${phone}`,
          `Email: ${email}`,
          '',
          message,
        ].join('\n'),
      }),
    ]);

    const params = new URLSearchParams({ ref: id, topic });
    return redirect(`/contact/thanks?${params.toString()}`);
  } catch (error) {
    console.error('Contact form error:', error);
    return redirect('/contact?error=submission_failed');
  }
};
