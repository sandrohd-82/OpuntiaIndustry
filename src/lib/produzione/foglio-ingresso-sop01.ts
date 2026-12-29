export const FIFO_ORE = [48, 72] as const;
export type FifoOre = (typeof FIFO_ORE)[number];

export const ESITI_RICEVIMENTO = ["conforme", "non_conforme"] as const;
export type EsitoRicevimento = (typeof ESITI_RICEVIMENTO)[number];

export function foglioSop01Errore(input: {
  origine?: string | null;
  tempAreaVentilataC?: number | null;
  fifoOre?: number | null;
  esitoRicevimento?: string | null;
  ncNote?: string | null;
}): string | null {
  if (input.origine === "inventario_magazzino") return null;
  if (
    input.tempAreaVentilataC == null ||
    !Number.isFinite(Number(input.tempAreaVentilataC))
  ) {
    return "Inserisci la temperatura dell’area ventilata.";
  }
  if (input.fifoOre !== 48 && input.fifoOre !== 72) {
    return "Indica il FIFO: 48 o 72 ore.";
  }
  if (input.esitoRicevimento !== "conforme" && input.esitoRicevimento !== "non_conforme") {
    return "Indica l’esito del ricevimento.";
  }
  if (
    input.esitoRicevimento === "non_conforme" &&
    String(input.ncNote ?? "").trim().length < 3
  ) {
    return "Per un ricevimento non conforme servono le note.";
  }
  return null;
}
