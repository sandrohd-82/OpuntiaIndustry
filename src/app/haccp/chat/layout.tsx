import { ChatBasePathProvider } from "@/components/chat/ChatBasePath";
import { requireAppChatAccess } from "@/lib/app-mobile/accesso-chat";
import { CHAT_BASE_APP } from "@/lib/chat/percorsi";

export default async function AppChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAppChatAccess();
  return (
    <ChatBasePathProvider base={CHAT_BASE_APP}>
      <div className="flex min-h-[calc(100dvh-11rem)] flex-col">{children}</div>
    </ChatBasePathProvider>
  );
}
