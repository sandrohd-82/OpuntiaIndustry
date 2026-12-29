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
  _platform: string | null | undefined,
  desktopHref: string
): string {
  return desktopHref;
}

export function mappaChatAppSuDesktop(pathname: string): string | null {
  if (pathname === CHAT_BASE_APP) return CHAT_BASE_DESKTOP;
  if (pathname.startsWith(`${CHAT_BASE_APP}/`)) {
    return `${CHAT_BASE_DESKTOP}${pathname.slice(CHAT_BASE_APP.length)}`;
  }
  return null;
}

export function mappaChatDesktopSuApp(pathname: string): string | null {
  return mappaChatAppSuDesktop(pathname) ? pathname : null;
}
