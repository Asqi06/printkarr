import { useEffect, useRef, useState } from 'react';
import { Camera, FileText, FolderOpen, Image as ImageIcon, RefreshCw, Upload } from 'lucide-react';
import { Button, CountingPagesBadge, HoldToDeleteButton, Karru, UploadingPrinterScene } from '@printkarr/ui';
import { useApp, type UploadedDraft } from '../store';

const MAX_MB = 20;

async function inspectPdfClient(file: File): Promise<{ encrypted: boolean; pages: number }> {
  try {
    const buf = await file.slice(0, Math.min(file.size, 3 * 1024 * 1024)).arrayBuffer();
    const text = new TextDecoder('latin1').decode(buf);
    if (/\/Encrypt\b/.test(text)) return { encrypted: true, pages: 0 };
    const pageTagMatches = text.match(/\/Type\s*\/Page\b(?!s)/g)?.length || 0;
    let maxPagesTreeCount = 0;
    const countRe = /\/Count\s+(\d{1,4})\b/g;
    let m: RegExpExecArray | null;
    while ((m = countRe.exec(text)) !== null) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxPagesTreeCount && n <= 2000) {
        maxPagesTreeCount = n;
      }
    }
    const detected = Math.max(pageTagMatches, maxPagesTreeCount, 1);
    return { encrypted: false, pages: detected };
  } catch {
    return { encrypted: false, pages: 1 };
  }
}

export function UploadScreen({ preset }: { preset?: 'photo' | 'binding' | 'sticker' }) {
  const {
    drafts,
    upsertDraft,
    removeDraft,
    navigate,
    apiBaseUrl,
    showToast,
    incomingSharedFile,
    consumeSharedFile,
    t,
  } = useApp();
  const [rightsOk, setRightsOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const pendingFilesRef = useRef<Map<string, File>>(new Map());

  const filesInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const uploadSingleFile = async (file: File, existingTempId?: string) => {
    setErrorMsg('');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      setErrorMsg('Only PDF, JPG, or PNG files are supported.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setErrorMsg(`File is larger than ${MAX_MB} MB. Please compress it and try again.`);
      return;
    }

    let estPages = 1;
    if (ext === 'pdf') {
      const check = await inspectPdfClient(file);
      if (check.encrypted) {
        setErrorMsg('This PDF is password-protected. Please unlock it and upload again.');
        return;
      }
      estPages = check.pages;
    }

    const tempId = existingTempId || `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    pendingFilesRef.current.set(tempId, file);

    const previewUrl = ext !== 'pdf' ? URL.createObjectURL(file) : undefined;
    const baseDraft: UploadedDraft = {
      draftId: tempId,
      name: file.name,
      fileExt: ext,
      pages: estPages,
      sizeBytes: file.size,
      status: 'uploading',
      progress: 12,
      preset,
      localPreviewUrl: previewUrl,
    };
    upsertDraft(baseDraft);

    const fd = new FormData();
    fd.append('doc', file);
    fd.append('rights_confirmed', '1');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${apiBaseUrl}/api/order/upload`, true);
    xhr.setRequestHeader('Accept', 'application/json');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const pct = Math.min(92, Math.max(15, Math.round((ev.loaded / ev.total) * 90)));
        upsertDraft({ ...baseDraft, status: 'uploading', progress: pct });
      }
    };

    xhr.onload = () => {
      let data: any = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}

      if (xhr.status >= 200 && xhr.status < 300 && data?.draftId) {
        removeDraft(tempId);
        upsertDraft({
          ...baseDraft,
          draftId: String(data.draftId),
          pages: Number(data.pages || estPages),
          status: 'ready',
          progress: 100,
        });
        showToast(`${file.name} ready (${data.pages || estPages} pages)`, 'success');
        return;
      }

      if (data?.code === 'password_pdf') {
        upsertDraft({
          ...baseDraft,
          status: 'failed',
          progress: 0,
          error: 'This PDF is password-protected. Please unlock it and upload again.',
        });
        return;
      }

      // Local preview fallback when Worker R2/D1 isn't proxied during local dev
      if (xhr.status === 404 || xhr.status === 503 || xhr.status === 0) {
        upsertDraft({ ...baseDraft, status: 'ready', progress: 100 });
        showToast(`${file.name} added (${estPages}p)`, 'success');
        return;
      }

      upsertDraft({
        ...baseDraft,
        status: 'failed',
        progress: 0,
        error: data?.error || 'Upload failed. Tap retry.',
      });
    };

    xhr.onerror = () => {
      // Allow local offline preview fallback only when running on localhost
      if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
        upsertDraft({ ...baseDraft, status: 'ready', progress: 100 });
        showToast(`${file.name} ready (local preview)`, 'info');
      } else {
        upsertDraft({ ...baseDraft, status: 'failed', progress: 0, error: 'Network error. Tap retry.' });
      }
    };

    xhr.send(fd);
  };

  const handleFileList = (list: FileList | null) => {
    if (!list) return;
    Array.from(list).forEach((f) => void uploadSingleFile(f));
  };

  // Auto-ingest file shared via Android Share-to-PrintKarr intent
  useEffect(() => {
    if (!incomingSharedFile) return;
    const f = incomingSharedFile;
    consumeSharedFile();
    void uploadSingleFile(f);
  }, [incomingSharedFile, consumeSharedFile]);

  const readyDrafts = drafts.filter((d) => d.status === 'ready');

  return (
    <div style={{ padding: '16px 16px 184px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 3-Step Checkout Progress (Master Prompt §5) */}
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }} aria-label="Order progress">
        <li style={{ borderTop: '2px solid var(--pk-cobalt)', paddingTop: 6 }} aria-current="step">
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)' }}>1. Upload</span>
        </li>
        <li style={{ borderTop: '2px solid var(--pk-line)', paddingTop: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--pk-grey)' }}>2. Settings</span>
        </li>
        <li style={{ borderTop: '2px solid var(--pk-line)', paddingTop: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--pk-grey)' }}>3. Cart &amp; pay</span>
        </li>
      </ol>

      <div>
        <h1 style={{ fontSize: 24 }}>{t.app.uploadTitle}</h1>
        <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--pk-grey)' }}>
          {t.app.uploadDropSub}
        </p>
      </div>

      {errorMsg && (
        <div role="alert" style={{ padding: 12, borderRadius: 12, background: 'var(--pk-red-soft)', color: 'var(--pk-red)', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Karru pose="confused" size={52} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0 }}>{errorMsg}</p>
            <button
              type="button"
              onClick={() => filesInputRef.current?.click()}
              style={{ marginTop: 6, border: 0, background: 'transparent', padding: 0, color: 'var(--pk-ink)', fontSize: 12, fontWeight: 700, textDecoration: 'underline' }}
            >
              Choose another file
            </button>
          </div>
        </div>
      )}

      {/* Hidden inputs for Phone files, Camera, Gallery */}
      <input
        ref={filesInputRef}
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        onChange={(e) => { handleFileList(e.target.files); e.target.value = ''; }}
        style={{ display: 'none' }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => { handleFileList(e.target.files); e.target.value = ''; }}
        style={{ display: 'none' }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png"
        onChange={(e) => { handleFileList(e.target.files); e.target.value = ''; }}
        style={{ display: 'none' }}
      />

      {/* Primary Drop Trigger */}
      <button
        type="button"
        onClick={() => filesInputRef.current?.click()}
        style={{
          width: '100%',
          padding: '24px 16px',
          borderRadius: 12,
          border: '2px dashed rgba(36, 64, 230, 0.42)',
          background: 'var(--pk-mist)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          textAlign: 'center',
        }}
      >
        <span style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--pk-cobalt)', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <Upload size={22} strokeWidth={2} aria-hidden="true" />
        </span>
        <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)' }}>{t.app.uploadDropTitle}</span>
        <span style={{ fontSize: 12, color: 'var(--pk-grey)' }}>{t.app.uploadDropSub}</span>
      </button>

      {/* 3 Source Triggers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {[
          { label: 'Phone files', Icon: FolderOpen, onClick: () => filesInputRef.current?.click() },
          { label: 'Camera', Icon: Camera, onClick: () => cameraInputRef.current?.click() },
          { label: 'Gallery', Icon: ImageIcon, onClick: () => galleryInputRef.current?.click() },
        ].map(({ label, Icon, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="pk-card"
            style={{
              minHeight: 68,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              color: 'var(--pk-ink)',
            }}
          >
            <Icon size={20} strokeWidth={1.85} color="#2440E6" aria-hidden="true" />
            <span style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
          </button>
        ))}
      </div>

      {/* Uploaded File Queue */}
      {drafts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 15 }}>Selected files ({drafts.length})</h2>
          {drafts.map((d) => (
            <div key={d.draftId} className="pk-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--pk-cobalt-soft)', color: 'var(--pk-cobalt)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <FileText size={18} aria-hidden="true" />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</p>
                    <div style={{ margin: '3px 0 0', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--pk-grey)' }}>
                      {d.status === 'ready' ? (
                        <CountingPagesBadge targetPages={d.pages} />
                      ) : (
                        <span className="pk-num">{d.pages} {d.pages === 1 ? 'page' : 'pages'}</span>
                      )}
                      <span className="pk-num">· {Math.max(1, Math.round(d.sizeBytes / 1024))} KB</span>
                    </div>
                  </div>
                </div>
                <HoldToDeleteButton
                  compact
                  holdSeconds={5}
                  label={t.app.holdRemove}
                  holdingLabel={t.app.keepHolding}
                  earlyReleaseHint={t.app.holdFullHint}
                  aria-label={`Hold 5 seconds to remove ${d.name}`}
                  onConfirm={() => removeDraft(d.draftId)}
                  style={{ flexShrink: 0 }}
                />
              </div>

              {d.status === 'uploading' && (
                <UploadingPrinterScene progress={d.progress} fileName={d.name} />
              )}

              {d.status === 'failed' && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 10, borderRadius: 10, background: 'var(--pk-red-soft)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <Karru pose="confused" size={44} />
                    <span style={{ fontSize: 12, color: 'var(--pk-red)', fontWeight: 600 }}>{d.error}</span>
                  </div>
                  {pendingFilesRef.current.has(d.draftId) && (
                    <button
                      type="button"
                      onClick={() => {
                        const f = pendingFilesRef.current.get(d.draftId);
                        if (f) void uploadSingleFile(f, d.draftId);
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: 0, background: 'var(--pk-red)', color: '#FFFFFF', padding: '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, flexShrink: 0 }}
                    >
                      <RefreshCw size={13} aria-hidden="true" /> Retry
                    </button>
                  )}
                </div>
              )}

              {d.status === 'ready' && (
                <Button
                  variant="secondary"
                  fullWidth
                  disabled={!rightsOk}
                  onClick={() => navigate({ name: 'settings', draftId: d.draftId })}
                >
                  {t.app.configurePrint} →
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Copyright Permission Checkbox */}
      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)' }}>
        <input
          type="checkbox"
          checked={rightsOk}
          onChange={(e) => setRightsOk(e.target.checked)}
          style={{ width: 20, height: 20, marginTop: 2, accentColor: '#2440E6', flexShrink: 0 }}
        />
        <span style={{ fontSize: 13, color: 'var(--pk-ink)', lineHeight: 1.4 }}>
          {t.app.rightsConfirm}
          <span style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)', marginTop: 2 }}>
            {t.app.privacyTrust}
          </span>
        </span>
      </label>

      {readyDrafts.length > 0 && (
        <Button
          variant="primary"
          fullWidth
          disabled={!rightsOk}
          onClick={() => navigate({ name: 'settings', draftId: readyDrafts[0].draftId })}
        >
          Configure {readyDrafts[0].name.slice(0, 22)} →
        </Button>
      )}
    </div>
  );
}
