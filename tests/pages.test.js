import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("workspace opens without a login redirect and uses the Auth emulator only on the Hosting emulator port", () => {
  const app = readFileSync("public/app.js", "utf8");
  assert.doesNotMatch(app, /location\.(replace|assign|href\s*=)/);
  const auth = readFileSync("public/firebase-auth.js", "utf8");
  assert.match(auth, /if \(isLocalDevelopment && location\.port === "5000"\)\s*\{\s*connectAuthEmulator/);
});

test("the public landing page links to the app and sample board", () => {
  const home = readFileSync("public/index.html", "utf8");
  assert.match(home, /href="app\.html"/);
  assert.match(home, /href="board\.html"/);
  assert.doesNotMatch(home, /bootstrap\.js/);
});

test("Gemini uses Firebase AI Logic with App Check and no API key in browser code", () => {
  const provider = readFileSync("public/gemini-provider.js", "utf8");
  assert.match(provider, /getAI\(app, \{ backend: new GoogleAIBackend\(\)/);
  assert.match(readFileSync("public/firebase-app.js", "utf8"), /initializeAppCheck\(app,/);
  assert.match(provider, /GEMINI_MODELS = \["gemini-3\.5-flash-lite"\]/);
  assert.doesNotMatch(provider, /generativelanguage\.googleapis\.com|router\.huggingface\.co|x-goog-api-key|httpsCallable/);
});

test("Firebase is started in one place only", () => {
  for (const file of readdirSync("public").filter((name) => name.endsWith(".js") && name !== "firebase-app.js")) {
    assert.doesNotMatch(readFileSync(`public/${file}`, "utf8"), /initializeApp(Check)?\(|firebase-config\.json/, file);
  }
});
