import { redirect } from "next/navigation";
import { getAuthContext, userCanAccessArea } from "@/lib/auth/session";
import { isAdminLikeProfile, isUnrestrictedSuperadmin } from "@/lib/auth/roles";

export async function requireHaccpCampoAccess() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login?redirect=/haccp");
  if (auth.mustEnrollTotp) redirect("/primo-accesso/2fa");
  if (!auth.isSecondFactorVerified) redirect("/verify-email?redirect=/haccp");

  if (isUnrestrictedSuperadmin(auth) || isAdminLikeProfile(auth.profile)) {
    return { auth };
  }

  const ok =
    userCanAccessArea(auth.areas, "produzione") ||
    userCanAccessArea(auth.areas, "magazzino") ||
    userCanAccessArea(auth.areas, "amministrazione");
  if (!ok) redirect("/app/dashboard");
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
