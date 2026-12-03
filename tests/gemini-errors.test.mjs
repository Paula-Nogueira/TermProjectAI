import test from "node:test";
import assert from "node:assert/strict";
import { friendlyGeminiError } from "../public/gemini-errors.mjs";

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
