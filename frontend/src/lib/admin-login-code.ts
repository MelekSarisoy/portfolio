export type LoginCode = { code: string; error: string | null };

const HINT = "Enter the 6-digit code from your authenticator app, or a recovery code (10 characters, like ABCDE-23456).";

/** Yazılanı sunucuya gidecek biçime çevirir: 6 haneli doğrulama kodu ya da 10 karakterlik yedek kod. Boşsa kod gönderilmez. */
export function normalizeLoginCode(input: string): LoginCode {
  const compact = input.replace(/[\s-]/g, "");
  if (compact === "") {
    return { code: "", error: null };
  }
  if (/^\d{6}$/.test(compact)) {
    return { code: compact, error: null };
  }
  if (/^[A-Za-z0-9]{10}$/.test(compact)) {
    return { code: compact.toUpperCase(), error: null };
  }
  return { code: "", error: HINT };
}
