"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { HaccpCampoProvider, useHaccpCampo } from "@/components/haccp-campo/HaccpCampoProvider";
import { HaccpCampoPwa } from "@/components/haccp-campo/HaccpCampoPwa";
import { HACCP_CAMPO_MODALITA_TEST } from "@/lib/haccp-campo/ambiente";

const NAV = [
  { href: "/haccp", label: "Oggi", match: (p: string) => p === "/haccp" },
  { href: "/haccp/registra", label: "Registra", match: (p: string) => p.startsWith("/haccp/registra") || p.startsWith("/haccp/r/") },
  { href: "/haccp/storico", label: "Storico", match: (p: string) => p.startsWith("/haccp/storico") || p.startsWith("/haccp/lotti") },
  { href: "/haccp/altro", label: "Altro", match: (p: string) => p.startsWith("/haccp/altro") || p.startsWith("/haccp/sop") || p.startsWith("/haccp/installa") },
] as const;

function ShellInner({
  children,
  operatore,
}: {
  children: ReactNode;
  operatore: string;
}) {
  const pathname = usePathname();
  const { live } = useHaccpCampo();

  return (
    <div className="haccp-campo min-h-[100dvh] bg-[#f4f7f5] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-[#1b4332] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
              HACCP Campo
            </p>
            {HACCP_CAMPO_MODALITA_TEST ? (
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                Area di test
              </p>
            ) : null}
            <h1 className="truncate text-base font-extrabold">Opuntiaitalia</h1>
            <p className="truncate text-[11px] text-emerald-100/80">{operatore}</p>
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

      <HaccpCampoPwa />

      <main className="mx-auto max-w-lg px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {NAV.map((item) => {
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
}: {
  children: ReactNode;
  operatore: string;
}) {
  return (
    <HaccpCampoProvider>
      <ShellInner operatore={operatore}>{children}</ShellInner>
    </HaccpCampoProvider>
  );
}
