export const ADMIN_EMAIL = "v9033876@gmail.com";

export function isAdminEmail(email: string | null | undefined) {
  return email?.toLowerCase() === ADMIN_EMAIL;
}
