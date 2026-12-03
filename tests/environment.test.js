import test from "node:test";
import assert from "node:assert/strict";
import { isLocalHost, usesAuthEmulator } from "../public/environment.js";

test("recognises local development hosts", () => {
  assert.equal(isLocalHost("localhost"), true);
  assert.equal(isLocalHost("127.0.0.1"), true);
  assert.equal(isLocalHost("paulasproject-582b7.web.app"), false);
});

test("uses the Auth emulator only on the Hosting emulator port", () => {
  assert.equal(usesAuthEmulator({ hostname: "127.0.0.1", port: "5000" }), true);
  assert.equal(usesAuthEmulator({ hostname: "localhost", port: "5000" }), true);
  assert.equal(usesAuthEmulator({ hostname: "localhost", port: "4173" }), false);
  assert.equal(usesAuthEmulator({ hostname: "example.web.app", port: "5000" }), false);
  assert.equal(usesAuthEmulator({ hostname: "example.web.app", port: "" }), false);
});
