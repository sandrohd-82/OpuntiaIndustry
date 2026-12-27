export type HaccpCampoLottoUfficialeTipo = "lm" | "ingresso_mp";

export type HaccpCampoLottoUfficiale = {
  tipo: HaccpCampoLottoUfficialeTipo;
  id: string;
  codice: string;
  fornitoreId: string;
  fornitoreTarga: string;
  fornitoreNome: string;
  materiaPrimaId: string;
  materiaCodice: string;
  materiaNome: string;
  ddt: string;
  quantita: number;
  unita: string;
  stato: string;
  dataRiferimento: string;
};

export type HaccpCampoLottiUfficiali = {
  lotti: HaccpCampoLottoUfficiale[];
};

function testo(value: unknown): string {
  return String(value ?? "").trim();
}

function numero(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function tipoLotto(value: unknown): HaccpCampoLottoUfficialeTipo | null {
  return value === "lm" || value === "ingresso_mp" ? value : null;
}

export function mapLottiUfficiali(raw: unknown): HaccpCampoLottiUfficiali {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const lista = Array.isArray(root.lotti) ? root.lotti : [];
  return {
    lotti: lista.flatMap((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const tipo = tipoLotto(row.tipo);
      const codice = testo(row.codice);
      if (!tipo || !codice) return [];
      return [
        {
          tipo,
          id: testo(row.id),
          codice,
          fornitoreId: testo(row.fornitore_id),
          fornitoreTarga: testo(row.fornitore_targa),
          fornitoreNome: testo(row.fornitore_nome),
          materiaPrimaId: testo(row.materia_prima_id),
          materiaCodice: testo(row.materia_codice),
          materiaNome: testo(row.materia_nome),
          ddt: testo(row.ddt),
          quantita: numero(row.quantita),
          unita: testo(row.unita) || "kg",
          stato: testo(row.stato),
          dataRiferimento: testo(row.data_riferimento),
        },
      ];
    }),
  };
}

export function trovaLottoUfficiale(
  catalogo: HaccpCampoLottiUfficiali,
  codice: string
): HaccpCampoLottoUfficiale | null {
  const cercato = codice.trim();
  return catalogo.lotti.find((lotto) => lotto.codice === cercato) ?? null;
}

export function etichettaLottoUfficiale(lotto: HaccpCampoLottoUfficiale): string {
  const origine = lotto.tipo === "lm" ? "Magazzino" : "Ingresso MP";
  const materia = lotto.materiaCodice || lotto.materiaNome;
  const fornitore = lotto.fornitoreTarga || lotto.fornitoreNome;
  const qta = `${lotto.quantita} ${lotto.unita}`.trim();
  return `${lotto.codice} · ${origine} · ${fornitore} · ${materia} · ${qta}`;
}

export function isLottoMagazzinoStorico(codice: string): boolean {
  return codice.trim().startsWith("MAG-");
}
