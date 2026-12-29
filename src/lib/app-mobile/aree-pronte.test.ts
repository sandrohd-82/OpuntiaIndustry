import assert from "node:assert/strict";
import {
  APP_MOBILE_AREE_PRONTE,
  isAppMobileRamo,
} from "./aree-pronte";

assert.equal(APP_MOBILE_AREE_PRONTE.length, 1);
assert.equal(APP_MOBILE_AREE_PRONTE[0]?.label, "Produzione");
const foglio = APP_MOBILE_AREE_PRONTE[0]?.children[0];
assert.ok(foglio && isAppMobileRamo(foglio));
assert.equal(foglio.label, "Foglio Ingresso MP");
const controlli = APP_MOBILE_AREE_PRONTE[0]?.children[1];
assert.ok(controlli && isAppMobileRamo(controlli));
assert.equal(controlli.label, "Controlli e HACCP");
assert.equal(
  controlli.children.some(
    (voce) => !isAppMobileRamo(voce) && voce.label === "Ricevimento e stoccaggio fresco"
  ),
  false
);
assert.ok(
  controlli.children.some(
    (voce) => !isAppMobileRamo(voce) && voce.label === "Lavaggio, taglio e despinatura"
  )
);
assert.equal(
  controlli.children.some((voce) => isAppMobileRamo(voce)),
  false
);
