import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../../lib/auth/session';
import { getDraftById, type DbEnv } from '../../../lib/db';
import { extractPdfPageRange } from '../../../lib/pdf';

export const prerender = false;

export const GET: APIRoute = async ({ request, cookies, url }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB || !env?.UPLOADS) {
    return new Response('Preview storage unavailable', { status: 503 });
  }

  const draftId = (url.searchParams.get('draft') || '').trim();
  if (!draftId) {
    return new Response('Missing draft ID', { status: 400 });
  }

  const draft = await getDraftById(env, draftId);
  if (!draft) {
    return new Response('Draft not found', { status: 404 });
  }

  // Strict ownership check (prevents IDOR across users/guests)
  const sessionUser = await getUserFromRequest(request, env);
  const guestCookie = cookies.get('pk_guest')?.value;
  const ownsAsUser = Boolean(draft.customer_id && sessionUser?.id === draft.customer_id);
  const ownsAsGuest = Boolean(!draft.customer_id && draft.guest && guestCookie === draft.guest);
  if (!ownsAsUser && !ownsAsGuest && sessionUser?.role !== 'admin') {
    return new Response('Forbidden', { status: 403 });
  }

  const obj = await env.UPLOADS.get(draft.stored);
  if (!obj) {
    return new Response('Uploaded file not found', { status: 404 });
  }

  const range = (url.searchParams.get('range') || '').trim();
  const part = (url.searchParams.get('part') || 'all').replace(/[^a-z0-9_-]/gi, '').slice(0, 16);

  if (draft.file_type === 'pdf') {
    const rawBytes = new Uint8Array(await obj.arrayBuffer());
    let outBytes = rawBytes;
    if (range) {
      try {
        const sliced = await extractPdfPageRange(rawBytes, range);
        outBytes = sliced.bytes;
      } catch (err: any) {
        return new Response(err?.message || 'Invalid page range', { status: 400 });
      }
    }

    const baseName = draft.document.replace(/\.pdf$/i, '').replace(/[^\w.-]+/g, '_').slice(0, 60);
    const fileName = part && part !== 'all' ? `${baseName}-${part}.pdf` : `${baseName}.pdf`;

    return new Response(outBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`,
        'Cache-Control': 'private, max-age=60',
        'X-Frame-Options': 'SAMEORIGIN',
      },
    });
  }

  const contentType = draft.file_ext === 'png' ? 'image/png' : 'image/jpeg';
  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, max-age=60',
      'X-Frame-Options': 'SAMEORIGIN',
    },
  });
};
