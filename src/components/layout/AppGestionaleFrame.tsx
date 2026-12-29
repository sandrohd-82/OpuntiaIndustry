"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FaBars, FaXmark } from "react-icons/fa6";

export function AppGestionaleFrame({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuAperto, setMenuAperto] = useState(false);

  useEffect(() => {
    setMenuAperto(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen">
      {menuAperto ? (
        <button
          type="button"
          aria-label="Chiudi menu"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMenuAperto(false)}
        />
      ) : null}
      <div
        className={`${
          menuAperto
            ? "fixed inset-y-0 left-0 z-50 flex h-full w-[min(18rem,88vw)] overflow-y-auto shadow-xl"
            : "hidden"
        } md:static md:z-auto md:flex md:h-auto md:w-auto md:overflow-visible md:shadow-none`}
      >
        {menuAperto ? (
          <button
            type="button"
            aria-label="Chiudi menu"
            className="absolute right-2 top-2 z-20 rounded-md p-2 text-white md:hidden"
            onClick={() => setMenuAperto(false)}
          >
            <FaXmark />
          </button>
        ) : null}
        {sidebar}
      </div>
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
