import test from "node:test";
import assert from "node:assert/strict";
import { ollamaProvider } from "../public/ollama-provider.js";

test("sizes Ollama's context window to fit the whole prompt", () => {
  assert.equal(ollamaProvider.contextSize("short"), 8192);
  assert.equal(ollamaProvider.contextSize("x".repeat(20_000)), 16384);
  assert.equal(ollamaProvider.contextSize("x".repeat(52_000)), 32768);
  assert.equal(ollamaProvider.contextSize("x".repeat(500_000)), 32768);
});

test("counts the system instruction when sizing the context window", async (t) => {
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = JSON.parse(options.body);
    return { ok: true, json: async () => ({ response: "{}" }) };
  });
  await ollamaProvider.generate({ model: "llama3.2", system: "s".repeat(14_000), prompt: "x".repeat(14_000) });
  assert.equal(sent.options.num_ctx, 16384);
});

test("sends the system instruction, schema and context size, and returns text with token usage", async (t) => {
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ response: "{}", prompt_eval_count: 5000, eval_count: 400 }) };
  });
  const schema = { type: "object" };
  assert.deepEqual(await ollamaProvider.generate({ model: "llama3.2", system: "Rules.", prompt: "x".repeat(20_000), schema }), { text: "{}", usage: { input: 5000, output: 400 } });
  assert.equal(sent.url, "http://localhost:11434/api/generate");
  assert.equal(sent.body.system, "Rules.");
  assert.deepEqual(sent.body.format, schema);
  assert.equal(sent.body.options.num_ctx, 16384);
});

test("falls back to plain JSON mode and no usage when not provided", async (t) => {
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = JSON.parse(options.body);
    return { ok: true, json: async () => ({ response: "{}" }) };
  });
  assert.deepEqual(await ollamaProvider.generate({ model: "llama3.2", prompt: "p" }), { text: "{}", usage: null });
  assert.equal(sent.format, "json");
});

test("lists model names and reports Ollama errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({ models: [{ name: "llama3.2" }, { name: 3 }] }) }));
  assert.deepEqual(await ollamaProvider.listModels(), ["llama3.2"]);
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 404, json: async () => ({ error: "model 'x' not found" }) }));
  await assert.rejects(ollamaProvider.generate({ model: "x", prompt: "p" }), /model 'x' not found/);
});
