import { useState } from 'react';
import { Minus, Plus, Sparkles, Upload, Zap } from 'lucide-react';
import { estimateOrderEta, formatINR, type ReadyProduct } from '@printkarr/core';
import { useApp } from '../store';

export function ReadyProductCard({
  product,
  compact = false,
}: {
  product: ReadyProduct;
  compact?: boolean;
}) {
  const { navigate, getProductQty, addProduct, setProductQty, location, deliveryMode, config } = useApp();
  const qty = getProductQty(product.id);
  const discountPct =
    product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;

  const eta = estimateOrderEta({
    status: 'CONFIRMED',
    pages: 10,
    copies: 1,
    printType: 'bw',
    binding: 'none',
    deliveryMode: deliveryMode === 'pickup' || location.id === 'pickup' ? 'pickup' : 'address',
    fallbackKm: location.id === 'pickup' ? 0 : location.km,
    shopStatus: config.shopStatus,
  });

  return (
    <article
      style={{
        width: compact ? 156 : '100%',
        height: '100%',
        flexShrink: 0,
        borderRadius: 14,
        background: 'var(--pk-paper)',
        border: '1px solid var(--pk-line)',
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 8,
      }}
    >
      <button
        type="button"
        onClick={() => navigate({ name: 'product', slug: product.slug }, 'push')}
        style={{
          border: 0,
          background: 'transparent',
          padding: 0,
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          width: '100%',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            borderRadius: 12,
            background: 'var(--pk-surface-low)',
            overflow: 'hidden',
          }}
        >
          <img
            src={product.image}
            alt={product.name}
            width={200}
            height={200}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          {product.isBundle ? (
            <span
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                borderRadius: 6,
                background: 'var(--pk-highlighter)',
                color: 'var(--pk-highlighter-ink)',
                padding: '2px 6px',
                fontSize: 11,
                lineHeight: '14px',
                fontWeight: 600,
                letterSpacing: '0.2px',
              }}
            >
              Bundle
            </span>
          ) : discountPct >= 15 ? (
            <span
              className="pk-num"
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                borderRadius: 6,
                background: 'var(--pk-paper)',
                color: 'var(--pk-cobalt)',
                border: '1px solid var(--pk-line)',
                padding: '2px 6px',
                fontSize: 11,
                lineHeight: '14px',
                fontWeight: 600,
              }}
            >
              {discountPct}% OFF
            </span>
          ) : null}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3, paddingTop: 4 }}>
          <Zap size={12} color="var(--pk-green)" fill="var(--pk-green)" aria-hidden="true" />
          <span
            className="pk-num"
            style={{
              fontSize: 12,
              lineHeight: '14px',
              fontWeight: 600,
              color: 'var(--pk-grey)',
            }}
          >
            {eta.minEtaMinutes} mins
          </span>
        </div>

        <h3
          style={{
            margin: 0,
            fontFamily: 'var(--font-body)',
            fontSize: 14,
            lineHeight: '18px',
            fontWeight: 600,
            color: 'var(--pk-ink)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {product.name}
        </h3>

        <p
          style={{
            margin: 0,
            fontSize: 12,
            lineHeight: '16px',
            color: 'var(--pk-grey)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {product.pages} · {product.paper}
        </p>
      </button>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4,
          paddingTop: 4,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span
            className="pk-num"
            style={{
              fontSize: 15,
              lineHeight: '20px',
              fontWeight: 600,
              color: 'var(--pk-ink)',
            }}
          >
            {formatINR(product.price)}
          </span>
          {product.mrp > product.price && (
            <span
              className="pk-num"
              style={{
                fontSize: 12,
                lineHeight: '16px',
                color: 'var(--pk-grey)',
                textDecoration: 'line-through',
              }}
            >
              {formatINR(product.mrp)}
            </span>
          )}
        </div>

        {qty === 0 ? (
          <button
            type="button"
            onClick={() => addProduct(product, 1)}
            aria-label={`Add ${product.name} to cart`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 9999,
              background: 'var(--pk-paper)',
              color: 'var(--pk-cobalt)',
              border: '1px solid var(--pk-cobalt)',
              padding: '0 13px',
              minHeight: 34,
              fontSize: 12,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            ADD
          </button>
        ) : (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: 9999,
              background: 'var(--pk-cobalt)',
              color: '#FFFFFF',
              minHeight: 34,
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => setProductQty(product.id, qty - 1)}
              aria-label={`Decrease ${product.name}`}
              style={{
                width: 24,
                height: 34,
                border: 0,
                background: 'transparent',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Minus size={12} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <span className="pk-num" aria-live="polite" style={{ padding: '0 3px', fontSize: 12, fontWeight: 600 }}>
              {qty}
            </span>
            <button
              type="button"
              onClick={() => addProduct(product, 1)}
              aria-label={`Increase ${product.name}`}
              style={{
                width: 24,
                height: 34,
                border: 0,
                background: 'transparent',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Plus size={12} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function FestivePrintArt() {
  return (
    <svg
      viewBox="0 0 112 112"
      width="112"
      height="112"
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <rect width="112" height="112" fill="#FFF7D6" />
      {/* Soft cream geometric paper sheet stack */}
      <rect x="26" y="20" width="54" height="72" rx="8" fill="#FFFFFF" stroke="#C4C5D7" strokeWidth="1.5" />
      <rect x="34" y="28" width="54" height="72" rx="8" fill="#F3F2FE" stroke="#0037B0" strokeWidth="1.5" />
      {/* Cobalt folded corner */}
      <path d="M74 28 L88 28 L88 42 Z" fill="#0037B0" />
      {/* Minimalist print lines & highlight bar */}
      <rect x="44" y="44" width="24" height="5" rx="2.5" fill="#1D4ED8" />
      <rect x="44" y="55" width="34" height="3.5" rx="1.75" fill="#C4C5D7" />
      <rect x="44" y="63" width="28" height="3.5" rx="1.75" fill="#C4C5D7" />
      <rect x="44" y="75" width="32" height="12" rx="6" fill="#FDCC14" />
      <circle cx="24" cy="28" r="5" fill="#FDCC14" />
      <circle cx="94" cy="20" r="3.5" fill="#15803D" />
    </svg>
  );
}

export function HomeScreen() {
  const { navigate, t, config, categories, orders } = useApp();
  const bwRate = config.pricing.slabs[0]?.bwRate ?? 3;
  const colRate = config.pricing.slabs[0]?.colorRate ?? 6;
  const slab2Rate = config.pricing.slabs[1]?.bwRate ?? 2.5;
  const threshold = config.pricing.delivery.freeDeliveryThreshold || 149;

  const activeAdminBanner = config.banners.find((b) => b.active);
  const customBannerImg = (activeAdminBanner as any)?.imageUrl as string | undefined;
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  return (
    <div
      style={{
        padding: '16px 16px 172px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* Festive / App Offer Banner */}
      <section aria-label="Print offer banner">
        <button
          type="button"
          onClick={() => navigate({ name: 'upload' }, 'tab')}
          style={{
            width: '100%',
            padding: 0,
            borderRadius: 20,
            background: 'var(--pk-secondary-tint)',
            border: '1px solid var(--pk-line)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            gap: 8,
            textAlign: 'left',
          }}
        >
          <div
            style={{
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 4,
              minWidth: 0,
              flex: 1,
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Sparkles size={13} color="var(--pk-cobalt)" aria-hidden="true" />
              <span
                style={{
                  fontSize: 12,
                  lineHeight: '14px',
                  fontWeight: 600,
                  letterSpacing: '0.2px',
                  color: 'var(--pk-cobalt)',
                }}
              >
                {activeAdminBanner ? t.app.festivalTag : 'App print offer'}
              </span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 18,
                lineHeight: '24px',
                fontWeight: 400,
                color: 'var(--pk-secondary-tint-ink)',
                margin: 0,
              }}
            >
              {activeAdminBanner?.title || t.app.festivalTitle}
            </h2>
            <p
              className="pk-num"
              style={{
                margin: 0,
                fontSize: 12,
                lineHeight: '16px',
                color: 'var(--pk-secondary-tint-ink)',
              }}
            >
              {activeAdminBanner?.body || `Free delivery above ${formatINR(threshold)} · Hub pickup ₹0`}
            </p>
          </div>

          <div
            style={{
              width: 112,
              flexShrink: 0,
              background: 'var(--pk-secondary-tint)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {customBannerImg && !bannerImgFailed ? (
              <img
                src={customBannerImg}
                alt={activeAdminBanner?.title || t.app.festivalTitle}
                onError={() => setBannerImgFailed(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <FestivePrintArt />
            )}
          </div>
        </button>
      </section>

      {/* Primary Upload Card */}
      <article
        style={{
          width: '100%',
          borderRadius: 20,
          background: 'var(--pk-cobalt-container)',
          color: '#FFFFFF',
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 22,
              lineHeight: '28px',
              letterSpacing: '-0.2px',
              fontWeight: 400,
              color: '#FFFFFF',
              margin: 0,
            }}
          >
            {t.app.uploadHeadline}
          </h2>
          <p
            className="pk-num"
            style={{
              margin: 0,
              fontSize: 14,
              lineHeight: '20px',
              color: 'rgba(255, 255, 255, 0.95)',
            }}
          >
            {t.app.bwOption} {formatINR(bwRate)} · {t.app.colourOption} {formatINR(colRate)} · 50+ sides {formatINR(slab2Rate, true)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate({ name: 'upload' }, 'tab')}
          className="pk-shimmer"
          style={{
            width: '100%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: 9999,
            background: 'var(--pk-highlighter)',
            color: 'var(--pk-highlighter-ink)',
            border: 0,
            padding: '8px 16px',
            minHeight: 48,
            fontSize: 14,
            lineHeight: '18px',
            fontWeight: 600,
          }}
        >
          <Upload size={17} strokeWidth={2.2} aria-hidden="true" />
          <span>{t.app.uploadCta}</span>
        </button>

        <p
          style={{
            margin: 0,
            fontSize: 12,
            lineHeight: '16px',
            color: 'rgba(255, 255, 255, 0.9)',
          }}
        >
          {t.app.uploadSub}
        </p>
      </article>

      {/* Recent Order Row */}
      {orders.length > 0 && (
        <article
          style={{
            width: '100%',
            borderRadius: 14,
            background: 'var(--pk-surface-low)',
            border: '1px solid var(--pk-line)',
            padding: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <span style={{ fontSize: 12, lineHeight: '16px', fontWeight: 500, color: 'var(--pk-cobalt)' }}>
              {t.app.recentOrder}
            </span>
            <h3
              style={{
                margin: 0,
                fontFamily: 'var(--font-body)',
                fontSize: 14,
                lineHeight: '18px',
                fontWeight: 600,
                color: 'var(--pk-ink)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {orders[0].document}
            </h3>
            <p className="pk-num" style={{ margin: 0, fontSize: 12, lineHeight: '16px', color: 'var(--pk-grey)' }}>
              {formatINR(orders[0].total)} · {orders[0].status.replace(/_/g, ' ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'orders' }, 'tab')}
            style={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 9999,
              background: 'var(--pk-paper)',
              color: 'var(--pk-ink)',
              border: '1px solid var(--pk-line)',
              padding: '8px 16px',
              minHeight: 38,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {t.app.view}
          </button>
        </article>
      )}

      {/* Categories 2x4 Grid */}
      <section aria-labelledby="categories-heading" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <h2
            id="categories-heading"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 18,
              lineHeight: '24px',
              fontWeight: 400,
              color: 'var(--pk-ink)',
              margin: 0,
            }}
          >
            {t.app.categories}
          </h2>
          <button
            type="button"
            onClick={() => navigate({ name: 'shop' }, 'tab')}
            style={{
              border: 0,
              background: 'transparent',
              padding: '2px 0',
              fontSize: 12,
              lineHeight: '16px',
              fontWeight: 500,
              color: 'var(--pk-cobalt)',
            }}
          >
            {t.app.seeAll}
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            columnGap: 8,
            rowGap: 16,
            alignItems: 'stretch',
          }}
        >
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                if (cat.uploadPreset === 'photo') navigate({ name: 'guide', slug: 'photos' }, 'push');
                else if (cat.uploadPreset === 'binding') navigate({ name: 'guide', slug: 'binding' }, 'push');
                else if (cat.uploadPreset === 'sticker') navigate({ name: 'guide', slug: 'stickers' }, 'push');
                else if (cat.id === 'forms') navigate({ name: 'guide', slug: 'forms' }, 'push');
                else navigate({ name: 'shop', category: cat.id }, 'tab');
              }}
              style={{
                border: 0,
                background: 'transparent',
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '100%',
                  aspectRatio: '1 / 1',
                  borderRadius: 14,
                  background: 'var(--pk-surface-low)',
                  border: '1px solid var(--pk-line)',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  width={120}
                  height={120}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <span
                style={{
                  fontSize: 12,
                  lineHeight: '16px',
                  fontWeight: 500,
                  color: 'var(--pk-ink)',
                }}
              >
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
