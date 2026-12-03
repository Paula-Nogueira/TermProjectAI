import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { resolvePublicFile } from "../dev-server.js";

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
