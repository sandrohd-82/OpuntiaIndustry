import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { utenteHaChatApp, utenteHaHaccpApp } from "@/lib/app-mobile/accesso-chat";

export async function requireHaccpCampoOperativo() {
  const access = await requireHaccpCampoAccess();
  if (!utenteHaHaccpApp(access.auth)) {
    redirect("/app/chat");
  }
  return access;
}

export async function requireHaccpCampoAccess() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login?redirect=/app/dashboard");

  if (!utenteHaHaccpApp(auth) && !utenteHaChatApp(auth)) {
    redirect("/accesso-app");
  }
  if (!auth.isSecondFactorVerified) {
    redirect("/verify-email?redirect=/app/dashboard");
  }
  return { auth };
}

export function nomeOperatore(auth: {
  email: string;
  profile: { full_name: string | null; first_name?: string; last_name?: string };
}): string {
  const composto = [auth.profile.first_name, auth.profile.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  return composto || auth.profile.full_name?.trim() || auth.email;
}
