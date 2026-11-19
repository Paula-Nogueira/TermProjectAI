# Session 0 — Product planning (this conversation)

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## Purpose

Record the initial product decisions made while planning the website. This is the project's planning baseline; implementation sessions should follow it unless a later decision is documented.

## What was decided

- The product takes text transcriptions of true-crime podcasts and generates a pegboard of important characters and their relationships to each other and the case.
- The first version focuses on product-flow items 1, 3, and 5: transcript input, extraction, and board display.
- The first version does not need an editable board. Cards use a fixed layout and relationship lines can be drawn once after placement.
- A browser-side `app.js` can manage form input and rendering, but a real AI API key must be held by a local backend, even during localhost development.
- The front end and extraction should share a structured response contract. Each entity and relationship should include supporting transcript evidence where possible.
- Extracted content must be shown as transcript-derived claims, not independently verified facts; use neutral wording and preserve uncertainty.

## Responsibilities established

- Session 0 captures product scope and invocation guidance.
- Session 1 defines the shared response format and a fictional fixture.
- Session 2 completes transcript submission through to visible extraction JSON.
- Session 3 renders supplied extraction JSON as a fixed pegboard.
- Session 4 connects transcript submission to the pegboard as a complete end-to-end flow.
- Session 5 adds required Firebase Authentication and protects transcript extraction.
- Session 6 lets users inspect the evidence behind a selected board item.

## Deliverable

This planning record and the overall session roadmap in [`README.md`](../README.md).

## Invocation prompt

> Read `plan/00-product-planning.md` and `plan/README.md`. This session records the product decisions from the initial planning conversation; do not implement the app yet. Confirm the scope and session sequence, and update the plan only if the user supplies new decisions.
