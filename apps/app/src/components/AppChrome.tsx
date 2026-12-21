import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronDown,
  Clock,
  FileText,
  Home,
  LocateFixed,
  MapPin,
  Mic,
  ScanLine,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  Upload,
  User,
  WifiOff,
  X,
  Zap,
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

const HOME_SEARCH_HINTS = [
  'Custom sticker sheets',
  'Spiral bound project',
  'Admit card print',
  'Aarti Sangrah',
  'Glossy photo prints',
];

export function AppHeader({
  showBack = false,
  title,
}: {
  showBack?: boolean;
  title?: string;
}) {
  const {
    route,
    goBack,
    navigate,
    lang,
    setLang,
    t,
    location,
    setLocation,
    deliveryMode,
    setDeliveryMode,
    setLocSheetOpen,
    setRatesSheetOpen,
    shopSearchQuery,
    setShopSearchQuery,
    config,
    online,
    user,
    orders,
    showToast,
  } = useApp();

  const [hintIdx, setHintIdx] = useState(0);
  const shopInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (route.name !== 'home') return;
    const timer = setInterval(() => {
      setHintIdx((i) => (i + 1) % HOME_SEARCH_HINTS.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [route.name]);

  const cycleLang = () => {
    setLang(lang === 'en' ? 'gu' : lang === 'gu' ? 'hinglish' : 'en');
  };

  const isPickup = deliveryMode === 'pickup' || location.id === 'pickup';
  const effectiveKm = location.id === 'pickup' ? 1.0 : location.km;

  const eta = estimateOrderEta({
    status: 'CONFIRMED',
    pages: 10,
    copies: 1,
    printType: 'bw',
    binding: 'none',
    deliveryMode: isPickup ? 'pickup' : 'address',
    fallbackKm: isPickup ? 0 : effectiveKm,
    shopStatus: config.shopStatus,
  });

  const deliveryEta = estimateOrderEta({
    status: 'CONFIRMED',
    pages: 10,
    copies: 1,
    printType: 'bw',
    binding: 'none',
    deliveryMode: 'address',
    fallbackKm: effectiveKm,
    shopStatus: config.shopStatus,
  });

  const etaHeadline = !location.serviceable
    ? 'Outside zone'
    : config.shopStatus === 'closed'
      ? 'Opens 8:00 AM'
      : `${eta.minEtaMinutes}–${eta.maxEtaMinutes} ${t.app.mins}`;

  const etaTopLabel = !location.serviceable
    ? 'Vapi & Daman only'
    : isPickup
      ? t.app.pickupReadyIn
      : `${t.brand} in`;

  const bwRate = config.pricing.slabs[0]?.bwRate ?? 3;
  const showFullShell = route.name === 'home' || route.name === 'shop';
  const hasActiveOrder = orders.some((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED');

  const handleVoiceTap = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      if (route.name === 'shop') shopInputRef.current?.focus();
      else navigate({ name: 'search' }, 'push');
      showToast('Type what you want to print or search', 'info');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'gu' ? 'gu-IN' : 'en-IN';
      rec.onresult = (ev: any) => {
        const transcript = String(ev?.results?.[0]?.[0]?.transcript || '').trim();
        if (!transcript) return;
        if (route.name === 'shop') {
          setShopSearchQuery(transcript);
        } else {
          setShopSearchQuery(transcript);
          navigate({ name: 'shop' }, 'tab');
        }
      };
      rec.start();
      showToast('Listening…', 'info');
    } catch {
      if (route.name === 'shop') shopInputRef.current?.focus();
      else navigate({ name: 'search' }, 'push');
    }
  };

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
              padding: '0 12px',
              borderRadius: 9999,
              border: '1px solid rgba(255,255,255,0.35)',
              background: 'transparent',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            Retry
          </button>
        </div>
      )}

      <header
        style={{
          position: showBack ? 'sticky' : 'relative',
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
                  borderRadius: 9999,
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
              <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--pk-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {title || 'PrintKarr'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'help' })}
              style={{
                minHeight: 40,
                padding: '0 14px',
                borderRadius: 9999,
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
          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Row 1: Delivery ETA, Address & 3 Circular Utility Actions */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: 1 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Zap size={14} color="var(--pk-green)" fill="var(--pk-green)" aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: 12, lineHeight: '16px', fontWeight: 500, color: 'var(--pk-grey)', letterSpacing: '0.1px' }}>
                    {etaTopLabel}
                  </span>
                </div>
                <h1
                  className="pk-num"
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 24,
                    lineHeight: '30px',
                    letterSpacing: '-0.25px',
                    fontWeight: 400,
                    color: 'var(--pk-ink)',
                    margin: 0,
                  }}
                >
                  {etaHeadline}
                </h1>
                <button
                  type="button"
                  onClick={() => setLocSheetOpen(true)}
                  aria-label={`Change delivery address: ${location.label}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    textAlign: 'left',
                    minHeight: 32,
                    maxWidth: '100%',
                    border: 0,
                    background: 'transparent',
                    padding: 0,
                    borderRadius: 6,
                  }}
                >
                  <MapPin size={15} color="var(--pk-cobalt)" strokeWidth={2.2} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <span
                    style={{
                      fontSize: 14,
                      lineHeight: '18px',
                      fontWeight: 600,
                      color: 'var(--pk-ink)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {location.label}
                  </span>
                  <ChevronDown size={15} color="var(--pk-grey)" strokeWidth={2.2} style={{ flexShrink: 0 }} aria-hidden="true" />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={cycleLang}
                  aria-label={`Change language (${lang.toUpperCase()})`}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 9999,
                    background: 'var(--pk-surface-low)',
                    color: 'var(--pk-ink)',
                    border: '1px solid var(--pk-line)',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {lang === 'gu' ? 'ગુજ' : lang === 'en' ? 'EN' : 'Hi'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (orders.length > 0) navigate({ name: 'orders' }, 'tab');
                    else showToast('No order alerts yet — live rider updates appear here', 'info');
                  }}
                  aria-label="Order notifications"
                  style={{
                    position: 'relative',
                    width: 40,
                    height: 40,
                    borderRadius: 9999,
                    background: 'var(--pk-surface-low)',
                    color: 'var(--pk-ink)',
                    border: '1px solid var(--pk-line)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bell size={17} strokeWidth={2} aria-hidden="true" />
                  {hasActiveOrder && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 9,
                        width: 7,
                        height: 7,
                        borderRadius: 9999,
                        background: 'var(--pk-green)',
                        border: '1.5px solid var(--pk-surface-low)',
                      }}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate({ name: 'account' }, 'tab')}
                  aria-label={t.nav.account}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 9999,
                    background: 'var(--pk-cobalt)',
                    color: '#FFFFFF',
                    border: 0,
                    fontSize: 14,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {user?.name ? user.name.trim()[0].toUpperCase() : <User size={17} strokeWidth={2} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {showFullShell && (
              <>
                {/* Row 2: Pill Search Bar with Voice & Document Scan */}
                <div
                  role="search"
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    borderRadius: 9999,
                    background: 'var(--pk-surface-low)',
                    border: '1px solid var(--pk-line)',
                    padding: '0 4px 0 16px',
                    minHeight: 48,
                  }}
                >
                  <Search size={17} color="var(--pk-grey)" strokeWidth={2} style={{ flexShrink: 0 }} aria-hidden="true" />

                  {route.name === 'shop' ? (
                    <input
                      ref={shopInputRef}
                      type="search"
                      value={shopSearchQuery}
                      onChange={(e) => setShopSearchQuery(e.target.value)}
                      aria-label="Search stationery and books"
                      placeholder='Search "Aarti books, pens, notebooks"'
                      style={{
                        width: '100%',
                        flex: 1,
                        minWidth: 0,
                        background: 'transparent',
                        border: 0,
                        outline: 'none',
                        padding: 0,
                        fontFamily: 'var(--font-body)',
                        fontSize: 14,
                        lineHeight: '20px',
                        color: 'var(--pk-ink)',
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'search' }, 'push')}
                      aria-label="Search print products"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        height: 44,
                        border: 0,
                        background: 'transparent',
                        padding: 0,
                        textAlign: 'left',
                        fontFamily: 'var(--font-body)',
                        fontSize: 14,
                        lineHeight: '20px',
                        color: 'var(--pk-grey)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {t.app.searchPrefix} &ldquo;{HOME_SEARCH_HINTS[hintIdx]}&rdquo;
                    </button>
                  )}

                  {route.name === 'shop' && shopSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setShopSearchQuery('')}
                      aria-label="Clear search"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9999,
                        border: 0,
                        background: 'transparent',
                        color: 'var(--pk-grey)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      flexShrink: 0,
                      borderLeft: '1px solid var(--pk-line)',
                      paddingLeft: 4,
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleVoiceTap}
                      aria-label="Voice search"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 9999,
                        border: 0,
                        background: 'transparent',
                        color: 'var(--pk-grey)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Mic size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'upload' }, 'tab')}
                      aria-label="Scan document to print"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 9999,
                        border: 0,
                        background: 'transparent',
                        color: 'var(--pk-cobalt)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ScanLine size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Row 3: Quick Fulfillment & Rate Pills */}
                <div
                  role="group"
                  aria-label="Quick print options"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    overflowX: 'auto',
                    paddingTop: 4,
                    scrollbarWidth: 'none',
                  }}
                >
                  <button
                    type="button"
                    aria-pressed={!isPickup}
                    onClick={() => {
                      setDeliveryMode('address');
                      if (location.id === 'pickup') {
                        setLocation(LOCALITY_OPTIONS[1]);
                      }
                    }}
                    className="pk-num"
                    style={{
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      borderRadius: 9999,
                      padding: '0 10px',
                      minHeight: 34,
                      fontSize: 11.5,
                      fontWeight: 500,
                      background: !isPickup ? 'var(--pk-cobalt)' : 'var(--pk-surface-low)',
                      color: !isPickup ? '#FFFFFF' : 'var(--pk-ink)',
                      border: !isPickup ? '1px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                    }}
                  >
                    <Truck size={13} strokeWidth={2} aria-hidden="true" />
                    <span>Delivery · {deliveryEta.minEtaMinutes}m</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={isPickup}
                    onClick={() => setDeliveryMode('pickup')}
                    className="pk-num"
                    style={{
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      borderRadius: 9999,
                      padding: '0 10px',
                      minHeight: 34,
                      fontSize: 11.5,
                      fontWeight: 500,
                      background: isPickup ? 'var(--pk-cobalt)' : 'var(--pk-surface-low)',
                      color: isPickup ? '#FFFFFF' : 'var(--pk-ink)',
                      border: isPickup ? '1px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                    }}
                  >
                    <Store size={13} strokeWidth={2} color={isPickup ? '#FFFFFF' : 'var(--pk-cobalt)'} aria-hidden="true" />
                    <span>Pickup · ₹0</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRatesSheetOpen(true)}
                    className="pk-num"
                    style={{
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      borderRadius: 9999,
                      padding: '0 10px',
                      minHeight: 34,
                      fontSize: 11.5,
                      fontWeight: 500,
                      background: 'var(--pk-surface-low)',
                      color: 'var(--pk-ink)',
                      border: '1px solid var(--pk-line)',
                    }}
                  >
                    <Tag size={13} strokeWidth={2} color="var(--pk-grey)" aria-hidden="true" />
                    <span>Rates · {formatINR(bwRate)}/pg</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </header>
    </>
  );
}

export function StickyCartBar({ bottomOffset = 88 }: { bottomOffset?: number }) {
  const { cartItemCount, cartEstimate, clearCart, config, deliveryMode, navigate, route, showToast, t } = useApp();
  const [clearRevealed, setClearRevealed] = useState(false);
  const [dragX, setDragX] = useState(0);
  const startXRef = useRef<number | null>(null);

  if (cartItemCount <= 0 || route.name === 'cart' || route.name === 'settings') return null;

  const threshold = config.pricing.delivery.freeDeliveryThreshold || 149;
  const remaining = Math.max(0, threshold - cartEstimate.itemsSubtotal);
  const subLine =
    deliveryMode === 'pickup'
      ? 'Hub pickup · ₹0 delivery'
      : config.pricing.delivery.freeDeliveryEnabled
        ? remaining > 0
          ? `Add ${formatINR(remaining)} for free delivery`
          : 'Free delivery unlocked'
        : t.app.viewCart;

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
        padding: '0 16px',
        zIndex: 28,
        pointerEvents: 'none',
      }}
    >
      {clearRevealed ? (
        <div
          style={{
            pointerEvents: 'auto',
            width: '100%',
            minHeight: 56,
            padding: '6px 10px',
            borderRadius: 9999,
            background: '#FFF5F5',
            border: '1.5px solid #F0C4C2',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 8px 24px rgba(186, 26, 26, 0.2)',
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
              width: 40,
              height: 40,
              borderRadius: 9999,
              border: '1px solid var(--pk-line)',
              background: '#FFFFFF',
              color: 'var(--pk-ink)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={17} aria-hidden="true" />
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
            borderRadius: 9999,
            overflow: 'hidden',
            background: 'var(--pk-red)',
            boxShadow: '0 10px 24px -4px rgba(0, 55, 176, 0.34)',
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
              paddingRight: 20,
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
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
              background: 'var(--pk-cobalt)',
              border: '1px solid var(--pk-cobalt-container)',
              borderRadius: 9999,
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '8px 14px 8px 10px',
              minHeight: 56,
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (Math.abs(dragX) < 10) navigate({ name: 'cart' }, 'push');
              }}
              aria-live="polite"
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
                gap: 10,
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9999,
                    background: 'var(--pk-cobalt-container)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ShoppingBag size={17} strokeWidth={2} aria-hidden="true" />
                </span>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                    <span className="pk-num" style={{ fontSize: 14, fontWeight: 600, lineHeight: '18px', color: '#FFFFFF', whiteSpace: 'nowrap' }}>
                      {cartItemCount} {cartItemCount === 1 ? t.app.item : t.app.items} ·
                    </span>
                    <RollingPrice
                      value={formatINR(cartEstimate.itemsSubtotal)}
                      style={{ fontSize: 14, fontWeight: 600, lineHeight: '18px', color: '#FFFFFF' }}
                    />
                  </div>
                  <span
                    className="pk-num"
                    style={{
                      display: 'block',
                      fontSize: 12,
                      lineHeight: '16px',
                      color: 'rgba(255,255,255,0.9)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {subLine}
                  </span>
                </div>
              </div>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#FFFFFF',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{t.app.viewCart}</span>
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </span>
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

  return (
    <nav
      aria-label="Primary navigation"
      style={{
        position: 'fixed',
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: 'var(--pk-max-width)',
        padding: '0 16px',
        zIndex: 30,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          pointerEvents: 'auto',
          borderRadius: 9999,
          background: 'var(--pk-paper)',
          border: '1px solid var(--pk-line)',
          boxShadow: 'var(--pk-shadow-floating)',
          padding: '4px 8px',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          alignItems: 'center',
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
                background: item.active ? 'var(--pk-cobalt)' : 'transparent',
                color: item.active ? '#FFFFFF' : 'var(--pk-grey)',
                borderRadius: 9999,
                padding: '6px 0',
                minHeight: 46,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                transition: 'background-color 140ms ease-out, color 140ms ease-out, transform 110ms ease-out',
              }}
            >
              <Icon size={18} strokeWidth={item.active ? 2.2 : 1.85} aria-hidden="true" />
              <span
                style={{
                  fontSize: 11.5,
                  lineHeight: '14px',
                  fontWeight: 600,
                  letterSpacing: '0.2px',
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

export function RatesModal() {
  const { ratesSheetOpen, setRatesSheetOpen, config, navigate } = useApp();
  const slabs = config.pricing.slabs;
  const binding = config.pricing.bindingFees;
  const threshold = config.pricing.delivery.freeDeliveryThreshold || 149;

  return (
    <BottomSheet
      open={ratesSheetOpen}
      title="Transparent print rates"
      subtitle="A4 75 GSM · Vapi & Daman Chala Hub"
      onClose={() => setRatesSheetOpen(false)}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            borderRadius: 14,
            border: '1px solid var(--pk-line)',
            overflow: 'hidden',
            background: 'var(--pk-paper)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1fr 1fr',
              padding: '10px 12px',
              background: 'var(--pk-surface-low)',
              borderBottom: '1px solid var(--pk-line)',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--pk-grey)',
            }}
          >
            <span>Sides</span>
            <span>B&amp;W</span>
            <span>Colour</span>
          </div>
          {slabs.map((slab, idx) => (
            <div
              key={slab.minSides}
              className="pk-num"
              style={{
                display: 'grid',
                gridTemplateColumns: '1.2fr 1fr 1fr',
                padding: '10px 12px',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--pk-ink)',
                borderBottom: idx < slabs.length - 1 ? '1px solid var(--pk-surface-high)' : 'none',
              }}
            >
              <span style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>
                {slab.maxSides ? `${slab.minSides}–${slab.maxSides}` : `${slab.minSides}+`}
              </span>
              <span>{formatINR(slab.bwRate, true)}</span>
              <span style={{ color: 'var(--pk-cobalt)' }}>{formatINR(slab.colorRate, true)}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            borderRadius: 14,
            padding: '12px 14px',
            background: 'var(--pk-secondary-tint)',
            border: '1px solid var(--pk-line)',
            fontSize: 12.5,
            color: 'var(--pk-secondary-tint-ink)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <strong className="pk-num">Free delivery above {formatINR(threshold)} · Hub pickup ₹0</strong>
          <span className="pk-num">
            Staple {formatINR(binding.staple)} · Spiral {formatINR(binding.spiral)} · Wiro {formatINR(binding.wiro)} · Hardcover {formatINR(binding.hardcover)}
          </span>
        </div>

        <Button
          variant="primary"
          fullWidth
          onClick={() => {
            setRatesSheetOpen(false);
            navigate({ name: 'upload' }, 'tab');
          }}
        >
          <Upload size={16} aria-hidden="true" />
          <span>Upload a file to print</span>
        </Button>
      </div>
    </BottomSheet>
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
          <div style={{ padding: '10px 12px', borderRadius: 14, background: 'var(--pk-green-soft)', border: '1px solid rgba(21,128,61,0.22)', fontSize: 12, color: 'var(--pk-green)' }}>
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
                  padding: '10px 14px',
                  borderRadius: 14,
                  border: active ? '1.5px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                  background: active ? 'var(--pk-surface-low)' : 'var(--pk-paper)',
                  color: 'var(--pk-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {opt.label}
                  </span>
                  <span className="pk-num" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--pk-grey)', marginTop: 2 }}>
                    <Clock size={11} aria-hidden="true" />
                    <span>{optEta.minEtaMinutes}–{optEta.maxEtaMinutes} {t.app.mins}</span>
                    {opt.km > 0 ? <span>· ~{opt.km} km</span> : null}
                  </span>
                </div>
                <span
                  className="pk-num"
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 9999,
                    background: opt.km === 0 ? 'var(--pk-green-soft)' : 'var(--pk-surface-low)',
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
              padding: '8px 14px',
              borderRadius: 14,
              border: '1px dashed var(--pk-line)',
              background: 'var(--pk-surface-low)',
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
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--pk-surface-low)', border: '1px solid var(--pk-line)' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--pk-ink)' }}>Not delivering here yet</p>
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
        bottom: 152,
        width: 'calc(100% - 32px)',
        maxWidth: 'calc(var(--pk-max-width) - 32px)',
        background: bg,
        color: '#FFFFFF',
        padding: '12px 16px',
        borderRadius: 9999,
        fontSize: 13,
        fontWeight: 600,
        textAlign: 'center',
        zIndex: 50,
        boxShadow: '0 6px 20px rgba(26, 27, 35, 0.22)',
      }}
    >
      {toast.text}
    </div>
  );
}
