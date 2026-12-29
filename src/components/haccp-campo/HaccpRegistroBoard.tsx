"use client";

import { useEffect, useMemo, useState } from "react";
import {
  anteprimaLottoProduzioneHaccpCampoAction,
  salvaHaccpCampoAction,
  archiviaHaccpCampoAction,
} from "@/app/actions/haccp-campo";
import { HaccpCreaLottoModal } from "@/components/haccp-campo/HaccpCreaLottoModal";
import { useHaccpCampo } from "@/components/haccp-campo/HaccpCampoProvider";
import {
  etichettaQuandoRegistrazione,
  giacenzaMagazzino,
  isLottoLavorazione,
  oggiIso,
  pesoLottoLavorazione,
  prelieviCampionamento,
  residuoSpedibile,
  semilavoratoDisponibile,
} from "@/lib/haccp-campo/lotti";
import {
  codiciLottoCollegati,
  dettaglioDocumentiLotto,
  etichettaLottoUfficiale,
  trovaLottoUfficiale,
} from "@/lib/haccp-campo/lotti-ufficiali";
import { etichettaProdottoHaccp, trovaProdottoHaccp } from "@/lib/haccp-campo/prodotti";
import { etichettaClienteHaccp } from "@/lib/haccp-campo/clienti";
import { localiPerRegistro } from "@/lib/haccp-campo/catalogo";
import { parseLottoAgrinsicilia } from "@/lib/magazzino/lotto-agrinsicilia";
import {
  etichettaFornitoreSop01,
  etichettaMateriaSop01,
  fornitoriPerRicevimento,
  materieDelFornitore,
} from "@/lib/haccp-campo/sop01";
import {
  registroByTipo,
  type HaccpCampoCampo,
  type HaccpCampoTipo,
} from "@/lib/haccp-campo/tipi";

function defaultValue(campo: HaccpCampoCampo): string | boolean {
  if (campo.kind === "checkbox") return false;
  if (campo.kind === "date") return oggiIso();
  if (campo.kind === "time") return campo.key.toLowerCase().includes("fine") ? "18:00" : "08:00";
  if (campo.key === "fifoOre") return "48";
  if (campo.key === "esito") return "CONFORME";
  if (campo.key === "coaAllegato") return "SI";
  if (campo.key === "statoLotto") return "IN QUARANTENA";
  if (campo.key === "statoPnc") return "APERTA";
  if (campo.key === "controlloSetacciMagneti") return "Conformi";
  if (campo.key === "esitoPhEur") return "CONFORME Ph. Eur. 5.1.8 Tab. C";
  if (campo.key === "postazione") {
    return "Postazioni Esche Esterno 01-08 + Lampade UV Interno 01-04";
  }
  if (campo.key === "rilevazione") {
    return "Nessuna traccia di roditori o infestanti delle derrate";
  }
  return "";
}

export function HaccpRegistroBoard({ tipo }: { tipo: HaccpCampoTipo }) {
  const registro = registroByTipo(tipo)!;
  const {
    catalogo,
    sop01,
    lottiUfficiali,
    confezionamenti,
    prodotti,
    clienti,
    registrazioni,
    loading,
    error,
    refresh,
  } = useHaccpCampo();
  const [values, setValues] = useState<Record<string, string | boolean>>(() => {
    const init: Record<string, string | boolean> = {};
    for (const campo of registro.campi) init[campo.key] = defaultValue(campo);
    return init;
  });
  const [ncNote, setNcNote] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [creaLottoAperto, setCreaLottoAperto] = useState(false);
  const [lottoLAnteprima, setLottoLAnteprima] = useState("");

  const lottiMagazzino = useMemo(
    () =>
      registrazioni
        .filter((r) => r.tipo === "ricevimento")
        .filter((r) => Boolean(trovaLottoUfficiale(lottiUfficiali, r.lotto)))
        .map((r) => {
          const ufficiale = trovaLottoUfficiale(lottiUfficiali, r.lotto);
          const collegati = ufficiale
            ? codiciLottoCollegati(lottiUfficiali, ufficiale.codice)
            : [r.lotto];
          const codice = ufficiale?.tipo === "lm" ? ufficiale.codice : r.lotto;
          return {
            value: r.lotto,
            label: `${codice} · residuo ${giacenzaMagazzino(registrazioni, collegati).residuoKg} kg`,
          };
        }),
    [lottiUfficiali, registrazioni]
  );
  const lottiProduzione = useMemo(
    () =>
      registrazioni
        .filter((r) => r.tipo === "produzione" || r.tipo === "unione_lotti")
        .map((r) => ({ value: r.lotto, label: r.lotto })),
    [registrazioni]
  );
  const lottiProduzioneL = useMemo(() => {
    const visti = new Set<string>();
    return registrazioni
      .filter((r) => r.tipo === "produzione" || r.tipo === "unione_lotti")
      .filter((r) => r.lotto.startsWith("L-"))
      .filter((r) => {
        if (visti.has(r.lotto)) return false;
        visti.add(r.lotto);
        return true;
      })
      .map((r) => ({
        value: r.lotto,
        label: `${r.lotto} · ${pesoLottoLavorazione(registrazioni, r.lotto)} kg`,
      }));
  }, [registrazioni]);
  const lottiTriturati = useMemo(
    () =>
      registrazioni
        .filter((r) => r.tipo === "triturazione")
        .filter((r, idx, arr) => arr.findIndex((x) => x.lotto === r.lotto) === idx)
        .map((r) => ({
          value: r.lotto,
          label: `${r.lotto} · ${residuoSpedibile(registrazioni, r.lotto)} kg`,
        })),
    [registrazioni]
  );
  const lottiTrituratiL = useMemo(
    () => lottiTriturati.filter((lotto) => isLottoLavorazione(lotto.value)),
    [lottiTriturati]
  );
  const campionamenti = useMemo(
    () =>
      registrazioni
        .filter((r) => r.tipo === "campionamento")
        .filter((r) => r.lotto.startsWith("L-"))
        .map((r) => ({
          value: r.id,
          label: `${r.codice} · ${r.lotto} · ${r.dataLavoro}`,
        })),
    [registrazioni]
  );
  const lottiPnc = useMemo(() => {
    const ufficiali = lottiUfficiali.lotti.map((lotto) => ({
      value: lotto.codice,
      label: etichettaLottoUfficiale(lotto),
    }));
    const visti = new Set(ufficiali.map((lotto) => lotto.value));
    const lavorazione = lottiProduzioneL.filter((lotto) => {
      if (visti.has(lotto.value)) return false;
      visti.add(lotto.value);
      return true;
    });
    return [...lavorazione, ...ufficiali];
  }, [lottiProduzioneL, lottiUfficiali]);

  useEffect(() => {
    if (tipo !== "produzione" && tipo !== "unione_lotti") {
      setLottoLAnteprima("");
      return;
    }
    const data = String(values.data ?? "");
    let targa = "";
    let fornitoreTarga = "";
    let codiceMp = "";
    if (tipo === "produzione") {
      const lotto = trovaLottoUfficiale(lottiUfficiali, String(values.lottoMagOrigine ?? ""));
      const prodotto = trovaProdottoHaccp(prodotti, String(values.articoloId ?? ""));
      targa = prodotto?.codice ?? "";
      fornitoreTarga = lotto?.fornitoreTarga ?? "";
      codiceMp = lotto?.codiceMp ?? "";
    } else {
      const primo = parseLottoAgrinsicilia(String(values.lotto1 ?? ""));
      targa = primo?.targaProdotto ?? "";
      fornitoreTarga = primo?.targaFornitore ?? "";
      codiceMp = primo?.ddt ?? "";
    }
    if (!data || !targa || !fornitoreTarga || codiceMp.length !== 11) {
      setLottoLAnteprima("");
      return;
    }
    let attivo = true;
    void anteprimaLottoProduzioneHaccpCampoAction({
      data,
      targa,
      fornitoreTarga,
      codiceMp,
    }).then((res) => {
      if (!attivo) return;
      setLottoLAnteprima(res.success ? res.lottoCodice : "");
    });
    return () => {
      attivo = false;
    };
  }, [
    tipo,
    values.data,
    values.lottoMagOrigine,
    values.articoloId,
    values.lotto1,
    lottiUfficiali,
    prodotti,
  ]);

  if (loading) return <p className="text-sm text-slate-500">Caricamento…</p>;
  if (error) return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;

  const lista = registrazioni.filter((r) => r.tipo === tipo);
  const lottoMag = String(values.lottoMagOrigine ?? "");
  const collegatiLav = lottoMag ? codiciLottoCollegati(lottiUfficiali, lottoMag) : [];
  const giac = lottoMag ? giacenzaMagazzino(registrazioni, collegatiLav) : null;
  const semi = lottoMag ? semilavoratoDisponibile(registrazioni, collegatiLav) : null;
  const lottoRicevimento = trovaLottoUfficiale(
    lottiUfficiali,
    String(values.lottoUfficiale ?? "")
  );
  const lottoLavorazione = trovaLottoUfficiale(lottiUfficiali, lottoMag);
  const prodottoSel = trovaProdottoHaccp(prodotti, String(values.articoloId ?? ""));
  const lottoUnione = parseLottoAgrinsicilia(String(values.lotto1 ?? ""));
  const lottoCampionamento = String(values.lottoProd ?? "");
  const pesoCampionamento = Number(values.pesoLottoKg ?? 0);
  const prelievi =
    tipo === "campionamento" && pesoCampionamento > 0
      ? prelieviCampionamento(pesoCampionamento)
      : null;

  function optionsFor(campo: HaccpCampoCampo) {
    if (campo.options) return campo.options;
    if (campo.anagrafica === "fornitore_mp") {
      const elenco =
        tipo === "ricevimento" ? fornitoriPerRicevimento(sop01) : sop01.fornitori;
      return elenco.map((fornitore) => ({
        value: fornitore.id,
        label: etichettaFornitoreSop01(fornitore),
      }));
    }
    if (campo.anagrafica === "materia_prima") {
      return materieDelFornitore(sop01, String(values.fornitoreId ?? "")).map((materia) => ({
        value: materia.id,
        label: etichettaMateriaSop01(materia),
      }));
    }
    if (campo.anagrafica === "cliente") {
      return clienti.clienti.map((cliente) => ({
        value: cliente.id,
        label: etichettaClienteHaccp(cliente),
      }));
    }
    if (tipo === "produzione" && campo.key === "articoloId") {
      return prodotti.prodotti.map((prodotto) => ({
        value: prodotto.codice,
        label: etichettaProdottoHaccp(prodotto),
      }));
    }
    if (campo.catalogo) {
      const voci =
        campo.catalogo === "locale" && (tipo === "termoigro" || tipo === "sanificazione")
          ? localiPerRegistro(catalogo, tipo)
          : catalogo.filter((c) => c.tipo === campo.catalogo);
      return voci.map((c) => ({
        value: campo.catalogoValue === "nome" ? c.nome : c.codice,
        label: c.dettaglio ? `${c.nome} · ${c.dettaglio}` : c.nome,
      }));
    }
    if (campo.fromLotti === "ufficiale") {
      return lottiUfficiali.lotti.map((lotto) => ({
        value: lotto.codice,
        label: etichettaLottoUfficiale(lotto),
      }));
    }
    if (campo.fromLotti === "magazzino") return lottiMagazzino;
    if (campo.fromLotti === "produzione") {
      return tipo === "triturazione" || tipo === "campionamento" || tipo === "termoigro"
        ? lottiProduzioneL
        : lottiProduzione;
    }
    if (campo.fromLotti === "triturato") {
      return lottiTrituratiL;
    }
    if (campo.fromLotti === "campionamento") return campionamenti;
    if (campo.fromLotti === "pnc") return lottiPnc;
    return [];
  }

  function onSelectChange(campo: HaccpCampoCampo, value: string) {
    setValues((prev) => {
      const next = { ...prev, [campo.key]: value };
      if (campo.fromLotti === "ufficiale") {
        const lotto = trovaLottoUfficiale(lottiUfficiali, value);
        next.fornitoreId = lotto?.fornitoreId ?? "";
        next.codMp = lotto?.materiaPrimaId ?? "";
        if (lotto?.ddt) next.ddt = lotto.ddt;
        if (lotto?.quantita && lotto.unita === "kg") next.pesoNetto = String(lotto.quantita);
        if (lotto?.bins) next.numeroBins = String(lotto.bins);
      }
      if (campo.anagrafica === "fornitore_mp") {
        const materie = materieDelFornitore(sop01, value);
        const attuale = String(prev.codMp ?? "");
        if (!materie.some((materia) => materia.id === attuale)) {
          next.codMp = "";
        }
      }
      if (tipo === "campionamento" && campo.key === "lottoProd") {
        const peso = pesoLottoLavorazione(registrazioni, value);
        if (peso > 0) next.pesoLottoKg = String(peso);
      }
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    const payload: Record<string, unknown> = {};
    for (const campo of registro.campi) {
      const raw = values[campo.key];
      if (campo.kind === "checkbox") payload[campo.key] = raw === true;
      else if (campo.kind === "number") payload[campo.key] = raw === "" ? "" : Number(raw);
      else payload[campo.key] = raw;
    }
    const res = await salvaHaccpCampoAction({ tipo, payload, ncNote });
    setPending(false);
    if (!res.success) {
      setMessage(res.error);
      return;
    }
    setMessage(
      res.avviso
        ? `Salvato ${res.registrazione.codice}. ${res.avviso}`
        : `Salvato ${res.registrazione.codice}. Dati di test aggiornati.`
    );
    setNcNote("");
    await refresh();
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
          {registro.sop}
        </p>
        <h2 className="text-xl font-extrabold">{registro.titolo}</h2>
        <p className="text-sm text-slate-500">{registro.sottotitolo}</p>
      </div>

      {giac ? (
        <p className="rounded-2xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-950">
          Giacenza lotto: {giac.residuoKg} kg
          {semi ? ` · Semilavorato disponibile: ${semi.residuoKg} kg` : ""}
        </p>
      ) : null}

      {tipo === "ricevimento" ? (
        <button
          type="button"
          onClick={() => setCreaLottoAperto(true)}
          className="w-full rounded-2xl bg-white py-3 text-sm font-extrabold text-[#1b4332] shadow-sm"
        >
          Crea nuovo lotto
        </button>
      ) : null}
      {(tipo === "lavaggio_taglio" || tipo === "produzione") && lottiMagazzino.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun lotto ufficiale già ricevuto. Completa prima il ricevimento del Codice MP
          oppure del lotto LM- identificato in magazzino.
        </p>
      ) : null}
      {tipo === "produzione" && prodotti.prodotti.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun articolo ufficiale disponibile per generare il lotto L-.
        </p>
      ) : null}
      {tipo === "triturazione" && lottiProduzioneL.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun lotto L- di produzione. Completa prima essiccazione o gel.
        </p>
      ) : null}
      {tipo === "unione_lotti" && lottiTrituratiL.length < 2 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Servono almeno due lotti L- già triturati.
        </p>
      ) : null}
      {tipo === "spedizione" && lottiTrituratiL.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun lotto L- già triturato. Completa prima la triturazione.
        </p>
      ) : null}
      {tipo === "spedizione" && clienti.clienti.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun cliente ufficiale con targa C. Completa l’anagrafica in Amministrazione.
        </p>
      ) : null}
      {(tipo === "campionamento" || tipo === "termoigro") && lottiProduzioneL.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun lotto L- già prodotto o unito. Completa prima essiccazione, gel o unione.
        </p>
      ) : null}
      {tipo === "referto" && campionamenti.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun campionamento su lotto L-. Completa prima il prelievo.
        </p>
      ) : null}
      {tipo === "pnc" && lottiPnc.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun lotto L- o lotto ufficiale di materia prima. I vecchi MAG- e LOT- non si selezionano.
        </p>
      ) : null}
      {tipo === "sanificazione" && localiPerRegistro(catalogo, "sanificazione").length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun locale nel catalogo ponte.
        </p>
      ) : null}
      {tipo === "campionamento" && lottoCampionamento && prelievi ? (
        <div className="rounded-2xl bg-emerald-50 px-3 py-3 text-sm text-emerald-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Prelievo SOP-08
          </p>
          <p className="font-extrabold">{lottoCampionamento}</p>
          <p>
            {prelievi.numPrelievi} prelievi · {prelievi.grammiTotali} g
          </p>
        </div>
      ) : null}
      {tipo === "ricevimento" && lottiUfficiali.lotti.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun lotto ufficiale di materia prima. Crea il lotto da qui: il sistema apre
          il foglio ingresso MP e genera il codice. I fogli di inventario prodotto
          proprio non si usano in ricevimento.
        </p>
      ) : null}
      {tipo === "ricevimento" && lottoRicevimento ? (
        <div className="rounded-2xl bg-white px-3 py-3 text-xs font-semibold text-slate-700 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Documenti ufficiali
          </p>
          {dettaglioDocumentiLotto(lottoRicevimento).map((riga) => (
            <p key={riga}>{riga}</p>
          ))}
        </div>
      ) : null}
      {(tipo === "lavaggio_taglio" || tipo === "produzione") && lottoLavorazione ? (
        <div className="rounded-2xl bg-white px-3 py-3 text-xs font-semibold text-slate-700 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Documenti ufficiali
          </p>
          {dettaglioDocumentiLotto(lottoLavorazione).map((riga) => (
            <p key={riga}>{riga}</p>
          ))}
        </div>
      ) : null}
      {(tipo === "produzione" || tipo === "unione_lotti") && lottoLAnteprima ? (
        <div className="rounded-2xl bg-emerald-50 px-3 py-3 text-sm text-emerald-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Anteprima lotto L-
          </p>
          <p className="text-lg font-extrabold">{lottoLAnteprima}</p>
          {tipo === "produzione" ? (
            <>
              <p>{prodottoSel ? etichettaProdottoHaccp(prodottoSel) : "Articolo da selezionare"}</p>
              <p>
                {lottoLavorazione
                  ? `${lottoLavorazione.fornitoreTarga} · Codice MP ${lottoLavorazione.codiceMp}`
                  : "Lotto ufficiale da selezionare"}
              </p>
            </>
          ) : (
            <p>
              {lottoUnione
                ? `${lottoUnione.targaProdotto} · Codice MP ${lottoUnione.ddt}`
                : "Primo lotto L- da selezionare"}
            </p>
          )}
        </div>
      ) : null}
      {tipo === "ricevimento" && fornitoriPerRicevimento(sop01).length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Nessun fornitore di materia prima abilitato con materie associate. Completa
          anagrafica, qualifica e materie in Amministrazione.
        </p>
      ) : null}
      {tipo === "ricevimento" &&
      String(values.fornitoreId ?? "") &&
      materieDelFornitore(sop01, String(values.fornitoreId ?? "")).length === 0 ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          Questo fornitore non ha materie prime associate.
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-3 rounded-3xl bg-white p-4 shadow-sm">
        {registro.campi.map((campo) => {
          const options = campo.kind === "select" ? optionsFor(campo) : [];
          return (
            <label key={campo.key} className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700">{campo.label}</span>
              {campo.kind === "textarea" ? (
                <textarea
                  value={String(values[campo.key] ?? "")}
                  onChange={(e) => setValues((p) => ({ ...p, [campo.key]: e.target.value }))}
                  required={campo.required}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
                />
              ) : campo.kind === "select" ? (
                <select
                  value={String(values[campo.key] ?? "")}
                  onChange={(e) => onSelectChange(campo, e.target.value)}
                  required={campo.required}
                  disabled={
                    (campo.anagrafica === "materia_prima" && !String(values.fornitoreId ?? "")) ||
                    (tipo === "ricevimento" &&
                      (campo.anagrafica === "fornitore_mp" || campo.anagrafica === "materia_prima"))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
                >
                  <option value="">Seleziona…</option>
                  {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : campo.kind === "checkbox" ? (
                <input
                  type="checkbox"
                  checked={values[campo.key] === true}
                  onChange={(e) => setValues((p) => ({ ...p, [campo.key]: e.target.checked }))}
                  className="h-5 w-5"
                />
              ) : (
                <input
                  type={campo.kind}
                  step={campo.step}
                  value={String(values[campo.key] ?? "")}
                  onChange={(e) => setValues((p) => ({ ...p, [campo.key]: e.target.value }))}
                  required={campo.required}
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
                />
              )}
            </label>
          );
        })}

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">
            Nota non conformità / azione correttiva
          </span>
          <textarea
            value={ncNote}
            onChange={(e) => setNcNote(e.target.value)}
            rows={2}
            placeholder="Obbligatoria se un CCP è fuori limite"
            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          />
        </label>

        {message ? (
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold">{message}</p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-[#1b4332] py-3.5 text-sm font-extrabold text-white disabled:opacity-60"
        >
          {pending ? "Salvataggio…" : "Salva registrazione ufficiale"}
        </button>
      </form>

      {creaLottoAperto ? (
        <HaccpCreaLottoModal
          sop01={sop01}
          confezionamenti={confezionamenti}
          onClose={() => setCreaLottoAperto(false)}
          onCreated={async (lotto) => {
            setCreaLottoAperto(false);
            await refresh();
            setValues((prev) => ({
              ...prev,
              lottoUfficiale: lotto.lottoCodice,
              fornitoreId: lotto.fornitoreId,
              codMp: lotto.materiaPrimaId,
              ddt: lotto.ddt,
              pesoNetto: String(lotto.quantita),
              numeroBins: String(lotto.bins),
            }));
            setMessage(`Creato il lotto ${lotto.lottoCodice}. Completa il ricevimento.`);
          }}
        />
      ) : null}

      <section className="space-y-2">
        <h3 className="text-sm font-extrabold">Storico del registro</h3>
        {lista.length === 0 ? (
          <p className="rounded-2xl bg-white p-4 text-sm text-slate-500">Nessuna riga ancora.</p>
        ) : (
          lista.map((r) => (
            <article key={r.id} className="rounded-2xl bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-emerald-800">{r.codice}</p>
                  <p className="text-sm font-semibold">{r.lotto || r.dataLavoro}</p>
                  <p className="text-xs text-slate-500">
                    {etichettaQuandoRegistrazione(r)} · {r.esito} · v{r.versione} · {r.stato}
                  </p>
                  {r.tipo === "ricevimento" && String(r.payload.dataArrivo ?? "") ? (
                    <p className="text-xs text-slate-500">
                      Arrivo {String(r.payload.dataArrivo).slice(0, 10).split("-").reverse().join("/")}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="text-[11px] font-bold text-slate-400"
                  onClick={async () => {
                    if (!confirm("Archiviare questa registrazione? Resta nello storico, non viene cancellata.")) {
                      return;
                    }
                    await archiviaHaccpCampoAction(r.id);
                    await refresh();
                  }}
                >
                  Archivia
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
