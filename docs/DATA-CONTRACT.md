# Simple extraction data shape

This file documents the first small, source-linked JSON shape for transcript extraction and the pegboard. The sample is fictional and lives at [`public/sample-extraction.json`](../public/sample-extraction.json) (served by the site, so the sample board and the tests use the same file).

```json
{
  "case": { "id": "case-1", "description": "...", "evidence": ["exact transcript passage"] },
  "people": [{ "id": "person-1", "description": "...", "evidence": ["..."] }],
  "events": [{ "id": "event-1", "description": "...", "evidence": ["..."], "uncertain": true }],
  "relationships": [
    {
      "id": "rel-1",
      "from": "person-1",
      "to": "event-1",
      "label": "was present at",
      "evidence": ["..."]
    }
  ]
}
```

`evidence` lists exact transcript excerpts supporting the claim; each case, person, event, and relationship needs at least one. An excerpt must be one contiguous transcript passage; validation ignores differences in whitespace and line breaks, quote and dash styles, capitalisation, and quote marks wrapped around the excerpt. Add `"uncertain": true` to a claim or relationship when the transcript itself is hedged; omit absent or unstated details. Claims describe what the transcript says, not independently verified facts.

There is always exactly one source, the submitted transcript, so the contract has no source fields. Timestamps are not extracted, because nothing displays them.

IDs must be unique. Relationship endpoints must refer to the case or a person/event ID. Labels and descriptions should remain neutral.

## What the model writes

The model does not write this contract directly. The page splits the transcript into numbered sentences ([`public/transcript-segments.js`](../public/transcript-segments.js)), and the model answers in a compact format enforced with a JSON Schema (`EXTRACTION_SCHEMA` in [`public/extraction-format.js`](../public/extraction-format.js)): evidence is a list of sentence numbers, people also get a `name`, and relationship IDs are left out. The page then:

- fills in each piece of evidence with the exact sentence text, so evidence always matches the transcript (the model cannot alter a quote);
- removes people who are the podcast's own hosts, guests, or producers (speaker labels such as `STEVEN CHUA:` and names introduced with a role, such as "Host, Steven Chua" or "Our producers are ..."), together with their connections;
- drops items whose sentence numbers or links are invalid, instead of rejecting the whole answer;
- gives items readable IDs (`case-1`, `person-1`, `event-1`, `rel-1`, ...) and validates the result.

The status line says what was left out. The board and the JSON shown to users always follow the contract above.
