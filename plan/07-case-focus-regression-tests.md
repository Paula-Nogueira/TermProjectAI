# Session 7 — Case-focused extraction regression tests

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## User story

As a researcher, I want automated checks that keep transcript extraction focused on the underlying case, so podcast hosts and storytelling commentary do not appear as case participants or events.

## Scope

Build on the extraction prompt from Session 2 and the case-focus rules added after Session 4. This session improves automated coverage for extraction scope. It does not add new user-facing features, change the extraction data contract, or require a live model for the default test suite.

## Responsibilities

- Make prompt construction independently testable and cover the instructions to exclude podcast hosts, interviewers, journalists, and production commentary unless directly case-relevant.
- Add small fictional transcript/evaluation fixtures that mix case information with host introductions, questions, opinions, and case-relevant reporting by a journalist.
- Add deterministic tests for prompt construction, response validation, verbatim evidence, and evaluation rules that flag podcast-only people or events while retaining supported case claims.
- Keep evaluation expectations focused on required inclusions/exclusions and evidence support; do not require exact wording or exact model-generated JSON ordering.
- If adding an Ollama-backed evaluation, make it opt-in and separate from `node --test`; report the model name/version and results because generated output can vary.
- Document how to run the offline suite and any optional model evaluation.

## Deliverable

An offline automated regression suite that catches changes which weaken case-only extraction guidance, plus an optional repeatable evaluation against a configured Ollama model.

## Acceptance criteria

- `node --test` runs without Ollama, network access, API keys, or nonstandard test dependencies.
- Tests verify prompt guidance excludes hosts and production commentary while retaining claims about the case reported by a journalist when transcript evidence supports them.
- Tests cover a transcript containing host introductions and questions, journalist commentary, case participants, and case events; evidence excerpts must be exact contiguous transcript text.
- Tests reject fabricated, unsupported, or podcast-only entities/events in evaluation fixtures without requiring fixed prose wording.
- Any live model evaluation is explicitly optional, has understandable failure reporting, and does not make the offline suite flaky.

## Invocation prompt

> Read `plan/07-case-focus-regression-tests.md`, `plan/02-submit-transcript-get-extraction.md`, `plan/01-scope-and-data-contract.md`, and `plan/testing-requirements.md`. Add automated regression coverage to keep extraction focused on the underlying case and to exclude podcast hosts, interviewers, journalists, and production commentary unless directly relevant to the case. Cover supported case claims reported by a journalist, exact evidence excerpts, and unsupported/podcast-only items. Keep `node --test` deterministic and offline; any Ollama evaluation must be optional. Do not change the product scope or data contract. Summarize tests and results.
