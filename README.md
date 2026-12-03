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
3. Sign in (or create an account) in the Account panel. Local runs use the real Firebase Authentication.
4. Choose a provider and model, paste a transcript, and select **Extract information**. The validated JSON and the read-only pegboard appear on the page.

**Ollama:** install [Ollama](https://ollama.com/download), start it, and download a model, for example `ollama pull llama3.2`. From `localhost`, Ollama accepts requests by default. To use Ollama from the hosted site, each visitor runs Ollama on their own computer and sets `OLLAMA_ORIGINS` to the site's exact origin (shown in the page), then restarts Ollama ([Ollama FAQ](https://github.com/ollama/ollama/blob/main/docs/faq.mdx#how-do-i-allow-additional-web-origins-to-access-ollama)). Grant local-network access if the browser asks. Do not expose Ollama on a public network.

To view the fictional fixture as a pegboard without any AI provider, open `board.html`, or follow **Explore the fictional sample pegboard** from the home page.

### Firebase emulators (optional)

To test sign-in with throwaway emulator accounts instead of real ones, run `npx.cmd firebase-tools@latest emulators:start --only hosting,auth` and open `http://127.0.0.1:5000/app.html`. Pages served from the Hosting emulator (port 5000) use the Auth emulator (port 9099); Gemini still calls the real Firebase AI Logic. Manual checks are described in [`tests/firebase-auth-emulator-smoke-test.md`](tests/firebase-auth-emulator-smoke-test.md).

## Deploy

```powershell
npx.cmd firebase-tools@latest deploy --only hosting
```

This publishes `public/` to `https://<project-id>.web.app`. After deploying, hard-refresh the page (Ctrl+F5) so the browser does not keep old files.

## Limits and trade-offs of the free setup

- **Gemini free tier:** requests per minute and per day are limited per project (daily limits reset at midnight Pacific time). When a limit is hit, or Gemini is overloaded, the page says so; wait and retry, or switch to Ollama.
- **Sign-in is checked in the page, not on a server.** Without Cloud Functions, nothing server-side verifies the Firebase ID token before Gemini is called; App Check is what stops other sites and scripts from using the project's Gemini access. This is a deliberate trade-off for the free plan (Session 5 of the plan assumed a server).
- **Hugging Face** needs either a server to hold the token (Blaze) or users pasting their own token; it is not offered in the page for now. Free Hugging Face accounts get only a small monthly inference credit.
- Transcript text is sent to Google (Gemini) or stays on the user's computer (Ollama).

## Run the tests

The project uses Node.js's built-in test runner; no packages are needed. From the project root:

```powershell
node --test
```

The equivalent package command is `npm.cmd test`. The suite covers auth routing and the landing page, Gemini error messages, the Ollama request, board data, extraction validation (including lenient excerpt matching), and the local dev server. Last verified on 2026-12-03: all tests passed with `node --test`.

To run it while the Hosting and Auth emulators are active:

```powershell
npx.cmd firebase-tools@latest emulators:exec --only hosting,auth "node --test"
```

### Adding another model provider

Provider adapters share `listModels()` and `generate()`; [`app.js`](public/app.js) handles the transcript form and validates output before display. Ollama is registered in [`providers.js`](public/providers.js); Gemini in [`firebase-ai-provider.js`](public/firebase-ai-provider.js). Never put a provider's secret API key in browser code.

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Whenever tests are created or modified, run the relevant tests before completing the task. Run the full suite when a change affects the suite broadly, and report the command and result. If tests cannot run, explain the blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
