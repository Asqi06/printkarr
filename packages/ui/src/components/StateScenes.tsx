import { useEffect, useState } from 'react';
import { Karru } from './Karru';

/**
 * 1. Rolling Price Digits — subtle transform+opacity roll on price changes (Master Prompt §4)
 */
export function RollingPrice({
  value,
  style,
  className = '',
}: {
  value: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <span key={value} className={`pk-num pk-anim-digit-roll ${className}`.trim()} style={style}>
      {value}
    </span>
  );
}

/**
 * 2. Uploading Scene — Pages feeding into printer with real percentage
 */
export function UploadingPrinterScene({ progress, fileName }: { progress: number; fileName: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 10, background: 'var(--pk-mist)' }}>
      <Karru pose="printing" size={56} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
          <span style={{ fontWeight: 600, color: 'var(--pk-cobalt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Uploading {fileName}
          </span>
          <span className="pk-num" style={{ fontWeight: 700, flexShrink: 0 }}>{progress}%</span>
        </div>
        <div style={{ height: 6, borderRadius: 99, background: '#FFFFFF', border: '1px solid var(--pk-line)', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: '100%',
              transform: `scaleX(${Math.max(0, Math.min(1, progress / 100))})`,
              transformOrigin: 'left center',
              background: 'var(--pk-cobalt)',
              transition: 'transform 150ms ease-out',
            }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * 3. Counting Pages Scene — flipping sheets + number counting up cleanly (<900ms)
 */
export function CountingPagesBadge({ targetPages }: { targetPages: number }) {
  const [shown, setShown] = useState(Math.max(1, Math.min(targetPages, 1)));

  useEffect(() => {
    const end = Math.max(1, targetPages);
    if (end <= 1) {
      setShown(1);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShown(end);
      return;
    }
    let frame = 0;
    const steps = Math.min(12, end);
    const interval = setInterval(() => {
      frame += 1;
      const val = Math.min(end, Math.round((frame / steps) * end));
      setShown(val);
      if (frame >= steps) clearInterval(interval);
    }, 55);
    return () => clearInterval(interval);
  }, [targetPages]);

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="10" height="13" rx="1.5" fill="#F3F4F8" stroke="#14161F" strokeWidth="1.5" />
        <rect x="5" y="3" width="10" height="13" rx="1.5" fill="#FFFFFF" stroke="#2440E6" strokeWidth="1.5" className={shown < targetPages ? 'pk-anim-flip' : undefined} />
      </svg>
      <span className="pk-num" style={{ fontWeight: 700, fontSize: 12, color: 'var(--pk-ink)' }}>
        {shown} {shown === 1 ? 'page' : 'pages'}
      </span>
    </span>
  );
}

/**
 * 4. Add-to-Cart Sheet Fold Drop — non-blocking transient visual dropping toward Cart Bar (640ms)
 */
export function AddToCartFoldBadge({ triggerKey }: { triggerKey: number }) {
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (!triggerKey) return;
    setVisibleKey(triggerKey);
    const t = setTimeout(() => {
      setVisibleKey((cur) => (cur === triggerKey ? 0 : cur));
    }, 680);
    return () => clearTimeout(t);
  }, [triggerKey]);

  if (!visibleKey) return null;
  return (
    <div
      key={visibleKey}
      aria-hidden="true"
      className="pk-anim-fold-drop"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 240,
        zIndex: 60,
        width: 44,
        height: 54,
      }}
    >
      <svg width="44" height="54" viewBox="0 0 44 54" fill="none">
        <path d="M4 4 H30 L40 14 V50 H4 V4 Z" fill="#FFFFFF" stroke="#14161F" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M30 4 V14 H40 Z" fill="#2440E6" stroke="#14161F" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/**
 * 5. Payment Processing Calm Loop — "Don't close this screen"
 */
export function PaymentProcessingBanner() {
  return (
    <div
      role="status"
      aria-live="assertive"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(20, 22, 31, 0.52)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="pk-card"
        style={{
          width: '100%',
          maxWidth: 320,
          padding: '24px 20px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <Karru pose="waiting" size={82} />
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="pk-anim-pay-dot" style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--pk-cobalt)' }} />
          <span className="pk-anim-pay-dot" style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--pk-cobalt)', animationDelay: '200ms' }} />
          <span className="pk-anim-pay-dot" style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--pk-cobalt)', animationDelay: '400ms' }} />
        </div>
        <div>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)' }}>Verifying payment</p>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--pk-grey)' }}>
            Don&apos;t close this screen
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * 6. Success Stamp — Crisp cobalt/green ink stamp lands: "Order confirmed"
 */
export function OrderConfirmedStamp({ orderId }: { orderId: string }) {
  return (
    <div
      className="pk-anim-stamp"
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '6px 14px',
        border: '2px solid var(--pk-green)',
        borderRadius: 6,
        color: 'var(--pk-green)',
        background: 'var(--pk-green-soft)',
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.02em' }}>Order confirmed</span>
      <span className="pk-num" style={{ fontSize: 11, fontWeight: 600 }}>{orderId}</span>
    </div>
  );
}

/**
 * 7. Real-Status Tracker Scene — Printer / Scooter / Doorstep celebrating tied to real order status
 */
export function OrderStatusScene({ status }: { status: string }) {
  const isDelivered = status === 'DELIVERED';
  const isOnTheWay = ['OUT_FOR_DELIVERY', 'RIDER_ASSIGNED', 'READY_FOR_PICKUP'].includes(status);
  const isPrinting = ['PRINT_QUEUE', 'PRINTING', 'PRINTED'].includes(status);

  const pose = isDelivered
    ? 'celebrating'
    : isOnTheWay
      ? 'riding-scooter'
      : isPrinting
        ? 'printing'
        : 'waving';

  const caption = isDelivered
    ? 'Delivered safely to your doorstep'
    : isOnTheWay
      ? 'Rider is on the way from Chala, Vapi'
      : isPrinting
        ? 'Printing and checking your pages now'
        : 'Order received at Chala print desk';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 12px', borderRadius: 12, background: 'var(--pk-mist)' }}>
      <Karru pose={pose} size={80} label={caption} />
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--pk-ink)' }}>{caption}</p>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>
          Status updates automatically as your print moves forward.
        </p>
      </div>
    </div>
  );
}
