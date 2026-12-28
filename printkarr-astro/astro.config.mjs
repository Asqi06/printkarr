// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const PACK_SLUGS = [
  'aarti-sangrah-large-print',
  'hanuman-chalisa-bold-print',
  'pooja-festival-kit',
  'kids-colouring-pack',
  'kids-tracing-book',
  'kids-maths-worksheets',
  'kids-activity-kit',
  'a4-graph-sheets-pack',
  'a4-ruled-assignment-sheets',
  'student-exam-kit',
  'ats-resume-folder-pack',
  'common-application-forms-pack',
  'a4-clear-button-folder',
  'a4-gloss-lamination',
  'cobalt-gel-pens-2-pack',
  'passport-size-photo-sheet-8',
];

export default defineConfig({
  site: 'https://printkarr.in',
  adapter: cloudflare(),
  integrations: [
    mdx(),
    sitemap({
      customPages: PACK_SLUGS.map((slug) => `https://printkarr.in/packs/${slug}`),
      serialize(item) {
        if (item.url !== 'https://printkarr.in/' && item.url.endsWith('/')) {
          item.url = item.url.slice(0, -1);
        }
        return item;
      },
      filter: (page) =>
        !page.includes('/hinglish') &&
        !page.includes('/order') &&
        !page.includes('/account') &&
        !page.includes('/track') &&
        !page.includes('/contact/thanks') &&
        !page.includes('/admin') &&
        !page.includes('/customer') &&
        !page.includes('/partner') &&
        !page.includes('/rider') &&
        !page.includes('/pay') &&
        !page.includes('/s/') &&
        !page.includes('/login') &&
        !page.includes('/ops-gate-pk94'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  output: 'server',
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
    },
  },
  compressHTML: true,
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'tap',
  },
});
