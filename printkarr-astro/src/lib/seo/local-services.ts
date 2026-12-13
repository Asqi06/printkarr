export interface LocalServiceSpec {
  label: string;
  value: string;
  sub: string;
}

export interface LocalServiceOption {
  title: string;
  desc: string;
  meta: string;
}

export interface LocalServiceFaq {
  q: string;
  a: string;
}

export interface LocalServicePageData {
  slug: 'spiral-binding-vapi' | 'printing-services-vapi';
  metaTitle: string;
  metaDesc: string;
  breadcrumb: string;
  eyebrow: string;
  h1: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  specs: LocalServiceSpec[];
  optionsTitle: string;
  options: LocalServiceOption[];
  faqTitle: string;
  faqs: LocalServiceFaq[];
  productOffer: {
    name: string;
    sku: string;
    lowPrice: string;
    highPrice: string;
    offerCount: string;
  };
  serviceName: string;
}

export const LOCAL_SERVICES: Record<LocalServicePageData['slug'], LocalServicePageData> = {
  'spiral-binding-vapi': {
    slug: 'spiral-binding-vapi',
    metaTitle: 'Spiral & Thesis Binding in Vapi (₹30+) | PrintKarr',
    metaDesc: 'Print & bind A4 PDF notes, college assignments, and projects 24x7 in Vapi & Daman. Spiral ₹30, Wiro ₹45, Hardcover ₹120, Staple ₹5. 15-45m delivery.',
    breadcrumb: 'Spiral & thesis binding',
    eyebrow: 'ROFEL · GIDC Degree · Vapi & Daman · Open 24x7',
    h1: '24x7 A4 printing, spiral binding, and thesis binding in Vapi.',
    subtitle: 'Upload your college project, lab manual, or study PDF anytime—even at midnight before submission—and get crisp A4 printing with spiral, wiro, or hardcover binding in 15–45 mins.',
    primaryCtaLabel: 'Upload PDF & bind now',
    primaryCtaHref: '/order',
    secondaryCtaLabel: 'See all print rates',
    secondaryCtaHref: '/printing-prices',
    specs: [
      { label: 'Spiral & Wiro', value: '₹30 / ₹45', sub: 'Clear front sheet + thick back' },
      { label: 'Hardcover thesis', value: '₹120', sub: 'For final-year college reports' },
      { label: 'A4 print rate', value: 'B&W ₹1.50–₹3', sub: 'Student B&W ₹2/side · Colour ₹3.20–₹6' },
    ],
    optionsTitle: 'A4 binding and finishing options',
    options: [
      {
        title: 'Spiral binding (+₹30)',
        meta: 'Study notes, lab manuals & assignments',
        desc: 'A4 pages lie flat 360° with a clear protective front sheet and sturdy backing card. Ideal for ROFEL & college notes.',
      },
      {
        title: 'Wiro wire binding (+₹45)',
        meta: 'Presentations, office proposals & manuals',
        desc: 'Double-loop metal wire spine for an executive finish on client decks, SOPs, and bound A4 booklets.',
      },
      {
        title: 'Hardcover thesis binding (+₹120) & corner staple (+₹5)',
        meta: 'Final-year projects & quick A4 handouts',
        desc: 'Rigid bound A4 project books for college submissions, or neat corner-stapled sets ready in minutes.',
      },
    ],
    faqTitle: 'Binding & A4 book printing questions',
    faqs: [
      {
        q: 'Can I print and spiral bind my A4 project report late at night in Vapi?',
        a: 'Yes. PrintKarr prints and binds A4 documents 24x7, delivering across Vapi (including ROFEL, Chala, Gunjan, GIDC, Chanod) and Daman in 15–45 minutes, or ₹0 Chala pickup.',
      },
      {
        q: 'Can I mix B&W text pages and colour diagram pages inside one bound A4 PDF?',
        a: 'Yes. Upload one PDF on /order and mark only your colour chart/diagram pages at ₹6/side while keeping text pages at ₹1.50–₹3/side.',
      },
      {
        q: 'How much does a 100-page spiral-bound A4 study book cost?',
        a: 'At 100+ B&W sides (₹2.20/side, or ₹2.00/side for students), A4 printing plus ₹30 spiral binding is priced transparently on /order before you pay.',
      },
    ],
    productOffer: {
      name: 'Spiral, Wiro & Hardcover A4 Binding + Document Printing (Vapi & Daman)',
      sku: 'PK-BINDING-A4',
      lowPrice: '5.00',
      highPrice: '120.00',
      offerCount: '4',
    },
    serviceName: '24x7 A4 Printing, Spiral Binding & Thesis Binding in Vapi & Daman',
  },
  'printing-services-vapi': {
    slug: 'printing-services-vapi',
    metaTitle: 'Printing Services in Vapi (GIDC, Chala, 24x7) | PrintKarr',
    metaDesc: '24x7 printing services in Vapi & Vapi GIDC: A4 B&W (₹1.50+), colour, spiral binding, brochures & printout delivery in 15-45 mins or ₹0 Chala pickup.',
    breadcrumb: 'Printing services in Vapi',
    eyebrow: 'Vapi GIDC · Chala · Gunjan · Char Rasta · Chanod · Open 24x7',
    h1: '24x7 printing services & printout delivery in Vapi.',
    subtitle: 'From 1-page exam admit cards to bulk Vapi GIDC office manuals, glossy photo sheets, spiral-bound reports, and custom brochures — upload online or WhatsApp for a fast quote with 15–45 min doorstep delivery.',
    primaryCtaLabel: 'Upload PDF & order',
    primaryCtaHref: '/order',
    secondaryCtaLabel: 'See all print rates',
    secondaryCtaHref: '/printing-prices',
    specs: [
      { label: 'B&W & colour A4', value: '₹1.50–₹3 · ₹3.20–₹6', sub: 'Automatic bulk discounts from 50+ sides' },
      { label: 'Binding & photos', value: 'Spiral ₹30 · Glossy ₹17', sub: 'Wiro ₹45 · Hardcover ₹120 · 75/100 GSM' },
      { label: 'Vapi delivery', value: '15–45 mins (24x7)', sub: 'From ₹20 doorstep or ₹0 Chala hub pickup' },
    ],
    optionsTitle: 'Printing services available across Vapi & Vapi GIDC',
    options: [
      {
        title: 'Document & printout delivery (B&W + Colour)',
        meta: 'Zero minimum · Admit cards, resumes, forms & notes',
        desc: 'Upload PDF, JPG, or PNG anytime and pay only for the exact pages you select — including mixed colour + B&W splitting inside one PDF.',
      },
      {
        title: 'Vapi GIDC commercial, office & GST bulk printing',
        meta: 'Phases 1–4, Sarigam & Bhilad · GST tax invoice included',
        desc: 'High-volume SOPs, MSDS sheets, training manuals, and compliance sets on 75 GSM or 100 GSM executive bond paper with automatic volume discounts.',
      },
      {
        title: 'Brochures, catalogues, photo prints & binding',
        meta: 'Tri-fold/Bi-fold quotes · Spiral, Wiro & Hardcover',
        desc: 'Ask a direct Call/WhatsApp quote for brochures and catalogues, or order Glossy Photo Paper (₹17/pg) and bound project books online 24x7.',
      },
    ],
    faqTitle: 'Vapi printing & delivery questions',
    faqs: [
      {
        q: 'Which areas of Vapi do you cover for printout delivery?',
        a: 'We deliver 24x7 within 15–45 minutes across Chala, Gunjan, Vapi GIDC (Phases 1–4), Char Rasta, Imran Nagar, Vapi Railway Station, ROFEL Campus, Chanod, Dungra, and Salvav — plus ₹0 pickup at Sarjan Residency, Chala.',
      },
      {
        q: 'Do you handle bulk commercial or factory printing for Vapi GIDC offices?',
        a: 'Yes. Bulk orders automatically drop to ₹1.50/side (B&W) and ₹3.20/side (colour) at 500+ sides, and you can enter your 15-digit GSTIN during upload for a GST Input Tax Credit invoice.',
      },
      {
        q: 'How can I get a custom quote for brochures or urgent bulk batches?',
        a: 'Upload your PDF on /order for instant A4 pricing, or call/WhatsApp +91 90167 03180 for Tri-Fold/Bi-Fold brochures, catalogues, or custom bulk schedules.',
      },
    ],
    productOffer: {
      name: '24x7 Document, Office & Bulk Printing Services in Vapi',
      sku: 'PK-VAPI-SERVICES',
      lowPrice: '1.50',
      highPrice: '120.00',
      offerCount: '6',
    },
    serviceName: '24x7 Document, Office & Bulk Printing Services in Vapi',
  },
};

export const LOCAL_SERVICE_LIST = Object.values(LOCAL_SERVICES);
