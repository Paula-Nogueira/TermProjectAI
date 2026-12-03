# True Crime Transcript Pegboard — Project Plan

Project overview and current status: [root README](../README.md).

This roadmap is organized around complete user actions and visible outcomes. Sessions 2-4 build the core experience in slices, Session 5 adds required Firebase Authentication, Session 6 adds evidence inspection, and Session 7 strengthens automated regression coverage for case-focused extraction.

## First-version scope

- Paste a podcast transcript and submit it.
- Receive structured, transcript-supported extraction JSON.
- Authenticate users with Firebase and protect transcript extraction.
- Render the data as a fixed, read-only board with labeled relationships.
- Select a board item and inspect its supporting excerpt.
- Handle loading, empty input, and recoverable errors.

Audio transcription, saved investigations, sharing, and board editing are out of scope. Authentication does not add investigation storage.

## Session order

| Session | User action → result | Main deliverable |
|---|---|---|
| [00 — Product planning](00-product-planning.md) | Review scope → understand product decisions and roadmap | Planning baseline |
| [01 — Data contract](01-scope-and-data-contract.md) | Inspect the agreed format → understand extraction and evidence fields | Schema and fictional fixture |
| [02 — Transcript to JSON](02-submit-transcript-get-extraction.md) | Paste and submit transcript → see validated extraction JSON | Working transcript-to-JSON flow |
| [03 — JSON to pegboard](03-render-json-as-pegboard.md) | Open supplied extraction data → see a fixed, connected board | Working read-only board |
| [04 — End-to-end pegboard](04-connect-transcript-to-pegboard.md) | Submit transcript → see the resulting board | Connected user journey |
| [05 — Firebase Authentication](05-firebase-authentication.md) | Sign in → use protected transcript extraction and pegboard | Required authenticated flow |
| [06 — Inspect evidence](06-inspect-source-evidence.md) | Select a board item → see its supporting excerpt | Evidence detail interaction |
| [07 — Case-focus regression tests](07-case-focus-regression-tests.md) | Review case-focused extraction rules → catch regressions automatically | Offline regression suite and optional model evaluation |

Session 2 is complete on its own: it ends with JSON visible in the page and does not require the board. Session 3 is independently demonstrable with the fictional fixture. Session 4 connects the existing transcript and board slices. Session 5 makes authentication mandatory for the end-to-end flow; Session 6 adds evidence inspection to the finished board. Session 7 adds automated regression coverage for the case-focused extraction behavior introduced in Session 4 follow-up.

## How to invoke a session

Start a new Codex task or conversation in the project and paste the **Invocation prompt** from the relevant session file. Each prompt asks Codex to read its brief and prerequisites. Work in order, review the result against that session's acceptance criteria, and update the root README when a session changes actual setup instructions. Also follow the supplemental [testing requirements](testing-requirements.md): run the automated suite, add focused tests for new browser-independent logic where relevant, and report automated and manual check results in the session summary.

Example: “Read `plan/02-submit-transcript-get-extraction.md` and `plan/01-scope-and-data-contract.md`, then complete that user story in this repository. Follow its acceptance criteria.”

## Product guardrails

- Present extracted content as transcript-derived claims, not verified facts.
- Include source excerpts for entities and relationships where possible.
- Use neutral language and do not imply guilt.
- Preserve uncertainty and do not invent missing information.

## Progress notes

- Session 1 draft: a simplified source-linked contract is documented in the [`docs/DATA-CONTRACT.md`](../docs/DATA-CONTRACT.md), with a fictional fixture in [`public/sample-extraction.json`](../public/sample-extraction.json) (both originally in `fixtures/`). The original session plan remains unchanged.
- Session 2: implemented the browser transcript form and validated JSON output. Development uses a locally running Ollama service called directly from the page, so it needs no Node backend or cloud API key; see the root README for startup steps. The provider adapter interface should remain compatible with external AI APIs, which must be called through a server endpoint that keeps credentials out of browser code. That endpoint and an external-provider adapter remain future work. This session does not include the pegboard.
- Session 3: added `board.html` and `board.js` for a fixed, read-only pegboard using the fictional sample extraction. Relationship connectors and labels are drawn in SVG. Open `board.html` directly or follow the link from `Index.html`; the board works without Ollama.
- Session 4: connected validated transcript extractions in `Index.html` to the reusable renderer in `board.js`. Successful submissions show their JSON and matching read-only board. Each submit attempt clears prior results first, so empty input and failures cannot leave stale claims displayed as current. `board.html` remains a standalone sample; local startup steps are in the root README.
- Session 4 testing follow-up: extracted DOM-independent board data preparation into `board-data.js` and added regression tests for unique cards, valid relationship endpoints, and empty/partial data. The automated suite passes (9 tests); browser checks remain manual.
- Session 5 partial implementation: added Firebase Email/Password account controls and a signed-in check before transcript submission. The Firebase Admin protected extraction endpoint remains outstanding; current extraction providers are browser-side, so this does not yet meet Session 5's server-side authorization acceptance criterion.
- Session 7 planned: add offline regression tests for case-focused extraction, with optional model-backed evaluation kept separate from the deterministic test suite.
- Architecture decision: use local Ollama during development while keeping the provider interface extensible to external AI APIs. Never place external API credentials in browser code.
- Firebase Hosting readiness review: `.firebaserc` already selects `paulasproject-582b7`, but `firebase.json` currently configures only Auth and UI emulators; Hosting has no `public` directory or rewrites/headers configuration, and the Firebase CLI is not installed/available in this environment. The app's static files live at repository root, while plans, tests, and `firebase-debug.log` also live there, so publishing the whole root would expose unrelated project files unless excluded or moved into a dedicated public directory. The main page is named `Index.html` (uppercase); Hosting's default root document is `index.html`, so the root route needs a lowercase entry file or an explicit rewrite. Review also found `auth-routing.mjs` is imported by the browser but is absent from `dev-server.js`'s allowlist; include it in the Hosting public assets (and optionally fix the local server allowlist). Hosting emulator configuration is not present; `firebase emulators:start` currently has no Hosting emulator to start. Before production deployment, configure Firebase Authentication's authorized domains and complete App Check's production reCAPTCHA Enterprise setup (`recaptchaSiteKey` is empty). Recommended next step: create a curated `public/` directory for the app's browser assets and set Hosting's SPA behavior only if client-side routes are added; current pages are separate static HTML documents, so blanket SPA rewrites are not needed.
- Test setup: added dependency-free Node.js tests for the extraction validator and fixture. Run them from the project folder with `node --test`; on Windows PowerShell, `npm.cmd test` is also available. See the root README and [testing requirements](testing-requirements.md).

- Firebase Hosting setup follow-up: moved browser assets into `public/`, made the root `index.html` a public landing page, and moved the authenticated workspace to `app.html`; `firebase.json` now points Hosting at `public/` and configures the Hosting emulator. The local server now serves assets from the same directory, including `auth-routing.mjs`. `AGENTS.md` records the project convention to run Firebase CLI commands with `npx.cmd firebase-tools@latest`. Updated auth-routing tests cover the public home and protected workspace.
- App Check production configuration: added the user-provided reCAPTCHA Enterprise site key to `public/firebase-config.json` and added a config test requiring a non-empty site key. The deployed Hosting domain still needs to be allowed by that reCAPTCHA key in Google Cloud.

- Gemini Functions follow-up: replaced the browser's hard-coded Gemini model list with an authenticated callable that reads the current `generateContent` model catalog using the server-only `GEMINI_API_KEY` secret. Gemini extraction now validates the selected model against that live list. Added safe handling for Gemini rate limiting, access failures, unavailable models, safety blocks, and incomplete output. The API key remains exclusively in Cloud Functions Secret Manager; no live key or deployment was used in this session. Verify `GEMINI_API_KEY` is configured in the selected Firebase project before deployment.

- Hosted Ollama option: clarified in the workspace that Ollama runs on each visitor's own computer, displays the exact hosted page origin to allow in `OLLAMA_ORIGINS`, links to Ollama installation, and notes browser local-network permission. The existing localhost provider already sends transcript requests directly to the visitor's local service; no server key or Firebase Functions are needed for this option.

- Local emulator sign-in fix: preserve the Auth and Functions emulator query flags through the signed-out redirect to `login.html` and back to `app.html`, so emulator testing creates and uses emulator accounts instead of accidentally returning to production services.

- Session 5 authentication enforcement follow-up: added Firebase callable Functions for Gemini and Hugging Face extraction and Hugging Face model listing. The callable runtime verifies Firebase Auth ID tokens; handlers reject missing user context, require App Check, cap transcript length, restrict Gemini models / check Hugging Face models against the authenticated server-side list, and validate extraction evidence before returning results. Provider credentials are Cloud Functions secrets. Local Ollama remains a direct call to the user's own local service. The Functions emulator loaded all endpoints; an unsigned extraction request returned HTTP 401 `UNAUTHENTICATED`; `node --test` passed all 28 tests. Live enforcement is not active until the project is on Blaze, the `GEMINI_API_KEY` and `HF_TOKEN` secrets are configured, and the Functions are deployed.
- Gemini model selection update: restricted the Gemini callable's advertised model list to `gemini-3.5-flash-lite`; server-side selection validation now prevents other Gemini models from being submitted through this app. Deploy the updated Functions and Hosting code for the live site to use this model.
- Model menu availability update: removed the Firebase Authentication requirement from the Gemini model-list callable so the model menu can load without a signed-in user. App Check remains enforced; transcript extraction and Hugging Face model listing remain authenticated.
- Emulator routing: the workspace no longer redirects signed-out visitors; pages on localhost connect to the Auth and Functions emulators automatically, avoiding accidental calls to production during local tests.
- Pre-auth model loading: removed the workspace-level login redirect. Visitors can open the workspace and load Gemini models while signed out; transcript submission and callable extraction remain protected by Firebase Authentication.
- Local emulator App Check: skip App Check initialization in the localhost client and App Check enforcement in Functions emulator runtime only. Deployed callables continue enforcing App Check.
- Free-plan switch (2026-12-03): Cloud Functions require the paid Blaze plan, so the deployed Functions were never reachable (HTTP 404) and the live site still ran an older build. Decision: run only on the no-cost Spark plan. Gemini (`gemini-3.5-flash-lite`) is called from the page through Firebase AI Logic with App Check; Ollama remains the local option. Hugging Face is no longer offered in the page because it needs a server-held token; the `functions/` code and tests are kept but removed from `firebase.json` (see `functions/README.md`). Trade-off: Session 5's server-side ID-token check is not possible without a server; sign-in is required by the page and App Check limits Gemini access. Also: `npm run dev` now uses real Firebase Auth (the Auth emulator is used only from the Hosting emulator on port 5000), Ollama's context window is sized to the prompt, Gemini errors are explained in plain language, and excerpt validation ignores whitespace, quote/dash style, capitalisation, and wrapping quotes while still requiring one contiguous passage. `node --test` passes (39 tests).
- Structure cleanup (2026-12-03): removed the parked Cloud Functions (`functions/`, recoverable from the commit before `removing functions folder`), the unlinked `login.html` and its redirect helpers, and unused globals. Every browser file is now an ES module with explicit imports (no `window` globals, no `bootstrap.js`); the dev server serves all of `public/`; the prompt and transcript limit live only in `extraction-prompt.js`; Firebase starts once in `firebase-app.js`; the sample extraction moved to `public/sample-extraction.json` and the data contract to `docs/`. The sample board now needs a web server instead of opening from disk. Tests that matched source text were replaced by behaviour tests, and an optional Playwright browser smoke test (`npm run test:browser`) checks the pages with faked Firebase, Gemini, and Ollama responses. `node --test`: 35 passing; `npm run test:browser`: 8/8.
- Removed the Playwright browser smoke test again so the project has no development dependencies (Windows, no package installs needed); `node --test` remains the automated suite and browser checks are manual.
- Token-efficient extraction (2026-12-03): the model now answers in a compact format (quotes listed once and referenced by number; no repeated source fields or relationship IDs), enforced by a JSON Schema sent to Gemini (`responseJsonSchema`) and Ollama (`format`), and the page expands it into the unchanged data contract. On the sample this answer is about 40% smaller; the prompt is ~15% shorter, and asks for short quotes, one-sentence descriptions, and few-word labels. After each extraction the page shows the input/output tokens used (Gemini counts thinking tokens as output). `node --test`: 42 passing.

- Removed timestamps (2026-12-03): nothing displays or uses `startSeconds`/`endSeconds`, so they were dropped from the prompt, schema, contract, and validation. This deliberately departs from Sessions 1 and 6, which asked to carry and show timestamps when the transcript has them.
- Removed source fields (2026-12-03): the app only ever has one source (the submitted transcript), so `sources` and each evidence item's `sourceId` carried no information. Evidence is now a plain list of excerpt strings in both the model's answer and the contract (`docs/DATA-CONTRACT.md`); the sample was converted. Compared with the original model output, the answer is about 40% smaller on the sample. `node --test`: 40 passing.
