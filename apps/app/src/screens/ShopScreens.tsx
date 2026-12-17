import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { formatINR, getEffectiveProductUnitPrice, searchReadyProducts } from '@printkarr/core';
import { Button, Chip, Karru, RollingPrice, Stepper } from '@printkarr/ui';
import { useApp } from '../store';
import { ReadyProductCard } from './HomeScreen';

export function ShopScreen({ initialCategory }: { initialCategory?: string }) {
  const { categories, products, navigate, t } = useApp();
  const [activeCat, setActiveCat] = useState(initialCategory || 'all');
  const [langFilter, setLangFilter] = useState('all');
  const [under60, setUnder60] = useState(false);

  const railCategories = [
    { id: 'all', name: 'All packs', image: '/images/catalog/study.webp' },
    ...categories.filter((c) => !c.uploadPreset),
  ];

  const filtered = products.filter((p) => {
    if (activeCat !== 'all' && p.category !== activeCat) return false;
    if (langFilter !== 'all' && !p.languages.includes(langFilter) && !p.languages.includes('Universal')) return false;
    if (under60 && p.price > 60) return false;
    return true;
  });

  return (
    <div style={{ paddingBottom: 184 }}>
      {/* Filter chips */}
      <div
        style={{
          position: 'sticky',
          top: 58,
          zIndex: 20,
          background: 'var(--pk-paper)',
          borderBottom: '1px solid var(--pk-line)',
          padding: '8px 12px',
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {['all', 'Hindi', 'Gujarati', 'English'].map((lf) => (
          <Chip
            key={lf}
            selected={langFilter === lf}
            onClick={() => setLangFilter(lf)}
            style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }}
          >
            {lf === 'all' ? 'All languages' : lf}
          </Chip>
        ))}
        <Chip
          selected={under60}
          onClick={() => setUnder60((v) => !v)}
          style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }}
        >
          Under ₹60
        </Chip>
      </div>

      {/* Left category rail + Right 2-column grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '68px 1fr', minHeight: 'calc(100dvh - 170px)' }}>
        <aside
          aria-label="Shop categories"
          style={{
            borderRight: '1px solid var(--pk-line)',
            background: 'var(--pk-mist)',
            padding: '8px 0',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {railCategories.map((c) => {
            const active = activeCat === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCat(c.id)}
                style={{
                  position: 'relative',
                  border: 0,
                  background: active ? 'var(--pk-paper)' : 'transparent',
                  padding: '8px 4px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  color: active ? 'var(--pk-cobalt)' : 'var(--pk-grey)',
                  fontWeight: active ? 700 : 500,
                }}
              >
                {active && (
                  <span style={{ position: 'absolute', left: 0, top: 8, bottom: 8, width: 3, background: 'var(--pk-cobalt)', borderRadius: '0 4px 4px 0' }} />
                )}
                <img src={c.image} alt="" width={40} height={40} style={{ width: 40, height: 40, borderRadius: 10, objectFit: 'cover', background: 'var(--pk-mist)' }} />
                <span style={{ fontSize: 10, lineHeight: 1.2, textAlign: 'center' }}>{c.name}</span>
              </button>
            );
          })}
        </aside>

        <div style={{ padding: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h1 style={{ fontSize: 16 }}>
              {activeCat === 'all' ? t.app.allProducts : railCategories.find((c) => c.id === activeCat)?.name || t.app.readyPrints}
            </h1>
            <span className="pk-num" style={{ fontSize: 12, color: 'var(--pk-grey)' }}>
              {filtered.length} {filtered.length === 1 ? t.app.item : t.app.items}
            </span>
          </div>

          {filtered.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {filtered.map((p) => (
                <ReadyProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="pk-card" style={{ padding: 20, textAlign: 'center', marginTop: 12, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Karru pose="confused" size={82} label="No matching packs" />
              <p style={{ margin: '10px 0 0', fontSize: 15, fontWeight: 700 }}>No matching packs</p>
              <p style={{ margin: '4px 0 12px', fontSize: 13, color: 'var(--pk-grey)' }}>
                Reset filters or upload your own file to print.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                <Button variant="secondary" fullWidth onClick={() => { setActiveCat('all'); setLangFilter('all'); setUnder60(false); }}>
                  Reset filters
                </Button>
                <Button variant="primary" fullWidth onClick={() => navigate({ name: 'upload' })}>
                  Upload a file
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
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
        <div style={{ width: 290, aspectRatio: '1 / 1', borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)', overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
          <img src={product.image} alt={product.name} width={360} height={360} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <span style={{ position: 'absolute', bottom: 10, left: 10, padding: '4px 8px', borderRadius: 8, background: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: 600 }}>
            Cover · Swipe for inside pages →
          </span>
        </div>
        {product.previews.map((pg, i) => (
          <div
            key={pg.title}
            className="pk-paper-sheet"
            style={{ width: 250, aspectRatio: '1 / 1', padding: 14, flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div>
              <span className="pk-num" style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)' }}>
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
            <span className="pk-num" style={{ fontSize: 22, fontWeight: 700 }}>{formatINR(unitPrice)}</span>
            {product.mrp > unitPrice && (
              <>
                <span className="pk-num" style={{ fontSize: 14, color: 'var(--pk-grey)', textDecoration: 'line-through' }}>{formatINR(product.mrp)}</span>
                <span className="pk-num" style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-green)', background: 'var(--pk-green-soft)', padding: '2px 6px', borderRadius: 6 }}>
                  Save {formatINR(product.mrp - unitPrice)}
                </span>
              </>
            )}
          </div>
        </div>

        {product.languages.length > 1 && (
          <div>
            <p style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700 }}>{t.app.selectLanguage}</p>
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
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{t.app.copies}</p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>Printed fresh in Chala, Vapi</p>
          </div>
          <Stepper value={qty} min={1} max={200} label={t.app.copies} onChange={setQty} />
        </div>

        {product.multiCopyTiers && product.multiCopyTiers.length > 0 && (
          <div>
            <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 700, color: 'var(--pk-green)' }}>
              {t.app.bulkCopySave}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {product.multiCopyTiers.map((tier) => (
                <Chip key={tier.minQty} selected={qty === tier.minQty} onClick={() => setQty(tier.minQty)} style={{ minHeight: 38, fontSize: 12 }}>
                  {tier.label}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {/* Clear Product Specifications Table — What the buyer receives */}
        <div
          className="pk-card"
          style={{
            padding: 14,
            background: 'var(--pk-mist)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <h2 style={{ fontSize: 15, margin: 0 }}>{t.app.whatYouGet}</h2>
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
            <dt style={{ color: 'var(--pk-grey)', fontWeight: 600 }}>{t.app.specPages}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.pages}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 600 }}>{t.app.specPaper}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.paper}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 600 }}>{t.app.specBinding}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.binding}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 600 }}>{t.app.specPrintType}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>Sharp laser print (ready to use)</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 600 }}>{t.app.specLanguages}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 600 }}>{product.languages.join(', ')}</dd>

            <dt style={{ color: 'var(--pk-grey)', fontWeight: 600 }}>{t.app.specPacking}</dt>
            <dd style={{ margin: 0, color: 'var(--pk-ink)', fontWeight: 500 }}>{t.app.specPackingVal}</dd>
          </dl>
        </div>

        <div style={{ borderTop: '1px solid var(--pk-line)', paddingTop: 12 }}>
          <h2 style={{ fontSize: 15, marginBottom: 4 }}>About this pack</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--pk-grey)', lineHeight: 1.5 }}>{product.description}</p>
        </div>
      </div>

      {paired.length > 0 && (
        <section style={{ paddingTop: 20 }}>
          <h2 style={{ fontSize: 16, padding: '0 16px 10px' }}>{t.app.beforeCheckout}</h2>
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
          boxShadow: '0 -4px 16px rgba(20, 22, 31, 0.08)',
        }}
      >
        <div>
          <span style={{ display: 'block', fontSize: 12, color: 'var(--pk-grey)' }}>
            {qty} {qty === 1 ? 'copy' : 'copies'} · {selectedLang}
          </span>
          <RollingPrice
            value={formatINR(unitPrice * qty)}
            style={{ display: 'block', fontSize: 20, fontWeight: 700 }}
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
    <div style={{ padding: '12px 16px 184px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ position: 'relative' }}>
        <Search size={18} color="#555B6B" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search "${hints[hintIdx]}"`}
          autoFocus
          style={{
            width: '100%',
            minHeight: 44,
            padding: '10px 40px 10px 38px',
            borderRadius: 12,
            border: '1px solid var(--pk-line)',
            fontSize: 16,
            color: 'var(--pk-ink)',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, border: 0, background: 'transparent', color: 'var(--pk-grey)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {!query.trim() ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {recentSearches.length > 0 && (
            <div>
              <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}>Recent</p>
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
            <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}>Popular</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {popular.map((term) => (
                <Chip key={term} onClick={() => pickTerm(term)} style={{ minHeight: 38, fontSize: 13 }}>
                  {term}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}>Custom print guides (How to prepare &amp; print)</p>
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
                <Chip key={g.slug} onClick={() => navigate({ name: 'guide', slug: g.slug }, 'push')} style={{ minHeight: 38, fontSize: 13 }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {hits.map((p) => (
              <ReadyProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      ) : (
        <div className="pk-card" style={{ padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Karru pose="confused" size={92} label="No matching ready print" />
          <p style={{ margin: '10px 0 0', fontSize: 16, fontWeight: 700 }}>No matching ready print</p>
          <p style={{ margin: '6px 0 16px', fontSize: 13, color: 'var(--pk-grey)' }}>
            Upload your own PDF or photo to print, or request this item on WhatsApp.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
            <Button variant="primary" fullWidth onClick={() => navigate({ name: 'upload' })}>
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
