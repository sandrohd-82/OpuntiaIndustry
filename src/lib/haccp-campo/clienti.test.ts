import assert from "node:assert/strict";
import {
  etichettaClienteHaccp,
  mapClientiUfficiali,
  trovaClienteHaccp,
} from "./clienti";

const catalogo = mapClientiUfficiali({
  clienti: [
    {
      id: "c1",
      codice_targa: "C00A",
      ragione_sociale: "Aboca S.p.A.",
      comune: "Sansepolcro",
    },
    { id: "c2", codice_targa: "C1", ragione_sociale: "Ponte" },
    { codice_targa: "C00B", ragione_sociale: "Senza id" },
  ],
});

assert.equal(catalogo.clienti.length, 1);
assert.equal(trovaClienteHaccp(catalogo, "c1")?.codiceTarga, "C00A");
assert.equal(
  etichettaClienteHaccp(catalogo.clienti[0]!),
  "C00A · Aboca S.p.A. · Sansepolcro"
);
