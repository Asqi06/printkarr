/**
 * Pulls a fresh snapshot from Cloudflare Remote D1 (`printkarr-prod`) into local
 * Wrangler D1 state (`.wrangler/state/v3/d1`) so `npm run dev` reflects live orders.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localD1Dir = path.join(root, '.wrangler', 'state', 'v3', 'd1');
const wranglerBin = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const dumpFile = path.join(os.tmpdir(), `printkarr-d1-sync-${Date.now()}.sql`);

function runWrangler(args) {
  execFileSync(process.execPath, [wranglerBin, ...args], {
    cwd: root,
    stdio: 'inherit',
  });
}

try {
  console.log('Exporting live remote D1 (printkarr-prod)...');
  runWrangler(['d1', 'export', 'printkarr-prod', '--remote', '--output', dumpFile]);

  if (fs.existsSync(localD1Dir)) {
    fs.rmSync(localD1Dir, { recursive: true, force: true });
  }

  console.log('Importing snapshot into local D1...');
  runWrangler(['d1', 'execute', 'printkarr-prod', '--local', '--file', dumpFile]);

  console.log('Local D1 synced with live production data.');
} finally {
  if (fs.existsSync(dumpFile)) fs.unlinkSync(dumpFile);
}
