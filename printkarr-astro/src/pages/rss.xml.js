import rss from '@astrojs/rss';

export async function GET() {
  const siteUrl = (import.meta.env.PUBLIC_SITE_URL || 'https://printkarr.in').replace(/\/$/, '');

  const guides = [
    {
      title: 'A4 Printout Prices & Bulk Discounts in Vapi and Daman',
      link: '/printing-prices',
      pubDate: new Date('2026-11-26'),
      description: 'Current B&W (₹3/side), colour (₹6/side), and student rates with automatic bulk tiers up to 50% off.',
    },
    {
      title: 'Online Printouts & College Assignment Delivery in Vapi',
      link: '/printing-in-vapi',
      pubDate: new Date('2026-11-26'),
      description: 'Order PDF and photo printouts in Vapi with doorstep or participating college campus delivery.',
    },
    {
      title: 'Online PDF Printouts Delivered in Daman',
      link: '/printing-in-daman',
      pubDate: new Date('2026-11-26'),
      description: 'Confirm your Daman address, review exact delivery fees and slots before paying.',
    },
    {
      title: 'How Online Document Printing Works',
      link: '/how-it-works',
      pubDate: new Date('2026-11-26'),
      description: 'Four clear steps from PDF upload and page selection to binding and doorstep delivery.',
    },
  ];

  return rss({
    title: 'PrintKarr — Printing & Delivery Guides',
    description: 'Clear pricing, delivery coverage, and printing guides for Vapi & Daman.',
    site: siteUrl,
    items: guides.map((g) => ({ ...g, link: `${siteUrl}${g.link}` })),
    customData: '<language>en-IN</language>',
  });
}
