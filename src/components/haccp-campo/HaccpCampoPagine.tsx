"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { azzeraHaccpCampoTestAction } from "@/app/actions/haccp-campo";
import { useHaccpCampo } from "@/components/haccp-campo/HaccpCampoProvider";
import { HACCP_CAMPO_MODALITA_TEST } from "@/lib/haccp-campo/ambiente";
import { etichettaQuandoRegistrazione } from "@/lib/haccp-campo/lotti";
import { HACCP_CAMPO_REGISTRI_OPERATIVI, HACCP_CAMPO_SOP } from "@/lib/haccp-campo/tipi";

export function HaccpRegistraMenu() {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Registra</h2>
      <p className="text-sm text-slate-500">
        Ogni salvataggio va subito sul database ed è visibile agli altri dispositivi.
      </p>
      <div className="space-y-2">
        {HACCP_CAMPO_REGISTRI_OPERATIVI.map((reg) => (
          <Link
            key={reg.tipo}
            href={`/haccp/r/${reg.tipo}`}
            className="block rounded-2xl bg-white p-4 shadow-sm"
          >
            <p className="text-[11px] font-bold text-emerald-800">{reg.sop}</p>
            <p className="text-base font-extrabold">{reg.titolo}</p>
            <p className="text-xs text-slate-500">{reg.sottotitolo}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function HaccpStoricoBoard() {
  const { registrazioni, loading, error } = useHaccpCampo();
  const giorni = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrazioni) {
      map.set(r.dataLavoro, (map.get(r.dataLavoro) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [registrazioni]);

  if (loading) return <p className="text-sm text-slate-500">Caricamento storico…</p>;
  if (error) return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Storico giornate</h2>
      <p className="text-sm text-slate-500">
        {HACCP_CAMPO_MODALITA_TEST
          ? "Queste registrazioni sono di test e si possono azzerare a fine collaudo."
          : "Queste registrazioni sono lo storico ufficiale e resteranno recuperabili per il gestionale."}
      </p>
      <Link href="/haccp/lotti" className="block rounded-2xl bg-[#1b4332] p-4 text-sm font-bold text-white">
        Cerca rintracciabilità lotto
      </Link>
      {giorni.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-500">Nessuna giornata registrata.</p>
      ) : (
        giorni.map(([giorno, count]) => (
          <Link
            key={giorno}
            href={`/haccp/storico/${giorno}`}
            className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm"
          >
            <span className="font-extrabold">{giorno.split("-").reverse().join("/")}</span>
            <span className="text-sm text-slate-500">{count} registrazioni</span>
          </Link>
        ))
      )}
    </div>
  );
}

export function HaccpStoricoGiorno({ giorno }: { giorno: string }) {
  const { registrazioni, loading } = useHaccpCampo();
  const rows = registrazioni.filter((r) => r.dataLavoro === giorno);
  if (loading) return <p className="text-sm text-slate-500">Caricamento…</p>;
  return (
    <div className="space-y-3">
      <Link href="/haccp/storico" className="text-xs font-bold text-emerald-800">
        ← Storico
      </Link>
      <h2 className="text-xl font-extrabold">{giorno.split("-").reverse().join("/")}</h2>
      {rows.map((r) => (
        <article key={r.id} className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[11px] font-bold text-emerald-800">{r.codice}</p>
          <p className="text-sm font-semibold">{r.tipo.replace(/_/g, " ")}</p>
          <p className="text-xs text-slate-500">
            {etichettaQuandoRegistrazione(r)} · {r.lotto || "—"} · {r.esito} · {r.stato}
          </p>
          {r.tipo === "ricevimento" && String(r.payload.dataArrivo ?? "") ? (
            <p className="text-xs text-slate-500">
              Arrivo {String(r.payload.dataArrivo).slice(0, 10).split("-").reverse().join("/")}
            </p>
          ) : null}
        </article>
      ))}
    </div>
  );
}

export function HaccpLottiBoard() {
  const { registrazioni, loading } = useHaccpCampo();
  const [q, setQ] = useState("");
  const hits = registrazioni.filter((r) => {
    const blob = `${r.lotto} ${r.lottoOrigine} ${r.codice}`.toLowerCase();
    return q.trim() !== "" && blob.includes(q.trim().toLowerCase());
  });
  if (loading) return <p className="text-sm text-slate-500">Caricamento…</p>;
  return (
    <div className="space-y-3">
      <Link href="/haccp/storico" className="text-xs font-bold text-emerald-800">
        ← Storico
      </Link>
      <h2 className="text-xl font-extrabold">Rintracciabilità</h2>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cerca lotto ufficiale / LOT / codice"
        className="w-full rounded-2xl border border-slate-200 px-3 py-3 text-base"
      />
      {hits.map((r) => (
        <article key={r.id} className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[11px] font-bold text-emerald-800">{r.codice}</p>
          <p className="text-sm font-semibold">{r.lotto}</p>
          <p className="text-xs text-slate-500">
            {etichettaQuandoRegistrazione(r)} · origine {r.lottoOrigine || "—"} · {r.esito}
          </p>
        </article>
      ))}
    </div>
  );
}

export function HaccpSopBoard() {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Manuale e 15 SOP</h2>
      {HACCP_CAMPO_SOP.map((sop) => (
        <article key={sop.code} className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold text-emerald-800">{sop.code}</p>
          <p className="text-sm font-extrabold">{sop.title}</p>
          <p className="mt-1 text-xs text-slate-500">{sop.target}</p>
        </article>
      ))}
    </div>
  );
}

export function HaccpAltroBoard({
  puoAzzerareTest = false,
}: {
  puoAzzerareTest?: boolean;
}) {
  const { refresh } = useHaccpCampo();
  const [conferma, setConferma] = useState("");
  const [pending, setPending] = useState(false);
  const [esito, setEsito] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Altro</h2>
      <Link href="/haccp/sop" className="block rounded-2xl bg-white p-4 font-bold shadow-sm">
        Manuale e SOP
      </Link>
      <Link href="/app/scarica-app" className="block rounded-2xl bg-white p-4 font-bold shadow-sm">
        Installa su telefono
      </Link>
      <Link href="/haccp/lotti" className="block rounded-2xl bg-white p-4 font-bold shadow-sm">
        Rintracciabilità lotti
      </Link>
      <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
        {HACCP_CAMPO_MODALITA_TEST
          ? "Area di test: puoi registrare anche i carichi. I dati restano di prova finché non chiudiamo il collaudo."
          : "Lo storico resta nel database OpuntiaIndustry. Quando il gestionale sarà completo, le stesse registrazioni verranno trasferite nelle cartelle definitive senza perdere l'origine."}
      </p>
      {puoAzzerareTest && HACCP_CAMPO_MODALITA_TEST ? (
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-extrabold">Azzera dati di test</p>
          <p className="mt-1 text-xs text-slate-500">
            Archivia registrazioni e allegati di prova e svuota i file. Il catalogo e
            l&apos;audit restano. Scrivi AZZERA TEST per confermare.
          </p>
          <input
            value={conferma}
            onChange={(e) => setConferma(e.target.value)}
            placeholder="AZZERA TEST"
            className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
          <button
            type="button"
            disabled={pending}
            className="mt-3 w-full rounded-2xl bg-amber-700 py-3 text-sm font-extrabold text-white disabled:opacity-60"
            onClick={async () => {
              setPending(true);
              setEsito(null);
              const res = await azzeraHaccpCampoTestAction(conferma);
              setPending(false);
              if (!res.success) {
                setEsito(res.error);
                return;
              }
              setConferma("");
              setEsito(
                `Azzerati ${res.registrazioni} registrazioni, ${res.allegati} allegati, ${res.file} file.`
              );
              await refresh();
            }}
          >
            {pending ? "Azzeramento…" : "Azzera dati di test"}
          </button>
          {esito ? <p className="mt-2 text-sm font-semibold">{esito}</p> : null}
        </section>
      ) : null}
    </div>
  );
}

export function HaccpInstallaBoard({
  apkHref,
}: {
  apkHref?: string | null;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Installa su telefono</h2>
      <p className="text-sm text-slate-500">
        Da telefono si entra nel gestionale con lo stesso login, compreso il codice via email.
        L&apos;icona apre Opuntia Industry.
      </p>
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm font-extrabold">Apple / iPhone</p>
        <p className="mt-1 text-sm text-slate-600">
          Il file scaricabile aggiunge l&apos;icona sulla Home. In alternativa si lavora da Safari
          a schermo intero, con lo stesso layout da app.
        </p>
        <a
          href="/app/scarica-app/profilo-apple"
          className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#1b4332] px-4 py-3 text-sm font-bold text-white"
        >
          Scarica file installabile Apple
        </a>
        <ol className="mt-3 list-decimal space-y-1 pl-4 text-sm text-slate-600">
          <li>Apri il link con Safari.</li>
          <li>Scarica il profilo, poi Impostazioni → Profilo scaricato → Installa.</li>
          <li>Oppure: Condividi → Aggiungi alla schermata Home.</li>
          <li>Se il profilo non si installa, usa direttamente il browser: funzioni identiche.</li>
        </ol>
      </section>
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm font-extrabold">Android</p>
        {apkHref ? (
          <>
            <p className="mt-1 text-sm text-slate-600">
              Scarica l&apos;APK e aprilo. L&apos;app usa lo stesso login del gestionale e si aggiorna da sola.
            </p>
            <a
              href={apkHref}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#1b4332] px-4 py-3 text-sm font-bold text-white"
            >
              Scarica APK Android
            </a>
          </>
        ) : (
          <p className="mt-1 text-sm text-slate-600">
            Da Chrome: menu → Installa app / Aggiungi a schermata Home. Stesso layout e stesse funzioni.
          </p>
        )}
      </section>
      <a
        href="/app/dashboard"
        className="block rounded-2xl bg-[#1b4332] p-4 text-center text-sm font-bold text-white"
      >
        Apri Opuntia Industry nel browser
      </a>
    </div>
  );
}
