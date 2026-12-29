import type { HaccpCampoCatalogo, HaccpCampoCatalogoTipo } from "./tipi";

export function vociCatalogo(
  catalogo: HaccpCampoCatalogo[],
  tipo: HaccpCampoCatalogoTipo
): HaccpCampoCatalogo[] {
  return catalogo.filter((voce) => voce.tipo === tipo);
}

export function trovaVoceCatalogo(
  catalogo: HaccpCampoCatalogo[],
  tipo: HaccpCampoCatalogoTipo,
  nome: string
): HaccpCampoCatalogo | null {
  const cercato = nome.trim();
  if (!cercato) return null;
  return vociCatalogo(catalogo, tipo).find((voce) => voce.nome === cercato) ?? null;
}

export function localeStoccaggio(voce: HaccpCampoCatalogo): boolean {
  if (voce.tipo !== "locale") return false;
  const uso = String(voce.payload.uso ?? "").trim();
  if (uso === "stoccaggio") return true;
  if (uso === "produzione") return false;
  return voce.dettaglio.includes("SOP-13");
}

export function localiPerRegistro(
  catalogo: HaccpCampoCatalogo[],
  registro: "termoigro" | "sanificazione"
): HaccpCampoCatalogo[] {
  const locali = vociCatalogo(catalogo, "locale");
  if (registro === "termoigro") return locali.filter(localeStoccaggio);
  return locali;
}
