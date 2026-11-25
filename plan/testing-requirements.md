# Testing requirements for project sessions

This addendum supplements the original session briefs without changing them. For every session, include a test plan in the work summary, run the automated suite before marking the session complete, and report automated and manual results. Add focused automated tests for new or changed logic when it can be exercised without a browser; use Node.js's built-in `node:test` rather than adding a test framework. Use a written browser checklist for DOM, integration, and visual behavior that is not covered by automated tests.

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

## Session 4 — End-to-end pegboard

- Add automated tests for board data preparation and relationship endpoints, plus any other new browser-independent flow logic.
- Complete a manual browser checklist for successful transcript submission and matching board data, empty input, loading, provider failure, invalid model output, safe text rendering, and recovery after a failed submission. Confirm failed attempts clear previous results.

## Session 7 — Case-focus regression tests

- Add offline deterministic tests for prompt guidance and case-scope evaluation: podcast hosts and production commentary are excluded unless case-relevant; supported case claims reported by hosts or journalists remain eligible; unsupported details and non-verbatim evidence are rejected.
- Use fixture-based inclusion/exclusion assertions rather than exact generated wording or JSON ordering.
- Keep live Ollama evaluation opt-in and report the model tag/version; do not make network or model availability a prerequisite for `node --test`.

## Sessions 5 and 6

- Continue adding focused automated regression tests for new or changed browser-independent logic in Sessions 5 and 6.
- Include manual browser checks for authentication state and evidence inspection interactions that require the browser or Firebase configuration.

## Running checks

Run automated tests from the project root with:

```powershell
node --test
```

Complete any session-specific browser checklist separately and include both automated and manual results in the session summary. On Windows PowerShell, `npm.cmd test` is also available when the `npm` script wrapper is blocked by execution policy.
