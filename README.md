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

The app offers local [Ollama](https://ollama.com/download), Gemini, and Hugging Face Inference Providers. Cloud provider requests go through authenticated Firebase callable functions; provider credentials are stored as server-side secrets. Ollama is a local development option that calls the user's own Ollama service directly.

For Ollama, install and start it, then download a model in PowerShell, for example: `ollama pull llama3.2`. Ollama can also be selected from the Firebase-hosted site: each visitor must run Ollama on their own computer. Set `OLLAMA_ORIGINS` on that computer to allow the exact site origin shown in the provider help (for example, the project's `https://<project-id>.web.app` origin), then restart Ollama. Grant local-network access if the browser prompts. Do not expose Ollama on a public network; only allow the hosted app's origin. See the official [Ollama FAQ](https://github.com/ollama/ollama/blob/main/docs/faq.mdx#how-do-i-allow-additional-web-origins-to-access-ollama) for origin configuration.

To run the app, start its local web server with `npm.cmd run dev` and open `http://localhost:4173`. The workspace at `/app.html` can be opened before signing in so provider model lists can load; sign in from the account panel before submitting a transcript. Choose a provider and model, paste a transcript, and select **Extract information**. The validated JSON and corresponding read-only pegboard appear on the page. Firebase Hosting serves files from `public/`.

### Firebase Authentication

The account panel uses the Firebase web app settings in `public/firebase-config.json`. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** for the project. The app supports account creation, sign-in, password reset, and sign-out. The browser checks that a user is signed in before starting a transcript submission.

The static HTML, JavaScript, sample board, and fixture are public. Authentication is enforced on cloud extraction and Hugging Face model-list requests, not on downloading those static files or listing Gemini models. Gemini model listing still requires App Check. Local Ollama calls also run directly from the browser to the user's own machine.

To use the Firebase Authentication and Functions emulators on localhost, start them together with Hosting as described below, then open `http://127.0.0.1:5000/app.html`. Local pages served from `localhost` or `127.0.0.1` connect to the Auth and Functions emulators automatically; deployed pages use the configured Firebase project.

Before testing signed-in provider calls against the Functions emulator, copy `functions/.secret.local.example` to `functions/.secret.local` and enter local provider tokens. This local secrets file is git-ignored.

### Firebase Hosting

The Hosting, Auth, and Functions emulators use ports 5000, 9099, and 5001. Start them with `npx.cmd firebase-tools@latest emulators:start --only hosting,auth,functions`; open `http://127.0.0.1:5000` for the landing page. Firebase CLI commands in this project should use `npx.cmd firebase-tools@latest` so the CLI version is available without a global install. The main workspace is `/app.html`; it is a separate static page, so no SPA fallback rewrite is configured.

The Gemini extraction and Hugging Face callable functions rely on Firebase's callable protocol to verify Firebase Auth ID tokens and populate the authenticated user context; those handlers reject requests without that context. The Gemini model-list callable is available without sign-in so the model menu can load before authentication. App Check is enforced in deployed functions and skipped by local emulators. Do not treat client-side redirects as protection for static files. See [Server-side authorization and provider secrets](#server-side-authorization-and-provider-secrets) for configuration and deployment.

### Configure cloud extraction providers

1. Use a Firebase project on the Blaze plan to deploy Cloud Functions. Configure a budget alert and review Cloud Functions and model-provider pricing before production use.
2. Create a Google Gemini API key and store it in Firebase Secret Manager with `npx.cmd firebase-tools@latest functions:secrets:set GEMINI_API_KEY`. Create a fine-grained Hugging Face token with inference-provider access and store it with `npx.cmd firebase-tools@latest functions:secrets:set HF_TOKEN`. Do not put either secret in the browser config or source control.
3. Configure App Check for the registered web app. `public/firebase-config.json` contains the public reCAPTCHA Enterprise site key; add the deployed Hosting domain to that key's allowed domains. For local emulator checks, the debug token is printed in the browser console. Register it under Firebase Console > Security > App Check > Apps > Manage debug tokens and keep it private.
4. Install function dependencies with `npm.cmd install --prefix functions`, then deploy the Functions with `npx.cmd firebase-tools@latest deploy --only functions`. Select Gemini or Hugging Face in the provider menu. Hugging Face model choices are loaded from its authenticated model-list endpoint; availability, limits, and pricing vary by model/provider.

The Gemini model allowlist is in `functions/src/extraction.js`. The Hugging Face token is used only by the server to list models and run inference. Both functions validate model output against the transcript evidence rules before returning it to the browser.

To view the fictional fixture as a pegboard without starting Ollama, open `board.html` in your browser, or follow **Explore the fictional sample pegboard** from the home page. Both boards are fixed and read-only; scroll horizontally on narrow screens to inspect all three columns.

## Run the tests

The project uses Node.js's built-in test runner; no test framework or package installation is needed. From the project root, run the full suite:

```powershell
node --test
```

This runs the auth-routing and landing page checks, board-data tests, extraction validation, and server-side extraction handler tests. It covers unauthenticated request rejection, supported model checks, provider failures, safe post-login destinations, board relationship endpoints, duplicate IDs, verbatim evidence excerpts, timestamp order, and empty/partial board data. The equivalent package command is `npm.cmd test`. Last verified on 2026-12-02: all 28 tests passed with `node --test`.

To run the same suite while the Firebase Hosting, Auth, and Functions emulators are active, use:

```powershell
npx.cmd firebase-tools@latest emulators:exec --only hosting,auth,functions "node --test"
```

The Firebase CLI version check is `npx.cmd firebase-tools@latest --version`. To leave the emulators running for manual checks instead, run `npx.cmd firebase-tools@latest emulators:start --only hosting,auth,functions`, visit `http://127.0.0.1:5000`, and open the workspace at `http://127.0.0.1:5000/app.html`. Manual auth checks are described in [`tests/firebase-auth-emulator-smoke-test.md`](tests/firebase-auth-emulator-smoke-test.md).

Cloud model requests go through Firebase Functions, which validate the signed-in user and App Check before sending transcript text to Gemini or Hugging Face. With Ollama, transcript text goes directly from the browser to the user's local Ollama service. With Gemini, transcript text is sent to Google's Gemini API; with Hugging Face, it is sent to Hugging Face's router and the selected inference provider.

### Adding another model provider

The provider adapters share `listModels()` and `generate()`; [`app.js`](public/app.js) handles the transcript form and validates output again for display. Ollama is registered in [`providers.js`](public/providers.js); Gemini and Hugging Face are registered by [`firebase-ai-provider.js`](public/firebase-ai-provider.js). Hugging Face uses the OpenAI-compatible chat completions and model-listing endpoints; availability, routing, limits, and pricing depend on the selected model/provider. Its access token stays on the server. See [Hugging Face Inference Providers](https://huggingface.co/docs/inference-providers/index) for current details.

### Server-side authorization and provider secrets

Firebase callable functions automatically validate the Firebase Auth ID token and attach the verified user context. The extraction handlers reject a missing user context, cap transcript size, allow only configured Gemini models or currently listed Hugging Face models, and validate evidence in the response. Deployed callables enforce App Check; local emulators skip it so local tests do not require a registered debug token. Gemini model listing does not require authentication and keeps the provider API key server-side. Provider tokens are bound only to the functions that need them. The current endpoint limits maximum instances, but does not implement per-user request quotas; add durable rate limiting before exposing it broadly.

Local Ollama extraction requires Ollama to be installed and running. Gemini and Hugging Face extraction require the Functions deployment and corresponding secrets. The sample pegboard works without any provider. Evidence inspection remains tracked in [`plan/README.md`](plan/README.md).

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Whenever tests are created or modified, run the relevant tests before completing the task. Run the full suite when a change affects the suite broadly, and report the command and result. If tests cannot run, explain the blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
