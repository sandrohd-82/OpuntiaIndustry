import assert from "node:assert/strict";
import {
  etichettaProdottoHaccp,
  mapProdottiPropri,
  trovaProdottoHaccp,
} from "./prodotti";

const catalogo = mapProdottiPropri({
  prodotti: [
    { id: "p1", codice: "NDRi", nome: "Nopal Dry Cubetto intero", is_bio: false, is_gel: false },
    { id: "p2", codice: "OGLi", nome: "Opuntia Gel Integrale", is_bio: true, is_gel: true },
    { codice: "NOID" },
  ],
});

assert.equal(catalogo.prodotti.length, 2);
assert.equal(trovaProdottoHaccp(catalogo, "OGLi")?.isGel, true);
assert.equal(
  etichettaProdottoHaccp(catalogo.prodotti[1]!),
  "OGLi · Opuntia Gel Integrale · Bio"
);
