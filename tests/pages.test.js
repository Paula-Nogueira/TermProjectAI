import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

// Project rules that are about which files contain what, so they are checked
// by reading the files. Behaviour is tested in the other test files.
const publicScripts = readdirSync("public").filter((name) => name.endsWith(".js"));
const read = (file) => readFileSync(`public/${file}`, "utf8");

test("the public landing page links to the app and sample board", () => {
  const home = read("index.html");
  assert.match(home, /href="app\.html"/);
  assert.match(home, /href="board\.html/);
});

test("no provider API keys or direct provider endpoints in browser code", () => {
  for (const file of publicScripts.filter((name) => name !== "huggingface-local-provider.js")) {
    assert.doesNotMatch(read(file), /generativelanguage\.googleapis\.com|router\.huggingface\.co|x-goog-api-key|Bearer /, file);
  }
});

test("Hugging Face is exposed only as a local same-origin provider", () => {
  assert.match(read("app.js"), /location\.hostname.*location\.port !== "5000"/s);
  assert.match(read("huggingface-local-provider.js"), /\/api\/huggingface\/models/);
  assert.match(read("app.html"), /type="password" name="huggingface-token"/);
  assert.match(read("huggingface-local-provider.js"), /Authorization: `Bearer \$\{token\}`/);
  assert.doesNotMatch(read("huggingface-local-provider.js"), /localStorage|sessionStorage/);
  assert.doesNotMatch(read("huggingface-local-provider.js"), /router\.huggingface\.co|x-goog-api-key/);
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

test("every page links the shared stylesheet and favicon, and the files exist", () => {
  for (const page of ["index.html", "app.html", "board.html", "login.html"]) {
    const html = read(page);
    assert.match(html, /href="style\.css"/, page);
    assert.match(html, /href="images\/casefile-favicon\.png"/, page);
    for (const [, asset] of html.matchAll(/(?:src|href)="(images\/[^"]+)"/g)) {
      assert.ok(existsSync(new URL(`../public/${asset}`, import.meta.url)), `${page}: ${asset}`);
    }
  }
});
