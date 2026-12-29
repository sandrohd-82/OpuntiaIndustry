"use client";

import { useState } from "react";
import {
  preparaAperturaAppAction,
  registraScaricoAppAction,
} from "@/app/actions/app-installazione";

export function ScaricaAppBoard({ apkDisponibile }: { apkDisponibile: boolean }) {
  const [errore, setErrore] = useState("");
  const [aprendo, setAprendo] = useState(false);

  async function apriApp() {
    setErrore("");
    setAprendo(true);
    const esito = await preparaAperturaAppAction();
    setAprendo(false);
    if (!esito.success) {
      setErrore(esito.error);
      return;
    }
    window.location.href = esito.href;
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <p className="text-sm text-slate-600">
        Lo scarico e riservato a chi ha gia fatto il login del gestionale. L&apos;app
        riprende quella sessione e resta interna.
      </p>
      {errore ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {errore}
        </p>
      ) : null}
      <section className="rounded-xl border border-[var(--border)] bg-white p-4">
        <p className="text-sm font-semibold">Apple / iPhone</p>
        <p className="mt-1 text-sm text-slate-600">
          Scarica il profilo oppure aggiungi il gestionale alla schermata Home da
          Safari, mentre sei gia dentro.
        </p>
        <a
          href="/app/scarica-app/profilo-apple"
          onClick={() => {
            void registraScaricoAppAction("apple");
          }}
          className="mt-3 inline-flex w-full items-center justify-center rounded-lg bg-[var(--primary)] px-4 py-3 text-sm font-medium text-white"
        >
          Scarica file installabile Apple
        </a>
      </section>
      <section className="rounded-xl border border-[var(--border)] bg-white p-4">
        <p className="text-sm font-semibold">Android</p>
        {apkDisponibile ? (
          <>
            <p className="mt-1 text-sm text-slate-600">
              Scarica l&apos;APK, installalo, poi apri l&apos;app da qui. Il login
              gia fatto viene portato nell&apos;app.
            </p>
            <a
              href="/app/scarica-app/apk"
              onClick={() => {
                void registraScaricoAppAction("android");
              }}
              className="mt-3 inline-flex w-full items-center justify-center rounded-lg bg-[var(--primary)] px-4 py-3 text-sm font-medium text-white"
            >
              Scarica APK Android
            </a>
          </>
        ) : (
          <p className="mt-1 text-sm text-slate-600">
            APK non disponibile in questo momento.
          </p>
        )}
      </section>
      <button
        type="button"
        disabled={aprendo}
        onClick={() => {
          void apriApp();
        }}
        className="inline-flex w-full items-center justify-center rounded-lg border border-[var(--border)] bg-white px-4 py-3 text-sm font-medium"
      >
        {aprendo ? "Apertura..." : "Apri l'app con il login gia fatto"}
      </button>
    </div>
  );
}
