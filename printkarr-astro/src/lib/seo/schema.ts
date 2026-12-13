export const SITE_URL = 'https://printkarr.in';

export const BUSINESS_NAP = {
  legalName: 'PrintKarr Technologies Private Limited',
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
  mapUrl: 'https://maps.google.com/?q=20.3872,72.8885',
  whatsappUrl: 'https://wa.me/919016703180',
  heroImage: `${SITE_URL}/images/hero-prints.png`,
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
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: BUSINESS_NAP.phone,
      email: BUSINESS_NAP.email,
      contactType: 'customer service',
      areaServed: ['Vapi', 'Daman', 'Sarigam', 'Bhilad'],
      availableLanguage: ['English', 'Hindi', 'Gujarati'],
    },
    sameAs: [BUSINESS_NAP.whatsappUrl],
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
    name: opts?.name || 'PrintKarr - 24x7 Online Xerox & Printing Shop in Vapi & Daman',
    ...(opts?.description ? { description: opts.description } : {}),
    ...(opts?.inLanguage ? { inLanguage: opts.inLanguage } : {}),
    url: opts?.url || SITE_URL,
    image: BUSINESS_NAP.heroImage,
    hasMap: BUSINESS_NAP.mapUrl,
    telephone: BUSINESS_NAP.phone,
    email: BUSINESS_NAP.email,
    sameAs: [BUSINESS_NAP.whatsappUrl],
    parentOrganization: { '@id': `${SITE_URL}/#organization` },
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
      { '@type': 'Place', name: 'Chala, Vapi 396145' },
      { '@type': 'Place', name: 'Gunjan, Vapi 396191' },
      { '@type': 'Place', name: 'Vapi GIDC Phases 1-4 396195' },
      { '@type': 'Place', name: 'Chanod & Salvav, Vapi' },
      { '@type': 'Place', name: 'ROFEL Campus, Vapi' },
      { '@type': 'City', name: 'Nani Daman 396210' },
      { '@type': 'City', name: 'Moti Daman 396220' },
      { '@type': 'City', name: 'Sarigam' },
    ],
    priceRange: '₹1.50 - ₹6.00 per side',
    currenciesAccepted: 'INR',
    paymentAccepted: 'UPI, Cards, NetBanking, Wallet, Cash on Delivery',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '00:00',
        closes: '23:59',
      },
    ],
    ...(opts?.hasOfferCatalog ? { hasOfferCatalog: opts.hasOfferCatalog } : {}),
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
