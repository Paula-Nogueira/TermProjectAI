# Session 4 — Integration and polish

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## Goal

Connect transcript submission in the browser to the local extraction endpoint and make the full flow understandable and resilient.

## Responsibilities

- Replace the sample-only submit path with a request to the backend endpoint.
- Keep the sample fixture available as a development/demo path if useful.
- Validate the returned data before rendering; show a useful message if the response is incomplete or invalid.
- Make loading, success, no-results, network, and server-error states clear.
- Ensure evidence is available from the board and extracted text is inserted safely as text, not executable HTML.
- Check the board layout with different numbers of nodes and longer labels/excerpts.
- Update the top-level README with local run instructions for both front end and backend.

## Deliverables

- End-to-end transcript-to-board flow.
- Updated run/setup documentation.
- Short manual verification checklist or recorded walkthrough steps.

## Acceptance criteria

- A user can paste a transcript, submit it, and see extracted cards and connections.
- Loading and failure states are visible and recoverable.
- Selecting a result reveals its supporting excerpt.
- The interface does not present transcript claims as independently confirmed facts.
- No secret is present in client-side files.

## Invocation prompt

> Read `plan/04-integration-and-polish.md` and the earlier session plans, then complete Session 4 in this repository. Connect the existing UI to the extraction endpoint, retain a useful demo path if appropriate, handle response and network errors, and update the README with local startup steps. Keep all claims source-linked and neutral. Summarize the end-to-end flow, changed files, and any remaining limitations.
