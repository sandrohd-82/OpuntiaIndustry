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
  documentoCodice: string;
  foglioHaccpCodice: string;
  caricoCodice: string;
  bins: number;
  codiceMp: string;
};

export type HaccpCampoLottiUfficiali = {
  lotti: HaccpCampoLottoUfficiale[];
};

export type HaccpCampoConfezionamento = {
  id: string;
  codice: string;
  nome: string;
  labelNumero: string;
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
          documentoCodice: testo(row.documento_codice),
          foglioHaccpCodice: testo(row.foglio_haccp_codice),
          caricoCodice: testo(row.carico_codice),
          bins: Math.max(0, Math.round(numero(row.bins))),
          codiceMp: testo(row.codice_mp) || (tipo === "ingresso_mp" ? codice : ""),
        },
      ];
    }),
  };
}

export function mapConfezionamentiMp(raw: unknown): HaccpCampoConfezionamento[] {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const lista = Array.isArray(root.confezionamenti) ? root.confezionamenti : [];
  return lista.flatMap((item) => {
    const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const id = testo(row.id);
    if (!id) return [];
    return [
      {
        id,
        codice: testo(row.codice),
        nome: testo(row.nome),
        labelNumero: testo(row.label_numero) || "Numero contenitori",
      },
    ];
  });
}

export function trovaLottoUfficiale(
  catalogo: HaccpCampoLottiUfficiali,
  codice: string
): HaccpCampoLottoUfficiale | null {
  const cercato = codice.trim();
  return (
    catalogo.lotti.find((lotto) => lotto.codice === cercato) ??
    catalogo.lotti.find((lotto) => lotto.codiceMp === cercato) ??
    null
  );
}

export function codiciLottoCollegati(
  catalogo: HaccpCampoLottiUfficiali,
  codice: string
): string[] {
  const cercato = codice.trim();
  if (!cercato) return [];
  const lotto = trovaLottoUfficiale(catalogo, cercato);
  const codes = new Set<string>([cercato]);
  if (lotto?.codice) codes.add(lotto.codice);
  if (lotto?.codiceMp) codes.add(lotto.codiceMp);
  for (const item of catalogo.lotti) {
    if (item.codiceMp && lotto?.codiceMp && item.codiceMp === lotto.codiceMp) {
      codes.add(item.codice);
    }
  }
  return [...codes];
}

export function etichettaLottoUfficiale(lotto: HaccpCampoLottoUfficiale): string {
  const origine = lotto.tipo === "lm" ? "Magazzino" : "Ingresso MP";
  const materia = lotto.materiaCodice || lotto.materiaNome;
  const fornitore = lotto.fornitoreTarga || lotto.fornitoreNome;
  const qta = `${lotto.quantita} ${lotto.unita}`.trim();
  return `${lotto.codice} · ${origine} · ${fornitore} · ${materia} · ${qta}`;
}

export function dettaglioDocumentiLotto(lotto: HaccpCampoLottoUfficiale): string[] {
  const arrivo = lotto.dataRiferimento
    ? lotto.dataRiferimento.slice(0, 10).split("-").reverse().join("/")
    : "";
  const righe = [
    lotto.codiceMp ? `Codice MP ${lotto.codiceMp}` : "",
    lotto.documentoCodice ? `Foglio ${lotto.documentoCodice}` : "",
    lotto.caricoCodice ? `Carico ${lotto.caricoCodice}` : "",
    lotto.foglioHaccpCodice ? `HACCP ${lotto.foglioHaccpCodice}` : "",
    lotto.ddt ? `DDT ${lotto.ddt}` : "",
    `${lotto.quantita} ${lotto.unita}`,
    lotto.bins > 0 ? `${lotto.bins} contenitori` : "",
    arrivo ? `Arrivo ${arrivo}` : "",
    lotto.stato ? `Stato ${lotto.stato}` : "",
  ];
  return righe.filter(Boolean);
}

export function isLottoMagazzinoStorico(codice: string): boolean {
  return codice.trim().startsWith("MAG-");
}

export function prefissoLottoIngresso(dataIso: string): string {
  const [y, m, d] = dataIso.split("-");
  if (!y || !m || !d) return "";
  return `${d}${m}${y.slice(2)}`;
}

export function etichettaQuantitaTipo(tipo: "reale" | "stimato"): string {
  return tipo === "reale" ? "Certo" : "Approssimativo";
}
