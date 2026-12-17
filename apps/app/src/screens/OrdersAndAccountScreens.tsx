import { lazy, Suspense, useEffect, useState } from 'react';
import { Check, ChevronRight, PhoneCall, MessageSquare } from 'lucide-react';
import { formatINR, type Lang } from '@printkarr/core';
import { Button, Chip, HoldToDeleteButton, Karru, OrderConfirmedStamp, OrderStatusScene, PaperConfetti } from '@printkarr/ui';
import { useApp } from '../store';

const RiderLiveMap = lazy(() =>
  import('../components/RiderLiveMap').then((m) => ({ default: m.RiderLiveMap }))
);

const TRACK_STEPS = [
  { key: 'CONFIRMED', label: 'Confirmed', sub: 'Order received at Chala print desk' },
  { key: 'PRINTING', label: 'Printing', sub: 'Printing and checking pages' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery', sub: 'Rider on the way from Chala' },
  { key: 'DELIVERED', label: 'Delivered', sub: 'Handed over flat & safe' },
];

function stepIndexFor(status: string): number {
  if (status === 'DELIVERED') return 3;
  if (['OUT_FOR_DELIVERY', 'RIDER_ASSIGNED', 'READY_FOR_PICKUP'].includes(status)) return 2;
  if (['PRINT_QUEUE', 'PRINTING', 'PRINTED'].includes(status)) return 1;
  return 0;
}

export function OrdersScreen() {
  const { orders, navigate, t } = useApp();
  const active = orders.filter((o) => !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status));
  const past = orders.filter((o) => ['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status));

  return (
    <div style={{ padding: '16px 16px 140px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 style={{ fontSize: 24 }}>{t.app.ordersTitle}</h1>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>Active</h2>
        {active.length > 0 ? (
          active.map((o) => (
            <article key={o.id} className="pk-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <span className="pk-num" style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)', background: 'var(--pk-cobalt-soft)', padding: '2px 8px', borderRadius: 6 }}>
                    {o.status}
                  </span>
                  <h3 style={{ marginTop: 6, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.document}</h3>
                  <p className="pk-num" style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>
                    {o.id} · {formatINR(o.total)}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => navigate({ name: 'track', orderId: o.id })} style={{ minHeight: 38, padding: '0 12px', fontSize: 12 }}>
                  Track
                </Button>
              </div>
            </article>
          ))
        ) : (
          <div className="pk-card" style={{ padding: 18, background: 'var(--pk-mist)', display: 'flex', alignItems: 'center', gap: 14 }}>
            <Karru pose="waving" size={76} label="Karru waving" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>No active orders</p>
              <p style={{ margin: '4px 0 10px', fontSize: 12, color: 'var(--pk-grey)' }}>
                Upload a file or pick ready prints to place an order.
              </p>
              <Button variant="primary" onClick={() => navigate({ name: 'upload' })} style={{ minHeight: 40, fontSize: 13 }}>
                Upload a file
              </Button>
            </div>
          </div>
        )}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>History</h2>
        {past.length > 0 ? (
          past.map((o) => (
            <article key={o.id} className="pk-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.document}</p>
                  <p className="pk-num" style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>{o.id} · {o.status}</p>
                </div>
                <span className="pk-num" style={{ fontSize: 15, fontWeight: 700 }}>{formatINR(o.total)}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="secondary" fullWidth onClick={() => navigate({ name: 'upload' })} style={{ minHeight: 40, fontSize: 12 }}>
                  Reorder / Re-upload
                </Button>
                <Button variant="secondary" onClick={() => navigate({ name: 'track', orderId: o.id })} style={{ minHeight: 40, fontSize: 12 }}>
                  Invoice
                </Button>
              </div>
            </article>
          ))
        ) : (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--pk-grey)' }}>
            Completed orders, invoices, and 1-tap reorder will show here.
          </p>
        )}
      </section>
    </div>
  );
}

export function TrackScreen({ orderId }: { orderId: string }) {
  const { orders, updateOrderStatus, justConfirmedOrderId, clearJustConfirmed, config, navigate } = useApp();
  const order = orders.find((o) => o.id === orderId) || {
    id: orderId,
    document: 'PrintKarr Order',
    status: 'CONFIRMED' as const,
    total: 0,
    createdAt: new Date().toISOString(),
    deliveryMode: 'address' as const,
  };
  const currentIdx = stepIndexFor(order.status);
  const [rating, setRating] = useState(0);
  const showConfetti = justConfirmedOrderId === order.id;

  useEffect(() => {
    if (!showConfetti) return;
    const t = setTimeout(() => clearJustConfirmed(), 2100);
    return () => clearTimeout(t);
  }, [showConfetti, clearJustConfirmed]);

  return (
    <div style={{ padding: '16px 16px 100px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PaperConfetti active={showConfetti} />
      <div className="pk-card" style={{ padding: 16, background: 'var(--pk-paper)', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 20, margin: 0 }}>{order.document}</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--pk-green)', fontWeight: 600 }}>
              {order.deliveryMode === 'pickup' ? 'Chala Hub Pickup' : config.etaText}
              {order.paymentMethod ? ` · ${order.paymentMethod === 'cod' ? 'Cash on Delivery' : order.paymentMethod === 'wallet' ? 'Wallet paid' : 'Razorpay'}` : ''}
            </p>
          </div>
          <OrderConfirmedStamp orderId={order.id} />
        </div>
        <OrderStatusScene status={order.status} />
      </div>

      {/* Dedicated MapLibre GL JS Rider Live Map + Transparent ETA Algorithm (lazy-loaded) */}
      <Suspense
        fallback={
          <div className="pk-card" style={{ padding: 16, fontSize: 13, color: 'var(--pk-grey)' }}>
            Loading live MapLibre route &amp; ETA…
          </div>
        }
      >
        <RiderLiveMap order={order} onStatusSync={(s) => updateOrderStatus(order.id, s)} />
      </Suspense>

      {/* 4-Step Tracker */}
      <div className="pk-card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 15, marginBottom: 14 }}>Live status</h2>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {TRACK_STEPS.map((s, idx) => {
            const done = idx < currentIdx;
            const current = idx === currentIdx;
            return (
              <li key={s.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <span
                  className="pk-num"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 99,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    flexShrink: 0,
                    background: done ? 'var(--pk-green)' : current ? 'var(--pk-cobalt)' : 'var(--pk-mist)',
                    color: done || current ? '#FFFFFF' : 'var(--pk-grey)',
                    border: done || current ? 'none' : '1px solid var(--pk-line)',
                  }}
                >
                  {done ? <Check size={14} strokeWidth={2.5} aria-hidden="true" /> : idx + 1}
                </span>
                <div>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: done || current ? 700 : 500, color: done || current ? 'var(--pk-ink)' : 'var(--pk-grey)' }}>
                    {s.label}
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>{s.sub}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
          <a href={`tel:${config.supportPhone.replace(/\s+/g, '')}`} className="pk-btn pk-btn--secondary">
            <PhoneCall size={15} aria-hidden="true" /> Call rider
          </a>
          <Button variant="secondary" onClick={() => navigate({ name: 'help', orderId: order.id })}>
            Need help
          </Button>
        </div>
      </div>

      {/* Rating -> Neutral Google Review Link for ALL users */}
      <div className="pk-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Rate this order</p>
        <div style={{ display: 'flex', gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              className="pk-num"
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: 10,
                border: rating >= n ? '1px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                background: rating >= n ? 'var(--pk-cobalt-soft)' : '#FFFFFF',
                color: rating >= n ? 'var(--pk-cobalt)' : 'var(--pk-ink)',
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              {n}★
            </button>
          ))}
        </div>
        {rating > 0 && (
          <a
            href="https://www.google.com/maps/search/?api=1&query=PrintKarr+Chala+Vapi"
            target="_blank"
            rel="noopener noreferrer"
            className="pk-btn pk-btn--secondary"
            style={{ width: '100%' }}
          >
            Share your review on Google →
          </a>
        )}
      </div>
    </div>
  );
}

export function AccountScreen() {
  const { user, setUser, savedAddress, setSavedAddress, lang, setLang, navigate, config, showToast, t } = useApp();

  return (
    <div style={{ padding: '16px 16px 140px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="pk-card" style={{ padding: 16 }}>
        <h1 style={{ fontSize: 20 }}>{user ? user.name : t.app.accountTitle}</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--pk-grey)' }}>
          {user ? (user.phone ? `+91 ${user.phone}` : user.email) : 'Browse freely — phone OTP happens only at payment.'}
        </p>
        {savedAddress?.address && (
          <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 10, background: 'var(--pk-mist)', fontSize: 12, color: 'var(--pk-ink)' }}>
            <strong style={{ display: 'block', marginBottom: 2 }}>{t.app.savedDetails}</strong>
            <span>{savedAddress.address} · {savedAddress.pin}</span>
          </div>
        )}
      </div>

      {/* Language Switcher */}
      <div className="pk-card" style={{ padding: 14 }}>
        <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700 }}>Language</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'gu', label: 'ગુજરાતી' },
              { code: 'hinglish', label: 'Hinglish' },
            ] as Array<{ code: Lang; label: string }>
          ).map((item) => (
            <Chip key={item.code} selected={lang === item.code} onClick={() => setLang(item.code)} style={{ width: '100%' }}>
              {item.label}
            </Chip>
          ))}
        </div>
      </div>

      {/* Links */}
      <div className="pk-card" style={{ overflow: 'hidden' }}>
        {[
          { label: 'Orders & invoices', onClick: () => navigate({ name: 'orders' }) },
          { label: 'Help, FAQ & reprint request', onClick: () => navigate({ name: 'help' }) },
        ].map((row, idx) => (
          <button
            key={row.label}
            type="button"
            onClick={row.onClick}
            style={{
              width: '100%',
              minHeight: 50,
              padding: '0 14px',
              border: 0,
              borderTop: idx > 0 ? '1px solid var(--pk-line)' : 'none',
              background: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--pk-ink)',
            }}
          >
            <span>{row.label}</span>
            <ChevronRight size={16} color="#555B6B" aria-hidden="true" />
          </button>
        ))}

        {[
          { label: 'Partner print shops', href: 'https://printkarr.in/for-shops' },
          { label: 'Partner shop login', href: 'https://printkarr.in/partner' },
          { label: 'Privacy & file auto-delete policy', href: 'https://printkarr.in/privacy' },
          { label: 'Terms & refund policy', href: 'https://printkarr.in/terms' },
        ].map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderTop: '1px solid var(--pk-line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 13,
              color: 'var(--pk-grey)',
              textDecoration: 'none',
            }}
          >
            <span>{link.label}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </a>
        ))}
      </div>

      <p style={{ margin: 0, fontSize: 12, color: 'var(--pk-grey)' }}>
        Hours: {config.hoursText} · {config.hubAddress}
      </p>

      {(user || savedAddress) && (
        <HoldToDeleteButton
          holdSeconds={5}
          fullWidth
          label={t.app.holdSignOut}
          holdingLabel={t.app.keepHolding}
          earlyReleaseHint={t.app.holdFullHint}
          onConfirm={() => {
            setUser(null);
            setSavedAddress(null);
            showToast('Signed out & saved profile cleared', 'info');
          }}
        />
      )}
    </div>
  );
}

export function HelpScreen({ orderId }: { orderId?: string }) {
  const { config, showToast } = useApp();
  const [oid, setOid] = useState(orderId || '');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  const faqs = [
    { q: 'How are print rates calculated?', a: 'Rates come from the server slab table: 1–49 sides ₹3 B&W / ₹6 colour, dropping automatically at 50+, 100+, 200+, and 500+ sides.' },
    { q: 'Are my uploaded PDFs safe?', a: 'Files are stored privately, accessed only for printing, and auto-deleted after printing.' },
    { q: 'What if a print has a smudge or page defect?', a: 'Send a photo below or on WhatsApp for a free reprint or refund.' },
    { q: 'Can I pick up my order myself?', a: 'Yes — select Chala Hub Self-Pickup in Cart for ₹0 delivery fee.' },
    { q: 'Payment deducted but order not shown?', a: 'Razorpay webhook reconciles captured payments automatically or issues a full refund.' },
  ];

  return (
    <div style={{ padding: '16px 16px 100px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ fontSize: 22 }}>Help &amp; reprint support</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--pk-grey)' }}>
          Chala, Vapi local support · {config.hoursText}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <a
          href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(oid ? `Hi PrintKarr, help with order ${oid}` : 'Hi PrintKarr, I need help.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="pk-btn pk-btn--primary"
        >
          <MessageSquare size={16} aria-hidden="true" /> WhatsApp
        </a>
        <a href={`tel:${config.supportPhone.replace(/\s+/g, '')}`} className="pk-btn pk-btn--secondary pk-num">
          <PhoneCall size={16} aria-hidden="true" /> Call desk
        </a>
      </div>

      <div className="pk-card" style={{ padding: '4px 14px' }}>
        {faqs.map((item, idx) => (
          <details key={item.q} style={{ borderTop: idx > 0 ? '1px solid var(--pk-line)' : 'none', padding: '10px 0' }}>
            <summary style={{ fontSize: 14, fontWeight: 600, color: 'var(--pk-ink)', cursor: 'pointer' }}>{item.q}</summary>
            <p style={{ margin: '8px 0 2px', fontSize: 13, color: 'var(--pk-grey)', lineHeight: 1.5 }}>{item.a}</p>
          </details>
        ))}
      </div>

      <form
        className="pk-card"
        style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
          showToast('Reprint / issue request submitted', 'success');
        }}
      >
        <h2 style={{ fontSize: 16 }}>Order issue / Reprint request</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <input type="text" value={oid} onChange={(e) => setOid(e.target.value)} placeholder="Order ID" className="pk-num" style={{ minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 15 }} />
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="10-digit phone" className="pk-num" style={{ minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 15 }} />
        </div>
        <textarea rows={3} required value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe the defect or missing page…" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid var(--pk-line)', fontSize: 15 }} />
        <Button type="submit" variant="primary" fullWidth>
          Submit request
        </Button>
        {sent && <p role="status" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--pk-green)' }}>Request received. Our Chala team will call you shortly.</p>}
      </form>
    </div>
  );
}
