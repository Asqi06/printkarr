import type { Lang } from '@printkarr/core';

export const SITE = {
  brand: 'PrintKarr',
  domain: 'https://printkarr.in',
  appUrl: (import.meta.env.PUBLIC_APP_URL || 'https://app.printkarr.in').replace(/\/$/, ''),
  supportPhone: '+91 90167 03180',
  supportTel: '+919016703180',
  whatsappNumber: '919016703180',
  email: 'printkarrvapi@gmail.com',
  hours: '8:00 AM – 10:00 PM',
  hubAddress: 'Sarjan Residency, near Saga Casa, Chala, Vapi 396191',
  googleReviewsUrl: 'https://www.google.com/maps/search/?api=1&query=PrintKarr+Chala+Vapi',
} as const;

export interface SeoPageDef {
  slug: string;
  title: string;
  description: string;
  heading: string;
  lead: string;
  eyebrow: string;
  highlights: string[];
  sections: Array<{ title: string; body: string }>;
  showPricingTable?: boolean;
  showCalculator?: boolean;
  ctaLabel?: string;
  ctaHref?: string;
  localized?: boolean;
  priority: string;
  changefreq: string;
}

export const SEO_PAGES: SeoPageDef[] = [
  {
    slug: 'printing-prices',
    title: 'Printing Prices in Vapi & Daman (B&W, Colour, Spiral Binding)',
    description: 'Transparent per-side printing rates in Vapi & Daman starting at ₹3 B&W and ₹6 colour, dropping automatically on bulk slabs, plus spiral, wiro and staple binding.',
    heading: 'Print rates, openly.',
    lead: 'Every slab is calculated from one server price sheet. No counter guesswork, no hidden convenience charge.',
    eyebrow: 'Rates & calculator',
    highlights: [
      'B&W starts at ₹3/side and drops to ₹1.20/side at 500+ sides',
      'Colour starts at ₹6/side and drops to ₹4.50/side at 500+ sides',
      'Mixed-colour PDFs charge colour only on the exact pages you tap',
      'Chala Hub self-pickup is always ₹0',
    ],
    sections: [
      {
        title: 'How bulk slabs work',
        body: 'Total printed sides across your uploaded files combine automatically. If you print 2 copies of a 30-page assignment (60 sides), the 50–99 slab applies across all 60 sides automatically.',
      },
      {
        title: 'Paper & binding add-ons',
        body: 'Standard 75 GSM is included in the base rate. 100 GSM thicker sheets add ₹1/page, Glossy A4 photo sheets are ₹17/page, and A4 sticker sheets are ₹69. Binding options: Staple ₹10, Spiral ₹30, Wiro ₹50, Hardcover ₹120.',
      },
    ],
    showPricingTable: true,
    showCalculator: true,
    localized: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'how-it-works',
    title: 'How PrintKarr Works — Upload PDF to Doorstep Delivery',
    description: 'Upload your PDF or photo, choose B&W, colour or spiral binding, see the exact bill upfront, pay via UPI, and track delivery across Vapi and Daman.',
    heading: 'From PDF to bound sheets in four steps.',
    lead: 'No pen drives, no forwarding personal files on a crowded shop WhatsApp, and no waiting in a xerox queue.',
    eyebrow: 'How it works',
    highlights: [
      'Upload PDF, JPG, or PNG up to 20 MB per file',
      'Preview spiral or staple binding and live price before paying',
      'Files stay in private storage and auto-delete after printing',
      'Track Confirmed → Printing → Out for delivery → Delivered',
    ],
    sections: [
      {
        title: '1. Upload & check page count',
        body: 'Pick files from your phone, camera, or gallery. PrintKarr counts pages immediately and alerts you in plain language if a PDF is password-protected.',
      },
      {
        title: '2. Configure only what matters',
        body: 'Choose B&W, colour, or tap individual pages for mixed printing. Paper GSM and binding stay neatly tucked under advanced options until you need them.',
      },
      {
        title: '3. Verify by phone OTP & pay via UPI',
        body: 'Browsing and price checks need zero login. Phone verification happens only when you are ready to pay, and your cart stays saved across refresh and login.',
      },
      {
        title: '4. Printed in Chala, delivered flat',
        body: 'Orders are printed and checked at our Chala, Vapi desk and dispatched flat in protective packaging — or pick up at ₹0 delivery fee.',
      },
    ],
    localized: true,
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    slug: 'printing-in-vapi',
    title: 'Online Document Printing & Doorstep Delivery in Vapi',
    description: 'Fast online PDF printing, spiral binding, and doorstep delivery across Chala, Gunjan, ROFEL, Namdha, GIDC, Station Road, and Chanod in Vapi.',
    heading: 'Doorstep printing across Vapi.',
    lead: 'Printed at our Chala hub (Sarjan Residency, near Saga Casa) and delivered across Vapi from 8:00 AM to 10:00 PM.',
    eyebrow: 'Vapi delivery',
    highlights: [
      'Chala, ROFEL & Namdha hostels, Gunjan, Koparli Road',
      'Vapi Railway Station, Main Bazar, GIDC Phase 1–3, VIA',
      'Chanod Colony & Dungra doorstep delivery',
      'Free ₹0 self-pickup from our Chala desk anytime during hours',
    ],
    sections: [
      {
        title: 'Built for Vapi students & GIDC offices',
        body: 'Whether it is an 8 AM college submission at ROFEL / KBS / Laxmi Vidyapeeth or urgent GST invoices and tenders in Vapi GIDC, you see the exact price before printing starts.',
      },
      {
        title: 'Flat, smudge-checked output',
        body: 'Every print is checked at our desk before packing. If any page is smudged or cut off, send a photo on WhatsApp for a free reprint or refund.',
      },
    ],
    showPricingTable: true,
    localized: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'printing-in-daman',
    title: 'Online Printing & Delivery in Nani Daman & Moti Daman',
    description: 'Order B&W, colour, mixed-page PDF prints and spiral-bound reports online with delivery to Nani Daman, Kachigam, Devka, and Moti Daman.',
    heading: 'Online printing delivered to Daman.',
    lead: 'Upload from Nani Daman, Kachigam, or Moti Daman — printed at our Chala, Vapi desk and delivered cleanly to your address.',
    eyebrow: 'Daman delivery',
    highlights: [
      'Covers Nani Daman, Kachigam, Dunetha, Devka, and Moti Daman',
      'Same transparent slab pricing as Vapi',
      'Mixed B&W + colour printing for college & office reports',
      'Track every stage from print desk to rider arrival',
    ],
    sections: [
      {
        title: 'Skip the drive across town for clean binding',
        body: 'Upload your final PDF from home or campus, pick spiral or wiro binding, and track the order without stepping into traffic.',
      },
    ],
    showPricingTable: true,
    localized: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'admit-card-printing',
    title: 'Urgent Admit Card & Exam Form Printing in Vapi & Daman',
    description: 'Print crisp B&W or colour hall tickets, admit cards, and exam forms with private file auto-deletion and doorstep delivery in Vapi & Daman.',
    heading: 'Admit cards printed crisp & kept private.',
    lead: 'Exam tomorrow morning? Upload your PDF hall ticket — printed sharp on 75 or 100 GSM and auto-deleted from storage after printing.',
    eyebrow: 'Exam & urgent prints',
    highlights: [
      'Sharp barcodes, QR codes, and passport-photo clarity',
      'Never left behind on a public cybercafe desktop',
      'Optional clear A4 button folder to keep documents flat',
      'Open 8:00 AM – 10:00 PM daily in Chala, Vapi',
    ],
    sections: [
      {
        title: 'Privacy for personal IDs & hall tickets',
        body: 'Admit cards carry your roll number, photo, and birth date. PrintKarr stores uploads privately only for printing and removes them automatically after fulfillment.',
      },
    ],
    localized: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'custom-printing-vapi',
    title: 'Custom Printing Services in Vapi — Reports, Forms, Photos & Stickers',
    description: 'Custom A4 printing, mixed-colour project reports, glossy photos, certificates, and sticker sheets printed in Chala, Vapi.',
    heading: 'Custom prints made to exact spec.',
    lead: 'Choose paper weight (75 GSM, 100 GSM, glossy, sticker), mixed colour pages, and binding right on your phone.',
    eyebrow: 'Custom printing',
    highlights: [
      'Mixed B&W + colour page selector saves up to 50% on project reports',
      '75 GSM, 100 GSM, glossy photo, and A4 sticker sheets',
      'Staple, spiral, wiro, and hardcover binding',
    ],
    sections: [
      {
        title: 'Exact page-by-page control',
        body: 'Stop paying colour rates for an entire 60-page PDF just because 5 charts are in colour. Tap those 5 pages in the app and pay B&W for the rest.',
      },
    ],
    showCalculator: true,
    localized: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    slug: 'printing-services-vapi',
    title: 'Printing Services in Vapi — Documents, Binding, Photos & Bulk',
    description: 'All document printing services in Vapi: B&W & colour PDFs, spiral binding, admit cards, resumes, photo prints, and bulk business documents.',
    heading: 'Document & specialty printing in Vapi.',
    lead: 'One transparent rate sheet for students, households, and GIDC teams across Vapi.',
    eyebrow: 'Services in Vapi',
    highlights: [
      'PDF, JPG & PNG document printing up to 20 MB per file',
      'Bulk automatic slabs from 50 to 500+ sides',
      'Spiral, wiro, staple, and hardcover binding',
    ],
    sections: [
      {
        title: 'Everything checked before dispatch',
        body: 'We verify margins, orientation, and binding alignment at our Chala desk before handing your order to the rider.',
      },
    ],
    showPricingTable: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'spiral-binding-vapi',
    title: 'Spiral, Wiro & Hardcover Binding in Vapi',
    description: 'Clean spiral binding (₹30), wiro binding (₹50), staple (₹10), and hardcover binding (₹120) with clear acetate cover in Vapi & Daman.',
    heading: 'Spiral, wiro & thesis binding in Vapi.',
    lead: 'Flat-opening spiral and wiro binding with clear front covers and rigid back sheets for assignments, manuals, and project reports.',
    eyebrow: 'Binding',
    highlights: [
      'Corner staple — ₹10',
      'Spiral binding with clear cover — ₹30',
      'Double-wire wiro binding — ₹50',
      'Hardcover report binding — ₹120',
    ],
    sections: [
      {
        title: 'Preview binding before you pay',
        body: 'In the PrintKarr app, pick your binding under Paper & binding options to see the live spine preview and exact line-item total.',
      },
    ],
    showCalculator: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    slug: 'photo-printing-vapi',
    title: 'Glossy Photo Printing in Vapi — A4 & Passport Sheets',
    description: 'High-clarity glossy photo printing in Vapi at ₹17 per glossy A4 page. Upload directly from phone gallery.',
    heading: 'Glossy photo prints from your gallery.',
    lead: 'Upload photos straight from your phone gallery without WhatsApp compression. Printed on crisp glossy photo paper at ₹17/page.',
    eyebrow: 'Photo prints',
    highlights: [
      'No WhatsApp image compression — full resolution upload',
      'Glossy photo sheet at ₹17 per A4 page',
      'Delivered flat so corners never bend',
    ],
    sections: [
      {
        title: 'Ideal for college frames, scrapbooks & documents',
        body: 'Select the Photo print preset inside the app to default directly to glossy paper and colour ink.',
      },
    ],
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'custom-stickers-vapi',
    title: 'Custom Sticker Sheet Printing in Vapi',
    description: 'Full-colour A4 sticker sheets at ₹69/sheet for product labels, packaging seals, and custom decals in Vapi & Daman.',
    heading: 'Custom A4 sticker sheets in Vapi.',
    lead: 'Upload your ready A4 sticker layout (PDF or PNG) — printed vivid at ₹69 per A4 sticker sheet.',
    eyebrow: 'Stickers',
    highlights: [
      '₹69 per full-colour A4 adhesive sticker sheet',
      'Clean print detail for small brand labels and QR stickers',
      'Order 1 sheet or 100 sheets with zero minimum run',
    ],
    sections: [
      {
        title: 'Small-batch friendly for local brands',
        body: 'Test new packaging labels for your bakery, cloud kitchen, or GIDC samples without committing to offset printing minimums.',
      },
    ],
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'certificate-card-printing-vapi',
    title: 'Certificate & Thick Paper Printing in Vapi',
    description: 'Print sharp certificates, merit awards, and thick 100 GSM / glossy sheets in Vapi for schools, colleges, and workshops.',
    heading: 'Certificates & thick-sheet prints.',
    lead: 'Sharp typography and crisp borders on heavier sheets for college events, training workshops, and coaching institutes.',
    eyebrow: 'Certificates',
    highlights: [
      '100 GSM thicker paper (+₹1/page) or glossy A4 (₹17/page)',
      'Bulk slabs drop colour printing down to ₹4.50/side',
      'Delivered flat in protective sleeves',
    ],
    sections: [
      {
        title: 'Upload a multi-page PDF batch',
        body: 'Export all participant certificates into a single PDF and upload once — we print them in exact sequence.',
      },
    ],
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'business-printing-india',
    title: 'Business & Bulk Document Printing for Offices & GIDC Teams',
    description: 'Repeatable B&W and colour bulk printing, training manuals, and office documentation with automatic volume slabs.',
    heading: 'Business & office bulk printing.',
    lead: 'Clean training manuals, SOP binders, tender packets, and recurring office prints with GST-ready itemized bills.',
    eyebrow: 'For business',
    highlights: [
      'Automatic slab drop down to ₹1.20/side B&W and ₹4.50/side colour at 500+ sides',
      'Spiral, wiro, and hardcover finishing for manuals & tenders',
      'Direct Chala, Vapi & GIDC dispatch or WhatsApp bulk coordination',
    ],
    sections: [
      {
        title: 'Need recurring monthly office printing?',
        body: 'Message our Chala desk on WhatsApp with your monthly page volume and finishing specs for scheduled pickup/delivery.',
      },
    ],
    showPricingTable: true,
    priority: '0.95',
    changefreq: 'weekly',
  },
  {
    slug: 'brochure-printing-india',
    title: 'Brochure & Flyer Printing — Small & Bulk Batches',
    description: 'Colour brochures, product sheets, and event flyers printed crisp on 100 GSM or glossy A4 with transparent volume slabs.',
    heading: 'Brochures & flyers without huge minimums.',
    lead: 'Print 20 copies for a client pitch or 500 copies for an exhibition — transparent per-side colour slabs with zero hidden setup fees.',
    eyebrow: 'Brochures',
    highlights: [
      'Double-sided colour brochures on 100 GSM or glossy paper',
      'No 1,000-piece offset minimum required',
      'Fast local turnaround from Chala, Vapi',
    ],
    sections: [
      {
        title: 'Upload press-ready PDF',
        body: 'Upload your A4 flyer or folded brochure PDF directly in the app and pick double-sided colour.',
      },
    ],
    showPricingTable: true,
    priority: '0.95',
    changefreq: 'weekly',
  },
  {
    slug: 'custom-sticker-printing-india',
    title: 'Custom Sticker Sheet Printing Online',
    description: 'Order full-colour A4 custom sticker sheets online at ₹69/sheet for packaging, QR labels, and small brands.',
    heading: 'Custom sticker sheets, zero minimum run.',
    lead: 'Ideal for small businesses, home bakers, and event packaging needing crisp A4 adhesive sheets quickly.',
    eyebrow: 'Custom stickers',
    highlights: [
      '₹69 per A4 colour sticker sheet',
      'Upload PDF or high-resolution PNG directly',
    ],
    sections: [
      {
        title: 'How to prepare your sheet',
        body: 'Arrange your round or rectangular labels on an A4 canvas with 3mm spacing and export as PDF or 300 DPI PNG.',
      },
    ],
    priority: '0.95',
    changefreq: 'weekly',
  },
  {
    slug: 'online-bulk-printing-india',
    title: 'Online Bulk PDF Printing — Automatic 500+ Side Slabs',
    description: 'Bulk PDF printing for coaching notes, manuals, and booklets with automatic volume pricing down to ₹1.20/side B&W.',
    heading: 'Bulk PDF printing, priced transparently.',
    lead: 'No waiting for custom quotes just to know per-page pricing. Our 50+, 100+, 200+, and 500+ slabs apply live.',
    eyebrow: 'Bulk printing',
    highlights: [
      '500+ sides: ₹1.20/side B&W · ₹4.50/side colour',
      'Multi-file cart combines total sides across all PDFs',
      'Optional spiral or wiro binding per booklet',
    ],
    sections: [
      {
        title: 'Built for coaching classes & college batches',
        body: 'Upload chapter PDFs once, set copies for the whole batch, and see the exact combined slab price immediately.',
      },
    ],
    showPricingTable: true,
    showCalculator: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'for-shops',
    title: 'PrintKarr for Xerox & Print Shops — Walk-in QR Order Queue',
    description: 'Eliminate WhatsApp chaos at your print counter. Customers scan your shop QR, upload PDFs, pick print settings, and send clean print jobs to your desk.',
    heading: 'End WhatsApp chaos at your print counter.',
    lead: 'Give walk-in customers a single QR code at your desk (/s/your-shop). They upload files and pick B&W/colour themselves — no sharing your phone number.',
    eyebrow: 'For print shops',
    highlights: [
      'Dedicated shop link & counter QR (/s/your-shop)',
      'Clean partner dashboard (/partner) with exact print specs',
      'Works with your existing Windows printer via PrintKarr desk agent',
      'Zero commission eaten on your own walk-in counter jobs',
    ],
    sections: [
      {
        title: 'Already a PrintKarr partner shop?',
        body: 'Sign in directly at the Partner Shop Portal (/partner) to view incoming counter orders and download ready files.',
      },
      {
        title: 'Onboard your Vapi or Daman print shop',
        body: 'Message us on WhatsApp with your shop name and locality to get your custom QR standee and shop slug activated.',
      },
    ],
    ctaLabel: 'Open Partner Portal',
    ctaHref: '/partner',
    localized: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions — PrintKarr Vapi & Daman',
    description: 'Answers about PrintKarr print rates, file privacy & auto-delete, password-protected PDFs, binding options, delivery areas, and payment safety.',
    heading: 'Questions people actually ask.',
    lead: 'Straight answers on pricing, privacy, file formats, delivery, and reprints.',
    eyebrow: 'FAQ',
    highlights: [
      'Supported formats: PDF, JPG, PNG up to 20 MB per file',
      'Private storage with automatic deletion after printing',
      'Free reprint or refund if any print has a smudge or defect',
    ],
    sections: [
      {
        title: 'How are print rates calculated?',
        body: 'Rates follow one transparent slab table: 1–49 sides ₹3 B&W / ₹6 colour, dropping at 50+, 100+, 200+, and 500+ sides. Mixed colour PDFs charge colour only on the pages you select.',
      },
      {
        title: 'What if my PDF has a password?',
        body: 'Password-protected PDFs (such as bank statements or e-Aadhaar) are detected immediately on upload so you can remove the password first instead of getting a failed print later.',
      },
      {
        title: 'Are my uploaded documents safe?',
        body: 'Yes. Files are stored in private cloud storage, accessed only to print your order, and deleted automatically after completion.',
      },
      {
        title: 'What if money is deducted on UPI but the order screen closed?',
        body: 'Razorpay webhooks automatically reconcile captured payments against your order on the server. If anything looks stuck, call or WhatsApp +91 90167 03180 with your phone number.',
      },
    ],
    localized: true,
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    slug: 'about',
    title: 'About PrintKarr — Local Print Desk in Chala, Vapi',
    description: 'PrintKarr is a solo-founder print and doorstep-delivery startup based in Chala, Vapi serving students, homes, and offices across Vapi and Daman.',
    heading: 'A local print desk built for Vapi & Daman.',
    lead: 'Started in Chala, Vapi so students and busy offices never have to hunt for an open xerox shop or guess their print bill.',
    eyebrow: 'About PrintKarr',
    highlights: [
      'Operated locally from Sarjan Residency, near Saga Casa, Chala, Vapi 396191',
      'Every order printed, inspected, and packed in-house',
      'Direct founder support on phone and WhatsApp: +91 90167 03180',
    ],
    sections: [
      {
        title: 'Why we built two separate experiences',
        body: 'This website explains how we work, shows every rate openly, and links every policy clearly. When you are ready to print, our lightweight ordering app and Android APK handle uploads, mixed-page selection, and live tracking cleanly.',
      },
    ],
    localized: true,
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    slug: 'contact',
    title: 'Contact PrintKarr — Chala, Vapi Desk, Phone & WhatsApp',
    description: 'Reach PrintKarr in Chala, Vapi via WhatsApp, phone (+91 90167 03180), or visit our pickup desk at Sarjan Residency near Saga Casa.',
    heading: 'Talk to the Chala print desk directly.',
    lead: 'No automated ticket maze. Call or WhatsApp us between 8:00 AM and 10:00 PM for order help, bulk prints, or shop partnerships.',
    eyebrow: 'Contact',
    highlights: [
      'Phone & WhatsApp: +91 90167 03180',
      'Email: printkarrvapi@gmail.com',
      'Pickup desk: Sarjan Residency, near Saga Casa, Chala, Vapi 396191',
      'Hours: 8:00 AM – 10:00 PM',
    ],
    sections: [
      {
        title: 'Self-pickup directions',
        body: 'Select Chala Hub Self-Pickup (₹0 delivery fee) in the app and pick up your order directly from Sarjan Residency, near Saga Casa, Chala, Vapi once status updates to Ready.',
      },
    ],
    ctaLabel: 'Chat on WhatsApp',
    ctaHref: `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent('Hi PrintKarr, I have a question about printing.')}`,
    localized: true,
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    slug: 'refer-and-earn',
    title: 'Share PrintKarr with Classmates & Friends',
    description: 'Tell your hostel or college group about PrintKarr doorstep printing in Vapi and Daman.',
    heading: 'Share PrintKarr with your batch.',
    lead: 'When your hostel or project group orders together, everyone unlocks lower bulk slabs automatically.',
    eyebrow: 'Share',
    highlights: [
      'Combine assignments in one cart to drop B&W rates to ₹1.50 or ₹1.20/side',
      'One delivery to your hostel gate or society reception',
    ],
    sections: [
      {
        title: 'Group orders save the most',
        body: 'Upload multiple PDFs in one order inside the app — PrintKarr totals every printed side automatically to unlock lower bulk slabs.',
      },
    ],
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    slug: 'privacy',
    title: 'Privacy & Automatic File Deletion Policy — PrintKarr',
    description: 'How PrintKarr protects uploaded PDFs and photos in private storage and deletes files automatically after printing.',
    heading: 'Privacy & file auto-deletion.',
    lead: 'Your documents belong to you. Uploaded PDFs and photos are kept in private storage solely to fulfill your print order.',
    eyebrow: 'Policy',
    highlights: [
      'Private bucket storage — uploaded files are never given public URLs',
      'Accessed only by authorized print-desk fulfillment',
      'Automatic deletion after order printing & completion',
      'Phone number used solely for OTP verification and delivery updates',
    ],
    sections: [
      {
        title: 'What we collect',
        body: 'We collect only the name, phone number, delivery address (when delivery is selected), and files needed to print and deliver your order.',
      },
      {
        title: 'Immediate deletion request',
        body: 'Need a sensitive document purged immediately after handover? Message your Order ID to +91 90167 03180 or printkarrvapi@gmail.com.',
      },
    ],
    priority: '0.4',
    changefreq: 'yearly',
  },
  {
    slug: 'terms',
    title: 'Terms of Service — PrintKarr',
    description: 'Terms governing document printing, copyright responsibility, server-calculated pricing, and delivery at PrintKarr.',
    heading: 'Terms of service.',
    lead: 'Clear, plain-language terms for using printkarr.in and the PrintKarr ordering app.',
    eyebrow: 'Policy',
    highlights: [
      'You confirm you have the right to print the files you upload',
      'Final prices and discounts are verified on the server before payment',
      'Illegal, forged, or restricted government-security documents are not printed',
    ],
    sections: [
      {
        title: 'Copyright & content responsibility',
        body: 'Users confirm during upload that they hold permission to print their files (personal notes, self-authored reports, or licensed material).',
      },
      {
        title: 'Server-verified pricing & payments',
        body: 'All print totals and Razorpay payments are verified server-side. If a print job cannot be fulfilled due to a technical issue, a full refund is issued.',
      },
    ],
    priority: '0.4',
    changefreq: 'yearly',
  },
  {
    slug: 'refund-policy',
    title: 'Free Reprint & Refund Policy — PrintKarr',
    description: 'PrintKarr free reprint guarantee and refund policy for print defects, smudges, missing pages, or failed orders.',
    heading: 'Free reprint & refund guarantee.',
    lead: 'If a page is smudged, cut off by our printer, bound wrongly, or missing, we reprint it free or refund you.',
    eyebrow: 'Policy',
    highlights: [
      'Report any defect within 24 hours with a quick phone photo',
      'Free reprint dispatched on priority or full refund to original UPI/source',
      'Cancelled orders before printing starts receive a 100% refund',
    ],
    sections: [
      {
        title: 'How to claim a free reprint',
        body: 'Open Help inside the app or send a photo + Order ID on WhatsApp to +91 90167 03180. Note: typos or low-resolution blur present inside the source file uploaded by the customer are not printer defects.',
      },
    ],
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    slug: 'shipping-policy',
    title: 'Delivery Areas, Timings & Self-Pickup Policy — PrintKarr',
    description: 'Doorstep delivery areas across Vapi & Daman, operating hours (8:00 AM – 10:00 PM), and ₹0 Chala Hub self-pickup.',
    heading: 'Delivery areas, hours & pickup.',
    lead: 'We deliver across Vapi and Daman daily from 8:00 AM to 10:00 PM, or pick up at ₹0 from Chala.',
    eyebrow: 'Policy',
    highlights: [
      'Vapi zones: Chala, ROFEL, Namdha, Gunjan, Koparli Road, Station, Bazar, GIDC, Chanod, Dungra',
      'Daman zones: Nani Daman, Kachigam, Dunetha, Devka, Moti Daman',
      'Self-pickup desk: Sarjan Residency, near Saga Casa, Chala, Vapi 396191 (₹0)',
      'Exact delivery fee is always shown upfront in Cart from live server config before you pay',
    ],
    sections: [
      {
        title: 'Unserviceable addresses',
        body: 'If your location is outside our current Vapi & Daman rider radius, the app notifies you before payment so you can choose Chala Hub pickup or request your area on WhatsApp.',
      },
    ],
    priority: '0.5',
    changefreq: 'monthly',
  },
];

export const HOME_COPY: Record<
  Lang,
  {
    metaTitle: string;
    metaDesc: string;
    locationLine: string;
    heroH1: string;
    heroSub: string;
    primaryCta: string;
    secondaryCta: string;
    problemTitle: string;
    problems: Array<{ title: string; body: string }>;
    howTitle: string;
    howSub: string;
    steps: Array<{ num: string; title: string; body: string; img: string; alt: string }>;
    whatTitle: string;
    whatSub: string;
    priceTitle: string;
    priceSub: string;
    hubTitle: string;
    hubSub: string;
    promisesTitle: string;
    reviewsTitle: string;
    reviewsBody: string;
    reviewsCta: string;
    shopsTitle: string;
    shopsBody: string;
    faqTitle: string;
    closingTitle: string;
    closingSub: string;
  }
> = {
  hinglish: {
    metaTitle: 'Online Document Printing & Doorstep Delivery in Vapi & Daman',
    metaDesc: 'Submission kal hai? Print aaj ghar aayega. Upload PDF or photos, see exact per-page rates openly, and get clean prints & spiral binding delivered in Vapi & Daman.',
    locationLine: 'Chala, Vapi · Vapi & Daman doorstep delivery',
    heroH1: 'Submission kal hai? Print aaj ghar aayega.',
    heroSub: 'PDF ya photo bhejo, rate pehle dekho, aur crisp print ya spiral binding seedha ghar ya hostel par mangwao.',
    primaryCta: 'Upload & print',
    secondaryCta: 'How it works',
    problemTitle: 'Das page print karane mein ab bhi ek ghanta kyun lagta hai?',
    problems: [
      {
        title: 'Dukaan band, submission subah',
        body: 'Raat 8:30 baje ke baad xerox shutter band milta hai — jab sabse zyada print ki zaroorat hoti hai.',
      },
      {
        title: 'Lambi line aur public WhatsApp',
        body: 'Pehle 10 logon ke peeche khade raho, phir apna admit card ya resume kisi unknown shop PC par forward karo.',
      },
      {
        title: 'Print hone ke baad bill ka jhatka',
        body: 'Per-page rate aur spiral binding ka charge pehle koi nahi batata — counter par sidha bill milta hai.',
      },
    ],
    howTitle: 'Kaise kaam karta hai',
    howSub: 'App ke andar 4 seedhe steps — koi login nahi jab tak pay na karo.',
    steps: [
      {
        num: '01',
        title: 'PDF ya photo upload karo',
        body: 'Phone files, camera, ya gallery se ek ya multiple files (20 MB tak). Page count turant dikhta hai.',
        img: '/images/app-steps/step-1-upload.webp',
        alt: 'PrintKarr app upload screen showing PDF file selected with 4 pages counted',
      },
      {
        num: '02',
        title: 'B&W, colour ya mixed pages chuno',
        body: 'Sirf colour charts wale pages tap karo, spiral ya staple preview dekho, aur live rate samne dekho.',
        img: '/images/app-steps/step-2-settings.webp',
        alt: 'PrintKarr app print settings screen showing spiral binding preview and ₹42 live price',
      },
      {
        num: '03',
        title: 'Line-by-line bill dekh kar UPI se pay karo',
        body: 'Print, binding aur delivery alag-alag dikhta hai. Chala Hub pickup chuno toh delivery ₹0.',
        img: '/images/app-steps/step-3-cart.webp',
        alt: 'PrintKarr app cart screen showing address form, itemized bill, and free reprint trust strip',
      },
      {
        num: '04',
        title: 'Live track karo doorstep tak',
        body: 'Confirmed → Printing → Out for delivery → Delivered. Chala desk se flat pack hokar aata hai.',
        img: '/images/app-steps/step-4-track.webp',
        alt: 'PrintKarr app track order screen showing Order confirmed stamp and 4-step live status',
      },
    ],
    whatTitle: 'Hum kya print karte hain',
    whatSub: 'Har category ka alag guide aur real print specification.',
    priceTitle: 'Rate, khul kar.',
    priceSub: 'Jitne zyada sides, utna kam rate — server price sheet se seedha calculate hota hai.',
    hubTitle: 'Hamare Chala, Vapi desk ke andar',
    hubSub: 'Sarjan Residency, near Saga Casa, Chala, Vapi 396191 — koi hidden third-party broker nahi, yahi print aur check hota hai.',
    promisesTitle: 'Teen seedhe vaade',
    reviewsTitle: 'Real Google reviews',
    reviewsBody: 'Hum fake 5-star numbers ya invented quotes nahi dikhate. PrintKarr Chala, Vapi ke saare asli customer reviews seedha Google Maps par padho.',
    reviewsCta: 'Read all Google reviews →',
    shopsTitle: 'Print shops & GIDC businesses ke liye',
    shopsBody: 'Apni xerox shop par WhatsApp bheed khatam karni hai? Walk-in QR queue (/for-shops) lo. Office ya college bulk runs ke liye direct business rates dekho.',
    faqTitle: 'Aam sawaal',
    closingTitle: 'File ready hai? Abhi print lagao.',
    closingSub: 'Web app kholo ya WhatsApp par seedha Chala desk se baat karo.',
  },
  en: {
    metaTitle: 'Online Document Printing & Doorstep Delivery in Vapi & Daman',
    metaDesc: 'Submission kal hai? Print aaj ghar aayega. Upload PDFs or photos, check open slab rates, and get clean prints & spiral binding delivered across Vapi & Daman.',
    locationLine: 'Chala, Vapi · Vapi & Daman doorstep delivery',
    heroH1: 'Submission kal hai? Print aaj ghar aayega.',
    heroSub: 'Upload a PDF or photo, see every rupee upfront, and get crisp prints or spiral binding delivered to your door in Vapi and Daman.',
    primaryCta: 'Upload & print',
    secondaryCta: 'How it works',
    problemTitle: 'Why getting a 10-page print still costs an hour',
    problems: [
      {
        title: 'Closed shop before an 8 AM submission',
        body: 'Local xerox shutters come down right when assignments and admit cards are actually finalised.',
      },
      {
        title: 'Long queue & public shop WhatsApp',
        body: 'Waiting behind ten people only to forward your private PDF onto a crowded counter PC.',
      },
      {
        title: 'Unknown bill until after printing',
        body: 'Per-page colour rates and binding charges are rarely shown before the printer runs.',
      },
    ],
    howTitle: 'How it works',
    howSub: 'Four clear steps inside the PrintKarr app — no login needed to check prices.',
    steps: [
      {
        num: '01',
        title: 'Upload PDF, JPG, or PNG',
        body: 'Pick one or multiple files up to 20 MB each from phone storage, camera, or gallery.',
        img: '/images/app-steps/step-1-upload.webp',
        alt: 'PrintKarr app upload screen with a 4-page PDF selected',
      },
      {
        num: '02',
        title: 'Pick B&W, colour, or mixed pages',
        body: 'Tap only the colour pages, preview spiral or staple binding, and watch the live price update.',
        img: '/images/app-steps/step-2-settings.webp',
        alt: 'PrintKarr app settings screen with spiral binding preview and ₹42 total',
      },
      {
        num: '03',
        title: 'Check the itemized bill & pay via UPI',
        body: 'Print, binding, and delivery are listed separately. Chala Hub self-pickup is always ₹0.',
        img: '/images/app-steps/step-3-cart.webp',
        alt: 'PrintKarr app cart screen with address form, bill details, and reprint guarantee',
      },
      {
        num: '04',
        title: 'Track live to your doorstep',
        body: 'Confirmed → Printing → Out for delivery → Delivered, packed flat from our Chala desk.',
        img: '/images/app-steps/step-4-track.webp',
        alt: 'PrintKarr app live tracking screen showing Order confirmed stamp and 4 steps',
      },
    ],
    whatTitle: 'What we print',
    whatSub: 'Printed in-house at Chala, Vapi — tap any line for specs and local delivery details.',
    priceTitle: 'Price, openly.',
    priceSub: 'Automatic bulk slabs from one server price sheet. Calculate your exact print cost below.',
    hubTitle: 'Inside our Chala, Vapi hub',
    hubSub: 'Sarjan Residency, near Saga Casa, Chala, Vapi 396191 — real desk, real printers, real person checking every sheet.',
    promisesTitle: 'Three clear promises',
    reviewsTitle: 'Real Google reviews',
    reviewsBody: 'We never invent star counts or testimonial quotes. Read verified customer reviews for PrintKarr Chala, Vapi directly on Google Maps.',
    reviewsCta: 'Read all Google reviews →',
    shopsTitle: 'For print shops & businesses',
    shopsBody: 'Run a print shop in Vapi or Daman? Replace WhatsApp chaos with a walk-in QR queue. Need GIDC office or college bulk runs? Check volume slabs.',
    faqTitle: 'Common questions',
    closingTitle: 'File ready? Send it to the desk.',
    closingSub: 'Open the ordering app or message our Chala desk directly on WhatsApp.',
  },
  gu: {
    metaTitle: 'વાપી અને દમણમાં ઓનલાઈન પ્રિન્ટિંગ અને હોમ ડિલિવરી',
    metaDesc: 'સબમિશન કાલે છે? પ્રિન્ટ આજે ઘરે આવશે. PDF અપલોડ કરો, પહેલેથી રેટ જુઓ અને વાપી-દમણમાં ક્લીન પ્રિન્ટ તથા સ્પાયરલ બાઈન્ડિંગ મેળવો.',
    locationLine: 'ચાલા, વાપી · વાપી અને દમણ ડોરસ્ટેપ ડિલિવરી',
    heroH1: 'સબમિશન કાલે છે? પ્રિન્ટ આજે ઘરે આવશે.',
    heroSub: 'PDF કે ફોટો અપલોડ કરો, પૂરું બિલ પહેલેથી જુઓ અને ચાલા, વાપી ડેસ્કથી ઘરે કે હોસ્ટેલ પર પ્રિન્ટ મેળવો.',
    primaryCta: 'અપલોડ અને પ્રિન્ટ',
    secondaryCta: 'કેવી રીતે કામ કરે છે',
    problemTitle: '૧૦ પેજ પ્રિન્ટ કરાવવામાં હજુ એક કલાક કેમ બગડે છે?',
    problems: [
      {
        title: 'દુકાન બંધ, સબમિશન સવારે',
        body: 'રાત્રે ૮:૩૦ પછી ઝેરોક્ષ દુકાન બંધ હોય છે — ત્યારે જ અસાઈનમેન્ટ અને એડમિટ કાર્ડ તૈયાર થાય છે.',
      },
      {
        title: 'લાંબી લાઈન અને પબ્લિક WhatsApp',
        body: 'દુકાનની લાઈનમાં ઊભા રહો અને પ્રાઈવેટ PDF કોઈ અજાણ્યા કમ્પ્યુટર પર મોકલો.',
      },
      {
        title: 'પ્રિન્ટ થયા પછી બિલનો ઝટકો',
        body: 'પેજ દીઠ ભાવ અને બાઈન્ડિંગ ચાર્જ પ્રિન્ટ પહેલાં સ્પષ્ટ નથી જણાવવામાં આવતો.',
      },
    ],
    howTitle: 'કેવી રીતે કામ કરે છે',
    howSub: 'PrintKarr એપમાં ૪ સરળ સ્ટેપ્સ — ભાવ જોવા માટે લોગિન જરૂરી નથી.',
    steps: [
      {
        num: '01',
        title: 'PDF અથવા ફોટો અપલોડ કરો',
        body: 'ફોન, કેમેરા કે ગેલેરીમાંથી ૨૦ MB સુધીની ફાઈલ અપલોડ કરો. પેજની સંખ્યા તરત ગણાશે.',
        img: '/images/app-steps/step-1-upload.webp',
        alt: 'PrintKarr app upload screen',
      },
      {
        num: '02',
        title: 'B&W, કલર કે મિક્સ્ડ પેજ પસંદ કરો',
        body: 'ફક્ત કલર પેજ પર ટેપ કરો, સ્પાયરલ કે સ્ટેપલ પ્રિવ્યુ જુઓ અને લાઈવ ભાવ જુઓ.',
        img: '/images/app-steps/step-2-settings.webp',
        alt: 'PrintKarr app print settings screen',
      },
      {
        num: '03',
        title: 'સ્પષ્ટ બિલ જોઈને UPI થી પે કરો',
        body: 'પ્રિન્ટ, બાઈન્ડિંગ અને ડિલિવરી અલગ દેખાશે. ચાલા હબ પિકઅપ હંમેશા ₹0.',
        img: '/images/app-steps/step-3-cart.webp',
        alt: 'PrintKarr app cart screen',
      },
      {
        num: '04',
        title: 'ઘરે પહોંચે ત્યાં સુધી લાઈવ ટ્રેક કરો',
        body: 'Confirmed → Printing → Out for delivery → Delivered.',
        img: '/images/app-steps/step-4-track.webp',
        alt: 'PrintKarr app order tracking screen',
      },
    ],
    whatTitle: 'અમે શું પ્રિન્ટ કરીએ છીએ',
    whatSub: 'ચાલા, વાપીમાં ઇન-હાઉસ પ્રિન્ટિંગ — વિગતો માટે કોઈપણ સેવા પર ટેપ કરો.',
    priceTitle: 'ભાવ, એકદમ સ્પષ્ટ.',
    priceSub: 'વધુ પેજ પર ઓટોમેટિક બલ્ક સ્લેબ લાગુ પડે છે. નીચે તમારો ચોક્કસ ખર્ચ ગણો.',
    hubTitle: 'અમારા ચાલા, વાપી હબની અંદર',
    hubSub: 'Sarjan Residency, near Saga Casa, Chala, Vapi 396191 — અહીં જ પ્રિન્ટ અને ક્વોલિટી ચેક થાય છે.',
    promisesTitle: 'અમારા ત્રણ સ્પષ્ટ વચનો',
    reviewsTitle: 'અસલી Google રિવ્યુઝ',
    reviewsBody: 'અમે ખોટા રેટિંગ કે બનાવેલા રિવ્યુ નથી બતાવતા. PrintKarr ચાલા, વાપીના તમામ અસલી ગ્રાહક રિવ્યુ સીધા Google Maps પર વાંચો.',
    reviewsCta: 'Google રિવ્યુઝ વાંચો →',
    shopsTitle: 'પ્રિન્ટ શોપ અને બિઝનેસ માટે',
    shopsBody: 'તમારી ઝેરોક્ષ દુકાન માટે વોક-ઈન QR ક્યુ (/for-shops) લો અથવા GIDC ઓફિસ બલ્ક પ્રિન્ટિંગ માટે સ્લેબ જુઓ.',
    faqTitle: 'સામાન્ય પ્રશ્નો',
    closingTitle: 'ફાઈલ તૈયાર છે? હમણાં પ્રિન્ટ કરો.',
    closingSub: 'ઓર્ડરિંગ એપ ખોલો અથવા WhatsApp પર સીધી ચાલા ડેસ્ક સાથે વાત કરો.',
  },
};

export function getPageBySlug(slug: string): SeoPageDef | undefined {
  return SEO_PAGES.find((p) => p.slug === slug);
}

export function prefixForLang(lang: Lang): string {
  if (lang === 'gu') return '/gu';
  if (lang === 'hinglish') return '/hinglish';
  return '';
}
