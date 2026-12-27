export type Lang = 'en' | 'gu' | 'hinglish';

export const SUPPORTED_LANGS: Lang[] = ['en', 'gu', 'hinglish'];

export const LANG_META: Record<
  Lang,
  {
    code: Lang;
    label: string;
    shortLabel: string;
    htmlLang: string;
    hreflang: string;
    ogLocale: string;
    prefix: string;
  }
> = {
  en: {
    code: 'en',
    label: 'English',
    shortLabel: 'EN',
    htmlLang: 'en-IN',
    hreflang: 'en-IN',
    ogLocale: 'en_IN',
    prefix: '',
  },
  gu: {
    code: 'gu',
    label: 'ગુજરાતી',
    shortLabel: 'ગુજ',
    htmlLang: 'gu-IN',
    hreflang: 'gu-IN',
    ogLocale: 'gu_IN',
    prefix: '/gu',
  },
  hinglish: {
    code: 'hinglish',
    label: 'Hinglish',
    shortLabel: 'Hinglish',
    htmlLang: 'hi-Latn-IN',
    hreflang: 'hi-Latn-IN',
    ogLocale: 'en_IN',
    prefix: '/hinglish',
  },
};

const LOCALIZED_BASE_PATHS = new Set([
  '/',
  '/printing-prices',
  '/how-it-works',
  '/printing-in-vapi',
  '/printing-in-daman',
  '/admit-card-printing',
  '/custom-printing-vapi',
  '/faq',
  '/about',
  '/contact',
  '/for-shops',
  '/order',
  '/track',
]);

export function parseLang(raw?: string | null): Lang {
  if (raw === 'gu' || raw === 'hinglish') return raw;
  return 'en';
}

export function stripLangPrefix(pathname: string): { lang: Lang; basePath: string } {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (clean === '/gu' || clean.startsWith('/gu/')) {
    const rest = clean.slice(3) || '/';
    return { lang: 'gu', basePath: rest };
  }
  if (clean === '/hinglish' || clean.startsWith('/hinglish/')) {
    const rest = clean.slice(9) || '/';
    return { lang: 'hinglish', basePath: rest };
  }
  return { lang: 'en', basePath: clean };
}

export function localizePath(path: string, lang: Lang): string {
  const [rawPath, hashPart] = path.split('#');
  const [cleanOnly, queryPart] = rawPath.split('?');
  const { basePath } = stripLangPrefix(cleanOnly || '/');
  const suffix = (queryPart ? `?${queryPart}` : '') + (hashPart ? `#${hashPart}` : '');

  if (!LOCALIZED_BASE_PATHS.has(basePath)) {
    return `${basePath}${suffix}`;
  }
  if (lang === 'en') {
    return `${basePath}${suffix}`;
  }
  const prefix = LANG_META[lang].prefix;
  return basePath === '/' ? `${prefix}${suffix}` : `${prefix}${basePath}${suffix}`;
}

export function isLocalizedPagePath(basePath: string): boolean {
  return LOCALIZED_BASE_PATHS.has(basePath);
}

const NON_INDEXABLE_BASE_PATHS = new Set(['/order', '/track']);

export function getHreflangAlternates(basePath: string, siteUrl: string): Array<{ hreflang: string; href: string }> {
  if (!LOCALIZED_BASE_PATHS.has(basePath) || NON_INDEXABLE_BASE_PATHS.has(basePath)) return [];
  const root = siteUrl.replace(/\/$/, '');
  const enHref = `${root}${basePath === '/' ? '/' : basePath}`;
  const guHref = `${root}${basePath === '/' ? '/gu' : `/gu${basePath}`}`;
  return [
    { hreflang: 'en-IN', href: enHref },
    { hreflang: 'gu-IN', href: guHref },
    { hreflang: 'x-default', href: enHref },
  ];
}

export interface SiteCopy {
  nav: {
    home: string;
    howItWorks: string;
    howShort: string;
    prices: string;
    forShops: string;
    shopsShort: string;
    refer: string;
    faq: string;
    about: string;
    contact: string;
    track: string;
    login: string;
    account: string;
    menu: string;
    startPrint: string;
    backToSite: string;
    languageLabel: string;
    regionLabel: string;
  };
  footer: {
    taglineStart: string;
    taglineEnd: string;
    blurb: string;
    colPrint: string;
    colExplore: string;
    colLegal: string;
    admitCards: string;
    customPrints: string;
    walletLogin: string;
    printingVapi: string;
    printingDaman: string;
    forPrintShops: string;
    referEarn: string;
    trackOrder: string;
    aboutLink: string;
    contactLink: string;
    privacy: string;
    terms: string;
    refunds: string;
    shipping: string;
    cookies: string;
    seoLineTitle: string;
    seoLineBody: string;
    top: string;
  };
  home: {
    metaTitle: string;
    metaDescription: string;
    heroEyebrow: string;
    heroTitleLine1: string;
    heroTitleLine2: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    heroProofLine: string;
    heroVisualAlt: string;
    heroVisualCaption: string;
    marqueeItems: string[];
    marqueeCaption: string;
    galleryEyebrow: string;
    galleryTitle: string;
    gallerySubtitle: string;
    galleryLink: string;
    galleryItems: Array<{
      title: string;
      meta: string;
      price: string;
      image: string;
      alt: string;
      ariaLabel: string;
    }>;
    benefitsEyebrow: string;
    benefitsTitle: string;
    benefitsSubtitle: string;
    benefitsLink: string;
    benefits: Array<{ num: string; title: string; body: string }>;
    featuresEyebrow: string;
    featuresTitle: string;
    featuresSubtitle: string;
    featureMixedLabel: string;
    featureMixedTitle: string;
    featureMixedBody: string;
    featureMixedImgAlt: string;
    featureMixedCaption: string;
    featureBindingLabel: string;
    featureBindingTitle: string;
    featureBindingBody: string;
    featureBindingTags: string[];
    featureDeliveryLabel: string;
    featureDeliveryTitle: string;
    featureDeliveryBody: string;
    featureMilestones: Array<{ step: string; label: string }>;
    plansEyebrow: string;
    plansTitle: string;
    plansSubtitle: string;
    plansRateFootnote: string;
    plans: Array<{
      badge: string;
      highlight?: string;
      name: string;
      blurb: string;
      prefix: string;
      price: string;
      suffix: string;
      features: string[];
      cta: string;
      href: string;
    }>;
    guaranteeEyebrow: string;
    guaranteeQuote: string;
    guaranteeCaption: string;
    guaranteeNote: string;
    coverageEyebrow: string;
    coverageTitle: string;
    coverageSubtitle: string;
    vapiTitle: string;
    vapiSub: string;
    vapiNote: string;
    vapiLink: string;
    damanTitle: string;
    damanSub: string;
    damanNote: string;
    damanLink: string;
    popularTitle: string;
    popularItems: string[];
    popularLink: string;
    faqEyebrow: string;
    faqTitle: string;
    faqSubtitle: string;
    faqHumanPrompt: string;
    faqHumanCta: string;
    faqs: Array<{ q: string; a: string }>;
    closingEyebrow: string;
    closingTitle: string;
    closingSubtitle: string;
    closingPrimaryCta: string;
    closingSecondaryCta: string;
    closingNote: string;
    sharePrompt: string;
    shareWhatsappCta: string;
    shareCopyCta: string;
    shareCopiedText: string;
    shareMessage: string;
  };
  pricingCalc: {
    eyebrow: string;
    title: string;
    subtitle: string;
    hubNote: string;
    calcTitle: string;
    calcSubtitle: string;
    presets: string[];
    bwPagesLabel: string;
    bwSidesLabel: string;
    colorSidesLabel: string;
    copiesLabel: string;
    bwSidesPrefix: string;
    colorSidesPrefix: string;
    perSide: string;
    estimateLabel: string;
    standardRateLabel: string;
    savePrefix: string;
    nextTierHintPrefix: string;
    nextTierHintSuffix: string;
    bestRateUnlocked: string;
    uploadCta: string;
    recalcNote: string;
    tiers: Array<{ id: number; range: string; bw: string; color: string; badge: string; width: string }>;
  };
}

export const COPY: Record<Lang, SiteCopy> = {
  en: {
    nav: {
      home: 'Home',
      howItWorks: 'How it works',
      howShort: 'How',
      prices: 'Prices',
      forShops: 'For shops',
      shopsShort: 'Shops',
      refer: 'Refer & Earn',
      faq: 'FAQ',
      about: 'About',
      contact: 'Contact',
      track: 'Track order',
      login: 'Login',
      account: 'Account',
      menu: 'Menu',
      startPrint: 'Upload & print',
      backToSite: 'Back to site',
      languageLabel: 'Language',
      regionLabel: 'Vapi & Daman',
    },
    footer: {
      taglineStart: 'Print for less.',
      taglineEnd: 'Delivered 24x7 in 15-45 mins.',
      blurb: '24x7 online xerox, colour printing, binding, and 15-45 minute doorstep delivery across Vapi and Daman, whether it is midnight or early morning.',
      colPrint: 'Print',
      colExplore: 'Explore',
      colLegal: 'Policies',
      admitCards: 'Admit cards',
      customPrints: 'Custom prints',
      walletLogin: 'Wallet & login',
      printingVapi: 'Printing in Vapi',
      printingDaman: 'Printing in Daman',
      forPrintShops: 'For print shops',
      referEarn: 'Refer & Earn',
      trackOrder: 'Track an order',
      aboutLink: 'About PrintKarr',
      contactLink: 'Contact & support',
      privacy: 'Privacy',
      terms: 'Terms',
      refunds: 'Refunds',
      shipping: 'Shipping',
      cookies: 'Cookies',
      seoLineTitle: 'Online Printout, 24x7 Xerox & Spiral Binding in Vapi & Daman:',
      seoLineBody: 'PDF printing online in Chala (396191), Gunjan, Vapi Station, ROFEL, Vapi GIDC (396195), Chanod, Salvav, Nani Daman (396210) & Moti Daman (396220). B&W xerox ₹3/side (₹1.50 on 500+ sides), Colour ₹6/side, Spiral ₹30, Admit Cards, Vapi GIDC GST bulk printing & ₹0 Chala pickup (10 AM to 10 PM).',
      top: 'Top',
    },
    home: {
      metaTitle: 'Online Printout & Xerox in Vapi & Daman ₹1.50 | PrintKarr',
      metaDescription: 'Online PDF printout, xerox & spiral binding in Vapi & Daman delivered in 15-45 mins (FREE ₹149+, ₹0 Chala 396191 pickup). B&W ₹1.50-₹3, Colour ₹6, GIDC GST.',
      heroEyebrow: '24x7 delivery in 15-45 mins · Even midnight or morning · Vapi & Daman',
      heroTitleLine1: 'Xerox & PDF prints below shop rates.',
      heroTitleLine2: 'Delivered in Vapi & Daman in 15-45 mins.',
      heroSubtitle: 'Upload your PDF, notes, or admit card anytime, whether it is midnight or 6 AM. We print crisp pages and deliver to your door in 15-45 minutes across Vapi & Daman for less than shop rates.',
      heroPrimaryCta: 'Upload PDF & order',
      heroSecondaryCta: 'See all print rates',
      heroProofLine: '24x7 delivery in 15-45 mins · B&W from ₹1.50/side (base ₹3) · Colour from ₹3.20/side (base ₹6) · No minimum order',
      heroVisualAlt: 'Stack of freshly printed study notes, colour chart page, spiral-bound project report, and kraft delivery parcel on a warm cream table',
      heroVisualCaption: 'Printed fresh & delivered 24x7 in 15-45 mins across Vapi & Daman',
      marqueeItems: [
        '24x7 delivery in 15-45 mins',
        'Midnight or morning doorstep dispatch',
        'B&W xerox from ₹1.50/side',
        'Colour prints from ₹3.20/side',
        'Spiral & thesis binding',
        'Admit cards (even 1 page)',
        'Free Chala hub pickup',
        'GST invoice available',
      ],
      marqueeCaption: 'Printed in Vapi · Delivered across Vapi & Daman',
      galleryEyebrow: 'What we print',
      galleryTitle: 'Everyday papers to bound reports.',
      gallerySubtitle: 'Send a 1-page admit card or a 300-page project file. Same clear rates, packed neatly for delivery.',
      galleryLink: 'Start your print order',
      galleryItems: [
        {
          title: 'Thesis & reports',
          meta: 'Spiral or hardcover · 75 / 100 GSM',
          price: 'B&W ₹1.50–₹3/side',
          image: '/images/gallery-thesis.png',
          alt: 'Spiral-bound A4 academic thesis book with clear cover and printed pages',
          ariaLabel: 'Order thesis and project report printing',
        },
        {
          title: 'Invitation cards',
          meta: 'Thick matte cards · Vapi & Daman',
          price: 'Custom quote',
          image: '/images/gallery-invitation.png',
          alt: 'Thick matte cream invitation cards beside an envelope with a vermilion seal',
          ariaLabel: 'Order invitation and greeting card printing',
        },
        {
          title: 'Colour posters',
          meta: 'Rich full-colour print · Custom sizes',
          price: 'From ₹20',
          image: '/images/gallery-poster.png',
          alt: 'Vibrant full-colour geometric art poster printed on matte paper',
          ariaLabel: 'Order colour poster printing',
        },
        {
          title: 'Brochures & catalogues',
          meta: 'Tri-fold, Bi-fold & flyers · Quote on Call / WhatsApp',
          price: 'Ask quote',
          image: '/images/gallery-brochures.png',
          alt: 'Freshly printed tri-fold and bi-fold commercial brochures on matte paper',
          ariaLabel: 'Ask quote for brochures and catalogues printing on Call or WhatsApp',
        },
      ],
      benefitsEyebrow: 'What you get with PrintKarr',
      benefitsTitle: 'Lower rates than the market, with zero counter wait.',
      benefitsSubtitle: 'No driving in traffic, no parking hassle, and no standing in line with a pen drive.',
      benefitsLink: 'See step-by-step how it works',
      benefits: [
        {
          num: '01',
          title: 'Pay less than local shop rates',
          body: 'B&W starts at ₹3/side and drops to ₹1.50/side on 500+ sides. Colour starts at ₹6/side and drops to ₹3.20/side. Students get B&W at ₹2/side.',
        },
        {
          num: '02',
          title: 'Delivered 24x7 in 15-45 mins, midnight or morning',
          body: 'Need notes at 2 AM or an admit card at 6 AM? Upload from anywhere and we print and deliver to your door in 15-45 minutes across Vapi & Daman. Even 1 page.',
        },
        {
          num: '03',
          title: 'Free reprint if anything is wrong',
          body: 'Missing page, smudged ink, or wrong binding? Report it within 48 hours of delivery and we reprint or refund it free.',
        },
      ],
      featuresEyebrow: 'Smart print controls',
      featuresTitle: 'Print only what you need, the way you want.',
      featuresSubtitle: 'Save money by marking only diagram pages as colour while keeping the rest in black and white.',
      featureMixedLabel: 'Mix B&W + colour in 1 PDF',
      featureMixedTitle: 'Stop paying colour rates for black-and-white pages',
      featureMixedBody: 'Upload one PDF and pick which specific page numbers need colour (₹6/side). Every remaining text page prints in B&W (₹3/side), and all pages count together toward bulk discounts.',
      featureMixedImgAlt: 'Fanned A4 printed sheets showing black-and-white pages mixed with two full-colour chart pages',
      featureMixedCaption: 'Example: 8 B&W pages + 2 colour pages in one upload',
      featureBindingLabel: 'Paper & finishing',
      featureBindingTitle: 'Paper and binding that last',
      featureBindingBody: 'Pick 75 GSM everyday copy paper, thicker 100 GSM bond paper, or Glossy Photo Paper (₹17/page · single-sided only, best for photos & images), plus staple, spiral, wiro, or hardcover binding.',
      featureBindingTags: ['75 GSM Copy', '100 GSM Bond', 'Glossy Photo ₹17/pg', 'Loose sheets', 'Corner staple', 'Spiral bind', 'Wiro bind', 'Hardcover thesis'],
      featureDeliveryLabel: '24x7 express dispatch',
      featureDeliveryTitle: 'Delivered in 15-45 mins, midnight to morning',
      featureDeliveryBody: 'We print and dispatch right away 24x7 across Vapi & Daman. See your exact delivery fee by distance from Chala before paying (or pick up for ₹0).',
      featureMilestones: [
        { step: '01 · Done', label: 'Order confirmed' },
        { step: '02 · Done', label: 'Printed & bound' },
        { step: '03 · Live', label: 'Out for delivery' },
        { step: '04 · Next', label: 'At your door' },
      ],
      plansEyebrow: 'Clear rates for everyone',
      plansTitle: 'Pay less as you print more.',
      plansSubtitle: 'No hidden fees and no coupon codes needed. Your discount applies automatically at checkout.',
      plansRateFootnote: 'Delivery starts at ₹20 (up to 2 km from Sarjan Residency, Chala) + ₹6/km beyond, or ₹0 for self-pickup. All prices include taxes.',
      plans: [
        {
          badge: 'Everyday & urgent',
          name: 'Pay per print',
          blurb: 'For admit cards, forms, resumes, or full study sets. Zero minimum pages.',
          prefix: 'B&W starts ₹3, drops to',
          price: '₹1.50',
          suffix: '/ side',
          features: [
            'B&W ₹3/side (drops to ₹1.50 on 500+ sides)',
            'Colour ₹6/side (drops to ₹3.20 on 500+ sides)',
            'Mix colour & B&W pages in one PDF',
            'Doorstep delivery or ₹0 Chala pickup',
          ],
          cta: 'Upload PDF & print',
          href: '/order',
        },
        {
          badge: 'Students & offices',
          highlight: 'Save up to 50%',
          name: 'Student & bulk batches',
          blurb: 'Share an order with classmates or print office manuals together to get lower rates.',
          prefix: 'Student B&W rate',
          price: '₹2.00',
          suffix: '/ side',
          features: [
            'Confirmed student rate: ₹2.00 B&W / ₹4.50 Colour',
            'Automatic bulk tiers start at just 50 sides (₹2.50)',
            'Spiral (+₹30), Wiro (+₹45) & Hardcover (+₹120)',
            'GST invoice with CGST/SGST split for companies',
          ],
          cta: 'Calculate your bill',
          href: '/printing-prices',
        },
      ],
      guaranteeEyebrow: 'Our promise',
      guaranteeQuote: '“Missing pages, a smudged sheet, or the wrong binding? We reprint it free.”',
      guaranteeCaption: 'PrintKarr Vapi & Daman',
      guaranteeNote: 'Report any print defect within 48 hours of delivery for a free reprint or full refund.',
      coverageEyebrow: 'Where we deliver',
      coverageTitle: 'Across Vapi and Daman.',
      coverageSubtitle: 'Printed at our Chala hub (Sarjan Residency, near Saga Casa) and delivered straight to your home, hostel, or factory gate.',
      vapiTitle: 'Vapi delivery zones',
      vapiSub: 'PIN 396191, 396193, 396195, 396145',
      vapiNote: 'Printing for a Vapi GIDC company?',
      vapiLink: 'See Vapi print guide',
      damanTitle: 'Daman delivery zones',
      damanSub: 'PIN 396210 & 396220',
      damanNote: 'Ordering from Nani or Moti Daman?',
      damanLink: 'See Daman print guide',
      popularTitle: 'Quick links & rates',
      popularItems: [
        'B&W prints from ₹1.50/side',
        'Colour prints from ₹3.20/side',
        'Spiral, wiro & thesis binding',
        'Exam admit card checklist',
        'GST tax invoices included',
      ],
      popularLink: 'See full rate list & calculator',
      faqEyebrow: 'Common questions',
      faqTitle: 'Clear answers before you order.',
      faqSubtitle: 'Everything a first-time buyer wants to know about prices, delivery, and file safety.',
      faqHumanPrompt: 'Need help with a big batch or urgent deadline?',
      faqHumanCta: 'Call or message our print desk',
      faqs: [
        {
          q: 'Why is PrintKarr cheaper and easier than a local xerox shop?',
          a: 'Our rates drop automatically when you print 50, 100, 200, or 500+ sides (down to ₹1.50/side for B&W and ₹3.20/side for colour), and you can mix B&W and colour pages inside one PDF so you never overpay. Plus you upload from your phone anytime instead of travelling and waiting in line.',
        },
        {
          q: 'Can I order just 1 or 2 pages like an admit card?',
          a: 'Yes. There is zero minimum order. Upload a 1-page admit card, resume, or ticket at any hour and get it delivered, or pick it up for ₹0 delivery fee from our Chala hub.',
        },
        {
          q: 'Do you really print and deliver 24x7, even at midnight or early morning?',
          a: 'Yes. We print and deliver your documents 24x7 across Vapi and Daman in 15 to 45 minutes, whether it is 2 AM or 6 AM. Night deliveries between 11:30 PM and 6:00 AM carry a flat ₹30 night-rider fee shown clearly before payment.',
        },
        {
          q: 'How much is the delivery charge?',
          a: 'Self-pickup from Sarjan Residency, Chala is ₹0. Local doorstep delivery starts at ₹20 (up to 2 km from Chala) plus ₹6/km beyond. Late-night orders (11:30 PM to 6 AM IST) carry a flat ₹30 night-rider fee, with zero surge fee at any daytime hour. You always see the exact total before paying.',
        },
        {
          q: 'How do I save more on a print order?',
          a: 'Combine your notes with a friend or order 2 copies together: hitting 50 sides drops B&W from ₹3.00 to ₹2.50/side, and 500 sides drops it to ₹1.50/side. Picking up at Chala also saves the delivery fee.',
        },
        {
          q: 'Are my PDF files safe after printing?',
          a: 'Yes. Files are used only to print your order and are automatically deleted after the retention window.',
        },
        {
          q: 'Where can I get spiral binding, colour PDF printouts, or exam admit cards near me in Vapi & Daman?',
          a: 'Upload your PDF right on PrintKarr for instant spiral binding (₹30), wiro binding (₹45), 75 or 100 GSM laser prints, or 1-page admit cards. We print at Sarjan Residency, Chala (Vapi 396191) and deliver in 15 to 45 minutes to Gunjan, Vapi Station, ROFEL, Vapi GIDC, Chanod, Nani Daman (396210) and Moti Daman (396220).',
        },
        {
          q: 'Do you provide GST tax invoices for Vapi GIDC bulk office and factory printing?',
          a: 'Yes. For Vapi GIDC, Sarigam, and Daman industrial units printing 500+ sides (₹1.50/side B&W, ₹3.20/side colour), SOP manuals, training booklets, or product catalogues, we issue proper GST invoices with CGST/SGST split and same-day factory gate delivery.',
        },
      ],
      closingEyebrow: '24x7 delivery in 15-45 mins',
      closingTitle: 'Upload anytime. Delivered in 15-45 mins.',
      closingSubtitle: 'Midnight exam print or 6 AM office file, get less-than-market rates and your exact bill before you pay a single rupee.',
      closingPrimaryCta: 'Upload PDF & order',
      closingSecondaryCta: 'Check price calculator',
      closingNote: 'Delivered 24x7 in 15-45 mins · No minimum order · Free reprint guarantee',
      sharePrompt: 'Printing notes with friends or classmates? Share PrintKarr to bundle 50+ or 500+ pages and pay up to 50% less per page:',
      shareWhatsappCta: 'Share on WhatsApp',
      shareCopyCta: 'Copy link',
      shareCopiedText: 'Link copied',
      shareMessage: 'PrintKarr Vapi & Daman: 24x7 print delivery in 15-45 mins (even midnight or morning). B&W from ₹1.50/side & Colour from ₹3.20/side: https://printkarr.in/',
    },
    pricingCalc: {
      eyebrow: 'Automatic volume savings',
      title: 'Print more, pay less per side.',
      subtitle: 'Bulk rates apply automatically across all pages and copies. No coupon code needed.',
      hubNote: 'Delivery is calculated by road distance from Sarjan Residency, near Saga Casa, Chala, Vapi. Self-pickup is ₹0.',
      calcTitle: 'Quick price calculator',
      calcSubtitle: 'Move the slider or type your pages to see your exact printing cost.',
      presets: ['25 sides', '100 sides', '250 sides', '500 sides'],
      bwPagesLabel: 'B&W pages',
      bwSidesLabel: 'B&W sides',
      colorSidesLabel: 'Colour sides',
      copiesLabel: 'Copies',
      bwSidesPrefix: 'B&W',
      colorSidesPrefix: 'Colour',
      perSide: '/ side',
      estimateLabel: 'Printing estimate',
      standardRateLabel: 'Base rate',
      savePrefix: 'Save',
      nextTierHintPrefix: 'Add',
      nextTierHintSuffix: 'more sides to drop your rate to',
      bestRateUnlocked: 'Lowest rate active (50% off base rate)',
      uploadCta: 'Upload your file & order',
      recalcNote: 'Final total updates automatically from your uploaded PDF pages before payment.',
      tiers: [
        { id: 0, range: '1–49 sides', bw: '₹3.00', color: '₹6.00', badge: 'Base', width: '100%' },
        { id: 1, range: '50–99 sides', bw: '₹2.50', color: '₹5.00', badge: '17% off', width: '83%' },
        { id: 2, range: '100–199 sides', bw: '₹2.20', color: '₹4.50', badge: '27% off', width: '73%' },
        { id: 3, range: '200–499 sides', bw: '₹1.90', color: '₹3.80', badge: '37% off', width: '63%' },
        { id: 4, range: '500+ sides', bw: '₹1.50', color: '₹3.20', badge: '50% off', width: '50%' },
      ],
    },
  },
  gu: {
    nav: {
      home: 'હોમ',
      howItWorks: 'કેવી રીતે કામ કરે છે',
      howShort: 'રીત',
      prices: 'ભાવ લિસ્ટ',
      forShops: 'દુકાનો માટે',
      shopsShort: 'દુકાન',
      refer: 'રેફર અને કમાઓ',
      faq: 'પ્રશ્નો',
      about: 'અમારા વિશે',
      contact: 'સંપર્ક',
      track: 'ઓર્ડર ટ્રેક',
      login: 'લોગિન',
      account: 'એકાઉન્ટ',
      menu: 'મેનૂ',
      startPrint: 'અપલોડ અને પ્રિન્ટ',
      backToSite: 'સાઇટ પર જાઓ',
      languageLabel: 'ભાષા',
      regionLabel: 'વાપી અને દમણ',
    },
    footer: {
      taglineStart: 'ઓછા ભાવે પ્રિન્ટ.',
      taglineEnd: '24x7 માત્ર 15-45 મિનિટમાં ડિલિવરી.',
      blurb: 'વાપી અને દમણમાં 24x7 ઓનલાઇન ઝેરોક્ષ, કલર પ્રિન્ટ, બાઈન્ડિંગ અને અડધી રાત હોય કે સવાર, 15-45 મિનિટમાં સીધી ઘરે ડિલિવરી.',
      colPrint: 'પ્રિન્ટ',
      colExplore: 'માહિતી',
      colLegal: 'નિયમો',
      admitCards: 'એડમિટ કાર્ડ',
      customPrints: 'કસ્ટમ પ્રિન્ટ',
      walletLogin: 'વોલેટ અને લોગિન',
      printingVapi: 'વાપીમાં પ્રિન્ટિંગ',
      printingDaman: 'દમણમાં પ્રિન્ટિંગ',
      forPrintShops: 'પ્રિન્ટ દુકાનો માટે',
      referEarn: 'રેફર અને કમાઓ',
      trackOrder: 'ઓર્ડર ટ્રેક કરો',
      aboutLink: 'PrintKarr વિશે',
      contactLink: 'સંપર્ક અને મદદ',
      privacy: 'પ્રાઇવસી',
      terms: 'શરતો',
      refunds: 'રિફંડ',
      shipping: 'ડિલિવરી',
      cookies: 'કુકીઝ',
      seoLineTitle: 'વાપી અને દમણમાં 24x7 ઓનલાઇન ઝેરોક્ષ અને 15-45 મિનિટમાં ડિલિવરી:',
      seoLineBody: 'ઓનલાઇન ઓર્ડર 24x7 · વાપી અને દમણમાં 15-45 મિનિટમાં ડિલિવરી (રાત્રે 11:30–6 વાગ્યે +₹30 નાઈટ રાઈડર) · B&W ₹3/સાઈડ (500+ સાઈડ પર ₹1.50) · કલર ₹6/સાઈડ (500+ સાઈડ પર ₹3.20) · ચાલા હબ પર ₹0 પિકઅપ (સવારે 10 થી રાત્રે 10).',
      top: 'ઉપર જાઓ',
    },
    home: {
      metaTitle: 'વાપી અને દમણ ઝેરોક્ષ, પ્રિન્ટ અને બાઈન્ડિંગ | PrintKarr',
      metaDescription: 'વાપી અને દમણમાં 15-45 મિનિટમાં ડિલિવરી (₹149+ ફ્રી) અથવા ચાલા હબ પિકઅપ ₹0 (10 AM–10 PM). B&W ₹3/સાઈડ (500+ પર ₹1.50), કલર ₹6 (500+ પર ₹3.20), સ્પાયરલ ₹30.',
      heroEyebrow: '24x7 ડિલિવરી 15-45 મિનિટમાં · અડધી રાત હોય કે સવાર · વાપી અને દમણ',
      heroTitleLine1: 'દુકાન કરતા ઓછા ભાવે ઝેરોક્ષ અને PDF પ્રિન્ટ.',
      heroTitleLine2: 'વાપી અને દમણમાં 15-45 મિનિટમાં ડિલિવરી.',
      heroSubtitle: 'અડધી રાત હોય કે વહેલી સવાર, ગમે ત્યારે PDF કે ફોટો અપલોડ કરો. અમે વાપી અને દમણમાં 15-45 મિનિટમાં ચોખ્ખી પ્રિન્ટ તમારા ઘરે પહોંચાડીએ છીએ, બજાર કરતા ઓછા ભાવે.',
      heroPrimaryCta: 'PDF અપલોડ અને ઓર્ડર કરો',
      heroSecondaryCta: 'બધા પ્રિન્ટ ભાવ જુઓ',
      heroProofLine: '24x7 ડિલિવરી 15-45 મિનિટમાં · B&W ₹1.50/સાઈડથી (બેઝ ₹3) · કલર ₹3.20/સાઈડથી (બેઝ ₹6) · મિનિમમ ઓર્ડર નહીં',
      heroVisualAlt: 'ક્રીમ ટેબલ પર તાજી પ્રિન્ટ થયેલી નોટ્સ, કલર ચાર્ટ પેજ, સ્પાયરલ પ્રોજેક્ટ રિપોર્ટ અને ડિલિવરી પાર્સલ',
      heroVisualCaption: 'સારો કાગળ અને અડધી રાતે કે સવારે 15-45 મિનિટમાં 24x7 ઘરે ડિલિવરી',
      marqueeItems: [
        '24x7 ડિલિવરી 15-45 મિનિટમાં',
        'અડધી રાત હોય કે સવાર, તરત ડિલિવરી',
        'B&W ઝેરોક્ષ ₹1.50/સાઈડથી',
        'કલર પ્રિન્ટ ₹3.20/સાઈડથી',
        'સ્પાયરલ અને થીસીસ બાઈન્ડિંગ',
        'એડમિટ કાર્ડ (1 પેજ પણ ચાલે)',
        'ચાલા હબ પર ₹0 પિકઅપ',
        'GST બિલ ઉપલબ્ધ',
      ],
      marqueeCaption: 'વાપીમાં પ્રિન્ટ · વાપી અને દમણમાં ઘરે ડિલિવરી',
      galleryEyebrow: 'અમે શું પ્રિન્ટ કરીએ છીએ',
      galleryTitle: 'રોજિંદા કાગળથી લઈને બાઉન્ડ રિપોર્ટ સુધી.',
      gallerySubtitle: '1 પેજનું એડમિટ કાર્ડ હોય કે 300 પેજની પ્રોજેક્ટ ફાઇલ, સરળ ભાવ અને સાચવીને પેકિંગ.',
      galleryLink: 'તમારો પ્રિન્ટ ઓર્ડર શરૂ કરો',
      galleryItems: [
        {
          title: 'થીસીસ અને રિપોર્ટ',
          meta: 'સ્પાયરલ કે હાર્ડકવર · 75 / 100 GSM',
          price: 'B&W ₹1.50–₹3/સાઈડ',
          image: '/images/gallery-thesis.png',
          alt: 'સ્પાયરલ બાઈન્ડિંગ કરેલો A4 કોલેજ પ્રોજેક્ટ રિપોર્ટ',
          ariaLabel: 'થીસીસ અને પ્રોજેક્ટ રિપોર્ટ પ્રિન્ટ ઓર્ડર કરો',
        },
        {
          title: 'આમંત્રણ કાર્ડ',
          meta: 'જાડું મેટ કાર્ડ · વાપી અને દમણ',
          price: 'કસ્ટમ ભાવ',
          image: '/images/gallery-invitation.png',
          alt: 'નારંગી સીલવાળા કવર સાથે જાડા મેટ આમંત્રણ કાર્ડ',
          ariaLabel: 'આમંત્રણ કાર્ડ પ્રિન્ટ ઓર્ડર કરો',
        },
        {
          title: 'કલર પોસ્ટર',
          meta: 'ફુલ કલર પ્રિન્ટ · મનપસંદ સાઈઝ',
          price: '₹20 થી શરૂ',
          image: '/images/gallery-poster.png',
          alt: 'મેટ પેપર પર પ્રિન્ટ કરેલું કલર પોસ્ટર',
          ariaLabel: 'કલર પોસ્ટર પ્રિન્ટ ઓર્ડર કરો',
        },
        {
          title: 'બ્રોશર અને કેટલોગ',
          meta: 'ટ્રાય-ફોલ્ડ, બાય-ફોલ્ડ અને ફ્લાયર્સ · કૉલ / WhatsApp પર ભાવ પૂછો',
          price: 'કસ્ટમ ભાવ',
          image: '/images/gallery-brochures.png',
          alt: 'મેટ પેપર પર પ્રિન્ટ કરેલા ટ્રાય-ફોલ્ડ અને બાય-ફોલ્ડ બિઝનેસ બ્રોશર',
          ariaLabel: 'બ્રોશર પ્રિન્ટિંગ માટે કૉલ કે WhatsApp પર ભાવ પૂછો',
        },
      ],
      benefitsEyebrow: 'PrintKarr થી તમને શું મળે છે',
      benefitsTitle: 'બજાર કરતા ઓછો ભાવ, અને લાઈનમાં ઊભા રહેવાની ઝંઝટ નહીં.',
      benefitsSubtitle: 'ટ્રાફિકમાં ધક્કા નહીં, પાર્કિંગની ચિંતા નહીં, અને પેનડ્રાઈવ લઈને રાહ જોવાની જરૂર નહીં.',
      benefitsLink: 'ઓર્ડર કેવી રીતે કરવો તે જુઓ',
      benefits: [
        {
          num: '01',
          title: 'દુકાન કરતા ઓછા ભાવે પ્રિન્ટ',
          body: 'B&W ₹3/સાઈડથી શરૂ થાય છે અને 500+ સાઈડ પર ₹1.50/સાઈડ થાય છે. કલર ₹6/સાઈડથી ₹3.20/સાઈડ સુધી ઘટે છે. વિદ્યાર્થીઓ માટે B&W ₹2/સાઈડ.',
        },
        {
          num: '02',
          title: 'અડધી રાતે કે સવારે, 15-45 મિનિટમાં 24x7 ડિલિવરી',
          body: 'રાત્રે 2 વાગ્યે નોટ્સ જોઈએ કે સવારે 6 વાગ્યે એડમિટ કાર્ડ? ગમે ત્યારે અપલોડ કરો અને વાપી તથા દમણમાં 15-45 મિનિટમાં ઘરે ડિલિવરી મેળવો. 1 પેજ પણ મંગાવી શકો.',
        },
        {
          num: '03',
          title: 'પ્રિન્ટ ખરાબ હોય તો ફ્રી રિપ્રિન્ટ',
          body: 'પેજ ખૂટે, શાહી ફેલાય કે બાઈન્ડિંગ ખોટું હોય? ડિલિવરીના 48 કલાકમાં જણાવો, અમે ફ્રીમાં ફરી પ્રિન્ટ કે રિફંડ આપીશું.',
        },
      ],
      featuresEyebrow: 'સરળ પ્રિન્ટ કંટ્રોલ',
      featuresTitle: 'જેટલું જરૂરી હોય તેટલું જ કલર પ્રિન્ટ કરાવો.',
      featuresSubtitle: 'એક જ PDF માં ફક્ત ચાર્ટ કે ફોટાના પેજ કલર રાખો અને બાકીના બધા પેજ B&W માં પ્રિન્ટ કરાવી પૈસા બચાવો.',
      featureMixedLabel: '1 PDF માં B&W + કલર બંને',
      featureMixedTitle: 'બ્લેક-એન્ડ-વ્હાઇટ પેજ માટે કલરનો ભાવ ન ચૂકવો',
      featureMixedBody: 'એક PDF અપલોડ કરો અને ફક્ત કલર પેજ નંબર પસંદ કરો (₹6/સાઈડ). બાકીના પેજ ₹3/સાઈડમાં પ્રિન્ટ થશે, અને બધા પેજ મળીને બલ્ક ડિસ્કાઉન્ટ મળશે.',
      featureMixedImgAlt: 'બ્લેક-એન્ડ-વ્હાઇટ પેજ સાથે બે કલર ચાર્ટ પેજવાળી પ્રિન્ટેડ શીટ્સ',
      featureMixedCaption: 'ઉદાહરણ: એક જ ફાઇલમાં 8 B&W પેજ + 2 કલર પેજ',
      featureBindingLabel: 'કાગળ અને બાઈન્ડિંગ',
      featureBindingTitle: 'મજબૂત કાગળ અને સાફ બાઈન્ડિંગ',
      featureBindingBody: 'રોજિંદા 75 GSM કાગળ, જાડા 100 GSM બોન્ડ પેપર અથવા ગ્લોસી ફોટો પેપર (₹17/પેજ · ફક્ત સિંગલ-સાઈડ, ફોટા માટે શ્રેષ્ઠ) સાથે સ્ટેપલ, સ્પાયરલ, વાયરો કે હાર્ડકવર બાઈન્ડિંગ પસંદ કરો.',
      featureBindingTags: ['75 GSM કોપી', '100 GSM બોન્ડ', 'ગ્લોસી ફોટો ₹17/પેજ', 'લૂઝ શીટ', 'કોર્નર સ્ટેપલ', 'સ્પાયરલ બાઈન્ડ', 'વાયરો બાઈન્ડ', 'હાર્ડકવર થીસીસ'],
      featureDeliveryLabel: '24x7 ઝડપી ડિલિવરી',
      featureDeliveryTitle: 'અડધી રાત હોય કે સવાર, 15-45 મિનિટમાં ડિલિવરી',
      featureDeliveryBody: 'દિવસ હોય કે રાત, અમે ઓર્ડર તરત પ્રિન્ટ કરી 15-45 મિનિટમાં પહોંચાડીએ છીએ. પેમેન્ટ પહેલા ચાલા હબથી પાક્કો ડિલિવરી ચાર્જ જુઓ, અથવા ₹0 માં જાતે લઈ જાઓ.',
      featureMilestones: [
        { step: '01 · પૂર્ણ', label: 'ઓર્ડર કન્ફર્મ' },
        { step: '02 · પૂર્ણ', label: 'પ્રિન્ટ અને બાઈન્ડ' },
        { step: '03 · લાઈવ', label: 'ડિલિવરી માટે રવાના' },
        { step: '04 · આગળ', label: 'તમારા દરવાજે' },
      ],
      plansEyebrow: 'બધા માટે સરળ ભાવ',
      plansTitle: 'જેટલા વધુ પેજ, એટલો ઓછો ભાવ.',
      plansSubtitle: 'કોઈ છુપો ચાર્જ કે કૂપન કોડની ઝંઝટ નહીં. ચેકઆઉટ પર ડિસ્કાઉન્ટ આપોઆપ લાગુ થાય છે.',
      plansRateFootnote: 'ડિલિવરી ચાલા હબથી 2 km સુધી ₹20 + ત્યારબાદ ₹6/km, અથવા સેલ્ફ-પિકઅપ ₹0. બધા ભાવમાં ટેક્સ સામેલ છે.',
      plans: [
        {
          badge: 'રોજિંદા અને તાત્કાલિક',
          name: 'પ્રિન્ટ મુજબ ચૂકવો',
          blurb: 'એડમિટ કાર્ડ, ફોર્મ, રિઝ્યુમે કે નોટ્સ માટે. મિનિમમ પેજની કોઈ શરત નહીં.',
          prefix: 'B&W ₹3 થી ઘટીને',
          price: '₹1.50',
          suffix: '/ સાઈડ',
          features: [
            'B&W ₹3/સાઈડ (500+ સાઈડ પર ₹1.50)',
            'કલર ₹6/સાઈડ (500+ સાઈડ પર ₹3.20)',
            'એક PDF માં B&W અને કલર અલગ પસંદ કરો',
            'ઘરે ડિલિવરી અથવા ₹0 ચાલા પિકઅપ',
          ],
          cta: 'PDF અપલોડ કરો',
          href: '/gu/order',
        },
        {
          badge: 'વિદ્યાર્થીઓ અને ઓફિસ',
          highlight: '50% સુધી બચત',
          name: 'વિદ્યાર્થી અને બલ્ક ઓર્ડર',
          blurb: 'મિત્રો સાથે મળીને નોટ્સ પ્રિન્ટ કરાવો અથવા ઓફિસ ફાઈલો એકસાથે આપી વધુ બચત મેળવો.',
          prefix: 'વિદ્યાર્થી B&W ભાવ',
          price: '₹2.00',
          suffix: '/ સાઈડ',
          features: [
            'વિદ્યાર્થી દર: B&W ₹2.00 / કલર ₹4.50',
            'માત્ર 50 સાઈડથી જ બલ્ક ડિસ્કાઉન્ટ શરૂ (₹2.50)',
            'સ્પાયરલ (+₹30), વાયરો (+₹45), હાર્ડકવર (+₹120)',
            'કંપનીઓ માટે CGST/SGST સાથે પાક્કું GST બિલ',
          ],
          cta: 'બિલ કેલ્ક્યુલેટર જુઓ',
          href: '/gu/printing-prices',
        },
      ],
      guaranteeEyebrow: 'અમારી ખાતરી',
      guaranteeQuote: '“પેજ ખૂટતું હોય, પ્રિન્ટ ઝાંખી હોય કે બાઈન્ડિંગ ખોટું હોય તો અમે ફ્રીમાં ફરી પ્રિન્ટ કરી આપીએ છીએ.”',
      guaranteeCaption: 'PrintKarr વાપી અને દમણ',
      guaranteeNote: 'ડિલિવરીના 48 કલાકમાં ખામી જણાવો અને ફ્રી રિપ્રિન્ટ અથવા પૂરું રિફંડ મેળવો.',
      coverageEyebrow: 'ડિલિવરી વિસ્તારો',
      coverageTitle: 'વાપી થી દમણ સુધી.',
      coverageSubtitle: 'ચાલા હબ (સર્જન રેસિડેન્સી, સાગા કાસા પાસે) થી પ્રિન્ટ થઈને સીધું તમારા ઘર, હોસ્ટેલ કે ફેક્ટરી ગેટ પર.',
      vapiTitle: 'વાપી ડિલિવરી વિસ્તારો',
      vapiSub: 'પિનકોડ 396191, 396193, 396195, 396145',
      vapiNote: 'વાપી GIDC કંપની માટે પ્રિન્ટિંગ જોઈએ છે?',
      vapiLink: 'વાપી માહિતી જુઓ',
      damanTitle: 'દમણ ડિલિવરી વિસ્તારો',
      damanSub: 'પિનકોડ 396210 અને 396220',
      damanNote: 'નાની કે મોટી દમણમાં ડિલિવરી જોઈએ છે?',
      damanLink: 'દમણ માહિતી જુઓ',
      popularTitle: 'મુખ્ય ભાવ અને સુવિધા',
      popularItems: [
        'B&W પ્રિન્ટ ₹1.50/સાઈડથી',
        'કલર પ્રિન્ટ ₹3.20/સાઈડથી',
        'સ્પાયરલ, વાયરો અને થીસીસ બાઈન્ડિંગ',
        'પરીક્ષાના એડમિટ કાર્ડ પ્રિન્ટ',
        'GST ટેક્સ બિલ ઉપલબ્ધ',
      ],
      popularLink: 'પૂરું ભાવ લિસ્ટ અને કેલ્ક્યુલેટર જુઓ',
      faqEyebrow: 'સામાન્ય પ્રશ્નો',
      faqTitle: 'ઓર્ડર કરતા પહેલા સ્પષ્ટ જવાબો.',
      faqSubtitle: 'ભાવ, ડિલિવરી અને ફાઈલ સુરક્ષા વિશે નવા ગ્રાહકોના મુખ્ય સવાલો.',
      faqHumanPrompt: 'મોટા ઓર્ડર કે તાત્કાલિક કામ માટે મદદ જોઈએ છે?',
      faqHumanCta: 'અમારી ટીમને ફોન કે મેસેજ કરો',
      faqs: [
        {
          q: 'PrintKarr સ્થાનિક ઝેરોક્ષ દુકાન કરતા સસ્તું અને સરળ કેમ છે?',
          a: 'અહીં 50, 100, 200 કે 500+ સાઈડ પર ભાવ આપોઆપ ઘટીને B&W ₹1.50 અને કલર ₹3.20 સુધી થઈ જાય છે. ઉપરાંત એક જ PDF માં જરૂરી પેજ જ કલર રાખી શકાય છે, અને દુકાને ગયા વગર ઘરે બેઠા ઓર્ડર થાય છે.',
        },
        {
          q: 'શું હું માત્ર 1 કે 2 પેજ (જેમ કે એડમિટ કાર્ડ) પ્રિન્ટ કરાવી શકું?',
          a: 'હા, કોઈ મિનિમમ ઓર્ડર નથી. 1 પેજનું એડમિટ કાર્ડ કે રિઝ્યુમે પણ ઓર્ડર કરી શકો છો અને ચાલા હબ પરથી ₹0 ડિલિવરી ફી માં લઈ શકો છો.',
        },
        {
          q: 'શું તમે અડધી રાતે કે વહેલી સવારે પણ 24x7 ડિલિવરી કરો છો?',
          a: 'હા. વાપી અને દમણમાં અમે 24x7 દિવસ-રાત પ્રિન્ટ કરીને માત્ર 15 થી 45 મિનિટમાં ઘરે પહોંચાડીએ છીએ, ભલે રાતના 2 વાગ્યા હોય કે સવારના 6. રાત્રે 11:30 થી 6:00 વચ્ચે ફ્લેટ ₹30 નાઈટ-રાઈડર ચાર્જ લાગે છે જે પેમેન્ટ પહેલા દેખાય છે.',
        },
        {
          q: 'ડિલિવરી ચાર્જ કેટલો લાગે છે?',
          a: 'ચાલા હબથી જાતે પિકઅપ કરવાનો ચાર્જ ₹0 છે. ઘરે ડિલિવરી 2 km સુધી ₹20 અને ત્યારબાદ ₹6/km છે. દિવસમાં કોઈ સર્જ ચાર્જ નથી; માત્ર રાત્રે 11:30 થી 6:00 વચ્ચે ₹30 નાઈટ-રાઈડર ચાર્જ લાગે છે, જે પેમેન્ટ પહેલા ચોખ્ખો દેખાય છે.',
        },
        {
          q: 'ઓર્ડરમાં વધુ બચત કેવી રીતે થાય?',
          a: 'મિત્રોની નોટ્સ સાથે મળીને પ્રિન્ટ કરાવો અથવા 2 કોપી ઓર્ડર કરો: 50 સાઈડ થતા જ B&W ₹3 થી ઘટીને ₹2.50 અને 500 સાઈડ પર ₹1.50 થઈ જાય છે.',
        },
        {
          q: 'શું મારી અપલોડ કરેલી PDF ફાઇલ સુરક્ષિત રહે છે?',
          a: 'હા. તમારી ફાઇલ ફક્ત પ્રિન્ટિંગ માટે વપરાય છે અને ઓર્ડર પૂર્ણ થયા પછી આપોઆપ ડિલીટ થઈ જાય છે.',
        },
      ],
      closingEyebrow: '24x7 માત્ર 15-45 મિનિટમાં ડિલિવરી',
      closingTitle: 'ગમે ત્યારે અપલોડ કરો. 15-45 મિનિટમાં ઘરે મેળવો.',
      closingSubtitle: 'અડધી રાત હોય કે વહેલી સવાર, બજાર કરતા ઓછા ભાવે પ્રિન્ટ કરાવો. એક રૂપિયો ચૂકવતા પહેલા પાક્કું બિલ જુઓ.',
      closingPrimaryCta: 'PDF અપલોડ અને ઓર્ડર કરો',
      closingSecondaryCta: 'ભાવ કેલ્ક્યુલેટર જુઓ',
      closingNote: '24x7 ડિલિવરી 15-45 મિનિટમાં · મિનિમમ ઓર્ડર નહીં · ફ્રી રિપ્રિન્ટ ગેરંટી',
      sharePrompt: 'મિત્રો કે ક્લાસમેટ્સ સાથે નોટ્સ પ્રિન્ટ કરાવો છો? PrintKarr શેર કરો અને 50+ કે 500+ પેજ પર 50% સુધી બચત કરો:',
      shareWhatsappCta: 'WhatsApp પર શેર કરો',
      shareCopyCta: 'લિંક કોપી કરો',
      shareCopiedText: 'લિંક કોપી થઈ ગઈ',
      shareMessage: 'PrintKarr વાપી અને દમણ: અડધી રાતે કે સવારે પણ 15-45 મિનિટમાં 24x7 પ્રિન્ટ ડિલિવરી. B&W ₹1.50/સાઈડથી અને કલર ₹3.20/સાઈડથી: https://printkarr.in/gu',
    },
    pricingCalc: {
      eyebrow: 'વધુ પેજ પર આપોઆપ બચત',
      title: 'વધુ પ્રિન્ટ કરાવો, પેજ દીઠ ઓછું ચૂકવો.',
      subtitle: 'પેજ અને કોપી વધતા બલ્ક ભાવ આપોઆપ લાગુ થાય છે. કોઈ કૂપન કોડની જરૂર નથી.',
      hubNote: 'ડિલિવરી ચાર્જ સર્જન રેસિડેન્સી, સાગા કાસા પાસે, ચાલા, વાપીથી અંતર મુજબ ગણાય છે. જાતે પિકઅપ ₹0.',
      calcTitle: 'ઝડપી ભાવ કેલ્ક્યુલેટર',
      calcSubtitle: 'સ્લાઇડર ફેરવો અથવા પેજ લખીને તરત અંદાજિત બિલ જુઓ.',
      presets: ['25 સાઈડ', '100 સાઈડ', '250 સાઈડ', '500 સાઈડ'],
      bwPagesLabel: 'B&W પેજ',
      bwSidesLabel: 'B&W સાઈડ',
      colorSidesLabel: 'કલર સાઈડ',
      copiesLabel: 'કોપી',
      bwSidesPrefix: 'B&W',
      colorSidesPrefix: 'કલર',
      perSide: '/ સાઈડ',
      estimateLabel: 'અંદાજિત પ્રિન્ટ ખર્ચ',
      standardRateLabel: 'બેઝ ભાવ',
      savePrefix: 'બચત',
      nextTierHintPrefix: 'વધુ',
      nextTierHintSuffix: 'સાઈડ ઉમેરો તો ભાવ ઘટીને થશે',
      bestRateUnlocked: 'સૌથી ઓછો ભાવ ચાલુ છે (50% બચત)',
      uploadCta: 'ફાઇલ અપલોડ કરી ઓર્ડર કરો',
      recalcNote: 'અપલોડ કરેલી PDF ના સાચા પેજ મુજબ ફાઈનલ બિલ પેમેન્ટ પહેલા દેખાશે.',
      tiers: [
        { id: 0, range: '1–49 સાઈડ', bw: '₹3.00', color: '₹6.00', badge: 'બેઝ', width: '100%' },
        { id: 1, range: '50–99 સાઈડ', bw: '₹2.50', color: '₹5.00', badge: '17% બચત', width: '83%' },
        { id: 2, range: '100–199 સાઈડ', bw: '₹2.20', color: '₹4.50', badge: '27% બચત', width: '73%' },
        { id: 3, range: '200–499 સાઈડ', bw: '₹1.90', color: '₹3.80', badge: '37% બચત', width: '63%' },
        { id: 4, range: '500+ સાઈડ', bw: '₹1.50', color: '₹3.20', badge: '50% બચત', width: '50%' },
      ],
    },
  },
  hinglish: {
    nav: {
      home: 'Home',
      howItWorks: 'Kaise kaam karta hai',
      howShort: 'Kaise',
      prices: 'Rates',
      forShops: 'Shops ke liye',
      shopsShort: 'Shops',
      refer: 'Refer & Earn',
      faq: 'FAQ',
      about: 'Hamare baare mein',
      contact: 'Contact',
      track: 'Order track',
      login: 'Login',
      account: 'Account',
      menu: 'Menu',
      startPrint: 'Upload & print',
      backToSite: 'Site par wapas',
      languageLabel: 'Bhasha',
      regionLabel: 'Vapi aur Daman',
    },
    footer: {
      taglineStart: 'Market se kam rate.',
      taglineEnd: '24x7 sirf 15-45 mins mein delivery.',
      blurb: 'Vapi aur Daman mein 24x7 online xerox, colour print, binding aur chahe aadhi raat ho ya subah, 15-45 minutes mein seedha ghar par delivery.',
      colPrint: 'Print',
      colExplore: 'Dekhein',
      colLegal: 'Rules',
      admitCards: 'Admit card',
      customPrints: 'Custom print',
      walletLogin: 'Wallet aur login',
      printingVapi: 'Vapi mein printing',
      printingDaman: 'Daman mein printing',
      forPrintShops: 'Print shops ke liye',
      referEarn: 'Refer & Earn',
      trackOrder: 'Order track karo',
      aboutLink: 'PrintKarr ke baare mein',
      contactLink: 'Contact aur help',
      privacy: 'Privacy',
      terms: 'Terms',
      refunds: 'Refunds',
      shipping: 'Delivery',
      cookies: 'Cookies',
      seoLineTitle: 'Vapi & Daman mein 24x7 online xerox aur 15-45 mins delivery:',
      seoLineBody: '24x7 online ordering · 15-45 mins delivery in Vapi & Daman (11:30 PM–6 AM +₹30 night rider) · B&W ₹3/side (500+ sides ₹1.50) · Colour ₹6/side (500+ sides ₹3.20) · Chala hub pickup ₹0 (10 AM–10 PM).',
      top: 'Upar jao',
    },
    home: {
      metaTitle: 'Xerox & Print Delivery Vapi, Daman from ₹3 | PrintKarr',
      metaDescription: 'Upload PDF in 30s — 15-45 mins delivery in Vapi & Daman (free ₹149+) ya ₹0 Chala pickup (10 AM–10 PM). B&W ₹3 (500+ sides ₹1.50), Colour ₹6.',
      heroEyebrow: '24x7 delivery 15-45 mins mein · Chahe aadhi raat ho ya subah · Vapi & Daman',
      heroTitleLine1: 'Market se kam rate par print.',
      heroTitleLine2: '24x7 delivery, 15-45 mins mein.',
      heroSubtitle: 'Chahe aadhi raat ho ya subah ke 6 baje, kabhi bhi PDF, notes ya admit card upload karo. Hum Vapi & Daman mein 15-45 minutes ke andar aapke ghar pahunchate hain, market se kam rate mein.',
      heroPrimaryCta: 'PDF upload aur order karo',
      heroSecondaryCta: 'Saare print rates dekho',
      heroProofLine: '24x7 delivery (15-45 mins) · B&W ₹1.50/side se · Colour ₹3.20/side se · Koi minimum order nahi',
      heroVisualAlt: 'Cream desk par fresh print kiye gaye study notes, colour chart page, spiral project report aur kraft delivery parcel',
      heroVisualCaption: 'Clean print aur aadhi raat ya subah, 15-45 mins mein 24x7 delivery',
      marqueeItems: [
        '24x7 delivery 15-45 mins mein',
        'Aadhi raat ho ya subah, turant delivery',
        'B&W xerox ₹1.50/side se',
        'Colour print ₹3.20/side se',
        'Spiral aur thesis binding',
        'Admit card (1 page bhi chalega)',
        'Chala hub se ₹0 pickup',
        'GST bill milta hai',
      ],
      marqueeCaption: 'Vapi mein print · Poore Vapi aur Daman mein delivery',
      galleryEyebrow: 'Hum kya print karte hain',
      galleryTitle: 'Roz ke notes se lekar bound reports tak.',
      gallerySubtitle: 'Chahe 1 page ka admit card ho ya 300 page ki project file, wahi saaf rate aur neat packing.',
      galleryLink: 'Apna print order shuru karo',
      galleryItems: [
        {
          title: 'Thesis aur reports',
          meta: 'Spiral ya hardcover · 75 / 100 GSM',
          price: 'B&W ₹1.50–₹3/side',
          image: '/images/gallery-thesis.png',
          alt: 'Spiral binding wali A4 academic thesis book aur printed pages',
          ariaLabel: 'Thesis aur project report print order karo',
        },
        {
          title: 'Invitation cards',
          meta: 'Thick matte cards · Vapi & Daman',
          price: 'Custom quote',
          image: '/images/gallery-invitation.png',
          alt: 'Orange seal wale envelope ke saath thick matte cream invitation cards',
          ariaLabel: 'Invitation card print order karo',
        },
        {
          title: 'Colour posters',
          meta: 'Full colour print · Custom sizes',
          price: '₹20 se shuru',
          image: '/images/gallery-poster.png',
          alt: 'Matte paper par print hua bright full-colour poster',
          ariaLabel: 'Colour poster print order karo',
        },
        {
          title: 'Brochures & catalogues',
          meta: 'Tri-fold, Bi-fold & flyers · Call / WhatsApp par quote poochein',
          price: 'Ask quote',
          image: '/images/gallery-brochures.png',
          alt: 'Matte paper par print kiye hue tri-fold aur bi-fold commercial brochures',
          ariaLabel: 'Brochures printing ke liye Call ya WhatsApp par quote poochein',
        },
      ],
      benefitsEyebrow: 'PrintKarr se aapko kya milta hai',
      benefitsTitle: 'Market se kam rate, aur dukaan ki line se chhutkara.',
      benefitsSubtitle: 'Na traffic mein jaana, na parking ki tension, na pen drive lekar counter par wait karna.',
      benefitsLink: 'Order kaise hota hai dekho',
      benefits: [
        {
          num: '01',
          title: 'Local market se kam print rates',
          body: 'B&W ₹3/side se shuru hokar 500+ sides par ₹1.50/side ho jata hai. Colour ₹6/side se ₹3.20/side tak ghat-ta hai. Students ke liye B&W ₹2/side.',
        },
        {
          num: '02',
          title: 'Aadhi raat ho ya subah, 24x7 delivery 15-45 mins mein',
          body: 'Raat 2 baje notes chahiye hon ya subah 6 baje admit card? Kabhi bhi upload karo, hum 15-45 minutes ke andar Vapi & Daman mein aapke ghar pahuncha denge. 1 page bhi chalega.',
        },
        {
          num: '03',
          title: 'Print galat aaye toh free reprint',
          body: 'Page missing ho, ink faili ho ya binding galat ho? Delivery ke 48 hours mein batao, hum free mein dubara print ya full refund denge.',
        },
      ],
      featuresEyebrow: 'Smart print controls',
      featuresTitle: 'Jitna zaroori ho sirf utna hi colour print karvao.',
      featuresSubtitle: 'Ek hi PDF mein sirf diagram ya photo wale pages colour select karo, baaki sab B&W mein print karva ke paise bachao.',
      featureMixedLabel: '1 PDF mein B&W + colour dono',
      featureMixedTitle: 'Black-and-white pages par colour ka paisa mat do',
      featureMixedBody: 'Ek PDF upload karo aur sirf jo page colour chahiye woh number daalo (₹6/side). Baaki saare text pages ₹3/side B&W mein print honge aur sab mila kar bulk discount bhi milega.',
      featureMixedImgAlt: 'Black-and-white pages ke beech do colour chart pages wali printed A4 sheets',
      featureMixedCaption: 'Example: Ek hi upload mein 8 B&W pages + 2 colour pages',
      featureBindingLabel: 'Paper aur binding',
      featureBindingTitle: 'Achha paper aur pakki binding',
      featureBindingBody: '75 GSM normal copy paper, mota 100 GSM bond paper ya Glossy Photo Paper (₹17/page · sirf single-sided, photos & images ke liye best) ke saath staple, spiral, wiro ya hardcover binding chuno.',
      featureBindingTags: ['75 GSM Copy', '100 GSM Bond', 'Glossy Photo ₹17/pg', 'Loose sheets', 'Corner staple', 'Spiral bind', 'Wiro bind', 'Hardcover thesis'],
      featureDeliveryLabel: '24x7 fast delivery',
      featureDeliveryTitle: '15-45 mins mein delivery, aadhi raat se subah tak',
      featureDeliveryBody: 'Din ho ya raat, order aate hi print karke turant bhejte hain. Payment se pehle Chala hub se exact delivery charge dekho, ya ₹0 mein khud pickup karo.',
      featureMilestones: [
        { step: '01 · Done', label: 'Order confirm' },
        { step: '02 · Done', label: 'Print & bind ready' },
        { step: '03 · Live', label: 'Delivery par nikla' },
        { step: '04 · Next', label: 'Aapke darwaze par' },
      ],
      plansEyebrow: 'Sabke liye seedhe rates',
      plansTitle: 'Jitne zyada pages, utna kam rate.',
      plansSubtitle: 'Koi hidden charge nahi, koi coupon dhundhne ki zaroorat nahi. Checkout par discount apne aap lag jata hai.',
      plansRateFootnote: 'Delivery Chala hub se 2 km tak ₹20 + uske baad ₹6/km, ya self-pickup ₹0. Saare rates mein tax included hai.',
      plans: [
        {
          badge: 'Rozana aur urgent',
          name: 'Jitna print, utna pay',
          blurb: 'Admit card, form, resume ya poore study notes ke liye. Koi minimum page rule nahi.',
          prefix: 'B&W ₹3 se ghat kar',
          price: '₹1.50',
          suffix: '/ side',
          features: [
            'B&W ₹3/side (500+ sides par ₹1.50)',
            'Colour ₹6/side (500+ sides par ₹3.20)',
            'Ek hi PDF mein B&W aur colour alag chuno',
            'Ghar delivery ya ₹0 Chala pickup',
          ],
          cta: 'PDF upload aur print karo',
          href: '/hinglish/order',
        },
        {
          badge: 'Students aur offices',
          highlight: '50% tak bachat',
          name: 'Student aur bulk batches',
          blurb: 'Friends ke saath milkar notes print karvao ya office ka kaam ek saath do aur kam rate pao.',
          prefix: 'Student B&W rate',
          price: '₹2.00',
          suffix: '/ side',
          features: [
            'Verified student rate: B&W ₹2.00 / Colour ₹4.50',
            'Sirf 50 sides se hi bulk discount shuru (₹2.50)',
            'Spiral (+₹30), Wiro (+₹45) aur Hardcover (+₹120)',
            'Companies ke liye CGST/SGST ke saath GST bill',
          ],
          cta: 'Apna bill calculate karo',
          href: '/hinglish/printing-prices',
        },
      ],
      guaranteeEyebrow: 'Hamari guarantee',
      guaranteeQuote: '“Page kam ho, print dhundhla ho, ya binding galat ho? Hum free mein dubara print karke dete hain.”',
      guaranteeCaption: 'PrintKarr Vapi & Daman',
      guaranteeNote: 'Delivery ke 48 hours ke andar photo bhejo aur free reprint ya full refund pao.',
      coverageEyebrow: 'Kahan delivery hoti hai',
      coverageTitle: 'Poore Vapi aur Daman mein.',
      coverageSubtitle: 'Hamare Chala hub (Sarjan Residency, Saga Casa ke paas) se print hokar seedha aapke ghar, hostel ya factory gate tak.',
      vapiTitle: 'Vapi delivery areas',
      vapiSub: 'PIN 396191, 396193, 396195, 396145',
      vapiNote: 'Vapi GIDC company ke liye print chahiye?',
      vapiLink: 'Vapi guide dekho',
      damanTitle: 'Daman delivery areas',
      damanSub: 'PIN 396210 aur 396220',
      damanNote: 'Nani ya Moti Daman mein order karna hai?',
      damanLink: 'Daman guide dekho',
      popularTitle: 'Main rates aur services',
      popularItems: [
        'B&W print ₹1.50/side se',
        'Colour print ₹3.20/side se',
        'Spiral, wiro aur thesis binding',
        'Exam admit card checklist',
        'GST tax invoice included',
      ],
      popularLink: 'Poori rate list aur calculator dekho',
      faqEyebrow: 'Aam sawal',
      faqTitle: 'Order karne se pehle seedhe jawab.',
      faqSubtitle: 'Rate, delivery aur file safety ke baare mein har naye user ke zaroori sawal.',
      faqHumanPrompt: 'Bade order ya urgent deadline ke liye baat karni hai?',
      faqHumanCta: 'Print desk par call ya message karo',
      faqs: [
        {
          q: 'PrintKarr local xerox dukaan se sasta aur aasaan kaise hai?',
          a: '50, 100, 200 ya 500+ sides par rate apne aap gir kar B&W ₹1.50 aur Colour ₹3.20/side tak aa jata hai. Saath hi aap ek hi PDF mein sirf zaroori pages ko colour aur baaki ko B&W rakh sakte ho, aur bina dukaan jaaye ghar baithe mangwa sakte ho.',
        },
        {
          q: 'Kya sirf 1 ya 2 page (jaise admit card) print karwa sakte hain?',
          a: 'Haan, koi minimum order nahi hai. 1 page ka admit card, resume ya ticket bhi kabhi bhi order kar sakte ho, ya Chala hub se ₹0 delivery fee par le sakte ho.',
        },
        {
          q: 'Kya aap sach mein aadhi raat ya subah bhi 24x7 delivery karte ho?',
          a: 'Haan. Hum Vapi aur Daman mein 24x7, din ya raat 15 se 45 minutes mein print aur deliver karte hain, chahe raat ke 2 baje hon ya subah ke 6. Raat 11:30 PM se subah 6:00 AM ke beech ₹30 night-rider fee lagti hai jo payment se pehle saaf dikhti hai.',
        },
        {
          q: 'Delivery charge kitna lagta hai?',
          a: 'Chala hub se self-pickup bilkul ₹0 hai. Ghar delivery 2 km tak ₹20 aur uske baad ₹6/km lagta hai. Din mein koi surge charge nahi hai; sirf raat 11:30 PM se 6:00 AM ke beech ₹30 late-night fee judti hai. Payment se pehle pakka total dikhta hai.',
        },
        {
          q: 'Print par aur zyada paise kaise bachayein?',
          a: 'Doston ke notes ya 2 copies ek saath order karo: 50 sides hote hi B&W ₹3.00 se ₹2.50/side ho jata hai, aur 500 sides par ₹1.50/side. Chala se pickup karne par delivery fee bhi bach jati hai.',
        },
        {
          q: 'Kya meri PDF file print hone ke baad safe rehti hai?',
          a: 'Haan. Aapki file sirf aapka order print karne ke liye use hoti hai aur retention window ke baad automatically delete ho jati hai.',
        },
      ],
      closingEyebrow: '24x7 delivery 15-45 mins mein',
      closingTitle: 'Kabhi bhi upload karo. 15-45 mins mein ghar pao.',
      closingSubtitle: 'Aadhi raat ho ya subah, market se kam rate par prints mangwao. Ek rupya pay karne se pehle pakka bill dekho.',
      closingPrimaryCta: 'PDF upload aur order karo',
      closingSecondaryCta: 'Price calculator dekho',
      closingNote: '24x7 delivery (15-45 mins) · No minimum order · Free reprint guarantee',
      sharePrompt: 'Friends ya classmates ke saath notes print kar rahe ho? PrintKarr share karo, 50+ ya 500+ pages milakar 50% tak kam rate pao:',
      shareWhatsappCta: 'WhatsApp par share karo',
      shareCopyCta: 'Link copy karo',
      shareCopiedText: 'Link copy ho gaya',
      shareMessage: 'PrintKarr Vapi & Daman: Chahe aadhi raat ho ya subah, 15-45 mins mein 24x7 print delivery. B&W ₹1.50/side se aur Colour ₹3.20/side se: https://printkarr.in/hinglish',
    },
    pricingCalc: {
      eyebrow: 'Zyada pages par apne aap bachat',
      title: 'Zyada print karo, per side kam do.',
      subtitle: 'Saare pages aur copies milakar bulk discount apne aap lagta hai. Koi coupon nahi chahiye.',
      hubNote: 'Delivery Sarjan Residency, Saga Casa ke paas, Chala, Vapi se road distance ke hisaab se calculate hoti hai. Self-pickup ₹0 hai.',
      calcTitle: 'Quick price calculator',
      calcSubtitle: 'Slider ghumao ya pages type karke turant printing cost dekho.',
      presets: ['25 sides', '100 sides', '250 sides', '500 sides'],
      bwPagesLabel: 'B&W pages',
      bwSidesLabel: 'B&W sides',
      colorSidesLabel: 'Colour sides',
      copiesLabel: 'Copies',
      bwSidesPrefix: 'B&W',
      colorSidesPrefix: 'Colour',
      perSide: '/ side',
      estimateLabel: 'Printing estimate',
      standardRateLabel: 'Base rate',
      savePrefix: 'Bachat',
      nextTierHintPrefix: 'Bas',
      nextTierHintSuffix: 'aur sides jodo toh rate ho jayega',
      bestRateUnlocked: 'Sabse kam rate active hai (50% off)',
      uploadCta: 'File upload karke order karo',
      recalcNote: 'Uploaded PDF ke exact pages ke hisaab se final bill payment se pehle dikhega.',
      tiers: [
        { id: 0, range: '1–49 sides', bw: '₹3.00', color: '₹6.00', badge: 'Base', width: '100%' },
        { id: 1, range: '50–99 sides', bw: '₹2.50', color: '₹5.00', badge: '17% off', width: '83%' },
        { id: 2, range: '100–199 sides', bw: '₹2.20', color: '₹4.50', badge: '27% off', width: '73%' },
        { id: 3, range: '200–499 sides', bw: '₹1.90', color: '₹3.80', badge: '37% off', width: '63%' },
        { id: 4, range: '500+ sides', bw: '₹1.50', color: '₹3.20', badge: '50% off', width: '50%' },
      ],
    },
  },
};
