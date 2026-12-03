import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  getLoginRedirect,
  getPostLoginDestination,
  isLoginPath,
  isProtectedPath,
} from "../public/auth-routing.mjs";

test("signed-out visitors to the app are redirected to login", () => {
  assert.equal(isProtectedPath("/"), false);
  assert.equal(isProtectedPath("/index.html"), false);
  assert.equal(isProtectedPath("/app.html"), true);
  assert.equal(getLoginRedirect("/app.html", null), "login.html?returnTo=app.html");
  assert.equal(getLoginRedirect("/app.html", null, "?authEmulator=1&functionsEmulator=1"), "login.html?returnTo=app.html&authEmulator=1&functionsEmulator=1");
});

test("signed-in visitors and public pages do not get a login redirect", () => {
  assert.equal(getLoginRedirect("/app.html", { uid: "user-1" }), null);
  assert.equal(getLoginRedirect("/board.html", null), null);
  assert.equal(isProtectedPath("/board.html"), false);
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
