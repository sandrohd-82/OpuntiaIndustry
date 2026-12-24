/** Destinazioni ammesse dopo login / 2FA. */
export function isHaccpCampoPath(path: string): boolean {
  return path === "/haccp" || path.startsWith("/haccp/");
}

export function safePostLoginRedirect(raw: string | null | undefined): string {
  const path = (raw ?? "").trim();
  if (!path || path.startsWith("//")) return "/app/dashboard";
  if (path.startsWith("/app")) return path;
  if (isHaccpCampoPath(path)) return path;
  return "/app/dashboard";
}

export function verifyEmailPath(redirectTo: string): string {
  const safe = safePostLoginRedirect(redirectTo);
  if (safe === "/app/dashboard") return "/verify-email";
  return `/verify-email?redirect=${encodeURIComponent(safe)}`;
}
