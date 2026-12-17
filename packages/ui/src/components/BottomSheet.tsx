import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface BottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Native <dialog> Bottom Sheet following modern-web-guidance (dialog + light-dismiss-a-dialog + prevent-page-scroll-under-modal-dialog).
 */
export function BottomSheet({ open, title, subtitle, onClose, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  // Safari fallback for closedby="any" (pointerdown + pointerup outside bounding rect)
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof HTMLDialogElement === 'undefined') return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) el.close();
      pressedOutside = false;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="pk-sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="pk-sheet-handle" aria-hidden="true" />
      <div style={{ padding: '8px 16px 24px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingBottom: 12,
            borderBottom: '1px solid var(--pk-line)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h1 id={titleId} style={{ fontSize: 18, lineHeight: 1.25 }}>
              {title}
            </h1>
            {subtitle ? (
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={`Close ${title}`}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              border: 0,
              background: 'transparent',
              color: 'var(--pk-grey)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div style={{ marginTop: 16 }}>{children}</div>
      </div>
    </dialog>
  );
}
