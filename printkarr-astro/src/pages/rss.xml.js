import rss from '@astrojs/rss';

export async function GET() {
  const siteUrl = (import.meta.env.PUBLIC_SITE_URL || 'https://printkarr.in').replace(/\/$/, '');

  const guides = [
    {
      title: 'Passport Size Photos & Glossy Photo Printing in Vapi & Daman (₹17+)',
      link: '/photo-printing-vapi',
      pubDate: new Date('2026-12-15'),
      description: 'Order glossy photo prints (₹17/sheet), passport photo sets (₹79), and Polaroid packs with Same-Day delivery (₹15 Vapi / ₹25 Daman).',
    },
    {
      title: 'Same-Day Custom A4 Sticker Sheets & Product Labels in Vapi (₹69/sheet)',
      link: '/custom-stickers-vapi',
      pubDate: new Date('2026-12-15'),
      description: 'Print full-colour self-adhesive A4 glossy sticker sheets (₹69/sheet, 5-pack ₹299) with Same-Day delivery across Vapi & Daman.',
    },
    {
      title: '250 GSM Certificate, Invitation Card & Table Calendar Printing in Vapi',
      link: '/certificate-card-printing-vapi',
      pubDate: new Date('2026-12-15'),
      description: 'Heavy 250 GSM matte certificates & invitations (₹25/sheet), A4 lamination (+₹30), and custom table calendars with Same-Day delivery.',
    },
    {
      title: 'Admit Card Size (A4: 21×29.7 cm) & 24x7 Printing + Lamination',
      link: '/admit-card-printing',
      pubDate: new Date('2026-12-15'),
      description: 'Print even 1-page exam admit cards on A4 (21 × 29.7 cm) at 100% scale from ₹3 + optional ₹30 lamination with Same-Day (₹15) or 15–45 min delivery.',
    },
    {
      title: 'Xerox & Print Shop Open Now in Vapi (From ₹1.50/side)',
      link: '/printing-in-vapi',
      pubDate: new Date('2026-12-15'),
      description: '24x7 printing & printout delivery across Chala, Gunjan, Vapi GIDC, Char Rasta, Chanod & ROFEL with ₹15 Same-Day or 15–45 min delivery.',
    },
    {
      title: 'Online PDF Printouts & Xerox Delivered in Daman',
      link: '/printing-in-daman',
      pubDate: new Date('2026-12-15'),
      description: '24x7 online xerox & binding for Nani Daman, Moti Daman, Devka, Kadaiya & Dabhel with ₹25 Same-Day delivery.',
    },
    {
      title: 'A4 Printout Prices & Bulk Discounts in Vapi and Daman',
      link: '/printing-prices',
      pubDate: new Date('2026-12-15'),
      description: 'B&W (₹1.50–₹3/side), colour (₹3.20–₹6/side), Glossy Photo (₹17), 250 GSM Cardstock (₹25), and Sticker Sheets (₹69).',
    },
    {
      title: 'Spiral, Wiro & Hardcover Thesis Binding in Vapi (₹30+)',
      link: '/spiral-binding-vapi',
      pubDate: new Date('2026-12-15'),
      description: '24x7 college project printing and binding across ROFEL, GIDC Degree, Vapi & Daman.',
    },
  ];

  return rss({
    title: 'PrintKarr — Vapi & Daman Printing, Photo, Sticker & Delivery Guides',
    description: '24x7 xerox, A4 printing, passport photos, custom stickers, certificates, binding, and Same-Day delivery across Vapi & Daman.',
    site: siteUrl,
    items: guides.map((g) => ({ ...g, link: `${siteUrl}${g.link}` })),
    customData: '<language>en-IN</language>',
  });
}
