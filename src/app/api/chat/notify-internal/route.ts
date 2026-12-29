import { NextResponse } from "next/server";
import { notifyChatMessagePush } from "@/lib/chat/notify-push";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Webhook interno (DB trigger / cron) → push Chat.
 * Auth: CHAT_PUSH_WEBHOOK_SECRET o CRON_SECRET.
 */
export async function POST(req: Request) {
  const secret =
    process.env.CHAT_PUSH_WEBHOOK_SECRET || process.env.CRON_SECRET;
  const header = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!secret || header !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    messageId?: string;
    kind?: "diretta" | "argomento";
  } | null;
  if (!body?.messageId) {
    return NextResponse.json({ error: "messageId obbligatorio" }, { status: 400 });
  }

  const kind = body.kind === "argomento" ? "argomento" : "diretta";
  const admin = createServiceClient();
  const table = kind === "argomento" ? "chat_topic_messages" : "messages";
  const { data: msg } = await admin
    .from(table)
    .select("id, sender_id")
    .eq("id", body.messageId)
    .maybeSingle();
  if (!msg) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const result = await notifyChatMessagePush({
    actorId: String(msg.sender_id),
    messageId: String(msg.id),
    kind,
  });
  return NextResponse.json({ ok: true, pushed: result.pushed, reason: result.reason });
}
