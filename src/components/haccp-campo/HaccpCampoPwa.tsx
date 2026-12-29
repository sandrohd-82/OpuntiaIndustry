"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function isIos(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function HaccpCampoPwa() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" });
    }
    if (isStandalone()) {
      setHidden(true);
      return;
    }
    setHidden(false);
    setIosHint(isIos());

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (hidden) return null;
  if (!deferred && !iosHint) return null;

  return (
    <div className="mx-auto mb-3 max-w-lg px-4">
      <div className="rounded-2xl border border-emerald-900/10 bg-white p-3 shadow-sm">
        <p className="text-xs font-extrabold text-[#1b4332]">Usa come app</p>
        {iosHint ? (
          <p className="mt-1 text-xs text-slate-600">
            Su iPhone apri Safari, tocca Condividi e poi Aggiungi alla schermata Home.
            Stesso layout e stesse funzioni del browser.
          </p>
        ) : (
          <p className="mt-1 text-xs text-slate-600">
            Installa Opuntia Industry sulla Home per aprirla a schermo intero.
          </p>
        )}
        <div className="mt-2 flex gap-2">
          {deferred ? (
            <button
              type="button"
              className="rounded-xl bg-[#1b4332] px-3 py-2 text-xs font-bold text-white"
              onClick={async () => {
                await deferred.prompt();
                setDeferred(null);
              }}
            >
              Installa
            </button>
          ) : null}
          <a
            href="/app/scarica-app"
            className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
          >
            Istruzioni
          </a>
          <button
            type="button"
            className="ml-auto text-xs font-bold text-slate-400"
            onClick={() => setHidden(true)}
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}
