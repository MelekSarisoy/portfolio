/** Menü öğesi, bulunulan sayfanın kendisi ya da altındaki bir sayfa ise etkindir. */
export function isActiveNav(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
