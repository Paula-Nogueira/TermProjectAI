# True Crime Transcript Pegboard

A web app that turns a true-crime podcast transcript into a source-linked case board. The core journey is: paste a transcript, receive a draft extraction, view its people, events, and relationships on a non-editable pegboard, then inspect the transcript evidence behind an item.

## First-version scope

- Paste and submit transcript text.
- Receive structured extraction JSON containing case entities, relationships, and supporting excerpts.
- Render the result as a fixed-layout board with labeled connections.
- Select a board item to inspect its source excerpt.
- Show clear loading, empty-input, and error states.

Firebase Authentication is required in the first version. Audio transcription, saved investigations, sharing, and editing or dragging the board are out of scope; authentication does not add investigation persistence.

## Project status

The repository contains a starter HTML page and empty `app.js` and `style.css`. Implementation is planned in small, user-story-focused sessions under [`plan/`](plan/README.md). Start with [Session 0](plan/00-product-planning.md), then follow the order in the plan README.

## Local development

The implementation sessions will establish the local run commands. Session 2 will add the local extraction backend, and Session 5 will require Firebase sign-in and protect that endpoint. The backend must read the AI service key from a server-side environment variable; never put that key in `app.js` or other browser files. Update this README with exact startup steps as they are implemented.

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
