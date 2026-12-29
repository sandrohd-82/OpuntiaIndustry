import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { TWO_FA_SESSION_COOKIE } from "@/lib/auth/constants";
import { generateSessionToken, hashSessionToken } from "@/lib/auth/two-factor";
import { handoffAncoraValido } from "@/lib/app-mobile/installazione";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const codice = url.searchParams.get("codice")?.trim() ?? "";
  const login = new URL("/login", url.origin);
  login.searchParams.set("redirect", "/app/dashboard");

  if (!codice) {
    return NextResponse.redirect(login);
  }

  const service = createServiceClient();
  const { data: handoff } = await service
    .from("app_install_handoff")
    .select("id, user_id, two_fa_session_id, deleted_at")
    .eq("token_hash", hashSessionToken(codice))
    .is("deleted_at", null)
    .maybeSingle();

  if (!handoff) {
    return NextResponse.redirect(login);
  }

  const { data: sessione } = await service
    .from("auth_sessions_2fa")
    .select("id, user_id, expires_at")
    .eq("id", handoff.two_fa_session_id)
    .eq("user_id", handoff.user_id)
    .maybeSingle();

  if (
    !handoffAncoraValido({
      deletedAt: handoff.deleted_at,
      sessionExpiresAt: sessione?.expires_at ?? null,
    })
  ) {
    return NextResponse.redirect(login);
  }

  const { data: utente } = await service.auth.admin.getUserById(handoff.user_id);
  const email = String(utente.user?.email ?? "").trim();
  if (!email) {
    return NextResponse.redirect(login);
  }

  const { data: linkData, error: linkError } =
    await service.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
  const hashed = linkData?.properties?.hashed_token;
  if (linkError || !hashed) {
    console.error("entra-app generateLink", linkError?.message);
    return NextResponse.redirect(login);
  }

  const supabase = await createClient();
  const { error: otpError } = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: hashed,
  });
  if (otpError) {
    console.error("entra-app verifyOtp", otpError.message);
    return NextResponse.redirect(login);
  }

  const sessionToken = generateSessionToken();
  const expiresAt = new Date(String(sessione?.expires_at));
  await service.from("auth_sessions_2fa").insert({
    user_id: handoff.user_id,
    session_token_hash: hashSessionToken(sessionToken),
    expires_at: expiresAt.toISOString(),
  });

  const cookieStore = await cookies();
  cookieStore.set(TWO_FA_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  await service
    .from("app_install_handoff")
    .update({
      used_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updated_by: handoff.user_id,
    })
    .eq("id", handoff.id);

  await service.from("audit_log").insert({
    entity_type: "app_install_handoff",
    entity_id: handoff.id,
    action: "consume",
    actor_id: handoff.user_id,
    summary: "App autenticata con la sessione gia aperta nel gestionale",
    payload: { two_fa_session_id: handoff.two_fa_session_id },
  });

  return NextResponse.redirect(new URL("/app/dashboard", url.origin));
}
