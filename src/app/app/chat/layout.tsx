import { ChatBasePathProvider } from "@/components/chat/ChatBasePath";
import { CHAT_BASE_DESKTOP } from "@/lib/chat/percorsi";

export default function ChatDesktopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ChatBasePathProvider base={CHAT_BASE_DESKTOP}>{children}</ChatBasePathProvider>
  );
}
