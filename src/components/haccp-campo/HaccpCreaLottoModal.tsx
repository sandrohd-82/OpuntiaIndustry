"use client";

import { useMemo, useState } from "react";
import { creaLottoHaccpCampoAction } from "@/app/actions/haccp-campo";
import { oggiIso } from "@/lib/haccp-campo/lotti";
import type { HaccpCampoConfezionamento } from "@/lib/haccp-campo/lotti-ufficiali";
import {
  etichettaFornitoreSop01,
  etichettaMateriaSop01,
  fornitoriPerRicevimento,
  materieDelFornitore,
  type HaccpCampoSop01Catalogo,
} from "@/lib/haccp-campo/sop01";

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
  const [confezionamentoId, setConfezionamentoId] = useState(confezionamenti[0]?.id ?? "");
  const [bins, setBins] = useState("");
  const [arrivato, setArrivato] = useState(oggiIso());
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const materie = materieDelFornitore(sop01, fornitoreId);
  const contenitore = confezionamenti.find((item) => item.id === confezionamentoId);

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
            Il sistema apre il foglio ingresso MP e genera il codice. Il lotto resta nel
            gestionale anche dopo l&apos;azzeramento dei registri di prova.
          </p>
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
            {fornitori.map((fornitore) => (
              <option key={fornitore.id} value={fornitore.id}>
                {etichettaFornitoreSop01(fornitore)}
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
            {materie.map((materia) => (
              <option key={materia.id} value={materia.id}>
                {etichettaMateriaSop01(materia)}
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
          <span className="mb-1 block text-xs font-bold text-slate-700">Quantità arrivata</span>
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
