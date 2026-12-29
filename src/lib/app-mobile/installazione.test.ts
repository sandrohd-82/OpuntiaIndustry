import assert from "node:assert/strict";
import {
  handoffAncoraValido,
  isInstallazionePubblicaPath,
} from "./installazione";

assert.equal(isInstallazionePubblicaPath("/haccp-installa"), true);
assert.equal(isInstallazionePubblicaPath("/haccp-campo/HaccpCampo.apk"), true);
assert.equal(isInstallazionePubblicaPath("/app/scarica-app"), false);

const futuro = new Date(Date.now() + 60_000).toISOString();
const passato = new Date(Date.now() - 60_000).toISOString();
assert.equal(
  handoffAncoraValido({ deletedAt: null, sessionExpiresAt: futuro }),
  true
);
assert.equal(
  handoffAncoraValido({ deletedAt: null, sessionExpiresAt: passato }),
  false
);
assert.equal(
  handoffAncoraValido({
    deletedAt: new Date().toISOString(),
    sessionExpiresAt: futuro,
  }),
  false
);
