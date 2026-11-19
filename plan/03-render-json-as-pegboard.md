# Session 3 — Render extraction JSON as a pegboard

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## User story

As a researcher with extraction data, I can open the board view and see the case, people, events, and their labeled relationships arranged as a readable, non-editable pegboard.

## Scope

Use the Session 1 fictional fixture as input. This session focuses on the JSON-to-board result and does not call the AI service.

## Responsibilities

- Render a card for the case and each entity in the agreed JSON contract.
- Place cards with a predictable fixed layout; do not implement drag or edit controls.
- Draw labeled relationship connectors in an SVG layer behind the cards.
- Handle missing optional fields and empty collections without breaking the board.
- Keep labels, cards, and connections readable at desktop and narrow viewport sizes.

## Deliverable

Opening the board view with the sample fixture produces a complete, readable pegboard.

## Acceptance criteria

- Every entity appears once and every relationship connects the intended IDs.
- Relationship labels are visible and the SVG layer does not block interaction with cards.
- Empty or partial valid data produces a useful empty/partial board rather than a crash.
- The board is explicitly read-only.

## Invocation prompt

> Read `plan/03-render-json-as-pegboard.md`, `plan/01-scope-and-data-contract.md`, and `plan/README.md`. Implement this complete user story: given the Session 1 sample JSON, a user can open a fixed, non-editable pegboard and see the case, entities, and labeled relationships. Draw connectors in SVG. Do not add AI extraction or transcript submission in this session. Summarize how to view the board and what changed.
