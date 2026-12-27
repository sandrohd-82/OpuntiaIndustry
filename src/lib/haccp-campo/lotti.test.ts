import assert from "node:assert/strict";
import {
  adessoRoma,
  dataSlash,
  etichettaQuandoRegistrazione,
  oraDaIso,
  oraRoma,
} from "./lotti";

const istante = new Date("2026-12-27T06:57:00.000Z");

assert.equal(dataSlash("2026-12-27"), "27/12/2026");
assert.equal(oraRoma(istante), "07:57");
assert.deepEqual(adessoRoma(istante), {
  data: "2026-12-27",
  ora: "07:57",
  salvatoAt: "2026-12-27T06:57:00.000Z",
});
assert.equal(oraDaIso("2026-12-27T06:57:00.000Z"), "07:57");
assert.equal(
  etichettaQuandoRegistrazione({
    dataLavoro: "2026-12-27",
    createdAt: "2026-12-27T06:57:00.000Z",
    payload: { ora: "07:57" },
  }),
  "27/12/2026 · 07:57"
);
assert.equal(
  etichettaQuandoRegistrazione({
    dataLavoro: "2026-12-27",
    createdAt: "2026-12-27T06:57:00.000Z",
    payload: {},
  }),
  "27/12/2026 · 07:57"
);
