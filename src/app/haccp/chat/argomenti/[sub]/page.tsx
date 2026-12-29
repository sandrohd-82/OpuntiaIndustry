import Link from "next/link";
import { notFound } from "next/navigation";
import { ChatNuovoArgomentoBoard } from "@/components/chat/ChatNuovoArgomentoBoard";
import { requireAppChatAccess } from "@/lib/app-mobile/accesso-chat";
import { CHAT_BASE_APP } from "@/lib/chat/percorsi";

type Props = { params: Promise<{ sub: string }> };

export default async function AppChatArgomentiPage({ params }: Props) {
  const { auth } = await requireAppChatAccess();
  const { sub } = await params;

  if (sub === "nuovo") {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">+ Nuovo Argomento</h2>
        <ChatNuovoArgomentoBoard userId={auth.userId} />
      </div>
    );
  }

  if (sub === "elenco") {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Elenco Argomenti</h2>
        <p className="text-sm text-slate-600">
          Gli argomenti attivi sono anche nel menu. Apri un titolo per entrare in
          chat.
        </p>
        <Link
          href={`${CHAT_BASE_APP}/argomenti/nuovo`}
          className="inline-flex rounded-xl bg-[#1b4332] px-4 py-3 text-sm font-bold text-white"
        >
          + Nuovo Argomento
        </Link>
      </div>
    );
  }

  notFound();
}
