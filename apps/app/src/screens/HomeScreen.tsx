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
  { slug: 'photos', label: 'Photos', sub: '₹17 glossy' },
  { slug: 'binding', label: 'Spiral bind', sub: 'From ₹30' },
  { slug: 'certificates', label: 'Certificates', sub: '250 GSM' },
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
        width: compact ? 150 : '100%',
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
        <div
          style={{
            aspectRatio: '1 / 1',
            width: '100%',
            background: 'var(--pk-canvas)',
            position: 'relative',
            overflow: 'hidden',
            borderBottom: '1px solid var(--pk-border-soft)',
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
          {product.isBundle && (
            <span
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                padding: '2px 7px',
                borderRadius: 6,
                background: 'var(--pk-highlighter)',
                color: 'var(--pk-ink)',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              Bundle
            </span>
          )}
        </div>

        <div style={{ padding: '10px 10px 4px' }}>
          <h3
            style={{
              fontSize: 13,
              fontFamily: 'var(--font-body)',
              fontWeight: 600,
              lineHeight: 1.3,
              minHeight: 34,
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
              margin: '3px 0 0',
              fontSize: 11,
              color: 'var(--pk-grey)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {product.pages}
          </p>
        </div>
      </button>

      <div
        style={{
          marginTop: 'auto',
          padding: '8px 10px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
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
              minWidth: 58,
              minHeight: 34,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--pk-cobalt)',
              background: 'var(--pk-cobalt-soft)',
              color: 'var(--pk-cobalt)',
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            ADD +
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
    <div style={{ paddingBottom: 176 }}>
      {/* Unified Sticky Search Surface (blends seamlessly with AppHeader above) */}
      <div
        style={{
          position: 'sticky',
          top: 62,
          zIndex: 20,
          background: 'var(--pk-paper)',
          padding: '6px 16px 12px',
          borderBottom: '1px solid var(--pk-border-soft)',
          boxShadow: '0 2px 8px rgba(20, 22, 31, 0.03)',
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
            border: '1px solid var(--pk-border-soft)',
            background: 'var(--pk-canvas)',
            color: 'var(--pk-grey)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 13.5,
            textAlign: 'left',
            overflow: 'hidden',
          }}
        >
          <Search size={17} strokeWidth={1.9} aria-hidden="true" style={{ flexShrink: 0, color: 'var(--pk-grey)' }} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap' }}>
            <span>{t.app.searchPrefix}</span>
            <strong key={hintIdx} className="pk-search-roll" style={{ color: 'var(--pk-ink)', fontWeight: 600 }}>
              "{ROTATING_SEARCH_HINTS[hintIdx]}"
            </strong>
          </span>
        </button>
      </div>

      {/* Festival / Offers Slot (clean uniform white card — no double-yellow clash with Hero CTA) */}
      <section style={{ padding: '14px 16px 0' }} aria-label="Festival and offers banner">
        <button
          type="button"
          onClick={() => navigate({ name: 'upload' }, 'tab')}
          className="pk-card"
          style={{
            width: '100%',
            padding: 0,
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
              style={{ width: '100%', height: 88, objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <div
              style={{
                padding: '11px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                background: 'var(--pk-paper)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 7px',
                    borderRadius: 6,
                    background: 'var(--pk-cobalt-soft)',
                    fontSize: 10,
                    fontWeight: 700,
                    color: 'var(--pk-cobalt)',
                  }}
                >
                  <Sparkles size={10} aria-hidden="true" />
                  <span>{t.app.festivalTag}</span>
                </span>
                <p style={{ margin: '5px 0 0', fontSize: 13.5, fontWeight: 700, color: 'var(--pk-ink)', lineHeight: 1.25 }}>
                  {activeAdminBanner?.title || t.app.festivalTitle}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: 11.5, fontWeight: 500, color: 'var(--pk-grey)' }}>
                  {activeAdminBanner?.body || t.app.festivalSub}
                </p>
              </div>
              <span
                style={{
                  padding: '7px 11px',
                  borderRadius: 10,
                  background: 'var(--pk-cobalt-soft)',
                  color: 'var(--pk-cobalt)',
                  fontSize: 11.5,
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

      {/* Primary Cobalt Upload Card (Single focal #FFE14D CTA) */}
      <section style={{ padding: '12px 16px 0' }}>
        <div
          style={{
            borderRadius: 16,
            background: 'var(--pk-cobalt)',
            color: '#FFFFFF',
            padding: 16,
            boxShadow: 'var(--pk-shadow-hero)',
          }}
        >
          <h1 style={{ color: '#FFFFFF', fontSize: 21, lineHeight: 1.2 }}>{t.app.uploadHeadline}</h1>
          <div
            className="pk-num"
            style={{
              margin: '8px 0 14px',
              display: 'inline-flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.12)',
              fontSize: 12,
              fontWeight: 600,
              color: '#FFFFFF',
            }}
          >
            <span>{t.app.bwOption} {formatINR(bwRate)}</span>
            <span style={{ opacity: 0.55 }}>·</span>
            <span>{t.app.colourOption} {formatINR(colRate)}</span>
            <span style={{ opacity: 0.55 }}>·</span>
            <span>50+ {formatINR(slab2Rate, true)}</span>
          </div>
          <Button variant="highlighter" fullWidth className="pk-shimmer" onClick={() => navigate({ name: 'upload' }, 'tab')}>
            <Upload size={17} strokeWidth={2.2} aria-hidden="true" />
            <span>{t.app.uploadCta}</span>
          </Button>
          <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'rgba(255,255,255,0.82)' }}>
            {t.app.uploadSub}
          </p>
        </div>
      </section>

      {/* Returning user reorder card (unified white pk-card) */}
      {orders.length > 0 && (
        <section style={{ padding: '12px 16px 0' }}>
          <div className="pk-card" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)' }}>{t.app.recentOrder}</span>
              <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: 'var(--pk-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>
                {orders[0].document}
              </span>
            </div>
            <Button variant="secondary" onClick={() => navigate({ name: 'orders' })} style={{ minHeight: 36, padding: '0 12px', fontSize: 12, borderRadius: 10 }}>
              {t.app.view}
            </Button>
          </div>
        </section>
      )}

      {/* 2x4 Category Grid */}
      <section style={{ padding: '20px 16px 0' }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{t.app.categories}</h2>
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
              <div
                className="pk-card"
                style={{
                  width: '100%',
                  aspectRatio: '1 / 1',
                  overflow: 'hidden',
                }}
              >
                <img src={cat.image} alt={cat.name} width={120} height={120} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--pk-ink)', lineHeight: 1.2 }}>{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Compact Custom Print Guides Strip (Sleek uniform pill-cards) */}
      <section style={{ paddingTop: 20 }}>
        <div style={{ padding: '0 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>{t.app.specialtyTitle}</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '0 16px 2px', scrollbarWidth: 'none' }}>
          {SPECIALTY_TILES.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigate({ name: 'guide', slug: item.slug }, 'push')}
              className="pk-card"
              style={{
                minWidth: 118,
                padding: '9px 11px',
                borderRadius: 12,
                textAlign: 'left',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <div>
                <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--pk-ink)', lineHeight: 1.2 }}>{item.label}</span>
                <span className="pk-num" style={{ display: 'block', fontSize: 11, color: 'var(--pk-cobalt)', fontWeight: 600, marginTop: 2 }}>{item.sub}</span>
              </div>
              <ChevronRight size={14} color="#8C93A4" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      {/* Uniform Horizontal Product Rows */}
      {[
        { title: t.app.readyPrints, cat: 'kids', items: readyRow },
        { title: 'Student essentials', cat: 'study', items: studentRow },
        { title: 'Pooja & festival books', cat: 'pooja', items: poojaRow },
      ].map((row) => (
        <section key={row.cat} style={{ paddingTop: 22 }}>
          <div style={{ padding: '0 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>{row.title}</h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'shop', category: row.cat })}
              style={{ border: 0, background: 'transparent', color: 'var(--pk-cobalt)', fontSize: 12.5, fontWeight: 700, padding: '4px 2px' }}
            >
              {t.app.seeAll}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 16px 2px', scrollbarWidth: 'none' }}>
            {row.items.map((p) => (
              <ReadyProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      ))}

      {/* Unified Single-Card Trust Strip */}
      <section style={{ padding: '22px 16px 0' }}>
        <div
          className="pk-card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '12px 10px', borderRight: '1px solid var(--pk-border-soft)' }}>
            <RotateCcw size={15} color="#0B7A44" aria-hidden="true" />
            <p style={{ margin: '6px 0 0', fontSize: 11.5, fontWeight: 700, color: 'var(--pk-ink)', lineHeight: 1.25 }}>{t.app.reprintTrust}</p>
          </div>
          <div style={{ padding: '12px 10px', borderRight: '1px solid var(--pk-border-soft)' }}>
            <ShieldCheck size={15} color="#2440E6" aria-hidden="true" />
            <p style={{ margin: '6px 0 0', fontSize: 11.5, fontWeight: 700, color: 'var(--pk-ink)', lineHeight: 1.25 }}>{t.app.privacyTrust}</p>
          </div>
          <a
            href={`tel:${config.supportPhone.replace(/\s+/g, '')}`}
            style={{ padding: '12px 10px', textDecoration: 'none', color: 'inherit', display: 'block' }}
          >
            <PhoneCall size={15} color="#14161F" aria-hidden="true" />
            <p style={{ margin: '6px 0 0', fontSize: 11.5, fontWeight: 700, color: 'var(--pk-ink)', lineHeight: 1.25 }}>{t.app.callDesk}</p>
            <p style={{ margin: '2px 0 0', fontSize: 10.5, color: 'var(--pk-grey)' }}>Chala, Vapi</p>
          </a>
        </div>
      </section>
    </div>
  );
}
