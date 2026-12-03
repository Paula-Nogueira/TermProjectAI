// The compact format the model writes, and its expansion into the data
// contract (docs/DATA-CONTRACT.md) that the board and the JSON panel use.
//
// Compared with the contract, the model writes each transcript quote once in
// `quotes` and points to it by number, and leaves out the fixed source
// fields and relationship IDs. On the sample extraction that makes the answer
// about 40% smaller; output tokens are the slowest and most limited part of a
// request. Quotes reused by several claims save the most.
//
// {
//   "quotes": [{ "text": "exact transcript passage", "startSeconds": 12 }],
//   "case": { "description": "...", "evidence": [0] },
//   "people": [{ "id": "p1", "description": "...", "evidence": [1], "uncertain": true }],
//   "events": [{ "id": "e1", "description": "...", "evidence": [2] }],
//   "relationships": [{ "from": "p1", "to": "e1", "label": "...", "evidence": [1] }]
// }

const claimProperties = {
  description: { type: "string" },
  evidence: { type: "array", items: { type: "integer" } },
  uncertain: { type: "boolean" },
};

// JSON Schema sent to Gemini (responseJsonSchema) and Ollama (format), so the
// model can only answer in this shape. `quotes` comes first so the model
// writes the passages before referring to them.
export const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    quotes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          startSeconds: { type: "number" },
          endSeconds: { type: "number" },
        },
        required: ["text"],
      },
    },
    case: { type: "object", properties: claimProperties, required: ["description", "evidence"] },
    people: {
      type: "array",
      items: { type: "object", properties: { id: { type: "string" }, ...claimProperties }, required: ["id", "description", "evidence"] },
    },
    events: {
      type: "array",
      items: { type: "object", properties: { id: { type: "string" }, ...claimProperties }, required: ["id", "description", "evidence"] },
    },
    relationships: {
      type: "array",
      items: {
        type: "object",
        properties: {
          from: { type: "string" },
          to: { type: "string" },
          label: { type: "string" },
          evidence: claimProperties.evidence,
          uncertain: claimProperties.uncertain,
        },
        required: ["from", "to", "label", "evidence"],
      },
    },
  },
  required: ["quotes", "case", "people", "events", "relationships"],
};

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// Expands the model's compact answer into the data contract. Returns
// { extraction, errors }; when errors is non-empty, extraction is null.
// Excerpt and description checks happen afterwards in validateExtraction.
export function expandExtraction(compact) {
  if (!isRecord(compact)) return { extraction: null, errors: ["response must be a JSON object"] };
  const errors = [];
  for (const key of ["quotes", "people", "events", "relationships"]) {
    if (!Array.isArray(compact[key])) errors.push(`${key} must be an array`);
  }
  if (!isRecord(compact.case)) errors.push("case must be an object");
  if (errors.length) return { extraction: null, errors };

  const evidenceFor = (item, label) => {
    if (!Array.isArray(item.evidence)) {
      errors.push(`${label} needs an evidence list`);
      return [];
    }
    return item.evidence.map((index) => {
      const quote = compact.quotes[index];
      if (!Number.isInteger(index) || !isRecord(quote) || typeof quote.text !== "string") {
        errors.push(`${label} refers to quote ${JSON.stringify(index)}, which does not exist`);
        return null;
      }
      const evidence = { sourceId: "transcript-1", excerpt: quote.text };
      if (quote.startSeconds !== undefined) evidence.startSeconds = quote.startSeconds;
      if (quote.endSeconds !== undefined) evidence.endSeconds = quote.endSeconds;
      return evidence;
    }).filter(Boolean);
  };
  const claim = (item, id, label) => {
    const result = { id, description: item.description, evidence: evidenceFor(item, label) };
    if (item.uncertain !== undefined) result.uncertain = item.uncertain;
    return result;
  };

  // Model IDs only link items together; the contract gets readable,
  // predictable IDs (case-1, person-1, event-1, rel-1).
  const idMap = new Map([["case", "case-1"]]);
  const mapIds = (items, prefix, label) => items.map((item, index) => {
    if (!isRecord(item)) {
      errors.push(`${label}[${index}] must be an object`);
      return null;
    }
    const id = `${prefix}-${index + 1}`;
    if (typeof item.id !== "string" || !item.id.trim()) errors.push(`${label}[${index}] needs an id`);
    else if (idMap.has(item.id)) errors.push(`duplicate id '${item.id}'`);
    else idMap.set(item.id, id);
    return claim(item, id, `${label}[${index}]`);
  }).filter(Boolean);

  const caseItem = claim(compact.case, "case-1", "case");
  const people = mapIds(compact.people, "person", "people");
  const events = mapIds(compact.events, "event", "events");
  const relationships = compact.relationships.map((item, index) => {
    const label = `relationships[${index}]`;
    if (!isRecord(item)) {
      errors.push(`${label} must be an object`);
      return null;
    }
    for (const end of ["from", "to"]) {
      if (!idMap.has(item[end])) errors.push(`${label}.${end} '${item[end]}' is not the case, a person, or an event`);
    }
    const result = { id: `rel-${index + 1}`, from: idMap.get(item.from), to: idMap.get(item.to), label: item.label, evidence: evidenceFor(item, label) };
    if (item.uncertain !== undefined) result.uncertain = item.uncertain;
    return result;
  }).filter(Boolean);

  if (errors.length) return { extraction: null, errors };
  return {
    extraction: { sources: [{ id: "transcript-1", type: "transcript" }], case: caseItem, people, events, relationships },
    errors: [],
  };
}
