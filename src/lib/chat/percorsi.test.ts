import assert from "node:assert/strict";
import {
  chatHrefPerPiattaforma,
  chatPercorsi,
  mappaChatAppSuDesktop,
} from "./percorsi";
import { mappaHaccpVersoGestionale } from "../app-mobile/mappa-haccp-gestionale";

const desktop = chatPercorsi("/app/chat");
assert.equal(desktop.argomentiElenco, "/app/chat/argomenti/elenco");
assert.equal(desktop.thread("abc"), "/app/chat/thread/abc");
assert.equal(
  chatHrefPerPiattaforma("android", "/app/chat/thread/1"),
  "/app/chat/thread/1"
);
assert.equal(
  chatHrefPerPiattaforma("web", "/app/chat/argomento/2"),
  "/app/chat/argomento/2"
);
assert.equal(mappaChatAppSuDesktop("/haccp/chat/dirette/elenco"), "/app/chat/dirette/elenco");
assert.equal(mappaChatAppSuDesktop("/app/dashboard"), null);
assert.equal(
  mappaHaccpVersoGestionale("/haccp/foglio-ingresso-mp/nuovo"),
  "/app/produzione/foglio-ingresso-mp/nuovo"
);
assert.equal(
  mappaHaccpVersoGestionale("/haccp/r/lavaggio_taglio"),
  "/app/produzione/controlli-haccp/lavaggio_taglio"
);
