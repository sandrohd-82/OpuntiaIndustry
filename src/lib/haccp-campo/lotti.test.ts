import assert from "node:assert/strict";
import {
  adessoRoma,
  dataSlash,
  etichettaQuandoRegistrazione,
  giacenzaMagazzino,
  oraDaIso,
  oraRoma,
  semilavoratoDisponibile,
} from "./lotti";
import type { HaccpCampoRegistrazione } from "./tipi";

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

const registrazioni = [
  {
    id: "r1",
    tipo: "ricevimento",
    codice: "RIC-1",
    dataLavoro: "2026-12-27",
    lotto: "271226A1B2C",
    lottoOrigine: "",
    esito: "CONFORME",
    stato: "approvato",
    versione: 1,
    ufficiale: false,
    payload: { pesoNetto: 100 },
    note: "",
    ncNote: "",
    ncEsito: "",
    createdAt: "2026-12-27T06:57:00.000Z",
    createdBy: null,
  },
  {
    id: "r2",
    tipo: "lavaggio_taglio",
    codice: "LTG-1",
    dataLavoro: "2026-12-27",
    lotto: "271226A1B2C",
    lottoOrigine: "271226A1B2C",
    esito: "CONFORME",
    stato: "approvato",
    versione: 1,
    ufficiale: false,
    payload: { pesoPrelevatoKg: 40, pesoTagliatoKg: 36 },
    note: "",
    ncNote: "",
    ncEsito: "",
    createdAt: "2026-12-27T07:10:00.000Z",
    createdBy: null,
  },
] as HaccpCampoRegistrazione[];

assert.equal(giacenzaMagazzino(registrazioni, "271226A1B2C").residuoKg, 60);
assert.equal(
  giacenzaMagazzino(registrazioni, ["271226A1B2C", "LM-26-0001"]).residuoKg,
  60
);
assert.equal(
  semilavoratoDisponibile(registrazioni, ["271226A1B2C", "LM-26-0001"]).residuoKg,
  36
);
