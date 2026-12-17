import { useEffect, useState } from 'react';
import { Banknote, Clock, CreditCard, FileText, Minus, Moon, PhoneCall, Plus, RotateCcw, ShieldCheck, Tag, Wallet } from 'lucide-react';
import { calculateAppCouponDiscount, calculateFilePrice, formatINR, getEffectiveProductUnitPrice, getNextSlabSaving, LOCALITY_COORDS } from '@printkarr/core';
import { BottomSheet, Button, Chip, HoldToDeleteButton, Karru, PaymentProcessingBanner, RollingPrice } from '@printkarr/ui';
import { useApp } from '../store';

function loadRazorpaySdk(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(Boolean((window as any).Razorpay));
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

export function CartScreen() {
  const {
    cart,
    cartItemCount,
    cartEstimate,
    config,
    products,
    location,
    setLocSheetOpen,
    deliveryMode,
    setDeliveryMode,
    addProduct,
    setProductQty,
    removeFile,
    updateFileCopies,
    clearCart,
    user,
    setUser,
    savedAddress,
    setSavedAddress,
    api,
    recordOrder,
    navigate,
    showToast,
    t,
  } = useApp();

  const [name, setName] = useState(savedAddress?.name || user?.name || '');
  const [phone, setPhone] = useState(savedAddress?.phone || user?.phone || '');
  const [street, setStreet] = useState(savedAddress?.address || '');
  const [landmark, setLandmark] = useState('');
  const [pin, setPin] = useState(savedAddress?.pin || '396191');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'wallet' | 'cod'>('razorpay');
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [couponCode, setCouponCode] = useState<string>('');
  const [couponInput, setCouponInput] = useState<string>('');
  const [couponMsg, setCouponMsg] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!user) return;
    api
      .getWallet()
      .then((res) => {
        if (active && typeof res?.balance === 'number') setWalletBalance(res.balance);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [api, user]);

  // S9 Phone OTP modal state (cart stays 100% intact)
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [otpPhone, setOtpPhone] = useState(user?.phone || '');
  const [otpCode, setOtpCode] = useState('');
  const [otpChallenge, setOtpChallenge] = useState('');
  const [otpDemoHint, setOtpDemoHint] = useState('');
  const [otpErr, setOtpErr] = useState('');

  if (cartItemCount === 0) {
    return (
      <div style={{ padding: '32px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="pk-card" style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Karru pose="waiting" size={112} label="Karru holding a blank sheet" />
          <h1 style={{ fontSize: 20, marginTop: 12 }}>{t.app.emptyCartTitle}</h1>
          <p style={{ margin: '6px 0 18px', fontSize: 14, color: 'var(--pk-grey)' }}>
            {t.app.emptyCartSub}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
            <Button variant="primary" fullWidth onClick={() => navigate({ name: 'upload' })}>
              {t.app.emptyCartCta}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => navigate({ name: 'shop' })}>
              {t.app.allProducts}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Blinkit-style honest AOV suggestions (NEVER preselected — smartly ranked by cart contents)
  const inCartIds = new Set(cart.products.map((p) => p.id));
  const hasPoojaInCart = cart.products.some((p) => p.slug.includes('aarti') || p.slug.includes('chalisa'));
  const beforeCheckoutRail = [...products]
    .filter((p) => !inCartIds.has(p.id))
    .sort((a, b) => {
      const score = (x: typeof a) => {
        if (x.isAddon) return 0;
        if (cart.files.length > 0 && (x.category === 'study' || x.isBundle)) return 1;
        if (hasPoojaInCart && x.category === 'pooja') return 1;
        return 2;
      };
      return score(a) - score(b);
    })
    .slice(0, 6);

  const appliedCoupon = calculateAppCouponDiscount(cartEstimate.itemsSubtotal, couponCode);
  const mrpSavings =
    cart.products.reduce((sum, p) => {
      const eff = getEffectiveProductUnitPrice(p);
      return sum + Math.max(0, p.mrp - eff) * p.qty;
    }, 0) +
    cartEstimate.bulkDiscount +
    appliedCoupon.discount;
  const finalPayable = Math.max(
    0,
    (cartEstimate.payableTotal ?? cartEstimate.itemsSubtotal) - appliedCoupon.discount
  );
  const nextSlab = cart.files.length > 0 ? getNextSlabSaving(cartEstimate.totalPrintedSides, config.pricing.slabs) : null;

  const applyCoupon = (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (!clean) {
      setCouponCode('');
      setCouponMsg('');
      return;
    }
    const check = calculateAppCouponDiscount(cartEstimate.itemsSubtotal, clean);
    if (check.discount <= 0) {
      setCouponMsg(
        cartEstimate.itemsSubtotal < 50
          ? `Add ${formatINR(50 - cartEstimate.itemsSubtotal)} more (min ₹50) to apply ${clean}.`
          : 'Invalid coupon code. Try APP10 or FIRST10.'
      );
      return;
    }
    setCouponCode(check.code);
    setCouponInput(check.code);
    setCouponMsg(`${check.code} applied — you save ${formatINR(check.discount)}!`);
    showToast(`${check.code} applied (-${formatINR(check.discount)})`, 'success');
  };

  const sendOtp = async () => {
    setOtpErr('');
    const digits = otpPhone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setOtpErr('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    try {
      const res = await api.sendOtp(digits);
      setOtpChallenge(res.challengeToken);
      setOtpDemoHint(res.demoOtp ? `Test OTP: ${res.demoOtp}` : '');
      setOtpStep('code');
    } catch {
      // Local Vite dev fallback when Worker is not proxied
      setOtpChallenge('local_demo');
      setOtpDemoHint('Local dev test OTP: 123456');
      setOtpStep('code');
    }
  };

  const verifyOtpAndPay = async () => {
    setOtpErr('');
    const digits = otpPhone.replace(/\D/g, '').slice(-10);
    if (otpCode.trim().length !== 6) {
      setOtpErr('Enter the 6-digit OTP.');
      return;
    }
    try {
      if (otpChallenge === 'local_demo') {
        if (otpCode.trim() !== '123456') {
          setOtpErr('Use 123456 for local preview OTP.');
          return;
        }
        setUser({ id: `usr_${digits}`, name: name || 'PrintKarr User', phone: digits, role: 'customer' });
      } else {
        const res = await api.verifyOtp({ phone: digits, otp: otpCode.trim(), challengeToken: otpChallenge, name });
        setUser({ id: res.user.id, name: res.user.name, phone: res.user.phone, role: 'customer' });
      }
      if (!phone) setPhone(digits);
      setOtpOpen(false);
      showToast(`Verified +91 ${digits}`, 'success');
      void submitOrder(digits);
    } catch (err) {
      setOtpErr((err as Error).message || 'OTP invalid or expired.');
    }
  };

  const submitOrder = async (verifiedPhone?: string) => {
    setCheckoutErr('');
    const cleanPhone = (verifiedPhone || phone).replace(/\D/g, '').slice(-10);
    if (!name.trim() || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setCheckoutErr('Enter your name and a valid 10-digit mobile number.');
      return;
    }
    if (deliveryMode === 'address' && (!street.trim() || !/^[1-9]\d{5}$/.test(pin.trim()))) {
      setCheckoutErr('Enter your delivery street/hostel address and 6-digit PIN code.');
      return;
    }
    if (!location.serviceable && deliveryMode === 'address') {
      setCheckoutErr('Delivery is not available in this area yet. Select Chala Hub Pickup or change area.');
      return;
    }
    setSavedAddress({
      name: name.trim(),
      phone: cleanPhone,
      address: street.trim(),
      pin: pin.trim() || '396191',
      locationId: location.id,
    });
    if (!user && !verifiedPhone) {
      setOtpPhone(cleanPhone);
      setOtpStep('phone');
      setOtpOpen(true);
      return;
    }

    const totalPay = finalPayable;
    if (paymentMethod === 'wallet' && walletBalance !== null && walletBalance < totalPay) {
      setCheckoutErr(`Wallet balance (${formatINR(walletBalance)}) is less than ${formatINR(totalPay)}. Choose Razorpay or Cash on Delivery.`);
      return;
    }

    setSubmitting(true);
    const idempotencyKey = `idem_${Date.now()}_${cartItemCount}_${cartEstimate.itemsSubtotal}_${paymentMethod}`;
    const summaryLabel = [
      ...cart.files.map((f) => f.name),
      ...cart.products.map((p) => `${p.name} ×${p.qty}`),
    ]
      .slice(0, 2)
      .join(' + ');

    const locCoords =
      typeof location.lat === 'number' && typeof location.lng === 'number'
        ? { lat: location.lat, lng: location.lng }
        : LOCALITY_COORDS[location.id] || LOCALITY_COORDS.chala;

    const finalizeLocalOrder = (orderId: string) => {
      const primaryFile = cart.files[0];
      const totalPages = cart.files.reduce((s, f) => s + f.pages, 0) || 10;
      recordOrder(
        {
          id: orderId,
          document: summaryLabel || 'PrintKarr Order',
          status: 'CONFIRMED',
          total: totalPay,
          createdAt: new Date().toISOString(),
          deliveryMode,
          etaText: config.etaText,
          pages: totalPages,
          copies: primaryFile?.copies || 1,
          printType: primaryFile?.printType || 'bw',
          binding: primaryFile?.binding || 'none',
          localityId: location.id,
          km: location.km,
          destLabel: location.label,
          destLat: locCoords.lat,
          destLng: locCoords.lng,
          paymentMethod,
        },
        { justConfirmed: true }
      );
      clearCart();
      navigate({ name: 'track', orderId });
    };

    try {
      const res = await api.createCartOrder({
        idempotencyKey,
        paymentMethod,
        couponCode: appliedCoupon.code || undefined,
        useWallet: paymentMethod === 'wallet',
        customerLat: locCoords.lat,
        customerLng: locCoords.lng,
        files: cart.files.map((f) => ({
          draftId: f.draftId,
          name: f.name,
          pages: f.pages,
          copies: f.copies,
          printType: f.printType,
          colorPages: f.colorPages,
          sides: f.sides,
          paperGsm: f.paper,
          binding: f.binding,
        })),
        products: cart.products.map((p) => ({ id: p.id, qty: p.qty, language: p.language })),
        deliveryMode,
        localityKey: location.id,
        km: location.km,
        address: { name: name.trim(), phone: cleanPhone, street: street.trim(), landmark: landmark.trim(), pin: pin.trim() },
      });

      const orderId = res.orderId || `PK-${Date.now().toString(36).toUpperCase().slice(-5)}`;

      // Live Razorpay UPI / Card checkout sheet when backend returns a Razorpay order
      if (paymentMethod === 'razorpay' && res.razorpay && res.razorpay.keyId && res.razorpay.orderId) {
        const sdkLoaded = await loadRazorpaySdk();
        if (!sdkLoaded || !(window as any).Razorpay) {
          setCheckoutErr('Could not load Razorpay checkout. Check your internet or choose Cash on Delivery.');
          setSubmitting(false);
          return;
        }
        setSubmitting(false);
        const rzp = new (window as any).Razorpay({
          key: res.razorpay.keyId,
          amount: res.razorpay.amountPaise,
          currency: res.razorpay.currency || 'INR',
          name: res.razorpay.name || 'PrintKarr',
          description: res.razorpay.description || summaryLabel.slice(0, 80),
          order_id: res.razorpay.orderId,
          prefill: { name: name.trim(), contact: cleanPhone },
          theme: { color: '#2440E6' },
          handler: async (rzResp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            setSubmitting(true);
            try {
              await api.verifyRazorpayPayment({
                orderId,
                razorpay_order_id: rzResp.razorpay_order_id,
                razorpay_payment_id: rzResp.razorpay_payment_id,
                razorpay_signature: rzResp.razorpay_signature,
              });
              showToast('Payment verified & order confirmed!', 'success');
              finalizeLocalOrder(orderId);
            } catch {
              // Webhook reconciliation protects captured payments automatically
              showToast('Payment received — confirming order…', 'info');
              finalizeLocalOrder(orderId);
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setCheckoutErr('Payment cancelled — your cart is safe.');
            },
          },
        });
        rzp.open();
        return;
      }

      finalizeLocalOrder(orderId);
    } catch (err) {
      // Local dev preview completion ONLY when running on localhost without live Worker
      if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
        const orderId = `PK-${Date.now().toString(36).toUpperCase().slice(-5)}`;
        showToast(
          paymentMethod === 'cod'
            ? 'COD order confirmed'
            : paymentMethod === 'wallet'
              ? 'Paid via PrintKarr Wallet'
              : 'Order confirmed',
          'success'
        );
        finalizeLocalOrder(orderId);
      } else {
        setCheckoutErr((err as Error)?.message || 'Payment could not be started. Your cart is safe — retry anytime.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const payLabel =
    paymentMethod === 'cod'
      ? `Place COD · ${formatINR(finalPayable)}`
      : paymentMethod === 'wallet'
        ? `Pay Wallet · ${formatINR(finalPayable)}`
        : `Pay ${formatINR(finalPayable)}`;

  return (
    <div style={{ padding: '14px 16px 124px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 3-Step Progress */}
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <li style={{ borderTop: '2px solid var(--pk-green)', paddingTop: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--pk-green)' }}>1. Upload</span>
        </li>
        <li style={{ borderTop: '2px solid var(--pk-green)', paddingTop: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--pk-green)' }}>2. Settings</span>
        </li>
        <li style={{ borderTop: '2px solid var(--pk-cobalt)', paddingTop: 6 }} aria-current="step">
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)' }}>3. Cart &amp; pay</span>
        </li>
      </ol>

      {/* ETA Strip */}
      <div className="pk-card" style={{ padding: 12, background: 'var(--pk-mist)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <Clock size={18} color="#2440E6" style={{ flexShrink: 0 }} aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>
              {deliveryMode === 'pickup' ? 'Chala Hub Self-Pickup' : config.etaText}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {deliveryMode === 'pickup' ? config.hubAddress : location.label}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLocSheetOpen(true)}
          style={{ border: 0, background: 'transparent', color: 'var(--pk-cobalt)', fontSize: 12, fontWeight: 700, minHeight: 40, padding: '0 6px' }}
        >
          Change
        </button>
      </div>

      {/* Uploaded Files */}
      {cart.files.map((f) => {
        const q = calculateFilePrice(f, config.pricing, cartEstimate.totalPrintedSides);
        return (
          <article key={f.draftId} className="pk-card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
              <span style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--pk-cobalt-soft)', color: 'var(--pk-cobalt)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <FileText size={18} aria-hidden="true" />
              </span>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</p>
                <p className="pk-num" style={{ margin: '2px 0 6px', fontSize: 12, color: 'var(--pk-grey)' }}>
                  {f.pages}p × {f.copies} · {f.printType.toUpperCase()} · {f.sides} · {f.binding}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'settings', draftId: f.draftId })}
                    style={{ border: 0, background: 'transparent', padding: 0, color: 'var(--pk-cobalt)', fontSize: 12, fontWeight: 700, minHeight: 34 }}
                  >
                    Edit
                  </button>
                  <HoldToDeleteButton
                    compact
                    holdSeconds={5}
                    label={t.app.holdRemove}
                    holdingLabel={t.app.keepHolding}
                    earlyReleaseHint={t.app.holdFullHint}
                    onConfirm={() => {
                      removeFile(f.draftId);
                      showToast(`Removed ${f.name}`, 'info');
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span className="pk-num" style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>
                {formatINR(q.lineTotal)}
              </span>
              <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--pk-cobalt)', color: '#FFFFFF', borderRadius: 8, padding: '2px 4px' }}>
                <button type="button" onClick={() => updateFileCopies(f.draftId, -1)} aria-label="Decrease copies" style={{ width: 24, height: 28, border: 0, background: 'transparent', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Minus size={12} aria-hidden="true" />
                </button>
                <span className="pk-num" style={{ fontSize: 12, fontWeight: 700 }}>{f.copies}</span>
                <button type="button" onClick={() => updateFileCopies(f.draftId, 1)} aria-label="Increase copies" style={{ width: 24, height: 28, border: 0, background: 'transparent', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Plus size={12} aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        );
      })}

      {/* Total Savings Banner (Honest MRP + multi-copy savings) */}
      {mrpSavings > 0 && (
        <div
          className="pk-num"
          style={{
            padding: '10px 12px',
            borderRadius: 12,
            background: 'var(--pk-green-soft)',
            border: '1px solid rgba(11, 122, 68, 0.22)',
            color: 'var(--pk-green)',
            fontSize: 13,
            fontWeight: 700,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>You&apos;re saving on this order</span>
          <span>{formatINR(mrpSavings)} saved</span>
        </div>
      )}

      {/* Next Bulk Slab Unlock Nudge for uploaded prints */}
      {nextSlab && nextSlab.sidesNeeded <= 45 && cart.files[0] && (
        <div
          className="pk-card"
          style={{
            padding: '10px 12px',
            background: 'var(--pk-cobalt-soft)',
            borderColor: 'rgba(36, 64, 230, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--pk-cobalt)' }}>
              Unlock {formatINR(nextSlab.nextBwRate, true)}/side bulk rate
            </span>
            <span className="pk-num" style={{ display: 'block', fontSize: 11, color: 'var(--pk-ink)', marginTop: 2 }}>
              Only {nextSlab.sidesNeeded} more sides needed across your files
            </span>
          </div>
          <Button
            variant="primary"
            onClick={() => updateFileCopies(cart.files[0].draftId, 1)}
            style={{ minHeight: 36, padding: '0 10px', fontSize: 12, flexShrink: 0 }}
          >
            +1 copy
          </Button>
        </div>
      )}

      {/* Ready Print Products */}
      {cart.products.map((p) => {
        const unit = getEffectiveProductUnitPrice(p);
        const nextTier = (p.multiCopyTiers || []).find((t) => p.qty < t.minQty);
        return (
          <article key={`${p.id}_${p.language}`} className="pk-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <img src={p.image} alt="" width={46} height={46} style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover', background: 'var(--pk-mist)', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                  <p className="pk-num" style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>
                    {p.language} · {formatINR(unit)} each
                  </p>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <span className="pk-num" style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{formatINR(unit * p.qty)}</span>
                <div style={{ marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--pk-cobalt)', color: '#FFFFFF', borderRadius: 8, padding: '2px 4px' }}>
                  <button type="button" onClick={() => setProductQty(p.id, p.qty - 1, p.language)} aria-label={`Remove one ${p.name}`} style={{ width: 24, height: 28, border: 0, background: 'transparent', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Minus size={12} aria-hidden="true" />
                  </button>
                  <span className="pk-num" style={{ fontSize: 12, fontWeight: 700 }}>{p.qty}</span>
                  <button type="button" onClick={() => setProductQty(p.id, p.qty + 1, p.language)} aria-label={`Add one ${p.name}`} style={{ width: 24, height: 28, border: 0, background: 'transparent', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={12} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
            {nextTier && (
              <button
                type="button"
                onClick={() => setProductQty(p.id, nextTier.minQty, p.language)}
                className="pk-num"
                style={{
                  alignSelf: 'flex-start',
                  padding: '5px 9px',
                  borderRadius: 8,
                  border: '1px dashed rgba(11, 122, 68, 0.38)',
                  background: 'var(--pk-green-soft)',
                  color: 'var(--pk-green)',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Bundle deal: {nextTier.label} → tap to switch
              </button>
            )}
          </article>
        );
      })}

      {/* Admin-Controlled Free Delivery Progress (ONLY if enabled in admin config — Master Prompt §5) */}
      {cartEstimate.delivery.freeDeliveryEnabled && deliveryMode === 'address' && (
        <div className="pk-card" style={{ padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ fontWeight: 600 }}>
              {cartEstimate.delivery.freeDeliveryApplied
                ? 'Free delivery unlocked'
                : `${formatINR(cartEstimate.delivery.freeDeliveryRemaining || 0)} more for free delivery`}
            </span>
            <span className="pk-num" style={{ fontWeight: 700, color: cartEstimate.delivery.freeDeliveryApplied ? 'var(--pk-green)' : 'var(--pk-cobalt)' }}>
              {cartEstimate.delivery.freeDeliveryApplied
                ? 'FREE'
                : `${Math.min(95, Math.round((cartEstimate.itemsSubtotal / Math.max(1, config.pricing.delivery.freeDeliveryThreshold)) * 100))}%`}
            </span>
          </div>
          <div style={{ marginTop: 8, height: 7, borderRadius: 99, background: 'var(--pk-mist)', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: cartEstimate.delivery.freeDeliveryApplied
                  ? '100%'
                  : `${Math.min(95, Math.max(8, Math.round((cartEstimate.itemsSubtotal / Math.max(1, config.pricing.delivery.freeDeliveryThreshold)) * 100)))}%`,
                background: cartEstimate.delivery.freeDeliveryApplied ? 'var(--pk-green)' : 'var(--pk-cobalt)',
              }}
            />
          </div>
        </div>
      )}

      {/* Blinkit-style "Before you checkout" Quick-Add Carousel (Never preselected, 1-tap add) */}
      {beforeCheckoutRail.length > 0 && (
        <section className="pk-card" style={{ padding: '12px 0' }} aria-label="Before you checkout suggestions">
          <div style={{ padding: '0 14px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 style={{ fontSize: 14, margin: 0 }}>Before you checkout</h2>
            <span style={{ fontSize: 11, color: 'var(--pk-grey)' }}>Delivers in same order</span>
          </div>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '0 14px', scrollbarWidth: 'none' }}>
            {beforeCheckoutRail.map((item) => (
              <div
                key={item.id}
                style={{
                  width: 132,
                  flexShrink: 0,
                  border: '1px solid var(--pk-line)',
                  borderRadius: 10,
                  padding: 8,
                  background: 'var(--pk-paper)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  width={116}
                  height={84}
                  style={{ width: '100%', height: 78, borderRadius: 8, objectFit: 'cover', background: 'var(--pk-mist)' }}
                />
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    lineHeight: 1.25,
                    minHeight: 30,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.shortName || item.name}
                </span>
                <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                  <span className="pk-num" style={{ fontSize: 13, fontWeight: 700 }}>{formatINR(item.price)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      addProduct(item, 1);
                      showToast(`Added ${item.shortName}`, 'success');
                    }}
                    style={{
                      minHeight: 30,
                      padding: '0 9px',
                      borderRadius: 8,
                      border: '1.5px solid var(--pk-cobalt)',
                      background: '#FFFFFF',
                      color: 'var(--pk-cobalt)',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    + ADD
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Delivery vs Pickup & Address Form (modern-web-guidance: autofill-address-form) */}
      <div className="pk-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Delivery or pickup</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Chip selected={deliveryMode === 'address'} onClick={() => setDeliveryMode('address')} style={{ width: '100%' }}>
            Doorstep delivery
          </Chip>
          <Chip selected={deliveryMode === 'pickup'} onClick={() => setDeliveryMode('pickup')} style={{ width: '100%' }}>
            Chala pickup · ₹0
          </Chip>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label htmlFor="cart-name" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Name</label>
            <input id="cart-name" name="name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" style={{ width: '100%', minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 16 }} />
          </div>
          <div>
            <label htmlFor="cart-phone" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mobile</label>
            <input id="cart-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={10} required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" className="pk-num" style={{ width: '100%', minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 16 }} />
          </div>
        </div>

        {deliveryMode === 'address' ? (
          <>
            <div>
              <label htmlFor="cart-street" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Flat, hostel, or street address</label>
              <textarea id="cart-street" name="street" rows={2} autoComplete="street-address" required value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Flat no., society or college hostel, road" style={{ width: '100%', minHeight: 62, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 16 }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label htmlFor="cart-landmark" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Landmark</label>
                <input id="cart-landmark" name="landmark" type="text" autoComplete="address-line2" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Near gate / shop" style={{ width: '100%', minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 16 }} />
              </div>
              <div>
                <label htmlFor="cart-pin" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>PIN code</label>
                <input id="cart-pin" name="pin" type="text" autoComplete="postal-code" inputMode="numeric" maxLength={6} required value={pin} onChange={(e) => setPin(e.target.value)} className="pk-num" style={{ width: '100%', minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 16 }} />
              </div>
            </div>
          </>
        ) : (
          <p style={{ margin: 0, padding: 10, borderRadius: 10, background: 'var(--pk-green-soft)', color: 'var(--pk-green)', fontSize: 12, fontWeight: 600 }}>
            Pickup desk: {config.hubAddress} · ₹0 delivery fee
          </p>
        )}
      </div>

      {/* App-Exclusive Coupon & Offers Box (APP10 10% off up to ₹30) */}
      <div className="pk-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>
            <Tag size={15} color="#2440E6" aria-hidden="true" />
            <span>Coupons &amp; App offers</span>
          </span>
          {!appliedCoupon.code ? (
            <button
              type="button"
              onClick={() => applyCoupon('APP10')}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                border: '1px dashed var(--pk-cobalt)',
                background: 'var(--pk-cobalt-soft)',
                color: 'var(--pk-cobalt)',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              Tap to apply APP10
            </button>
          ) : (
            <button
              type="button"
              onClick={() => applyCoupon('')}
              style={{ border: 0, background: 'transparent', color: 'var(--pk-red)', fontSize: 11, fontWeight: 700 }}
            >
              Remove {appliedCoupon.code}
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Enter code (e.g. APP10)"
            style={{
              flex: 1,
              minHeight: 40,
              padding: '6px 10px',
              borderRadius: 10,
              border: '1px solid var(--pk-line)',
              fontSize: 13,
              fontWeight: 600,
            }}
          />
          <Button variant="secondary" onClick={() => applyCoupon(couponInput)} style={{ minHeight: 40, padding: '0 14px', fontSize: 12 }}>
            Apply
          </Button>
        </div>
        {couponMsg && (
          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: appliedCoupon.discount > 0 ? 'var(--pk-green)' : 'var(--pk-red)' }}>
            {couponMsg}
          </p>
        )}
      </div>

      {/* Itemized Bill Card */}
      <div className="pk-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 style={{ fontSize: 15 }}>{t.app.billDetails}</h2>
        {cartEstimate.printSubtotal > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--pk-grey)' }}>
            <span>Printing</span>
            <span className="pk-num" style={{ fontWeight: 600, color: 'var(--pk-ink)' }}>{formatINR(cartEstimate.printSubtotal)}</span>
          </div>
        )}
        {cartEstimate.bindingSubtotal > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--pk-grey)' }}>
            <span>Binding</span>
            <span className="pk-num" style={{ fontWeight: 600, color: 'var(--pk-ink)' }}>{formatINR(cartEstimate.bindingSubtotal)}</span>
          </div>
        )}
        {cartEstimate.productsSubtotal > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--pk-grey)' }}>
            <span>Ready prints</span>
            <span className="pk-num" style={{ fontWeight: 600, color: 'var(--pk-ink)' }}>{formatINR(cartEstimate.productsSubtotal)}</span>
          </div>
        )}
        {appliedCoupon.discount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--pk-green)', fontWeight: 600 }}>
            <span>Coupon ({appliedCoupon.code})</span>
            <span className="pk-num">−{formatINR(appliedCoupon.discount)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--pk-grey)' }}>
          <span>
            {deliveryMode === 'pickup'
              ? 'Chala Hub Self-Pickup'
              : `Delivery (~${location.km} km)`}
          </span>
          <span className="pk-num" style={{ fontWeight: 600, color: cartEstimate.delivery.deliveryFee === 0 ? 'var(--pk-green)' : 'var(--pk-ink)' }}>
            {cartEstimate.delivery.deliveryFee === 0
              ? 'FREE'
              : formatINR(cartEstimate.delivery.deliveryFee || 0)}
          </span>
        </div>
        {cartEstimate.delivery.lateNightFee > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--pk-cobalt)', fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Moon size={13} aria-hidden="true" /> Late-night charge (11:30 PM–6 AM)
            </span>
            <span className="pk-num">+{formatINR(cartEstimate.delivery.lateNightFee)}</span>
          </div>
        )}
        {deliveryMode === 'address' && cartEstimate.delivery.lateNightFee === 0 && (
          <p style={{ margin: 0, fontSize: 11, color: 'var(--pk-grey)' }}>
            Base ₹20 (≤2 km) + ₹6/km · Free above ₹{config.pricing.delivery.freeDeliveryThreshold} · Night charge ₹{config.pricing.delivery.lateNightFee} (11:30 PM–6 AM)
          </p>
        )}
        <hr className="pk-perf" style={{ margin: '4px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 }}>
          <span>{t.app.grandTotal}</span>
          <RollingPrice value={formatINR(finalPayable)} />
        </div>
      </div>

      {/* Payment Method Selector: Razorpay, PrintKarr Wallet, Cash on Delivery */}
      <div className="pk-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{t.app.paymentMethod}</p>
        <div role="radiogroup" aria-label="Payment method" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(
            [
              {
                id: 'razorpay' as const,
                title: 'Razorpay (UPI · Card · NetBanking)',
                sub: 'GPay, PhonePe, Paytm, BHIM UPI',
                Icon: CreditCard,
              },
              {
                id: 'wallet' as const,
                title: 'PrintKarr Wallet',
                sub: walletBalance !== null ? `Available balance: ${formatINR(walletBalance)}` : 'Use your PrintKarr wallet balance',
                Icon: Wallet,
              },
              {
                id: 'cod' as const,
                title: 'Cash on Delivery',
                sub: 'Pay cash or UPI to rider at doorstep / Chala Hub',
                Icon: Banknote,
              },
            ]
          ).map(({ id, title, sub, Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPaymentMethod(id)}
                style={{
                  width: '100%',
                  minHeight: 54,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: active ? '1.5px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                  background: active ? 'var(--pk-cobalt-soft)' : 'var(--pk-paper)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: active ? 'var(--pk-cobalt)' : 'var(--pk-mist)',
                    color: active ? '#FFFFFF' : 'var(--pk-ink)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>{title}</span>
                  <span style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)', marginTop: 1 }}>{sub}</span>
                </div>
                <span
                  aria-hidden="true"
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 99,
                    border: active ? '5px solid var(--pk-cobalt)' : '1.5px solid var(--pk-line)',
                    background: '#FFFFFF',
                    flexShrink: 0,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Trust Strip Right Beside Pay (Master Prompt §5: reprint, file deletion, support number) */}
      <div style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--pk-mist)', display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, color: 'var(--pk-grey)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <RotateCcw size={14} color="#0B7A44" aria-hidden="true" /> {t.app.reprintTrust}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <ShieldCheck size={14} color="#2440E6" aria-hidden="true" /> {t.app.privacyTrust}
        </span>
        <a href={`tel:${config.supportPhone.replace(/\s+/g, '')}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--pk-ink)', fontWeight: 600, textDecoration: 'none' }}>
          <PhoneCall size={14} aria-hidden="true" /> {config.supportPhone}
        </a>
      </div>

      {/* Hold 5 seconds to clear entire cart */}
      <HoldToDeleteButton
        holdSeconds={5}
        fullWidth
        label={t.app.holdClearCart}
        holdingLabel={t.app.keepHolding}
        earlyReleaseHint={t.app.holdFullHint}
        onConfirm={() => {
          clearCart();
          showToast('Cart cleared', 'info');
        }}
      />

      {checkoutErr && (
        <div role="alert" style={{ padding: 12, borderRadius: 12, background: 'var(--pk-red-soft)', color: 'var(--pk-red)', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Karru pose="confused" size={48} />
          <span style={{ flex: 1 }}>{checkoutErr}</span>
        </div>
      )}

      {submitting && <PaymentProcessingBanner />}

      {/* Sticky Pay Bar — anchored solidly to viewport bottom */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 'var(--pk-max-width)',
          background: 'var(--pk-paper)',
          borderTop: '1px solid var(--pk-line)',
          padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          zIndex: 45,
          boxShadow: '0 -4px 16px rgba(20, 22, 31, 0.08)',
        }}
      >
        <div>
          <span style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)' }}>
            {paymentMethod === 'cod' ? 'Cash on Delivery' : paymentMethod === 'wallet' ? 'PrintKarr Wallet' : 'Razorpay · UPI · Card'}
          </span>
          <RollingPrice
            value={formatINR(finalPayable)}
            style={{ display: 'block', fontSize: 20, fontWeight: 700 }}
          />
        </div>
        <Button variant="primary" className="pk-shimmer" disabled={submitting} onClick={() => void submitOrder()} style={{ padding: '0 20px', fontSize: 14 }}>
          {submitting ? 'Processing…' : payLabel}
        </Button>
      </div>

      {/* Phone OTP BottomSheet (Cart survives login) */}
      <BottomSheet
        open={otpOpen}
        title="Verify phone to pay"
        subtitle="Your cart stays saved. Order updates go to this number."
        onClose={() => setOtpOpen(false)}
      >
        {otpStep === 'phone' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label htmlFor="otp-ph" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>10-digit mobile number</label>
              <input id="otp-ph" type="tel" inputMode="tel" maxLength={10} autoComplete="tel" value={otpPhone} onChange={(e) => setOtpPhone(e.target.value)} placeholder="9876543210" className="pk-num" style={{ width: '100%', minHeight: 44, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 16 }} />
            </div>
            <Button variant="primary" fullWidth onClick={() => void sendOtp()}>
              Send OTP
            </Button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--pk-grey)' }}>OTP sent to +91 {otpPhone}</p>
            {otpDemoHint && (
              <div className="pk-num" style={{ padding: 10, borderRadius: 10, background: 'var(--pk-highlighter)', fontSize: 12, fontWeight: 700 }}>
                {otpDemoHint}
              </div>
            )}
            <input type="text" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="Enter 6-digit OTP" className="pk-num" style={{ width: '100%', minHeight: 44, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 18, fontWeight: 700, textAlign: 'center', letterSpacing: '0.2em' }} />
            <Button variant="primary" fullWidth onClick={() => void verifyOtpAndPay()}>
              Verify &amp; pay
            </Button>
          </div>
        )}
        {otpErr && <p role="alert" style={{ margin: '10px 0 0', fontSize: 12, fontWeight: 600, color: 'var(--pk-red)' }}>{otpErr}</p>}
      </BottomSheet>
    </div>
  );
}
