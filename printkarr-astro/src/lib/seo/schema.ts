export const SITE_URL = 'https://printkarr.in';

export const BUSINESS_NAP = {
  legalName: 'PrintKarr',
  brandName: 'PrintKarr',
  streetAddress: 'Sarjan Residency, near Saga Casa, Chala',
  locality: 'Vapi',
  region: 'Gujarat',
  postalCode: '396191',
  country: 'IN',
  phone: '+91-90167-03180',
  displayPhone: '+91 90167 03180',
  email: 'team@printkarr.in',
  lat: 20.3872,
  lng: 72.8885,
  mapUrl: 'https://maps.google.com/?cid=17968441840201713949',
  gbpPlaceId: 'ChIJS7c5vYQ-y0kRHUl9HKe6XPk',
  gbpReviewUrl: 'https://g.page/r/CR1JfRynulz5EBM/review',
  whatsappUrl: 'https://wa.me/919016703180',
  heroImage: `${SITE_URL}/images/hero-prints.webp`,
  logoUrl: `${SITE_URL}/android-chrome-512x512.png`,
} as const;

export function buildOrganizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: BUSINESS_NAP.legalName,
    alternateName: ['PrintKarr', 'PrintKarr Vapi', 'PrintKarr Daman'],
    url: SITE_URL,
    logo: BUSINESS_NAP.logoUrl,
    knowsAbout: [
      '24x7 Online Xerox & PDF Printing',
      'Same-Day Document Delivery in Vapi & Daman',
      'Passport Size Photos & Glossy Photo Printing',
      'Same-Day Custom A4 Sticker Sheets & Product Labels',
      '250 GSM Certificate, Invitation & Menu Printing',
      'A4 Lamination & Spiral/Wiro/Hardcover Thesis Binding',
      'Exam Admit Card Printing (A4 21 × 29.7 cm)',
      'Vapi GIDC Bulk Commercial Printing with GST Invoice',
      'Pan-India Business Brochure, Catalogue & Pamphlet Printing',
      'Pan-India Custom Die-Cut Stickers, Waterproof Vinyl & Packaging Labels',
      'Pan-India Visiting Cards, Bill Books, Envelopes & Corporate Bulk Printing',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: BUSINESS_NAP.phone,
      email: BUSINESS_NAP.email,
      contactType: 'customer service',
      areaServed: ['India', 'Vapi', 'Daman', 'Sarigam', 'Bhilad'],
      availableLanguage: ['English', 'Hindi', 'Gujarati'],
    },
    sameAs: [BUSINESS_NAP.whatsappUrl, BUSINESS_NAP.mapUrl, BUSINESS_NAP.gbpReviewUrl],
  };
}

export function buildDefaultOfferCatalog() {
  return {
    '@type': 'OfferCatalog',
    name: 'PrintKarr Vapi & Daman Printing Services Catalog',
    itemListElement: [
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '3.00',
        url: `${SITE_URL}/printing-prices`,
        itemOffered: { '@type': 'Service', name: 'A4 B&W Xerox & PDF Printing (₹3/side; ₹1.50/side on 500+ sides)' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '6.00',
        url: `${SITE_URL}/printing-prices`,
        itemOffered: { '@type': 'Service', name: 'A4 Colour Printing & Mixed Colour+B&W PDF Split (₹6/side; ₹3.20/side on 500+ sides)' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '17.00',
        url: `${SITE_URL}/photo-printing-vapi`,
        itemOffered: { '@type': 'Service', name: 'Glossy Photo Prints (₹17/sheet), Passport Photos (₹79) & Polaroids (₹149)' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '69.00',
        url: `${SITE_URL}/custom-stickers-vapi`,
        itemOffered: { '@type': 'Service', name: 'Same-Day Custom A4 Glossy Sticker Sheets & Product Labels (₹69/sheet)' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '25.00',
        url: `${SITE_URL}/certificate-card-printing-vapi`,
        itemOffered: { '@type': 'Service', name: '250 GSM Certificates, Invitation Cards (₹25/sheet), A4 Lamination (+₹30) & Table Calendars' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '30.00',
        url: `${SITE_URL}/spiral-binding-vapi`,
        itemOffered: { '@type': 'Service', name: 'Spiral (₹30), Wiro (₹45) & Hardcover Thesis Binding (₹120)' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '20.00',
        url: `${SITE_URL}/printing-in-vapi`,
        itemOffered: {
          '@type': 'Service',
          name: 'Doorstep Delivery (₹20 base up to 2 km + ₹6/km, FREE above ₹149; +₹30 night 11:30 PM–6 AM; ₹0 Chala pickup 10 AM–10 PM)',
        },
      },
      {
        '@type': 'Offer',
        url: `${SITE_URL}/brochure-printing-india`,
        itemOffered: { '@type': 'Service', name: 'B2B Brochure, Catalogue & Pamphlet Printing (Quote on Call/WhatsApp)' },
      },
      {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '69.00',
        url: `${SITE_URL}/custom-sticker-printing-india`,
        itemOffered: { '@type': 'Service', name: 'B2B Custom A4 Sticker Sheets & Product Labels (from ₹69/sheet; bulk quoted)' },
      },
      {
        '@type': 'Offer',
        url: `${SITE_URL}/business-printing-india`,
        itemOffered: { '@type': 'Service', name: 'B2B Corporate & Commercial Printing (Visiting Cards, Bill Books & Bulk — Quote on Call/WhatsApp)' },
      },
    ],
  };
}

export function buildLocalBusinessNode(opts?: {
  name?: string;
  description?: string;
  url?: string;
  inLanguage?: string;
  areaServed?: Array<Record<string, unknown>>;
  hasOfferCatalog?: Record<string, unknown>;
}) {
  return {
    '@type': ['LocalBusiness', 'PrintShop'],
    '@id': `${SITE_URL}/#localbusiness`,
    name: opts?.name || 'PrintKarr - Online Printout, Xerox & Binding in Vapi & Daman',
    alternateName: 'PrintKarr Chala Vapi Online Xerox & PDF Printing',
    ...(opts?.description ? { description: opts.description } : {}),
    ...(opts?.inLanguage ? { inLanguage: opts.inLanguage } : {}),
    url: opts?.url || SITE_URL,
    image: BUSINESS_NAP.heroImage,
    hasMap: BUSINESS_NAP.mapUrl,
    telephone: BUSINESS_NAP.phone,
    email: BUSINESS_NAP.email,
    sameAs: [BUSINESS_NAP.whatsappUrl, BUSINESS_NAP.mapUrl, BUSINESS_NAP.gbpReviewUrl],
    parentOrganization: { '@id': `${SITE_URL}/#organization` },
    knowsAbout: [
      'Online printout delivery in Vapi and Daman',
      '24x7 xerox shop in Chala Vapi 396191',
      'PDF printing online Vapi',
      'Colour laser printout and mixed B&W PDF printing',
      'Spiral binding, wiro binding, and thesis hardcover binding Vapi',
      'Exam admit card printout near me',
      'Vapi GIDC bulk commercial printing with GST invoice',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS_NAP.streetAddress,
      addressLocality: BUSINESS_NAP.locality,
      addressRegion: BUSINESS_NAP.region,
      postalCode: BUSINESS_NAP.postalCode,
      addressCountry: BUSINESS_NAP.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: BUSINESS_NAP.lat,
      longitude: BUSINESS_NAP.lng,
    },
    areaServed: opts?.areaServed || [
      { '@type': 'Place', name: 'Chala, Vapi 396191' },
      { '@type': 'Place', name: 'Gunjan, Vapi 396191' },
      { '@type': 'Place', name: 'Vapi Railway Station & Char Rasta 396191' },
      { '@type': 'Place', name: 'Vapi GIDC Phases 1-4 396195' },
      { '@type': 'Place', name: 'Chanod & Salvav, Vapi 396195' },
      { '@type': 'Place', name: 'Chharwada & ROFEL Campus, Vapi 396191' },
      { '@type': 'City', name: 'Nani Daman 396210' },
      { '@type': 'City', name: 'Moti Daman 396220' },
      { '@type': 'City', name: 'Sarigam GIDC 396155' },
    ],
    priceRange: '₹3 - ₹399',
    currenciesAccepted: 'INR',
    paymentAccepted: 'UPI, Cards, NetBanking, Wallet, Cash on Delivery',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '10:00',
        closes: '22:00',
      },
    ],
    hasOfferCatalog: opts?.hasOfferCatalog || buildDefaultOfferCatalog(),
  };
}

export function buildProductOfferNode(opts: {
  name: string;
  description: string;
  sku: string;
  url: string;
  lowPrice: string;
  highPrice: string;
  offerCount: string;
}) {
  return {
    '@type': 'Product',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    image: BUSINESS_NAP.heroImage,
    brand: { '@type': 'Brand', name: BUSINESS_NAP.brandName },
    sku: opts.sku,
    countryOfOrigin: { '@type': 'Country', name: 'India' },
    offers: {
      '@type': 'AggregateOffer',
      url: opts.url,
      priceCurrency: 'INR',
      lowPrice: opts.lowPrice,
      highPrice: opts.highPrice,
      offerCount: opts.offerCount,
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: BUSINESS_NAP.legalName,
      },
    },
  };
}
