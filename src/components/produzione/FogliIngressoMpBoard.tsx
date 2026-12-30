"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { listFogliIngressoMpAction } from "@/app/actions/produzione-ingresso-mp";
import { IngressoMpLottoPrintModal } from "@/components/produzione/IngressoMpLottoPrintModal";
import {
  labelOrigineIngresso,
  labelStatoApertiIngresso,
  labelStatoFoglioIngresso,
  type FoglioIngressoMp,
} from "@/lib/produzione/fogli-ingresso-mp";
import { PageLoading } from "@/components/ui/BusyIndicator";
import { InfoHint } from "@/components/ui/InfoHint";
import { foglioIngressoBase } from "@/lib/produzione/foglio-ingresso-percorsi";

type Props = {
  storico?: boolean;
};

function formatArrivo(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatArrivoSoloData(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function TargaConNome({
  targa,
  nome,
  titolo,
}: {
  targa: string;
  nome: string;
  titolo: string;
}) {
  const codice = targa.trim() || "—";
  const dettaglio = nome.trim();
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-mono">{codice}</span>
      {dettaglio ? (
        <InfoHint title={titolo}>{dettaglio}</InfoHint>
      ) : null}
    </span>
  );
}

export function FogliIngressoMpBoard({ storico = false }: Props) {
  const pathname = usePathname();
  const basePath = foglioIngressoBase(pathname);
  const [items, setItems] = useState<FoglioIngressoMp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [print, setPrint] = useState<FoglioIngressoMp | null>(null);

  useEffect(() => {
    void listFogliIngressoMpAction({ storico }).then((res) => {
      setLoading(false);
      if (!res.success) {
        setError(res.error);
        return;
      }
      setItems(res.items);
    });
  }, [storico]);

  if (loading) {
    return <PageLoading label="Caricamento fogli" />;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">
        {storico
          ? "Fogli ingresso MP approvati e completi, più i fogli Codice MP Lavorata creati da carico/settaggio magazzino."
          : "Un solo foglio parziale da completare, più i fogli firmati in attesa del DDT."}
      </p>
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-[var(--muted)]">
          Nessun foglio in questo elenco.
        </p>
      ) : storico ? (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Codice</th>
                <th className="px-4 py-3 font-medium">Stato</th>
                <th className="px-4 py-3 font-medium">Origine</th>
                <th className="px-4 py-3 font-medium">Lotto MP</th>
                <th className="px-4 py-3 font-medium">Gruppo</th>
                <th className="px-4 py-3 font-medium">Fornitore</th>
                <th className="px-4 py-3 font-medium">Materiale</th>
                <th className="px-4 py-3 font-medium">Arrivo</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {items.map((f) => (
                <tr key={f.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 font-medium">{f.codice}</td>
                  <td className="px-4 py-3">
                    {labelStatoFoglioIngresso(f)} · v{f.versione}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        f.origine === "inventario_magazzino"
                          ? "rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900"
                          : "text-xs text-[var(--muted)]"
                      }
                    >
                      {labelOrigineIngresso(f.origine)}
                    </span>
                    {f.lottoLavorazione ? (
                      <span className="mt-1 block font-mono text-[11px] text-[var(--muted)]">
                        {f.lottoLavorazione}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono">{f.lottoCodice ?? "—"}</td>
                  <td className="px-4 py-3">
                    {f.gruppoLettera ? (
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-800 text-xs font-extrabold">
                        {f.gruppoLettera}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">{f.fornitoreLabel}</td>
                  <td className="px-4 py-3">{f.materiaPrimaLabel}</td>
                  <td className="px-4 py-3">{formatArrivo(f.arrivatoAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`${basePath}/nuovo?id=${f.id}`}
                      className="text-[var(--primary)] underline"
                    >
                      Apri
                    </Link>
                    {f.lottoCodice ? (
                      <button
                        type="button"
                        onClick={() => setPrint(f)}
                        className="ml-3 text-slate-600 underline"
                      >
                        Stampa
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Stato</th>
                <th className="px-4 py-3 font-medium">Lotto MP</th>
                <th className="px-4 py-3 font-medium">Gruppo</th>
                <th className="px-4 py-3 font-medium">Fornitore</th>
                <th className="px-4 py-3 font-medium">Materiale</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {items.map((f) => (
                <tr key={f.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 font-medium">
                    {formatArrivoSoloData(f.arrivatoAt)}
                  </td>
                  <td className="px-4 py-3">{labelStatoApertiIngresso(f)}</td>
                  <td className="px-4 py-3 font-mono">{f.lottoCodice ?? "—"}</td>
                  <td className="px-4 py-3">
                    {f.gruppoLettera ? (
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-800 text-xs font-extrabold">
                        {f.gruppoLettera}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <TargaConNome
                      targa={f.fornitoreTarga}
                      nome={f.fornitoreNome}
                      titolo="Fornitore"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <TargaConNome
                      targa={f.materiaPrimaCodice}
                      nome={f.materiaPrimaNome}
                      titolo="Materiale"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`${basePath}/nuovo?id=${f.id}`}
                      className="text-[var(--primary)] underline"
                    >
                      Apri
                    </Link>
                    {f.lottoCodice ? (
                      <button
                        type="button"
                        onClick={() => setPrint(f)}
                        className="ml-3 text-slate-600 underline"
                      >
                        Stampa
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {print?.lottoCodice ? (
        <IngressoMpLottoPrintModal
          lotto={print.lottoCodice}
          arrivatoAt={print.arrivatoAt}
          lettera={print.gruppoLettera}
          unita={print.unita}
          onClose={() => setPrint(null)}
        />
      ) : null}
    </div>
  );
}
