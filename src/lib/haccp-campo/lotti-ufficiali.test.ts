import assert from "node:assert/strict";
import {
  codiciLottoCollegati,
  dettaglioDocumentiLotto,
  etichettaLottoUfficiale,
  etichettaQuantitaTipo,
  isLottoMagazzinoStorico,
  mapConfezionamentiMp,
  mapLottiUfficiali,
  prefissoLottoIngresso,
  trovaLottoUfficiale,
} from "./lotti-ufficiali";

const catalogo = mapLottiUfficiali({
  lotti: [
    {
      tipo: "lm",
      id: "lot-1",
      codice: "LM-26-0001",
      fornitore_id: "forn-1",
      fornitore_targa: "F040",
      fornitore_nome: "Azienda Uno",
      materia_prima_id: "mp-1",
      materia_codice: "MpClB/12",
      materia_nome: "Cladodi",
      ddt: "12/A",
      quantita: 80,
      unita: "kg",
      stato: "in_controllo",
      data_riferimento: "2026-12-20",
    },
    {
      tipo: "ingresso_mp",
      id: "fog-1",
      codice: "271226A1B2C",
      fornitore_id: "forn-1",
      fornitore_targa: "F040",
      fornitore_nome: "Azienda Uno",
      materia_prima_id: "mp-1",
      materia_codice: "MpClB/12",
      materia_nome: "Cladodi",
      ddt: "44",
      quantita: 120,
      unita: "kg",
      stato: "registrato",
      data_riferimento: "2026-12-27",
      documento_codice: "FIMP-271226-00001",
      bins: 12,
      codice_mp: "271226A1B2C",
    },
    { tipo: "inventario", codice: "210926F81D6" },
  ],
});

assert.equal(catalogo.lotti.length, 2);
assert.equal(trovaLottoUfficiale(catalogo, "LM-26-0001")?.tipo, "lm");
assert.deepEqual(codiciLottoCollegati(catalogo, "271226A1B2C"), ["271226A1B2C"]);
assert.equal(trovaLottoUfficiale(catalogo, "271226A1B2C")?.codiceMp, "271226A1B2C");
assert.equal(trovaLottoUfficiale(catalogo, "210926F81D6"), null);
assert.equal(
  etichettaLottoUfficiale(catalogo.lotti[0]!),
  "LM-26-0001 · Magazzino · F040 · MpClB/12 · 80 kg"
);
assert.equal(isLottoMagazzinoStorico("MAG-25.12.2026/F1/CLAD/D.1.A-1"), true);
assert.equal(isLottoMagazzinoStorico("LM-26-0001"), false);
assert.deepEqual(dettaglioDocumentiLotto(catalogo.lotti[1]!), [
  "Codice MP 271226A1B2C",
  "Foglio FIMP-271226-00001",
  "DDT 44",
  "120 kg",
  "12 contenitori",
  "Arrivo 27/12/2026",
  "Stato registrato",
]);
assert.equal(
  mapConfezionamentiMp({
    confezionamenti: [{ id: "c1", codice: "bins_113_76", nome: "Bins 76", label_numero: "Numero Bins" }],
  })[0]?.labelNumero,
  "Numero Bins"
);
assert.equal(prefissoLottoIngresso("2026-12-27"), "271226");
assert.equal(etichettaQuantitaTipo("stimato"), "Approssimativo");
assert.equal(etichettaQuantitaTipo("reale"), "Certo");

