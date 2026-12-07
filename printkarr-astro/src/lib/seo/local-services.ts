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
  slug: 'spiral-binding-vapi';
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
};

export const LOCAL_SERVICE_LIST = Object.values(LOCAL_SERVICES);
