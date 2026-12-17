import { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
  Home,
  LocateFixed,
  MapPin,
  ShoppingBag,
  Upload,
  User,
  WifiOff,
} from 'lucide-react';
import { formatINR, getDictionary } from '@printkarr/core';
import { BottomSheet, Button, Karru, RollingPrice } from '@printkarr/ui';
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
    location,
    setLocSheetOpen,
    config,
    online,
  } = useApp();

  const cycleLang = () => {
    setLang(lang === 'hinglish' ? 'en' : lang === 'en' ? 'gu' : 'hinglish');
  };

  const dotColor = !location.serviceable
    ? 'var(--pk-red)'
    : config.shopStatus === 'busy'
      ? 'var(--pk-highlighter-dark)'
      : config.shopStatus === 'closed'
        ? 'var(--pk-grey)'
        : 'var(--pk-green)';

  const subLabel = !location.serviceable
    ? 'Abhi yahan nahi aate'
    : location.id === 'pickup'
      ? 'Self-pickup at Chala Hub · ₹0'
      : config.etaText;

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
          borderBottom: '1px solid var(--pk-line)',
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 58, padding: '0 16px', gap: 8 }}>
            <button
              type="button"
              onClick={() => setLocSheetOpen(true)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'center',
                minHeight: 44,
                minWidth: 0,
                border: 0,
                background: 'transparent',
                padding: 0,
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 15, fontWeight: 700, color: 'var(--pk-ink)', maxWidth: 230 }}>
                <MapPin size={16} strokeWidth={2} color="#2440E6" style={{ flexShrink: 0 }} aria-hidden="true" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{location.label}</span>
                <ChevronDown size={14} strokeWidth={2} color="#555B6B" style={{ flexShrink: 0 }} aria-hidden="true" />
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 2, fontSize: 12, color: 'var(--pk-grey)' }}>
                <span style={{ width: 7, height: 7, borderRadius: 99, background: dotColor, display: 'inline-block', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subLabel}</span>
              </span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                onClick={cycleLang}
                aria-label="Switch language"
                style={{
                  minWidth: 44,
                  minHeight: 44,
                  padding: '0 10px',
                  borderRadius: 12,
                  border: '1px solid var(--pk-line)',
                  background: 'var(--pk-mist)',
                  color: 'var(--pk-ink)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {lang === 'gu' ? 'ગુજ' : lang === 'en' ? 'EN' : 'Hi'}
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'account' })}
                aria-label="Account"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 99,
                  border: 0,
                  background: 'var(--pk-mist)',
                  color: 'var(--pk-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <User size={18} strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

export function StickyCartBar({ bottomOffset = 84 }: { bottomOffset?: number }) {
  const { cart, cartItemCount, cartEstimate, navigate, route, lang } = useApp();
  const dict = getDictionary(lang);

  if (cartItemCount <= 0 || route.name === 'cart' || route.name === 'settings') return null;

  const itemNames: string[] = [
    ...cart.files.map((f) => f.name.replace(/\.[^.]+$/, '')),
    ...cart.products.map((p) => (p.qty > 1 ? `${p.name} ×${p.qty}` : p.name)),
  ];
  const primaryLabel =
    itemNames.length <= 1
      ? itemNames[0] || '1 item'
      : `${itemNames[0]} + ${itemNames.length - 1} more`;

  const countParts: string[] = [];
  if (cart.files.length > 0) countParts.push(`${cart.files.length} ${cart.files.length === 1 ? 'print' : 'prints'}`);
  const prodCount = cart.products.reduce((s, p) => s + p.qty, 0);
  if (prodCount > 0) countParts.push(`${prodCount} ${prodCount === 1 ? 'item' : 'items'}`);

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
      <button
        type="button"
        onClick={() => navigate({ name: 'cart' }, 'push')}
        aria-live="polite"
        className="pk-shimmer"
        style={{
          pointerEvents: 'auto',
          width: '100%',
          minHeight: 58,
          padding: '8px 14px',
          borderRadius: 14,
          border: 0,
          background: 'var(--pk-ink)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          boxShadow: '0 8px 24px rgba(20, 22, 31, 0.28)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          {/* Stacked mini previews showing what's inside the cart */}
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
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 1 }}>
              <RollingPrice
                value={formatINR(cartEstimate.itemsSubtotal)}
                style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}
              />
              <span className="pk-num" style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)' }}>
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
          {dict.app.viewCart}
          <ChevronRight size={14} strokeWidth={2.5} aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}

export function BottomNav() {
  const { route, navigate, lang } = useApp();
  const dict = getDictionary(lang);

  const items = [
    { key: 'home' as const, label: dict.nav.home, Icon: Home, active: route.name === 'home' },
    { key: 'shop' as const, label: dict.nav.shop, Icon: ShoppingBag, active: route.name === 'shop' || route.name === 'product' },
    { key: 'upload' as const, label: dict.nav.upload, Icon: Upload, active: route.name === 'upload' },
    { key: 'orders' as const, label: dict.nav.orders, Icon: FileText, active: route.name === 'orders' || route.name === 'track' },
    { key: 'account' as const, label: dict.nav.account, Icon: User, active: route.name === 'account' || route.name === 'help' },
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
  const { locSheetOpen, setLocSheetOpen, location, setLocation, setDeliveryMode, showToast, config } = useApp();
  const [gpsMsg, setGpsMsg] = useState('');
  const [showUnserviceable, setShowUnserviceable] = useState(false);

  const useGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg('GPS unavailable on this device. Choose an area below.');
      return;
    }
    setGpsMsg('Checking your location…');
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
          setGpsMsg(`Abhi yahan nahi aate (${km} km from Chala, Vapi).`);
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
      title="Select delivery area"
      subtitle="Vapi & Daman · PrintKarr Chala Hub"
      onClose={() => setLocSheetOpen(false)}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Button variant="primary" fullWidth onClick={useGps}>
          <LocateFixed size={18} strokeWidth={2} aria-hidden="true" />
          <span>Location use karo</span>
        </Button>

        {gpsMsg ? (
          <p role="status" style={{ margin: 0, fontSize: 12, color: 'var(--pk-grey)' }}>
            {gpsMsg}
          </p>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
          {LOCALITY_OPTIONS.map((opt) => {
            const active = location.id === opt.id;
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
                  minHeight: 48,
                  padding: '8px 12px',
                  borderRadius: 12,
                  border: active ? '1.5px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                  background: active ? 'var(--pk-cobalt-soft)' : 'var(--pk-paper)',
                  color: 'var(--pk-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 600 }}>{opt.label}</span>
                <span className="pk-num" style={{ fontSize: 12, color: 'var(--pk-grey)', flexShrink: 0 }}>
                  {opt.km === 0 ? '₹0' : `~${opt.km} km`}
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
            Mera area list mein nahi hai
          </button>
        </div>

        {showUnserviceable && (
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--pk-ink)' }}>Abhi yahan nahi aate</p>
            <p style={{ margin: '4px 0 12px', fontSize: 13, color: 'var(--pk-grey)' }}>
              Apna area WhatsApp par bhej do — delivery shuru hote hi notify karenge.
            </p>
            <a
              href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent('Hi PrintKarr, please notify me when delivery starts in my area.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="pk-btn pk-btn--primary"
              style={{ width: '100%' }}
            >
              WhatsApp par notify karo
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
