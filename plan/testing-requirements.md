# Testing requirements for Sessions 0–3

This addendum supplements the original session briefs without changing them. For Sessions 0–3, include a test plan in the work summary and complete the checks below before marking the session complete. Do not add a test framework solely to satisfy these requirements; use Node.js's built-in `node:test` for plain JavaScript logic and a written browser checklist for DOM and visual behavior.

## Session 0 — Product planning

- Review the planning record and roadmap against the agreed product scope, session order, and guardrails.
- Record any mismatches as planning issues. This documentation-only session does not require an automated software test.

## Session 1 — Data contract

- Add automated checks for the fixture and contract invariants: required top-level fields, unique IDs, valid relationship endpoints, valid evidence source references, and evidence excerpts attached to the supported claim.
- Include malformed examples that each demonstrate a rejected invariant.
- Run `node --test` and record the result.

## Session 2 — Transcript to JSON

- Add automated tests for response validation, including valid output, malformed JSON handling where practical, duplicate IDs, invalid endpoints, missing or invalid evidence, and timestamp constraints.
- Add a manual browser checklist for empty input, loading, successful output, invalid model output, provider unavailable, safe text rendering, and recovery after a failed submission.
- Run `node --test` and complete the browser checklist against the configured local provider. Do not require network-dependent checks to pass in an offline test run.

## Session 3 — JSON to pegboard

- Test any data preparation or validation logic that can run without a browser with `node:test`.
- Complete a manual browser checklist using the fixture: each case/person/event appears once, each relationship reaches its intended endpoints, labels are visible, the SVG does not intercept input, the board is read-only, and narrow layouts remain inspectable.
- Check empty and partial valid input. If the renderer cannot be supplied alternate data, document that limitation and do not claim this acceptance item is verified.

## Running checks

Run automated tests from the project root with:

```powershell
node --test
```

Complete any session-specific browser checklist separately and include both automated and manual results in the session summary. On Windows PowerShell, `npm.cmd test` is also available when the `npm` script wrapper is blocked by execution policy.
