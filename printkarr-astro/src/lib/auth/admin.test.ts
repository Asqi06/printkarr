import { describe, expect, it } from 'vitest';
import { ALLOWED_ADMIN_EMAIL, getAllowedAdminEmail, isAllowedAdminEmail } from './admin';

describe('admin Google SSO access control', () => {
  it('allows only printkarrvapi@gmail.com by default and overrides cleanly via env', () => {
    expect(ALLOWED_ADMIN_EMAIL).toBe('printkarrvapi@gmail.com');
    expect(getAllowedAdminEmail({})).toBe('printkarrvapi@gmail.com');
    expect(isAllowedAdminEmail('PrintKarrVapi@gmail.com', {})).toBe(true);
    expect(isAllowedAdminEmail('  printkarrvapi@gmail.com  ', {})).toBe(true);
    expect(isAllowedAdminEmail('printkarr1357@gmail.com', {})).toBe(false);
    expect(isAllowedAdminEmail('other@gmail.com', {})).toBe(false);
    expect(isAllowedAdminEmail('', {})).toBe(false);
    expect(isAllowedAdminEmail(null, {})).toBe(false);
  });
});
