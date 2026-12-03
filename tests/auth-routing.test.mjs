import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPostLoginDestination, isLoginPath } from "../public/auth-routing.mjs";

test("emulator-mode workspace URL can be opened without a login redirect", () => {
  const bootstrap = readFileSync("public/bootstrap.js", "utf8");
  assert.doesNotMatch(bootstrap, /getLoginRedirect|location\.replace/);
  const auth = readFileSync("public/firebase-auth.js", "utf8");
  const provider = readFileSync("public/firebase-ai-provider.js", "utf8");
  const functions = readFileSync("functions/index.js", "utf8");
  assert.match(auth, /\["localhost", "127\.0\.0\.1"\]\.includes\(location\.hostname\)\)\s*\{\s*connectAuthEmulator/);
  assert.match(provider, /if \(isLocalDevelopment\)\s*\{\s*connectFunctionsEmulator/);
  assert.match(provider, /if \(!isLocalDevelopment\)\s*\{\s*initializeAppCheck/);
  assert.match(functions, /process\.env\.FUNCTIONS_EMULATOR !== "true"/);
});

test("a signed-in visitor to the login page is recognized", () => {
  assert.equal(isLoginPath("/login.html"), true);
  assert.equal(isLoginPath("/LOGIN.HTML"), true);
  assert.equal(isLoginPath("/app.html"), false);
});

test("post-login destinations allow the sample board and default safely to the app", () => {
  assert.equal(getPostLoginDestination("?returnTo=board.html"), "board.html");
  assert.equal(getPostLoginDestination("?returnTo=app.html"), "app.html");
  assert.equal(getPostLoginDestination("?returnTo=app.html&authEmulator=1&functionsEmulator=1"), "app.html?authEmulator=1&functionsEmulator=1");
  assert.equal(getPostLoginDestination("?returnTo=https%3A%2F%2Fevil.example"), "app.html");
  assert.equal(getPostLoginDestination(""), "app.html");
});

test("the public landing page links to the app and sample board", () => {
  const home = readFileSync("public/index.html", "utf8");
  assert.match(home, /href="app\.html"/);
  assert.match(home, /href="board\.html"/);
  assert.doesNotMatch(home, /bootstrap\.js/);
});

test("cloud model adapters use authenticated callable functions instead of direct provider APIs", () => {
  const provider = readFileSync("public/firebase-ai-provider.js", "utf8");
  assert.match(provider, /httpsCallable\(functions, "extractGeminiTranscript"/);
  assert.match(provider, /httpsCallable\(functions, "extractHuggingFaceTranscript"/);
  assert.doesNotMatch(provider, /generativelanguage\.googleapis\.com|router\.huggingface\.co/);
});
