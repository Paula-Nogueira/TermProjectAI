import test from "node:test";
import assert from "node:assert/strict";
import { friendlyGeminiError, readGeminiText, readGeminiUsage } from "../public/gemini-response.js";

const aiError = (status, message = "") => ({ code: "fetch-error", message, customErrorData: { status } });

test("explains free-tier rate limits", () => {
  assert.match(friendlyGeminiError(aiError(429)), /free usage limit/);
  assert.match(friendlyGeminiError({ message: "Quota exceeded for metric" }), /free usage limit/);
});

test("explains temporary Gemini outages (the 50x errors)", () => {
  for (const status of [500, 502, 503, 504]) assert.match(friendlyGeminiError(aiError(status)), /busy right now/);
  assert.match(friendlyGeminiError({ message: "The model is overloaded." }), /busy right now/);
});

test("points local developers to the App Check debug token", () => {
  assert.match(friendlyGeminiError(aiError(403), { isLocalDevelopment: true }), /debug token/);
  assert.doesNotMatch(friendlyGeminiError(aiError(403)), /debug token/);
});

test("explains a disabled AI Logic API and unknown models", () => {
  assert.match(friendlyGeminiError({ code: "api-not-enabled", message: "" }), /not enabled/);
  assert.match(friendlyGeminiError(aiError(404)), /not available/);
});

test("falls back to the original message", () => {
  assert.equal(friendlyGeminiError(new Error("Something odd")), "Gemini could not complete the extraction. Something odd");
});

test("recognises errors from the message alone when no status is attached", () => {
  const fetchError = (text) => ({ code: "fetch-error", message: `AI: Error fetching from https://firebasevertexai.googleapis.com/...: ${text}` });
  assert.match(friendlyGeminiError(fetchError("[429 Too Many Requests] Resource has been exhausted (e.g. check quota).")), /free usage limit/);
  assert.match(friendlyGeminiError(fetchError("[503 Service Unavailable] The model is overloaded.")), /busy right now/);
  assert.match(friendlyGeminiError(fetchError("[500 Internal Server Error] Internal error encountered.")), /busy right now/);
  assert.match(friendlyGeminiError(fetchError("[404 Not Found] models/gemini-x is not found for API version v1beta.")), /not available/);
});

test("does not label a rejected request setting as a missing model", () => {
  const message = friendlyGeminiError({ customErrorData: { status: 400 }, message: "[400 Bad Request] maxOutputTokens value is not supported" });
  assert.doesNotMatch(message, /not available/);
  assert.match(message, /maxOutputTokens/);
});

const reply = (finishReason, text = "{}") => ({ candidates: [{ finishReason }], text: () => text });

test("returns the text of a finished Gemini reply", () => {
  assert.equal(readGeminiText(reply("STOP", '{"ok":true}')), '{"ok":true}');
  assert.equal(readGeminiText(reply(undefined, "{}")), "{}");
});

test("reports cut-off, stopped, and blocked replies clearly", () => {
  assert.throws(() => readGeminiText(reply("MAX_TOKENS")), /cut off because it was too long/);
  assert.throws(() => readGeminiText(reply("SAFETY")), /stopped before finishing \(SAFETY\)/);
  const blocked = { candidates: [], text: () => { throw Object.assign(new Error("Response was blocked"), { code: "response-error" }); } };
  assert.throws(() => readGeminiText(blocked), /Gemini could not complete the extraction\. Response was blocked/);
});

test("reads token usage, counting thinking tokens as output", () => {
  assert.deepEqual(readGeminiUsage({ usageMetadata: { promptTokenCount: 9000, candidatesTokenCount: 700, thoughtsTokenCount: 300 } }), { input: 9000, output: 1000 });
  assert.deepEqual(readGeminiUsage({ usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 2 } }), { input: 10, output: 2 });
  assert.equal(readGeminiUsage({}), null);
});
