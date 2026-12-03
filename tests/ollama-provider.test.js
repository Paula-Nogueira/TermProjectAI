import test from "node:test";
import assert from "node:assert/strict";
import { ollamaProvider } from "../public/ollama-provider.js";

test("sizes Ollama's context window to fit the whole prompt", () => {
  assert.equal(ollamaProvider.contextSize("short"), 8192);
  assert.equal(ollamaProvider.contextSize("x".repeat(20_000)), 16384);
  assert.equal(ollamaProvider.contextSize("x".repeat(52_000)), 32768);
  assert.equal(ollamaProvider.contextSize("x".repeat(500_000)), 32768);
});

test("sends the context size with a JSON-format generate request", async (t) => {
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ response: "{}" }) };
  });
  assert.equal(await ollamaProvider.generate({ model: "llama3.2", prompt: "x".repeat(20_000) }), "{}");
  assert.equal(sent.url, "http://localhost:11434/api/generate");
  assert.equal(sent.body.format, "json");
  assert.equal(sent.body.options.num_ctx, 16384);
});

test("lists model names and reports Ollama errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({ models: [{ name: "llama3.2" }, { name: 3 }] }) }));
  assert.deepEqual(await ollamaProvider.listModels(), ["llama3.2"]);
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 404, json: async () => ({ error: "model 'x' not found" }) }));
  await assert.rejects(ollamaProvider.generate({ model: "x", prompt: "p" }), /model 'x' not found/);
});
