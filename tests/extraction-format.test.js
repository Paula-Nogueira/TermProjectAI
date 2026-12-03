import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXTRACTION_SCHEMA, expandExtraction, describeRemoved } from "../public/extraction-format.js";
import { segmentTranscript } from "../public/transcript-segments.js";
import { validateExtraction } from "../public/validation.js";

const transcript = readFileSync("tests/fixtures/host-heavy-transcript.txt", "utf8").trim();
const segments = segmentTranscript(transcript);
const n = (start) => segments.sentences.findIndex((s) => s.text.startsWith(start));

// What a good model answer for the fixture looks like, plus the host the
// model was told to leave out.
const answer = () => ({
  case: { description: "A ferry mechanic went missing after his empty rowboat was found.", evidence: [n("In the autumn"), n("So the boat")] },
  people: [
    { id: "p1", name: "Tobias Wren", description: "Ferry mechanic who owned the boat.", evidence: [n("So the boat")] },
    { id: "p2", name: "Ilse Wren", description: "His sister, who reported him missing.", evidence: [n("His sister")] },
    { id: "p3", name: "Ossian Vale", description: "Guest who lived in the town.", evidence: [n("I did, for five")] },
    { id: "p4", name: "Petra Lune", description: "Producer of the show.", evidence: [n("Thanks, Ossian")] },
  ],
  events: [
    { id: "e1", description: "An empty rowboat was found drifting in autumn 2019.", evidence: [n("In the autumn")] },
    { id: "e2", description: "Some townspeople believe he left on purpose.", uncertain: true, evidence: [n("Some people")] },
  ],
  relationships: [
    { from: "p2", to: "p1", label: "reported missing", evidence: [n("His sister")] },
    { from: "p1", to: "e1", label: "owned the boat in", evidence: [n("So the boat")] },
    { from: "p3", to: "case", label: "lived near", evidence: [n("I did, for five")] },
  ],
});

test("expands sentence numbers into exact transcript evidence that passes validation", () => {
  const { extraction, errors } = expandExtraction(answer(), segments);
  assert.deepEqual(errors, []);
  assert.deepEqual(validateExtraction(extraction, transcript), []);
  assert.deepEqual(extraction.people[0], { id: "person-1", description: "Ferry mechanic who owned the boat.", evidence: ["So the boat belonged to a ferry mechanic named Tobias Wren."] });
  assert.equal(extraction.events[1].uncertain, true);
  assert.deepEqual(extraction.relationships.map((r) => [r.id, r.from, r.label, r.to]), [
    ["rel-1", "person-2", "reported missing", "person-1"],
    ["rel-2", "person-1", "owned the boat in", "event-1"],
  ]);
});

test("removes the podcast's own people and their connections, and says so", () => {
  const { extraction, removed } = expandExtraction(answer(), segments);
  assert.deepEqual(extraction.people.map((p) => p.description), ["Ferry mechanic who owned the boat.", "His sister, who reported him missing."]);
  assert.deepEqual(removed, { speakers: ["Ossian Vale", "Petra Lune"], unsupported: 0 });
  assert.deepEqual(extraction.relationships.map((r) => r.label), ["reported missing", "owned the boat in"]);
  assert.equal(describeRemoved(removed), "Left out 2 podcast hosts or producers (Ossian Vale, Petra Lune).");
  assert.equal(describeRemoved({ speakers: ["A"], unsupported: 0 }), "Left out a podcast host or producer (A).");
  assert.equal(describeRemoved({ speakers: ["A", "B"], unsupported: 2 }), "Left out 2 podcast hosts or producers (A, B) and removed 2 items without valid transcript evidence.");
  assert.equal(describeRemoved({ speakers: [], unsupported: 0 }), "");
});

test("drops items with invalid sentence numbers or links instead of rejecting everything", () => {
  const compact = answer();
  compact.events[0].evidence = [999, -1, "3"];
  compact.relationships.push({ from: "p9", to: "case", label: "unknown", evidence: [0] });
  compact.people.push({ id: "p1", name: "Duplicate", description: "Duplicate id.", evidence: [0] });
  const { extraction, removed } = expandExtraction(compact, segments);
  assert.deepEqual(extraction.events.map((e) => e.id), ["event-1"]);
  assert.equal(extraction.events[0].uncertain, true);
  assert.deepEqual(extraction.relationships.map((r) => r.label), ["reported missing"]);
  assert.equal(removed.unsupported, 4);
  assert.deepEqual(validateExtraction(extraction, transcript), []);
});

test("rejects answers with the wrong shape or an unsupported case", () => {
  assert.deepEqual(expandExtraction(null, segments).errors, ["response must be a JSON object"]);
  assert.match(expandExtraction({ case: {}, people: [], events: {} , relationships: [] }, segments).errors.join(), /events must be an array/);
  const noCase = answer();
  noCase.case.evidence = [500];
  assert.match(expandExtraction(noCase, segments).errors[0], /case needs/);
});

test("the schema asks for sentence numbers and person names", () => {
  assert.deepEqual(EXTRACTION_SCHEMA.required, ["case", "people", "events", "relationships"]);
  assert.deepEqual(EXTRACTION_SCHEMA.properties.people.items.properties.evidence, { type: "array", items: { type: "integer" } });
  assert.ok(EXTRACTION_SCHEMA.properties.people.items.required.includes("name"));
  assert.equal("quotes" in EXTRACTION_SCHEMA.properties, false);
});
