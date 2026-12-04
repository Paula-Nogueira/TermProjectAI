import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { saveLatestBoard, loadLatestBoard, saveTranscriptDraft, takeTranscriptDraft } from "../public/session-store.js";

const memoryStorage = () => {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  };
};
const sample = JSON.parse(readFileSync("public/sample-extraction.json", "utf8"));

test("the latest board is kept and read back from the tab's storage", () => {
  const storage = memoryStorage();
  assert.equal(loadLatestBoard(storage), null);
  assert.equal(saveLatestBoard(sample, storage), true);
  assert.deepEqual(loadLatestBoard(storage).extraction, sample);
});

test("broken or missing storage never breaks the page", () => {
  const storage = memoryStorage();
  storage.setItem("pegboard.latestBoard", "{not json");
  assert.equal(loadLatestBoard(storage), null);
  storage.setItem("pegboard.latestBoard", JSON.stringify({ extraction: { people: [] } }));
  assert.equal(loadLatestBoard(storage), null);
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() {} };
  assert.equal(saveLatestBoard(sample, blocked), false);
  assert.equal(loadLatestBoard(blocked), null);
  assert.equal(takeTranscriptDraft(blocked), "");
  assert.equal(loadLatestBoard(null), null);
});

test("a transcript draft survives one trip to sign-in, then is forgotten", () => {
  const storage = memoryStorage();
  saveTranscriptDraft("HOST: In the autumn of 2019...", storage);
  assert.equal(takeTranscriptDraft(storage), "HOST: In the autumn of 2019...");
  assert.equal(takeTranscriptDraft(storage), "");
});
