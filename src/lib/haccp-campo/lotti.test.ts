import assert from "node:assert/strict";
import {
  adessoRoma,
  dataSlash,
  etichettaQuandoRegistrazione,
  giacenzaMagazzino,
  isLottoLavorazione,
  lottoLavorazioneEsiste,
  lottoPncAmmesso,
  lottoTrituratoEsiste,
  oraDaIso,
  oraRoma,
  pesoLottoLavorazione,
  prelieviCampionamento,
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

const lottoL = "L-27.12.26/NDRi/040/271226A1B2C-002";
const lavorazioni = [
  {
    id: "p1",
    tipo: "produzione",
    codice: "LAV-1",
    dataLavoro: "2026-12-27",
    lotto: lottoL,
    lottoOrigine: "271226A1B2C",
    esito: "CONFORME",
    stato: "approvato",
    versione: 1,
    ufficiale: false,
    payload: { pesoFinitoKg: 80 },
    note: "",
    ncNote: "",
    ncEsito: "",
    createdAt: "2026-12-27T08:00:00.000Z",
    createdBy: null,
  },
  {
    id: "t1",
    tipo: "triturazione",
    codice: "TRT-1",
    dataLavoro: "2026-12-27",
    lotto: lottoL,
    lottoOrigine: lottoL,
    esito: "CONFORME",
    stato: "approvato",
    versione: 1,
    ufficiale: false,
    payload: { pesoMacinatoKg: 76 },
    note: "",
    ncNote: "",
    ncEsito: "",
    createdAt: "2026-12-27T09:00:00.000Z",
    createdBy: null,
  },
] as HaccpCampoRegistrazione[];

assert.equal(isLottoLavorazione(lottoL), true);
assert.equal(isLottoLavorazione("LOT-25.12.2026/A1T/F1/D.1.A-1"), false);
assert.equal(lottoLavorazioneEsiste(lavorazioni, lottoL), true);
assert.equal(lottoTrituratoEsiste(lavorazioni, lottoL), true);
assert.equal(lottoTrituratoEsiste(lavorazioni, "LOT-25.12.2026/A1T/F1/D.1.A-1"), false);
assert.equal(lottoPncAmmesso(lottoL, lavorazioni, []), true);
assert.equal(lottoPncAmmesso("271226A1B2C", lavorazioni, ["271226A1B2C"]), true);
assert.equal(lottoPncAmmesso("LOT-25.12.2026/A1T/F1/D.1.A-1", lavorazioni, []), false);
assert.equal(lottoPncAmmesso("MAG-12.11.2026/F2/CLAD/D.88-1", lavorazioni, []), false);
assert.equal(pesoLottoLavorazione(lavorazioni, lottoL), 76);
assert.deepEqual(prelieviCampionamento(76), { numPrelievi: 2, grammiTotali: 200 });
