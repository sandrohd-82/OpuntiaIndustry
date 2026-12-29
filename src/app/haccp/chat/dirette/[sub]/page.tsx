import { notFound } from "next/navigation";
import { ChatInboxBoard } from "@/components/chat/ChatInboxBoard";
import { ChatRubricaBoard } from "@/components/chat/ChatRubricaBoard";
import { requireAppChatAccess } from "@/lib/app-mobile/accesso-chat";

type Props = { params: Promise<{ sub: string }> };

export default async function AppChatDirettePage({ params }: Props) {
  const { auth } = await requireAppChatAccess();
  const { sub } = await params;

  if (sub === "nuova") {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">+ Nuova chat</h2>
        <ChatRubricaBoard userId={auth.userId} mode="nuova" />
      </div>
    );
  }

  if (sub === "elenco") {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Elenco chat</h2>
        <ChatInboxBoard userId={auth.userId} />
      </div>
    );
  }

  notFound();
}
