# True Crime Transcript Pegboard

A web app that turns a true-crime podcast transcript into a source-linked draft extraction and non-editable case board. The current board shows case, people, and event cards with labeled relationships. Selecting an item to inspect its supporting excerpt is planned work and is not implemented yet.

## First-version scope

- Paste and submit transcript text.
- Receive structured extraction JSON containing case entities, relationships, and supporting excerpts.
- Render the result as a fixed-layout board with labeled connections.
- Show clear loading, empty-input, and error states.

Evidence inspection (selecting a card or relationship to view its source excerpt) remains planned work and is not part of the current implementation.

Firebase Authentication is required in the first version. Audio transcription, saved investigations, sharing, and editing or dragging the board are out of scope; authentication does not add investigation persistence.

## How it works (free plan)

Everything runs on Firebase's no-cost **Spark** plan; there is no server to deploy.

| Piece | What it does |
|---|---|
| Firebase Hosting | Serves the static pages in `public/`. |
| Firebase Authentication | Email/password accounts; the page asks users to sign in before extracting. |
| Gemini via Firebase AI Logic | The page calls `gemini-3.5-flash-lite` through Firebase, which keeps the Gemini API key. App Check (reCAPTCHA Enterprise) limits access to this site. |
| Ollama (optional) | A model running on the user's own computer. No internet, quotas, or keys; a good backup for demos. |

There are no Cloud Functions: they need the paid Blaze plan. An earlier server-side version with Gemini and Hugging Face endpoints is in the git history (folder `functions/`, in the commit before `removing functions folder`) if the project ever moves to Blaze.

## One-time Firebase setup

In the [Firebase Console](https://console.firebase.google.com/) for the project:

1. **Authentication → Sign-in method:** enable **Email/Password**.
2. **AI Logic:** get started with the **Gemini Developer API** (no billing needed).
3. **App Check:** register the web app with the **reCAPTCHA Enterprise** provider. The public site key is already in `public/firebase-config.json`; in Google Cloud, add the hosting domains (`<project-id>.web.app` and `<project-id>.firebaseapp.com`) to that key's allowed domains.

## Run locally

1. Start the local web server: `npm.cmd run dev` (Windows) or `npm run dev`, then open `http://localhost:4173/app.html`.
2. **Gemini:** the first time, open the browser console (F12). Firebase prints an **App Check debug token**. Register it in Firebase Console → App Check → Apps → *Manage debug tokens*. Keep it private. After that, Gemini works from localhost.
3. (Optional) To use Hugging Face locally, select it in the provider menu, paste a Hugging Face token with Inference Providers permission into the password field, then choose **Refresh models**. The token is kept only in the open page's memory, sent to the local development server, and cleared when you switch providers or refresh. It is not written to project files or browser storage. Hugging Face appears only on the local development server, not on the Spark hosted site. Usage may cost money; check Hugging Face billing first.
4. Sign in (or create an account) with **Sign in** at the top of the page. Local runs use the real Firebase Authentication.
5. Choose a provider and model, paste a transcript, and select **Extract information**. The validated JSON and the read-only pegboard appear on the page.

**Ollama:** install [Ollama](https://ollama.com/download), start it, and download a model, for example `ollama pull llama3.2`. From `localhost`, Ollama accepts requests by default. To use Ollama from the hosted site, each visitor runs Ollama on their own computer and sets `OLLAMA_ORIGINS` to the site's exact origin (shown in the page), then restarts Ollama ([Ollama FAQ](https://github.com/ollama/ollama/blob/main/docs/faq.mdx#how-do-i-allow-additional-web-origins-to-access-ollama)). Grant local-network access if the browser asks. Do not expose Ollama on a public network.

To view the fictional sample as a pegboard without any AI provider, open `http://localhost:4173/board.html` (or `board.html` on the hosted site), or follow **Explore the fictional sample pegboard** from the home page. It needs a web server; opening the file directly from disk does not work.

### Firebase emulators (optional)

To test sign-in with throwaway emulator accounts instead of real ones, run `npx.cmd firebase-tools@latest emulators:start --only hosting,auth` and open `http://127.0.0.1:5000/app.html`. Pages served from the Hosting emulator (port 5000) use the Auth emulator (port 9099); Gemini still calls the real Firebase AI Logic. Manual checks are described in [`docs/firebase-auth-emulator-smoke-test.md`](docs/firebase-auth-emulator-smoke-test.md).

## Deploy

```powershell
npx.cmd firebase-tools@latest deploy --only hosting
```

This publishes `public/` to `https://<project-id>.web.app`. After deploying, hard-refresh the page (Ctrl+F5) so the browser does not keep old files.

## Limits and trade-offs of the free setup

- **Gemini free tier:** requests per minute and per day are limited per project (daily limits reset at midnight Pacific time). When a limit is hit, or Gemini is overloaded, the page says so; wait and retry, or switch to Ollama.
- **Sign-in is checked in the page, not on a server.** Without Cloud Functions, nothing server-side verifies the Firebase ID token before Gemini is called; App Check is what stops other sites and scripts from using the project's Gemini access. This is a deliberate trade-off for the free plan (Session 5 of the plan assumed a server).
- **Hugging Face** is offered only while using `npm.cmd run dev`. Enter its token in the local provider field; the local development server sends it to Hugging Face without saving it. It is not offered on Firebase Hosting because the Spark plan has no server-side proxy for the token.
- Transcript text is sent to Google (Gemini) or stays on the user's computer (Ollama).

## Run the tests

**Unit tests** need only Node.js. From the project root:

```powershell
node --test
```

(`npm.cmd test` does the same.) They cover extraction validation (including lenient excerpt matching), the prompt, board data, Gemini replies and error messages, the Ollama request, the local dev server, and a few project rules (no API keys in browser code, Firebase started once). Last verified on 2026-12-03: all tests passed.

Browser behaviour (sign-in, extraction, the board) is not covered automatically; after changes, try one extraction in the browser, and after deploying, one on the hosted site.

To run the unit tests with the Hosting and Auth emulators active: `npx.cmd firebase-tools@latest emulators:exec --only hosting,auth "node --test"`.

## Project structure

```
public/                 Everything the site serves (Firebase Hosting root)
  index.html            Landing page
  login.html            Sign in / sign up page
  app.html, app.js      Workspace: transcript form, results
  board.html, board.js  Board page: your latest board, or the fictional sample
  session-store.js      Keeps the latest board and a transcript draft in the tab
  board-data.js         Cleans extraction data before drawing the board
  sample-extraction.json  Fictional sample (also used by the tests)
  extraction-prompt.js  The instructions sent to the model + transcript limit
  extraction-format.js  Compact answer format (JSON Schema) and its expansion
  transcript-segments.js  Numbers sentences; finds the podcast's speakers
  validation.js         Checks model output against the data contract
  ollama-provider.js    Ollama on the user's computer
  huggingface-local-provider.js  Hugging Face through the local dev-server proxy only
  gemini-provider.js    Gemini through Firebase AI Logic
  gemini-response.js    Reads Gemini replies; friendly error messages
  firebase-app.js       Starts Firebase + App Check (once)
  firebase-auth.js      Sign-in form and the header's account status
  auth-routing.js       Where login.html sends you after signing in
  environment.js        localhost / emulator detection
  page-turn.js          Page turns between pages (with style.css)
  firebase-config.json  Public Firebase web settings (not secret)
  style.css             Case-file design (noir cork board, rope connections)
  images/               Logo and favicon
  fonts/                Typewriter and marker fonts (licences inside)
tests/                  Unit tests (node --test)
docs/                   Data contract and emulator notes
plan/                   Course session plans and progress notes
dev-server.js           Local server for npm run dev
```

Every JavaScript file is an ES module and imports what it uses; there is no build step.

### Adding another model provider

Create a module that exports an object with `id`, `label`, `connectionHelp`, `listModels()`, and `generate({ model, system, prompt, schema })` returning `{ text, usage }` (`system` is the fixed instruction text, `prompt` the transcript message), like [`ollama-provider.js`](public/ollama-provider.js), and add it to `providers` in [`app.js`](public/app.js). Never put a provider's secret API key in browser code.

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Whenever tests are created or modified, run the relevant tests before completing the task. Run the full suite when a change affects the suite broadly, and report the command and result. If tests cannot run, explain the blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
