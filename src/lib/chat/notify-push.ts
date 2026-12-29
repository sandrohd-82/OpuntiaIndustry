import { writeAuditLog } from "@/lib/audit";
import { chatHrefPerPiattaforma } from "@/lib/chat/percorsi";
import { sendChatFcm } from "@/lib/chat/fcm-server";
import { sendWebPushToUsers } from "@/lib/notifiche/web-push";
import { createServiceClient } from "@/lib/supabase/server";

type Kind = "diretta" | "argomento";

function anteprima(content: string | null, audio: string | null, file: string | null): string {
  const text = (content ?? "").trim();
  if (text) return text.slice(0, 140);
  if (audio) return "Nota vocale";
  if (file) return "Allegato";
  return "Nuovo messaggio";
}

export async function notifyChatMessagePush(input: {
  actorId: string;
  messageId: string;
  kind: Kind;
}): Promise<{ pushed: number; reason?: string }> {
  const admin = createServiceClient();
  if (input.kind === "diretta") {
    const { data: msg } = await admin
      .from("messages")
      .select("id, sender_id, conversation_id, content, audio_url, file_url")
      .eq("id", input.messageId)
      .maybeSingle();
    if (!msg) return { pushed: 0, reason: "not_found" };
    if (msg.sender_id !== input.actorId) return { pushed: 0, reason: "forbidden" };

    const { data: conv } = await admin
      .from("conversations")
      .select("customer_id, producer_id")
      .eq("id", msg.conversation_id)
      .maybeSingle();
    if (!conv) return { pushed: 0, reason: "not_found" };
    const recipientId =
      conv.customer_id === msg.sender_id ? conv.producer_id : conv.customer_id;
    return dispatchChatPush({
      actorId: input.actorId,
      recipientIds: [String(recipientId)],
      title: "Nuovo messaggio",
      body: anteprima(msg.content, msg.audio_url, msg.file_url),
      desktopHref: `/app/chat/thread/${msg.conversation_id}`,
      entityId: String(msg.conversation_id),
      tag: `chat-diretta-${msg.conversation_id}`,
    });
  }

  const { data: msg } = await admin
    .from("chat_topic_messages")
    .select("id, sender_id, topic_id, content, audio_url, file_url")
    .eq("id", input.messageId)
    .maybeSingle();
  if (!msg) return { pushed: 0, reason: "not_found" };
  if (msg.sender_id !== input.actorId) return { pushed: 0, reason: "forbidden" };

  const { data: topic } = await admin
    .from("chat_topics")
    .select("id, titolo")
    .eq("id", msg.topic_id)
    .maybeSingle();
  const { data: members } = await admin
    .from("chat_topic_members")
    .select("user_id")
    .eq("topic_id", msg.topic_id)
    .is("deleted_at", null);
  const recipientIds = (members ?? [])
    .map((m) => String(m.user_id))
    .filter((id) => id !== input.actorId);
  return dispatchChatPush({
    actorId: input.actorId,
    recipientIds,
    title: topic?.titolo ? String(topic.titolo) : "Chat argomento",
    body: anteprima(msg.content, msg.audio_url, msg.file_url),
    desktopHref: `/app/chat/argomento/${msg.topic_id}`,
    entityId: String(msg.topic_id),
    tag: `chat-argomento-${msg.topic_id}`,
  });
}

async function dispatchChatPush(input: {
  actorId: string;
  recipientIds: string[];
  title: string;
  body: string;
  desktopHref: string;
  entityId: string;
  tag: string;
}): Promise<{ pushed: number; reason?: string }> {
  const recipients = [...new Set(input.recipientIds.filter(Boolean))];
  if (recipients.length === 0) return { pushed: 0, reason: "no_recipients" };

  const admin = createServiceClient();
  const { data: tokens } = await admin
    .from("chat_fcm_tokens")
    .select("token, platform, user_id")
    .in("user_id", recipients)
    .is("deleted_at", null);

  const rows = tokens ?? [];

  let pushed = 0;
  const invalid: string[] = [];
  const byHref = new Map<string, string[]>();
  for (const row of rows) {
    const href = chatHrefPerPiattaforma(String(row.platform ?? "web"), input.desktopHref);
    const list = byHref.get(href) ?? [];
    list.push(String(row.token));
    byHref.set(href, list);
  }
  for (const [href, group] of byHref) {
    const res = await sendChatFcm(group, {
      title: input.title,
      body: input.body,
      href,
      tipo: "chat",
      entityId: input.entityId,
      tag: input.tag,
    });
    pushed += res.pushed;
    invalid.push(...res.invalid);
  }

  const webPushed = await sendWebPushToUsers(recipients, {
    tipo: "chat",
    title: input.title,
    body: input.body,
    href: input.desktopHref,
    hrefMobile: chatHrefPerPiattaforma("web-app", input.desktopHref),
    entityId: input.entityId,
    tag: input.tag,
  });
  pushed += webPushed;

  if (invalid.length > 0) {
    const now = new Date().toISOString();
    await admin
      .from("chat_fcm_tokens")
      .update({
        deleted_at: now,
        deleted_by: input.actorId,
        updated_by: input.actorId,
        updated_at: now,
      })
      .in("token", invalid)
      .is("deleted_at", null);
  }

  await writeAuditLog({
    entity_type: "chat_fcm_tokens",
    entity_id: input.entityId,
    action: "notifica",
    actor_id: input.actorId,
    summary: `Push Chat: ${input.title} → ${pushed} dispositivi`,
    payload: {
      kind_href: input.desktopHref,
      recipients: recipients.length,
      pushed,
    },
  });

  return { pushed, reason: pushed === 0 ? "no_tokens" : undefined };
}
