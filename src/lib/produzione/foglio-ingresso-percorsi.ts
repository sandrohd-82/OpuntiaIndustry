export const FOGLIO_INGRESSO_DESKTOP = "/app/produzione/foglio-ingresso-mp";
export const FOGLIO_INGRESSO_APP = "/haccp/foglio-ingresso-mp";

export function foglioIngressoBase(pathname: string): string {
  return pathname.startsWith("/haccp")
    ? FOGLIO_INGRESSO_APP
    : FOGLIO_INGRESSO_DESKTOP;
}

export function mappaFoglioIngressoDesktopSuApp(pathname: string): string | null {
  if (pathname === FOGLIO_INGRESSO_DESKTOP) return `${FOGLIO_INGRESSO_APP}/nuovo`;
  if (pathname.startsWith(`${FOGLIO_INGRESSO_DESKTOP}/`)) {
    return `${FOGLIO_INGRESSO_APP}${pathname.slice(FOGLIO_INGRESSO_DESKTOP.length)}`;
  }
  return null;
}
