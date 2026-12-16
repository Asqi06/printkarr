#!/usr/bin/env node
/**
 * Pings IndexNow (Bing, DuckDuckGo, Yahoo, Yandex, Seznam, Naver, Yep)
 * with all public PrintKarr URLs right after deployment.
 *
 * Usage: node scripts/ping-indexnow.mjs
 */
const HOST = 'printkarr.in';
const KEY = 'pk94indexnow2026vapi';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const URL_LIST = [
  '/',
  '/gu',
  '/printing-prices',
  '/gu/printing-prices',
  '/how-it-works',
  '/gu/how-it-works',
  '/printing-in-vapi',
  '/gu/printing-in-vapi',
  '/printing-in-daman',
  '/gu/printing-in-daman',
  '/admit-card-printing',
  '/gu/admit-card-printing',
  '/custom-printing-vapi',
  '/gu/custom-printing-vapi',
  '/printing-services-vapi',
  '/spiral-binding-vapi',
  '/photo-printing-vapi',
  '/custom-stickers-vapi',
  '/certificate-card-printing-vapi',
  '/business-printing-india',
  '/brochure-printing-india',
  '/custom-sticker-printing-india',
  '/online-bulk-printing-india',
  '/refer-and-earn',
  '/for-shops',
  '/faq',
  '/about',
  '/contact',
].map((p) => `https://${HOST}${p}`);

async function main() {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: URL_LIST,
    }),
  });
  const text = await res.text().catch(() => '');
  console.log(`IndexNow response: HTTP ${res.status} (${URL_LIST.length} URLs)${text ? ` — ${text}` : ''}`);
  if (!res.ok) process.exit(1);
}

main().catch((err) => {
  console.error('IndexNow ping failed:', err);
  process.exit(1);
});
