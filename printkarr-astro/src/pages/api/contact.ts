import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';

// API routes cannot be statically prerendered
export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  const env = cfEnv as unknown as DbEnv;

  try {
    const formData = await request.formData();

    // Honeypot check
    const website = formData.get('website')?.toString();
    if (website) {
      // Bot detected, silently succeed
      return redirect('/contact?success=1');
    }

    const topic = formData.get('topic')?.toString().trim();
    const name = formData.get('name')?.toString().trim();
    const phone = formData.get('phone')?.toString().trim();
    const email = formData.get('email')?.toString().trim().toLowerCase();
    const message = formData.get('message')?.toString().trim();

    // Validation
    if (!topic || !name || !phone || !email || !message) {
      return redirect('/contact?error=missing_fields');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return redirect('/contact?error=invalid_email');
    }

    // Store contact enquiry (could be in DB, email, or both)
    const now = new Date().toISOString();
    const id = `CTC-${crypto.randomUUID().slice(0, 12)}`;

    if (!env.DB) {
      return redirect('/contact?error=storage_unavailable');
    }

    await env.DB.prepare(
      `INSERT INTO contact_enquiries (id, topic, name, phone, email, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, topic, name, phone, email, message, now).run();

    // TODO: Send email notification to team

    return redirect('/contact/thanks');
  } catch (error) {
    console.error('Contact form error:', error);
    return redirect('/contact?error=submission_failed');
  }
};