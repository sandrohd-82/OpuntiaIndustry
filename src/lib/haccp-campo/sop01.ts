export type HaccpCampoSop01Materia = {
  id: string;
  codice: string;
  nome: string;
  isBio: boolean;
};

export type HaccpCampoSop01Fornitore = {
  id: string;
  codiceTarga: string;
  ragioneSociale: string;
  comune: string;
  materie: HaccpCampoSop01Materia[];
};

export type HaccpCampoSop01Catalogo = {
  fornitori: HaccpCampoSop01Fornitore[];
};

function testo(value: unknown): string {
  return String(value ?? "").trim();
}

export function mapSop01Catalogo(raw: unknown): HaccpCampoSop01Catalogo {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const lista = Array.isArray(root.fornitori) ? root.fornitori : [];
  return {
    fornitori: lista.map((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const materieRaw = Array.isArray(row.materie) ? row.materie : [];
      return {
        id: testo(row.id),
        codiceTarga: testo(row.codice_targa),
        ragioneSociale: testo(row.ragione_sociale),
        comune: testo(row.comune),
        materie: materieRaw.map((materia) => {
          const m = materia && typeof materia === "object" ? (materia as Record<string, unknown>) : {};
          return {
            id: testo(m.id),
            codice: testo(m.codice),
            nome: testo(m.nome),
            isBio: m.is_bio === true,
          };
        }),
      };
    }),
  };
}

export function fornitoriPerRicevimento(
  catalogo: HaccpCampoSop01Catalogo
): HaccpCampoSop01Fornitore[] {
  return catalogo.fornitori.filter((fornitore) => fornitore.materie.length > 0);
}

export function materieDelFornitore(
  catalogo: HaccpCampoSop01Catalogo,
  fornitoreId: string
): HaccpCampoSop01Materia[] {
  return catalogo.fornitori.find((fornitore) => fornitore.id === fornitoreId)?.materie ?? [];
}

export function etichettaFornitoreSop01(fornitore: HaccpCampoSop01Fornitore): string {
  const luogo = fornitore.comune ? ` · ${fornitore.comune}` : "";
  return `${fornitore.codiceTarga} · ${fornitore.ragioneSociale}${luogo}`;
}

export function etichettaMateriaSop01(materia: HaccpCampoSop01Materia): string {
  const bio = materia.isBio ? " · Bio" : "";
  return `${materia.codice} · ${materia.nome}${bio}`;
}

export function segmentoLotto(value: string): string {
  return value.trim().replace(/[^\w./-]+/g, "").replace(/\//g, ".") || "ND";
}
