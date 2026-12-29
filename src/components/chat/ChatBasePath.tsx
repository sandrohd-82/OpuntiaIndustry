"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { CHAT_BASE_DESKTOP, chatPercorsi } from "@/lib/chat/percorsi";

const ChatBasePathContext = createContext(CHAT_BASE_DESKTOP);

export function ChatBasePathProvider({
  base,
  children,
}: {
  base: string;
  children: ReactNode;
}) {
  return (
    <ChatBasePathContext.Provider value={base}>{children}</ChatBasePathContext.Provider>
  );
}

export function useChatPercorsi() {
  const base = useContext(ChatBasePathContext);
  return useMemo(() => chatPercorsi(base), [base]);
}
