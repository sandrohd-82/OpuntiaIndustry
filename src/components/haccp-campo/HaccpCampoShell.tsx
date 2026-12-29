"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { HaccpCampoProvider, useHaccpCampo } from "@/components/haccp-campo/HaccpCampoProvider";
import { HaccpCampoPwa } from "@/components/haccp-campo/HaccpCampoPwa";
import {
  APP_MOBILE_AREE_PRONTE,
  APP_MOBILE_SCORCIATOIE,
  isAppMobileRamo,
  type AppMobileVoce,
} from "@/lib/app-mobile/aree-pronte";
import { HACCP_CAMPO_MODALITA_TEST } from "@/lib/haccp-campo/ambiente";
import { AppMobileChatMenu } from "@/components/app-mobile/AppMobileChatMenu";
import { AppMobileChatPush } from "@/components/app-mobile/AppMobileChatPush";

const NAV = [
  { href: "/haccp", label: "Oggi", match: (p: string) => p === "/haccp" },
  { href: "/haccp/registra", label: "Registra", match: (p: string) => p.startsWith("/haccp/registra") || p.startsWith("/haccp/r/") },
  { href: "/haccp/storico", label: "Storico", match: (p: string) => p.startsWith("/haccp/storico") || p.startsWith("/haccp/lotti") },
  { href: "/haccp/altro", label: "Altro", match: (p: string) => p.startsWith("/haccp/altro") || p.startsWith("/haccp/sop") || p.startsWith("/haccp/installa") },
] as const;

function MenuVoci({
  voci,
  livello,
  pathname,
  onNavigate,
}: {
  voci: readonly AppMobileVoce[];
  livello: number;
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <ul className={livello === 0 ? "space-y-1" : "mt-1 space-y-1 border-l border-emerald-900/10 pl-3"}>
      {voci.map((voce) => {
        if (isAppMobileRamo(voce)) {
          return (
            <li key={voce.slug}>
              <p
                className={`px-2 py-2 text-xs font-extrabold uppercase tracking-wider ${
                  livello === 0 ? "text-[#1b4332]" : "text-emerald-800"
                }`}
              >
                {voce.label}
              </p>
              <MenuVoci
                voci={voce.children}
                livello={livello + 1}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            </li>
          );
        }
        const active = pathname === voce.href;
        return (
          <li key={voce.slug}>
            <Link
              href={voce.href}
              onClick={onNavigate}
              className={`block rounded-xl px-3 py-2.5 text-sm font-bold ${
                active ? "bg-[#1b4332] text-white" : "text-slate-700"
              }`}
            >
              {voce.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ShellInner({
  children,
  operatore,
  userId,
  canHaccp,
  canChat,
}: {
  children: ReactNode;
  operatore: string;
  userId: string;
  canHaccp: boolean;
  canChat: boolean;
}) {
  const pathname = usePathname();
  const { live } = useHaccpCampo();
  const [menuAperto, setMenuAperto] = useState(false);
  const chatAperta =
    pathname.startsWith("/haccp/chat/thread/") ||
    pathname.startsWith("/haccp/chat/argomento/");
  const titolo = useMemo(() => {
    if (pathname.startsWith("/haccp/r/")) return "Registro";
    if (pathname.startsWith("/haccp/foglio-ingresso-mp")) return "Foglio Ingresso MP";
    if (pathname.startsWith("/haccp/storico")) return "Storico";
    if (pathname.startsWith("/haccp/altro") || pathname.startsWith("/haccp/sop")) return "Altro";
    if (pathname.startsWith("/haccp/chat")) return "Chat";
    return "Opuntia Industry";
  }, [pathname]);
  const nav = canHaccp
    ? NAV
    : ([
        { href: "/haccp/chat/argomenti/elenco", label: "Argomenti", match: (p: string) => p.startsWith("/haccp/chat/argoment") },
        { href: "/haccp/chat/dirette/elenco", label: "Dirette", match: (p: string) => p.startsWith("/haccp/chat/dirette") || p.startsWith("/haccp/chat/thread") },
        { href: "/haccp/chat", label: "Chat", match: (p: string) => p === "/haccp/chat" },
        { href: "/haccp-installa", label: "Installa", match: (p: string) => p.startsWith("/haccp-installa") || p.startsWith("/haccp/installa") },
      ] as const);

  return (
    <div className="haccp-campo min-h-[100dvh] bg-[#f4f7f5] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-[#1b4332] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Apri menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10"
              onClick={() => setMenuAperto(true)}
            >
              <span className="flex flex-col gap-1.5">
                <span className="block h-0.5 w-5 bg-white" />
                <span className="block h-0.5 w-5 bg-white" />
                <span className="block h-0.5 w-5 bg-white" />
              </span>
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
                Opuntia Industry
              </p>
              {HACCP_CAMPO_MODALITA_TEST ? (
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  Area di test
                </p>
              ) : null}
              <h1 className="truncate text-base font-extrabold">{titolo}</h1>
              <p className="truncate text-[11px] text-emerald-100/80">{operatore}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                live ? "bg-emerald-400 text-emerald-950" : "bg-white/15 text-emerald-50"
              }`}
            >
              {live ? "Live" : "Sync"}
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold"
              >
                Esci
              </button>
            </form>
          </div>
        </div>
      </header>

      {menuAperto ? (
        <div className="fixed inset-0 z-40">
          <button
            type="button"
            aria-label="Chiudi menu"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setMenuAperto(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-white shadow-xl">
            <div className="bg-[#1b4332] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
                Menu
              </p>
              <p className="text-lg font-extrabold">Opuntia Industry</p>
              <p className="text-xs text-emerald-100/80">Aree pronte per smartphone</p>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-3">
              {canHaccp ? (
                <MenuVoci
                  voci={APP_MOBILE_AREE_PRONTE}
                  livello={0}
                  pathname={pathname}
                  onNavigate={() => setMenuAperto(false)}
                />
              ) : null}
              {canChat ? (
                <div className={canHaccp ? "mt-3" : ""}>
                  <AppMobileChatMenu
                    userId={userId}
                    onNavigate={() => setMenuAperto(false)}
                  />
                </div>
              ) : null}
              {canHaccp ? (
                <>
                  <p className="mt-4 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    App
                  </p>
                  <ul className="mt-1 space-y-1">
                    {APP_MOBILE_SCORCIATOIE.map((voce) => (
                      <li key={voce.slug}>
                        <Link
                          href={voce.href}
                          onClick={() => setMenuAperto(false)}
                          className="block rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700"
                        >
                          {voce.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}

      <HaccpCampoPwa />
      {canChat ? <AppMobileChatPush /> : null}

      <main
        className={`mx-auto ${
          pathname.startsWith("/haccp/foglio-ingresso-mp") ? "max-w-3xl" : "max-w-lg"
        } ${
          chatAperta
            ? "px-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-2"
            : "px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4"
        }`}
      >
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {nav.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-14 flex-col items-center justify-center text-[11px] font-bold ${
                  active ? "text-[#1b4332]" : "text-slate-400"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function HaccpCampoShell({
  children,
  operatore,
  userId,
  canHaccp,
  canChat,
}: {
  children: ReactNode;
  operatore: string;
  userId: string;
  canHaccp: boolean;
  canChat: boolean;
}) {
  return (
    <HaccpCampoProvider>
      <ShellInner
        operatore={operatore}
        userId={userId}
        canHaccp={canHaccp}
        canChat={canChat}
      >
        {children}
      </ShellInner>
    </HaccpCampoProvider>
  );
}
