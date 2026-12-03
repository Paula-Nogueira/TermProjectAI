const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

function loadOllama(fetchImpl) {
  const context = { window: {}, fetch: fetchImpl };
  vm.runInNewContext(readFileSync("public/providers.js", "utf8"), context);
  return context.window.ExtractionProviders.ollama;
}

test("sizes Ollama's context window to fit the whole prompt", () => {
  const ollama = loadOllama();
  assert.equal(ollama.contextSize("short"), 8192);
  assert.equal(ollama.contextSize("x".repeat(20_000)), 16384);
  assert.equal(ollama.contextSize("x".repeat(52_000)), 32768);
  assert.equal(ollama.contextSize("x".repeat(500_000)), 32768);
});

test("sends the context size with a JSON-format generate request", async () => {
  let sent;
  const ollama = loadOllama(async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ response: "{}" }) };
  });
  assert.equal(await ollama.generate({ model: "llama3.2", prompt: "x".repeat(20_000) }), "{}");
  assert.equal(sent.url, "http://localhost:11434/api/generate");
  assert.equal(sent.body.format, "json");
  assert.equal(sent.body.options.num_ctx, 16384);
});
