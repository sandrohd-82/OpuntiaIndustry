import { NextResponse } from "next/server";
import { notifyChatMessagePush } from "@/lib/chat/notify-push";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type Body = { messageId?: string; kind?: "diretta" | "argomento" };

/**
 * Push Firebase al destinatario. I messaggi restano su Realtime;
 * questa route sveglia il telefono anche ad app chiusa.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Body non valido" }, { status: 400 });
  }
  if (!body.messageId) {
    return NextResponse.json({ error: "messageId obbligatorio" }, { status: 400 });
  }

  try {
    const result = await notifyChatMessagePush({
      actorId: user.id,
      messageId: body.messageId,
      kind: body.kind === "argomento" ? "argomento" : "diretta",
    });
    if (result.reason === "forbidden") {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
    }
    if (result.reason === "not_found") {
      return NextResponse.json({ error: "Messaggio non trovato" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, pushed: result.pushed, reason: result.reason });
  } catch (e) {
    console.error("[chat/notify]", e);
    return NextResponse.json(
      { error: "Push fallita", detail: e instanceof Error ? e.message : "err" },
      { status: 500 }
    );
  }
}
