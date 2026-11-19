# Session 6 — Inspect source evidence from the board

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## User story

As a signed-in researcher exploring the pegboard, I can select a person, event, or relationship and inspect the transcript excerpt that supports that item.

## Scope

Build on the authenticated pegboard from Session 5 and the evidence fields defined in Session 1. This is a focused board interaction; extraction and authentication setup are already complete.

## Responsibilities

- Make cards and relationship lines selectable with keyboard-accessible controls.
- Show the selected item's neutral description and supporting excerpt in a detail panel.
- Show timestamp or speaker attribution when the source data provides it.
- Distinguish missing evidence from an empty selection; do not invent a citation.
- Keep excerpt text safe by inserting it as text, not HTML.

## Deliverable

Selecting a board item visibly reveals its corresponding source evidence and details.

## Acceptance criteria

- Selecting different entities or relationships updates the panel to the correct evidence.
- Keyboard users can reach and activate selectable items.
- Items without evidence are labeled as having no excerpt available.
- The interface identifies content as transcript-derived and not independently verified.

## Invocation prompt

> Read `plan/06-inspect-source-evidence.md`, `plan/01-scope-and-data-contract.md`, `plan/03-render-json-as-pegboard.md`, `plan/04-connect-transcript-to-pegboard.md`, and `plan/05-firebase-authentication.md`. Implement this complete user story on the authenticated board: selecting a person, event, or relationship shows its matching neutral description and transcript evidence. Support keyboard use, safely render excerpts as text, and do not invent missing evidence. Summarize the interaction and changed files.
