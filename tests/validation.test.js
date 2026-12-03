const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { validateExtraction } = require("../public/validation.js");
const { validateExtraction: validateExtractionOnServer } = require("../functions/src/validation.js");

const fixture = JSON.parse(readFileSync("fixtures/sample-extraction.json", "utf8"));
const transcript = [...fixture.case.evidence, ...fixture.people.flatMap((item) => item.evidence), ...fixture.events.flatMap((item) => item.evidence), ...fixture.relationships.flatMap((item) => item.evidence)]
  .map((item) => item.excerpt).join("\n");

test("accepts the fictional fixture when its excerpts occur in the transcript", () => {
  assert.deepEqual(validateExtraction(fixture, transcript), []);
});

test("server-side validation matches browser validation for valid and malformed data", () => {
  assert.deepEqual(validateExtractionOnServer(fixture, transcript), validateExtraction(fixture, transcript));
  for (const change of [
    (data) => { data.people[0].id = data.case.id; },
    (data) => { data.relationships[0].to = "missing-event"; },
    (data) => { data.case.evidence[0].excerpt = "Unsupported text."; },
  ]) {
    const data = structuredClone(fixture);
    change(data);
    assert.deepEqual(validateExtractionOnServer(data, transcript), validateExtraction(data, transcript));
  }
});

test("rejects a response that is not an object", () => {
  assert.match(validateExtraction(null, transcript)[0], /JSON object/);
});

test("rejects duplicate IDs", () => {
  const data = structuredClone(fixture);
  data.people[0].id = data.case.id;
  assert.ok(validateExtraction(data, transcript).some((error) => /duplicate id/.test(error)));
});

test("rejects relationship endpoints that do not identify an entity", () => {
  const data = structuredClone(fixture);
  data.relationships[0].to = "missing-event";
  assert.ok(validateExtraction(data, transcript).some((error) => /\.to must reference/.test(error)));
});

test("rejects evidence excerpts that are not verbatim transcript text", () => {
  const data = structuredClone(fixture);
  data.case.evidence[0].excerpt = "This sentence is not in the transcript.";
  assert.ok(validateExtraction(data, transcript).some((error) => /not an exact passage/.test(error)));
});

test("rejects an end timestamp earlier than its start timestamp", () => {
  const data = structuredClone(fixture);
  data.case.evidence[0].startSeconds = 12;
  data.case.evidence[0].endSeconds = 11;
  assert.ok(validateExtraction(data, transcript).some((error) => /endSeconds must be at or after startSeconds/.test(error)));
});

test("accepts excerpts that differ only in quotes, dashes, spacing, or capitalisation", () => {
  const source = "Host: So, he said \u201cI wasn\u2019t there\u201d \u2014 and then\nhe left town.";
  for (const excerpt of [
    'he said "I wasn\'t there" - and then he left town.',
    "He said \u201cI wasn\u2019t there\u201d \u2014 and then\nhe left town.",
    "\"he left town.\"",
    "  HE LEFT   TOWN ",
  ]) {
    const data = structuredClone(fixture);
    data.case.evidence[0].excerpt = excerpt;
    assert.deepEqual(validateExtraction(data, `${transcript}\n${source}`), [], excerpt);
    assert.deepEqual(validateExtractionOnServer(data, `${transcript}\n${source}`), [], excerpt);
  }
});

test("still rejects reworded, stitched-together, or empty excerpts", () => {
  const source = "He said he wasn't there. Later, he left town.";
  for (const excerpt of ["He said he was not there.", "He said he wasn't there. He left town.", "\"\""]) {
    const data = structuredClone(fixture);
    data.case.evidence[0].excerpt = excerpt;
    assert.ok(validateExtraction(data, `${transcript}\n${source}`).some((error) => /not an exact passage|include an excerpt/.test(error)), excerpt);
  }
});
