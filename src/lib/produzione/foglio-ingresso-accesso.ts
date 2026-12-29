import { notFound, redirect } from "next/navigation";
import { getAuthContext, userCanAccessArea } from "@/lib/auth/session";
import {
  isAdminLikeProfile,
  isUnrestrictedSuperadmin,
} from "@/lib/auth/roles";
import { utenteHaHaccpApp } from "@/lib/app-mobile/accesso-chat";

export async function requireFoglioIngressoMpAccess() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login?redirect=/haccp/foglio-ingresso-mp");

  const areaOk =
    isUnrestrictedSuperadmin(auth) ||
    isAdminLikeProfile(auth.profile) ||
    userCanAccessArea(auth.areas, "produzione") ||
    userCanAccessArea(auth.areas, "magazzino");
  if (!areaOk) notFound();

  if (!auth.isSecondFactorVerified && !utenteHaHaccpApp(auth)) {
    redirect("/verify-email");
  }
  return { auth };
}
