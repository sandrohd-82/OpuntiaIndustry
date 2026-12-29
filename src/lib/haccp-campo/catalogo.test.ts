import assert from "node:assert/strict";
import { localiPerRegistro, trovaVoceCatalogo } from "./catalogo";
import type { HaccpCampoCatalogo } from "./tipi";

const catalogo: HaccpCampoCatalogo[] = [
  {
    id: "1",
    tipo: "locale",
    codice: "L1",
    nome: "Area Stoccaggio Fresco Ventilata (10-18°C)",
    dettaglio: "SOP-13",
    payload: {},
    ordine: 1,
  },
  {
    id: "2",
    tipo: "locale",
    codice: "L4",
    nome: "Linea Umida",
    dettaglio: "SOP-10",
    payload: { uso: "produzione" },
    ordine: 4,
  },
  {
    id: "3",
    tipo: "attrezzatura",
    codice: "EQ-02",
    nome: "Vasca Lavaggio Inox CCP1",
    dettaglio: "Linea Umida",
    payload: {},
    ordine: 2,
  },
];

assert.equal(localiPerRegistro(catalogo, "termoigro").length, 1);
assert.equal(localiPerRegistro(catalogo, "sanificazione").length, 2);
assert.equal(trovaVoceCatalogo(catalogo, "attrezzatura", "Vasca Lavaggio Inox CCP1")?.codice, "EQ-02");
assert.equal(trovaVoceCatalogo(catalogo, "agente", "HOCl"), null);
