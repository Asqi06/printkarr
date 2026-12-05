import type { Lang } from './index';

export interface InnerPagesCopy {
  prices: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    cards: Array<{ tag: string; note: string; title: string; price: string; suffix: string; sub: string }>;
    finishesLabel: string;
    finishes: string[];
    notes: Array<{ title: string; body: string }>;
  };
  howItWorks: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    pills: string[];
  };
  vapi: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    tocTitle: string;
    otherCityPrompt: string;
    otherCityLink: string;
    sections: Array<{ id: string; label: string; title: string; body: string }>;
  };
  daman: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    tocTitle: string;
    otherCityPrompt: string;
    otherCityLink: string;
    sections: Array<{ id: string; label: string; title: string; body: string }>;
  };
  admitCard: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    specs: Array<{ label: string; value: string; sub: string }>;
    checklistTitle: string;
    checklist: Array<{ step: string; body: string }>;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
    sharePrompt: string;
    shareCta: string;
    shareMessage: string;
  };
  customPrinting: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    services: Array<{ badge: string; title: string; desc: string; ctaLabel: string; href: string }>;
    areasTitle: string;
    areasBody: string;
  };
  faqPage: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    groups: Array<{ category: string; items: Array<{ q: string; a: string }> }>;
  };
  about: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    quote: string;
    quoteAuthor: string;
    paragraphs: string[];
    missionLabel: string;
    missionTitle: string;
    missionBody: string;
    visionLabel: string;
    visionTitle: string;
    visionBody: string;
  };
  contact: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    phoneTitle: string;
    phoneHours: string;
    emailTitle: string;
    addressTitle: string;
    grievanceTitle: string;
    formTitle: string;
    formSubtitle: string;
    topicLabel: string;
    topicPlaceholder: string;
    topics: string[];
    nameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    messageLabel: string;
    messagePlaceholder: string;
    privacyNote: string;
    submitCta: string;
  };
  order: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    stepLabel: string;
    steps: [string, string, string];
    h1: string;
    subtitle: string;
    dropTitle: string;
    dropSub: string;
    dropHint: string;
    gstCheckbox: string;
    termsPrefix: string;
    termsAnd: string;
    termsSuffix: string;
    marketingCheckbox: string;
    rateSummary: string;
    submitCta: string;
    mobileCta: string;
    bulkTip: string;
  };
  track: {
    metaTitle: string;
    metaDesc: string;
    breadcrumb: string;
    eyebrow: string;
    h1: string;
    subtitle: string;
    placeholder: string;
    submitCta: string;
    emptyHint: string;
  };
}

export const INNER_COPY: Record<Lang, InnerPagesCopy> = {
  en: {
    prices: {
      metaTitle: 'Xerox & Print Rates: B&W ₹1.50–₹3, Colour ₹3.20–₹6/Side | PrintKarr',
      metaDesc: 'Check exact B&W (₹1.50–₹3/side) and colour xerox price per page (₹3.20–₹6/side) in Vapi & Daman. Student rate ₹2/side, zero daytime surge, 15-45 min 24x7 delivery.',
      breadcrumb: 'Printing prices',
      eyebrow: 'Vapi & Daman · Clear rates',
      h1: 'Print and xerox prices in Vapi and Daman.',
      subtitle: 'Pay less than regular market rates. Prices drop automatically when your total printed sides reach 50, 100, 200, or 500+.',
      cards: [
        { tag: 'Everyday', note: 'Drops to ₹1.50/side', title: 'Black & white A4', price: '₹3', suffix: '/ side', sub: 'All taxes included · 500+ sides: ₹1.50/side' },
        { tag: 'Full colour', note: 'Drops to ₹3.20/side', title: 'Colour A4', price: '₹6', suffix: '/ side', sub: 'All taxes included · 500+ sides: ₹3.20/side' },
        { tag: 'College students', note: '33% below base', title: 'Student B&W A4', price: '₹2.00', suffix: '/ side', sub: 'All taxes included · Colour from ₹4.50/side' },
      ],
      finishesLabel: 'Paper and binding options:',
      finishes: ['75 GSM Copy (Free)', '100 GSM Bond (+₹0.50/side)', 'Loose sheets', 'Corner staple (+₹5)', 'Spiral (+₹30)', 'Wiro (+₹45)', 'Hardcover (+₹120)'],
      notes: [
        { title: 'Pages vs printed sides', body: 'A double-sided sheet has two printed sides. Ten pages printed in 2 copies equals 20 printed sides, which count together toward bulk savings.' },
        { title: 'Mix B&W and colour in one PDF', body: 'Keep text pages in B&W (₹3/side) and mark only diagrams or photos as colour (₹6/side) inside the same upload.' },
        { title: 'Delivery fees & free Chala pickup', body: 'Self-pickup from Sarjan Residency, Chala is ₹0. Delivery starts at ₹20 (up to 2 km) plus ₹6/km beyond. Late night (11:30 PM to 6 AM IST) adds a flat ₹30 night-rider fee, with no daytime surge charge.' },
        { title: 'Wallet & GST invoices', body: 'Pay via UPI, cards, netbanking, wallet, or Cash on Delivery. Add your GSTIN during upload for a GST tax invoice.' },
      ],
    },
    howItWorks: {
      metaTitle: 'How Online Printing & 24x7 Delivery Works | PrintKarr Vapi & Daman',
      metaDesc: 'Upload a PDF or photo anytime and get doorstep delivery in 15-45 mins (24x7, midnight or morning) across Vapi & Daman at less than market rates.',
      breadcrumb: 'How it works',
      eyebrow: 'Delivered 24x7 in 15-45 mins',
      h1: 'How 24x7 online printing works in Vapi and Daman.',
      subtitle: 'Upload a PDF or photo anytime, midnight or morning. See your exact bill upfront and get 15-45 minute doorstep delivery.',
      pills: ['Delivered 24x7 in 15-45 mins', 'Exact bill before payment', 'Free pickup in Chala', 'PDF, JPG, PNG up to 20 MB'],
    },
    vapi: {
      metaTitle: 'Xerox & PDF Print Shop in Vapi (Open 24x7, ₹1.50/Side) | PrintKarr',
      metaDesc: 'Need a xerox or PDF printing shop open now in Vapi (Chala, Gunjan, GIDC Phases 1-4, ROFEL, Chanod)? B&W from ₹1.50/side, 15-45 min delivery day or night.',
      breadcrumb: 'Printing in Vapi',
      eyebrow: 'Vapi, Gujarat 396191 · 24x7 delivery in 15-45 mins',
      h1: '24x7 online xerox and printing in Vapi.',
      subtitle: 'Skip the crowded xerox shop and shutter timings. Upload anytime (even midnight or 6 AM) and get crisp prints delivered in 15-45 mins across Vapi GIDC, Gunjan, Chala, Chanod, and ROFEL.',
      primaryCta: 'Upload PDF & order',
      secondaryCta: 'See full price list',
      tocTitle: 'On this page',
      otherCityPrompt: 'Need delivery in Daman?',
      otherCityLink: 'See Daman delivery guide',
      sections: [
        { id: 'what-can-you-print', label: 'What can you print', title: 'What can you print in Vapi?', body: 'Order laser B&W and colour A4 prints 24/7 for college assignments, ROFEL & GIDC Degree projects, admit cards, resumes, and office or factory documents across Vapi GIDC (Phases 1-4), Chala, Gunjan, Chanod, Dungra, and Salvav.' },
        { id: 'delivery-areas-and-timing', label: '24x7 15-45 min delivery', title: '24x7 15-45 minute delivery & free Chala pickup', body: 'Print and get delivery 24x7, midnight or early morning, in 15 to 45 minutes across Vapi. Delivery starts at ₹20 (up to 2 km from Sarjan Residency, Chala) + ₹6/km beyond (flat ₹30 night-rider fee 11:30 PM-6 AM), or ₹0 for Chala self-pickup.' },
        { id: 'how-much-does-printing-cost', label: 'Rates & savings', title: 'Lower rates than regular market shops', body: 'B&W starts at ₹3/side and drops automatically to ₹1.50/side on 500+ sides. Colour starts at ₹6/side and drops to ₹3.20/side. Student B&W starts at ₹2.00/side.' },
        { id: 'how-do-i-order', label: 'How to order', title: 'Order in 2 minutes from your phone', body: 'Upload your PDF, JPG, or PNG on /order, choose B&W or colour pages and binding, check your exact Vapi delivery total, and pay via UPI, card, wallet, or Cash on Delivery.' },
      ],
    },
    daman: {
      metaTitle: 'Xerox & Print Shop in Daman (Open 24x7, ₹1.50/Side Delivery)',
      metaDesc: 'Online xerox & PDF printing in Nani Daman (396210) & Moti Daman (396220) delivered 24x7 in 15-45 mins. B&W ₹1.50/side, Colour ₹3.20/side.',
      breadcrumb: 'Printing in Daman',
      eyebrow: 'Nani & Moti Daman · 396210 & 396220',
      h1: 'Online xerox and printing in Daman.',
      subtitle: 'Upload your PDF or photo from anywhere in Daman, day or night. Get crisp B&W and colour printouts delivered to Nani Daman, Moti Daman, Devka, Kadaiya, and Somnath.',
      primaryCta: 'Upload PDF & order',
      secondaryCta: 'See full price list',
      tocTitle: 'On this page',
      otherCityPrompt: 'Ordering inside Vapi?',
      otherCityLink: 'See Vapi delivery guide',
      sections: [
        { id: 'daman-coverage', label: 'Daman coverage', title: 'Where we deliver in Daman', body: 'We deliver to Nani Daman (Tin Batti, Dilip Nagar, Seaface, Kathiria), Moti Daman (Fort area, Secretariat, Govt College), Devka, Kadaiya, Kachigam, and Dabhel.' },
        { id: 'daman-pricing', label: 'Rates & delivery fee', title: 'Print rates and Daman delivery charge', body: 'B&W starts at ₹3/side (down to ₹1.50/side in bulk) and colour starts at ₹6/side (down to ₹3.20/side). Delivery from our Chala hub is quoted transparently by distance in checkout before you pay.' },
        { id: 'order-anytime', label: '24x7 (15-45 min delivery)', title: '24x7 printing & delivery, even midnight or early morning', body: 'PrintKarr prints and delivers 24x7 in 15 to 45 minutes, whether it is 2 AM or 6 AM. Night deliveries between 11:30 PM and 6:00 AM add a flat ₹30 fee shown before you pay.' },
        { id: 'after-delivery', label: 'Free reprint promise', title: 'Checked quality and free reprint guarantee', body: 'Always preview your pages before paying. If any delivered print has missing pages, smudges, or wrong binding, report it within 48 hours for a free reprint or refund.' },
      ],
    },
    admitCard: {
      metaTitle: 'How to Print Admit Card: A4 Paper Size & ₹3 24x7 Delivery',
      metaDesc: 'Official admit card paper size is A4 (210×297 mm) at 100% scale. Print 1-page CAT, UGC NET, IGNOU, NEET or board hall ticket from ₹3 in Vapi & Daman (24x7 delivery).',
      breadcrumb: 'Admit card printing',
      eyebrow: 'Exam hall tickets · Zero minimum order',
      h1: 'Admit card printing online in Vapi and Daman.',
      subtitle: 'Need an urgent 1-page or 2-page hall ticket printout without searching for an open xerox shop? Upload your official PDF anytime and get crisp A4 delivery.',
      primaryCta: 'Upload admit card PDF',
      secondaryCta: 'See print rates',
      specs: [
        { label: 'Paper size', value: 'A4 (210 × 297 mm)', sub: '100% scale, crisp QR & barcode' },
        { label: 'Ink choice', value: 'Colour ₹6 · B&W ₹3', sub: 'Print page 1 colour + rules in B&W' },
        { label: 'No minimum', value: 'Even 1 page', sub: '75 GSM copy or 100 GSM bond' },
      ],
      checklistTitle: 'Exam-day checklist',
      checklist: [
        { step: '01. Use the official PDF', body: 'Upload the original downloaded PDF rather than a phone screenshot so barcodes and photos print sharply.' },
        { step: '02. Mix colour + B&W', body: 'Print page 1 with your photo in colour (₹6) and keep instruction pages in B&W (₹3) in the same order.' },
        { step: '03. Order 2 copies', body: 'Printing a spare backup copy costs just ₹3 to ₹6 extra and keeps you safe if a page creases.' },
        { step: '04. Share with exam friends', body: 'Printing with hostel roommates? Combine 50+ pages together to drop rates immediately.' },
      ],
      faqTitle: 'Admit card questions',
      faqs: [
        { q: 'What paper size do Indian exams require?', a: 'Standard A4 (210 × 297 mm) portrait at 100% scale so QR codes, barcodes, and candidate photos stay clear.' },
        { q: 'Can I print just 1 page?', a: 'Yes. We have zero minimum order. Even a single-page admit card can be delivered or picked up for ₹0 at our Chala hub.' },
        { q: 'Should I choose colour or B&W?', a: 'Check your exam instructions. Most students print page 1 in colour (₹6) and instruction pages in B&W (₹3) using our mixed-page option.' },
      ],
      sharePrompt: 'Know friends appearing for the same exam? Share this page on WhatsApp.',
      shareCta: 'Share with batchmates on WhatsApp',
      shareMessage: 'Print your exam admit card online in Vapi & Daman (even 1 page, no minimum order): https://printkarr.in/admit-card-printing',
    },
    customPrinting: {
      metaTitle: 'Visiting Cards, Stickers, Posters & Name Plates in Vapi | PrintKarr',
      metaDesc: 'Order A4 PDF prints online 24x7 or request custom quotes for visiting cards, vinyl/cutout stickers, name plates, bill books, posters, and staff ID cards in Vapi & Daman.',
      breadcrumb: 'Custom printing',
      eyebrow: 'Vapi GIDC · Chala · Gunjan · Daman',
      h1: 'Custom printing in Vapi and Daman.',
      subtitle: 'Order everyday A4 printouts online 24x7, or get fast local quotes for visiting cards, vinyl stickers, name plates, invitation cards, posters, bill books, and staff ID cards.',
      primaryCta: 'Instant A4 PDF upload',
      secondaryCta: 'Request custom quote',
      services: [
        { badge: 'Instant 24x7 online', title: 'Laser B&W & colour documents', desc: 'B&W from ₹1.50/side and colour from ₹3.20/side with automatic bulk discounts and spiral, wiro, or hardcover binding in 15-45 mins.', ctaLabel: 'Upload PDF now', href: '/order' },
        { badge: 'Custom quote', title: 'Visiting & invitation cards', desc: 'Thick 300 GSM matte or gloss business visiting cards and wedding/event invitation cards for shops, clinics, and homes.', ctaLabel: 'Request card quote', href: '/contact' },
        { badge: 'Custom quote', title: 'Vinyl stickers, labels & cutouts', desc: 'Product packaging stickers, car & shop vinyl decals, and custom plotter-cutout sticker sheets for Vapi businesses.', ctaLabel: 'Ask for sticker rates', href: '/contact' },
        { badge: 'Custom quote', title: 'Posters, flyers & name plates', desc: 'Full-colour A2/A3 posters, flyers, and custom office/door name plates printed to order across Vapi & Daman.', ctaLabel: 'Request poster or plate quote', href: '/contact' },
        { badge: 'Custom quote', title: 'Office envelopes & bill books', desc: 'Branded office envelopes, GST bill books, letterheads, and training manuals for Vapi GIDC & Sarigam factories.', ctaLabel: 'Ask for office rates', href: '/contact' },
        { badge: 'Custom quote', title: 'Staff & student ID cards', desc: 'Glossy PVC ID cards with printed lanyards for factories, schools, clinics, and college events.', ctaLabel: 'Request ID card quote', href: '/contact' },
      ],
      areasTitle: 'Local delivery across Vapi & Daman',
      areasBody: 'Serving Vapi GIDC (396195), Vapi Station & Town (396191), Chala (396145), Gunjan, Chanod, Dungra, Nani Daman (396210), Moti Daman (396220), and Sarigam.',
    },
    faqPage: {
      metaTitle: 'Frequently Asked Questions | PrintKarr Vapi & Daman',
      metaDesc: 'Clear answers on printing rates, bulk discounts, Vapi & Daman delivery charges, free pickup, GST invoices, and reprint refunds.',
      breadcrumb: 'FAQ',
      eyebrow: 'Help centre',
      h1: 'Frequently asked questions.',
      subtitle: 'Simple answers about prices, paper quality, Vapi & Daman delivery, GST bills, and reprints.',
      groups: [
        {
          category: 'Prices & bulk discounts',
          items: [
            { q: 'How are PrintKarr rates lower than local market shops?', a: 'Base rates are ₹3/side for B&W and ₹6/side for colour, and automatic bulk tiers cut prices down to ₹1.50/side (B&W) and ₹3.20/side (colour) at 500+ sides. Students get ₹2.00/side B&W. Plus you can mix B&W and colour pages in one PDF.' },
            { q: 'Can I mix B&W and colour pages in a single PDF?', a: 'Yes. Upload one file and mark only the specific pages that need colour. All sides still count together toward bulk discounts.' },
          ],
        },
        {
          category: 'Ordering & delivery',
          items: [
            { q: 'Do you really deliver 24x7 in 15-45 mins, even late at night or early morning?', a: 'Yes. We print and deliver 24x7 across Vapi & Daman in 15 to 45 minutes, midnight or morning. Late-night deliveries (11:30 PM to 6 AM) add a flat ₹30 night-rider fee shown clearly before payment.' },
            { q: 'Where do you deliver and how much is delivery?', a: 'We deliver across Vapi and Daman. Delivery from Sarjan Residency, Chala starts at ₹20 (up to 2 km) + ₹6/km beyond. Free self-pickup (₹0) is available at our Chala hub.' },
          ],
        },
        {
          category: 'Payments, GST & reprints',
          items: [
            { q: 'Can I get a GST tax invoice for my company?', a: 'Yes. Tick the optional GST Input Tax Credit box during upload and enter your Company Name and 15-digit GSTIN.' },
            { q: 'What if something prints wrong?', a: 'Orders cancelled before printing starts get a 100% refund. If a delivered order has missing pages, smudges, or wrong binding, report it within 48 hours for a free reprint or full refund.' },
          ],
        },
      ],
    },
    about: {
      metaTitle: 'About PrintKarr | 24x7 15-45 Min Print Delivery in Vapi & Daman',
      metaDesc: 'Started in Vapi, Gujarat so students, offices, and families get 24x7 15-45 min print delivery at less than market rates, midnight or morning.',
      breadcrumb: 'About',
      eyebrow: 'Our story',
      h1: 'Printing without closing hours or shop queues.',
      subtitle: 'We started PrintKarr in Vapi, Gujarat so an urgent assignment, admit card, or office file reaches you in 15-45 minutes, 24x7, even at midnight or 6 AM.',
      quote: '“If groceries can reach us in minutes, why is printing still stuck behind a shutter at 9 pm? PrintKarr is our answer.”',
      quoteAuthor: 'Anirudh Verma, Founder',
      paragraphs: [
        'PrintKarr lets anyone in Vapi and Daman upload a PDF or photo 24x7 from their phone or laptop, check exact per-side rates before paying, and get clean prints delivered in 15-45 minutes, midnight or morning.',
        'Operated by PrintKarr Technologies Private Limited from our Chala, Vapi hub (Sarjan Residency, near Saga Casa), we handle both single-page admit cards and multi-hundred-page bound reports.',
        'You never need a phone call or WhatsApp chat to check prices, though our team is always reachable at +91 90167 03180 or team@printkarr.in for urgent help.',
      ],
      missionLabel: 'Mission',
      missionTitle: 'Lower rates, 24x7 15-45 min delivery',
      missionBody: 'Give students, families, and Vapi GIDC offices reliable printing at less than local market rates without leaving home or office.',
      visionLabel: 'Focus',
      visionTitle: 'Built for Vapi & Daman',
      visionBody: 'Grow as the trusted everyday print service for colleges, coaching centres, homes, and industrial units across Vapi and Daman.',
    },
    contact: {
      metaTitle: 'Contact PrintKarr | Support & Custom Print Quotes in Vapi & Daman',
      metaDesc: 'Call, WhatsApp, or send an enquiry to PrintKarr Vapi & Daman for order support, college batches, or custom bulk printing quotes.',
      breadcrumb: 'Contact',
      eyebrow: 'Print desk support',
      h1: 'Talk to a real person when you need help.',
      subtitle: 'Ask about an active order, college campus delivery, or a custom bulk quote before paying.',
      phoneTitle: 'Phone & WhatsApp',
      phoneHours: 'Online orders run 24/7; phone support 9 AM to 9 PM IST.',
      emailTitle: 'Email',
      addressTitle: 'Hub & service area',
      grievanceTitle: 'Grievance Officer (India E-Commerce Rules)',
      formTitle: 'Send us a message',
      formSubtitle: 'We reply on the phone number or email you enter below.',
      topicLabel: 'Topic',
      topicPlaceholder: 'Choose how we can help',
      topics: ['Help with my print order', 'School or college delivery', 'Need a custom bulk quote', 'Home or office delivery', 'General question'],
      nameLabel: 'Name',
      phoneLabel: 'Phone',
      emailLabel: 'Email',
      messageLabel: 'Message',
      messagePlaceholder: 'Share your order ID, area, or print details',
      privacyNote: 'We only use these details to reply to your message.',
      submitCta: 'Send message',
    },
    order: {
      metaTitle: 'Upload & Print Online | PrintKarr Vapi & Daman',
      metaDesc: 'Upload PDF, JPG, or PNG up to 20 MB. Choose B&W or colour pages, paper, binding, and delivery slot. Exact total shown before paying.',
      breadcrumb: 'Upload & print',
      stepLabel: 'Step 01 of 03',
      steps: ['Upload file', 'Options & pay', 'Confirmed'],
      h1: 'Upload your file to see your exact price.',
      subtitle: 'PDF, JPG, or PNG up to 20 MB. No sign-in required. You will review the complete bill before paying.',
      dropTitle: 'Choose or drop your file here',
      dropSub: 'Click here to select from your phone or computer',
      dropHint: 'PDF, JPG, PNG · Max 20 MB',
      gstCheckbox: 'Need a GST tax invoice (B2B Input Tax Credit, optional)',
      termsPrefix: 'I am 18+ (or have parent permission) and accept the',
      termsAnd: 'and',
      termsSuffix: '.',
      marketingCheckbox: 'Send me PrintKarr bulk discount updates on WhatsApp or email (optional).',
      rateSummary: '24x7 delivery in 15-45 mins · B&W from ₹1.50/side · Colour from ₹3.20/side',
      submitCta: 'Next: Choose print options',
      mobileCta: 'Next step',
      bulkTip: 'Tip: Printing 50+ pages or 2 copies drops B&W automatically from ₹3.00 to ₹2.50/side.',
    },
    track: {
      metaTitle: 'Track Your Print Order | PrintKarr Vapi & Daman',
      metaDesc: 'Check live printing and delivery status for your PrintKarr order using Order ID or 10-digit mobile number.',
      breadcrumb: 'Track order',
      eyebrow: 'Live order status',
      h1: 'Track your print order',
      subtitle: 'Enter your Order ID (e.g. PK-...) or 10-digit mobile number to check printing and delivery progress.',
      placeholder: 'Order ID (PK-...) or 10-digit mobile',
      submitCta: 'Check status',
      emptyHint: 'Need a new print? Upload your PDF anytime on /order.',
    },
  },
  gu: {
    prices: {
      metaTitle: 'ઝેરોક્ષ અને પ્રિન્ટ ભાવ: B&W ₹1.50–₹3, કલર ₹3.20–₹6 | PrintKarr વાપી અને દમણ',
      metaDesc: 'વાપી અને દમણમાં B&W (₹1.50–₹3/સાઈડ) અને કલર પ્રિન્ટ ભાવ (₹3.20–₹6/સાઈડ) જુઓ. વિદ્યાર્થી ₹2/સાઈડ, દિવસમાં કોઈ સર્જ નહીં, 15-45 મિનિટમાં 24x7 ડિલિવરી.',
      breadcrumb: 'પ્રિન્ટિંગ ભાવ',
      eyebrow: 'વાપી અને દમણ · સ્પષ્ટ ભાવ',
      h1: 'વાપી અને દમણમાં પ્રિન્ટ અને ઝેરોક્ષના ભાવ.',
      subtitle: 'સ્થાનિક બજાર કરતા ઓછો ભાવ. 50, 100, 200 કે 500+ સાઈડ થતા જ ભાવ આપોઆપ ઘટી જાય છે.',
      cards: [
        { tag: 'રોજિંદા', note: '₹1.50/સાઈડ સુધી ઘટે', title: 'બ્લેક એન્ડ વ્હાઇટ A4', price: '₹3', suffix: '/ સાઈડ', sub: 'ટેક્સ સહિત · 500+ સાઈડ પર ₹1.50/સાઈડ' },
        { tag: 'ફુલ કલર', note: '₹3.20/સાઈડ સુધી ઘટે', title: 'કલર A4', price: '₹6', suffix: '/ સાઈડ', sub: 'ટેક્સ સહિત · 500+ સાઈડ પર ₹3.20/સાઈડ' },
        { tag: 'કોલેજ વિદ્યાર્થી', note: 'બેઝથી 33% ઓછું', title: 'વિદ્યાર્થી B&W A4', price: '₹2.00', suffix: '/ સાઈડ', sub: 'ટેક્સ સહિત · કલર ₹4.50/સાઈડથી' },
      ],
      finishesLabel: 'કાગળ અને બાઈન્ડિંગ વિકલ્પો:',
      finishes: ['75 GSM કોપી (ફ્રી)', '100 GSM બોન્ડ (+₹0.50/સાઈડ)', 'લૂઝ શીટ્સ', 'કોર્નર સ્ટેપલ (+₹5)', 'સ્પાયરલ (+₹30)', 'વાયરો (+₹45)', 'હાર્ડકવર (+₹120)'],
      notes: [
        { title: 'પેજ અને પ્રિન્ટ સાઈડ', body: 'એક કાગળની બંને બાજુ પ્રિન્ટ થાય તો 2 સાઈડ ગણાય છે. 10 પેજની 2 કોપી એટલે 20 સાઈડ, જે બધા મળીને બલ્ક ડિસ્કાઉન્ટમાં ગણાય છે.' },
        { title: 'એક જ PDF માં B&W અને કલર', body: 'લખાણવાળા પેજ B&W (₹3/સાઈડ) રાખો અને ફક્ત ચિત્ર કે ચાર્ટવાળા પેજ કલર (₹6/સાઈડ) પસંદ કરો.' },
        { title: 'ડિલિવરી ચાર્જ અને ફ્રી ચાલા પિકઅપ', body: 'સર્જન રેસિડેન્સી, ચાલાથી જાતે પિકઅપ ₹0 છે. ઘરે ડિલિવરી 2 km સુધી ₹20 + ત્યારબાદ ₹6/km છે. દિવસમાં કોઈ સર્જ ચાર્જ નથી; માત્ર રાત્રે (11:30 PM–6 AM) ₹30 લાગે છે.' },
        { title: 'વોલેટ અને GST બિલ', body: 'UPI, કાર્ડ, નેટબેંકિંગ, વોલેટ કે કેશ ઓન ડિલિવરીથી ચૂકવણી કરો. અપલોડ સમયે GSTIN ઉમેરી GST બિલ મેળવો.' },
      ],
    },
    howItWorks: {
      metaTitle: '24x7 ઓનલાઇન પ્રિન્ટિંગ અને 15-45 મિનિટમાં ડિલિવરી | PrintKarr વાપી અને દમણ',
      metaDesc: 'અડધી રાત હોય કે સવાર, ગમે ત્યારે PDF કે ફોટો અપલોડ કરો અને 15-45 મિનિટમાં 24x7 ઘરે ડિલિવરી મેળવો. બજાર કરતા ઓછા ભાવે.',
      breadcrumb: 'કેવી રીતે કામ કરે છે',
      eyebrow: '24x7 માત્ર 15-45 મિનિટમાં ડિલિવરી',
      h1: 'વાપી અને દમણમાં 24x7 ઓનલાઇન પ્રિન્ટ કેવી રીતે થાય છે.',
      subtitle: 'અડધી રાતે કે સવારે ગમે ત્યારે PDF અપલોડ કરો. પેમેન્ટ પહેલા પાક્કું બિલ જુઓ અને 15-45 મિનિટમાં ઘરે ડિલિવરી મેળવો.',
      pills: ['24x7 15-45 મિનિટમાં ડિલિવરી', 'પેમેન્ટ પહેલા પાક્કું બિલ', 'ચાલામાં ફ્રી પિકઅપ', 'PDF, JPG, PNG 20 MB સુધી'],
    },
    vapi: {
      metaTitle: 'વાપીમાં 24x7 ઓનલાઇન ઝેરોક્ષ અને પ્રિન્ટિંગ | 15-45 મિનિટમાં ડિલિવરી | PrintKarr',
      metaDesc: 'વાપી (GIDC, ચાલા, ગુંજન, ચણોદ, ROFEL) માં બજાર કરતા ઓછા ભાવે 24x7 ઓનલાઇન ઝેરોક્ષ અને 15-45 મિનિટમાં ઘરે ડિલિવરી.',
      breadcrumb: 'વાપીમાં પ્રિન્ટિંગ',
      eyebrow: 'વાપી, ગુજરાત 396191 · 24x7 15-45 મિનિટમાં ડિલિવરી',
      h1: 'વાપીમાં 24x7 ઓનલાઇન ઝેરોક્ષ અને પ્રિન્ટિંગ.',
      subtitle: 'દુકાનના સમય કે લાઈનની ચિંતા છોડો. અડધી રાતે કે સવારે ગમે ત્યારે PDF અપલોડ કરો અને વાપી GIDC, ગુંજન, ચાલા, ચણોદ તથા ROFEL માં 15-45 મિનિટમાં ડિલિવરી મેળવો.',
      primaryCta: 'PDF અપલોડ અને ઓર્ડર કરો',
      secondaryCta: 'પૂરું ભાવ લિસ્ટ જુઓ',
      tocTitle: 'આ પેજ પર',
      otherCityPrompt: 'દમણમાં ડિલિવરી જોઈએ છે?',
      otherCityLink: 'દમણ ડિલિવરી માહિતી જુઓ',
      sections: [
        { id: 'what-can-you-print', label: 'શું પ્રિન્ટ થાય છે', title: 'વાપીમાં તમે શું પ્રિન્ટ કરાવી શકો?', body: 'કોલેજ અસાઇનમેન્ટ, ROFEL અને GIDC ડિગ્રી પ્રોજેક્ટ્સ, એડમિટ કાર્ડ, રિઝ્યુમે અને ઓફિસ કે ફેક્ટરી ફાઈલો 24/7 ઓર્ડર કરો. વાપી GIDC (ફેઝ 1-4), ચાલા, ગુંજન, ચણોદ અને સલવાવમાં ડિલિવરી.' },
        { id: 'delivery-areas-and-timing', label: '24x7 15-45 મિનિટમાં ડિલિવરી', title: '24x7 15-45 મિનિટમાં ડિલિવરી અને ફ્રી પિકઅપ', body: 'અડધી રાત હોય કે વહેલી સવાર, વાપીમાં 24x7 ઓર્ડર અને 15 થી 45 મિનિટમાં ડિલિવરી મળે છે (ચાલા હબથી 2 km સુધી ₹20 + ₹6/km, રાત્રે 11:30–6 AM ફ્લેટ ₹30). ચાલા હબથી ₹0 માં પિકઅપ પણ કરી શકો.' },
        { id: 'how-much-does-printing-cost', label: 'ભાવ અને બચત', title: 'બજારની દુકાનો કરતા ઓછો ભાવ', body: 'B&W ₹3/સાઈડથી શરૂ થઈ 500+ સાઈડ પર ₹1.50/સાઈડ થાય છે. કલર ₹6/સાઈડથી ₹3.20/સાઈડ સુધી ઘટે છે. વિદ્યાર્થી B&W ₹2.00/સાઈડથી.' },
        { id: 'how-do-i-order', label: 'ઓર્ડર કેવી રીતે કરવો', title: 'ફોનથી માત્ર 2 મિનિટમાં ઓર્ડર કરો', body: 'તમારી PDF, JPG કે PNG અપલોડ કરો, B&W કે કલર અને બાઈન્ડિંગ પસંદ કરો, વાપીનું પાક્કું બિલ જુઓ અને UPI, કાર્ડ, વોલેટ કે COD થી પેમેન્ટ કરો.' },
      ],
    },
    daman: {
      metaTitle: 'દમણમાં ઓનલાઇન ઝેરોક્ષ અને પ્રિન્ટિંગ | નાની અને મોટી દમણ | PrintKarr',
      metaDesc: 'નાની દમણ (396210) અને મોટી દમણ (396220) માં ઓનલાઇન પ્રિન્ટ અને ઝેરોક્ષ ડિલિવરી. B&W ₹1.50/સાઈડથી, કલર ₹3.20/સાઈડથી.',
      breadcrumb: 'દમણમાં પ્રિન્ટિંગ',
      eyebrow: 'નાની અને મોટી દમણ · 396210 અને 396220',
      h1: 'દમણમાં ઓનલાઇન ઝેરોક્ષ અને પ્રિન્ટિંગ.',
      subtitle: 'દમણમાં ગમે ત્યાંથી દિવસ કે રાત PDF અપલોડ કરો. નાની દમણ, મોટી દમણ, દેવકા, કડૈયા અને સોમનાથમાં ઘરે બેઠા પ્રિન્ટ મેળવો.',
      primaryCta: 'PDF અપલોડ અને ઓર્ડર કરો',
      secondaryCta: 'પૂરું ભાવ લિસ્ટ જુઓ',
      tocTitle: 'આ પેજ પર',
      otherCityPrompt: 'વાપીમાં ઓર્ડર કરવો છે?',
      otherCityLink: 'વાપી ડિલિવરી માહિતી જુઓ',
      sections: [
        { id: 'daman-coverage', label: 'દમણ વિસ્તારો', title: 'દમણમાં ક્યાં ડિલિવરી મળે છે', body: 'નાની દમણ (તીન બત્તી, દિલીપ નગર, સીફેસ, કઠિરિયા), મોટી દમણ (ફોર્ટ, સચિવાલય, ગવર્નમેન્ટ કોલેજ), દેવકા, કડૈયા, કચીગામ અને ડાભેલમાં ડિલિવરી.' },
        { id: 'daman-pricing', label: 'ભાવ અને ડિલિવરી ચાર્જ', title: 'પ્રિન્ટ ભાવ અને દમણ ડિલિવરી ચાર્જ', body: 'B&W ₹3/સાઈડ (બલ્કમાં ₹1.50 સુધી) અને કલર ₹6/સાઈડ (બલ્કમાં ₹3.20 સુધી). ચાલા હબથી દમણનો ડિલિવરી ચાર્જ ચેકઆઉટમાં પેમેન્ટ પહેલા દેખાય છે.' },
        { id: 'order-anytime', label: '24x7 (15-45 મિનિટ)', title: 'અડધી રાતે કે સવારે પણ 24x7 પ્રિન્ટ અને ડિલિવરી', body: 'વેબસાઇટ અને ડિલિવરી 24x7 ચાલુ છે. અડધી રાત હોય કે સવાર, 15 થી 45 મિનિટમાં પ્રિન્ટ ઘરે પહોંચે છે (રાત્રે 11:30 થી 6 AM વચ્ચે ફ્લેટ ₹30 નાઈટ ચાર્જ પેમેન્ટ પહેલા દેખાય છે).' },
        { id: 'after-delivery', label: 'ફ્રી રિપ્રિન્ટ ગેરંટી', title: 'ખામી હોય તો ફ્રી રિપ્રિન્ટની ખાતરી', body: 'ડિલિવરી પછી 48 કલાકમાં કોઈ પેજની ખામી જણાવો, અમે ફ્રીમાં ફરી પ્રિન્ટ કે પૂરું રિફંડ આપીશું.' },
      ],
    },
    admitCard: {
      metaTitle: 'એડમિટ કાર્ડ પ્રિન્ટ કેવી રીતે કરવું: A4 સાઈઝ અને ₹3 24x7 ડિલિવરી',
      metaDesc: 'પરીક્ષા એડમિટ કાર્ડ માટે A4 (210×297 mm) 100% સ્કેલ કાગળ જોઈએ. વાપી અને દમણમાં 1 પેજ પણ ₹3 થી 24x7 15-45 મિનિટમાં મંગાવો.',
      breadcrumb: 'એડમિટ કાર્ડ પ્રિન્ટિંગ',
      eyebrow: 'પરીક્ષા હોલ ટિકિટ · કોઈ મિનિમમ ઓર્ડર નહીં',
      h1: 'વાપી અને દમણમાં એડમિટ કાર્ડ પ્રિન્ટિંગ.',
      subtitle: 'એડમિટ કાર્ડના 1 કે 2 પેજ માટે ખુલ્લી ઝેરોક્ષ દુકાન શોધવી નહીં પડે. ગમે ત્યારે PDF અપલોડ કરો અને ઘરે પ્રિન્ટ મેળવો.',
      primaryCta: 'એડમિટ કાર્ડ PDF અપલોડ કરો',
      secondaryCta: 'પ્રિન્ટ ભાવ જુઓ',
      specs: [
        { label: 'કાગળ સાઈઝ', value: 'A4 (210 × 297 mm)', sub: '100% સ્કેલ, સ્પષ્ટ QR અને બારકોડ' },
        { label: 'કલર કે B&W', value: 'કલર ₹6 · B&W ₹3', sub: 'પેજ 1 કલર + નિયમો B&W રાખો' },
        { label: 'કોઈ મિનિમમ નહીં', value: 'માત્ર 1 પેજ પણ', sub: '75 GSM કે જાડો 100 GSM કાગળ' },
      ],
      checklistTitle: 'પરીક્ષા દિવસ માટે ચેકલિસ્ટ',
      checklist: [
        { step: '01. ઓફિશિયલ PDF અપલોડ કરો', body: 'ફોન સ્ક્રીનશોટને બદલે સાઇટ પરથી ડાઉનલોડ કરેલી અસલી PDF અપલોડ કરો.' },
        { step: '02. કલર + B&W મિક્સ કરો', body: 'ફોટાવાળું પહેલું પેજ કલર (₹6) અને સૂચનાઓવાળા પેજ B&W (₹3) પસંદ કરો.' },
        { step: '03. 2 કોપી ઓર્ડર કરો', body: 'એક વધારાની બેકઅપ કોપી માત્ર ₹3 થી ₹6 માં સાથે રાખો.' },
        { step: '04. મિત્રો સાથે શેર કરો', body: 'હોસ્ટેલના મિત્રો સાથે 50+ પેજ ભેગા કરી ઓછા ભાવે પ્રિન્ટ મેળવો.' },
      ],
      faqTitle: 'એડમિટ કાર્ડના પ્રશ્નો',
      faqs: [
        { q: 'ભારતીય પરીક્ષાઓ માટે કઈ સાઈઝનો કાગળ જોઈએ?', a: 'સ્ટાન્ડર્ડ A4 (210 × 297 mm) પોટ્રેટ, 100% સ્કેલ પર જેથી બારકોડ અને ફોટો બરાબર દેખાય.' },
        { q: 'શું માત્ર 1 પેજ પ્રિન્ટ થઈ શકે?', a: 'હા, કોઈ મિનિમમ ઓર્ડર નથી. ચાલા હબથી ₹0 માં પિકઅપ પણ કરી શકો.' },
        { q: 'કલર પ્રિન્ટ કરવું કે B&W?', a: 'ફોટાવાળું પેજ 1 કલર (₹6) અને પાછળના પેજ B&W (₹3) કરાવવા સૌથી સસ્તું અને સુરક્ષિત રહે છે.' },
      ],
      sharePrompt: 'આ જ પરીક્ષા આપતા મિત્રોને WhatsApp પર શેર કરો.',
      shareCta: 'મિત્રો સાથે WhatsApp પર શેર કરો',
      shareMessage: 'વાપી અને દમણમાં ઘરે બેઠા એડમિટ કાર્ડ પ્રિન્ટ કરાવો (1 પેજ પણ ચાલે): https://printkarr.in/gu/admit-card-printing',
    },
    customPrinting: {
      metaTitle: 'વાપી અને દમણમાં કસ્ટમ પ્રિન્ટિંગ | કાર્ડ્સ, પોસ્ટર્સ, સ્ટિકર્સ',
      metaDesc: 'વાપી અને દમણમાં A4 ડોક્યુમેન્ટ ઓનલાઇન પ્રિન્ટ કરાવો અથવા વિઝિટિંગ કાર્ડ, આમંત્રણ કાર્ડ, પોસ્ટર, સ્ટિકર અને ID કાર્ડનો ભાવ પૂછો.',
      breadcrumb: 'કસ્ટમ પ્રિન્ટિંગ',
      eyebrow: 'વાપી GIDC · ચાલા · ગુંજન · દમણ',
      h1: 'વાપી અને દમણમાં કસ્ટમ પ્રિન્ટિંગ.',
      subtitle: 'રોજિંદા A4 ડોક્યુમેન્ટ તરત ઓનલાઇન ઓર્ડર કરો, અથવા વિઝિટિંગ કાર્ડ, પોસ્ટર, સ્ટિકર અને સ્ટાફ ID કાર્ડ માટે ભાવ મેળવો.',
      primaryCta: 'A4 PDF અપલોડ કરો',
      secondaryCta: 'કસ્ટમ ભાવ પૂછો',
      services: [
        { badge: 'તરત ઓનલાઇન', title: 'લેસર B&W અને કલર ડોક્યુમેન્ટ્સ', desc: 'B&W ₹1.50/સાઈડથી અને કલર ₹3.20/સાઈડથી સ્પાયરલ, વાયરો કે હાર્ડકવર બાઈન્ડિંગ સાથે.', ctaLabel: 'હમણાં અપલોડ કરો', href: '/gu/order' },
        { badge: 'કસ્ટમ ભાવ', title: 'વિઝિટિંગ અને આમંત્રણ કાર્ડ', desc: 'ઓફિસ, દુકાન અને પ્રસંગો માટે 300 GSM મેટ કે ગ્લોસી કાર્ડ્સ.', ctaLabel: 'કાર્ડ ભાવ પૂછો', href: '/gu/contact' },
        { badge: 'કસ્ટમ ભાવ', title: 'સ્ટિકર્સ અને લેબલ્સ', desc: 'પ્રોડક્ટ પેકેજિંગ સ્ટિકર્સ અને વિનાઈલ કટઆઉટ લેબલ્સ.', ctaLabel: 'સ્ટિકર ભાવ પૂછો', href: '/gu/contact' },
        { badge: 'કસ્ટમ ભાવ', title: 'પોસ્ટર્સ અને ફ્લાયર્સ', desc: 'ઇવેન્ટ અને ઓફિસ માટે ફુલ-કલર A2/A3 પોસ્ટર્સ.', ctaLabel: 'પોસ્ટર ભાવ પૂછો', href: '/gu/contact' },
        { badge: 'કસ્ટમ ભાવ', title: 'ઓફિસ કવર અને લેટરહેડ', desc: 'વાપી GIDC અને સરીગામ કંપનીઓ માટે એન્વેલપ, બિલ બુક અને લેટરહેડ.', ctaLabel: 'ઓફિસ ભાવ પૂછો', href: '/gu/contact' },
        { badge: 'કસ્ટમ ભાવ', title: 'સ્ટાફ અને કોલેજ ID કાર્ડ્સ', desc: 'ફેક્ટરી, શાળા અને ક્લિનિક માટે પટ્ટી સાથે PVC ID કાર્ડ્સ.', ctaLabel: 'ID કાર્ડ ભાવ પૂછો', href: '/gu/contact' },
      ],
      areasTitle: 'વાપી અને દમણમાં ડિલિવરી',
      areasBody: 'વાપી GIDC (396195), વાપી સ્ટેશન (396191), ચાલા (396145), ગુંજન, ચણોદ, ડુંગરા, નાની દમણ (396210), મોટી દમણ (396220) અને સરીગામ.',
    },
    faqPage: {
      metaTitle: 'વારંવાર પૂછાતા પ્રશ્નો | PrintKarr વાપી અને દમણ',
      metaDesc: 'પ્રિન્ટ ભાવ, બલ્ક ડિસ્કાઉન્ટ, વાપી અને દમણ ડિલિવરી ચાર્જ, ફ્રી પિકઅપ, GST બિલ અને રિફંડ વિશે સ્પષ્ટ જવાબો.',
      breadcrumb: 'પ્રશ્નો',
      eyebrow: 'મદદ કેન્દ્ર',
      h1: 'વારંવાર પૂછાતા પ્રશ્નો.',
      subtitle: 'ભાવ, કાગળ, ડિલિવરી, GST બિલ અને રિપ્રિન્ટ વિશે સરળ જવાબો.',
      groups: [
        {
          category: 'ભાવ અને બલ્ક ડિસ્કાઉન્ટ',
          items: [
            { q: 'PrintKarr નો ભાવ સ્થાનિક દુકાન કરતા ઓછો કેમ છે?', a: 'B&W ₹3/સાઈડ અને કલર ₹6/સાઈડથી શરૂ થાય છે, અને 500+ સાઈડ પર ઘટીને ₹1.50 (B&W) અને ₹3.20 (કલર) થઈ જાય છે. વિદ્યાર્થી દર ₹2.00/સાઈડ છે.' },
            { q: 'શું એક જ PDF માં B&W અને કલર મિક્સ થઈ શકે?', a: 'હા. એક ફાઇલ અપલોડ કરી ફક્ત જરૂરી પેજ કલર રાખો. બધા પેજ મળીને બલ્ક ડિસ્કાઉન્ટમાં ગણાય છે.' },
          ],
        },
        {
          category: 'ઓર્ડર અને ડિલિવરી',
          items: [
            { q: 'શું અડધી રાતે કે સવારે પણ 15-45 મિનિટમાં 24x7 ડિલિવરી મળે છે?', a: 'હા, દિવસ કે રાત ગમે ત્યારે ઓર્ડર કરો, અમે 15 થી 45 મિનિટમાં 24x7 ડિલિવરી આપીએ છીએ. રાત્રે 11:30 થી 6:00 વચ્ચે ₹30 નાઈટ-રાઈડર ચાર્જ પેમેન્ટ પહેલા દેખાય છે.' },
            { q: 'ડિલિવરી ચાર્જ કેટલો છે?', a: 'ચાલા હબથી જાતે પિકઅપ ₹0 છે. ઘરે ડિલિવરી 2 km સુધી ₹20 + ત્યારબાદ ₹6/km છે.' },
          ],
        },
        {
          category: 'પેમેન્ટ, GST અને રિપ્રિન્ટ',
          items: [
            { q: 'શું કંપની માટે GST બિલ મળશે?', a: 'હા, અપલોડ કરતી વખતે GST બોક્સ ટીક કરી તમારો 15 અંકનો GSTIN દાખલ કરો.' },
            { q: 'જો પ્રિન્ટમાં કોઈ ભૂલ હોય તો?', a: 'પ્રિન્ટ શરૂ થાય તે પહેલા કેન્સલ કરો તો 100% રિફંડ. ડિલિવરી પછી 48 કલાકમાં ખામી જણાવો તો ફ્રી રિપ્રિન્ટ કે રિફંડ.' },
          ],
        },
      ],
    },
    about: {
      metaTitle: 'PrintKarr વિશે | વાપી અને દમણ ઓનલાઇન પ્રિન્ટિંગ',
      metaDesc: 'વિદ્યાર્થીઓ, ઓફિસો અને પરિવારોને ગમે ત્યાંથી અને ગમે ત્યારે બજાર કરતા ઓછા ભાવે પ્રિન્ટ મળી રહે તે માટે વાપીમાં શરૂઆત.',
      breadcrumb: 'અમારા વિશે',
      eyebrow: 'અમારી વાર્તા',
      h1: 'દુકાન બંધ થવાની કે લાઈનમાં ઊભા રહેવાની ચિંતા વગર પ્રિન્ટિંગ.',
      subtitle: 'અમે વાપીમાં PrintKarr ની શરૂઆત કરી જેથી જરૂરી અસાઇનમેન્ટ, એડમિટ કાર્ડ કે ઓફિસ ફાઇલ અડધી રાતે કે સવારે 15-45 મિનિટમાં તમારા હાથમાં આવી શકે.',
      quote: '“જો કરિયાણું મિનિટોમાં ઘરે આવી શકે, તો રાત્રે 9 વાગ્યે પ્રિન્ટિંગ કેમ દુકાનના શટર પાછળ અટકે? PrintKarr તેનો ઉકેલ છે.”',
      quoteAuthor: 'અનિરુદ્ધ વર્મા, સ્થાપક',
      paragraphs: [
        'PrintKarr દ્વારા વાપી અને દમણમાં કોઈપણ વ્યક્તિ ફોન કે લેપટોપથી 24/7 PDF અપલોડ કરી શકે છે, પેમેન્ટ પહેલા ચોખ્ખો ભાવ જોઈ શકે છે અને અડધી રાત હોય કે સવાર, 15-45 મિનિટમાં ઘરે ડિલિવરી મેળવી શકે છે.',
        'PrintKarr Technologies Private Limited દ્વારા ચાલા, વાપી (સર્જન રેસિડેન્સી) થી સંચાલિત આ સેવામાં 1 પેજના એડમિટ કાર્ડથી લઈને મોટા પ્રોજેક્ટ રિપોર્ટ્સ પ્રિન્ટ થાય છે.',
        'ભાવ પૂછવા WhatsApp કરવાની જરૂર નથી, છતાં તાત્કાલિક મદદ માટે +91 90167 03180 અથવા team@printkarr.in પર સંપર્ક કરી શકો છો.',
      ],
      missionLabel: 'ઉદ્દેશ્ય',
      missionTitle: 'ઓછો ભાવ, 24/7 સુવિધા',
      missionBody: 'વિદ્યાર્થીઓ, પરિવારો અને વાપી GIDC ઓફિસોને ઘર કે ઓફિસથી બહાર નીકળ્યા વગર બજાર કરતા ઓછા ભાવે પ્રિન્ટ આપવી.',
      visionLabel: 'ધ્યેય',
      visionTitle: 'વાપી અને દમણ માટે બનેલું',
      visionBody: 'કોલેજો, ટ્યુશન ક્લાસ, ઘરો અને ફેક્ટરીઓ માટે સૌથી વિશ્વસનીય પ્રિન્ટ સેવા બનવું.',
    },
    contact: {
      metaTitle: 'PrintKarr સંપર્ક | વાપી અને દમણ પ્રિન્ટ સપોર્ટ',
      metaDesc: 'ઓર્ડર મદદ, કોલેજ ડિલિવરી કે કસ્ટમ બલ્ક પ્રિન્ટ ભાવ માટે PrintKarr વાપી અને દમણનો સંપર્ક કરો.',
      breadcrumb: 'સંપર્ક',
      eyebrow: 'પ્રિન્ટ સપોર્ટ',
      h1: 'મદદ માટે સીધી વાત કરો.',
      subtitle: 'ઓર્ડર સ્ટેટસ, કોલેજ ડિલિવરી કે મોટા ઓર્ડરના ભાવ માટે અહીં પૂછો.',
      phoneTitle: 'ફોન અને WhatsApp',
      phoneHours: 'ઓનલાઇન ઓર્ડર 24/7 ચાલુ · ફોન સપોર્ટ સવારે 9 થી રાત્રે 9.',
      emailTitle: 'ઈમેલ',
      addressTitle: 'હબ અને વિસ્તાર',
      grievanceTitle: 'ફરિયાદ નિવારણ અધિકારી (India E-Commerce Rules)',
      formTitle: 'અમને મેસેજ મોકલો',
      formSubtitle: 'તમે આપેલા ફોન કે ઈમેલ પર અમે જવાબ આપીશું.',
      topicLabel: 'વિષય',
      topicPlaceholder: 'અમે કેવી રીતે મદદ કરી શકીએ?',
      topics: ['મારા પ્રિન્ટ ઓર્ડર વિશે મદદ', 'શાળા કે કોલેજ ડિલિવરી', 'મોટા ઓર્ડરનો ભાવ જોઈએ છે', 'ઘર કે ઓફિસ ડિલિવરી', 'સામાન્ય પ્રશ્ન'],
      nameLabel: 'નામ',
      phoneLabel: 'ફોન નંબર',
      emailLabel: 'ઈમેલ',
      messageLabel: 'મેસેજ',
      messagePlaceholder: 'તમારો ઓર્ડર ID, વિસ્તાર કે પ્રિન્ટ વિગત લખો',
      privacyNote: 'આ માહિતી ફક્ત તમારા મેસેજનો જવાબ આપવા માટે વપરાશે.',
      submitCta: 'મેસેજ મોકલો',
    },
    order: {
      metaTitle: 'ઓનલાઇન અપલોડ અને પ્રિન્ટ | PrintKarr વાપી અને દમણ',
      metaDesc: '20 MB સુધી PDF, JPG કે PNG અપલોડ કરો. B&W કે કલર, કાગળ અને બાઈન્ડિંગ પસંદ કરી પેમેન્ટ પહેલા પાક્કું બિલ જુઓ.',
      breadcrumb: 'અપલોડ અને પ્રિન્ટ',
      stepLabel: 'પગલું 01 / 03',
      steps: ['ફાઇલ અપલોડ', 'વિકલ્પો અને પેમેન્ટ', 'કન્ફર્મ'],
      h1: 'તમારો પાક્કો ભાવ જોવા ફાઇલ અપલોડ કરો.',
      subtitle: '20 MB સુધીની PDF, JPG કે PNG. લોગિન જરૂરી નથી. પેમેન્ટ પહેલા પૂરું બિલ દેખાશે.',
      dropTitle: 'અહીં ફાઇલ પસંદ કરો અથવા મૂકો',
      dropSub: 'ફોન કે કમ્પ્યુટરમાંથી ફાઇલ પસંદ કરવા અહીં ક્લિક કરો',
      dropHint: 'PDF, JPG, PNG · વધુમાં વધુ 20 MB',
      gstCheckbox: 'GST ટેક્સ બિલ જોઈએ છે (B2B કંપની માટે, વૈકલ્પિક)',
      termsPrefix: 'હું 18+ છું (અથવા વાલીની સંમતિ છે) અને સ્વીકારું છું:',
      termsAnd: 'અને',
      termsSuffix: '.',
      marketingCheckbox: 'WhatsApp કે ઈમેલ પર બલ્ક ઓફર્સ મોકલો (વૈકલ્પિક).',
      rateSummary: '24x7 15-45 મિનિટમાં ડિલિવરી · B&W ₹1.50/સાઈડથી · કલર ₹3.20/સાઈડથી',
      submitCta: 'આગળ: પ્રિન્ટ વિકલ્પો પસંદ કરો',
      mobileCta: 'આગળ વધો',
      bulkTip: 'ટીપ: 50+ પેજ કે 2 કોપી ઓર્ડર કરવાથી B&W ભાવ ₹3.00 થી ઘટીને ₹2.50/સાઈડ થઈ જાય છે.',
    },
    track: {
      metaTitle: 'તમારો પ્રિન્ટ ઓર્ડર ટ્રેક કરો | PrintKarr',
      metaDesc: 'ઓર્ડર ID કે 10 અંકના મોબાઇલ નંબરથી તમારા પ્રિન્ટ ઓર્ડરનું લાઈવ સ્ટેટસ જુઓ.',
      breadcrumb: 'ઓર્ડર ટ્રેક',
      eyebrow: 'લાઈવ ઓર્ડર સ્ટેટસ',
      h1: 'તમારો પ્રિન્ટ ઓર્ડર ટ્રેક કરો',
      subtitle: 'લાઈવ પ્રિન્ટિંગ અને ડિલિવરી સ્ટેટસ જોવા માટે ઓર્ડર ID (PK-...) અથવા 10 અંકનો મોબાઇલ નંબર નાખો.',
      placeholder: 'ઓર્ડર ID (PK-...) અથવા 10 અંકનો મોબાઇલ',
      submitCta: 'સ્ટેટસ જુઓ',
      emptyHint: 'નવું પ્રિન્ટ કરાવવું છે? ગમે ત્યારે PDF અપલોડ કરો.',
    },
  },
  hinglish: {
    prices: {
      metaTitle: 'Xerox & Print Price Kya Rehta Hai: B&W ₹1.50–₹3, Colour ₹3.20–₹6 | PrintKarr',
      metaDesc: 'Vapi & Daman mein B&W (₹1.50–₹3/side) aur colour xerox price per page (₹3.20–₹6/side) dekho. Student ₹2/side, din mein zero surge, 24x7 15-45 mins delivery.',
      breadcrumb: 'Rate list',
      eyebrow: 'Vapi & Daman · Seedhe rates',
      h1: 'Vapi aur Daman mein print aur xerox ke rates.',
      subtitle: 'Local market se kam rate pao. Jaise hi total sides 50, 100, 200 ya 500+ hote hain, rate apne aap kam ho jata hai.',
      cards: [
        { tag: 'Rozana', note: '₹1.50/side tak ghat-ta hai', title: 'Black & white A4', price: '₹3', suffix: '/ side', sub: 'Tax included · 500+ sides par ₹1.50/side' },
        { tag: 'Full colour', note: '₹3.20/side tak ghat-ta hai', title: 'Colour A4', price: '₹6', suffix: '/ side', sub: 'Tax included · 500+ sides par ₹3.20/side' },
        { tag: 'College students', note: 'Base se 33% kam', title: 'Student B&W A4', price: '₹2.00', suffix: '/ side', sub: 'Tax included · Colour ₹4.50/side se' },
      ],
      finishesLabel: 'Paper aur binding options:',
      finishes: ['75 GSM Copy (Free)', '100 GSM Bond (+₹0.50/side)', 'Loose sheets', 'Corner staple (+₹5)', 'Spiral (+₹30)', 'Wiro (+₹45)', 'Hardcover (+₹120)'],
      notes: [
        { title: 'Pages aur printed sides', body: 'Double-sided sheet par 2 sides print hoti hain. 10 pages ki 2 copies matlab 20 printed sides, jo sab bulk discount mein judti hain.' },
        { title: 'Ek hi PDF mein B&W aur colour', body: 'Text pages ko B&W (₹3/side) rakho aur sirf diagram ya photo wale pages par colour (₹6/side) select karo.' },
        { title: 'Delivery charges aur ₹0 Chala pickup', body: 'Sarjan Residency, Chala hub se self-pickup ₹0 hai. Delivery 2 km tak ₹20 + uske baad ₹6/km hai. Din mein koi surge fee nahi hai; sirf late night (11:30 PM–6 AM) ₹30 lagta hai.' },
        { title: 'Wallet aur GST invoices', body: 'UPI, card, netbanking, wallet ya Cash on Delivery se pay karo. Upload time par GSTIN daal kar GST bill pao.' },
      ],
    },
    howItWorks: {
      metaTitle: '24x7 Online Printing & 15-45 Min Delivery Kaise Kaam Karta Hai | PrintKarr',
      metaDesc: 'Chahe aadhi raat ho ya subah, PDF ya photo upload karo aur 15-45 mins mein 24x7 ghar delivery pao. Market se kam rate mein.',
      breadcrumb: 'Kaise kaam karta hai',
      eyebrow: '24x7 delivery sirf 15-45 mins mein',
      h1: 'Vapi aur Daman mein 24x7 online print kaise kaam karta hai.',
      subtitle: 'Aadhi raat ho ya subah, kabhi bhi PDF upload karo. Payment se pehle pakka bill dekho aur 15-45 mins mein ghar delivery pao.',
      pills: ['24x7 delivery 15-45 mins mein', 'Payment se pehle pakka bill', 'Chala mein free pickup', 'PDF, JPG, PNG 20 MB tak'],
    },
    vapi: {
      metaTitle: 'Vapi Mein 24x7 Online Xerox & 15-45 Min Delivery | Market Se Kam Rate | PrintKarr',
      metaDesc: 'Vapi (GIDC, Chala, Gunjan, Chanod, ROFEL) mein market se kam rate par 24x7 online xerox aur 15-45 mins mein delivery, chahe aadhi raat ho ya subah.',
      breadcrumb: 'Vapi mein printing',
      eyebrow: 'Vapi, Gujarat 396191 · 24x7 delivery 15-45 mins mein',
      h1: 'Vapi mein 24x7 online xerox aur 15-45 min delivery.',
      subtitle: 'Dukaan band hone ya line lagne ki tension chhodo. Aadhi raat ho ya subah 6 baje, PDF upload karo aur Vapi GIDC, Gunjan, Chala, Chanod aur ROFEL mein 15-45 mins mein delivery pao.',
      primaryCta: 'PDF upload aur order karo',
      secondaryCta: 'Poori rate list dekho',
      tocTitle: 'Is page par',
      otherCityPrompt: 'Daman mein delivery chahiye?',
      otherCityLink: 'Daman delivery guide dekho',
      sections: [
        { id: 'what-can-you-print', label: 'Kya print hoga', title: 'Vapi mein aap kya print karwa sakte ho?', body: 'College assignments, ROFEL & GIDC Degree projects, admit cards, resumes aur office ya factory files 24/7 order karo. Vapi GIDC (Phase 1-4), Chala, Gunjan, Chanod aur Salvav mein delivery.' },
        { id: 'delivery-areas-and-timing', label: '24x7 15-45 min delivery', title: '24x7 sirf 15-45 mins mein delivery aur free pickup', body: 'Aadhi raat ho ya subah, Vapi mein 24x7 print aur 15-45 minutes mein doorstep delivery milti hai (Chala hub se 2 km tak ₹20 + ₹6/km, raat 11:30-6 AM flat ₹30 night-rider fee). Chala hub se ₹0 pickup bhi kar sakte ho.' },
        { id: 'how-much-does-printing-cost', label: 'Rates aur bachat', title: 'Market ki dukaan se kam rate', body: 'B&W ₹3/side se shuru hokar 500+ sides par ₹1.50/side ho jata hai. Colour ₹6/side se ₹3.20/side tak kam hota hai. Student B&W ₹2.00/side se.' },
        { id: 'how-do-i-order', label: 'Order kaise karein', title: 'Phone se 2 minute mein order karo', body: 'Apni PDF, JPG ya PNG upload karo, B&W ya colour aur binding select karo, Vapi ka pakka total dekho aur UPI, card, wallet ya COD se pay karo.' },
      ],
    },
    daman: {
      metaTitle: 'Daman Mein Online Xerox & Printing | Nani & Moti Daman | PrintKarr',
      metaDesc: 'Nani Daman (396210) aur Moti Daman (396220) mein online printing aur xerox delivery. B&W ₹1.50/side se, Colour ₹3.20/side se.',
      breadcrumb: 'Daman mein printing',
      eyebrow: 'Nani & Moti Daman · 396210 & 396220',
      h1: 'Daman mein online xerox aur printing.',
      subtitle: 'Daman mein kahin se bhi din ya raat PDF upload karo. Nani Daman, Moti Daman, Devka, Kadaiya aur Somnath mein seedha ghar delivery pao.',
      primaryCta: 'PDF upload aur order karo',
      secondaryCta: 'Poori rate list dekho',
      tocTitle: 'Is page par',
      otherCityPrompt: 'Vapi mein order karna hai?',
      otherCityLink: 'Vapi delivery guide dekho',
      sections: [
        { id: 'daman-coverage', label: 'Daman areas', title: 'Daman mein kahan delivery milti hai', body: 'Nani Daman (Tin Batti, Dilip Nagar, Seaface, Kathiria), Moti Daman (Fort area, Secretariat, Govt College), Devka, Kadaiya, Kachigam aur Dabhel mein delivery.' },
        { id: 'daman-pricing', label: 'Rates aur delivery fee', title: 'Print rates aur Daman delivery charge', body: 'B&W ₹3/side (bulk mein ₹1.50 tak) aur colour ₹6/side (bulk mein ₹3.20 tak). Chala hub se distance ke hisaab se delivery fee checkout mein pehle dikhti hai.' },
        { id: 'order-anytime', label: '24x7 (15-45 min delivery)', title: 'Aadhi raat ho ya subah, 24x7 15-45 mins mein delivery', body: 'Website aur delivery dono 24x7 chalu hain. Raat 2 baje ho ya subah 6 baje, 15-45 minutes mein print ghar pahunchta hai (raat 11:30 se 6 AM ke beech flat ₹30 fee payment se pehle saaf dikhti hai).' },
        { id: 'after-delivery', label: 'Free reprint promise', title: 'Check ki gayi quality aur free reprint', body: 'Delivery ke 48 hours ke andar kisi bhi galti ki photo bhejein, hum free mein dubara print ya refund denge.' },
      ],
    },
    admitCard: {
      metaTitle: 'Admit Card Print Kaise Karein: A4 Paper Size & ₹3 24x7 Delivery',
      metaDesc: 'Exam admit card paper size A4 (210×297 mm) 100% scale hota hai. Vapi & Daman mein CAT, NET, IGNOU ka 1 page bhi ₹3 se 24x7 15-45 mins mein mangwao.',
      breadcrumb: 'Admit card printing',
      eyebrow: 'Exam hall tickets · Zero minimum order',
      h1: 'Vapi aur Daman mein admit card printing.',
      subtitle: '1 ya 2 page ke admit card ke liye khuli xerox dukaan dhundhne ki zaroorat nahi. Kabhi bhi official PDF upload karo aur saaf A4 printout pao.',
      primaryCta: 'Admit card PDF upload karo',
      secondaryCta: 'Print rates dekho',
      specs: [
        { label: 'Paper size', value: 'A4 (210 × 297 mm)', sub: '100% scale, sharp QR & barcode' },
        { label: 'Ink option', value: 'Colour ₹6 · B&W ₹3', sub: 'Page 1 colour + rules B&W mein' },
        { label: 'No minimum', value: 'Sirf 1 page bhi', sub: '75 GSM copy ya 100 GSM bond' },
      ],
      checklistTitle: 'Exam-day checklist',
      checklist: [
        { step: '01. Official PDF upload karo', body: 'Phone screenshot ke badle exam website se download ki gayi asli PDF upload karo.' },
        { step: '02. Colour + B&W mix karo', body: 'Photo wala page 1 colour (₹6) aur baaki instructions B&W (₹3) mein ek saath print karvao.' },
        { step: '03. 2 copies order karo', body: 'Ek extra backup copy sirf ₹3 se ₹6 mein saath rakho.' },
        { step: '04. Doston ke saath share karo', body: 'Hostel friends ke saath 50+ pages bundle karne par rate aur kam ho jata hai.' },
      ],
      faqTitle: 'Admit card ke sawal',
      faqs: [
        { q: 'Indian exams mein kaunsi paper size chalti hai?', a: 'Standard A4 (210 × 297 mm) portrait at 100% scale, taaki photo aur barcode clearly scan hon.' },
        { q: 'Kya sirf 1 page print ho sakta hai?', a: 'Haan, koi minimum order nahi hai. Chala hub se ₹0 mein pickup bhi le sakte ho.' },
        { q: 'Colour karvayein ya B&W?', a: 'Page 1 jisme photo hai use colour (₹6) aur baaki pages B&W (₹3) karwana sabse sahi rehta hai.' },
      ],
      sharePrompt: 'Same exam dene wale friends ke saath WhatsApp par share karo.',
      shareCta: 'Batchmates ko WhatsApp par share karo',
      shareMessage: 'Vapi & Daman mein ghar baithe exam admit card print karvao (1 page bhi chalega): https://printkarr.in/hinglish/admit-card-printing',
    },
    customPrinting: {
      metaTitle: 'Vapi & Daman Mein Custom Printing | Cards, Posters, Stickers, ID Cards',
      metaDesc: 'Vapi aur Daman mein A4 documents turant online print karvao ya visiting card, invitation card, poster, sticker aur ID card ka quote maango.',
      breadcrumb: 'Custom printing',
      eyebrow: 'Vapi GIDC · Chala · Gunjan · Daman',
      h1: 'Vapi aur Daman mein custom printing.',
      subtitle: 'Roz ke A4 documents turant online order karo, ya visiting card, invitation card, poster, vinyl sticker aur staff ID card ka fast local quote maango.',
      primaryCta: 'Turant A4 PDF upload karo',
      secondaryCta: 'Custom quote maango',
      services: [
        { badge: 'Instant online', title: 'Laser B&W & colour documents', desc: 'B&W ₹1.50/side se aur colour ₹3.20/side se spiral, wiro ya hardcover binding ke saath.', ctaLabel: 'Abhi upload karo', href: '/hinglish/order' },
        { badge: 'Custom quote', title: 'Visiting & invitation cards', desc: 'Office, clinic, dukaan aur events ke liye thick 300 GSM matte ya gloss cards.', ctaLabel: 'Card quote maango', href: '/hinglish/contact' },
        { badge: 'Custom quote', title: 'Stickers, labels & decals', desc: 'Product packaging stickers aur vinyl cutout labels.', ctaLabel: 'Sticker rates poochein', href: '/hinglish/contact' },
        { badge: 'Custom quote', title: 'Posters & flyers', desc: 'Events aur office ke liye full-colour A2/A3 posters.', ctaLabel: 'Poster quote maango', href: '/hinglish/contact' },
        { badge: 'Custom quote', title: 'Office envelopes & letterheads', desc: 'Vapi GIDC aur Sarigam factories ke liye envelopes, bill books aur letterheads.', ctaLabel: 'Office rates poochein', href: '/hinglish/contact' },
        { badge: 'Custom quote', title: 'Staff & student ID cards', desc: 'Factories, schools aur colleges ke liye lanyard ke saath PVC ID cards.', ctaLabel: 'ID card quote maango', href: '/hinglish/contact' },
      ],
      areasTitle: 'Vapi aur Daman mein local delivery',
      areasBody: 'Vapi GIDC (396195), Vapi Station (396191), Chala (396145), Gunjan, Chanod, Dungra, Nani Daman (396210), Moti Daman (396220) aur Sarigam.',
    },
    faqPage: {
      metaTitle: 'Aam Sawal-Jawab (FAQ) | PrintKarr Vapi & Daman',
      metaDesc: 'Printing rates, bulk discounts, Vapi aur Daman delivery charges, free pickup, GST invoice aur refund ke seedhe jawab.',
      breadcrumb: 'FAQ',
      eyebrow: 'Help centre',
      h1: 'Aksar pooche jaane wale sawal.',
      subtitle: 'Rates, paper quality, Vapi & Daman delivery, GST bills aur reprints ke aasaan jawab.',
      groups: [
        {
          category: 'Rates aur bulk discounts',
          items: [
            { q: 'PrintKarr local dukaan se sasta kaise hai?', a: 'Base rates ₹3/side B&W aur ₹6/side colour hain, jo 500+ sides par gir kar ₹1.50 (B&W) aur ₹3.20 (colour) ho jate hain. Students ke liye B&W ₹2.00/side hai.' },
            { q: 'Kya ek hi PDF mein B&W aur colour pages mix kar sakte hain?', a: 'Haan. Ek file upload karo aur sirf zaroori pages par colour lagao. Sab pages milakar bulk discount milta hai.' },
          ],
        },
        {
          category: 'Order aur delivery',
          items: [
            { q: 'Kya aap aadhi raat ya subah bhi 15-45 mins mein 24x7 delivery karte ho?', a: 'Haan, din ho ya raat, Vapi & Daman mein 24x7 sirf 15 se 45 minutes mein doorstep delivery hoti hai. Raat 11:30 PM se subah 6:00 AM ke beech ₹30 night-rider charge payment se pehle saaf dikhta hai.' },
            { q: 'Delivery charge kitna lagta hai?', a: 'Chala hub se self-pickup ₹0 hai. Ghar delivery 2 km tak ₹20 + uske baad ₹6/km lagta hai.' },
          ],
        },
        {
          category: 'Payment, GST aur reprint',
          items: [
            { q: 'Kya company ke liye GST invoice milega?', a: 'Haan, upload screen par GST box tick karke apna 15-digit GSTIN daalein.' },
            { q: 'Agar print kharab nikle toh?', a: 'Print shuru hone se pehle cancel karne par 100% refund. Delivery ke 48 hours mein complaint karne par free reprint ya full refund.' },
          ],
        },
      ],
    },
    about: {
      metaTitle: 'PrintKarr Ke Baare Mein | Online Printing Vapi & Daman',
      metaDesc: 'Vapi, Gujarat mein shuru ki gayi seva taaki students, offices aur ghar ke log kahin se bhi, kabhi bhi market se kam rate par print karwa sakein.',
      breadcrumb: 'Hamare baare mein',
      eyebrow: 'Hamari kahani',
      h1: 'Bina shutter band hone ki tension aur bina line ke printing.',
      subtitle: 'Humne Vapi mein PrintKarr shuru kiya taaki aapka urgent assignment, admit card ya office file aadhi raat ho ya subah, 15-45 minutes mein aapke darwaze tak pahunch sake.',
      quote: '“Jab rashan aur khana minutes mein aa sakta hai, toh raat 9 baje printing ek band dukaan ke peeche kyun ruke? PrintKarr usi ka solution hai.”',
      quoteAuthor: 'Anirudh Verma, Founder',
      paragraphs: [
        'PrintKarr par Vapi aur Daman ka koi bhi user apne phone ya laptop se 24/7 PDF upload kar sakta hai, payment se pehle pakka total dekh sakta hai, aur aadhi raat ho ya subah, 15-45 minutes mein delivery pa sakta hai.',
        'PrintKarr Technologies Private Limited dwara Chala, Vapi hub (Sarjan Residency, Saga Casa ke paas) se hum 1-page admit card se lekar badi project files tak sab print karte hain.',
        'Rate check karne ke liye WhatsApp karne ki zaroorat nahi hai, par urgent madad ke liye aap +91 90167 03180 ya team@printkarr.in par call ya message kar sakte ho.',
      ],
      missionLabel: 'Mission',
      missionTitle: 'Kam rate, 24/7 open',
      missionBody: 'Students, families aur Vapi GIDC offices ko ghar ya office se bahar nikle bina market se kam rate par reliable print dena.',
      visionLabel: 'Focus',
      visionTitle: 'Vapi & Daman ke liye bana',
      visionBody: 'Colleges, coaching classes, gharon aur factories ke liye sabse bharosemand print seva banna.',
    },
    contact: {
      metaTitle: 'PrintKarr Contact | Vapi & Daman Print Support',
      metaDesc: 'Order help, college delivery ya custom bulk printing quote ke liye PrintKarr Vapi & Daman se sampark karein.',
      breadcrumb: 'Contact',
      eyebrow: 'Print desk support',
      h1: 'Madad chahiye toh seedha baat karein.',
      subtitle: 'Kisi active order, campus delivery ya bulk quote ke baare mein payment se pehle poochein.',
      phoneTitle: 'Phone aur WhatsApp',
      phoneHours: 'Website par orders 24/7 chalte hain; phone support 9 AM se 9 PM IST.',
      emailTitle: 'Email',
      addressTitle: 'Hub aur delivery area',
      grievanceTitle: 'Grievance Officer (India E-Commerce Rules)',
      formTitle: 'Humein message bhejein',
      formSubtitle: 'Aapke diye phone ya email par hum reply karenge.',
      topicLabel: 'Topic',
      topicPlaceholder: 'Kaise madad kar sakte hain?',
      topics: ['Mere print order mein help', 'School ya college delivery', 'Custom bulk quote chahiye', 'Ghar ya office delivery', 'General sawal'],
      nameLabel: 'Naam',
      phoneLabel: 'Phone',
      emailLabel: 'Email',
      messageLabel: 'Message',
      messagePlaceholder: 'Apna order ID, area ya print details likhein',
      privacyNote: 'Yeh details sirf aapke sawal ka jawab dene ke liye use hongi.',
      submitCta: 'Message bhejein',
    },
    order: {
      metaTitle: 'Online Upload & Print | PrintKarr Vapi & Daman',
      metaDesc: '20 MB tak PDF, JPG ya PNG upload karo. B&W ya colour, paper aur binding chuno aur payment se pehle pakka total dekho.',
      breadcrumb: 'Upload & print',
      stepLabel: 'Step 01 / 03',
      steps: ['File upload', 'Options & pay', 'Confirmed'],
      h1: 'Apna exact rate dekhne ke liye file upload karo.',
      subtitle: '20 MB tak PDF, JPG ya PNG. Login zaroori nahi. Payment se pehle poora bill dikhega.',
      dropTitle: 'Yahan apni file chuno ya drop karo',
      dropSub: 'Phone ya computer se file select karne ke liye click karo',
      dropHint: 'PDF, JPG, PNG · Max 20 MB',
      gstCheckbox: 'GST tax invoice chahiye (B2B companies ke liye, optional)',
      termsPrefix: 'Main 18+ hoon (ya parent permission hai) aur maanta hoon:',
      termsAnd: 'aur',
      termsSuffix: '.',
      marketingCheckbox: 'WhatsApp ya email par bulk discount offers bhejein (optional).',
      rateSummary: '24x7 delivery 15-45 mins mein · B&W ₹1.50/side se · Colour ₹3.20/side se',
      submitCta: 'Aage: Print options chuno',
      mobileCta: 'Aage badho',
      bulkTip: 'Tip: 50+ pages ya 2 copies order karne par B&W rate apne aap ₹3.00 se ₹2.50/side ho jata hai.',
    },
    track: {
      metaTitle: 'Apna Print Order Track Karo | PrintKarr',
      metaDesc: 'Order ID ya 10-digit mobile number se apne PrintKarr order ka live status check karo.',
      breadcrumb: 'Order track',
      eyebrow: 'Live order status',
      h1: 'Apna print order track karo',
      subtitle: 'Printing aur delivery ka live status dekhne ke liye apna Order ID (PK-...) ya 10-digit mobile number daalo.',
      placeholder: 'Order ID (PK-...) ya 10-digit mobile',
      submitCta: 'Status dekho',
      emptyHint: 'Naya print order karna hai? Kabhi bhi PDF upload karo.',
    },
  },
};
