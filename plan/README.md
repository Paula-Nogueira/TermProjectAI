# True Crime Transcript Pegboard — Project Plan

Project overview and current status: [README.md](../README.md).

This folder records the product-planning conversation as Session 0, followed by five implementation sessions. The app takes a podcast transcript, extracts a draft of important case entities and relationships, and displays them as a non-editable pegboard. Session 5 adds account creation and login through Firebase Authentication; Firebase handles passwords.

## First-version scope

Included:

- Paste transcript text into the page and submit it.
- Extract people, events, and their stated connections to one another and the case.
- Show a fixed-layout board with cards and labeled connecting lines.
- Let a user select a card to inspect its description and supporting transcript excerpt.
- Show loading, empty-input, and extraction-error states.

Not included: audio transcription, saving or sharing investigations, and dragging or editing the board. Account creation and login are added in Session 5; investigation persistence remains out of scope.

## Session order

| Session | Focus | Main deliverable |
|---|---|---|
| [00 — Product planning](00-product-planning.md) | Capture the decisions from the initial planning conversation | Product scope and roadmap |
| [01 — Scope and data contract](01-scope-and-data-contract.md) | Define what the extractor returns and how claims are sourced | Example JSON contract |
| [02 — Interface and sample board](02-interface-and-sample-board.md) | Build the page and render a sample board | Working static prototype |
| [03 — Extraction service](03-extraction-service.md) | Add a backend endpoint that calls an AI service | Endpoint returning contract-shaped JSON |
| [04 — Integration and polish](04-integration-and-polish.md) | Connect the page to extraction and handle real results | End-to-end first version |

- **Session 5:** [Firebase Authentication](05-firebase-authentication.md) — add account creation and login without handling passwords in the app.

Complete sessions in order. Session 0 records the baseline decisions. Session 2 uses the sample contract from Session 1, and Session 3 follows that same contract. If working with multiple people, one person can own the interface and board, another the extraction endpoint, and one integrator the final connection. Session 5 follows Session 4; it adds authentication only, while saving investigations remains out of scope.

## How to invoke a session

Start a new Codex task or conversation in the project and paste the **Invocation prompt** from the relevant session file. Codex can read that file for the detailed scope and acceptance criteria. Keep work in the current repository. After a session, review the changed files and confirm the acceptance criteria before starting the next one.

Example: “Read `plan/01-scope-and-data-contract.md` and complete that session in this repository. Follow its scope and acceptance criteria.”

## Product guardrails

- Present extracted content as claims or descriptions from the transcript, not verified facts.
- Include source excerpts for entities and relationships whenever possible.
- Use neutral language, especially for allegations; do not imply guilt.
- Treat AI output as a draft and handle missing or uncertain information gracefully.
