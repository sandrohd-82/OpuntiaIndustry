"use server";

import { cookies } from "next/headers";
import { TWO_FA_SESSION_COOKIE } from "@/lib/auth/constants";
import { generateSessionToken, hashSessionToken } from "@/lib/auth/two-factor";
import { getAuthContext, getAuthUser } from "@/lib/auth/session";
import { APP_ENTRA_PATH } from "@/lib/app-mobile/installazione";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function preparaAperturaAppAction(): Promise<
  { success: true; href: string } | { success: false; error: string }
> {
  const auth = await getAuthContext();
  const user = await getAuthUser();
  if (!auth || !user || !auth.isSecondFactorVerified) {
    return { success: false, error: "Serve il login del gestionale." };
  }

  const cookieStore = await cookies();
  const twoFa = cookieStore.get(TWO_FA_SESSION_COOKIE)?.value;
  if (!twoFa) {
    return { success: false, error: "Sessione di accesso non valida." };
  }

  const supabase = await createClient();
  const { data: sessione, error: sessioneError } = await supabase
    .from("auth_sessions_2fa")
    .select("id, expires_at")
    .eq("session_token_hash", hashSessionToken(twoFa))
    .eq("user_id", user.id)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (sessioneError || !sessione?.id) {
    return { success: false, error: "Login del gestionale non piu attivo." };
  }

  const token = generateSessionToken();
  const service = createServiceClient();
  const { data: riga, error } = await service
    .from("app_install_handoff")
    .insert({
      user_id: user.id,
      token_hash: hashSessionToken(token),
      two_fa_session_id: sessione.id,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();

  if (error || !riga?.id) {
    console.error("preparaAperturaAppAction insert", error?.message);
    return { success: false, error: "Impossibile preparare l'apertura dell'app." };
  }

  await service.from("audit_log").insert({
    entity_type: "app_install_handoff",
    entity_id: riga.id,
    action: "create",
    actor_id: user.id,
    summary: "Preparata apertura app con sessione gestionale gia autenticata",
    payload: { two_fa_session_id: sessione.id },
  });

  return {
    success: true,
    href: `${APP_ENTRA_PATH}?codice=${encodeURIComponent(token)}`,
  };
}

export async function registraScaricoAppAction(
  piattaforma: "android" | "apple"
): Promise<void> {
  const user = await getAuthUser();
  const auth = await getAuthContext();
  if (!user || !auth?.isSecondFactorVerified) return;

  const service = createServiceClient();
  await service.from("audit_log").insert({
    entity_type: "app_install_download",
    entity_id: user.id,
    action: "download",
    actor_id: user.id,
    summary:
      piattaforma === "android"
        ? "Scaricato APK Opuntia Industry"
        : "Scaricato profilo Apple Opuntia Industry",
    payload: { piattaforma },
  });
}
