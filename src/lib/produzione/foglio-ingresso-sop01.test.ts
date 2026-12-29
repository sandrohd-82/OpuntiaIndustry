import assert from "node:assert/strict";
import {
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
assert.match(
  foglioFirmaErrore({
    origine: "ingresso",
    lottoCodice: "291226A1B2C",
    tempAreaVentilataC: 12,
    esitoRicevimento: "regolare",
  }) ?? "",
  /foto/i
);
assert.equal(
  foglioFirmaErrore({
    origine: "ingresso",
    lottoCodice: "291226A1B2C",
    caricoLatoDestroPath: "a.jpg",
    caricoLatoSinistroPath: "b.jpg",
    tempAreaVentilataC: 12,
    esitoRicevimento: "regolare",
  }),
  null
);
