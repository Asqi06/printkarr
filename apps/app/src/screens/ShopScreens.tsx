import { useEffect, useState } from 'react';
import { Search, Truck, X } from 'lucide-react';
import { formatINR, getEffectiveProductUnitPrice, searchReadyProducts } from '@printkarr/core';
import { Button, Chip, Karru, RollingPrice, Stepper } from '@printkarr/ui';
import { useApp } from '../store';
import { ReadyProductCard } from './HomeScreen';

const SHOP_TABS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pooja', label: 'Aarti & Pooja' },
  { id: 'kids', label: 'Coloring & Kids' },
  { id: 'study', label: 'Study Packs' },
  { id: 'forms', label: 'Forms' },
  { id: 'addons', label: 'Stationery' },
];

export function ShopScreen({ initialCategory }: { initialCategory?: string }) {
  const { products, navigate, t, config, cartEstimate, location, shopSearchQuery, setShopSearchQuery } = useApp();
  const [activeCat, setActiveCat] = useState(initialCategory || 'all');

  useEffect(() => {
    if (initialCategory) setActiveCat(initialCategory);
  }, [initialCategory]);

  const queryMatches = shopSearchQuery.trim() ? searchReadyProducts(shopSearchQuery, products) : products;
  const filtered = queryMatches.filter((p) => {
    if (activeCat !== 'all' && p.category !== activeCat) return false;
    return true;
  });

  const freeEnabled = config.pricing.delivery.freeDeliveryEnabled;
  const threshold = config.pricing.delivery.freeDeliveryThreshold || 149;
  const subtotal = cartEstimate.itemsSubtotal;
  const remaining = Math.max(0, threshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / threshold) * 100));

  const shortArea = location.label.split(/[\/,(]/)[0].trim() || 'Vapi';
  const sectionHeading = shopSearchQuery.trim()
    ? `Results for "${shopSearchQuery.trim()}"`
    : activeCat === 'all'
      ? `Popular near ${shortArea}`
      : SHOP_TABS.find((tab) => tab.id === activeCat)?.label || t.app.readyPrints;

  return (
    <div
      style={{
        padding: '16px 16px 176px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* Goal-Gradient Free Delivery Progress Strip */}
      {freeEnabled && (
        <section
          aria-label="Free delivery progress"
          style={{
            borderRadius: 14,
            background: 'var(--pk-secondary-tint)',
            border: '1px solid var(--pk-line)',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <Truck size={15} color="var(--pk-cobalt)" strokeWidth={2} style={{ flexShrink: 0 }} aria-hidden="true" />
              <p
                className="pk-num"
                style={{
                  margin: 0,
                  fontSize: 12,
                  lineHeight: '16px',
                  fontWeight: 500,
                  color: 'var(--pk-secondary-tint-ink)',
                }}
              >
                {remaining > 0 ? `Add ${formatINR(remaining)} more for free delivery` : 'Free delivery unlocked!'}
              </p>
            </div>
            <span
              className="pk-mono"
              style={{
                fontSize: 12,
                lineHeight: '16px',
                color: 'var(--pk-secondary-tint-ink)',
                flexShrink: 0,
              }}
            >
              {formatINR(subtotal)}/{formatINR(threshold)}
            </span>
          </div>
          <div
            style={{
              width: '100%',
              height: 6,
              borderRadius: 9999,
              background: 'var(--pk-paper)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                borderRadius: 9999,
                background: remaining === 0 ? 'var(--pk-green)' : 'var(--pk-cobalt)',
                width: `${progressPct}%`,
                transition: 'width 220ms cubic-bezier(0.2, 0, 0, 1)',
              }}
            />
          </div>
        </section>
      )}

      {/* Horizontal Pill Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Shop categories"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {SHOP_TABS.map((tab) => {
          const selected = activeCat === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveCat(tab.id)}
              style={{
                flexShrink: 0,
                borderRadius: 9999,
                padding: '0 16px',
                minHeight: 36,
                fontSize: 12,
                lineHeight: '16px',
                fontWeight: 500,
                background: selected ? 'var(--pk-ink)' : 'var(--pk-surface-low)',
                color: selected ? '#FFFFFF' : 'var(--pk-ink)',
                border: selected ? '1px solid var(--pk-ink)' : '1px solid var(--pk-line)',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Section Header + 2-Column Product Grid */}
      <section aria-labelledby="shop-bestsellers-heading" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <h2
            id="shop-bestsellers-heading"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 18,
              lineHeight: '24px',
              fontWeight: 400,
              color: 'var(--pk-ink)',
              margin: 0,
            }}
          >
            {sectionHeading}
          </h2>
          <span className="pk-num" style={{ fontSize: 12, lineHeight: '16px', color: 'var(--pk-grey)', flexShrink: 0 }}>
            {filtered.length} {filtered.length === 1 ? t.app.item : t.app.items}
          </span>
        </div>

        {filtered.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 8,
              alignItems: 'stretch',
            }}
          >
            {filtered.map((p) => (
              <ReadyProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div
            className="pk-card"
            style={{
              padding: 20,
              textAlign: 'center',
              marginTop: 8,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <Karru pose="confused" size={82} label="No matching packs" />
            <p style={{ margin: '10px 0 0', fontSize: 15, fontWeight: 600 }}>No matching packs</p>
            <p style={{ margin: '4px 0 12px', fontSize: 13, color: 'var(--pk-grey)' }}>
              Reset filters or upload your own file to print.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setActiveCat('all');
                  setShopSearchQuery('');
                }}
              >
                Reset filters
              </Button>
              <Button variant="primary" fullWidth onClick={() => navigate({ name: 'upload' }, 'tab')}>
                Upload a file
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function ProductScreen({ slug }: { slug: string }) {
  const { products, addProduct, showToast, t } = useApp();
  const product = products.find((p) => p.slug === slug || p.id === slug) || products[0];
  const [selectedLang, setSelectedLang] = useState(product.languages[0] || 'English');
  const [qty, setQty] = useState(1);

  const unitPrice = getEffectiveProductUnitPrice({
    id: product.id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    mrp: product.mrp,
    qty,
    language: selectedLang,
    image: product.image,
    multiCopyTiers: product.multiCopyTiers,
  });

  const paired = product.pairedIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div style={{ paddingBottom: 176 }}>
      {/* Swipeable Cover + 3 Inside-Page Preview Cards */}
      <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '12px 16px', scrollbarWidth: 'none' }}>
        <div style={{ width: 290, aspectRatio: '1 / 1', borderRadius: 14, background: 'var(--pk-surface-low)', border: '1px solid var(--pk-line)', overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
          <img src={product.image} alt={product.name} width={360} height={360} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <span style={{ position: 'absolute', bottom: 10, left: 10, padding: '4px 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.94)', fontSize: 11, fontWeight: 600 }}>
            Cover · Swipe for inside pages →
          </span>
        </div>
        {product.previews.map((pg, i) => (
          <div
            key={pg.title}
            className="pk-paper-sheet"
            style={{ width: 250, aspectRatio: '1 / 1', padding: 14, borderRadius: 14, flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div>
              <span className="pk-num" style={{ fontSize: 11, fontWeight: 600, color: 'var(--pk-cobalt)' }}>
                Inside preview {i + 1} / {product.previews.length}
              </span>
              <h2 style={{ fontSize: 16, marginTop: 6 }}>{pg.title}</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>{pg.subtitle}</p>
            </div>
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: 'var(--pk-ink)', borderTop: '1px dashed var(--pk-line)', paddingTop: 10 }}>
              {pg.lines.map((l) => (
                <li key={l} style={{ marginBottom: 4 }}>{l}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div style={{ padding: '4px 16px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>{product.name}</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--pk-grey)' }}>
            {product.pages} · {product.binding} · {product.paper}
          </p>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span className="pk-num" style={{ fontSize: 22, fontWeight: 600 }}>{formatINR(unitPrice)}</span>
            {product.mrp > unitPrice && (
              <>
                <span className="pk-num" style={{ fontSize: 14, color: 'var(--pk-grey)', textDecoration: 'line-through' }}>{formatINR(product.mrp)}</span>
                <span className="pk-num" style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-green)', background: 'var(--pk-green-soft)', padding: '2px 8px', borderRadius: 9999 }}>
                  Save {formatINR(product.mrp - unitPrice)}
                </span>
              </>
            )}
          </div>
        </div>

        {product.languages.length > 1 && (
          <div>
            <p style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 600 }}>{t.app.selectLanguage}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {product.languages.map((l) => (
                <Chip key={l} selected={selectedLang === l} onClick={() => setSelectedLang(l)}>
                  {l}
                </Chip>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{t.app.copies}</p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>Printed fresh in Chala, Vapi</p>
          </div>
          <Stepper value={qty} min={1} max={200} label={t.app.copies} onChange={setQty} />
        </div>

        {product.multiCopyTiers && product.multiCopyTiers.length > 0 && (
          <div>
            <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 600, color: 'var(--pk-green)' }}>
              {t.app.bulkCopySave}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {product.multiCopyTiers.map((tier) => (
                <Chip key={tier.minQty} selected={qty === tier.minQty} onClick={() => setQty(tier.minQty)} style={{ minHeight: 36, fontSize: 12 }}>
                  {tier.label}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {/* Clear Product Specifications Table */}
        <div
          style={{
            padding: 14,
            borderRadius: 14,
            border: '1px solid var(--pk-line)',
            background: 'var(--pk-surface-low)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <h2 style={{ fontSize: 16, margin: 0 }}>{t.app.whatYouGet}</h2>
          <dl
            style={{
              margin: 0,
              display: 'grid',
              gridTemplateColumns: '112px 1fr',
              rowGap: 8,
              columnGap: 10,
              fontSize: 13,
            }}
          >
            <dt style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>{t.app.specPages}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.pages}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>{t.app.specPaper}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.paper}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>{t.app.specBinding}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.binding}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>{t.app.specPrintType}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>Sharp laser print (ready to use)</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>{t.app.specLanguages}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.languages.join(', ')}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 500 }}>{t.app.specPacking}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 500 }}>{t.app.specPackingVal}</dd>
          </dl>
        </div>

        <div style={{ borderTop: '1px solid var(--pk-line)', paddingTop: 12 }}>
          <h2 style={{ fontSize: 16, marginBottom: 4 }}>About this pack</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--pk-grey)', lineHeight: 1.5 }}>{product.description}</p>
        </div>
      </div>

      {paired.length > 0 && (
        <section style={{ paddingTop: 20 }}>
          <h2 style={{ fontSize: 18, padding: '0 16px 10px' }}>{t.app.beforeCheckout}</h2>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 16px', scrollbarWidth: 'none' }}>
            {paired.map((p) => (
              <ReadyProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Add Bar — permanently anchored to viewport bottom */}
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
          boxShadow: '0 -4px 16px rgba(26, 27, 35, 0.08)',
        }}
      >
        <div>
          <span style={{ display: 'block', fontSize: 12, color: 'var(--pk-grey)' }}>
            {qty} {qty === 1 ? 'copy' : 'copies'} · {selectedLang}
          </span>
          <RollingPrice
            value={formatINR(unitPrice * qty)}
            style={{ display: 'block', fontSize: 20, fontWeight: 600 }}
          />
        </div>
        <Button
          variant="primary"
          className="pk-shimmer"
          onClick={() => {
            addProduct(product, qty, selectedLang);
            showToast(`${t.app.addedToCart}: ${product.shortName} ×${qty}`, 'success');
          }}
          style={{ padding: '0 24px', fontSize: 15 }}
        >
          {t.app.addToCart}
        </Button>
      </div>
    </div>
  );
}

export function SearchScreen() {
  const { products, recentSearches, addRecentSearch, navigate, config } = useApp();
  const [query, setQuery] = useState('');
  const [hintIdx, setHintIdx] = useState(0);
  const hints = ['Spiral bound project', 'Custom sticker sheets', 'Business brochures', 'Aarti Sangrah', 'Admit card print', 'Glossy photo prints'];
  const popular = ['Aarti Sangrah', 'Hanuman Chalisa', 'Kids colouring', 'Graph sheets', 'Exam kit', 'Folder', 'Lamination'];
  const hits = searchReadyProducts(query, products);

  useEffect(() => {
    const t = setInterval(() => setHintIdx((i) => (i + 1) % hints.length), 2400);
    return () => clearInterval(t);
  }, []);

  const pickTerm = (t: string) => {
    setQuery(t);
    addRecentSearch(t);
  };

  return (
    <div style={{ padding: '16px 16px 184px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ position: 'relative' }}>
        <Search size={17} color="var(--pk-grey)" style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search "${hints[hintIdx]}"`}
          autoFocus
          style={{
            width: '100%',
            minHeight: 48,
            padding: '10px 44px 10px 42px',
            borderRadius: 9999,
            border: '1px solid var(--pk-line)',
            background: 'var(--pk-surface-low)',
            fontSize: 14,
            color: 'var(--pk-ink)',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: 9999, border: 0, background: 'transparent', color: 'var(--pk-grey)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {!query.trim() ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {recentSearches.length > 0 && (
            <div>
              <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 600 }}>Recent</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {recentSearches.map((r) => (
                  <Chip key={r} onClick={() => pickTerm(r)} style={{ minHeight: 36, fontSize: 12 }}>
                    {r}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <div>
            <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 600 }}>Popular</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {popular.map((term) => (
                <Chip key={term} onClick={() => pickTerm(term)} style={{ minHeight: 36, fontSize: 13 }}>
                  {term}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 600 }}>Custom print guides (How to prepare &amp; print)</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(
                [
                  { slug: 'stickers', label: 'Stickers & labels' },
                  { slug: 'brochures', label: 'Brochures & flyers' },
                  { slug: 'photos', label: 'Glossy photos' },
                  { slug: 'binding', label: 'Spiral & wiro binding' },
                  { slug: 'certificates', label: 'Certificates' },
                ] as const
              ).map((g) => (
                <Chip key={g.slug} onClick={() => navigate({ name: 'guide', slug: g.slug }, 'push')} style={{ minHeight: 36, fontSize: 13 }}>
                  {g.label} →
                </Chip>
              ))}
            </div>
          </div>
        </div>
      ) : hits.length > 0 ? (
        <div>
          <p className="pk-num" style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--pk-grey)' }}>
            {hits.length} {hits.length === 1 ? 'result' : 'results'}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {hits.map((p) => (
              <ReadyProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      ) : (
        <div className="pk-card" style={{ padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Karru pose="confused" size={92} label="No matching ready print" />
          <p style={{ margin: '10px 0 0', fontSize: 16, fontWeight: 600 }}>No matching ready print</p>
          <p style={{ margin: '6px 0 16px', fontSize: 13, color: 'var(--pk-grey)' }}>
            Upload your own PDF or photo to print, or request this item on WhatsApp.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
            <Button variant="primary" fullWidth onClick={() => navigate({ name: 'upload' }, 'tab')}>
              Upload a file
            </Button>
            <a
              href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(`Hi PrintKarr, please add this ready print: ${query}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="pk-btn pk-btn--secondary"
              style={{ width: '100%' }}
            >
              Request on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
