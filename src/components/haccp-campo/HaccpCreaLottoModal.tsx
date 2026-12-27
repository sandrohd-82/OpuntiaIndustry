"use client";

import { useEffect, useMemo, useState } from "react";
import {
  anteprimaLottoHaccpCampoAction,
  creaLottoHaccpCampoAction,
} from "@/app/actions/haccp-campo";
import { oggiIso } from "@/lib/haccp-campo/lotti";
import {
  etichettaQuantitaTipo,
  prefissoLottoIngresso,
  type HaccpCampoConfezionamento,
} from "@/lib/haccp-campo/lotti-ufficiali";
import {
  etichettaFornitoreSop01,
  etichettaMateriaSop01,
  fornitoriPerRicevimento,
  materieDelFornitore,
  type HaccpCampoSop01Catalogo,
} from "@/lib/haccp-campo/sop01";

type QuantitaTipo = "reale" | "stimato";

export function HaccpCreaLottoModal({
  sop01,
  confezionamenti,
  onClose,
  onCreated,
}: {
  sop01: HaccpCampoSop01Catalogo;
  confezionamenti: HaccpCampoConfezionamento[];
  onClose: () => void;
  onCreated: (lotto: {
    lottoCodice: string;
    fornitoreId: string;
    materiaPrimaId: string;
    ddt: string;
    quantita: number;
    bins: number;
  }) => Promise<void> | void;
}) {
  const fornitori = useMemo(() => fornitoriPerRicevimento(sop01), [sop01]);
  const [fornitoreId, setFornitoreId] = useState("");
  const [materiaId, setMateriaId] = useState("");
  const [ddt, setDdt] = useState("");
  const [ddtData, setDdtData] = useState("");
  const [quantita, setQuantita] = useState("");
  const [quantitaTipo, setQuantitaTipo] = useState<QuantitaTipo>("stimato");
  const [confezionamentoId, setConfezionamentoId] = useState(confezionamenti[0]?.id ?? "");
  const [bins, setBins] = useState("");
  const [arrivato, setArrivato] = useState(oggiIso());
  const [note, setNote] = useState("");
  const [lottoAnteprima, setLottoAnteprima] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const materie = materieDelFornitore(sop01, fornitoreId);
  const fornitore = fornitori.find((item) => item.id === fornitoreId);
  const materia = materie.find((item) => item.id === materiaId);
  const contenitore = confezionamenti.find((item) => item.id === confezionamentoId);
  const prefisso = prefissoLottoIngresso(arrivato);

  useEffect(() => {
    let attivo = true;
    setLottoAnteprima(prefisso ? `${prefisso}…` : "");
    if (!arrivato) return;
    void anteprimaLottoHaccpCampoAction(arrivato).then((res) => {
      if (!attivo) return;
      if (res.success) setLottoAnteprima(res.lottoCodice);
    });
    return () => {
      attivo = false;
    };
  }, [arrivato, prefisso]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await creaLottoHaccpCampoAction({
      fornitoreId,
      materiaPrimaId: materiaId,
      ddt,
      ddtData: ddtData || null,
      quantita: Number(quantita),
      quantitaTipo,
      confezionamentoId,
      bins: Number(bins),
      arrivato,
      note,
    });
    setPending(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    await onCreated({
      lottoCodice: res.lottoCodice,
      fornitoreId: res.fornitoreId,
      materiaPrimaId: res.materiaPrimaId,
      ddt: res.ddt,
      quantita: res.quantita,
      bins: res.bins,
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-3 sm:items-center">
      <form
        onSubmit={onSubmit}
        className="max-h-[92dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-3xl bg-white p-4 shadow-xl"
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Lotto ufficiale
          </p>
          <h3 className="text-lg font-extrabold">Crea nuovo lotto</h3>
          <p className="text-xs text-slate-500">
            Il codice si aggiorna con la data di arrivo. Gli altri dati compaiono
            nell&apos;anteprima mentre li inserisci.
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 px-3 py-3 text-sm text-emerald-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Anteprima lotto
          </p>
          <p className="text-lg font-extrabold">{lottoAnteprima || "—"}</p>
          <p>{fornitore ? etichettaFornitoreSop01(fornitore) : "Fornitore da selezionare"}</p>
          <p>{materia ? etichettaMateriaSop01(materia) : "Materia prima da selezionare"}</p>
          <p>{ddt.trim() ? `DDT ${ddt.trim()}` : "DDT da inserire"}</p>
          <p>
            {quantita
              ? `${quantita} · ${etichettaQuantitaTipo(quantitaTipo)}`
              : `Peso da inserire · ${etichettaQuantitaTipo(quantitaTipo)}`}
          </p>
          <p>
            {contenitore ? contenitore.nome : "Contenitore da selezionare"}
            {bins ? ` · ${bins}` : ""}
          </p>
          <p>{arrivato ? `Arrivo ${arrivato.split("-").reverse().join("/")}` : "Data arrivo da inserire"}</p>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Fornitore</span>
          <select
            value={fornitoreId}
            onChange={(e) => {
              setFornitoreId(e.target.value);
              setMateriaId("");
            }}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          >
            <option value="">Seleziona…</option>
            {fornitori.map((item) => (
              <option key={item.id} value={item.id}>
                {etichettaFornitoreSop01(item)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Materia prima</span>
          <select
            value={materiaId}
            onChange={(e) => setMateriaId(e.target.value)}
            required
            disabled={!fornitoreId}
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          >
            <option value="">Seleziona…</option>
            {materie.map((item) => (
              <option key={item.id} value={item.id}>
                {etichettaMateriaSop01(item)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">N. DDT</span>
          <input
            value={ddt}
            onChange={(e) => setDdt(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Data DDT</span>
          <input
            type="date"
            value={ddtData}
            onChange={(e) => setDdtData(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Peso / quantità arrivata</span>
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={quantita}
            onChange={(e) => setQuantita(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        <fieldset className="rounded-xl border border-slate-200 px-3 py-3">
          <legend className="px-1 text-xs font-bold text-slate-700">Tipo peso</legend>
          <div className="flex gap-4">
            {(["stimato", "reale"] as const).map((tipo) => (
              <label key={tipo} className="inline-flex items-center gap-2 text-sm font-semibold">
                <input
                  type="radio"
                  name="quantitaTipo"
                  checked={quantitaTipo === tipo}
                  onChange={() => setQuantitaTipo(tipo)}
                />
                {etichettaQuantitaTipo(tipo)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Tipo contenitore</span>
          <select
            value={confezionamentoId}
            onChange={(e) => setConfezionamentoId(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          >
            <option value="">Seleziona…</option>
            {confezionamenti.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">
            {contenitore?.labelNumero ?? "Numero contenitori"}
          </span>
          <input
            type="number"
            step="1"
            min="1"
            value={bins}
            onChange={(e) => setBins(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Data arrivo</span>
          <input
            type="date"
            value={arrivato}
            onChange={(e) => setArrivato(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Note</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>
        ) : null}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl bg-slate-100 py-3 text-sm font-extrabold text-slate-700"
          >
            Annulla
          </button>
          <button
            type="submit"
            disabled={pending}
            className="flex-1 rounded-2xl bg-[#1b4332] py-3 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {pending ? "Creazione…" : "Crea lotto"}
          </button>
        </div>
      </form>
    </div>
  );
}
