import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';

export const prerender = false;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };

  try {
    const form = await request.formData();
    const orderId = String(form.get('orderId') || '').trim().slice(0, 40);
    const phone = String(form.get('phone') || '').replace(/\D/g, '').slice(-10);
    const issueType = String(form.get('issueType') || 'reprint').trim();
    const note = String(form.get('note') || '').trim().slice(0, 500);
    const photo = form.get('photo');

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return json({ error: 'Valid 10-digit mobile number daalo.' }, 400);
    }
    if (!note) {
      return json({ error: 'Thoda detail likho ki kya problem aayi.' }, 400);
    }

    const id = `ISS-${Date.now().toString(36).toUpperCase()}`;
    let photoKey: string | null = null;

    if (photo instanceof File && photo.size > 0 && photo.size <= 10 * 1024 * 1024 && runtime?.UPLOADS) {
      try {
        const ext = photo.type === 'image/png' ? 'png' : 'jpg';
        photoKey = `issues/${id}.${ext}`;
        await runtime.UPLOADS.put(photoKey, await photo.arrayBuffer(), {
          httpMetadata: { contentType: photo.type || 'image/jpeg' },
        });
      } catch {}
    }

    if (runtime?.DB) {
      try {
        await runtime.DB.prepare(
          `INSERT INTO order_issues (id, order_id, customer_phone, issue_type, note, photo_key, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
        )
          .bind(id, orderId || null, phone, ['reprint', 'missing', 'late', 'quality', 'other'].includes(issueType) ? issueType : 'other', note, photoKey, new Date().toISOString())
          .run();
      } catch {}
    }

    return json({
      ok: true,
      ticketId: id,
      message: 'Request mil gayi. Humari Chala team 15 minute mein call ya WhatsApp karegi.',
    });
  } catch {
    return json({ error: 'Request submit nahi ho paayi. WhatsApp par message karo.' }, 500);
  }
};
