import assert from "node:assert/strict";
import {
  foglioFirmaCampiMancanti,
  foglioFirmaErrore,
  foglioSop01Errore,
  nomeFirmaFoglio,
  normalizzaValutazioneFornitura,
} from "./foglio-ingresso-sop01";

assert.equal(foglioSop01Errore({ origine: "inventario_magazzino" }), null);
assert.equal(normalizzaValutazioneFornitura("conforme"), "regolare");
assert.equal(normalizzaValutazioneFornitura("non_conforme"), "con_non_conformita");
assert.equal(
  nomeFirmaFoglio({ last_name: "Incorvaia", first_name: "Sandro" }),
  "Incorvaia Sandro"
);
assert.equal(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    esitoRicevimento: "regolare",
  }),
  null
);
assert.equal(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    esitoRicevimento: "con_non_conformita",
    note: "Temperatura fuori range",
  }),
  null
);
assert.match(
  foglioSop01Errore({ origine: "ingresso", esitoRicevimento: "regolare" }) ?? "",
  /temperatura/i
);
assert.match(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    esitoRicevimento: "non_accettabile",
    note: "",
  }) ?? "",
  /note/
);
const firmaCompleta = {
  origine: "ingresso",
  lottoCodice: "291226A1B2C",
  fornitoreId: "forn-1",
  materiaPrimaId: "mp-1",
  quantita: 10,
  confezioniOk: true,
  caricoLatoDestroPath: "a.jpg",
  caricoLatoSinistroPath: "b.jpg",
  mezzoId: "mezzo-1",
  autistaContattoId: "aut-1",
  operatoreMulettoId: "op-1",
  tempAreaVentilataC: 12,
  esitoRicevimento: "regolare",
};
assert.match(
  foglioFirmaErrore({
    ...firmaCompleta,
    caricoLatoDestroPath: "",
    caricoLatoSinistroPath: "",
  }) ?? "",
  /foto/i
);
assert.equal(foglioFirmaErrore(firmaCompleta), null);
assert.deepEqual(
  foglioFirmaCampiMancanti({
    ...firmaCompleta,
    mezzoId: "",
    tempAreaVentilataC: null,
  }).map((c) => c.campo),
  ["mezzo", "temperatura"]
);
