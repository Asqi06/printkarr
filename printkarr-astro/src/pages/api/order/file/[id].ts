import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import { verifyOrderFileToken, type EmailEnv } from '../../../../lib/email';

export const prerender = false;

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

function sanitizeDownloadFilename(name: string, ext: string): string {
  const cleaned = String(name || 'document')
    .replace(/[\r\n"]/g, ' ')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .trim();
  const base = cleaned || 'document';
  const normalizedExt = String(ext || '').replace(/^\./, '').toLowerCase();
  if (normalizedExt && !base.toLowerCase().endsWith(`.${normalizedExt}`)) {
    return `${base}.${normalizedExt}`;
  }
  return base;
}

export const GET: APIRoute = async ({ params, url, locals }) => {
  const orderId = String(params.id || '').trim();
  if (!orderId) {
    return Response.json({ error: 'Order ID is required' }, { status: 400 });
  }

  const runtimeEnv = (cfEnv || {}) as DbEnv & EmailEnv & { UPLOADS?: R2Bucket };
  const isAdmin = (locals as any)?.user?.role === 'admin';
  const exp = url.searchParams.get('exp');
  const sig = url.searchParams.get('sig');

  const hasValidToken = await verifyOrderFileToken(orderId, exp, sig, runtimeEnv);
  if (!isAdmin && !hasValidToken) {
    return Response.json({ error: 'Invalid or expired document link' }, { status: 403 });
  }

  if (!runtimeEnv.DB) {
    return Response.json({ error: 'Database unavailable' }, { status: 500 });
  }

  const order = await runtimeEnv.DB.prepare(
    'SELECT id, document, file_ext, stored_filename, is_deleted FROM orders WHERE id = ?'
  )
    .bind(orderId)
    .first<{
      id: string;
      document: string | null;
      file_ext: string | null;
      stored_filename: string | null;
      is_deleted: number | null;
    }>();

  if (!order || Number(order.is_deleted || 0) === 1) {
    return Response.json({ error: 'Order not found' }, { status: 404 });
  }

  const storageKey = String(order.stored_filename || '').trim();
  if (!storageKey || !runtimeEnv.UPLOADS) {
    return Response.json({ error: 'Document file not attached' }, { status: 404 });
  }

  const object = await runtimeEnv.UPLOADS.get(storageKey);
  if (!object) {
    return Response.json({ error: 'Document file missing in storage' }, { status: 404 });
  }

  const ext = String(order.file_ext || '')
    .replace(/^\./, '')
    .toLowerCase();
  const contentType = MIME_BY_EXT[ext] || object.httpMetadata?.contentType || 'application/octet-stream';
  const safeName = sanitizeDownloadFilename(String(order.document || order.id), ext);

  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('Content-Disposition', `inline; filename="${safeName}"`);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(object.body, { status: 200, headers });
};
