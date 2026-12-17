import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';

export interface HoldToDeleteButtonProps {
  /** Idle label shown before holding (e.g. "Hold 5s to remove") */
  label?: string;
  /** Prefix shown during countdown (e.g. "Hold") */
  holdingLabel?: string;
  /** Hint shown briefly if user releases before completing the hold */
  earlyReleaseHint?: string;
  /** Duration in seconds to hold before firing onConfirm (default 5) */
  holdSeconds?: number;
  /** Fired once the user holds continuously for the full holdSeconds */
  onConfirm: () => void;
  /** Compact inline button (for file/cart item rows) */
  compact?: boolean;
  /** Stretch to 100% container width */
  fullWidth?: boolean;
  /** Optional custom icon */
  icon?: React.ReactNode;
  disabled?: boolean;
  style?: React.CSSProperties;
  'aria-label'?: string;
}

export const HoldToDeleteButton: React.FC<HoldToDeleteButtonProps> = ({
  label = 'Hold 5s to delete',
  holdingLabel = 'Keep holding',
  earlyReleaseHint = 'Hold full 5s to delete',
  holdSeconds = 5,
  onConfirm,
  compact = false,
  fullWidth = false,
  icon,
  disabled = false,
  style,
  'aria-label': ariaLabel,
}) => {
  const durationMs = Math.max(1000, Math.round(holdSeconds * 1000));
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1
  const [remainingSec, setRemainingSec] = useState(holdSeconds);
  const [hint, setHint] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef<boolean>(false);
  const hintTimerRef = useRef<number | null>(null);

  const stopHold = useCallback(
    (wasCompleted = false) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const wasHolding = startRef.current > 0 && !firedRef.current;
      startRef.current = 0;
      setHolding(false);
      setProgress(0);
      setRemainingSec(holdSeconds);

      if (!wasCompleted && wasHolding) {
        setHint(earlyReleaseHint);
        if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = window.setTimeout(() => setHint(null), 1600);
      }
    },
    [earlyReleaseHint, holdSeconds]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const startHold = useCallback(() => {
    if (disabled || holding) return;
    if (hintTimerRef.current) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHint(null);
    firedRef.current = false;
    startRef.current = performance.now();
    setHolding(true);
    setProgress(0);
    setRemainingSec(holdSeconds);

    const tick = (now: number) => {
      if (!startRef.current) return;
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      const rem = Math.max(0, (durationMs - elapsed) / 1000);
      setProgress(pct);
      setRemainingSec(rem);

      if (pct >= 1) {
        firedRef.current = true;
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(25);
          } catch {}
        }
        stopHold(true);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, durationMs, holdSeconds, holding, onConfirm, stopHold]);

  const activeText = holding
    ? `${holdingLabel} ${remainingSec.toFixed(1)}s`
    : hint || label;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel || label}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        try {
          (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
        } catch {}
        startHold();
      }}
      onPointerUp={() => stopHold(false)}
      onPointerCancel={() => stopHold(false)}
      onLostPointerCapture={() => {
        if (holding) stopHold(false);
      }}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          stopHold(false);
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: compact ? 6 : 8,
        minHeight: compact ? 38 : 44,
        padding: compact ? '0 12px' : '0 16px',
        width: fullWidth ? '100%' : undefined,
        borderRadius: 'var(--pk-radius-btn)',
        border: holding ? '1.5px solid var(--pk-red)' : '1px solid #F0C4C2',
        background: '#FFF5F5',
        color: progress > 0.45 ? '#FFFFFF' : 'var(--pk-red)',
        fontWeight: 700,
        fontSize: compact ? 12 : 14,
        lineHeight: 1.15,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        transition: 'border-color 140ms ease, color 120ms ease',
        ...style,
      }}
    >
      {/* Real-time progress bar filling inside the button (composite transform only) */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'var(--pk-red)',
          transformOrigin: 'left center',
          transform: `scaleX(${progress})`,
          willChange: 'transform',
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'inline-flex',
          alignItems: 'center',
          gap: compact ? 5 : 7,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {icon ?? <Trash2 size={compact ? 14 : 16} />}
        <span>{activeText}</span>
      </span>
    </button>
  );
};
