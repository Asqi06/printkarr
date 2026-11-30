// Seeds (or updates) a pilot PrintKarr partner shop into local or remote Cloudflare D1.
// Usage:
//   node scripts/seed-pilot-shop.mjs --local
//   node scripts/seed-pilot-shop.mjs --remote --slug=pilot --pin=2468 --name="PrintKarr Pilot Desk" --upi="yourupi@okaxis"
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const clean = arg.replace(/^--/, '');
    const idx = clean.indexOf('=');
    return idx === -1 ? [clean, 'true'] : [clean.slice(0, idx), clean.slice(idx + 1)];
  })
);

const mode = args.remote === 'true' ? '--remote' : '--local';
const slug = (args.slug || 'pilot').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
const name = (args.name || 'PrintKarr Pilot Desk').trim();
const owner = (args.owner || 'Anirudh').trim();
const phone = (args.phone || '+919016703180').trim();
const address = (args.address || 'Chala, Vapi, Gujarat').trim();
const area = (args.area || 'Vapi').trim();
const pin = (args.pin || '2468').trim();
const upi = (args.upi || '').trim();
const bwPrice = Number(args.bw || 2);
const colorPrice = Number(args.color || 5);

if (pin.length < 4) {
  console.error('Partner PIN must be at least 4 characters (--pin=2468).');
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const derived = crypto.pbkdf2Sync(pin, salt, 100_000, 32, 'sha256');
const pinHash = `pbkdf2_sha256$100000$${salt.toString('hex')}$${derived.toString('hex')}`;

const agentToken = `pka_${crypto.randomBytes(24).toString('hex')}`;
const agentTokenHash = crypto.createHash('sha256').update(agentToken).digest('hex');
const shopId = `SHP-${slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'PILOT'}`;
const now = new Date().toISOString();

const esc = (s) => `'${String(s).replace(/'/g, "''")}'`;

const sql = `
INSERT INTO shops (
  id, slug, name, owner_name, phone, address, area, pin, upi_id,
  bw_price, color_price, duplex_discount, allow_pay_at_counter,
  auto_print, active, pin_hash, agent_token_hash, created_at, updated_at
) VALUES (
  ${esc(shopId)}, ${esc(slug)}, ${esc(name)}, ${esc(owner)}, ${esc(phone)},
  ${esc(address)}, ${esc(area)}, '396191', ${upi ? esc(upi) : 'NULL'},
  ${bwPrice}, ${colorPrice}, 0, 1,
  1, 1, ${esc(pinHash)}, ${esc(agentTokenHash)}, ${esc(now)}, ${esc(now)}
)
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  upi_id = excluded.upi_id,
  bw_price = excluded.bw_price,
  color_price = excluded.color_price,
  pin_hash = excluded.pin_hash,
  agent_token_hash = excluded.agent_token_hash,
  active = 1,
  updated_at = excluded.updated_at;
`;

const tmpSql = path.join(os.tmpdir(), `printkarr-seed-shop-${Date.now()}.sql`);
fs.writeFileSync(tmpSql, sql, 'utf8');

try {
  const wranglerBin = path.resolve('node_modules/wrangler/bin/wrangler.js');
  execFileSync(process.execPath, [wranglerBin, 'd1', 'execute', 'printkarr-prod', mode, '--file', tmpSql], {
    stdio: 'inherit',
  });
} finally {
  try {
    fs.unlinkSync(tmpSql);
  } catch {}
}

const baseUrl = mode === '--remote' ? 'https://printkarr.in' : 'http://localhost:4321';
console.log('\n=======================================================');
console.log('Pilot Shop Ready!');
console.log(`  Customer QR Page : ${baseUrl}/s/${slug}`);
console.log(`  Partner Counter  : ${baseUrl}/partner`);
console.log(`  Partner Login    : slug="${slug}"  pin="${pin}"`);
console.log(`  PC Agent Token   : ${agentToken}`);
console.log('-------------------------------------------------------');
console.log('Run on your Windows PC (from E:\\prntkr):');
console.log(`  $env:PRINTKARR_URL="${baseUrl}"`);
console.log(`  $env:AGENT_TOKEN="${agentToken}"`);
console.log('  $env:PRINTER_NAME="Epson L3250"');
console.log('  $env:DRY_RUN="1"   # remove DRY_RUN=1 when ready for real paper');
console.log('  npm run agent');
console.log('=======================================================\n');
