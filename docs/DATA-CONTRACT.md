# Simple extraction data shape

This file documents the first small, source-linked JSON shape for transcript extraction and the pegboard. The sample is fictional and lives at [`public/sample-extraction.json`](../public/sample-extraction.json) (served by the site, so the sample board and the tests use the same file).

```json
{
  "sources": [{ "id": "transcript-1", "type": "transcript" }],
  "case": { "id": "case-1", "description": "...", "evidence": [] },
  "people": [{ "id": "person-1", "description": "...", "evidence": [] }],
  "events": [{ "id": "event-1", "description": "...", "evidence": [] }],
  "relationships": [
    {
      "id": "rel-1",
      "from": "person-1",
      "to": "event-1",
      "label": "was present at",
      "evidence": []
    }
  ]
}
```

Each evidence item has a `sourceId` pointing to `sources[].id` and an exact transcript `excerpt`. The excerpt must be one contiguous transcript passage; validation ignores differences in whitespace and line breaks, quote and dash styles, capitalisation, and quote marks wrapped around the excerpt. Optional `startSeconds` and `endSeconds` may be added when timestamps are supplied. Add `"uncertain": true` to a claim or relationship when the transcript itself is hedged; omit absent or unstated details. Claims describe what the transcript says, not independently verified facts.

IDs must be unique. Relationship endpoints must refer to the case or a person/event ID. Every evidence source ID must refer to a listed source. Labels and descriptions should remain neutral.

## What the model writes

To save output tokens, the model does not write this contract directly. It answers in a compact format, enforced with a JSON Schema (`EXTRACTION_SCHEMA` in [`public/extraction-format.js`](../public/extraction-format.js)): each transcript quote is listed once in `quotes` and claims refer to it by number, and the fixed `sources`/`sourceId` fields and relationship IDs are left out. The page expands that answer into the contract above (with IDs `case-1`, `person-1`, `event-1`, `rel-1`, ...) before validating and displaying it, so the board and the JSON shown to users always follow this contract.

