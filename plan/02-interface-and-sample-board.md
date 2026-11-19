# Session 2 — Interface and sample board

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## Goal

Build a browser prototype that accepts a transcript and renders a non-editable board from the sample data defined in Session 1.

## Responsibilities

- Build the transcript input, submit button, status/message area, board region, and selected-item evidence panel.
- Use semantic, accessible controls and show a clear loading state.
- Render case, people, and events as cards in a predictable fixed layout.
- Draw labeled connections in an SVG layer behind the cards after layout is complete.
- Show an entity or relationship's supporting excerpt when selected, if practical for the agreed contract.
- Use local sample data for now; keep extraction behind a function boundary so it can be replaced by an API call.
- Provide empty-input, empty-result, and malformed-sample handling.

## Deliverables

- A usable static prototype in the existing HTML, CSS, and JavaScript files.
- A visible sample board that demonstrates multiple nodes and labeled links.

## Acceptance criteria

- The page works with the sample fixture without an AI key or backend.
- Cards and lines are readable at common desktop widths and adapt reasonably on narrow screens.
- Connections land on the intended cards and do not block card selection.
- The board is explicitly read-only; there are no drag/edit controls.

## Invocation prompt

> Read `plan/02-interface-and-sample-board.md` and `plan/01-scope-and-data-contract.md`, then complete Session 2 in this repository. Build the interface and fixed, non-editable sample pegboard using the agreed fixture. Keep the implementation in the existing front-end files where appropriate. Do not add AI extraction or a backend yet. Summarize what changed and how to view the prototype.
