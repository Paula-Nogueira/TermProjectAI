import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { handleLocalHuggingFace, resolvePublicFile } from "../dev-server.js";

const root = path.resolve("public");

test("serves any file in public/, with / meaning index.html", () => {
  assert.equal(resolvePublicFile("/"), path.join(root, "index.html"));
  assert.equal(resolvePublicFile("/app.html?x=1"), path.join(root, "app.html"));
  assert.equal(resolvePublicFile("/gemini-response.js"), path.join(root, "gemini-response.js"));
});

test("never resolves outside public/", () => {
  for (const url of ["/../package.json", "/%2e%2e/package.json", "/..%2fREADME.md", "/..%5c..%5cREADME.md", "/a/../../dev-server.js"]) {
    const file = resolvePublicFile(url);
    assert.ok(file === null || file.startsWith(root + path.sep), `${url} -> ${file}`);
  }
});

test("refuses hidden files, unknown file types, and malformed URLs", () => {
  for (const url of ["/.env.json", "/.firebase/x.json", "/notes.txt", "/%E0%A4%A"]) {
    assert.equal(resolvePublicFile(url), null, url);
  }
});

function mockRequest(method, url, body = "", authorization = "") {
  return { method, url, headers: authorization ? { authorization } : {}, async *[Symbol.asyncIterator]() { if (body) yield Buffer.from(body); } };
}

function mockResponse() {
  return {
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body) { this.body = body; },
  };
}

test("local Hugging Face models are returned without returning the token", async () => {
  let requestOptions;
  const response = mockResponse();
  await handleLocalHuggingFace(mockRequest("GET", "/api/huggingface/models", "", "Bearer private-token"), response, {
    fetchImpl: async (_url, options) => {
      requestOptions = options;
      return { ok: true, async json() { return { data: [{ id: "org/model" }] }; } };
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { models: ["org/model"] });
  assert.equal(requestOptions.headers.Authorization, "Bearer private-token");
  assert.doesNotMatch(response.body, /private-token/);
});

test("local Hugging Face generation proxies the model request and returns usage", async () => {
  let providerRequest;
  const response = mockResponse();
  const body = { model: "org/model", system: "rules", prompt: "transcript", schema: { type: "object" } };
  await handleLocalHuggingFace(mockRequest("POST", "/api/huggingface/generate", JSON.stringify(body), "Bearer private-token"), response, {
    fetchImpl: async (_url, options) => {
      providerRequest = options;
      return { ok: true, async json() { return { choices: [{ message: { content: "{}" } }], usage: { prompt_tokens: 10, completion_tokens: 3 } }; } };
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { text: "{}", usage: { input: 10, output: 3 } });
  assert.equal(providerRequest.headers.Authorization, "Bearer private-token");
  assert.equal(JSON.parse(providerRequest.body).model, "org/model");
  assert.match(JSON.parse(providerRequest.body).messages[0].content, /Return JSON matching this schema/);
});

test("local Hugging Face requests explain missing local token configuration", async () => {
  const response = mockResponse();
  await handleLocalHuggingFace(mockRequest("GET", "/api/huggingface/models"), response, { token: "" });
  assert.equal(response.status, 503);
  assert.match(JSON.parse(response.body).error, /Enter your Hugging Face token/);
});
