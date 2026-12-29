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

export function foglioFirmaErrore(input: {
  origine?: string | null;
  lottoCodice?: string | null;
  caricoLatoDestroPath?: string | null;
  caricoLatoSinistroPath?: string | null;
  tempAreaVentilataC?: number | null;
  esitoRicevimento?: string | null;
  note?: string | null;
}): string | null {
  if (!input.lottoCodice) return "Genera prima il codice lotto.";
  if (input.origine !== "inventario_magazzino") {
    if (!String(input.caricoLatoSinistroPath ?? "").trim()) {
      return "Carica la foto del lato sinistro del carico.";
    }
    if (!String(input.caricoLatoDestroPath ?? "").trim()) {
      return "Carica la foto del lato destro del carico.";
    }
  }
  return foglioSop01Errore(input);
}
