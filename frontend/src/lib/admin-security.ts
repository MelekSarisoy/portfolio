// Güvenlik sayfasının saf yardımcıları: tarayıcıdan bağımsız, birim testlerle kapsanır.

const ISSUER = "Portfolio";

function cleanSecret(secret: string): string {
  return secret.replace(/[\s=-]/g, "").toUpperCase();
}

/** Gizli anahtarı dörderli gruplar hâlinde gösterir (elle girmek için). */
export function formatSecret(secret: string): string {
  return cleanSecret(secret).replace(/(.{4})/g, "$1 ").trim();
}

/** Kimlik doğrulayıcı uygulamalarının tanıdığı otpauth adresi. */
export function otpauthUri(email: string, secret: string): string {
  const issuer = encodeURIComponent(ISSUER);
  return `otpauth://totp/${issuer}:${encodeURIComponent(email)}?secret=${cleanSecret(secret)}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

/** İndirilen metin dosyasının içeriği. */
export function recoveryCodesText(codes: string[]): string {
  const lines = codes.map((code, index) => `${index + 1}. ${code}`);
  return [
    "Portfolio admin: two-factor recovery codes",
    "Each code works once. Keep this file somewhere safe (a password manager is best).",
    "Generating new codes makes these stop working.",
    "",
    ...lines,
    "",
  ].join("\n");
}

export function lowCodesWarning(remaining: number): string | null {
  if (remaining <= 0) {
    return "No recovery codes yet. If you lose your phone you will not be able to sign in.";
  }
  return remaining <= 3 ? `Only ${remaining} recovery code${remaining === 1 ? "" : "s"} left. Generate new ones soon.` : null;
}

export function recoveryGenerateError(status: number | null): string {
  if (status === 400) {
    return "That password is not correct.";
  }
  if (status === 429) {
    return "Too many attempts. Please wait a while and try again.";
  }
  if (status === 409) {
    return "Turn on two-factor sign-in first.";
  }
  if (status === null) {
    return "The server could not be reached. Check that the backend is running.";
  }
  return "The codes could not be generated. Please try again.";
}

export function twoFactorEnableError(status: number | null): string {
  if (status === 400 || status === 401) {
    return "That code is not correct. Wait for the next code in your app and try again.";
  }
  if (status === 409) {
    return "Two-factor sign-in is already on.";
  }
  if (status === null) {
    return "The server could not be reached. Check that the backend is running.";
  }
  return "Two-factor sign-in could not be turned on. Please try again.";
}
