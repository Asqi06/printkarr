import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Home,
  LocateFixed,
  MapPin,
  ShoppingBag,
  Trash2,
  Upload,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { calculateDeliveryQuote, estimateOrderEta, formatINR } from '@printkarr/core';
import { BottomSheet, Button, HoldToDeleteButton, Karru, RollingPrice } from '@printkarr/ui';
import { useApp, type LocationState } from '../store';

const LOCALITY_OPTIONS: ReadonlyArray<LocationState> = [
  { id: 'pickup', label: 'Chala Hub Self-Pickup (₹0)', km: 0, zone: 'vapi', serviceable: true },
  { id: 'chala', label: 'Chala / Sarjan Residency', km: 1.0, zone: 'vapi', serviceable: true },
  { id: 'rofel', label: 'ROFEL / Namdha Hostels', km: 2.2, zone: 'vapi', serviceable: true },
  { id: 'gunjan', label: 'Gunjan / Koparli Road', km: 2.8, zone: 'vapi', serviceable: true },
  { id: 'station', label: 'Vapi Railway Station / Bazar', km: 3.6, zone: 'vapi', serviceable: true },
  { id: 'gidc', label: 'GIDC Phase 1–3 / VIA', km: 4.5, zone: 'vapi', serviceable: true },
  { id: 'chanod', label: 'Chanod Colony / Dungra', km: 6.2, zone: 'vapi', serviceable: true },
  { id: 'daman_nani', label: 'Nani Daman / Kachigam', km: 9.5, zone: 'daman', serviceable: true },
  { id: 'daman_moti', label: 'Moti Daman / Fort', km: 13.5, zone: 'daman', serviceable: true },
];

export function AppHeader({
  showBack = false,
  title,
}: {
  showBack?: boolean;
  title?: string;
}) {
  const {
    goBack,
    navigate,
    lang,
    setLang,
    t,
    location,
    setLocSheetOpen,
    config,
    online,
    user,
    savedAddress,
  } = useApp();

  const cycleLang = () => {
    setLang(lang === 'en' ? 'gu' : lang === 'gu' ? 'hinglish' : 'en');
  };

  const eta = estimateOrderEta({
    status: 'CONFIRMED',
    pages: 10,
    copies: 1,
    printType: 'bw',
    binding: 'none',
    deliveryMode: location.id === 'pickup' ? 'pickup' : 'address',
    fallbackKm: location.km,
    shopStatus: config.shopStatus,
  });

  const dotColor = !location.serviceable
    ? 'var(--pk-red)'
    : config.shopStatus === 'busy'
      ? 'var(--pk-highlighter-dark)'
      : config.shopStatus === 'closed'
        ? 'var(--pk-grey)'
        : 'var(--pk-green)';

  const etaHeadline = !location.serviceable
    ? 'Outside service area'
    : config.shopStatus === 'closed'
      ? 'Opens at 8:00 AM'
      : `${eta.minEtaMinutes}–${eta.maxEtaMinutes} ${t.app.mins}`;

  const etaTopLabel = !location.serviceable
    ? 'Vapi & Daman only'
    : location.id === 'pickup'
      ? t.app.pickupReadyIn
      : t.app.deliveringIn;

  const displayAddress = savedAddress?.address
    ? `${location.label} · ${savedAddress.address.slice(0, 18)}`
    : location.label;

  return (
    <>
      {!online && (
        <div
          role="alert"
          style={{
            background: 'var(--pk-ink)',
            color: '#FFFFFF',
            padding: '10px 14px',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <Karru pose="confused" size={38} label="Offline" />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <WifiOff size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>You are offline. Reconnect to upload or pay.</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              minHeight: 34,
              padding: '0 10px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.35)',
              background: 'transparent',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            Retry
          </button>
        </div>
      )}

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 25,
          background: 'var(--pk-paper)',
          borderBottom: showBack ? '1px solid var(--pk-border-soft)' : 'none',
        }}
      >
        {showBack ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, padding: '0 8px 0 6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  border: 0,
                  background: 'transparent',
                  color: 'var(--pk-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
              </button>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {title || 'PrintKarr'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'help' })}
              style={{
                minHeight: 44,
                padding: '0 12px',
                borderRadius: 12,
                border: 0,
                background: 'transparent',
                color: 'var(--pk-grey)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Help
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 62, padding: '8px 16px 4px', gap: 10 }}>
            <button
              type="button"
              onClick={() => setLocSheetOpen(true)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'center',
                minHeight: 46,
                minWidth: 0,
                flex: 1,
                border: 0,
                background: 'transparent',
                padding: 0,
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: 'var(--pk-grey)', letterSpacing: '0.01em' }}>
                <span style={{ width: 7, height: 7, borderRadius: 99, background: dotColor, display: 'inline-block', flexShrink: 0 }} />
                <span>{etaTopLabel}</span>
              </span>
              <span className="pk-num" style={{ fontSize: 18, fontWeight: 800, color: 'var(--pk-ink)', lineHeight: 1.15, marginTop: 1, fontFamily: 'var(--font-heading)', letterSpacing: '-0.02em' }}>
                {etaHeadline}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 1, fontSize: 12, fontWeight: 600, color: 'var(--pk-cobalt)', maxWidth: '100%' }}>
                <MapPin size={12} strokeWidth={2.2} style={{ flexShrink: 0 }} aria-hidden="true" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayAddress}</span>
                <ChevronDown size={12} strokeWidth={2.4} style={{ flexShrink: 0 }} aria-hidden="true" />
              </span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <button
                type="button"
                onClick={cycleLang}
                aria-label="Switch language"
                style={{
                  minWidth: 42,
                  minHeight: 40,
                  padding: '0 10px',
                  borderRadius: 12,
                  border: '1px solid var(--pk-border-soft)',
                  background: 'var(--pk-canvas)',
                  color: 'var(--pk-ink)',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {lang === 'gu' ? 'ગુજ' : lang === 'en' ? 'EN' : 'Hi'}
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'account' })}
                aria-label={t.nav.account}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  border: user ? '1.5px solid var(--pk-cobalt)' : '1px solid var(--pk-border-soft)',
                  background: user ? 'var(--pk-cobalt)' : 'var(--pk-canvas)',
                  color: user ? '#FFFFFF' : 'var(--pk-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 800,
                }}
              >
                {user?.name ? user.name.trim()[0].toUpperCase() : <User size={18} strokeWidth={1.85} aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

export function StickyCartBar({ bottomOffset = 84 }: { bottomOffset?: number }) {
  const { cart, cartItemCount, cartEstimate, clearCart, navigate, route, showToast, t } = useApp();
  const [clearRevealed, setClearRevealed] = useState(false);
  const [dragX, setDragX] = useState(0);
  const startXRef = useRef<number | null>(null);

  if (cartItemCount <= 0 || route.name === 'cart' || route.name === 'settings') return null;

  const itemNames: string[] = [
    ...cart.files.map((f) => f.name.replace(/\.[^.]+$/, '')),
    ...cart.products.map((p) => (p.qty > 1 ? `${p.name} ×${p.qty}` : p.name)),
  ];
  const primaryLabel =
    itemNames.length <= 1
      ? itemNames[0] || `1 ${t.app.item}`
      : `${itemNames[0]} + ${itemNames.length - 1}`;

  const countParts: string[] = [];
  if (cart.files.length > 0) countParts.push(`${cart.files.length} ${cart.files.length === 1 ? 'print' : 'prints'}`);
  const prodCount = cart.products.reduce((s, p) => s + p.qty, 0);
  if (prodCount > 0) countParts.push(`${prodCount} ${prodCount === 1 ? t.app.item : t.app.items}`);

  const previewThumbs = cart.products.slice(0, 2);

  return (
    <div
      className="pk-anim-bar-in"
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: bottomOffset,
        width: '100%',
        maxWidth: 'var(--pk-max-width)',
        padding: '0 12px',
        zIndex: 28,
        pointerEvents: 'none',
      }}
    >
      {clearRevealed ? (
        <div
          style={{
            pointerEvents: 'auto',
            width: '100%',
            minHeight: 58,
            padding: '8px 10px',
            borderRadius: 14,
            background: '#FFF5F5',
            border: '1.5px solid #F0C4C2',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 8px 24px rgba(179, 38, 30, 0.2)',
          }}
        >
          <HoldToDeleteButton
            holdSeconds={5}
            fullWidth
            label={t.app.holdClearCart}
            holdingLabel={t.app.keepHolding}
            earlyReleaseHint={t.app.holdFullHint}
            onConfirm={() => {
              clearCart();
              setClearRevealed(false);
              showToast('Cart cleared', 'info');
            }}
          />
          <button
            type="button"
            aria-label="Cancel clear cart"
            onClick={() => setClearRevealed(false)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              border: '1px solid var(--pk-line)',
              background: '#FFFFFF',
              color: 'var(--pk-ink)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div
          onPointerDown={(e) => {
            startXRef.current = e.clientX;
            setDragX(0);
          }}
          onPointerMove={(e) => {
            if (startXRef.current === null) return;
            const dx = e.clientX - startXRef.current;
            if (dx < 0) setDragX(Math.max(-96, dx));
          }}
          onPointerUp={() => {
            if (dragX <= -48) {
              setClearRevealed(true);
            }
            startXRef.current = null;
            setDragX(0);
          }}
          onPointerCancel={() => {
            startXRef.current = null;
            setDragX(0);
          }}
          style={{
            pointerEvents: 'auto',
            position: 'relative',
            borderRadius: 14,
            overflow: 'hidden',
            background: 'var(--pk-red)',
            boxShadow: '0 8px 24px rgba(20, 22, 31, 0.28)',
            touchAction: 'pan-y',
          }}
        >
          {/* Red swipe-reveal backdrop */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingRight: 16,
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              gap: 6,
            }}
          >
            <Trash2 size={15} />
            <span>Clear</span>
          </div>

          <div
            style={{
              position: 'relative',
              transform: `translateX(${dragX}px)`,
              transition: dragX === 0 ? 'transform 180ms cubic-bezier(0.23, 1, 0.32, 1)' : 'none',
              background: 'var(--pk-ink)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 8px 6px 12px',
              minHeight: 58,
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (Math.abs(dragX) < 10) navigate({ name: 'cart' }, 'push');
              }}
              aria-live="polite"
              className="pk-shimmer"
              style={{
                flex: 1,
                minWidth: 0,
                border: 0,
                background: 'transparent',
                color: '#FFFFFF',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                  {cart.files.length > 0 && (
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'var(--pk-cobalt)',
                        color: '#FFFFFF',
                        border: '2px solid var(--pk-ink)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <FileText size={16} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                  )}
                  {previewThumbs.map((p, idx) => (
                    <img
                      key={`${p.id}_${p.language}`}
                      src={p.image}
                      alt=""
                      width={34}
                      height={34}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        objectFit: 'cover',
                        border: '2px solid var(--pk-ink)',
                        marginLeft: idx > 0 || cart.files.length > 0 ? -10 : 0,
                        background: '#FFFFFF',
                      }}
                    />
                  ))}
                  {cart.files.length === 0 && previewThumbs.length === 0 && (
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'rgba(255,255,255,0.12)',
                        color: 'var(--pk-highlighter)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ShoppingBag size={17} strokeWidth={2} aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div style={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'rgba(255,255,255,0.88)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {primaryLabel}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginTop: 1 }}>
                    <RollingPrice
                      value={formatINR(cartEstimate.itemsSubtotal)}
                      style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}
                    />
                    <span className="pk-num" style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', whiteSpace: 'nowrap' }}>
                      · {countParts.join(' · ')}
                    </span>
                  </div>
                </div>
              </div>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '7px 10px',
                  borderRadius: 10,
                  background: 'var(--pk-highlighter)',
                  color: 'var(--pk-ink)',
                  fontSize: 12,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {t.app.viewCart}
                <ChevronRight size={14} strokeWidth={2.5} aria-hidden="true" />
              </span>
            </button>

            {/* Quick clear trigger (or swipe left on the entire bar) */}
            <button
              type="button"
              aria-label={t.app.slideToClear}
              title={t.app.slideToClear}
              onClick={() => setClearRevealed(true)}
              style={{
                width: 34,
                height: 40,
                borderRadius: 10,
                border: 0,
                background: 'rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.78)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function BottomNav() {
  const { route, navigate, t } = useApp();

  const items = [
    { key: 'home' as const, label: t.nav.home, Icon: Home, active: route.name === 'home' },
    { key: 'shop' as const, label: t.nav.shop, Icon: ShoppingBag, active: route.name === 'shop' || route.name === 'product' },
    { key: 'upload' as const, label: t.nav.upload, Icon: Upload, active: route.name === 'upload' },
    { key: 'orders' as const, label: t.nav.orders, Icon: FileText, active: route.name === 'orders' || route.name === 'track' },
    { key: 'account' as const, label: t.nav.account, Icon: User, active: route.name === 'account' || route.name === 'help' },
  ];

  const activeIdx = Math.max(0, items.findIndex((x) => x.active));
  const ActiveIcon = items[activeIdx].Icon;

  return (
    <nav
      aria-label="App navigation"
      style={{
        position: 'fixed',
        bottom: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: 'var(--pk-max-width)',
        height: 76,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        zIndex: 30,
        pointerEvents: 'none',
      }}
    >
      {/* Dynamic Sliding Curved-Notch Background SVG (concave valley glides under whichever tab is active!) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 66,
          overflow: 'hidden',
          filter: 'drop-shadow(0 -3px 10px rgba(20, 22, 31, 0.08))',
          pointerEvents: 'none',
        }}
      >
        <div
          className="pk-nav-notch-track"
          style={{
            position: 'absolute',
            left: '-100%',
            top: 0,
            width: '300%',
            height: '100%',
            // Center of 300% strip sits at index 2 (middle slot). Each tab is 20% of bar = 6.6667% of 300% strip!
            transform: `translateX(${(activeIdx - 2) * (20 / 3)}%)`,
          }}
        >
          <svg
            viewBox="0 0 1200 66"
            preserveAspectRatio="none"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            {/* White bar with smooth concave U-valley cutout centered at x=600 */}
            <path
              d="M0,10 L515,10 C542,10 550,12 560,26 C570,40 582,47 600,47 C618,47 630,40 640,26 C650,12 658,10 685,10 L1200,10 L1200,66 L0,66 Z"
              fill="#FFFFFF"
            />
            {/* Crisp hairline stroke along the top edge & curve */}
            <path
              d="M0,10 L515,10 C542,10 550,12 560,26 C570,40 582,47 600,47 C618,47 630,40 640,26 C650,12 658,10 685,10 L1200,10"
              fill="none"
              stroke="#D9DCE5"
              strokeWidth="1.4"
            />
          </svg>
        </div>
      </div>

      {/* Floating Cobalt Active Box gliding & squashing/stretching into the curved notch */}
      <div
        aria-hidden="true"
        className="pk-nav-notch-track"
        style={{
          position: 'absolute',
          left: 0,
          bottom: 24,
          width: '20%',
          display: 'flex',
          justifyContent: 'center',
          transform: `translateX(${activeIdx * 100}%)`,
          pointerEvents: 'none',
          zIndex: 2,
        }}
      >
        <span
          key={activeIdx}
          className="pk-nav-pill-squash"
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'var(--pk-cobalt)',
            color: '#FFFFFF',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 6px 16px rgba(36, 64, 230, 0.34)',
          }}
        >
          <ActiveIcon size={22} strokeWidth={2.1} aria-hidden="true" />
        </span>
      </div>

      {/* 5 Interactive Tab Buttons */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          alignItems: 'end',
          height: '100%',
          pointerEvents: 'auto',
        }}
      >
        {items.map((item) => {
          const Icon = item.Icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigate({ name: item.key }, 'tab')}
              aria-current={item.active ? 'page' : undefined}
              style={{
                border: 0,
                background: 'transparent',
                minHeight: 56,
                paddingBottom: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 4,
                color: item.active ? 'var(--pk-cobalt)' : 'var(--pk-grey)',
                fontWeight: item.active ? 700 : 500,
              }}
            >
              <span
                style={{
                  opacity: item.active ? 0 : 1,
                  transform: item.active ? 'translateY(-8px) scale(0.8)' : 'translateY(0) scale(1)',
                  transition: 'opacity 160ms cubic-bezier(0.23, 1, 0.32, 1), transform 180ms cubic-bezier(0.23, 1, 0.32, 1)',
                  display: 'inline-flex',
                }}
              >
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span
                style={{
                  fontSize: 11,
                  lineHeight: 1,
                  transition: 'color 160ms ease',
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function LocationModal() {
  const { locSheetOpen, setLocSheetOpen, location, setLocation, setDeliveryMode, showToast, config, savedAddress, t } = useApp();
  const [gpsMsg, setGpsMsg] = useState('');
  const [showUnserviceable, setShowUnserviceable] = useState(false);

  const useGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg('GPS unavailable on this device. Choose an area below.');
      return;
    }
    setGpsMsg(t.app.locating);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const R = 6371;
        const dLat = ((lat - 20.3872) * Math.PI) / 180;
        const dLng = ((lng - 72.8885) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((20.3872 * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
        const km = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;

        if (km > 18) {
          setShowUnserviceable(true);
          setGpsMsg(`Outside current delivery zone (${km} km from Chala, Vapi).`);
          setLocation({ id: 'outside', label: 'Outside Vapi/Daman', km, zone: 'vapi', serviceable: false });
          return;
        }
        const label = km <= 2 ? 'Chala, Vapi' : km <= 8 ? `Vapi (~${km} km)` : `Daman (~${km} km)`;
        setLocation({ id: 'gps', label, km, zone: km > 7.5 ? 'daman' : 'vapi', serviceable: true, lat, lng });
        setDeliveryMode('address');
        setGpsMsg('');
        setLocSheetOpen(false);
        showToast(`Location set: ${label}`, 'success');
      },
      () => setGpsMsg('Permission denied. Choose an area from the list below.'),
      { timeout: 7000 }
    );
  };

  return (
    <BottomSheet
      open={locSheetOpen}
      title={t.app.chooseArea}
      subtitle="Vapi & Daman · PrintKarr Chala Hub"
      onClose={() => setLocSheetOpen(false)}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Button variant="primary" fullWidth onClick={useGps}>
          <LocateFixed size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t.app.useGps}</span>
        </Button>

        {savedAddress?.address && (
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--pk-green-soft)', border: '1px solid rgba(11,122,68,0.22)', fontSize: 12, color: 'var(--pk-green)' }}>
            <strong style={{ display: 'block', marginBottom: 2 }}>{t.app.savedDetails}</strong>
            <span>{savedAddress.name ? `${savedAddress.name} · ` : ''}{savedAddress.address} ({savedAddress.pin})</span>
          </div>
        )}

        {gpsMsg ? (
          <p role="status" style={{ margin: 0, fontSize: 12, color: 'var(--pk-grey)' }}>
            {gpsMsg}
          </p>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
          {LOCALITY_OPTIONS.map((opt) => {
            const active = location.id === opt.id;
            const optEta = estimateOrderEta({
              status: 'CONFIRMED',
              pages: 10,
              copies: 1,
              printType: 'bw',
              binding: 'none',
              deliveryMode: opt.id === 'pickup' ? 'pickup' : 'address',
              fallbackKm: opt.km,
              shopStatus: config.shopStatus,
            });
            const feeRes = calculateDeliveryQuote({
              mode: opt.id === 'pickup' ? 'pickup' : 'address',
              subtotal: 0,
              distanceKm: opt.km,
              config: config.pricing.delivery,
            });
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setLocation(opt);
                  setDeliveryMode(opt.id === 'pickup' ? 'pickup' : 'address');
                  setLocSheetOpen(false);
                  showToast(`Area set: ${opt.label}`, 'success');
                }}
                style={{
                  width: '100%',
                  minHeight: 54,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: active ? '1.5px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                  background: active ? 'var(--pk-cobalt-soft)' : 'var(--pk-paper)',
                  color: 'var(--pk-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {opt.label}
                  </span>
                  <span className="pk-num" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--pk-grey)', marginTop: 2 }}>
                    <Clock size={11} aria-hidden="true" />
                    <span>{optEta.minEtaMinutes}–{optEta.maxEtaMinutes} {t.app.mins}</span>
                    {opt.km > 0 ? <span>· ~{opt.km} km</span> : null}
                  </span>
                </div>
                <span
                  className="pk-num"
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: 8,
                    background: opt.km === 0 ? 'var(--pk-green-soft)' : 'var(--pk-mist)',
                    color: opt.km === 0 ? 'var(--pk-green)' : 'var(--pk-ink)',
                    flexShrink: 0,
                  }}
                >
                  {opt.km === 0 ? t.app.freePickup : formatINR(feeRes.deliveryFee ?? 20)}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowUnserviceable((v) => !v)}
            style={{
              width: '100%',
              minHeight: 46,
              padding: '8px 12px',
              borderRadius: 12,
              border: '1px dashed var(--pk-line)',
              background: 'var(--pk-mist)',
              color: 'var(--pk-grey)',
              fontSize: 13,
              fontWeight: 600,
              textAlign: 'left',
            }}
          >
            My area is not listed
          </button>
        </div>

        {showUnserviceable && (
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--pk-ink)' }}>Not delivering here yet</p>
            <p style={{ margin: '4px 0 12px', fontSize: 13, color: 'var(--pk-grey)' }}>
              Send your area on WhatsApp — we will notify you as soon as we start delivering there.
            </p>
            <a
              href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent('Hi PrintKarr, please notify me when delivery starts in my area.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="pk-btn pk-btn--primary"
              style={{ width: '100%' }}
            >
              Notify me on WhatsApp
            </a>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

export function ToastBanner() {
  const { toast } = useApp();
  if (!toast) return null;

  const bg =
    toast.tone === 'success'
      ? 'var(--pk-green)'
      : toast.tone === 'error'
        ? 'var(--pk-red)'
        : 'var(--pk-ink)';

  return (
    <div
      key={toast.id}
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className="pk-anim-bar-in"
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 136,
        width: 'calc(100% - 32px)',
        maxWidth: 'calc(var(--pk-max-width) - 32px)',
        background: bg,
        color: '#FFFFFF',
        padding: '12px 14px',
        borderRadius: 12,
        fontSize: 13,
        fontWeight: 600,
        zIndex: 50,
        boxShadow: '0 6px 20px rgba(20, 22, 31, 0.22)',
      }}
    >
      {toast.text}
    </div>
  );
}
