import { useEffect, useState } from 'react';
import { Search, Upload, ShieldCheck, RotateCcw, PhoneCall, Minus, Plus, ChevronRight, Sparkles } from 'lucide-react';
import { formatINR, type ReadyProduct } from '@printkarr/core';
import { Button } from '@printkarr/ui';
import { useApp } from '../store';
import type { SpecialtySlug } from './SpecialtyGuideScreen';

const ROTATING_SEARCH_HINTS = [
  'Spiral bound project',
  'Admit card print',
  'Custom sticker sheets',
  'Business brochures',
  'Aarti Sangrah',
  'Glossy photo prints',
  'Kids colouring pack',
];

const SPECIALTY_TILES: ReadonlyArray<{ slug: SpecialtySlug; label: string; sub: string }> = [
  { slug: 'stickers', label: 'Stickers', sub: '₹69/sheet' },
  { slug: 'brochures', label: 'Brochures', sub: 'Small & bulk' },
  { slug: 'photos', label: 'Photo prints', sub: 'Glossy ₹17' },
  { slug: 'binding', label: 'Spiral bind', sub: 'From ₹30' },
  { slug: 'certificates', label: 'Certificates', sub: '100 GSM' },
  { slug: 'forms', label: 'Forms & CV', sub: 'Auto-delete' },
];

export function ReadyProductCard({
  product,
  compact = false,
}: {
  product: ReadyProduct;
  compact?: boolean;
}) {
  const { navigate, getProductQty, addProduct, setProductQty } = useApp();
  const qty = getProductQty(product.id);

  return (
    <article
      className="pk-card"
      style={{
        width: compact ? 146 : '100%',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={() => navigate({ name: 'product', slug: product.slug })}
        style={{
          border: 0,
          background: 'transparent',
          padding: 0,
          textAlign: 'left',
          display: 'block',
          width: '100%',
        }}
      >
        <div style={{ aspectRatio: '1 / 1', width: '100%', background: 'var(--pk-mist)', position: 'relative', overflow: 'hidden' }}>
          <img
            src={product.image}
            alt={product.name}
            width={200}
            height={200}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          {product.isBundle && (
            <span
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                padding: '2px 6px',
                borderRadius: 6,
                background: 'var(--pk-highlighter)',
                color: 'var(--pk-ink)',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              Bundle
            </span>
          )}
        </div>

        <div style={{ padding: '8px 8px 4px' }}>
          <h3
            style={{
              fontSize: 13,
              fontFamily: 'var(--font-body)',
              fontWeight: 600,
              lineHeight: 1.3,
              minHeight: 34,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {product.name}
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--pk-grey)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {product.pages}
          </p>
        </div>
      </button>

      <div
        style={{
          marginTop: 'auto',
          padding: '6px 8px 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <span className="pk-num" style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--pk-ink)', lineHeight: 1 }}>
            {formatINR(product.price)}
          </span>
          {product.mrp > product.price && (
            <span className="pk-num" style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)', textDecoration: 'line-through', marginTop: 2 }}>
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
              minWidth: 56,
              minHeight: 34,
              padding: '0 10px',
              borderRadius: 10,
              border: '1.5px solid var(--pk-cobalt)',
              background: '#FFFFFF',
              color: 'var(--pk-cobalt)',
              fontSize: 12,
              fontWeight: 700,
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
              justifyContent: 'space-between',
              minWidth: 68,
              minHeight: 34,
              borderRadius: 10,
              background: 'var(--pk-cobalt)',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => setProductQty(product.id, qty - 1)}
              aria-label={`Decrease ${product.name}`}
              style={{ width: 24, height: 34, border: 0, background: 'transparent', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <span className="pk-num" aria-live="polite">{qty}</span>
            <button
              type="button"
              onClick={() => addProduct(product, 1)}
              aria-label={`Increase ${product.name}`}
              style={{ width: 24, height: 34, border: 0, background: 'transparent', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export function HomeScreen() {
  const { navigate, t, config, categories, products, orders } = useApp();
  const bwRate = config.pricing.slabs[0]?.bwRate ?? 3;
  const colRate = config.pricing.slabs[0]?.colorRate ?? 6;
  const slab2Rate = config.pricing.slabs[1]?.bwRate ?? 2.5;
  const [hintIdx, setHintIdx] = useState(0);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const activeAdminBanner = config.banners.find((b) => b.active);
  const festivalImgSrc = (activeAdminBanner as any)?.imageUrl || '/images/festival-banner.webp';

  useEffect(() => {
    const timer = setInterval(() => {
      setHintIdx((i) => (i + 1) % ROTATING_SEARCH_HINTS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const readyRow = products.filter((p) => p.rowGroup === 'ready');
  const studentRow = products.filter((p) => p.rowGroup === 'student');
  const poojaRow = products.filter((p) => p.rowGroup === 'pooja');

  return (
    <div style={{ paddingBottom: 184 }}>
      {/* Sticky Search Bar with Blinkit-style auto-rotating reminders */}
      <div
        style={{
          position: 'sticky',
          top: 66,
          zIndex: 20,
          background: 'var(--pk-paper)',
          padding: '10px 16px',
          borderBottom: '1px solid var(--pk-line)',
        }}
      >
        <button
          type="button"
          onClick={() => navigate({ name: 'search' }, 'push')}
          style={{
            width: '100%',
            minHeight: 44,
            padding: '0 12px',
            borderRadius: 12,
            border: '1px solid var(--pk-line)',
            background: 'var(--pk-mist)',
            color: 'var(--pk-grey)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 14,
            textAlign: 'left',
            overflow: 'hidden',
          }}
        >
          <Search size={18} strokeWidth={1.85} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap' }}>
            <span>{t.app.searchPrefix}</span>
            <strong key={hintIdx} className="pk-search-roll" style={{ color: 'var(--pk-ink)', fontWeight: 600 }}>
              "{ROTATING_SEARCH_HINTS[hintIdx]}"
            </strong>
          </span>
        </button>
      </div>

      {/* Festival / Offers Image Banner Slot (between Search Bar & Upload Card — swap /images/festival-banner.webp or Admin banner) */}
      <section style={{ padding: '12px 16px 0' }} aria-label="Festival and offers banner">
        <button
          type="button"
          onClick={() => navigate({ name: 'upload' }, 'tab')}
          style={{
            width: '100%',
            padding: 0,
            borderRadius: 12,
            border: '1px solid var(--pk-line)',
            background: '#FFFBEA',
            overflow: 'hidden',
            display: 'block',
            textAlign: 'left',
          }}
        >
          {!bannerImgFailed ? (
            <img
              src={festivalImgSrc}
              alt={activeAdminBanner?.title || t.app.festivalTitle}
              onError={() => setBannerImgFailed(true)}
              style={{ width: '100%', height: 92, objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <div
              style={{
                padding: '11px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                background: 'var(--pk-highlighter)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 10,
                    fontWeight: 800,
                    color: 'var(--pk-cobalt)',
                    letterSpacing: '0.04em',
                  }}
                >
                  <Sparkles size={11} aria-hidden="true" />
                  <span>{t.app.festivalTag}</span>
                </span>
                <p style={{ margin: '2px 0 0', fontSize: 14, fontWeight: 800, color: 'var(--pk-ink)', lineHeight: 1.2 }}>
                  {activeAdminBanner?.title || t.app.festivalTitle}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: 11, fontWeight: 600, color: 'var(--pk-ink)', opacity: 0.82 }}>
                  {activeAdminBanner?.body || t.app.festivalSub}
                </p>
              </div>
              <span
                style={{
                  padding: '7px 10px',
                  borderRadius: 10,
                  background: 'var(--pk-ink)',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                {t.app.festivalCta}
              </span>
            </div>
          )}
        </button>
      </section>

      {/* Cobalt Upload Card with visible rates + subtle shimmer on CTA */}
      <section style={{ padding: '12px 16px 0' }}>
        <div style={{ borderRadius: 12, background: 'var(--pk-cobalt)', color: '#FFFFFF', padding: 16 }}>
          <h1 style={{ color: '#FFFFFF', fontSize: 22, lineHeight: 1.2 }}>{t.app.uploadHeadline}</h1>
          <p className="pk-num" style={{ margin: '6px 0 14px', fontSize: 13, color: 'rgba(255,255,255,0.88)' }}>
            {t.app.bwOption} {formatINR(bwRate)} · {t.app.colourOption} {formatINR(colRate)} · 50+ sides {formatINR(slab2Rate, true)}
          </p>
          <Button variant="highlighter" fullWidth className="pk-shimmer" onClick={() => navigate({ name: 'upload' }, 'tab')}>
            <Upload size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>{t.app.uploadCta}</span>
          </Button>
          <p style={{ margin: '10px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.82)' }}>
            {t.app.uploadSub}
          </p>
        </div>
      </section>

      {/* Returning user reorder strip */}
      {orders.length > 0 && (
        <section style={{ padding: '12px 16px 0' }}>
          <div className="pk-card" style={{ padding: 12, background: 'var(--pk-mist)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)' }}>{t.app.recentOrder}</span>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {orders[0].document}
              </span>
            </div>
            <Button variant="secondary" onClick={() => navigate({ name: 'orders' })} style={{ minHeight: 38, padding: '0 12px', fontSize: 12 }}>
              {t.app.view}
            </Button>
          </div>
        </section>
      )}

      {/* 2x4 Category Tiles */}
      <section style={{ padding: '24px 16px 0' }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>{t.app.categories}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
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
              <div style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)', overflow: 'hidden' }}>
                <img src={cat.image} alt={cat.name} width={120} height={120} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-ink)', lineHeight: 1.2 }}>{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Dedicated Custom Print Guides Strip (Stickers, Brochures, Certificates, etc.) */}
      <section style={{ paddingTop: 20 }}>
        <div style={{ padding: '0 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 style={{ fontSize: 17 }}>{t.app.specialtyTitle}</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '0 16px', scrollbarWidth: 'none' }}>
          {SPECIALTY_TILES.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigate({ name: 'guide', slug: item.slug }, 'push')}
              className="pk-card"
              style={{
                minWidth: 124,
                padding: '10px 12px',
                textAlign: 'left',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <div>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>{item.label}</span>
                <span className="pk-num" style={{ display: 'block', fontSize: 11, color: 'var(--pk-cobalt)', fontWeight: 600, marginTop: 2 }}>{item.sub}</span>
              </div>
              <ChevronRight size={14} color="#555B6B" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      {/* Horizontal Rows */}
      {[
        { title: t.app.readyPrints, cat: 'kids', items: readyRow },
        { title: 'Student essentials', cat: 'study', items: studentRow },
        { title: 'Pooja & festival books', cat: 'pooja', items: poojaRow },
      ].map((row) => (
        <section key={row.cat} style={{ paddingTop: 24 }}>
          <div style={{ padding: '0 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 18 }}>{row.title}</h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'shop', category: row.cat })}
              style={{ border: 0, background: 'transparent', color: 'var(--pk-cobalt)', fontSize: 13, fontWeight: 600, padding: 4 }}
            >
              {t.app.seeAll}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 16px', scrollbarWidth: 'none' }}>
            {row.items.map((p) => (
              <ReadyProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      ))}

      {/* Honest Trust Strip (No invented review counts or ratings) */}
      <section style={{ padding: '24px 16px 0' }}>
        <hr className="pk-perf" style={{ marginBottom: 16 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <div style={{ padding: 10, borderRadius: 12, background: 'var(--pk-mist)' }}>
            <RotateCcw size={16} color="#0B7A44" aria-hidden="true" />
            <p style={{ margin: '6px 0 0', fontSize: 12, fontWeight: 700 }}>{t.app.reprintTrust}</p>
          </div>
          <div style={{ padding: 10, borderRadius: 12, background: 'var(--pk-mist)' }}>
            <ShieldCheck size={16} color="#2440E6" aria-hidden="true" />
            <p style={{ margin: '6px 0 0', fontSize: 12, fontWeight: 700 }}>{t.app.privacyTrust}</p>
          </div>
          <a
            href={`tel:${config.supportPhone.replace(/\s+/g, '')}`}
            style={{ padding: 10, borderRadius: 12, background: 'var(--pk-mist)', textDecoration: 'none', color: 'inherit' }}
          >
            <PhoneCall size={16} color="#14161F" aria-hidden="true" />
            <p style={{ margin: '6px 0 0', fontSize: 12, fontWeight: 700 }}>{t.app.callDesk}</p>
            <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--pk-grey)' }}>Chala, Vapi</p>
          </a>
        </div>
      </section>
    </div>
  );
}
