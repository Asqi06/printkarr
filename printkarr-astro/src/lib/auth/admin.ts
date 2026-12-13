export const ALLOWED_ADMIN_EMAIL = 'printkarrvapi@gmail.com';

export function getAllowedAdminEmail(env?: { ADMIN_EMAIL?: string } | Record<string, any>): string {
  const configured = String(env?.ADMIN_EMAIL || import.meta.env?.ADMIN_EMAIL || '').trim().toLowerCase();
  return configured || ALLOWED_ADMIN_EMAIL;
}

export function isAllowedAdminEmail(
  email: string | null | undefined,
  env?: { ADMIN_EMAIL?: string } | Record<string, any>
): boolean {
  const normalized = String(email || '').trim().toLowerCase();
  return Boolean(normalized) && normalized === getAllowedAdminEmail(env);
}
