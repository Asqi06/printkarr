export interface NationalServiceSpec {
  label: string;
  value: string;
  sub: string;
}

export interface NationalServiceTier {
  item: string;
  spec: string;
  moq: string;
  rate: string;
}

export interface NationalServiceFaq {
  q: string;
  a: string;
}

export interface NationalServicePageData {
  slug:
    | 'business-printing-india'
    | 'brochure-printing-india'
    | 'custom-sticker-printing-india'
    | 'online-bulk-printing-india';
  metaTitle: string;
  metaDesc: string;
  breadcrumb: string;
  eyebrow: string;
  h1: string;
  directAnswer: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  whatsappText: string;
  specs: NationalServiceSpec[];
  tableTitle: string;
  tableIntro: string;
  tiers: NationalServiceTier[];
  useCasesTitle: string;
  useCases: Array<{ badge: string; title: string; desc: string }>;
  faqTitle: string;
  faqs: NationalServiceFaq[];
  productOffer: {
    name: string;
    sku: string;
    lowPrice: string;
    highPrice: string;
    offerCount: string;
  };
  serviceName: string;
  localCompanionHref: string;
  localCompanionLabel: string;
}

export const NATIONAL_SERVICES: Record<NationalServicePageData['slug'], NationalServicePageData> = {
  'business-printing-india': {
    slug: 'business-printing-india',
    metaTitle: 'Business Printing Online India (GST, Bulk) | PrintKarr',
    metaDesc: 'Order business brochures, custom stickers, visiting cards, bill books, envelopes & corporate prints online across India with GST invoice & tracked courier.',
    breadcrumb: 'Business printing (India)',
    eyebrow: 'Pan-India B2B Dispatch · Printed in Vapi GIDC · GST Tax Invoice',
    h1: 'Business & commercial printing online across India.',
    directAnswer:
      'PrintKarr prints commercial brochures, custom product stickers, visiting cards, bill books, letterheads, envelopes, and corporate bulk documents at our Vapi GIDC industrial hub with GST Input Tax Credit invoices and tracked Pan-India courier delivery.',
    subtitle:
      'Built for D2C brands, factories, coaching institutes, clinics, cafés, and SMEs across Maharashtra, Gujarat, Delhi NCR, Bengaluru, Hyderabad, Chennai, and all serviceable Indian PIN codes — without middleman markups.',
    primaryCtaLabel: 'Upload print-ready PDF',
    primaryCtaHref: '/order',
    whatsappText:
      'Hi PrintKarr, I need a Pan-India business printing quote. Product: ___ | Qty: ___ | Delivery PIN: ___',
    specs: [
      { label: 'Commercial Print Hub', value: 'Direct Vapi GIDC Press', sub: 'Industrial Gujarat print corridor pricing' },
      { label: 'B2B GST Billing', value: 'GSTIN Tax Invoice', sub: 'Claim full GST Input Tax Credit (ITC)' },
      { label: 'Pan-India Shipping', value: 'Tracked Air / Surface', sub: 'Dispatched across India · Transparent courier quote' },
    ],
    tableTitle: 'Commercial printing categories & starting formats',
    tableIntro:
      'Standard A4 prints, stickers, and 250 GSM cards can be ordered online immediately on /order. Custom offset runs (brochures, bill books, visiting cards, bulk vinyl labels) are quoted transparently within minutes on WhatsApp.',
    tiers: [
      { item: 'Business Brochures & Catalogues', spec: '130–300 GSM Art Paper · Bi-Fold / Tri-Fold / Saddle Stitch', moq: 'Small & Bulk runs', rate: 'Custom trade quote' },
      { item: 'Custom Stickers & Product Labels', spec: 'A4 Glossy Sheets, Waterproof Vinyl, Metallic & UV Cut', moq: 'From 1 sheet', rate: 'From ₹69 / A4 sheet' },
      { item: 'Visiting Cards & 250 GSM Cards', spec: 'Matte / Gloss / Textured 250–350 GSM Cardstock', moq: 'From 1 sheet / 100+ pcs', rate: 'From ₹25 / sheet' },
      { item: 'Bill Books, Envelopes & Letterheads', spec: 'Custom branded NCR carbonless bill books & 100 GSM letterheads', moq: '10+ books / 250+ pcs', rate: 'Direct press quote' },
      { item: 'Corporate Manuals, Diaries & Calendars', spec: 'Spiral, Wiro & Hardcover bound books + desk calendars', moq: 'From 1 copy', rate: 'B&W ₹1.50–₹3 · Colour ₹3.20–₹6' },
    ],
    useCasesTitle: 'Who orders Pan-India commercial prints from PrintKarr',
    useCases: [
      {
        badge: 'D2C & Packaging Brands',
        title: 'Product labels, jar stickers & box inserts',
        desc: 'Order test batches from 1 A4 sticker sheet (₹69) or scale to thousands of waterproof vinyl, metallic, and QR packaging stickers shipped straight to your warehouse.',
      },
      {
        badge: 'Factories, B2B & Distributors',
        title: 'Catalogues, SOP manuals & GST bill books',
        desc: 'Print crisp industrial product catalogues, MSDS binders, custom envelopes, and numbered bill books with proper 15-digit GSTIN invoicing.',
      },
      {
        badge: 'Agencies, Clinics & Institutes',
        title: 'Brochures, pamphlets, certificates & calendars',
        desc: 'Tri-fold marketing brochures, event pamphlets, 250 GSM laminated certificates, and branded New Year table calendars dispatched reliably across India.',
      },
    ],
    faqTitle: 'Pan-India business printing FAQs',
    faqs: [
      {
        q: 'Does PrintKarr ship business print orders across all of India?',
        a: 'Yes. While local Vapi and Daman orders get Same-Day (₹15/₹25) or 15–45 minute delivery, commercial orders for brochures, stickers, visiting cards, bill books, and bulk manuals ship pan-India from our Vapi GIDC hub via tracked air or surface courier.',
      },
      {
        q: 'Can companies get a GST tax invoice for bulk business printing?',
        a: 'Yes. PrintKarr Technologies Private Limited issues GST-compliant tax invoices when you provide your 15-digit GSTIN during checkout or WhatsApp quote confirmation.',
      },
      {
        q: 'What file formats should I send for brochures, stickers, or visiting cards?',
        a: 'Send print-ready PDF, PNG, or JPG at 300 DPI (CMYK preferred for offset brochures and cards, with 3 mm bleed). If you only have a Canva link or mobile design, share it on WhatsApp (+91 90167 03180) and we verify print readiness before printing.',
      },
      {
        q: 'Is there a high minimum order quantity for testing packaging stickers or brochures?',
        a: 'No. Digital sheets (A4 sticker sheets at ₹69, 250 GSM cardstock at ₹25, A4 colour prints from ₹3.20/side) have zero minimum quantity so you can proof your print before placing bulk offset orders.',
      },
    ],
    productOffer: {
      name: 'Pan-India Commercial & Business Printing Services (Brochures, Stickers, Cards & Bulk)',
      sku: 'PK-B2B-INDIA',
      lowPrice: '1.50',
      highPrice: '25000.00',
      offerCount: '5',
    },
    serviceName: 'Pan-India Business Printing Online (Brochures, Stickers, Cards, Bill Books & Bulk)',
    localCompanionHref: '/printing-services-vapi',
    localCompanionLabel: 'Need 15–45 min local delivery in Vapi or Daman?',
  },
  'brochure-printing-india': {
    slug: 'brochure-printing-india',
    metaTitle: 'Business Brochure & Pamphlet Printing India | PrintKarr',
    metaDesc: 'Print custom tri-fold & bi-fold brochures, company catalogues, pamphlets & flyers online in India. 130–300 GSM art paper, GST invoice & tracked courier.',
    breadcrumb: 'Brochure printing (India)',
    eyebrow: 'Tri-Fold · Bi-Fold · Catalogues · Pamphlets · Pan-India Courier',
    h1: 'Business brochure, catalogue & pamphlet printing across India.',
    directAnswer:
      'PrintKarr prints custom bi-fold and tri-fold business brochures, multi-page company catalogues, and promotional pamphlets on 130 GSM to 300 GSM gloss or matte art paper with GST invoicing and tracked Pan-India courier delivery from Vapi, Gujarat.',
    subtitle:
      'From 50 short-run digital presentation brochures for a trade expo to 5,000+ offset pamphlets for a regional launch — get sharp colour accuracy, clean creasing, and factory-direct Gujarat print rates.',
    primaryCtaLabel: 'Upload brochure PDF',
    primaryCtaHref: '/order',
    whatsappText:
      'Hi PrintKarr, I want a Pan-India brochure printing quote. Fold type (Tri-fold/Bi-fold/Catalogue): ___ | Paper GSM: ___ | Qty: ___ | PIN: ___',
    specs: [
      { label: 'Paper & Finishes', value: '130–300 GSM Art', sub: 'Gloss/Matte art paper · Optional lamination' },
      { label: 'Fold Formats', value: 'Bi-Fold · Tri-Fold · Z-Fold', sub: 'Precision machine creasing & saddle-stitch' },
      { label: 'Dispatch & Billing', value: 'Pan-India + GST Invoice', sub: 'Direct Vapi GIDC press · Tracked courier' },
    ],
    tableTitle: 'Brochure, flyer & catalogue specifications',
    tableIntro:
      'Choose digital short-run printing for fast small batches or offset press pricing for 500+ units. Share your artwork and delivery PIN on WhatsApp for an exact landed cost including courier.',
    tiers: [
      { item: 'A4 Tri-Fold / Bi-Fold Brochures', spec: '170 GSM or 250 GSM Gloss/Matte Art · Machine creased', moq: '25 pcs (digital) / 500+ (offset)', rate: 'Fast custom quote' },
      { item: 'Single-Sheet Pamphlets & Flyers (A5 / A4)', spec: '130 GSM Art Paper or 100 GSM Bond · Single/Double-sided', moq: 'From 10 sheets', rate: 'From ₹3.20–₹6/side (A4)' },
      { item: 'Multi-Page Product Catalogues & Lookbooks', spec: 'Saddle-stitched, Wiro or Perfect-bound · Thick 250–300 GSM cover', moq: 'From 10 copies', rate: 'Bulk tier + binding quote' },
      { item: '250 GSM Heavy Menu Cards & Price Sheets', spec: '250 GSM Matte Cardstock · Optional A4 waterproof lamination (+₹30)', moq: 'From 1 sheet', rate: '₹25 / sheet online' },
    ],
    useCasesTitle: 'Why Indian businesses print brochures with PrintKarr',
    useCases: [
      {
        badge: 'Industrial & Expo Ready',
        title: 'Clean creasing with zero cracked spines',
        desc: 'Heavy 250–300 GSM tri-fold and bi-fold brochures are properly scored before folding so dark brand colours stay crisp at trade shows and client pitches.',
      },
      {
        badge: 'Short-Run or Bulk Offset',
        title: 'Print 25 copies today or 5,000 for launch',
        desc: 'Avoid wasted stock when prices change: order small digital batches on demand or lock bulk offset pricing for multi-city distributor campaigns.',
      },
      {
        badge: 'Proof Before Full Run',
        title: 'Artwork pre-flight check included',
        desc: 'We check bleed margins, fold panel alignment, and resolution before printing so your logo and phone number never get cut off on the fold.',
      },
    ],
    faqTitle: 'Brochure & pamphlet printing India FAQs',
    faqs: [
      {
        q: 'Which GSM paper is best for a business tri-fold brochure in India?',
        a: 'For everyday distribution pamphlets, 130 GSM gloss art paper is most economical. For client meetings, clinics, real estate, and B2B expos, 170 GSM to 250 GSM matte or gloss art paper with machine creasing feels premium and durable.',
      },
      {
        q: 'Can I order a small batch of 25–100 brochures online with delivery anywhere in India?',
        a: 'Yes. We run short-run digital brochures and 250 GSM flyers without requiring a 1,000-piece minimum, and dispatch safely packed parcels via tracked courier across India.',
      },
      {
        q: 'Do you print multi-page company profiles and industrial product catalogues?',
        a: 'Yes. We print A4 and A5 multi-page company profiles with saddle-stitch, wiro wire, or spiral binding, complete with a GST tax invoice for corporate accounting.',
      },
      {
        q: 'How is Pan-India courier cost calculated for brochure orders?',
        a: 'Courier charges depend on parcel weight (paper GSM and quantity) and destination PIN code. We confirm the exact printing + courier + GST total upfront before you pay.',
      },
    ],
    productOffer: {
      name: 'Custom Business Brochure, Catalogue & Pamphlet Printing Online India',
      sku: 'PK-BROCHURE-IN',
      lowPrice: '25.00',
      highPrice: '25000.00',
      offerCount: '4',
    },
    serviceName: 'Business Brochure, Catalogue & Pamphlet Printing Online in India',
    localCompanionHref: '/custom-printing-vapi',
    localCompanionLabel: 'Need brochures or custom prints locally in Vapi / Daman?',
  },
  'custom-sticker-printing-india': {
    slug: 'custom-sticker-printing-india',
    metaTitle: 'Custom Stickers & Product Labels Online India | PrintKarr',
    metaDesc: 'Order custom A4 glossy sticker sheets (₹69), waterproof vinyl, metallic, UV & die-cut product packaging labels online across India with tracked shipping.',
    breadcrumb: 'Custom stickers (India)',
    eyebrow: 'Glossy Sheets ₹69 · Waterproof Vinyl · Metallic & UV · Pan-India',
    h1: 'Custom sticker & product label printing online across India.',
    directAnswer:
      'PrintKarr prints custom A4 glossy sticker sheets from ₹69/sheet (5-sheet pack ₹299) with zero minimum order, plus bulk waterproof vinyl die-cut stickers, metallic/UV stickers, jar & pouch product labels, and QR/barcode stickers shipped across India.',
    subtitle:
      'Built for Indian D2C brands, food & spice jars, cosmetics, electronics, car/bike decals, and event giveaways. Start with 1 test sheet online or request bulk die-cut vinyl pricing on WhatsApp.',
    primaryCtaLabel: 'Order A4 sticker sheet (₹69)',
    primaryCtaHref: '/order',
    whatsappText:
      'Hi PrintKarr, I need custom stickers/labels shipped in India. Material (Glossy/Waterproof Vinyl/Metallic/UV): ___ | Size & Qty: ___ | PIN: ___',
    specs: [
      { label: 'A4 Glossy Sticker Sheet', value: '₹69 / sheet', sub: '5-sheet brand pack ₹299 · Zero MOQ' },
      { label: 'Waterproof & Specialty', value: 'Vinyl · Metallic · UV', sub: 'Die-cut, kiss-cut, car decals & scratch-off' },
      { label: 'Pan-India Courier', value: 'Flat-Packed Safe Ship', sub: 'Rigid backing so stickers arrive crease-free' },
    ],
    tableTitle: 'Custom sticker & label printing options across India',
    tableIntro:
      'Order A4 glossy sticker sheets directly on /order right now, or message us for custom kiss-cut / die-cut waterproof vinyl, transparent, metallic gold/silver, and UV transfer runs.',
    tiers: [
      { item: 'A4 Glossy Self-Adhesive Sticker Sheets', spec: 'Full-colour print · Fit 12–40+ logos per A4 sheet', moq: '1 sheet (zero MOQ)', rate: '₹69/sheet · 5 for ₹299' },
      { item: 'Waterproof Vinyl Product Labels (Kiss-Cut)', spec: 'Moisture & oil resistant · Ideal for jars, bottles & pouches', moq: '100+ labels / bulk', rate: 'Custom trade quote' },
      { item: 'Die-Cut Brand, Laptop & Car Stickers', spec: 'Weatherproof outdoor vinyl · Custom contour plotter cut', moq: '50+ pcs', rate: 'Custom trade quote' },
      { item: 'Metallic, Transparent & UV DTF Stickers', spec: 'Gold/Silver foil effect, clear bottle labels & rigid-surface UV transfers', moq: 'Bulk / custom sheet', rate: 'Direct press quote' },
    ],
    useCasesTitle: 'Popular business sticker orders we ship across India',
    useCases: [
      {
        badge: 'Food, Bakery & Cosmetics',
        title: 'Jar, bottle & tamper-seal packaging labels',
        desc: 'Print batch labels, ingredient panels, FSSAI stickers, and brand seals in crisp high-resolution colour — test with 1 A4 sheet before scaling to waterproof vinyl.',
      },
      {
        badge: 'Retail, Events & QR Payments',
        title: 'QR code, barcode & scratch-off promo stickers',
        desc: 'High-contrast scannable QR stickers for UPI stands, product authenticity tags, warranty seals, and promotional giveaway packs.',
      },
      {
        badge: 'Merch & Outdoor Branding',
        title: 'Vinyl plotter cutting, car decals & UV labels',
        desc: 'Weather-resistant vinyl contour-cut stickers and UV DTF decals that stick cleanly to helmets, cars, tumblers, machinery, and acrylic boards.',
      },
    ],
    faqTitle: 'Custom sticker & label printing India FAQs',
    faqs: [
      {
        q: 'How many product logo stickers fit on one ₹69 A4 sticker sheet?',
        a: 'One A4 sheet holds approximately 12 to 24 round or square 2-inch stickers, or 40+ smaller seal/QR labels. You can arrange multiple SKUs on the same sheet to save cost.',
      },
      {
        q: 'Do you print waterproof vinyl, metallic, and UV stickers for shipping across India?',
        a: 'Yes. Alongside same-day A4 glossy sticker sheets (₹69/sheet), we produce waterproof kiss-cut vinyl labels, contour plotter-cut car/brand decals, metallic stickers, and UV transfer sheets with Pan-India tracked courier.',
      },
      {
        q: 'How are custom sticker sheets packed for Pan-India delivery so they do not bend?',
        a: 'All sticker parcels are flat-packed with rigid cardboard backing and waterproof outer sleeves so sheets reach your city flat and ready to peel.',
      },
      {
        q: 'Can I order a single proof sheet before committing to a bulk label run?',
        a: 'Yes. Upload your A4 layout on /order with zero minimum order quantity, check your colours and font legibility on real print stock, then scale up with bulk pricing.',
      },
    ],
    productOffer: {
      name: 'Custom Sticker Sheets, Waterproof Vinyl & Product Labels Online India',
      sku: 'PK-STICKERS-IN',
      lowPrice: '69.00',
      highPrice: '15000.00',
      offerCount: '4',
    },
    serviceName: 'Custom Sticker & Product Label Printing Online in India',
    localCompanionHref: '/custom-stickers-vapi',
    localCompanionLabel: 'Need Same-Day stickers in Vapi or Daman (₹15/₹25 delivery)?',
  },
  'online-bulk-printing-india': {
    slug: 'online-bulk-printing-india',
    metaTitle: 'Online Bulk PDF & Book Printing India (₹1.50+) | PrintKarr',
    metaDesc: 'Get PDF printouts, colour xerox (₹3.20+), B&W bulk printing (₹1.50+), training manuals & bound books printed online and couriered anywhere in India.',
    breadcrumb: 'Bulk PDF & book printing (India)',
    eyebrow: 'B&W ₹1.50–₹3 · Colour ₹3.20–₹6 · Spiral / Wiro / Hardcover · India',
    h1: 'Online bulk PDF, document & book printing across India.',
    directAnswer:
      'You can order online PDF printouts, study books, and corporate training manuals across India on PrintKarr starting at ₹1.50/side for B&W (500+ sides) and ₹3.20/side for colour, with mixed Colour+B&W PDF page splitting, spiral/wiro/hardcover binding, and tracked courier delivery.',
    subtitle:
      'Stop paying ₹10–₹15 per colour page at local shops. Upload your PDF once, choose exact colour pages inside a B&W document, add binding, and get bulk bundles delivered anywhere in India with GST billing.',
    primaryCtaLabel: 'Upload PDF & see instant price',
    primaryCtaHref: '/order',
    whatsappText:
      'Hi PrintKarr, I need bulk PDF/book printing with Pan-India courier. Total pages: ___ | Copies: ___ | B&W/Colour: ___ | Binding: ___ | PIN: ___',
    specs: [
      { label: 'B&W Xerox Rate', value: '₹1.50–₹3 / side', sub: 'Auto tier drops at 50, 100, 200 & 500+ sides' },
      { label: 'Colour Print Rate', value: '₹3.20–₹6 / side', sub: 'Pay colour rate ONLY for colour pages in a PDF' },
      { label: 'Binding Options', value: 'Spiral ₹30 · Hardcover ₹120', sub: 'Corner staple ₹5 · Wiro ₹45 · Lamination ₹30' },
    ],
    tableTitle: 'Transparent per-side printing & binding rate card (India)',
    tableIntro:
      'Every slab applies automatically on /order across 75 GSM standard A4 paper (+₹0.50/side for 100 GSM executive bond). Bulk corporate and coaching batch orders qualify for GST Input Tax Credit invoices.',
    tiers: [
      { item: '1 – 49 printed sides', spec: '75 GSM A4 · Single or double-sided', moq: 'Zero minimum', rate: 'B&W ₹3.00 · Colour ₹6.00 / side' },
      { item: '50 – 99 printed sides', spec: 'Notes, client proposals & compact booklets', moq: '50+ sides', rate: 'B&W ₹2.50 · Colour ₹5.00 / side' },
      { item: '100 – 199 printed sides', spec: 'Study modules, SOP manuals & project reports', moq: '100+ sides', rate: 'B&W ₹2.20 · Colour ₹4.50 / side' },
      { item: '200 – 499 printed sides', spec: 'Coaching study material & corporate training kits', moq: '200+ sides', rate: 'B&W ₹1.90 · Colour ₹3.80 / side' },
      { item: '500+ printed sides (Bulk)', spec: 'Books, multi-copy manuals & industrial batches', moq: '500+ sides', rate: 'B&W ₹1.50 · Colour ₹3.20 / side' },
    ],
    useCasesTitle: 'Ideal for bulk printing buyers across India',
    useCases: [
      {
        badge: 'Coaching & EdTech',
        title: 'Study modules, test series & workbooks',
        desc: 'Print clean double-sided B&W modules at ₹1.50/side with spiral or wiro binding and ship directly to institutes or student cohorts across India.',
      },
      {
        badge: 'Smart Mixed PDF Split',
        title: 'Never overpay for B&W text pages in a colour PDF',
        desc: 'If your 120-page book has only 12 colour diagrams, select those 12 pages as colour and print the remaining 108 pages in B&W — automatically combined into one bound copy.',
      },
      {
        badge: 'Corporate & Legal Teams',
        title: 'SOP binders, tender docs & training manuals',
        desc: 'High-contrast laser B&W and vivid colour charts on 75 GSM or 100 GSM executive paper, bound neatly and billed with a GST tax invoice.',
      },
    ],
    faqTitle: 'Online bulk PDF & book printing India FAQs',
    faqs: [
      {
        q: 'Where can I get PDF printouts online with delivery in India?',
        a: 'Upload your PDF on printkarr.in/order to calculate your exact per-side rate immediately. Local Vapi & Daman orders deliver same day (₹15/₹25) or in 15–45 minutes; outstation bulk document & book orders across India dispatch via tracked courier after WhatsApp/order confirmation.',
      },
      {
        q: 'What is the per-page cost of B&W and colour xerox in bulk?',
        a: 'B&W printing starts at ₹3.00/side for small orders and automatically drops to ₹2.50 (50+), ₹2.20 (100+), ₹1.90 (200+), and ₹1.50/side for 500+ sides. Colour printing drops from ₹6.00/side down to ₹3.20/side at 500+ sides.',
      },
      {
        q: 'Are uploaded business PDFs and books kept private?',
        a: 'Yes. Files are used solely for printing your order, protected under DPDP Act compliance, and automatically deleted after delivery completion.',
      },
      {
        q: 'Can you print and bind multiple copies of a training book or thesis with GST invoice?',
        a: 'Yes. Choose spiral (₹30), wiro (₹45), or hardcover thesis binding (₹120) per copy, enter your GSTIN during order placement, and receive a full GST invoice.',
      },
    ],
    productOffer: {
      name: 'Online Bulk PDF, Document & Book Printing Service Across India',
      sku: 'PK-BULK-INDIA',
      lowPrice: '1.50',
      highPrice: '120.00',
      offerCount: '5',
    },
    serviceName: 'Online Bulk PDF, Xerox & Book Printing Delivery Across India',
    localCompanionHref: '/printing-prices',
    localCompanionLabel: 'Checking local Vapi / Daman printout rates & calculator?',
  },
};

export const NATIONAL_SERVICE_LIST = Object.values(NATIONAL_SERVICES);
