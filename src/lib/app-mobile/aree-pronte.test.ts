import assert from "node:assert/strict";
import {
  APP_MOBILE_AREE_PRONTE,
  areaVisibileMenuAppMobile,
  filtraSezioniMenuAppMobile,
  isAppMobileRamo,
} from "./aree-pronte";
import { PRODUZIONE_SECTIONS } from "../areas/produzione";
import { isNavBranch } from "../areas/nav-tree";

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

assert.equal(areaVisibileMenuAppMobile("chat"), true);
assert.equal(areaVisibileMenuAppMobile("produzione"), true);
assert.equal(areaVisibileMenuAppMobile("dashboard"), false);
assert.equal(areaVisibileMenuAppMobile("amministrazione"), false);

const menuMobile = filtraSezioniMenuAppMobile("produzione", PRODUZIONE_SECTIONS);
assert.deepEqual(
  menuMobile.map((item) => item.slug),
  ["foglio-ingresso-mp", "controlli-haccp"]
);
const haccpMobile = menuMobile.find((item) => item.slug === "controlli-haccp");
assert.ok(haccpMobile && isNavBranch(haccpMobile));
assert.equal(
  haccpMobile.children.some((item) => item.slug === "linee-guida"),
  false
);
assert.equal(
  haccpMobile.children.some((item) => item.slug === "ricevimento"),
  false
);
assert.equal(
  haccpMobile.children.some((item) => item.slug === "lavaggio_taglio"),
  true
);
