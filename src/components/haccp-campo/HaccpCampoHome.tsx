"use client";

import Link from "next/link";
import { useHaccpCampo } from "@/components/haccp-campo/HaccpCampoProvider";
import { oggiIso } from "@/lib/haccp-campo/lotti";
import { HACCP_CAMPO_MODALITA_TEST } from "@/lib/haccp-campo/ambiente";
import { HACCP_CAMPO_REGISTRI_OPERATIVI } from "@/lib/haccp-campo/tipi";

export function HaccpCampoHome() {
  const { registrazioni, loading, error } = useHaccpCampo();
  const oggi = oggiIso();
  const delGiorno = registrazioni.filter((r) => r.dataLavoro === oggi);
  const nc = registrazioni.filter(
    (r) => r.esito === "NON CONFORME" || r.tipo === "pnc" && r.esito === "APERTA"
  );

  if (loading) {
    return (
      <p className="text-sm text-slate-500">
        {HACCP_CAMPO_MODALITA_TEST
          ? "Caricamento registri di test…"
          : "Caricamento registri ufficiali…"}
      </p>
    );
  }
  if (error) {
    return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[#1b4332] p-4 text-white shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
          Giornata lavorata
        </p>
        <p className="mt-1 text-2xl font-extrabold">{oggi.split("-").reverse().join("/")}</p>
        <p className="mt-2 text-sm text-emerald-50">
          {delGiorno.length}{" "}
          {HACCP_CAMPO_MODALITA_TEST
            ? "registrazioni di test salvate sul database."
            : "registrazioni ufficiali salvate sul database."}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-slate-400">Oggi</p>
          <p className="text-2xl font-extrabold">{delGiorno.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-slate-400">PNC / NC</p>
          <p className="text-2xl font-extrabold text-amber-700">{nc.length}</p>
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Registri rapidi</h2>
          <Link href="/haccp/registra" className="text-xs font-bold text-emerald-800">
            Tutti
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {HACCP_CAMPO_REGISTRI_OPERATIVI.slice(0, 6).map((reg) => (
            <Link
              key={reg.tipo}
              href={`/haccp/r/${reg.tipo}`}
              className="rounded-2xl bg-white p-3 shadow-sm"
            >
              <p className="text-[10px] font-bold text-emerald-700">{reg.sop}</p>
              <p className="mt-1 text-sm font-extrabold leading-tight">{reg.titolo}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold">Ultime registrazioni di oggi</h2>
        {delGiorno.length === 0 ? (
          <p className="rounded-2xl bg-white p-4 text-sm text-slate-500 shadow-sm">
            Nessuna registrazione oggi. I dati salvati diventano lo storico ufficiale.
          </p>
        ) : (
          delGiorno.slice(0, 8).map((r) => (
            <article key={r.id} className="rounded-2xl bg-white p-3 shadow-sm">
              <p className="text-[11px] font-bold text-emerald-800">{r.codice}</p>
              <p className="text-sm font-semibold">{r.lotto || r.tipo}</p>
              <p className="text-xs text-slate-500">{r.esito || r.stato}</p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
