# True Crime Transcript Pegboard

A web app that turns a true-crime podcast transcript into a source-linked draft extraction and non-editable case board. The current board shows case, people, and event cards with labeled relationships. Selecting an item to inspect its supporting excerpt is planned work and is not implemented yet.

## First-version scope

- Paste and submit transcript text.
- Receive structured extraction JSON containing case entities, relationships, and supporting excerpts.
- Render the result as a fixed-layout board with labeled connections.
- Show clear loading, empty-input, and error states.

Evidence inspection (selecting a card or relationship to view its source excerpt) remains planned work and is not part of the current implementation.

Firebase Authentication is required in the first version. Audio transcription, saved investigations, sharing, and editing or dragging the board are out of scope; authentication does not add investigation persistence.

## Local development

The app offers local [Ollama](https://ollama.com/download) and Gemini through Firebase AI Logic. Gemini calls use the Gemini Developer API and `gemini-3.5-flash-lite`; no Gemini API key or Cloud Functions deployment is needed for this provider. Ollama calls the user's own local service directly. The Hugging Face Cloud Functions backend remains in the repository but is not exposed as a provider in this Spark configuration.

For Ollama, install and start it, then download a model in PowerShell, for example: `ollama pull llama3.2`. Ollama can also be selected from the Firebase-hosted site: each visitor must run Ollama on their own computer. Set `OLLAMA_ORIGINS` on that computer to allow the exact site origin shown in the provider help (for example, the project's `https://<project-id>.web.app` origin), then restart Ollama. Grant local-network access if the browser prompts. Do not expose Ollama on a public network; only allow the hosted app's origin. See the official [Ollama FAQ](https://github.com/ollama/ollama/blob/main/docs/faq.mdx#how-do-i-allow-additional-web-origins-to-access-ollama) for origin configuration.

To run the app, start its local web server with `npm.cmd run dev` and open `http://localhost:4173`. The workspace at `/app.html` can be opened before signing in so provider model lists can load; sign in from the account panel before submitting a transcript. Choose a provider and model, paste a transcript, and select **Extract information**. The validated JSON and corresponding read-only pegboard appear on the page. Firebase Hosting serves files from `public/`.

### Firebase Authentication

The account panel uses the Firebase web app settings in `public/firebase-config.json`. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** for the project. The app supports account creation, sign-in, password reset, and sign-out. The browser checks that a user is signed in before starting a transcript submission.

The static HTML, JavaScript, sample board, and fixture are public. The app asks users to sign in before submitting a transcript. Firebase AI Logic model listing is a local fixed choice; Gemini calls are protected by Firebase App Check. Local Ollama calls run directly from the browser to the user's own machine.

To use the Firebase Authentication emulator on localhost, start Hosting and Auth as described below, then open `http://127.0.0.1:5000/app.html`. Local sign-in uses the Auth emulator. Gemini calls still go to the configured Firebase AI Logic project, so they require a registered local App Check debug token and reach the real Gemini service.

### Firebase Hosting

The Hosting and Auth emulators use ports 5000 and 9099. Start them with `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`; open `http://127.0.0.1:5000` for the landing page. Firebase CLI commands in this project should use `npx.cmd firebase-tools@latest` so the CLI version is available without a global install. The main workspace is `/app.html`; it is a separate static page, so no SPA fallback rewrite is configured.

Gemini is called directly through Firebase AI Logic's Gemini Developer API backend. App Check is enforced for AI Logic. On localhost, the app uses the App Check debug provider; register the generated token in Firebase Console > Security > App Check > Apps > Manage debug tokens. Do not commit or share that token.

### Firebase AI Logic setup and deployment

The Firebase project must have Firebase AI Logic configured for the Gemini Developer API. This project already used Firebase AI Logic from the hosted app. The app selects only `gemini-3.5-flash-lite`, calls it through the Firebase AI Logic Web SDK, and does not need a Gemini API key in source or Secret Manager. Deploy the client-side changes with `npx.cmd firebase-tools@latest deploy --only hosting --project paulasproject-582b7`.

`public/firebase-config.json` contains the public reCAPTCHA Enterprise site key. Add the production Hosting domain to that key's allowed domains. For localhost, register the generated App Check debug token in Firebase Console > Security > App Check > Apps > Manage debug tokens; keep the token private.

The Hugging Face Functions backend remains separate and requires Blaze plus its `HF_TOKEN` secret. It is not registered in the provider menu for this Spark setup.

To view the fictional fixture as a pegboard without starting Ollama, open `board.html` in your browser, or follow **Explore the fictional sample pegboard** from the home page. Both boards are fixed and read-only; scroll horizontally on narrow screens to inspect all three columns.

## Run the tests

The project uses Node.js's built-in test runner; no test framework or package installation is needed. From the project root, run the full suite:

```powershell
node --test
```

This runs the auth-routing and landing page checks, board-data tests, extraction validation, server-side extraction handler tests, and checks that Gemini is configured through Firebase AI Logic with `gemini-3.5-flash-lite`. The equivalent package command is `npm.cmd test`.

To run the same suite while the Firebase Hosting and Auth emulators are active, use:

```powershell
npx.cmd firebase-tools@latest emulators:exec --only hosting,auth "node --test"
```

The Firebase CLI version check is `npx.cmd firebase-tools@latest --version`. To leave the emulators running for manual checks instead, run `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`, visit `http://127.0.0.1:5000`, and open the workspace at `http://127.0.0.1:5000/app.html`. Manual auth checks are described in [`tests/firebase-auth-emulator-smoke-test.md`](tests/firebase-auth-emulator-smoke-test.md). AI Logic itself is not emulated; its model request uses the configured Firebase project.

Gemini transcript text is sent from the browser to Firebase AI Logic and Google's Gemini Developer API after the app's sign-in check and App Check verification. With Ollama, transcript text goes directly from the browser to the user's local Ollama service.

### Adding another model provider

The provider adapters share `listModels()` and `generate()`; [`app.js`](public/app.js) handles the transcript form and validates output again for display. Ollama is registered in [`providers.js`](public/providers.js); Gemini is registered by [`firebase-ai-provider.js`](public/firebase-ai-provider.js). The server-side Hugging Face adapter remains in `functions/` but is not enabled in this Spark deployment. Its access token stays server-side if that provider is enabled later.

### Server-side authorization and provider secrets

Local Ollama extraction requires Ollama to be installed and running. Gemini requires Firebase AI Logic setup and App Check, but no Cloud Functions or server-side Gemini key. Enabling Hugging Face still requires Cloud Functions and a server-side token. The sample pegboard works without any provider. Evidence inspection remains tracked in [`plan/README.md`](plan/README.md).

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Whenever tests are created or modified, run the relevant tests before completing the task. Run the full suite when a change affects the suite broadly, and report the command and result. If tests cannot run, explain the blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
