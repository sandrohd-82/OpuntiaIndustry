import assert from "node:assert/strict";
import {
  foglioDdtCompleto,
  foglioDdtInAttesa,
  foglioIngressoAncoraDaChiudere,
  labelStatoFoglioIngresso,
} from "./fogli-ingresso-mp";

assert.equal(
  foglioDdtCompleto({ ddtProduttore: "DDT-1", ddtFilePath: "ddt.pdf" }),
  true
);
assert.equal(foglioDdtCompleto({ ddtProduttore: "DDT-1", ddtFilePath: "" }), false);
assert.equal(
  foglioDdtInAttesa({
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
    ddtProduttore: "",
    ddtFilePath: null,
  }),
  true
);
assert.equal(
  foglioDdtInAttesa({
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
    ddtProduttore: "DDT-1",
    ddtFilePath: "ddt.pdf",
  }),
  false
);
assert.equal(
  foglioIngressoAncoraDaChiudere({
    origine: "ingresso",
    documentoStato: "registrato",
    firmatoAt: null,
  }),
  true
);
assert.equal(
  foglioIngressoAncoraDaChiudere({
    origine: "ingresso",
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
  }),
  false
);
assert.equal(
  foglioIngressoAncoraDaChiudere({
    origine: "inventario_magazzino",
    documentoStato: "registrato",
  }),
  false
);
assert.equal(
  labelStatoFoglioIngresso({
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
    ddtProduttore: "",
    ddtFilePath: null,
  }),
  "Approvato · DDT in attesa"
);
