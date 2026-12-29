export type HaccpCampoCliente = {
  id: string;
  codiceTarga: string;
  ragioneSociale: string;
  comune: string;
};

export type HaccpCampoClienti = {
  clienti: HaccpCampoCliente[];
};

function testo(value: unknown): string {
  return String(value ?? "").trim();
}

export function mapClientiUfficiali(raw: unknown): HaccpCampoClienti {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const lista = Array.isArray(root.clienti) ? root.clienti : [];
  return {
    clienti: lista.flatMap((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const id = testo(row.id);
      const codiceTarga = testo(row.codice_targa).toUpperCase();
      if (!id || !/^C[0-9A-F]{3}$/.test(codiceTarga) || codiceTarga === "C000") return [];
      return [
        {
          id,
          codiceTarga,
          ragioneSociale: testo(row.ragione_sociale),
          comune: testo(row.comune),
        },
      ];
    }),
  };
}

export function trovaClienteHaccp(
  catalogo: HaccpCampoClienti,
  id: string
): HaccpCampoCliente | null {
  return catalogo.clienti.find((cliente) => cliente.id === id) ?? null;
}

export function etichettaClienteHaccp(cliente: HaccpCampoCliente): string {
  const luogo = cliente.comune ? ` · ${cliente.comune}` : "";
  return `${cliente.codiceTarga} · ${cliente.ragioneSociale}${luogo}`;
}
