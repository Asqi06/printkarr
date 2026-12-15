import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { hashPassword, verifyPassword } from './password';
import { ADMIN_LOGIN_PATH } from './session';

describe('password hashing', () => {
  it('hashes and verifies matching passwords with unique salts', async () => {
    const h1 = await hashPassword('CorrectHorse1!');
    const h2 = await hashPassword('CorrectHorse1!');
    expect(h1).not.toBe(h2);
    expect(await verifyPassword('CorrectHorse1!', h1)).toBe(true);
    expect(await verifyPassword('WrongPassword1!', h1)).toBe(false);
  });

  it('rejects malformed hashes safely', async () => {
    expect(await verifyPassword('x', '')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2_sha256$100000$zz$00')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2_sha256$99999999$00$00')).toBe(false);
  });
});

describe('admin login isolation', () => {
  it('uses an unlisted non-/admin/login path and never exposes it in public UI or robots.txt', () => {
    expect(ADMIN_LOGIN_PATH).not.toBe('/admin/login');
    const root = resolve(process.cwd());
    const publicFiles = [
      'src/components/layout/Header.astro',
      'src/components/layout/Footer.astro',
      'src/pages/login.astro',
      'public/robots.txt',
    ];
    for (const rel of publicFiles) {
      const content = readFileSync(resolve(root, rel), 'utf8');
      expect(content).not.toContain('/admin/login');
      expect(content).not.toContain(ADMIN_LOGIN_PATH);
      expect(content.toLowerCase()).not.toContain('admin sign in');
    }
    expect(readFileSync(resolve(root, 'src/components/layout/Header.astro'), 'utf8')).not.toContain("'/admin'");
    expect(readFileSync(resolve(root, 'src/pages/login.astro'), 'utf8')).not.toContain("'/admin'");
  });
});
