import { notFound, redirect } from "next/navigation";
import { getAuthContext, userCanAccessArea } from "@/lib/auth/session";
import {
  isAdminLikeProfile,
  isUnrestrictedSuperadmin,
} from "@/lib/auth/roles";
export async function requireFoglioIngressoMpAccess() {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login?redirect=/app/produzione/foglio-ingresso-mp");
  }

  const areaOk =
    isUnrestrictedSuperadmin(auth) ||
    isAdminLikeProfile(auth.profile) ||
    userCanAccessArea(auth.areas, "produzione") ||
    userCanAccessArea(auth.areas, "magazzino");
  if (!areaOk) notFound();

  if (!auth.isSecondFactorVerified) {
    redirect("/verify-email?redirect=/app/produzione/foglio-ingresso-mp");
  }
  return { auth };
}
