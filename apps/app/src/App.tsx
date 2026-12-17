import { useState } from 'react';
import {
  Home,
  ShoppingBag,
  Upload,
  FileText,
  User,
  MapPin,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import {
  calculateFilePrice,
  DEFAULT_PRICING_CONFIG,
  formatINR,
  getDictionary,
  getNextSlabSaving,
  type BindingType,
  type Lang,
  type PrintColorMode,
} from '@printkarr/core';
import { BottomSheet, Button, Chip, PaperSheet, RegistrationMark, Stepper } from '@printkarr/ui';

type TabKey = 'home' | 'shop' | 'upload' | 'orders' | 'account';

export function App() {
  const [lang, setLang] = useState<Lang>('hinglish');
  const [tab, setTab] = useState<TabKey>('home');
  const [locOpen, setLocOpen] = useState(false);
  const [area, setArea] = useState('Chala, Vapi');

  // Interactive shared pricing preview using @printkarr/core
  const [pages, setPages] = useState(24);
  const [copies, setCopies] = useState(1);
  const [printType, setPrintType] = useState<PrintColorMode>('bw');
  const [binding, setBinding] = useState<BindingType>('none');

  const dict = getDictionary(lang);
  const quote = calculateFilePrice(
    {
      draftId: 'preview',
      name: 'Assignment.pdf',
      fileExt: 'pdf',
      pages,
      copies,
      printType,
      colorPages: printType === 'color' ? pages : 0,
      sides: 'double',
      paper: '75gsm',
      binding,
    },
    DEFAULT_PRICING_CONFIG
  );
  const nextSlab = getNextSlabSaving(quote.totalSides, DEFAULT_PRICING_CONFIG.slabs);

  const cycleLang = () => {
    const next: Lang = lang === 'hinglish' ? 'en' : lang === 'en' ? 'gu' : 'hinglish';
    setLang(next);
    document.documentElement.lang = next === 'gu' ? 'gu-IN' : 'en-IN';
  };

  return (
    <div className="pk-column">
      {/* Top App Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'var(--pk-paper)',
          borderBottom: '1px solid var(--pk-line)',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={() => setLocOpen(true)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            minHeight: 44,
            justifyContent: 'center',
            border: 0,
            background: 'transparent',
            padding: 0,
            textAlign: 'left',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 700, color: 'var(--pk-ink)' }}>
            <MapPin size={16} strokeWidth={2} color="#2440E6" aria-hidden="true" />
            <span>{area}</span>
            <ChevronDown size={14} strokeWidth={2} color="#555B6B" aria-hidden="true" />
          </span>
          <span style={{ fontSize: 12, color: 'var(--pk-grey)' }}>
            Chala Hub · Server status synced in Phase 2
          </span>
        </button>

        <button
          type="button"
          onClick={cycleLang}
          aria-label="Switch language"
          style={{
            minHeight: 44,
            minWidth: 44,
            padding: '0 12px',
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
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '16px 16px 96px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <RegistrationMark label="PrintKarr App · Phase 1 Shell" />
          <span className="pk-num" style={{ fontSize: 12, color: 'var(--pk-grey)' }}>
            in.printkarr.app
          </span>
        </div>

        {/* Primary Cobalt Upload Moment */}
        <section
          style={{
            background: 'var(--pk-cobalt)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-card)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <h1 style={{ color: '#FFFFFF', fontSize: 22 }}>{dict.app.uploadHeadline}</h1>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.88)' }}>
              {dict.app.uploadSub}
            </p>
          </div>
          <Button variant="highlighter" fullWidth onClick={() => setTab('upload')}>
            <Upload size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>{dict.app.uploadCta}</span>
          </Button>
          <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.82)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
            <span>{dict.app.privacyTrust}</span>
          </p>
        </section>

        {/* Shared Core Pricing + UI Primitives Preview */}
        <PaperSheet folded style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <h2 style={{ fontSize: 18 }}>Live print estimator</h2>
            <span className="pk-num" style={{ fontSize: 20, fontWeight: 700, color: 'var(--pk-ink)' }}>
              {formatINR(quote.lineTotal)}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Colour option">
            <Chip selected={printType === 'bw'} onClick={() => setPrintType('bw')}>
              B&amp;W
            </Chip>
            <Chip selected={printType === 'color'} onClick={() => setPrintType('color')}>
              Colour
            </Chip>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Binding option">
            <Chip selected={binding === 'none'} onClick={() => setBinding('none')}>
              No binding
            </Chip>
            <Chip selected={binding === 'staple'} onClick={() => setBinding('staple')}>
              Staple +₹5
            </Chip>
            <Chip selected={binding === 'spiral'} onClick={() => setBinding('spiral')}>
              Spiral +₹30
            </Chip>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>Pages</span>
              <span className="pk-num" style={{ fontSize: 12, color: 'var(--pk-grey)' }}>
                {quote.totalSides} total sides
              </span>
            </div>
            <Stepper value={pages} min={1} max={500} label="Pages" onChange={setPages} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Copies</span>
            <Stepper value={copies} min={1} max={100} label="Copies" onChange={setCopies} />
          </div>

          <hr className="pk-perf" />

          <div style={{ fontSize: 12, color: 'var(--pk-grey)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Printing</span>
              <span className="pk-num" style={{ fontWeight: 600, color: 'var(--pk-ink)' }}>
                {formatINR(quote.printCost)}
              </span>
            </div>
            {quote.bindingCost > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Binding</span>
                <span className="pk-num" style={{ fontWeight: 600, color: 'var(--pk-ink)' }}>
                  {formatINR(quote.bindingCost)}
                </span>
              </div>
            ) : null}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Delivery</span>
              <span>{dict.app.deliveryPending}</span>
            </div>
          </div>

          {nextSlab ? (
            <p
              className="pk-num"
              style={{
                margin: 0,
                padding: '8px 12px',
                borderRadius: 8,
                background: 'var(--pk-green-soft)',
                color: 'var(--pk-green)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Add {nextSlab.sidesNeeded} more sides to reach {nextSlab.nextMinSides}+ slab ({formatINR(nextSlab.nextBwRate, true)}/side B&amp;W)
            </p>
          ) : null}
        </PaperSheet>
      </main>

      {/* 4-Tab Bottom Nav + Center Upload FAB */}
      <nav
        aria-label="App navigation"
        style={{
          position: 'fixed',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 'var(--pk-max-width)',
          background: 'var(--pk-paper)',
          borderTop: '1px solid var(--pk-line)',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          alignItems: 'end',
          height: 64,
          padding: '0 4px',
          zIndex: 30,
        }}
      >
        {(
          [
            { key: 'home', label: dict.nav.home, Icon: Home },
            { key: 'shop', label: dict.nav.shop, Icon: ShoppingBag },
            { key: 'upload', label: dict.nav.upload, Icon: Upload, center: true },
            { key: 'orders', label: dict.nav.orders, Icon: FileText },
            { key: 'account', label: dict.nav.account, Icon: User },
          ] as const
        ).map(({ key, label, Icon, ...rest }) => {
          const isCenter = 'center' in rest && rest.center;
          const active = tab === key;
          if (isCenter) {
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={active ? 'page' : undefined}
                style={{
                  border: 0,
                  background: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingBottom: 6,
                  marginTop: -16,
                  gap: 4,
                }}
              >
                <span
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: active ? 'var(--pk-ink)' : 'var(--pk-cobalt)',
                    color: active ? 'var(--pk-highlighter)' : '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(36, 64, 230, 0.28)',
                  }}
                >
                  <Icon size={22} strokeWidth={2} aria-hidden="true" />
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: active ? 'var(--pk-ink)' : 'var(--pk-cobalt)' }}>
                  {label}
                </span>
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-current={active ? 'page' : undefined}
              style={{
                border: 0,
                background: 'transparent',
                minHeight: 56,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                color: active ? 'var(--pk-cobalt)' : 'var(--pk-grey)',
                fontWeight: active ? 600 : 500,
              }}
            >
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <span style={{ fontSize: 11, lineHeight: 1 }}>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Location Picker Bottom Sheet */}
      <BottomSheet
        open={locOpen}
        title="Choose delivery area"
        subtitle="Vapi & Daman · PrintKarr Chala Hub"
        onClose={() => setLocOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {['Chala, Vapi', 'Gunjan, Vapi', 'GIDC Phase 1–2, Vapi', 'Nani Daman', 'Chala Hub Pickup'].map((place) => (
            <Button
              key={place}
              variant={area === place ? 'primary' : 'secondary'}
              fullWidth
              onClick={() => {
                setArea(place);
                setLocOpen(false);
              }}
            >
              {place}
            </Button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
