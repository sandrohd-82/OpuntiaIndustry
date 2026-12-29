import assert from "node:assert/strict";
import { foglioSop01Errore } from "./foglio-ingresso-sop01";

assert.equal(foglioSop01Errore({ origine: "inventario_magazzino" }), null);
assert.equal(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    fifoOre: 48,
    esitoRicevimento: "conforme",
  }),
  null
);
assert.equal(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    fifoOre: 72,
    esitoRicevimento: "non_conforme",
    ncNote: "Temperatura fuori range",
  }),
  null
);
assert.match(
  foglioSop01Errore({ origine: "ingresso", fifoOre: 48, esitoRicevimento: "conforme" }) ?? "",
  /temperatura/i
);
assert.match(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    fifoOre: 24,
    esitoRicevimento: "conforme",
  }) ?? "",
  /FIFO/
);
assert.match(
  foglioSop01Errore({
    origine: "ingresso",
    tempAreaVentilataC: 12,
    fifoOre: 48,
    esitoRicevimento: "non_conforme",
    ncNote: "",
  }) ?? "",
  /note/
);
