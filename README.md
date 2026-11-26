# True Crime Transcript Pegboard

A web app that turns a true-crime podcast transcript into a source-linked case board. Paste a transcript, receive a validated draft extraction, and view its people, events, and relationships on a non-editable pegboard. Evidence inspection is planned for a later session.

## First-version scope

- Paste and submit transcript text.
- Receive structured extraction JSON containing case entities, relationships, and supporting excerpts.
- Render the result as a fixed-layout board with labeled connections.
- Select a board item to inspect its source excerpt.
- Show clear loading, empty-input, and error states.

Firebase Authentication is required in the first version. Audio transcription, saved investigations, sharing, and editing or dragging the board are out of scope; authentication does not add investigation persistence.

## Local development

The app supports local [Ollama](https://ollama.com/download) and Gemini through Firebase AI Logic. Firebase AI Logic lets the web app call Gemini without a separate Node API server or a Gemini key in browser code; Firebase App Check protects those calls. The provider adapter interface keeps both providers in the same model and extraction flow.

For Ollama, install and start it, then download a model in PowerShell, for example: `ollama pull llama3.2`. If the browser cannot connect from `http://localhost:4173`, configure Ollama's `OLLAMA_ORIGINS` setting to allow the page origin.

To run the app, start its local web server with `npm.cmd run dev` and open `http://localhost:4173`. The home page links to the sign-in-protected workspace at `/app.html`; choose a provider and model, paste a transcript, and select **Extract information**. The validated JSON and corresponding read-only pegboard appear on the page. Firebase Hosting serves files from `public/`.

### Firebase Authentication

The account panel uses the Firebase web app settings in `public/firebase-config.json`. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** for the project. The app supports account creation, sign-in, password reset, and sign-out. The browser checks that a user is signed in before starting a transcript submission.

To use the Firebase Authentication emulator on localhost, start it on port 9099 and open `http://localhost:4173/app.html?authEmulator=1`. Without that query parameter, local sign-in uses the configured Firebase project.

### Firebase Hosting

The Hosting emulator is configured on port 5000. Start Hosting and Auth together with `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`; open `http://127.0.0.1:5000` for the landing page. Firebase CLI commands in this project should use `npx.cmd firebase-tools@latest` so the CLI version is available without a global install. The main workspace is `/app.html`; it is a separate static page, so no SPA fallback rewrite is configured.

Plan 05 also requires an extraction API that verifies Firebase ID tokens with Firebase Admin. That protected server endpoint is not implemented yet: current AI adapters call Ollama or Firebase AI Logic from the browser, so the sign-in check in the page is not server-side access control. Do not treat this browser-only gate as production authorization.

### Gemini through Firebase AI Logic

1. In Firebase Console, enable **AI Logic** for the project and configure App Check for its registered web app.
2. Keep `public/firebase-config.json` alongside the app. It contains Firebase web app configuration, including the public reCAPTCHA Enterprise site key registered for App Check; it does not contain a Gemini API key. Add the deployed Hosting domain to that key's allowed domains.
3. For localhost development, start the app with `npm.cmd run dev`. Firebase App Check debug mode prints a debug token in the browser console. Register it under **Firebase Console → Security → App Check → Apps → Manage debug tokens**, then refresh the page. Keep debug tokens private and out of source control.
4. Select **Gemini (Firebase AI Logic)** and a supported model from the menus, paste a transcript, and submit. Gemini output goes through the same transcript validation as Ollama before it is displayed.

The current Gemini model choices are listed in `firebase-ai-provider.js`; check Firebase's [supported models](https://firebase.google.com/docs/ai-logic/models) before changing them. App Check is required to protect direct client-side AI calls. For production, use a registered reCAPTCHA Enterprise provider; do not ship the local debug setup.

To view the fictional fixture as a pegboard without starting Ollama, open `board.html` in your browser, or follow **Explore the fictional sample pegboard** from the home page. Both boards are fixed and read-only; scroll horizontally on narrow screens to inspect all three columns.

## Run the tests

The project uses Node.js's built-in test runner; no test framework or package installation is needed. From the project root, run the full suite:

```powershell
node --test
```

This runs the auth-routing and landing page checks, board-data tests, and extraction validation tests. It covers protected app redirects, safe post-login destinations, board relationship endpoints, duplicate IDs, verbatim evidence excerpts, timestamp order, and empty/partial board data. The equivalent package command is `npm.cmd test`. Run the full suite after changes to application behavior and report the command and result. Last verified on 2026-11-26: all 14 tests passed with `node --test` and again inside the Hosting/Auth emulator run below.

To run the same suite while the Firebase Hosting and Auth emulators are active, use:

```powershell
npx.cmd firebase-tools@latest emulators:exec --only hosting,auth "node --test"
```

The Firebase CLI version check is `npx.cmd firebase-tools@latest --version`. To leave the emulators running for manual checks instead, run `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`, visit `http://127.0.0.1:5000`, and open the workspace at `http://127.0.0.1:5000/app.html?authEmulator=1`. The dev server alternative is `npm.cmd run dev`, with the workspace at `http://localhost:4173/app.html?authEmulator=1`. Manual auth checks are described in [`tests/firebase-auth-emulator-smoke-test.md`](tests/firebase-auth-emulator-smoke-test.md).

The page calls Ollama at `http://localhost:11434` directly or calls Gemini through Firebase AI Logic. It checks returned JSON in the browser, including unique IDs, valid relationship endpoints, and verbatim transcript excerpts. With Ollama, transcript text stays on your computer, subject to Ollama and your selected local model. With Gemini, transcript text is sent to Google's Gemini service through Firebase AI Logic.

### Adding another model provider

The **AI provider** menu is populated from the adapters registered in [`providers.js`](providers.js). Each adapter implements `listModels()` and `generate({ model, prompt })`; [`app.js`](app.js) handles the transcript form and validates output the same way for every adapter. Ollama is the only adapter configured now. To add an external API, implement an adapter that calls a server endpoint; keep its API key on that server rather than in browser JavaScript. This provider interface is the compatibility seam, but external API calls are not available until that endpoint and adapter are added.

This browser-only setup depends on Ollama being installed and running for transcript extraction. The sample pegboard works without Ollama. Evidence inspection remains tracked in [`plan/README.md`](plan/README.md).

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Whenever tests are created or modified, run the relevant tests before completing the task. Run the full suite when a change affects the suite broadly, and report the command and result. If tests cannot run, explain the blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
