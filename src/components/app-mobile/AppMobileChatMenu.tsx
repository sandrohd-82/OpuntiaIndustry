"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { listActiveTopics, subscribeTopicSidebar } from "@/lib/chat/topic-api";
import { listConversationsForUser } from "@/lib/chat/queries";
import { attachChatLifecycleRefresh } from "@/lib/chat/realtime";
import { createClient } from "@/lib/supabase/client";
import { chatPercorsi, CHAT_BASE_APP } from "@/lib/chat/percorsi";
import type { ChatTopic } from "@/lib/chat/topics";
import type { ConversationListItem } from "@/lib/chat/types";

const PATHS = chatPercorsi(CHAT_BASE_APP);

export function AppMobileChatMenu({
  userId,
  onNavigate,
}: {
  userId: string;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const [openChat, setOpenChat] = useState(pathname.startsWith("/haccp/chat"));
  const [openArg, setOpenArg] = useState(true);
  const [openDir, setOpenDir] = useState(true);
  const [topics, setTopics] = useState<ChatTopic[]>([]);
  const [directs, setDirects] = useState<ConversationListItem[]>([]);

  const reload = useCallback(async () => {
    const supabase = createClient();
    try {
      const [t, d] = await Promise.all([
        listActiveTopics(supabase),
        listConversationsForUser(supabase, userId),
      ]);
      setTopics(t);
      setDirects(d);
    } catch {
      /* menu resta usabile anche se l'elenco non si aggiorna */
    }
  }, [userId]);

  useEffect(() => {
    void reload();
    const supabase = createClient();
    const topicCh = subscribeTopicSidebar(supabase, userId, () => {
      void reload();
    });
    const detach = attachChatLifecycleRefresh(() => {
      void reload();
    });
    return () => {
      void supabase.removeChannel(topicCh);
      detach();
    };
  }, [reload]);

  const voce = (href: string, label: string, extra?: string) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        onClick={onNavigate}
        className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold ${
          active ? "bg-[#1b4332] text-white" : "text-slate-700"
        }`}
      >
        <span className="truncate">{label}</span>
        {extra ? (
          <span className="ml-2 shrink-0 rounded-full bg-emerald-500 px-1.5 text-[10px] text-white">
            {extra}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpenChat((v) => !v)}
        className="flex w-full items-center justify-between px-2 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1b4332]"
      >
        Chat
        <span>{openChat ? "▾" : "▸"}</span>
      </button>
      {openChat ? (
        <div className="ml-2 space-y-1 border-l border-emerald-900/10 pl-3">
          <button
            type="button"
            onClick={() => setOpenArg((v) => !v)}
            className="flex w-full items-center justify-between px-2 py-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800"
          >
            Per argomento
            <span>{openArg ? "▾" : "▸"}</span>
          </button>
          {openArg ? (
            <ul className="space-y-1">
              <li>{voce(PATHS.argomentiNuovo, "+ Nuovo Argomento")}</li>
              <li>{voce(PATHS.argomentiElenco, "Elenco Argomenti")}</li>
              {topics.map((t) => (
                <li key={t.id}>{voce(PATHS.argomento(t.id), t.titolo)}</li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            onClick={() => setOpenDir((v) => !v)}
            className="mt-2 flex w-full items-center justify-between px-2 py-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800"
          >
            Fra utenti
            <span>{openDir ? "▾" : "▸"}</span>
          </button>
          {openDir ? (
            <ul className="space-y-1">
              <li>{voce(PATHS.diretteNuova, "+ Nuova chat")}</li>
              <li>{voce(PATHS.diretteElenco, "Elenco chat")}</li>
              {directs.map((c) => (
                <li key={c.id}>
                  {voce(
                    PATHS.thread(c.id),
                    c.peerName,
                    c.unreadCount > 0 ? String(c.unreadCount) : undefined
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
