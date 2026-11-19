# True Crime Transcript Pegboard

A first-version web app for turning a true-crime podcast transcript into a source-linked case board. The planned workflow accepts pasted transcript text, extracts a draft of key people and events with their relationships, and presents them as a non-editable pegboard.

## First-version scope

- Paste and submit transcript text.
- Extract people, events, and transcript-stated connections to each other and the case.
- Display a fixed-layout board with cards and labeled connections.
- Let users inspect supporting transcript excerpts.
- Show loading, empty-input, and error states.

Audio transcription, saved investigations, sharing, and editing or dragging the board are outside the initial scope. Account creation and login are planned for Session 5; Firebase Authentication will handle credentials so the app does not store passwords.

## Project status

The repository currently contains a starter HTML page and empty `app.js` and `style.css`. Implementation is planned in ordered sessions under [`plan/`](plan/README.md). Start with [Session 0](plan/00-product-planning.md), which records the decisions from the initial planning conversation, then complete Sessions 1-5 in sequence.

## Planned local development

The initial prototype can run as a static page using sample extraction results. The later extraction session will add a small local backend so any AI service key stays server-side. Once the backend and its run commands are implemented, update this section with exact setup steps. Do not put API keys in `app.js` or other browser files.

## Plan and session prompts

Each session file describes its goal, responsibilities, deliverables, acceptance criteria, and a ready-to-paste invocation prompt. Start a new Codex task or conversation in this repository and paste the prompt from the session you want to complete. Work through the sessions in order:

0. [Product planning](plan/00-product-planning.md)
1. [Scope and data contract](plan/01-scope-and-data-contract.md)
2. [Interface and sample board](plan/02-interface-and-sample-board.md)
3. [Extraction service](plan/03-extraction-service.md)
4. [Integration and polish](plan/04-integration-and-polish.md)
5. [Firebase Authentication](plan/05-firebase-authentication.md)

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link cards and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft and handle uncertainty explicitly.
