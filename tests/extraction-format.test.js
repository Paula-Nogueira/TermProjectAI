import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXTRACTION_SCHEMA, expandExtraction } from "../public/extraction-format.js";
import { validateExtraction } from "../public/validation.js";

const sample = JSON.parse(readFileSync("public/sample-extraction.json", "utf8"));

// The sample extraction rewritten in the compact format the model writes.
function compactFromSample() {
  const quotes = [];
  const quoteIndex = (excerpt) => {
    let index = quotes.findIndex((quote) => quote.text === excerpt);
    if (index === -1) index = quotes.push({ text: excerpt }) - 1;
    return index;
  };
  const ids = new Map([[sample.case.id, "case"]]);
  const claim = (item, id) => {
    if (id) ids.set(item.id, id);
    const result = { ...(id ? { id } : {}), description: item.description, evidence: item.evidence.map((e) => quoteIndex(e.excerpt)) };
    if (item.uncertain !== undefined) result.uncertain = item.uncertain;
    return result;
  };
  const compact = {
    quotes,
    case: claim(sample.case),
    people: sample.people.map((item, i) => claim(item, `p${i + 1}`)),
    events: sample.events.map((item, i) => claim(item, `e${i + 1}`)),
  };
  compact.relationships = sample.relationships.map((item) => ({
    from: ids.get(item.from), to: ids.get(item.to), label: item.label,
    evidence: item.evidence.map((e) => quoteIndex(e.excerpt)),
    ...(item.uncertain !== undefined ? { uncertain: item.uncertain } : {}),
  }));
  return compact;
}

const transcript = [...new Set([sample.case, ...sample.people, ...sample.events, ...sample.relationships]
  .flatMap((item) => item.evidence.map((e) => e.excerpt)))].join("\n");

test("expands the compact format into the data contract, keeping every claim and link", () => {
  const { extraction, errors } = expandExtraction(compactFromSample());
  assert.deepEqual(errors, []);
  assert.deepEqual(validateExtraction(extraction, transcript), []);
  assert.deepEqual(extraction.sources, [{ id: "transcript-1", type: "transcript" }]);
  assert.equal(extraction.case.id, "case-1");
  assert.deepEqual(extraction.people.map((p) => p.id), ["person-1", "person-2"]);
  assert.deepEqual(extraction.events.map((e) => e.id), ["event-1", "event-2", "event-3"]);
  // Same descriptions, quotes, uncertainty, and links as the original sample.
  const strip = (item) => ({ description: item.description, uncertain: item.uncertain, excerpts: item.evidence.map((e) => e.excerpt) });
  assert.deepEqual(extraction.people.map(strip), sample.people.map(strip));
  assert.deepEqual(extraction.events.map(strip), sample.events.map(strip));
  const linkNames = (data) => {
    const names = new Map([data.case, ...data.people, ...data.events].map((item) => [item.id, item.description]));
    return data.relationships.map((r) => [names.get(r.from), r.label, names.get(r.to), r.uncertain, r.evidence.map((e) => e.excerpt)]);
  };
  assert.deepEqual(linkNames(extraction), linkNames(sample));
});

test("the compact format is at least a third smaller than the contract", () => {
  const compactSize = JSON.stringify(compactFromSample()).length;
  const contractSize = JSON.stringify(sample).length;
  assert.ok(compactSize < contractSize * 0.67, `${compactSize} vs ${contractSize}`);
});

test("copies quote timestamps onto each piece of evidence", () => {
  const { extraction } = expandExtraction({
    quotes: [{ text: "He left at nine.", startSeconds: 61, endSeconds: 64 }],
    case: { description: "A case.", evidence: [0] },
    people: [], events: [], relationships: [],
  });
  assert.deepEqual(extraction.case.evidence, [{ sourceId: "transcript-1", excerpt: "He left at nine.", startSeconds: 61, endSeconds: 64 }]);
});

test("reports missing quotes, unknown links, duplicate ids, and wrong types", () => {
  const base = () => compactFromSample();
  const cases = [
    [(c) => { c.people[0].evidence = [99]; }, /people\[0\] refers to quote 99/],
    [(c) => { c.relationships[0].to = "e42"; }, /relationships\[0\]\.to 'e42' is not the case/],
    [(c) => { c.events[0].id = "p1"; }, /duplicate id 'p1'/],
    [(c) => { c.people[0].evidence = ["0"]; }, /refers to quote "0"/],
    [(c) => { delete c.quotes; }, /quotes must be an array/],
    [(c) => { c.case = []; }, /case must be an object/],
  ];
  for (const [change, pattern] of cases) {
    const compact = base();
    change(compact);
    const { extraction, errors } = expandExtraction(compact);
    assert.equal(extraction, null);
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern}: ${errors.join("; ")}`);
  }
  assert.deepEqual(expandExtraction(null).errors, ["response must be a JSON object"]);
});

test("the schema lists quotes first and requires every section", () => {
  assert.equal(Object.keys(EXTRACTION_SCHEMA.properties)[0], "quotes");
  assert.deepEqual(EXTRACTION_SCHEMA.required, ["quotes", "case", "people", "events", "relationships"]);
});
