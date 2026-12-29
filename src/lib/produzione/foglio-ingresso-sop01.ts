export const VALUTAZIONI_FORNITURA = [
  "regolare",
  "con_non_conformita",
  "non_accettabile",
] as const;
export type ValutazioneFornitura = (typeof VALUTAZIONI_FORNITURA)[number];

export function normalizzaValutazioneFornitura(
  raw: string | null | undefined
): ValutazioneFornitura | null {
  if (raw === "regolare" || raw === "conforme") return "regolare";
  if (raw === "con_non_conformita" || raw === "non_conforme") {
    return "con_non_conformita";
  }
  if (raw === "non_accettabile") return "non_accettabile";
  return null;
}

export function nomeFirmaFoglio(profile: {
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  email?: string | null;
}): string {
  const last = String(profile.last_name ?? "").trim();
  const first = String(profile.first_name ?? "").trim();
  if (last && first) return `${last} ${first}`;
  const full = String(profile.full_name ?? "").trim();
  if (full) {
    const parts = full.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[parts.length - 1]} ${parts.slice(0, -1).join(" ")}`;
    }
    return full;
  }
  return String(profile.email ?? "Operatore").trim() || "Operatore";
}

export function foglioSop01Errore(input: {
  origine?: string | null;
  tempAreaVentilataC?: number | null;
  esitoRicevimento?: string | null;
  note?: string | null;
  ncNote?: string | null;
}): string | null {
  if (input.origine === "inventario_magazzino") return null;
  if (
    input.tempAreaVentilataC == null ||
    !Number.isFinite(Number(input.tempAreaVentilataC))
  ) {
    return "Inserisci la temperatura dell’area ventilata.";
  }
  const valutazione = normalizzaValutazioneFornitura(input.esitoRicevimento);
  if (!valutazione) {
    return "Indica la valutazione della fornitura.";
  }
  const note = String(input.note ?? input.ncNote ?? "").trim();
  if (valutazione !== "regolare" && note.length < 3) {
    return "Se la fornitura non è regolare le note sono obbligatorie.";
  }
  return null;
}

export const FOGLIO_FIRMA_CAMPI = [
  "fornitore",
  "materia",
  "quantita",
  "confezionamento",
  "foto_sinistro",
  "foto_destro",
  "mezzo",
  "autista",
  "operatore",
  "temperatura",
  "valutazione",
  "note",
] as const;
export type FoglioFirmaCampo = (typeof FOGLIO_FIRMA_CAMPI)[number];

export type FoglioFirmaCampoMancante = {
  campo: FoglioFirmaCampo;
  messaggio: string;
};

export function foglioFirmaCampiMancanti(input: {
  origine?: string | null;
  lottoCodice?: string | null;
  fornitoreId?: string | null;
  materiaPrimaId?: string | null;
  quantita?: number | string | null;
  confezioniOk?: boolean;
  caricoLatoDestroPath?: string | null;
  caricoLatoSinistroPath?: string | null;
  mezzoId?: string | null;
  autistaContattoId?: string | null;
  operatoreMulettoId?: string | null;
  tempAreaVentilataC?: number | null;
  esitoRicevimento?: string | null;
  note?: string | null;
  ncNote?: string | null;
}): FoglioFirmaCampoMancante[] {
  const mancanti: FoglioFirmaCampoMancante[] = [];
  if (!String(input.fornitoreId ?? "").trim()) {
    mancanti.push({ campo: "fornitore", messaggio: "Seleziona il fornitore." });
  }
  if (!String(input.materiaPrimaId ?? "").trim()) {
    mancanti.push({
      campo: "materia",
      messaggio: "Seleziona la materia prima.",
    });
  }
  const quantita = Number(String(input.quantita ?? "").replace(",", "."));
  if (!Number.isFinite(quantita) || quantita <= 0) {
    mancanti.push({ campo: "quantita", messaggio: "Inserisci la quantità." });
  }
  if (input.confezioniOk === false) {
    mancanti.push({
      campo: "confezionamento",
      messaggio: "Seleziona almeno un confezionamento e il numero.",
    });
  }
  if (input.origine !== "inventario_magazzino") {
    if (!String(input.caricoLatoSinistroPath ?? "").trim()) {
      mancanti.push({
        campo: "foto_sinistro",
        messaggio: "Carica la foto del lato sinistro del carico.",
      });
    }
    if (!String(input.caricoLatoDestroPath ?? "").trim()) {
      mancanti.push({
        campo: "foto_destro",
        messaggio: "Carica la foto del lato destro del carico.",
      });
    }
  }
  if (!String(input.mezzoId ?? "").trim()) {
    mancanti.push({ campo: "mezzo", messaggio: "Seleziona il mezzo." });
  }
  if (!String(input.autistaContattoId ?? "").trim()) {
    mancanti.push({ campo: "autista", messaggio: "Seleziona l'autista." });
  }
  if (!String(input.operatoreMulettoId ?? "").trim()) {
    mancanti.push({
      campo: "operatore",
      messaggio: "Seleziona l'operatore muletto.",
    });
  }
  if (input.origine !== "inventario_magazzino") {
    if (
      input.tempAreaVentilataC == null ||
      !Number.isFinite(Number(input.tempAreaVentilataC))
    ) {
      mancanti.push({
        campo: "temperatura",
        messaggio: "Inserisci la temperatura dell’area ventilata.",
      });
    }
    const valutazione = normalizzaValutazioneFornitura(input.esitoRicevimento);
    if (!valutazione) {
      mancanti.push({
        campo: "valutazione",
        messaggio: "Indica la valutazione della fornitura.",
      });
    }
    const note = String(input.note ?? input.ncNote ?? "").trim();
    if (valutazione && valutazione !== "regolare" && note.length < 3) {
      mancanti.push({
        campo: "note",
        messaggio: "Se la fornitura non è regolare le note sono obbligatorie.",
      });
    }
  }
  return mancanti;
}

export function foglioFirmaErrore(input: {
  origine?: string | null;
  lottoCodice?: string | null;
  fornitoreId?: string | null;
  materiaPrimaId?: string | null;
  quantita?: number | string | null;
  confezioniOk?: boolean;
  caricoLatoDestroPath?: string | null;
  caricoLatoSinistroPath?: string | null;
  mezzoId?: string | null;
  autistaContattoId?: string | null;
  operatoreMulettoId?: string | null;
  tempAreaVentilataC?: number | null;
  esitoRicevimento?: string | null;
  note?: string | null;
  ncNote?: string | null;
}): string | null {
  if (!input.lottoCodice) return "Genera prima il codice lotto.";
  return foglioFirmaCampiMancanti(input)[0]?.messaggio ?? null;
}
