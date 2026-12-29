import assert from "node:assert/strict";
import {
  APP_MOBILE_AREE_PRONTE,
  isAppMobileRamo,
} from "./aree-pronte";

assert.equal(APP_MOBILE_AREE_PRONTE.length, 1);
assert.equal(APP_MOBILE_AREE_PRONTE[0]?.label, "Produzione");
const controlli = APP_MOBILE_AREE_PRONTE[0]?.children[0];
assert.ok(controlli && isAppMobileRamo(controlli));
assert.equal(controlli.label, "Controlli e HACCP");
assert.ok(controlli.children.some((voce) => !isAppMobileRamo(voce) && voce.label === "Ricevimento e stoccaggio fresco"));
assert.equal(
  controlli.children.some((voce) => isAppMobileRamo(voce)),
  false
);
