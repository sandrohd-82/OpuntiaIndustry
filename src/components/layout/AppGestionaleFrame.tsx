"use client";

import { useState, type ReactNode } from "react";
import { FaBars, FaXmark } from "react-icons/fa6";

export function AppGestionaleFrame({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const [menuAperto, setMenuAperto] = useState(false);

  return (
    <div className="flex min-h-screen">
      <div className="hidden md:flex">{sidebar}</div>
      {menuAperto ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Chiudi menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuAperto(false)}
          />
          <div className="relative z-10 h-full w-[min(18rem,88vw)] overflow-y-auto bg-[var(--sidebar)] shadow-xl">
            <button
              type="button"
              aria-label="Chiudi menu"
              className="absolute right-2 top-2 z-20 rounded-md p-2 text-white"
              onClick={() => setMenuAperto(false)}
            >
              <FaXmark />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--border)] bg-white px-3 py-2 md:hidden print:hidden">
          <button
            type="button"
            aria-label="Apri menu"
            className="rounded-md p-2 text-slate-700"
            onClick={() => setMenuAperto(true)}
          >
            <FaBars />
          </button>
          <p className="text-sm font-semibold">Opuntia Industry</p>
        </div>
        {children}
      </div>
    </div>
  );
}
