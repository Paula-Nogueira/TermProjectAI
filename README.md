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

To run the app, start its local web server with `npm.cmd run dev` and open `http://localhost:4173`. Choose a provider and model, paste a transcript, and select **Extract information**. The validated JSON and corresponding read-only pegboard appear on the page.

### Firebase Authentication

The account panel uses the Firebase web app settings in `firebase-config.json`. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** for the project. The app supports account creation, sign-in, password reset, and sign-out. The browser checks that a user is signed in before starting a transcript submission.

To use the Firebase Authentication emulator on localhost, start it on port 9099 and open `http://localhost:4173/?authEmulator=1`. Without that query parameter, local sign-in uses the configured Firebase project.

Plan 05 also requires an extraction API that verifies Firebase ID tokens with Firebase Admin. That protected server endpoint is not implemented yet: current AI adapters call Ollama or Firebase AI Logic from the browser, so the sign-in check in the page is not server-side access control. Do not treat this browser-only gate as production authorization.

### Gemini through Firebase AI Logic

1. In Firebase Console, enable **AI Logic** for the project and configure App Check for its registered web app.
2. Keep `firebase-config.json` alongside the app. It contains Firebase web app configuration, not a Gemini API key. For production hosting, set `recaptchaSiteKey` to the reCAPTCHA Enterprise site key registered for the app.
3. For localhost development, start the app with `npm.cmd run dev`. Firebase App Check debug mode prints a debug token in the browser console. Register it under **Firebase Console → Security → App Check → Apps → Manage debug tokens**, then refresh the page. Keep debug tokens private and out of source control.
4. Select **Gemini (Firebase AI Logic)** and a supported model from the menus, paste a transcript, and submit. Gemini output goes through the same transcript validation as Ollama before it is displayed.

The current Gemini model choices are listed in `firebase-ai-provider.js`; check Firebase's [supported models](https://firebase.google.com/docs/ai-logic/models) before changing them. App Check is required to protect direct client-side AI calls. For production, use a registered reCAPTCHA Enterprise provider; do not ship the local debug setup.

To view the fictional fixture as a pegboard without starting Ollama, open `board.html` in your browser, or follow **Open the fictional sample pegboard** from `Index.html`. Both boards are fixed and read-only; scroll horizontally on narrow screens to inspect all three columns.

## Run the tests

The extraction contract checks use Node.js's built-in test runner; no test framework or package installation is needed. From the project folder, run:

```powershell
node --test
```

This runs the extraction contract tests and board data preparation tests, including duplicate IDs, relationship endpoints, verbatim evidence excerpts, timestamp order, and empty/partial board data. Add focused automated tests for new browser-independent logic in future sessions and run this suite before marking a session complete. The equivalent package script is `npm.cmd test`; PowerShell may block `npm test` when its script execution policy prevents running the `npm.ps1` wrapper.

The page calls Ollama at `http://localhost:11434` directly or calls Gemini through Firebase AI Logic. It checks returned JSON in the browser, including unique IDs, valid relationship endpoints, and verbatim transcript excerpts. With Ollama, transcript text stays on your computer, subject to Ollama and your selected local model. With Gemini, transcript text is sent to Google's Gemini service through Firebase AI Logic.

### Adding another model provider

The **AI provider** menu is populated from the adapters registered in [`providers.js`](providers.js). Each adapter implements `listModels()` and `generate({ model, prompt })`; [`app.js`](app.js) handles the transcript form and validates output the same way for every adapter. Ollama is the only adapter configured now. To add an external API, implement an adapter that calls a server endpoint; keep its API key on that server rather than in browser JavaScript. This provider interface is the compatibility seam, but external API calls are not available until that endpoint and adapter are added.

This browser-only setup depends on Ollama being installed and running for transcript extraction. The sample pegboard works without Ollama. Authentication and evidence inspection remain later sessions in [`plan/README.md`](plan/README.md).

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Whenever tests are created or modified, run the relevant tests before completing the task. Run the full suite when a change affects the suite broadly, and report the command and result. If tests cannot run, explain the blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
