# Session 2 — Submit a transcript and get extraction JSON

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## User story

As a researcher, I can paste a podcast transcript and submit it, then see structured JSON containing the extracted case, people, events, relationships, and transcript evidence.

## Scope

Deliver this as one working browser-to-server flow. The result is the JSON response itself; the pegboard is a later story.

## Responsibilities

- Add a transcript form with input validation, submit state, and a readable JSON result area.
- Add a minimal local backend endpoint that accepts a transcript and calls the chosen AI service.
- Keep the AI key server-side in an environment variable; add a placeholder environment template and local run instructions.
- Request output matching Session 1's contract and validate the response before returning it.
- Show clear empty-input, loading, success, invalid-output, and provider/network error states.
- Render returned text as text, not executable HTML.

## Deliverable

Running locally: paste transcript → submit → receive and inspect contract-shaped JSON in the page.

## Acceptance criteria

- The complete action and result work without manually calling an API tool.
- The response validates against Session 1's schema and includes evidence when the transcript supports it.
- Missing configuration and service failures produce understandable messages.
- No API secret is included in client files or committed configuration.
- Transcript claims are described neutrally and are not represented as independently verified facts.

## Invocation prompt

> Read `plan/02-submit-transcript-get-extraction.md`, `plan/01-scope-and-data-contract.md`, and `plan/README.md`. Implement this complete user story in the repository: a user pastes a transcript, submits it, and sees validated extraction JSON in the page. Include the minimal local backend needed for the AI call, keep its key server-side, and document local startup. Do not build the pegboard in this session. Summarize the complete user flow and changed files.
