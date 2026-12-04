import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync("public/firebase-config.json", "utf8"));

test("Firebase web config includes the registered App Check site key", () => {
  assert.equal(typeof config.recaptchaSiteKey, "string");
  assert.notEqual(config.recaptchaSiteKey.trim(), "");
});

test("hosting makes browsers check for new pages, scripts and styles", () => {
  const hosting = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url), "utf8")).hosting;
  const rule = hosting.headers.find((entry) => entry.source.includes("js"));
  assert.deepEqual(rule.headers, [{ key: "Cache-Control", value: "no-cache" }]);
});
