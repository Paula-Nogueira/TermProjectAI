# Session 4 — Connect transcript submission to the pegboard

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## User story

As a researcher, I can paste a transcript, submit it, and see a pegboard built from the extraction.

## Scope

Connect the transcript-to-JSON flow from Session 2 to the board renderer from Session 3. Do not add evidence inspection; that is Session 6. Authentication is added in Session 5.

## Responsibilities

- Pass validated extraction results directly into the existing board renderer.
- Keep loading, empty, and recoverable error states visible across the full flow.
- Ensure a new submission replaces the previous result cleanly.
- Update the root README with the actual local startup steps established in earlier sessions.

## Deliverable

Running locally: paste transcript → submit → see the resulting read-only pegboard.

## Acceptance criteria

- The full action-to-result path works without manually editing JSON or using developer tools.
- Board nodes and connections correspond to the extraction response.
- A failed submission leaves a clear recovery path and does not show stale results as current.
- The UI frames extracted material as transcript-derived claims.
- Setup instructions match the implemented front end and backend.

## Invocation prompt

> Read `plan/04-connect-transcript-to-pegboard.md` and the plans for Sessions 1-3. Connect the transcript submission/extraction flow to the board renderer. Deliver this user story: paste a transcript, submit it, and view the resulting read-only pegboard. Do not add evidence inspection or authentication yet. Update the root README with verified local startup steps. Summarize the end-to-end path and changed files.
