export type CatalogCategoryId =
  | 'pooja'
  | 'kids'
  | 'study'
  | 'forms'
  | 'photos'
  | 'binding'
  | 'stickers'
  | 'addons';

export interface CatalogCategory {
  id: CatalogCategoryId;
  name: string;
  href: string;
  image: string;
  isUploadShortcut?: boolean;
}

export interface MultiCopyTier {
  minQty: number;
  unitPrice: number;
  label: string;
}

export interface InsidePagePreview {
  title: string;
  subtitle: string;
  sampleLines: string[];
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: CatalogCategoryId;
  phase: 1 | 2;
  price: number;
  mrp: number;
  pages: string;
  binding: string;
  paper: string;
  image: string;
  languages: string[];
  multiCopyTiers?: MultiCopyTier[];
  isBundle?: boolean;
  isAddon?: boolean;
  inStock: boolean;
  popularRank: number;
  rowGroup: 'ready' | 'student' | 'pooja' | 'addon';
  description: string;
  previewPages: InsidePagePreview[];
  pairedIds: string[];
}

export const CATEGORIES: ReadonlyArray<CatalogCategory> = [
  { id: 'pooja', name: 'Pooja books', href: '/packs?cat=pooja', image: '/images/studio/pack_pooja.webp' },
  { id: 'kids', name: 'Kids sheets', href: '/packs?cat=kids', image: '/images/catalog/kids.webp' },
  { id: 'study', name: 'Study packs', href: '/packs?cat=study', image: '/images/studio/pack_exam.webp' },
  { id: 'forms', name: 'Forms & CV', href: '/packs?cat=forms', image: '/images/redesign/hero-print-studio.webp' },
  { id: 'photos', name: 'Photo prints', href: '/order?preset=photo', image: '/images/redesign/glossy-photos.webp', isUploadShortcut: true },
  { id: 'binding', name: 'Spiral bind', href: '/order?preset=binding', image: '/images/redesign/binding-comparison.webp', isUploadShortcut: true },
  { id: 'stickers', name: 'Name labels', href: '/order?preset=sticker', image: '/images/redesign/stickers-brochures.webp', isUploadShortcut: true },
  { id: 'addons', name: 'Exam kits', href: '/packs?cat=addons', image: '/images/redesign/privacy-packaging.webp' },
];

/**
 * Phase 1 Ready Prints Catalog (PRD §9):
 * Strictly original, public-domain devotional texts, and PrintKarr-designed worksheets/forms.
 */
export const CATALOG_PRODUCTS: ReadonlyArray<CatalogProduct> = [
  {
    id: 'aarti-sangrah-large',
    slug: 'aarti-sangrah-large-print',
    name: 'Aarti Sangrah (Large Print)',
    shortName: 'Aarti Sangrah',
    category: 'pooja',
    phase: 1,
    price: 79,
    mrp: 99,
    pages: '48 pages',
    binding: 'Centre staple · Thick cover',
    paper: '100 GSM cream-white',
    image: '/images/catalog/pooja.webp',
    languages: ['Hindi', 'Gujarati'],
    multiCopyTiers: [
      { minQty: 11, unitPrice: 69, label: '11+ copies · ₹69/book' },
      { minQty: 21, unitPrice: 62, label: '21+ copies · ₹62/book' },
      { minQty: 51, unitPrice: 55, label: '51+ copies · ₹55/book' },
    ],
    inStock: true,
    popularRank: 1,
    rowGroup: 'pooja',
    description:
      '25+ daily devotional aartis (Ganesh, Ambe Maa, Shiv, Laxmi, Hanuman) in crisp large 16pt type for easy reading by elders.',
    previewPages: [
      {
        title: 'Index & Ganesh Vandana',
        subtitle: 'Page 1 · Large 16pt Devanagari / Gujarati type',
        sampleLines: ['1. Shri Ganesh Aarti — Page 2', '2. Ambe Maa Aarti — Page 5', '3. Shiv Ji Ki Aarti — Page 9', '4. Shri Hanuman Chalisa — Page 22'],
      },
      {
        title: 'High-contrast crisp verses',
        subtitle: 'Page 6 · Wide line spacing for low-light pooja rooms',
        sampleLines: ['Jay Ganesh, Jay Ganesh, Jay Ganesh Deva', 'Mata Jaki Parvati, Pita Mahadeva', 'Extra-wide margins so spiral/staple never clips words'],
      },
      {
        title: 'Clean thick back cover',
        subtitle: 'Page 48 · 250 GSM splash-resistant cover',
        sampleLines: ['Printed fresh in Chala, Vapi', 'Bulk packs available for 11, 21, 51 family distribution'],
      },
    ],
    pairedIds: ['hanuman-chalisa-pocket', 'pooja-festival-kit', 'addon-clear-folder'],
  },
  {
    id: 'hanuman-chalisa-pocket',
    slug: 'hanuman-chalisa-bold-print',
    name: 'Hanuman Chalisa Bold Print',
    shortName: 'Hanuman Chalisa',
    category: 'pooja',
    phase: 1,
    price: 29,
    mrp: 39,
    pages: '16 pages',
    binding: 'Centre staple',
    paper: '100 GSM matte',
    image: '/images/catalog/pooja.webp',
    languages: ['Hindi', 'Gujarati'],
    multiCopyTiers: [
      { minQty: 11, unitPrice: 24, label: '11+ copies · ₹24/book' },
      { minQty: 21, unitPrice: 20, label: '21+ copies · ₹20/book' },
      { minQty: 51, unitPrice: 17, label: '51+ copies · ₹17/book' },
    ],
    inStock: true,
    popularRank: 2,
    rowGroup: 'pooja',
    description:
      'Handy A5 bold-print edition with clear doha and chaupai spacing. Bulk 11/21/51 pack discounts for homes, temples & family events.',
    previewPages: [
      {
        title: 'Prarambhik Doha',
        subtitle: 'Page 1 · Bold readable headings',
        sampleLines: ['Shri Guru Charan Saroj Raj...', 'Clean border without heavy dark ink smudges'],
      },
      {
        title: 'Numbered Chaupai 1–40',
        subtitle: 'Page 4 · Easy daily recitation',
        sampleLines: ['Numbered stanzas for quick pause & resume', '100 GSM non-glare paper for comfortable reading'],
      },
      {
        title: 'Sankat Mochan + Aarti',
        subtitle: 'Page 14 · Complete daily paath',
        sampleLines: ['Includes Hanuman Aarti on the final spread', 'Available in Hindi and Gujarati scripts'],
      },
    ],
    pairedIds: ['aarti-sangrah-large', 'pooja-festival-kit'],
  },
  {
    id: 'pooja-festival-kit',
    slug: 'pooja-festival-kit',
    name: 'Festive Pooja Print Kit',
    shortName: 'Pooja Kit',
    category: 'pooja',
    phase: 1,
    price: 119,
    mrp: 149,
    pages: '76 pages · 3 booklets',
    binding: 'Stapled set + folder',
    paper: '100 GSM matte',
    image: '/images/catalog/pooja.webp',
    languages: ['Hindi', 'Gujarati'],
    isBundle: true,
    inStock: true,
    popularRank: 4,
    rowGroup: 'pooja',
    description:
      'Aarti Sangrah (Large Print) + Hanuman Chalisa + Festival Pooja Vidhi guide in a clear storage folder. Save ₹30 vs buying separately.',
    previewPages: [
      {
        title: '3 Booklets Included',
        subtitle: 'Complete home pooja bundle',
        sampleLines: ['1. Aarti Sangrah (48p)', '2. Hanuman Chalisa (16p)', '3. Pooja Samagri & Vidhi Guide (12p)'],
      },
      {
        title: 'Clear Storage Sleeve',
        subtitle: 'Keeps books clean from kumkum & oil',
        sampleLines: ['Reusable A4 waterproof button folder included'],
      },
      {
        title: 'Language Choice',
        subtitle: 'Select Hindi or Gujarati before adding',
        sampleLines: ['Freshly printed on demand in Chala, Vapi'],
      },
    ],
    pairedIds: ['aarti-sangrah-large', 'addon-lamination-pouch'],
  },
  {
    id: 'kids-colouring-pack',
    slug: 'kids-colouring-pack',
    name: 'Kids Colouring Pack (Ages 3–6)',
    shortName: 'Colouring Pack',
    category: 'kids',
    phase: 1,
    price: 99,
    mrp: 120,
    pages: '30 A4 sheets',
    binding: 'Loose sheets in folder',
    paper: '100 GSM thick (crayon safe)',
    image: '/images/catalog/kids.webp',
    languages: ['English', 'Gujarati'],
    inStock: true,
    popularRank: 3,
    rowGroup: 'ready',
    description:
      '30 original line-art colouring sheets (animals, vehicles, fruits, festivals) on thick 100 GSM paper — crayon & sketch-pen safe.',
    previewPages: [
      {
        title: 'Bold Thick Outlines',
        subtitle: 'Sheet 1–10 · Friendly Animals & Nature',
        sampleLines: ['Thick 3pt outlines easy for small hands', 'Single-side printed so colours never ruin the back page'],
      },
      {
        title: 'Shapes & Festivals',
        subtitle: 'Sheet 11–20 · Diwali, Kite Flying, Fruits',
        sampleLines: ['Original PrintKarr vector illustrations', 'Bilingual object names in English / Gujarati'],
      },
      {
        title: 'Reusable Clear Folder',
        subtitle: 'Sheet 21–30 · Vehicles & Patterns',
        sampleLines: ['Packed flat inside an A4 sleeve for tidy storage'],
      },
    ],
    pairedIds: ['kids-tracing-abc', 'kids-activity-bundle', 'addon-clear-folder'],
  },
  {
    id: 'kids-tracing-abc',
    slug: 'kids-tracing-book',
    name: 'ABC & Number Tracing Book',
    shortName: 'Tracing Book',
    category: 'kids',
    phase: 1,
    price: 119,
    mrp: 145,
    pages: '40 pages',
    binding: 'Spiral bound (lays flat)',
    paper: '100 GSM matte',
    image: '/images/catalog/kids.webp',
    languages: ['English', 'Gujarati'],
    inStock: true,
    popularRank: 6,
    rowGroup: 'ready',
    description:
      'Pre-writing strokes, A–Z / Gujarati letters tracing and 1–50 dotted practice pages. Spiral bound so every page lays completely flat.',
    previewPages: [
      {
        title: 'Line & Curve Warmups',
        subtitle: 'Pages 1–8 · Pencil control practice',
        sampleLines: ['Standing, sleeping, slanting and curved dotted paths'],
      },
      {
        title: 'Guided Letter Arrows',
        subtitle: 'Pages 9–30 · Step-by-step strokes',
        sampleLines: ['Numbered stroke arrows + 4 practice rows per letter'],
      },
      {
        title: 'Numbers 1 to 50',
        subtitle: 'Pages 31–40 · Counting & tracing',
        sampleLines: ['100 GSM eraser-friendly paper that does not tear easily'],
      },
    ],
    pairedIds: ['kids-colouring-pack', 'kids-maths-worksheets'],
  },
  {
    id: 'kids-maths-worksheets',
    slug: 'kids-maths-worksheets',
    name: 'Primary Maths Practice Pack',
    shortName: 'Maths Sheets',
    category: 'kids',
    phase: 1,
    price: 109,
    mrp: 130,
    pages: '50 sheets',
    binding: 'Corner staple set',
    paper: '75 GSM bright white',
    image: '/images/catalog/kids.webp',
    languages: ['English'],
    inStock: true,
    popularRank: 9,
    rowGroup: 'ready',
    description:
      'Std 1 to 4 daily maths drills: addition, subtraction, multiplication tables, clock reading & mental sums with answer key on last 2 pages.',
    previewPages: [
      {
        title: 'Timed 10-Min Drills',
        subtitle: 'Sheets 1–20 · Addition & Subtraction',
        sampleLines: ['20 sums per sheet with score & date box at top'],
      },
      {
        title: 'Tables & Word Sums',
        subtitle: 'Sheets 21–40 · Tables 2 to 15',
        sampleLines: ['Visual rupee-coin and clock-face practice exercises'],
      },
      {
        title: 'Parent Answer Key',
        subtitle: 'Sheets 49–50 · Fast checking',
        sampleLines: ['Detachable last 2 sheets for quick parent review'],
      },
    ],
    pairedIds: ['kids-colouring-pack', 'addon-gel-pen-pack'],
  },
  {
    id: 'kids-activity-bundle',
    slug: 'kids-activity-kit',
    name: 'Weekend Kids Activity Kit',
    shortName: 'Kids Kit',
    category: 'kids',
    phase: 1,
    price: 179,
    mrp: 219,
    pages: '70 pages + folder',
    binding: 'Bundle pack',
    paper: '100 GSM thick',
    image: '/images/catalog/kids.webp',
    languages: ['English', 'Gujarati'],
    isBundle: true,
    inStock: true,
    popularRank: 5,
    rowGroup: 'ready',
    description:
      'Colouring Pack (30 sheets) + Tracing Book (40 pages) + Clear Button Folder. Free delivery automatically unlocked on this kit.',
    previewPages: [
      {
        title: '30 Colouring Sheets',
        subtitle: '100 GSM single-sided sheets',
        sampleLines: ['Animals, fruits, festivals, vehicles'],
      },
      {
        title: '40 Tracing Pages',
        subtitle: 'Flat-lay spiral bound',
        sampleLines: ['Letters, numbers & pre-writing curves'],
      },
      {
        title: 'Zero Extra Delivery Fee',
        subtitle: 'Crosses ₹149 free delivery threshold',
        sampleLines: ['Delivered flat from Chala, Vapi in 30–45 min'],
      },
    ],
    pairedIds: ['kids-maths-worksheets', 'addon-gel-pen-pack'],
  },
  {
    id: 'graph-sheet-pack',
    slug: 'a4-graph-sheets-pack',
    name: 'A4 Graph Sheets (Pack of 30)',
    shortName: 'Graph Sheets',
    category: 'study',
    phase: 1,
    price: 49,
    mrp: 60,
    pages: '30 A4 sheets',
    binding: 'Loose flat pack',
    paper: '75 GSM crisp white',
    image: '/images/catalog/sheets.webp',
    languages: ['Universal'],
    inStock: true,
    popularRank: 7,
    rowGroup: 'student',
    description:
      'Calibrated 1mm / 10mm millimetre grid graph sheets for engineering, physics practicals & college assignments.',
    previewPages: [
      {
        title: '1mm Precision Grid',
        subtitle: 'Crisp high-DPI laser print',
        sampleLines: ['Clean 1cm bold divisions + 1mm fine lines', 'Header strip for Name, Roll No. & Date'],
      },
      {
        title: 'Single-Side Printing',
        subtitle: 'Back kept blank for calculations',
        sampleLines: ['No ink show-through while plotting pencil graphs'],
      },
      {
        title: 'Ready for Spiral Binding',
        subtitle: 'Standard 15mm left punch margin',
        sampleLines: ['Pairs cleanly with your college lab manual'],
      },
    ],
    pairedIds: ['ruled-assignment-pack', 'exam-essentials-kit', 'addon-clear-folder'],
  },
  {
    id: 'ruled-assignment-pack',
    slug: 'a4-ruled-assignment-sheets',
    name: 'A4 Ruled Assignment Sheets (50)',
    shortName: 'Ruled Sheets',
    category: 'study',
    phase: 1,
    price: 69,
    mrp: 85,
    pages: '50 double-side sheets',
    binding: 'Loose pack (punched margin)',
    paper: '75 GSM bright white',
    image: '/images/catalog/sheets.webp',
    languages: ['Universal'],
    inStock: true,
    popularRank: 8,
    rowGroup: 'student',
    description:
      '50 crisp A4 ruled sheets for college submissions with pre-printed left margin and smooth ink-safe finish.',
    previewPages: [
      {
        title: '8mm Comfortable Ruling',
        subtitle: 'Soft grey lines that keep handwriting legible',
        sampleLines: ['Standard college submission margin on left', 'Page number & date box on top-right'],
      },
      {
        title: 'Double-Sided 100 Pages',
        subtitle: '50 sheets = 100 usable writing pages',
        sampleLines: ['Aligned front-to-back ruling'],
      },
      {
        title: 'Flat Delivery',
        subtitle: 'Never folded or creased',
        sampleLines: ['Add a ₹25 clear folder to keep submissions rain-safe'],
      },
    ],
    pairedIds: ['exam-essentials-kit', 'addon-clear-folder', 'addon-gel-pen-pack'],
  },
  {
    id: 'exam-essentials-kit',
    slug: 'student-exam-kit',
    name: 'Student Exam Kit',
    shortName: 'Exam Kit',
    category: 'addons',
    phase: 1,
    price: 129,
    mrp: 155,
    pages: '40 sheets + folder + pens',
    binding: 'Complete bundle',
    paper: '75 GSM + Poly folder',
    image: '/images/catalog/addons.webp',
    languages: ['Universal'],
    isBundle: true,
    inStock: true,
    popularRank: 3,
    rowGroup: 'student',
    description:
      'Exam or submission tomorrow? 40 A4 ruled sheets + A4 clear button folder + 2 smooth cobalt gel pens + 1 highlighter in one ready kit.',
    previewPages: [
      {
        title: '40 A4 Ruled Sheets',
        subtitle: 'Clean college assignment format',
        sampleLines: ['75 GSM bright white, left margin pre-printed'],
      },
      {
        title: 'Clear Snap Folder',
        subtitle: 'Holds admit card + assignment safely',
        sampleLines: ['Splash-proof poly sleeve with snap button'],
      },
      {
        title: '2 Gel Pens + Highlighter',
        subtitle: 'Ready for the exam hall',
        sampleLines: ['Two 0.5mm blue gel pens + 1 yellow chisel highlighter'],
      },
    ],
    pairedIds: ['graph-sheet-pack', 'addon-lamination-pouch'],
  },
  {
    id: 'resume-cv-pack',
    slug: 'ats-resume-folder-pack',
    name: 'Interview Resume + Folder Pack',
    shortName: 'Resume Pack',
    category: 'forms',
    phase: 1,
    price: 59,
    mrp: 75,
    pages: '5 blank 100 GSM + L-Folder',
    binding: 'Translucent L-Folder',
    paper: '100 GSM bond paper',
    image: '/images/catalog/forms.webp',
    languages: ['English'],
    inStock: true,
    popularRank: 10,
    rowGroup: 'student',
    description:
      'Crisp 100 GSM bond sheets + translucent L-folder + 1 blue gel pen for Vapi GIDC & Daman job interviews.',
    previewPages: [
      {
        title: '100 GSM Executive Bond',
        subtitle: 'Noticeably stiffer than regular 75 GSM',
        sampleLines: ['Ideal for walk-in interviews in Vapi GIDC & Daman'],
      },
      {
        title: 'Cobalt L-Folder',
        subtitle: 'Zero dog-ears in your backpack',
        sampleLines: ['Keeps certificates and resumes flat'],
      },
      {
        title: 'Pair With Your PDF',
        subtitle: 'Upload your CV on the Upload tab',
        sampleLines: ['Delivered together in one trip'],
      },
    ],
    pairedIds: ['addon-lamination-pouch', 'addon-gel-pen-pack'],
  },
  {
    id: 'common-forms-bundle',
    slug: 'common-application-forms-pack',
    name: 'Common Office Forms Pack',
    shortName: 'Office Forms',
    category: 'forms',
    phase: 1,
    price: 45,
    mrp: 55,
    pages: '10 A4 printed forms',
    binding: 'Loose in sleeve',
    paper: '75 GSM matte',
    image: '/images/catalog/forms.webp',
    languages: ['English', 'Gujarati'],
    inStock: true,
    popularRank: 11,
    rowGroup: 'ready',
    description:
      'Ready-to-fill blank formats: Leave Application, Rent Agreement draft, Address Proof Self-Declaration, Cash Voucher & Society NOC (2 copies each).',
    previewPages: [
      {
        title: 'Rent & NOC Drafts',
        subtitle: 'Clean fill-in-the-blank lines',
        sampleLines: ['Standard Gujarat society & tenant declaration formats'],
      },
      {
        title: 'Office Vouchers & Slips',
        subtitle: 'Ready for small offices & shops',
        sampleLines: ['Cash payment voucher + leave request templates'],
      },
      {
        title: 'English or Gujarati',
        subtitle: 'Pick your preferred language',
        sampleLines: ['Zero typing needed — fill with pen and submit'],
      },
    ],
    pairedIds: ['addon-clear-folder', 'addon-gel-pen-pack'],
  },
  {
    id: 'addon-clear-folder',
    slug: 'a4-clear-button-folder',
    name: 'A4 Clear Button Folder',
    shortName: 'Clear Folder',
    category: 'addons',
    phase: 1,
    price: 25,
    mrp: 30,
    pages: 'Fits 60 A4 sheets',
    binding: 'Snap button poly',
    paper: 'Waterproof polypropylene',
    image: '/images/catalog/folder.webp',
    languages: ['Universal'],
    isAddon: true,
    inStock: true,
    popularRank: 12,
    rowGroup: 'addon',
    description: 'Keep your prints, certificates & admit cards safe from rain and creases. Fits 60+ A4 sheets comfortably.',
    previewPages: [
      { title: 'Fits 60+ A4 Sheets', subtitle: '33 × 23.5 cm size', sampleLines: ['Fits spiral-bound notebooks and loose assignments'] },
      { title: 'Snap Button Lock', subtitle: 'Papers never slip out', sampleLines: ['Splash-proof translucent material'] },
      { title: 'Zero Extra Delivery Fee', subtitle: 'Ships inside your print order', sampleLines: ['Add from cart in 1 tap'] },
    ],
    pairedIds: ['addon-gel-pen-pack', 'addon-lamination-pouch'],
  },
  {
    id: 'addon-lamination-pouch',
    slug: 'a4-gloss-lamination',
    name: 'A4 Gloss Lamination (1 Sheet)',
    shortName: 'Lamination',
    category: 'addons',
    phase: 1,
    price: 30,
    mrp: 40,
    pages: '1 A4 sheet',
    binding: '125 micron heat seal',
    paper: 'Crystal clear pouch',
    image: '/images/catalog/lamination.webp',
    languages: ['Universal'],
    isAddon: true,
    inStock: true,
    popularRank: 13,
    rowGroup: 'addon',
    description: 'Waterproof, rigid crystal-clear gloss lamination for admit cards, certificates, ID sheets & shop QR stands.',
    previewPages: [
      { title: '125 Micron Rigid Seal', subtitle: 'Waterproof & tear-proof', sampleLines: ['Sealed edge-to-edge on hot roll laminator'] },
      { title: 'Crystal Clear Finish', subtitle: 'Zero bubbles or cloudy haze', sampleLines: ['Ideal for certificates, QR stands & ID sheets'] },
      { title: 'Note Which Page', subtitle: 'Specify page number in cart', sampleLines: ['Applied to your uploaded print before dispatch'] },
    ],
    pairedIds: ['addon-clear-folder', 'resume-cv-pack'],
  },
  {
    id: 'addon-gel-pen-pack',
    slug: 'cobalt-gel-pens-2-pack',
    name: 'Cobalt Gel Pens (Set of 2)',
    shortName: 'Gel Pens (2)',
    category: 'addons',
    phase: 1,
    price: 20,
    mrp: 25,
    pages: '2 pens · 0.5mm blue',
    binding: 'Quick-dry gel ink',
    paper: 'Smooth smudge-free tip',
    image: '/images/catalog/pens.webp',
    languages: ['Universal'],
    isAddon: true,
    inStock: true,
    popularRank: 14,
    rowGroup: 'addon',
    description: 'Set of 2 smooth blue gel pens for exams and forms — great ₹20 add-on to unlock free delivery.',
    previewPages: [
      { title: '0.5mm Fine Tip', subtitle: 'Crisp exam handwriting', sampleLines: ['Water-resistant cobalt blue ink'] },
      { title: 'Pack of 2', subtitle: 'Always keep a backup pen', sampleLines: ['Comfort grip for 3-hour exams'] },
      { title: 'Instant Cart Add-on', subtitle: 'No extra delivery fee', sampleLines: ['Packed neatly with your prints'] },
    ],
    pairedIds: ['addon-clear-folder', 'exam-essentials-kit'],
  },
  {
    id: 'passport-photo-pack',
    slug: 'passport-size-photo-sheet-8',
    name: 'Passport Photos Sheet (8 Copies)',
    shortName: 'Passport Photos',
    category: 'forms',
    phase: 1,
    price: 39,
    mrp: 50,
    pages: '8 cut-ready photos',
    binding: '210 GSM glossy sheet',
    paper: 'Vivid photo gloss',
    image: '/images/catalog/photos.webp',
    languages: ['Universal'],
    inStock: true,
    popularRank: 15,
    rowGroup: 'ready',
    description: '8 crisp passport-size glossy photos printed on 210 GSM photo paper. Share your photo on WhatsApp after checkout.',
    previewPages: [
      { title: 'Standard 35×45 mm Cut', subtitle: 'Valid for forms, colleges & offices', sampleLines: ['White/light background colour-corrected before print'] },
      { title: '210 GSM Glossy Paper', subtitle: 'Lab-grade vivid finish', sampleLines: ['Smudge-proof instant-dry ink'] },
      { title: 'Fast WhatsApp Photo Share', subtitle: 'Send photo right after placing order', sampleLines: ['Delivered in Vapi & Daman with your prints'] },
    ],
    pairedIds: ['resume-cv-pack', 'addon-clear-folder'],
  },
];

export function getProducts(opts?: { category?: string; language?: string; maxPrice?: number; sort?: string }): CatalogProduct[] {
  let list = [...CATALOG_PRODUCTS];
  if (opts?.category && opts.category !== 'all') {
    list = list.filter((p) => p.category === opts.category);
  }
  if (opts?.language && opts.language !== 'all') {
    const lang = opts.language.toLowerCase();
    list = list.filter((p) => p.languages.some((l) => l.toLowerCase() === lang || l === 'Universal'));
  }
  if (opts?.maxPrice && Number.isFinite(opts.maxPrice)) {
    list = list.filter((p) => p.price <= opts.maxPrice!);
  }
  if (opts?.sort === 'price_asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (opts?.sort === 'price_desc') {
    list.sort((a, b) => b.price - a.price);
  } else {
    list.sort((a, b) => a.popularRank - b.popularRank);
  }
  return list;
}

export function getProductBySlug(slug: string): CatalogProduct | undefined {
  return CATALOG_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
}

export function getProductById(id: string): CatalogProduct | undefined {
  return CATALOG_PRODUCTS.find((p) => p.id === id);
}

export function getUnitPriceForQty(product: CatalogProduct, qty: number): number {
  const safeQty = Math.max(1, Math.floor(qty));
  if (product.multiCopyTiers && product.multiCopyTiers.length > 0) {
    const sorted = [...product.multiCopyTiers].sort((a, b) => b.minQty - a.minQty);
    for (const tier of sorted) {
      if (safeQty >= tier.minQty) return tier.unitPrice;
    }
  }
  return product.price;
}

export function searchCatalog(query: string): CatalogProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return CATALOG_PRODUCTS.filter((p) => {
    const hay = [p.name, p.shortName, p.category, p.description, p.binding, ...p.languages].join(' ').toLowerCase();
    return q.split(/\s+/).every((part) => hay.includes(part));
  }).sort((a, b) => a.popularRank - b.popularRank);
}

export function getCartSuggestions(excludeIds: string[] = [], max = 6): CatalogProduct[] {
  const skip = new Set(excludeIds);
  const preferredOrder = [
    'addon-clear-folder',
    'addon-lamination-pouch',
    'addon-gel-pen-pack',
    'hanuman-chalisa-pocket',
    'graph-sheet-pack',
    'exam-essentials-kit',
    'aarti-sangrah-large',
    'kids-colouring-pack',
  ];
  const result: CatalogProduct[] = [];
  for (const id of preferredOrder) {
    if (result.length >= max) break;
    if (skip.has(id)) continue;
    const item = getProductById(id);
    if (item && item.inStock) result.push(item);
  }
  return result;
}
