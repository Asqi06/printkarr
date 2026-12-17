import { CheckCircle2, FileText, MessageSquare, PhoneCall, Upload } from 'lucide-react';
import { Button, PaperSheet } from '@printkarr/ui';
import { useApp } from '../store';

export type SpecialtySlug = 'stickers' | 'brochures' | 'photos' | 'binding' | 'certificates' | 'forms';

interface GuideConfig {
  slug: SpecialtySlug;
  title: string;
  tagline: string;
  rateSummary: string;
  paperNote: string;
  preset?: 'photo' | 'binding' | 'sticker';
  steps: Array<{ title: string; detail: string }>;
  tips: string[];
}

export const SPECIALTY_GUIDES: Record<SpecialtySlug, GuideConfig> = {
  stickers: {
    slug: 'stickers',
    title: 'Custom Stickers & Labels',
    tagline: 'Product labels, packaging seals, QR stickers, aur kids name labels — bina minimum quantity ke.',
    rateSummary: '₹69 per full-colour A4 adhesive sticker sheet',
    paperNote: 'Glossy A4 adhesive sheet · Full colour',
    preset: 'sticker',
    steps: [
      { title: '1. A4 canvas par labels set karo', detail: 'Canva ya Word mein A4 size (210 × 297 mm) page kholo aur apne round/square labels arrange kar lo.' },
      { title: '2. Har sticker ke beech 3mm gap rakho', detail: 'Cutting clean hone ke liye stickers ke beech thoda white space aur border se 5mm margin chhodo.' },
      { title: '3. High-quality PDF ya PNG export karo', detail: 'Canva mein "PDF Print" (ya 300 DPI PNG) download karo taaki text aur logo crisp print ho.' },
      { title: '4. Upload karo aur copies chuno', detail: '1 sheet ya 50 sheets — direct app mein upload karke order lagao.' },
    ],
    tips: [
      'Design set karna nahi aata? Apna logo WhatsApp ya call par batao — hum sheet par arrange karne mein help kar denge.',
      'Chhote brand labels, bakery boxes aur QR standees ke liye sabse best.',
    ],
  },
  brochures: {
    slug: 'brochures',
    title: 'Brochures, Flyers & Pamphlets',
    tagline: 'Shop offers, coaching pamphlets, product catalogues aur tri-fold brochures — small ya bulk batch.',
    rateSummary: 'Colour ₹6/side se shuru · 500+ sides par ₹4.50/side',
    paperNote: '100 GSM (+₹1/pg) ya Glossy A4 (₹17/pg) · Single / Double side',
    preset: 'photo',
    steps: [
      { title: '1. Front & Back ko 2-page PDF banao', detail: 'Page 1 par front side aur Page 2 par back side rakho (bi-fold ya tri-fold ke liye columns evenly baanto).' },
      { title: '2. Kinare se 8mm safe margin rakho', detail: 'Phone number aur address bilkul edge par mat rakho taaki print border clean aaye.' },
      { title: '3. Paper & Double-side chuno', detail: 'Settings mein "Double side" aur thicker look ke liye "100 GSM" ya "Glossy" select karo.' },
      { title: '4. Copies badhao, slab discount pao', detail: '50+, 100+, 200+ aur 500+ sides par per-page rate automatically kam ho jata hai.' },
    ],
    tips: [
      'Offset printing ki tarah 1,000 copies ki majboori nahi — 20 ya 50 copies bhi print karwa sakte ho.',
      'Bulk GIDC ya event order ke liye direct call karke same-day slot confirm kar lo.',
    ],
  },
  photos: {
    slug: 'photos',
    title: 'Glossy Photo Prints',
    tagline: 'Original gallery quality — bina WhatsApp compression ke sharp glossy photo sheets.',
    rateSummary: '₹17 per glossy A4 photo page',
    paperNote: 'Glossy photo paper · Single-sided full colour',
    preset: 'photo',
    steps: [
      { title: '1. Original photo select karo', detail: 'WhatsApp forwarded photo ki jagah phone Gallery ki original JPG/PNG file chuno.' },
      { title: '2. Multiple photos ek sheet par (optional)', detail: 'Passport size ya collage chahiye toh A4 layout PDF bana kar upload karo.' },
      { title: '3. Glossy preset auto-select hoga', detail: 'Neeche Upload dabane par Glossy paper pehle se selected milega.' },
    ],
    tips: [
      'Photos flat pack hokar deliver hoti hain taaki corners bilkul na muden.',
    ],
  },
  binding: {
    slug: 'binding',
    title: 'Spiral, Wiro & Hardcover Binding',
    tagline: 'College assignments, project reports, lab manuals aur thesis flat-opening finishing ke saath.',
    rateSummary: 'Staple ₹10 · Spiral ₹30 · Wiro ₹50 · Hardcover ₹120',
    paperNote: 'Clear front cover + rigid back sheet included in Spiral / Wiro',
    preset: 'binding',
    steps: [
      { title: '1. Sab pages ek hi PDF mein merge karo', detail: 'Cover page, certificate, index aur chapters ko sahi sequence mein ek PDF file mein save karo.' },
      { title: '2. Left side 1.5 cm margin rakho', detail: 'Spiral punch left edge par hota hai — left margin thoda zyada rakhne se text cut nahi hota.' },
      { title: '3. Mixed colour pages chuno aur paise bachao', detail: 'Poori report colour karne ke bajay Settings mein "Mixed pages" tap karke sirf diagrams/charts colour chuno.' },
    ],
    tips: [
      '50+ printed sides par B&W rate automatically ₹3 se gir kar ₹2.50/side ho jata hai.',
    ],
  },
  certificates: {
    slug: 'certificates',
    title: 'Certificates & Thick Cards',
    tagline: 'School/college events, workshops, merit awards aur invitations crisp heavy sheets par.',
    rateSummary: '100 GSM (+₹1/pg) ya Glossy ₹17/pg + Colour slabs',
    paperNote: 'Landscape ya Portrait A4 · Flat protective packing',
    preset: 'photo',
    steps: [
      { title: '1. Sabhi certificates ek PDF mein export karo', detail: 'Alag-alag 40 files ki jagah ek 40-page PDF upload karo — exact order mein print hoga.' },
      { title: '2. Borders ke charon taraf 10mm margin rakho', detail: 'Symmetric border ke liye equal margin rakho.' },
      { title: '3. Colour + Single side + 100 GSM / Glossy chuno', detail: 'Settings mein heavy paper select karke live price dekh lo.' },
    ],
    tips: [
      'Event kal hai? Direct call karke urgent Chala Hub pickup ya delivery confirm kar lo.',
    ],
  },
  forms: {
    slug: 'forms',
    title: 'Admit Cards, Resumes & Forms',
    tagline: 'Sharp QR/barcodes, crisp typography aur 100% private file auto-deletion.',
    rateSummary: 'B&W ₹3/side · Colour ₹6/side · 100 GSM +₹1/pg',
    paperNote: 'Private cloud storage · Auto-deleted after printing',
    steps: [
      { title: '1. Password hata kar PDF upload karo', detail: 'Agar e-Aadhaar ya bank PDF mein password hai toh pehle unlock karke save karo.' },
      { title: '2. Resume ke liye 100 GSM chuno', detail: 'Interview resume thicker 100 GSM paper par zyada crisp aur professional lagta hai.' },
      { title: '3. Optional Clear A4 Folder add karo', detail: 'Cart mein ₹25 ka clear button folder le sakte ho taaki admit card/resume bilkul flat rahe.' },
    ],
    tips: [
      'Cybercafe PC par personal documents chhodne ka risk khatam — print ke baad file auto-delete ho jati hai.',
    ],
  },
};

export function SpecialtyGuideScreen({ slug }: { slug: SpecialtySlug }) {
  const { navigate, config } = useApp();
  const guide = SPECIALTY_GUIDES[slug] || SPECIALTY_GUIDES.stickers;
  const telHref = `tel:${config.supportPhone.replace(/\s+/g, '')}`;
  const waHref = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(
    `Hi PrintKarr, mujhe ${guide.title} print karwana hai. Please file prepare karne mein help karo.`
  )}`;

  return (
    <div style={{ padding: '16px 16px 124px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero header */}
      <PaperSheet folded style={{ padding: 16, background: 'var(--pk-mist)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--pk-cobalt)' }}>
          <FileText size={14} aria-hidden="true" />
          <span>Print preparation guide</span>
        </span>
        <h1 style={{ fontSize: 22, marginTop: 6 }}>{guide.title}</h1>
        <p style={{ margin: '6px 0 12px', fontSize: 13, color: 'var(--pk-grey)', lineHeight: 1.5 }}>
          {guide.tagline}
        </p>
        <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--pk-paper)', border: '1px solid var(--pk-line)' }}>
          <span className="pk-num" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>
            {guide.rateSummary}
          </span>
          <span style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)', marginTop: 2 }}>
            {guide.paperNote}
          </span>
        </div>
      </PaperSheet>

      {/* Step-by-step file preparation */}
      <section className="pk-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 16 }}>File kaise taiyaar karein &amp; print dein</h2>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {guide.steps.map((s) => (
            <li key={s.title} style={{ paddingBottom: 10, borderBottom: '1px solid var(--pk-mist)' }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--pk-ink)' }}>{s.title}</p>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--pk-grey)', lineHeight: 1.45 }}>{s.detail}</p>
            </li>
          ))}
        </ol>

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {guide.tips.map((tip) => (
            <li key={tip} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--pk-green)', fontWeight: 600 }}>
              <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Primary Upload CTA */}
      <Button
        variant="primary"
        fullWidth
        className="pk-shimmer"
        onClick={() => navigate({ name: 'upload', preset: guide.preset }, 'push')}
        style={{ minHeight: 48, fontSize: 15 }}
      >
        <Upload size={18} strokeWidth={2.2} aria-hidden="true" />
        <span>File ready hai — Upload karo →</span>
      </Button>

      {/* Direct Call & WhatsApp Help Card ("Samajh nahi aaya? Seedha call karo") */}
      <section
        className="pk-card"
        style={{
          padding: 16,
          background: 'var(--pk-cobalt-soft)',
          borderColor: 'rgba(36, 64, 230, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div>
          <h2 style={{ fontSize: 16, color: 'var(--pk-ink)' }}>Samajh nahi aaya? Seedha baat karo</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--pk-grey)', lineHeight: 1.45 }}>
            File size, layout ya paper samajh nahi aa raha toh seedha Chala desk par call karo — hum guide kar denge.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <a href={telHref} className="pk-btn pk-btn--primary pk-num" style={{ fontSize: 13 }}>
            <PhoneCall size={15} aria-hidden="true" />
            <span>Call desk</span>
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="pk-btn pk-btn--secondary"
            style={{ fontSize: 13 }}
          >
            <MessageSquare size={15} aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
        <span className="pk-num" style={{ fontSize: 11, color: 'var(--pk-grey)', textAlign: 'center' }}>
          {config.supportPhone} · {config.hoursText}
        </span>
      </section>
    </div>
  );
}
