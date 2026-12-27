import assert from "node:assert/strict";
import {
  etichettaFornitoreSop01,
  fornitoriPerRicevimento,
  mapSop01Catalogo,
  materieDelFornitore,
  segmentoLotto,
} from "./sop01";

const catalogo = mapSop01Catalogo({
  fornitori: [
    {
      id: "forn-1",
      codice_targa: "F00A",
      ragione_sociale: "Azienda Uno",
      comune: "Licata",
      materie: [
        { id: "mp-1", codice: "MpCLAD", nome: "Cladodi", is_bio: true },
        { id: "mp-2", codice: "MpFRUT", nome: "Frutti", is_bio: false },
      ],
    },
    {
      id: "forn-2",
      codice_targa: "F00B",
      ragione_sociale: "Azienda Due",
      comune: "",
      materie: [],
    },
  ],
});

assert.equal(catalogo.fornitori.length, 2);
assert.equal(fornitoriPerRicevimento(catalogo).length, 1);
assert.equal(fornitoriPerRicevimento(catalogo)[0]?.id, "forn-1");
assert.deepEqual(
  materieDelFornitore(catalogo, "forn-1").map((materia) => materia.codice),
  ["MpCLAD", "MpFRUT"]
);
assert.deepEqual(materieDelFornitore(catalogo, "forn-2"), []);
assert.equal(
  etichettaFornitoreSop01(catalogo.fornitori[0]!),
  "F00A · Azienda Uno · Licata"
);
assert.equal(segmentoLotto("MpA/B"), "MpA.B");
assert.equal(segmentoLotto("F00A"), "F00A");
