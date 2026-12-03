import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { createDraft, type DbEnv } from '../../../../lib/db';
import { verifyUploadMagicBytes } from '../../../../lib/compliance';
import { buildIdCardPdf, buildPassportSheetPdf, countPdfPages } from '../../../../lib/pdf';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);
const IMG_TYPES = new Set(['image/jpeg', 'image/png', 'image/jpg']);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

function inferMime(file: File): string {
  const t = String(file.type || '').toLowerCase();
  if (ALLOWED_TYPES.has(t)) return t === 'image/jpg' ? 'image/jpeg' : t;
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return t;
}

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB || !env?.UPLOADS) {
    return json({ error: 'Print file storage unavailable right now.' }, 503);
  }

  try {
    const formData = await request.formData();
    const jobMode = String(formData.get('job_mode') || 'document');

    let finalBytes: Uint8Array;
    let finalMime = 'application/pdf';
    let finalExt = 'pdf';
    let finalFileType: 'pdf' | 'image' = 'pdf';
    let finalDocName = 'Document.pdf';
    let pages = 1;

    if (jobMode === 'id_card') {
      const frontFile = formData.get('id_front') as File | null;
      const backFile = formData.get('id_back') as File | null;
      if (!frontFile || frontFile.size === 0) {
        return json({ error: 'Please select the front photo of your ID card.' }, 400);
      }
      if (frontFile.size + (backFile?.size || 0) > MAX_FILE_SIZE) {
        return json({ error: 'ID photos exceed 20 MB limit.' }, 400);
      }
      const fMime = inferMime(frontFile);
      if (!IMG_TYPES.has(fMime)) return json({ error: 'ID card front must be JPG or PNG.' }, 400);
      const fBytes = new Uint8Array(await frontFile.arrayBuffer());
      if (!verifyUploadMagicBytes(fBytes, fMime)) return json({ error: 'Invalid front image file.' }, 400);

      let back: { bytes: Uint8Array; mime: string } | null = null;
      if (backFile && backFile.size > 0) {
        const bMime = inferMime(backFile);
        if (!IMG_TYPES.has(bMime)) return json({ error: 'ID card back must be JPG or PNG.' }, 400);
        const bBytes = new Uint8Array(await backFile.arrayBuffer());
        if (!verifyUploadMagicBytes(bBytes, bMime)) return json({ error: 'Invalid back image file.' }, 400);
        back = { bytes: bBytes, mime: bMime };
      }

      const built = await buildIdCardPdf({ bytes: fBytes, mime: fMime }, back);
      finalBytes = built.bytes;
      pages = built.pages;
      finalDocName = back ? 'ID-Card-Front-Back.pdf' : 'ID-Card-Front.pdf';
    } else if (jobMode === 'passport') {
      const photoFile = formData.get('passport_photo') as File | null;
      const count = Math.min(20, Math.max(4, Math.floor(Number(formData.get('passport_count')) || 8)));
      if (!photoFile || photoFile.size === 0) {
        return json({ error: 'Please select a portrait photo.' }, 400);
      }
      if (photoFile.size > MAX_FILE_SIZE) return json({ error: 'Photo exceeds 20 MB limit.' }, 400);
      const pMime = inferMime(photoFile);
      if (!IMG_TYPES.has(pMime)) return json({ error: 'Passport photo must be JPG or PNG.' }, 400);
      const pBytes = new Uint8Array(await photoFile.arrayBuffer());
      if (!verifyUploadMagicBytes(pBytes, pMime)) return json({ error: 'Invalid photo format.' }, 400);

      const built = await buildPassportSheetPdf({ bytes: pBytes, mime: pMime }, count);
      finalBytes = built.bytes;
      pages = built.pages;
      finalDocName = `Passport-Photos-${count}x.pdf`;
    } else {
      const file = formData.get('doc') as File | null;
      if (!file || file.size === 0) return json({ error: 'Please pick a PDF, JPG, or PNG file.' }, 400);
      if (file.size > MAX_FILE_SIZE) return json({ error: 'File exceeds 20 MB limit.' }, 400);

      const mime = inferMime(file);
      if (!ALLOWED_TYPES.has(mime)) return json({ error: 'Only PDF, JPG, and PNG files are supported.' }, 400);

      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!verifyUploadMagicBytes(bytes, mime)) return json({ error: 'File signature does not match PDF/JPG/PNG.' }, 400);

      if (mime === 'application/pdf') {
        pages = await countPdfPages(bytes);
        if (pages > 1000) return json({ error: 'Maximum 1000 pages per order.' }, 400);
        finalFileType = 'pdf';
        finalExt = 'pdf';
      } else {
        pages = 1;
        finalFileType = 'image';
        finalExt = mime === 'image/png' ? 'png' : 'jpg';
      }
      finalMime = mime;
      finalBytes = bytes;
      finalDocName = String(file.name || `document.${finalExt}`).slice(0, 120);
    }

    const storedFilename = `${crypto.randomUUID()}.${finalExt}`;
    await env.UPLOADS.put(storedFilename, finalBytes, {
      httpMetadata: { contentType: finalMime },
      customMetadata: {
        originalName: finalDocName,
        source: 'mobile_customer',
        uploadedAt: new Date().toISOString(),
      },
    });

    const draftId = `D${crypto.randomUUID().slice(0, 12)}`;
    const guestToken = crypto.randomUUID().slice(0, 16);

    await createDraft(env, {
      id: draftId,
      guest: guestToken,
      document: finalDocName,
      stored: storedFilename,
      pages,
      file_type: finalFileType,
      file_ext: finalExt,
    });

    return json({
      ok: true,
      draftId,
      guestToken,
      document: finalDocName,
      pages,
      fileType: finalFileType,
      fileExt: finalExt,
      jobMode,
    });
  } catch (err: any) {
    console.error('Mobile customer upload error:', err);
    return json({ error: err?.message || 'Could not process uploaded file.' }, 400);
  }
};
