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
  slug:
    | 'spiral-binding-vapi'
    | 'printing-services-vapi'
    | 'photo-printing-vapi'
    | 'custom-stickers-vapi'
    | 'certificate-card-printing-vapi';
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
  'photo-printing-vapi': {
    slug: 'photo-printing-vapi',
    metaTitle: 'Photo & Passport Size Print in Vapi (₹17+) | PrintKarr',
    metaDesc: 'Order glossy photo prints (₹17/pg), passport photo sheets (₹79), and Polaroid packs in Vapi & Daman with Same-Day delivery (₹15 Vapi / ₹25 Daman) or ₹0 pickup.',
    breadcrumb: 'Photo & passport prints',
    eyebrow: 'Glossy 260 GSM · Vapi & Daman · Same-Day Delivery (₹15)',
    h1: 'Passport size photos & glossy photo printing in Vapi and Daman.',
    subtitle: 'Skip studio queues. Upload your phone photo or ready A4 sheet for crisp full-colour Glossy Photo Paper prints (₹17/sheet), passport photo sets, or Polaroid packs with Same-Day delivery (₹15 Vapi / ₹25 Daman) or ₹0 Chala pickup.',
    primaryCtaLabel: 'Upload photo & order',
    primaryCtaHref: '/order',
    secondaryCtaLabel: 'See all print rates',
    secondaryCtaHref: '/printing-prices',
    specs: [
      { label: 'Glossy A4 photo', value: '₹17 / sheet', sub: 'Rich full-colour · Single-sided glossy' },
      { label: 'Passport photo set', value: '₹79 (8–16 pcs)', sub: 'Upload photo on WhatsApp or /order' },
      { label: 'Same-day delivery', value: '₹15 Vapi · ₹25 Daman', sub: 'Or 15–45 min fast dispatch · ₹0 pickup' },
    ],
    optionsTitle: 'Photo & passport printing options in Vapi & Daman',
    options: [
      {
        title: 'Glossy A4 photo sheets (₹17/sheet)',
        meta: 'Upload directly on /order · Select Glossy Photo Paper',
        desc: 'Print vivid A4 photographs, collage sheets, event memories, or crisp cover sheets on glossy photo paper with Same-Day delivery.',
      },
      {
        title: 'Passport & visa size photos (₹79 for 8–16 pcs)',
        meta: 'Exams, forms, PAN/Aadhaar & college IDs',
        desc: 'Send a clear front-facing photo on WhatsApp (+91 90167 03180) or upload an arranged A4 sheet on /order — printed on glossy stock and delivered same day.',
      },
      {
        title: 'Polaroid & 4×6 photo packs (₹149 for 16 pcs)',
        meta: 'Hostel rooms, gifts & scrapbooks',
        desc: 'Order custom Polaroid-style photo sets for ROFEL hostels, birthdays, and room decor on thick glossy photo paper with optional lamination (+₹30).',
      },
    ],
    faqTitle: 'Photo & passport printing questions',
    faqs: [
      {
        q: 'How fast can I get passport size photos delivered in Vapi or Daman?',
        a: 'Choose Same-Day Delivery (₹15 flat in Vapi, ₹25 in Daman) or urgent 15–45 minute distance delivery from our Sarjan Residency, Chala hub.',
      },
      {
        q: 'What paper is used for photo and passport prints?',
        a: 'We print on high-gloss photo paper in full colour (single-sided) so skin tones, exam photos, and graphics stay sharp and vibrant.',
      },
      {
        q: 'Can I order just 1 glossy photo sheet without a minimum quantity?',
        a: 'Yes. Upload 1 image or PDF on /order, choose Glossy Photo Paper (₹17/sheet), and pick Same-Day delivery (₹15 Vapi) or ₹0 Chala hub pickup.',
      },
    ],
    productOffer: {
      name: 'Passport Size Photos & Glossy Photo Printing in Vapi & Daman',
      sku: 'PK-PHOTO-VAPI',
      lowPrice: '17.00',
      highPrice: '249.00',
      offerCount: '3',
    },
    serviceName: 'Passport Size Photos & Glossy Photo Printing in Vapi & Daman',
  },
  'custom-stickers-vapi': {
    slug: 'custom-stickers-vapi',
    metaTitle: 'Custom Stickers Same-Day in Vapi (₹69/Sheet) | PrintKarr',
    metaDesc: 'Print custom A4 glossy sticker sheets & product labels (₹69/sheet) in Vapi & Daman with Same-Day delivery (₹15 Vapi / ₹25 Daman). Upload design or WhatsApp.',
    breadcrumb: 'Custom stickers & labels',
    eyebrow: 'Same-Day Stickers · Vapi GIDC, Chala & Daman · ₹69/Sheet',
    h1: 'Same-day custom sticker sheets & product labels in Vapi.',
    subtitle: 'Need product labels for your brand, bakery boxes, GIDC samples, or custom laptop stickers today? Upload your A4 sticker sheet PDF/PNG on /order at ₹69/sheet with Same-Day delivery (₹15 Vapi / ₹25 Daman).',
    primaryCtaLabel: 'Upload sticker sheet',
    primaryCtaHref: '/order',
    secondaryCtaLabel: 'WhatsApp bulk sticker quote',
    secondaryCtaHref: 'https://wa.me/919016703180?text=Hi%20PrintKarr%2C%20I%20need%20custom%20stickers%20printed%20same-day%20in%20Vapi',
    specs: [
      { label: 'A4 Glossy Sticker', value: '₹69 / sheet', sub: 'Self-adhesive full-colour inkjet stock' },
      { label: '5-sheet brand pack', value: '₹299 (save ₹46)', sub: 'Ideal for jars, boxes & packaging' },
      { label: 'Same-day delivery', value: '₹15 Vapi · ₹25 Daman', sub: 'Ready today · Zero 3-day shop wait' },
    ],
    optionsTitle: 'Sticker & label printing options',
    options: [
      {
        title: 'A4 glossy self-adhesive sticker sheets (₹69/sheet)',
        meta: 'Select "A4 Glossy Sticker Sheet" on /order',
        desc: 'Pack multiple round, square, or rectangular logos onto one A4 PDF/PNG and get crisp full-colour peel-and-stick sheets printed the same day.',
      },
      {
        title: 'Small-business & Vapi GIDC product labels',
        meta: 'Home bakers, spice jars, chemical samples & QR stickers',
        desc: 'Order small batches (1 to 50 sheets) without high offset minimums — ideal for QR payment stickers, batch labels, and packaging seals.',
      },
      {
        title: 'DTF & waterproof outdoor sticker quotes',
        meta: 'Bulk & waterproof runs via local Vapi partner press',
        desc: 'Need waterproof vinyl or DTF transfer stickers in bulk? Message us on WhatsApp (+91 90167 03180) for fast local trade pricing and delivery.',
      },
    ],
    faqTitle: 'Custom sticker printing questions',
    faqs: [
      {
        q: 'Can I really get custom stickers delivered the same day in Vapi?',
        a: 'Yes. Upload your A4 sticker layout on /order, choose A4 Glossy Sticker Sheet (₹69/sheet), and select Same-Day Delivery (₹15 flat in Vapi, ₹25 in Daman).',
      },
      {
        q: 'How many small stickers fit on one A4 sheet?',
        a: 'Depending on size, one A4 sheet holds around 12 to 24 product logo stickers (2-inch circles/squares) or 40+ small QR/seal labels.',
      },
      {
        q: 'Is there a minimum order for custom sticker sheets?',
        a: 'No minimum order. You can print even 1 A4 sticker sheet to test your packaging before ordering larger batches.',
      },
    ],
    productOffer: {
      name: 'Same-Day Custom A4 Sticker Sheets & Product Labels in Vapi',
      sku: 'PK-STICKERS-A4',
      lowPrice: '69.00',
      highPrice: '345.00',
      offerCount: '3',
    },
    serviceName: 'Same-Day Custom Sticker & Label Printing in Vapi & Daman',
  },
  'certificate-card-printing-vapi': {
    slug: 'certificate-card-printing-vapi',
    metaTitle: 'Certificate, Card & Calendar Print Vapi | PrintKarr',
    metaDesc: '250 GSM matte certificates & invitations (₹25/sheet), A4 lamination (+₹30), flyers & custom table calendars in Vapi & Daman. Same-Day delivery from ₹15.',
    breadcrumb: 'Certificates, cards & calendars',
    eyebrow: '250 GSM Cardstock · Lamination (+₹30) · Same-Day Delivery',
    h1: 'Certificate, invitation card & table calendar printing in Vapi.',
    subtitle: 'Print crisp 250 GSM matte certificates, event invitations, café menus, and personalised table calendars without waiting days at a print press. Order online at ₹25/sheet with optional A4 lamination (+₹30) and Same-Day delivery (₹15 Vapi).',
    primaryCtaLabel: 'Upload design & order',
    primaryCtaHref: '/order',
    secondaryCtaLabel: 'WhatsApp bulk / calendar quote',
    secondaryCtaHref: 'https://wa.me/919016703180?text=Hi%20PrintKarr%2C%20I%20need%20certificate%2C%20invitation%2C%20or%20table%20calendar%20printing',
    specs: [
      { label: '250 GSM Cardstock', value: '₹25 / sheet', sub: 'Certificates, invitations & menu cards' },
      { label: 'A4 Lamination', value: '+₹30 / copy', sub: 'Waterproof gloss seal for certificates' },
      { label: 'Same-day delivery', value: '₹15 Vapi · ₹25 Daman', sub: 'Or ₹0 self-pickup at Chala hub' },
    ],
    optionsTitle: 'Thick cardstock & custom print options',
    options: [
      {
        title: '250 GSM certificates & awards (₹25/sheet)',
        meta: 'Schools, coaching classes, workshops & GIDC trainings',
        desc: 'Select "250 GSM Matte Cardstock" on /order for thick, professional certificates. Add A4 Lamination (+₹30) for instant waterproof protection.',
      },
      {
        title: 'Invitation cards, café menus & flyers (₹25/sheet)',
        meta: 'Small-batch events, birthdays, pujas & local shops',
        desc: 'Print 5 to 200 crisp full-colour invitation cards or menu sheets on heavy matte cardstock with Same-Day delivery across Vapi & Daman.',
      },
      {
        title: 'Custom table calendars & bulk brochures (₹249+)',
        meta: 'Personal photo calendars & Vapi GIDC corporate gifts',
        desc: 'Order personalized desk calendars (₹249/pc) or ask a quick WhatsApp quote for bulk tri-fold brochures, bill books, and wedding cards.',
      },
    ],
    faqTitle: 'Certificate, invitation & calendar printing questions',
    faqs: [
      {
        q: 'Can I order laminated certificates online in Vapi?',
        a: 'Yes. Upload your certificate PDF on /order, pick 250 GSM Matte Cardstock (₹25/sheet) and A4 Lamination (+₹30/copy), and get Same-Day delivery for ₹15 in Vapi.',
      },
      {
        q: 'Do you print small batches of 10–30 invitation cards?',
        a: 'Yes. Unlike offset presses that require 500+ minimum copies, we print even 1 to 50 thick 250 GSM invitation cards or menus the same day.',
      },
      {
        q: 'Can companies in Vapi GIDC get a GST invoice for certificates and calendars?',
        a: 'Yes. Tick the GST invoice box on /order and enter your 15-digit GSTIN for a compliant GST tax invoice.',
      },
    ],
    productOffer: {
      name: '250 GSM Certificate, Invitation Card & Table Calendar Printing in Vapi',
      sku: 'PK-CARDSTOCK-250',
      lowPrice: '25.00',
      highPrice: '399.00',
      offerCount: '3',
    },
    serviceName: 'Certificate, Invitation Card & Table Calendar Printing in Vapi & Daman',
  },
};

export const LOCAL_SERVICE_LIST = Object.values(LOCAL_SERVICES);
