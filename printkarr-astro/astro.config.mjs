// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://printkarr.in',
  adapter: cloudflare(),
  integrations: [
    mdx(),
    sitemap({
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
