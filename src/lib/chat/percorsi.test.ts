import assert from "node:assert/strict";
import {
  chatHrefPerPiattaforma,
  chatPercorsi,
  mappaChatDesktopSuApp,
} from "./percorsi";

const mobile = chatPercorsi("/haccp/chat");
assert.equal(mobile.argomentiElenco, "/haccp/chat/argomenti/elenco");
assert.equal(mobile.thread("abc"), "/haccp/chat/thread/abc");
assert.equal(
  chatHrefPerPiattaforma("android", "/app/chat/thread/1"),
  "/haccp/chat/thread/1"
);
assert.equal(
  chatHrefPerPiattaforma("web", "/app/chat/argomento/2"),
  "/app/chat/argomento/2"
);
assert.equal(mappaChatDesktopSuApp("/app/chat/dirette/elenco"), "/haccp/chat/dirette/elenco");
assert.equal(mappaChatDesktopSuApp("/app/dashboard"), null);
