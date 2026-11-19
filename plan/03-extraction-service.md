# Session 3 — Extraction service

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## Goal

Create a small local backend that accepts a transcript, requests structured extraction, validates the result, and returns data matching Session 1's contract.

## Responsibilities

- Choose a minimal backend that fits the project and document how to run it locally.
- Read the AI service key from an environment variable; never put it in browser code or commit it.
- Validate request size and required fields, and return useful errors for invalid input or provider failures.
- Instruct the model to extract transcript-supported entities, relationships, and excerpts, with cautious neutral wording.
- Validate or normalize the model response against the shared contract before returning it.
- Keep the endpoint focused on extraction; do not add accounts, persistence, or unrelated infrastructure.
- Document required environment variables and local setup without including secrets.

## Deliverables

- Backend endpoint and dependency/configuration files as needed.
- Example environment template containing placeholder names only.
- Local run instructions and a documented endpoint request/response.

## Acceptance criteria

- A local request with a transcript returns contract-shaped JSON or a clear error.
- The API key is only read server-side.
- Invalid or oversized requests fail cleanly.
- The response does not claim that transcript allegations are verified facts.

## Invocation prompt

> Read `plan/03-extraction-service.md` and `plan/01-scope-and-data-contract.md`, then complete Session 3 in this repository. Implement a minimal local extraction backend that returns the shared contract and reads its AI key from an environment variable. Do not expose secrets in front-end code or commit any key. Add setup instructions and an example environment template with placeholders. Do not integrate the front end yet. Summarize setup and changed files.
