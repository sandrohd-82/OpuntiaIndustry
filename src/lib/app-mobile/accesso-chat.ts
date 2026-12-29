import { redirect } from "next/navigation";
import { getAuthContext, userCanAccessArea } from "@/lib/auth/session";
import { isAdminLikeProfile, isUnrestrictedSuperadmin } from "@/lib/auth/roles";
import type { AuthContext } from "@/lib/auth/session";

export function utenteHaHaccpApp(auth: AuthContext): boolean {
  if (isUnrestrictedSuperadmin(auth) || isAdminLikeProfile(auth.profile)) {
    return true;
  }
  return (
    userCanAccessArea(auth.areas, "produzione") ||
    userCanAccessArea(auth.areas, "magazzino") ||
    userCanAccessArea(auth.areas, "amministrazione")
  );
}

export function utenteHaChatApp(auth: AuthContext): boolean {
  if (isUnrestrictedSuperadmin(auth) || isAdminLikeProfile(auth.profile)) {
    return true;
  }
  return userCanAccessArea(auth.areas, "chat");
}

export async function requireAppChatAccess() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login?redirect=/app/chat");
  if (!utenteHaChatApp(auth)) redirect("/app/dashboard");
  if (!auth.isSecondFactorVerified) {
    redirect("/verify-email?redirect=/app/chat");
  }
  return { auth };
}
