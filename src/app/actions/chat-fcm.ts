"use server";

import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { getAuthUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const tokenSchema = z.object({
  token: z.string().trim().min(20).max(4096),
  platform: z.enum(["android", "ios", "web-app", "web"]),
});

export async function saveChatFcmTokenAction(
  input: unknown
): Promise<{ success: true } | { success: false; error: string }> {
  const user = await getAuthUser();
  if (!user) return { success: false, error: "Non autenticato" };
  const parsed = tokenSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Token dispositivo non valido" };
  }

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data: existing } = await supabase
    .from("chat_fcm_tokens")
    .select("id")
    .eq("token", parsed.data.token)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from("chat_fcm_tokens")
      .update({
        user_id: user.id,
        platform: parsed.data.platform,
        deleted_at: null,
        deleted_by: null,
        updated_by: user.id,
        updated_at: now,
      })
      .eq("id", existing.id);
    if (error) return { success: false, error: error.message };
  } else {
    const { error } = await supabase.from("chat_fcm_tokens").insert({
      user_id: user.id,
      token: parsed.data.token,
      platform: parsed.data.platform,
      created_by: user.id,
      updated_by: user.id,
    });
    if (error) return { success: false, error: error.message };
  }

  await writeAuditLog({
    entity_type: "chat_fcm_tokens",
    entity_id: user.id,
    action: "upsert",
    actor_id: user.id,
    summary: `Token notifiche Chat registrato (${parsed.data.platform})`,
    payload: { platform: parsed.data.platform },
  });
  return { success: true };
}

export async function chatFirebaseWebConfigAction(): Promise<{
  apiKey: string;
  projectId: string;
  messagingSenderId: string;
  appId: string;
  vapidKey: string;
} | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? "";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "";
  const messagingSenderId =
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? "";
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ?? "";
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY?.trim() ?? "";
  if (!apiKey || !projectId || !messagingSenderId || !appId || !vapidKey) {
    return null;
  }
  return { apiKey, projectId, messagingSenderId, appId, vapidKey };
}
