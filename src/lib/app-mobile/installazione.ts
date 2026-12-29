export const APP_SCARICA_PATH = "/app/scarica-app";
export const APP_ENTRA_PATH = "/entra-app";

export function isInstallazionePubblicaPath(pathname: string): boolean {
  return (
    pathname === "/haccp-installa" ||
    pathname.startsWith("/haccp-installa/") ||
    pathname === "/haccp/installa" ||
    pathname.startsWith("/haccp/installa/") ||
    pathname === "/haccp-campo/HaccpCampo.apk" ||
    pathname === "/haccp-campo/HaccpCampo.mobileconfig"
  );
}

export function handoffAncoraValido(input: {
  deletedAt: string | null;
  sessionExpiresAt: string | null;
  now?: Date;
}): boolean {
  if (input.deletedAt) return false;
  if (!input.sessionExpiresAt) return false;
  const now = input.now ?? new Date();
  return new Date(input.sessionExpiresAt).getTime() > now.getTime();
}
