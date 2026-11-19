# Session 1 — Scope and data contract

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## Goal

Agree on a small, stable JSON shape shared by the browser UI and the extraction service before implementing either side.

## Responsibilities

- Define first-version entity types: at minimum people, events, and the central case.
- Define relationship records with a source ID, target ID, and neutral label.
- Include a short description and transcript evidence excerpt for each entity and relationship; include timestamps only when supplied by the input.
- Decide how the response represents uncertainty or missing information.
- Create one realistic, clearly fictional sample response for UI development.
- Document validation rules, such as unique IDs and references only to existing entities or the case.

## Deliverables

- A documented response schema or TypeScript/JSDoc equivalent.
- A fictional sample JSON fixture.
- Brief notes on assumptions and fields that may be absent.

## Acceptance criteria

- The UI can render the sample without inferring relationships from prose.
- Every relationship points to known IDs.
- Evidence is attached to the claim it supports.
- The shape makes clear that the content is transcript-derived, not independently verified.

## Invocation prompt

> Read `plan/01-scope-and-data-contract.md` and `plan/README.md`, then complete this session in the repository. Define the smallest useful JSON contract for the transcript-to-JSON story and the pegboard, and add a fictional sample fixture. Keep the data model neutral and source-linked. Do not build the UI or call an AI service yet. Summarize the files changed and any decisions made.
