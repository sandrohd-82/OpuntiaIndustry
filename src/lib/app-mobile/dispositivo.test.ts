import assert from "node:assert/strict";
import { isSmartphoneUserAgent } from "./dispositivo";

assert.equal(
  isSmartphoneUserAgent(
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
  ),
  true
);
assert.equal(
  isSmartphoneUserAgent(
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36"
  ),
  true
);
assert.equal(
  isSmartphoneUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0"
  ),
  false
);
assert.equal(
  isSmartphoneUserAgent(
    "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
  ),
  false
);
assert.equal(isSmartphoneUserAgent(""), false);
