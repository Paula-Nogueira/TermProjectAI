import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { segmentTranscript, isSpeakerName, findCreditedNames } from "../public/transcript-segments.js";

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

test("recognises the podcast's own people by full name, surname, first name, or spelling variant", () => {
  const speakers = ["MARA QUILL", "MQ", "OSSIAN VALE", "STEVEN CHUA"];
  for (const name of ["Mara Quill", "Quill", "Ossian", "Ossian Vale", "Stephen Chua", "MQ"]) assert.equal(isSpeakerName(name, speakers), true, name);
  for (const name of ["Tobias Wren", "Ilse Wren", "Petra Lune", "the victim's sister", "", "Mara Wren"]) assert.equal(isSpeakerName(name, speakers), false, name);
});

test("finds hosts and producers named in introductions and credits", () => {
  assert.deepEqual(findCreditedNames(transcript), ["Mara Quill", "Petra Lune", "Caspar Doyle"]);
  assert.deepEqual(segmentTranscript(transcript).podcastNames, ["MARA QUILL", "MQ", "OSSIAN VALE", "Mara Quill", "Petra Lune", "Caspar Doyle"]);
  const credits = [
    "Host, Ada Brook takes us along to find out who the real Tom Vance was.",
    "The show is hosted by me, Ada Brook.",
    "Our producers are Lee Marsh and Kim Abdel-Nour.",
    "Sound design and video production by Rui Costa, Ivo Pent and Zoe Hart.",
    "Executive Producers are Sam Reed and Jo Kay.",
    "Tanya Moss is the Senior Manager of Example Podcasts, and Ari Ness is the Director.",
    "I'm Ada Brook.",
  ].join(" ");
  assert.deepEqual(findCreditedNames(credits), ["Ada Brook", "Lee Marsh", "Kim Abdel-Nour", "Rui Costa", "Ivo Pent", "Zoe Hart", "Sam Reed", "Jo Kay", "Tanya Moss", "Ari Ness"]);
});

test("does not pick up case people mentioned near a role word", () => {
  const text = "Host, Ada Brook takes us along to find out who the real Tom Vance was. I'm going to change my name to Mr. Super Dude. The producer of the film, Carl Mott, was questioned.";
  assert.deepEqual(findCreditedNames(text), ["Ada Brook"]);
});
