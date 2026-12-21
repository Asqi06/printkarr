import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../../lib/auth/session';
import { createDraft, recordConsentAudit, type DbEnv } from '../../../lib/db';
import { POLICY_VERSION, isValidGstin, verifyUploadMagicBytes } from '../../../lib/compliance';
import { countPdfPages } from '../../../lib/pdf';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, url, redirect }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  const maxFileSize = 20 * 1024 * 1024; // 20 MB
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');

  const fail = (code: string, message: string, status = 400) => {
    if (wantsJson) {
      return new Response(JSON.stringify({ ok: false, code, error: message }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return redirect(`/order?error=${encodeURIComponent(code)}`);
  };

  try {
    const formData = await request.formData();
    const file = formData.get('doc') as File | null;

    if (!file || file.size === 0) {
      return fail('no_file', 'Please choose a PDF, JPG, or PNG file.');
    }

    if (file.size > maxFileSize) {
      return fail('file_too_large', 'File 20MB se badi hai. Compress karke dobara daalo.', 413);
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      return fail('invalid_file_type', 'Only PDF, JPG, and PNG files are supported.');
    }

    // Validate optional GSTIN if B2B ITC requested
    const wantsGst = formData.get('wants_gst_invoice') === 'on';
    const gstin = formData.get('gstin')?.toString().trim().toUpperCase() || '';
    if (wantsGst && !isValidGstin(gstin)) {
      return fail('invalid_gstin', 'Enter a valid 15-character GSTIN.');
    }

    // Read file once & verify real magic bytes (blocks spoofed HTML/SVG/JS uploads)
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    if (!verifyUploadMagicBytes(bytes, file.type)) {
      return fail('invalid_file_signature', 'File contents do not match a valid PDF, JPG, or PNG.');
    }

    const user = await getUserFromRequest(request, env);
    const customerId = user?.id;

    // Count pages for PDF & explicitly detect password-protected PDFs (/Encrypt)
    let pages = 1;
    let fileType: 'pdf' | 'image' = 'image';
    if (file.type === 'application/pdf') {
      const probe = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 2 * 1024 * 1024)));
      if (/\/Encrypt\b/.test(probe)) {
        return fail('password_pdf', 'Yeh PDF password-protected hai. Password hata kar dobara upload karo.', 422);
      }
      try {
        pages = await countPdfPages(bytes);
      } catch {
        return fail('invalid_pdf', 'Could not read PDF pages. Re-save or export as a standard PDF.');
      }
      fileType = 'pdf';
    }

    const maxPages = 1000;
    if (pages > maxPages) {
      return fail('too_many_pages', `Online orders support up to ${maxPages} pages per file.`);
    }

    const fileExt = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/jpeg' ? 'jpg' : 'png';
    const storedFilename = `${crypto.randomUUID()}.${fileExt}`;

    const uploads = env.UPLOADS;
    if (!uploads || !env.DB) {
      return fail('storage_unavailable', 'Storage not configured in this environment.', 503);
    }

    await uploads.put(storedFilename, arrayBuffer, {
      httpMetadata: { contentType: file.type },
      customMetadata: {
        originalName: file.name.slice(0, 120),
        uploadedAt: new Date().toISOString(),
        customerId: customerId || 'guest',
      },
    });

    const draftId = `D${crypto.randomUUID().slice(0, 12)}`;
    const existingGuest = cookies.get('pk_guest')?.value;
    const guestId = customerId ? undefined : (existingGuest || crypto.randomUUID().slice(0, 16));
    const companyName = formData.get('company_name')?.toString().trim().slice(0, 120) || '';

    await createDraft(env, {
      id: draftId,
      customer_id: customerId,
      guest: guestId,
      document: file.name.slice(0, 120),
      stored: storedFilename,
      pages,
      file_type: fileType,
      file_ext: fileExt,
      form: wantsGst ? { gstin, company_name: companyName } : undefined,
    });

    if (guestId) {
      cookies.set('pk_guest', guestId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: url.protocol === 'https:',
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      });
    }

    // Record DPDP consent audit trail when legal/marketing checkboxes are submitted
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || null;
    const ua = request.headers.get('User-Agent') || null;
    if (formData.get('accept_terms') === 'on' || formData.get('rights_confirmed') === '1') {
      await recordConsentAudit(env, {
        user_id: customerId,
        guest_id: guestId,
        consent_type: 'checkout_terms',
        policy_version: POLICY_VERSION,
        accepted: true,
        ip_address: ip,
        user_agent: ua,
        metadata: { draftId },
      });
    }
    if (formData.get('marketing_opt_in') === 'on') {
      await recordConsentAudit(env, {
        user_id: customerId,
        guest_id: guestId,
        consent_type: 'marketing_opt_in',
        policy_version: POLICY_VERSION,
        accepted: true,
        ip_address: ip,
        user_agent: ua,
        metadata: { draftId },
      });
    }

    if (wantsJson) {
      return new Response(
        JSON.stringify({
          ok: true,
          draftId,
          id: draftId,
          pages,
          fileExt,
          fileType,
          name: file.name.slice(0, 120),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const rawPreset = (formData.get('preset')?.toString() || '').trim().toLowerCase();
    const safePreset = ['sticker', 'photo', 'binding', 'cardstock'].includes(rawPreset) ? rawPreset : '';
    const presetSuffix = safePreset ? `&preset=${encodeURIComponent(safePreset)}` : '';

    return redirect(`/order/options?draft=${encodeURIComponent(draftId)}${presetSuffix}`);
  } catch (error) {
    console.error('Upload error:', error);
    return fail('upload_failed', 'Upload failed. Please try again.', 500);
  }
};
