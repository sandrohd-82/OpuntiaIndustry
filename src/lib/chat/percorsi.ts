export const CHAT_BASE_DESKTOP = "/app/chat";
export const CHAT_BASE_APP = "/haccp/chat";

export function chatPercorsi(base: string) {
  const root = base.replace(/\/$/, "") || CHAT_BASE_DESKTOP;
  return {
    base: root,
    home: root,
    argomentiNuovo: `${root}/argomenti/nuovo`,
    argomentiElenco: `${root}/argomenti/elenco`,
    argomento: (id: string) => `${root}/argomento/${id}`,
    diretteNuova: `${root}/dirette/nuova`,
    diretteElenco: `${root}/dirette/elenco`,
    thread: (id: string) => `${root}/thread/${id}`,
  };
}

export function chatHrefPerPiattaforma(
  platform: string | null | undefined,
  desktopHref: string
): string {
  const mobile =
    platform === "android" || platform === "ios" || platform === "web-app";
  if (!mobile) return desktopHref;
  if (desktopHref === CHAT_BASE_DESKTOP || desktopHref.startsWith(`${CHAT_BASE_DESKTOP}/`)) {
    return `${CHAT_BASE_APP}${desktopHref.slice(CHAT_BASE_DESKTOP.length)}`;
  }
  return desktopHref;
}

export function mappaChatDesktopSuApp(pathname: string): string | null {
  if (pathname === CHAT_BASE_DESKTOP) return CHAT_BASE_APP;
  if (pathname.startsWith(`${CHAT_BASE_DESKTOP}/`)) {
    return `${CHAT_BASE_APP}${pathname.slice(CHAT_BASE_DESKTOP.length)}`;
  }
  return null;
}
