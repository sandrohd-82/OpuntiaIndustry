export const FOGLIO_INGRESSO_DESKTOP = "/app/produzione/foglio-ingresso-mp";
export const FOGLIO_INGRESSO_APP = "/haccp/foglio-ingresso-mp";

export function foglioIngressoBase(_pathname?: string): string {
  return FOGLIO_INGRESSO_DESKTOP;
}

export function mappaFoglioIngressoAppSuDesktop(pathname: string): string | null {
  if (pathname === FOGLIO_INGRESSO_APP) return `${FOGLIO_INGRESSO_DESKTOP}/nuovo`;
  if (pathname.startsWith(`${FOGLIO_INGRESSO_APP}/`)) {
    return `${FOGLIO_INGRESSO_DESKTOP}${pathname.slice(FOGLIO_INGRESSO_APP.length)}`;
  }
  return null;
}

export function mappaFoglioIngressoDesktopSuApp(pathname: string): string | null {
  return mappaFoglioIngressoAppSuDesktop(pathname)
    ? pathname
    : null;
}
