// The compact format the model writes, and its expansion into the data
// contract (docs/DATA-CONTRACT.md) that the board and the JSON panel use.
//
// The model cites evidence by sentence number (see transcript-segments.js)
// instead of copying quotes, and leaves out relationship IDs. The page fills
// in the exact sentence text, gives items readable IDs, removes the podcast's
// own speakers, and drops anything left without evidence.
//
// {
//   "case": { "description": "...", "evidence": [0, 1] },
//   "people": [{ "id": "p1", "name": "Jesse James", "description": "...", "evidence": [4], "uncertain": true }],
//   "events": [{ "id": "e1", "description": "...", "evidence": [2] }],
//   "relationships": [{ "from": "p1", "to": "e1", "label": "...", "evidence": [1] }]
// }
import { isSpeakerName } from "./transcript-segments.js";

const evidence = { type: "array", items: { type: "integer" } };
const claim = (extra = {}, required = []) => ({
  type: "object",
  properties: { ...extra, description: { type: "string" }, evidence, uncertain: { type: "boolean" } },
  required: [...required, "description", "evidence"],
});

// JSON Schema sent to Gemini (responseJsonSchema) and Ollama (format), so the
// model can only answer in this shape.
export const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    case: claim(),
    people: { type: "array", items: claim({ id: { type: "string" }, name: { type: "string" } }, ["id", "name"]) },
    events: { type: "array", items: claim({ id: { type: "string" } }, ["id"]) },
    relationships: {
      type: "array",
      items: {
        type: "object",
        properties: { from: { type: "string" }, to: { type: "string" }, label: { type: "string" }, evidence, uncertain: { type: "boolean" } },
        required: ["from", "to", "label", "evidence"],
      },
    },
  },
  required: ["case", "people", "events", "relationships"],
};

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const hasText = (value) => typeof value === "string" && value.trim() !== "";

// Expands the model's compact answer into the data contract.
// `sentences` and `podcastNames` (speakers and credited hosts/producers)
// come from segmentTranscript().
// Returns { extraction, removed, errors }:
// - errors: the answer is unusable (wrong shape, or no supported case);
// - removed.speakers: the podcast's own people the model listed as people;
// - removed.unsupported: items dropped because their evidence or endpoints
//   were invalid.
export function expandExtraction(compact, { sentences, podcastNames = [] }) {
  const removed = { speakers: [], unsupported: 0 };
  if (!isRecord(compact)) return { extraction: null, removed, errors: ["response must be a JSON object"] };
  const errors = [];
  for (const key of ["people", "events", "relationships"]) {
    if (!Array.isArray(compact[key])) errors.push(`${key} must be an array`);
  }
  if (!isRecord(compact.case)) errors.push("case must be an object");
  if (errors.length) return { extraction: null, removed, errors };

  // Valid sentence numbers become exact transcript text; others are skipped.
  const excerpts = (item) => [...new Set(Array.isArray(item.evidence) ? item.evidence : [])]
    .filter((index) => Number.isInteger(index) && index >= 0 && index < sentences.length)
    .map((index) => sentences[index].text);
  const toClaim = (item, id) => {
    const result = { id, description: item.description, evidence: excerpts(item) };
    if (typeof item.uncertain === "boolean") result.uncertain = item.uncertain;
    return result;
  };
  const supported = (item) => isRecord(item) && hasText(item.description) && excerpts(item).length > 0;

  const caseItem = toClaim(compact.case, "case-1");
  if (!hasText(caseItem.description) || caseItem.evidence.length === 0) {
    return { extraction: null, removed, errors: ["the case needs a description and at least one valid sentence number"] };
  }

  // Model ids only link items; the contract gets readable, predictable ids.
  const idMap = new Map([["case", "case-1"]]);
  const speakerIds = new Set();
  const keep = (items, prefix, isSpeaker = () => false) => {
    const kept = [];
    for (const item of items) {
      if (isRecord(item) && isSpeaker(item)) {
        removed.speakers.push(item.name);
        speakerIds.add(item.id);
        continue;
      }
      if (!supported(item) || !hasText(item.id) || idMap.has(item.id)) {
        removed.unsupported += 1;
        continue;
      }
      const id = `${prefix}-${kept.length + 1}`;
      idMap.set(item.id, id);
      kept.push(toClaim(item, id));
    }
    return kept;
  };
  const people = keep(compact.people, "person", (item) => isSpeakerName(item.name, podcastNames));
  const events = keep(compact.events, "event");

  const relationships = [];
  for (const item of compact.relationships) {
    // Connections to a removed speaker go with the speaker.
    if (isRecord(item) && (speakerIds.has(item.from) || speakerIds.has(item.to))) continue;
    if (!isRecord(item) || !idMap.has(item.from) || !idMap.has(item.to) || !hasText(item.label) || excerpts(item).length === 0) {
      removed.unsupported += 1;
      continue;
    }
    const result = { id: `rel-${relationships.length + 1}`, from: idMap.get(item.from), to: idMap.get(item.to), label: item.label, evidence: excerpts(item) };
    if (typeof item.uncertain === "boolean") result.uncertain = item.uncertain;
    relationships.push(result);
  }

  return { extraction: { case: caseItem, people, events, relationships }, removed, errors: [] };
}

// One sentence for the status line about what was left out, or "".
export function describeRemoved({ speakers, unsupported }) {
  const parts = [];
  if (speakers.length) parts.push(`left out ${speakers.length === 1 ? "a podcast host or producer" : `${speakers.length} podcast hosts or producers`} (${speakers.join(", ")})`);
  if (unsupported) parts.push(`removed ${unsupported} item${unsupported === 1 ? "" : "s"} without valid transcript evidence`);
  if (!parts.length) return "";
  const text = parts.join(" and ");
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
