const test = require("node:test");
const assert = require("node:assert/strict");
const { prepareBoardData } = require("../public/board-data.js");

test("keeps each case, person, and event ID once", () => {
  const result = prepareBoardData({
    case: { id: "case-1" },
    people: [{ id: "person-1" }, { id: "person-1" }, { description: "missing ID" }],
    events: [{ id: "case-1" }, { id: "event-1" }],
  });
  assert.equal(result.caseItem.id, "case-1");
  assert.deepEqual(result.people.map((item) => item.id), ["person-1"]);
  assert.deepEqual(result.events.map((item) => item.id), ["event-1"]);
});

test("keeps relationships only when both endpoints have board cards", () => {
  const result = prepareBoardData({
    case: { id: "case-1" }, people: [{ id: "person-1" }], events: [],
    relationships: [
      { id: "valid", from: "person-1", to: "case-1" },
      { id: "missing-endpoint", from: "person-1", to: "event-missing" },
      { id: "malformed", from: 42, to: "case-1" },
    ],
  });
  assert.deepEqual(result.relationships.map((item) => item.id), ["valid"]);
});

test("returns a safe empty board for missing or partial data", () => {
  assert.deepEqual(prepareBoardData(null), {
    caseItem: null, people: [], events: [], relationships: [],
  });
  assert.deepEqual(prepareBoardData({ people: [{ id: "person-1" }] }).people, [{ id: "person-1" }]);
});
