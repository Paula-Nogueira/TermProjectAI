import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { segmentTranscript, isSpeakerName } from "../public/transcript-segments.js";

const transcript = readFileSync("tests/fixtures/host-heavy-transcript.txt", "utf8");

test("numbers each sentence and records who said it", () => {
  const { sentences, speakers, numberedTranscript } = segmentTranscript(transcript);
  assert.deepEqual(speakers, ["MARA QUILL", "MQ", "OSSIAN VALE"]);
  assert.deepEqual(sentences[0], { text: "In the autumn of 2019, on a gravel road outside the fictional town of Brackwater, a fisherman find a rowboat drifting with no one aboard.", speaker: "MARA QUILL" });
  assert.equal(sentences.find((s) => s.text.startsWith("[Theme")).speaker, "");
  assert.match(numberedTranscript, /^MARA QUILL: \[0\] In the autumn of 2019,.*\[1\] I'm Mara Quill, and this is Harbour Files\.$/m);
  assert.match(numberedTranscript, /^OSSIAN VALE: \[\d+\] So the boat belonged to a ferry mechanic named Tobias Wren\. \[\d+\] His sister,/m);
  // Every sentence is exact transcript text.
  for (const { text } of sentences) assert.ok(transcript.includes(text), text);
});

test("keeps abbreviations such as B.C. inside one sentence", () => {
  const { sentences } = segmentTranscript("HOST: Police in Squamish, B.C. find a vehicle. It was burned.");
  assert.deepEqual(sentences.map((s) => s.text), ["Police in Squamish, B.C. find a vehicle.", "It was burned."]);
});

test("transcripts without speaker labels still get numbered sentences", () => {
  const { sentences, speakers } = segmentTranscript("A boat was found. Nobody was aboard.");
  assert.deepEqual(speakers, []);
  assert.equal(sentences.length, 2);
});

test("matches people to speaker labels by full name or surname", () => {
  const speakers = ["MARA QUILL", "MQ", "OSSIAN VALE", "STEVEN CHUA"];
  for (const name of ["Mara Quill", "Quill", "Ossian Vale", "Stephen Chua", "MQ"]) assert.equal(isSpeakerName(name, speakers), true, name);
  for (const name of ["Tobias Wren", "Ilse Wren", "Mara Wren", "the victim's sister", ""]) assert.equal(isSpeakerName(name, speakers), false, name);
});
