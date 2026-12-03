import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Project rules that are about which files contain what, so they are checked
// by reading the files. Behaviour is tested in the other test files and in
// the optional browser smoke test (npm run test:browser).
const publicScripts = readdirSync("public").filter((name) => name.endsWith(".js"));
const read = (file) => readFileSync(`public/${file}`, "utf8");

test("the public landing page links to the app and sample board", () => {
  const home = read("index.html");
  assert.match(home, /href="app\.html"/);
  assert.match(home, /href="board\.html"/);
});

test("no provider API keys or direct provider endpoints in browser code", () => {
  for (const file of publicScripts) {
    assert.doesNotMatch(read(file), /generativelanguage\.googleapis\.com|router\.huggingface\.co|x-goog-api-key|Bearer /, file);
  }
});

test("Firebase is started in one place only", () => {
  for (const file of publicScripts.filter((name) => name !== "firebase-app.js")) {
    assert.doesNotMatch(read(file), /initializeApp(Check)?\(|firebase-config\.json/, file);
  }
  assert.match(read("firebase-app.js"), /initializeAppCheck\(app,/);
});

test("all Firebase SDK imports use the same version", () => {
  const versions = new Set(publicScripts.flatMap((file) => [...read(file).matchAll(/firebasejs\/([\d.]+)\//g)].map((match) => match[1])));
  assert.equal(versions.size, 1, [...versions].join(", "));
});
