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

- Session 1 draft: a simplified source-linked contract is documented in the repository-root [`DATA-CONTRACT.md`](../DATA-CONTRACT.md), with a fictional fixture in [`fixtures/sample-extraction.json`](../fixtures/sample-extraction.json). The original session plan remains unchanged.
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
- Spark Gemini path: the web adapter now calls Firebase AI Logic directly with the Gemini Developer API and exposes only `gemini-3.5-flash-lite`. Gemini no longer depends on Cloud Functions or `GEMINI_API_KEY`; production App Check remains required, with a registered debug token for local web testing. Hugging Face's Functions backend remains separate and is not exposed in the Spark provider menu.

- Noir visual refresh: updated `public/style.css` across the landing, sign-in, transcript, and pegboard pages with a charcoal palette, warm amber accents, restrained serif headings, and darker evidence-board surfaces. Responsive layout and visible keyboard focus remain in place. This was a presentation-only change; automated tests were not run.
- Typography follow-up: headings now use an italicized Palatino/Book Antiqua/Georgia fallback stack for a more mysterious tone. Supporting paragraphs, status copy, and pegboard descriptions use a Courier typewriter stack to evoke typed police-file notes while keeping headings and controls easy to distinguish. No external font download is required.
- Pegboard visual follow-up: restyled the board as a framed cork investigation wall with paper-like evidence cards, red pushpins, red string connectors, and typewritten relationship labels. Rendering and evidence data remain unchanged; presentation-only update.
- Casefile icon: added a small local SVG favicon inspired by the supplied board-and-pins logo and linked it on the landing, transcript, sample-board, and sign-in pages.
- Favicon art update: revised the shared SVG to match the newer reference's framed question mark, fingerprint, and magnifying glass motif. Existing page links continue to use the same shared asset.
- Shared site header: added a visible Casefile home link and Firebase account state/actions to the landing page, transcript workspace, and sample pegboard. Signed-out visitors see a sign-in link; signed-in visitors see their email and a sign-out button. `node --test` passed all 30 tests.
- Logo serving fix: added `casefile-icon.svg` to the local development server's static-file allowlist with the SVG MIME type. Verified HTTP 200 and `image/svg+xml` on the updated server; the already-running server needs a restart to load this allowlist change. `node --test` passed all 30 tests.
- Workspace account UI cleanup: removed the duplicate email/password account panel from the transcript page. Sign-in and account status remain in the shared header; credential entry stays on `login.html`.
- Home navigation cleanup: removed the redundant “Back to home” text link from the transcript page because the header logo now links to home; kept the sample pegboard link.
- Optional JSON display: made the Extraction JSON area a native, keyboard-accessible disclosure that starts collapsed. The transcript form and copy action continue to use the same JSON output element inside it.
- New Casefile logo: updated the shared favicon symbol to the supplied board, question marks, and red pins design, and updated the visible header branding to pair it with the CASEFILE wordmark and “UNCOVER THE TRUTH” tagline.
- Separate favicon reference: preserved the board-and-pins CASEFILE mark in the page header and added a distinct favicon asset matching the supplied question mark, fingerprint, and magnifying glass image. Linked it from all four pages and added its route to the local development server.
- User-provided PNG assets: found the two images in the project-root `images/` directory. Created tightly cropped public copies under `public/images/`, used the question-mark/fingerprint crop as the favicon, and added both PNG routes to the local server. Kept the source images untouched.
- Main logo clarification: switched the visible home-linked header mark to the full, cropped CASEFILE logo artwork from `Gemini_Generated_Image_k3tyajk3tyajk3ty.png`; retained `Gemini_Generated_Image_48dxne48dxne48dx.png` as the source for the separate favicon crop.
- Pegboard legend cleanup: removed the case/person/event and uncertainty legend below both board views and deleted its unused CSS.
- Rope connector styling: gave pegboard relationship lines a dark outline, thicker red cord body, and small highlight flecks to suggest twisted rope. Uncertain connectors retain their dashed amber treatment.
