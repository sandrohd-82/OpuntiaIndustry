import { redirect } from "next/navigation";
import { CHAT_BASE_APP } from "@/lib/chat/percorsi";

export default function AppChatIndexPage() {
  redirect(`${CHAT_BASE_APP}/argomenti/elenco`);
}
