import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  calculateFilePrice,
  formatINR,
  getNextSlabSaving,
  type BindingType,
  type PaperType,
  type PrintColorMode,
  type PrintSides,
} from '@printkarr/core';
import { Button, Chip, CountingPagesBadge, PaperSheet, RollingPrice, Stepper } from '@printkarr/ui';
import { useApp } from '../store';

function parsePageRanges(raw: string, maxPages: number): Set<number> {
  const out = new Set<number>();
  for (const part of raw.split(/[,\s]+/)) {
    const clean = part.trim();
    if (!clean) continue;
    const rangeMatch = clean.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const a = Math.max(1, Math.min(maxPages, Number(rangeMatch[1])));
      const b = Math.max(1, Math.min(maxPages, Number(rangeMatch[2])));
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      for (let p = lo; p <= hi; p++) out.add(p);
    } else if (/^\d+$/.test(clean)) {
      const p = Number(clean);
      if (p >= 1 && p <= maxPages) out.add(p);
    }
  }
  return out;
}

function formatPageSet(set: Set<number>): string {
  return Array.from(set).sort((a, b) => a - b).join(', ');
}

export function SettingsScreen({ draftId }: { draftId: string }) {
  const { drafts, upsertDraft, cart, config, addOrUpdateFile, navigate, showToast, t } = useApp();
  const existingCartFile = cart.files.find((f) => f.draftId === draftId);
  const draft = drafts.find((d) => d.draftId === draftId);

  const fileName = existingCartFile?.name || draft?.name || 'Document.pdf';
  const fileExt = existingCartFile?.fileExt || draft?.fileExt || 'pdf';
  const initialPages = Math.max(1, existingCartFile?.pages || draft?.pages || 1);
  const [pages, setPagesState] = useState<number>(initialPages);

  const [printType, setPrintType] = useState<PrintColorMode>(existingCartFile?.printType || 'bw');
  const [colorPagesSet, setColorPagesSet] = useState<Set<number>>(
    () => new Set(existingCartFile?.colorPageList || [])
  );
  const [mixedInput, setMixedInput] = useState<string>(() =>
    existingCartFile?.colorPageList?.length ? existingCartFile.colorPageList.join(', ') : ''
  );
  const [sides, setSides] = useState<PrintSides>(existingCartFile?.sides || 'double');
  const [copies, setCopies] = useState<number>(existingCartFile?.copies || 1);
  const [paper, setPaper] = useState<PaperType>(
    existingCartFile?.paper || (draft?.preset === 'photo' ? 'glossy' : draft?.preset === 'sticker' ? 'sticker' : '75gsm')
  );
  const [binding, setBinding] = useState<BindingType>(
    existingCartFile?.binding || (draft?.preset === 'binding' ? 'spiral' : 'none')
  );
  const [advancedOpen, setAdvancedOpen] = useState<boolean>(
    Boolean(existingCartFile?.paper && existingCartFile.paper !== '75gsm') ||
      Boolean(existingCartFile?.binding && existingCartFile.binding !== 'none') ||
      Boolean(draft?.preset)
  );

  const quote = calculateFilePrice(
    {
      draftId,
      name: fileName,
      fileExt,
      pages,
      copies,
      printType,
      colorPages: printType === 'mixed' ? colorPagesSet.size : printType === 'color' ? pages : 0,
      sides,
      paper,
      binding,
    },
    config.pricing
  );

  const nextSlab = getNextSlabSaving(quote.totalSides, config.pricing.slabs);

  const setPages = (nextPages: number) => {
    const clamped = Math.max(1, Math.min(500, Math.round(nextPages)));
    setPagesState(clamped);
    setColorPagesSet((prev) => {
      const pruned = new Set(Array.from(prev).filter((p) => p <= clamped));
      setMixedInput(formatPageSet(pruned));
      return pruned;
    });
    if (draft) {
      upsertDraft({ ...draft, pages: clamped });
    }
  };

  const toggleColorPage = (pg: number) => {
    setColorPagesSet((prev) => {
      const next = new Set(prev);
      if (next.has(pg)) next.delete(pg);
      else next.add(pg);
      setMixedInput(formatPageSet(next));
      return next;
    });
  };

  const handleMixedTextChange = (val: string) => {
    setMixedInput(val);
    setColorPagesSet(parsePageRanges(val, pages));
  };

  const handleAdd = () => {
    addOrUpdateFile({
      draftId,
      name: fileName,
      fileExt,
      pages,
      copies,
      printType,
      colorPages: printType === 'mixed' ? colorPagesSet.size : printType === 'color' ? pages : 0,
      colorPageList: Array.from(colorPagesSet).sort((a, b) => a - b),
      sides,
      paper,
      binding,
    });
    showToast(`Added ${fileName} to cart`, 'success');
    navigate({ name: 'upload' }, 'pop');
  };

  return (
    <div style={{ padding: '16px 16px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 3-Step Checkout Progress */}
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <li style={{ borderTop: '2px solid var(--pk-green)', paddingTop: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--pk-green)' }}>1. Upload</span>
        </li>
        <li style={{ borderTop: '2px solid var(--pk-cobalt)', paddingTop: 6 }} aria-current="step">
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-cobalt)' }}>2. Settings</span>
        </li>
        <li style={{ borderTop: '2px solid var(--pk-line)', paddingTop: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--pk-grey)' }}>3. Cart &amp; pay</span>
        </li>
      </ol>

      {/* Live Visual Sheet Preview (shows B&W/Colour + binding spine live!) */}
      <PaperSheet style={{ padding: 14, background: 'var(--pk-mist)', display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            position: 'relative',
            width: 60,
            height: 78,
            borderRadius: 4,
            background: '#FFFFFF',
            border: '1px solid var(--pk-line)',
            padding: '10px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            flexShrink: 0,
          }}
        >
          {/* Animated binding spine preview (Master Prompt §4: Preview gets spiral or staple) */}
          {binding === 'spiral' || binding === 'wiro' ? (
            <div
              key={binding}
              className="pk-anim-bind-enter"
              style={{ position: 'absolute', left: -5, top: 8, bottom: 8, width: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              {[0, 1, 2, 3, 4].map((ring) => (
                <span
                  key={ring}
                  style={{
                    height: binding === 'wiro' ? 5 : 4,
                    borderRadius: 99,
                    background: binding === 'wiro' ? 'var(--pk-cobalt)' : 'var(--pk-ink)',
                    display: 'block',
                  }}
                />
              ))}
            </div>
          ) : binding === 'staple' ? (
            <span
              key="staple"
              className="pk-anim-bind-enter"
              style={{ position: 'absolute', left: 3, top: 6, width: 10, height: 2.5, borderRadius: 1, background: 'var(--pk-ink)', transform: 'rotate(-45deg)' }}
            />
          ) : binding === 'hardcover' ? (
            <span
              key="hardcover"
              className="pk-anim-bind-enter"
              style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 7, borderRadius: '3px 0 0 3px', background: 'var(--pk-cobalt)' }}
            />
          ) : null}

          <span style={{ height: 6, borderRadius: 2, background: printType === 'bw' ? '#14161F' : '#2440E6', width: '75%' }} />
          <span style={{ height: 4, borderRadius: 2, background: '#D9DCE5', width: '100%' }} />
          <span style={{ height: 4, borderRadius: 2, background: printType === 'color' ? '#FFE14D' : '#D9DCE5', width: '85%' }} />
          <span style={{ height: 4, borderRadius: 2, background: '#D9DCE5', width: '90%' }} />
          <span className="pk-num" style={{ marginTop: 'auto', fontSize: 10, fontWeight: 700, color: 'var(--pk-grey)' }}>
            {pages}p
          </span>
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {fileName}
          </p>
          <div style={{ margin: '4px 0 0', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, fontSize: 12, color: 'var(--pk-grey)' }}>
            <CountingPagesBadge targetPages={pages} />
            <span className="pk-num">
              · {printType === 'mixed' ? `${colorPagesSet.size} colour, ${pages - colorPagesSet.size} B&W` : printType.toUpperCase()} · {sides === 'double' ? 'Double side' : 'Single side'}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--pk-cobalt)', fontWeight: 600 }}>
            {paper.toUpperCase()} · {binding === 'none' ? 'No binding' : `${binding} binding`}
          </p>
        </div>
      </PaperSheet>

      {/* Primary Choices (Fewer choices at once — Master Prompt §5) */}
      <div>
        <p style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700 }}>{t.app.colourMode}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label={t.app.colourMode}>
          <Chip selected={printType === 'bw'} onClick={() => setPrintType('bw')}>
            {t.app.bwOption} · ₹{config.pricing.slabs[0]?.bwRate ?? 3}
          </Chip>
          <Chip selected={printType === 'color'} onClick={() => setPrintType('color')}>
            {t.app.colourOption} · ₹{config.pricing.slabs[0]?.colorRate ?? 6}
          </Chip>
          <Chip
            selected={printType === 'mixed'}
            onClick={() => {
              setPrintType('mixed');
              if (colorPagesSet.size === 0 && pages >= 1) {
                const init = new Set([1]);
                setColorPagesSet(init);
                setMixedInput('1');
              }
            }}
          >
            {t.app.mixedOption}
          </Chip>
        </div>

        {printType === 'mixed' && (
          <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-ink)' }}>{t.app.mixedHint}</span>
              <span className="pk-num" style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-cobalt)', whiteSpace: 'nowrap' }}>
                {colorPagesSet.size}/{pages} {t.app.colourOption}
              </span>
            </div>
            <input
              type="text"
              value={mixedInput}
              onChange={(e) => handleMixedTextChange(e.target.value)}
              placeholder={t.app.mixedInputPlaceholder}
              aria-label="Colour page numbers or ranges"
              style={{
                width: '100%',
                minHeight: 42,
                padding: '0 12px',
                borderRadius: 10,
                border: '1px solid var(--pk-line)',
                background: '#FFFFFF',
                fontSize: 14,
                color: 'var(--pk-ink)',
              }}
            />
            {pages <= 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#FFFFFF', border: '1px solid var(--pk-line)' }}>
                <span style={{ fontSize: 12, color: 'var(--pk-grey)' }}>PDF has more pages? Set total pages:</span>
                <Stepper value={pages} min={1} max={500} label={t.app.totalPages} onChange={setPages} />
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
              {Array.from({ length: Math.min(pages, 60) }, (_, i) => i + 1).map((pg) => {
                const selected = colorPagesSet.has(pg);
                return (
                  <button
                    key={pg}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleColorPage(pg)}
                    className="pk-num"
                    style={{
                      minHeight: 40,
                      borderRadius: 8,
                      border: selected ? '1px solid var(--pk-cobalt)' : '1px solid var(--pk-line)',
                      background: selected ? 'var(--pk-cobalt)' : '#FFFFFF',
                      color: selected ? '#FFFFFF' : 'var(--pk-ink)',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    {pg}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Total pages adjustment (helpful for compressed PDFs where page count was estimated) */}
      <div className="pk-card" style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{t.app.totalPages}</span>
          <span className="pk-num" style={{ fontSize: 12, color: 'var(--pk-grey)' }}>
            Auto-detected · tap + / − if needed
          </span>
        </div>
        <Stepper value={pages} min={1} max={500} label={t.app.totalPages} onChange={setPages} />
      </div>

      <div>
        <p style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700 }}>{t.app.sides}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label={t.app.sides}>
          <Chip selected={sides === 'double'} onClick={() => setSides('double')}>
            {t.app.doubleSide}
          </Chip>
          <Chip selected={sides === 'single'} onClick={() => setSides('single')}>
            {t.app.singleSide}
          </Chip>
        </div>
      </div>

      <div className="pk-card" style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{t.app.copies}</span>
          <span className="pk-num" style={{ fontSize: 12, color: 'var(--pk-grey)' }}>
            {quote.totalSides} printed sides
          </span>
        </div>
        <Stepper value={copies} min={1} max={200} label={t.app.copies} onChange={setCopies} />
      </div>

      {/* Honest next-slab saving callout */}
      {nextSlab && nextSlab.sidesNeeded <= 25 && (
        <div style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--pk-green-soft)', color: 'var(--pk-green)', fontSize: 12, fontWeight: 600 }}>
          Add {nextSlab.sidesNeeded} more sides (e.g. another copy) to unlock {formatINR(nextSlab.nextBwRate, true)}/side B&amp;W bulk rate.
        </div>
      )}

      {/* Single honest binding upsell on 20+ pages (never preselected) */}
      {pages >= 20 && binding === 'none' && (
        <div style={{ padding: 12, borderRadius: 12, background: 'var(--pk-mist)', border: '1px solid var(--pk-line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>20+ pages — add spiral binding?</p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--pk-grey)' }}>
              Clear cover keeps pages flat (+{formatINR(config.pricing.bindingFees.spiral)}).
            </p>
          </div>
          <Button variant="secondary" onClick={() => { setBinding('spiral'); setAdvancedOpen(true); }} style={{ minHeight: 38, padding: '0 12px', fontSize: 12, flexShrink: 0 }}>
            Add ₹{config.pricing.bindingFees.spiral}
          </Button>
        </div>
      )}

      {/* Advanced options collapsed by default (Master Prompt §5) */}
      <div className="pk-card" style={{ overflow: 'hidden' }}>
        <button
          type="button"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((v) => !v)}
          style={{
            width: '100%',
            minHeight: 48,
            padding: '0 14px',
            border: 0,
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 14,
            fontWeight: 700,
            color: 'var(--pk-ink)',
          }}
        >
          <span>Paper &amp; binding options</span>
          {advancedOpen ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
        </button>

        {advancedOpen && (
          <div style={{ padding: '4px 14px 14px', display: 'flex', flexDirection: 'column', gap: 14, borderTop: '1px solid var(--pk-line)' }}>
            <div>
              <p style={{ margin: '10px 0 8px', fontSize: 13, fontWeight: 700 }}>Paper</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Chip selected={paper === '75gsm'} onClick={() => setPaper('75gsm')}>75 GSM Standard</Chip>
                <Chip selected={paper === '100gsm'} onClick={() => setPaper('100gsm')}>100 GSM +₹1/pg</Chip>
                <Chip selected={paper === 'glossy'} onClick={() => setPaper('glossy')}>Glossy ₹17/pg</Chip>
                <Chip selected={paper === 'sticker'} onClick={() => setPaper('sticker')}>Sticker ₹69</Chip>
              </div>
            </div>

            <div>
              <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}>Binding</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(['none', 'staple', 'spiral', 'wiro', 'hardcover'] as BindingType[]).map((b) => (
                  <Chip key={b} selected={binding === b} onClick={() => setBinding(b)}>
                    {b === 'none' ? 'None' : `${b[0].toUpperCase() + b.slice(1)} +₹${config.pricing.bindingFees[b]}`}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Live Price + Add to Cart (anchored solidly to viewport bottom) */}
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
            {quote.bindingCost > 0 ? `Print ${formatINR(quote.printCost)} + Bind ${formatINR(quote.bindingCost)}` : `${quote.totalSides} sides`}
          </span>
          <RollingPrice
            value={formatINR(quote.lineTotal)}
            style={{ display: 'block', fontSize: 20, fontWeight: 700, color: 'var(--pk-ink)' }}
          />
        </div>
        <Button variant="primary" onClick={handleAdd} style={{ padding: '0 24px', fontSize: 15 }}>
          {t.app.addToCart}
        </Button>
      </div>
    </div>
  );
}
