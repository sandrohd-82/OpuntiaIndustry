import assert from "node:assert/strict";
import {
  confezioniPronteDaRigheForm,
  foglioCompareInAperti,
  foglioDdtCompleto,
  foglioDdtInAttesa,
  foglioIngressoAncoraDaChiudere,
  improntaConfezioniIngresso,
  labelStatoApertiIngresso,
  labelStatoFoglioIngresso,
  lottoAllineatoAdArrivo,
  prefixLottoDaData,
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
assert.equal(
  foglioCompareInAperti({
    origine: "ingresso",
    documentoStato: "registrato",
    firmatoAt: null,
  }),
  true
);
assert.equal(
  foglioCompareInAperti({
    origine: "ingresso",
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
    ddtProduttore: "",
    ddtFilePath: null,
  }),
  true
);
assert.equal(
  foglioCompareInAperti({
    origine: "ingresso",
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
    ddtProduttore: "DDT-1",
    ddtFilePath: "ddt.pdf",
  }),
  false
);
assert.equal(
  foglioCompareInAperti({
    origine: "inventario_magazzino",
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
  }),
  false
);
assert.equal(
  labelStatoApertiIngresso({
    documentoStato: "registrato",
    firmatoAt: null,
  }),
  "Parziale"
);
assert.equal(
  labelStatoApertiIngresso({
    documentoStato: "chiuso",
    firmatoAt: "2026-12-30T10:00:00.000Z",
    ddtProduttore: "",
    ddtFilePath: null,
  }),
  "In attesa di DDT"
);

const arrivo = new Date(2026, 11, 30, 9, 15);
assert.equal(prefixLottoDaData(arrivo), "301226");
assert.equal(lottoAllineatoAdArrivo("3012260000A", arrivo), true);
assert.equal(lottoAllineatoAdArrivo("2912260000A", arrivo), false);
assert.equal(
  improntaConfezioniIngresso([
    { confezionamentoId: "b", quantitaConfezioni: 2 },
    { confezionamentoId: "a", quantitaConfezioni: 1 },
  ]),
  "a:1|b:2"
);
assert.deepEqual(
  confezioniPronteDaRigheForm([
    { confezionamentoId: "c1", quantitaConfezioni: "3" },
    { confezionamentoId: "", quantitaConfezioni: "" },
  ]),
  [{ confezionamentoId: "c1", quantitaConfezioni: 3 }]
);
assert.equal(
  confezioniPronteDaRigheForm([
    { confezionamentoId: "c1", quantitaConfezioni: "" },
  ]),
  null
);
