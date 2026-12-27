export type HaccpCampoProdotto = {
  id: string;
  codice: string;
  nome: string;
  isBio: boolean;
  isGel: boolean;
};

export type HaccpCampoProdotti = {
  prodotti: HaccpCampoProdotto[];
};

function testo(value: unknown): string {
  return String(value ?? "").trim();
}

export function mapProdottiPropri(raw: unknown): HaccpCampoProdotti {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const lista = Array.isArray(root.prodotti) ? root.prodotti : [];
  return {
    prodotti: lista.flatMap((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const id = testo(row.id);
      const codice = testo(row.codice);
      if (!id || !codice) return [];
      return [
        {
          id,
          codice,
          nome: testo(row.nome),
          isBio: row.is_bio === true,
          isGel: row.is_gel === true,
        },
      ];
    }),
  };
}

export function etichettaProdottoHaccp(prodotto: HaccpCampoProdotto): string {
  const bio = prodotto.isBio ? " · Bio" : "";
  return `${prodotto.codice} · ${prodotto.nome}${bio}`;
}

export function trovaProdottoHaccp(
  catalogo: HaccpCampoProdotti,
  codice: string
): HaccpCampoProdotto | null {
  const cercato = codice.trim();
  return catalogo.prodotti.find((prodotto) => prodotto.codice === cercato) ?? null;
}
