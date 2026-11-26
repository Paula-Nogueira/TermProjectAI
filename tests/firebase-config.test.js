const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const config = JSON.parse(readFileSync("public/firebase-config.json", "utf8"));

test("Firebase web config includes the registered App Check site key", () => {
  assert.equal(typeof config.recaptchaSiteKey, "string");
  assert.notEqual(config.recaptchaSiteKey.trim(), "");
});
