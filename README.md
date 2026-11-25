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

During development, this version uses [Ollama](https://ollama.com/download), which runs a model on your computer. The provider adapter interface is designed to support external AI APIs too. Remote providers must be called through a server endpoint that keeps API credentials out of browser code; that endpoint is not implemented yet.

1. Install and start Ollama.
2. In PowerShell, download a model, for example: `ollama pull llama3.2`.
3. If opening `Index.html` directly causes a browser connection error, allow file pages in Ollama: quit Ollama from the taskbar, add the Windows user environment variable `OLLAMA_ORIGINS` with value `*`, then start Ollama again. Ollama documents this setting for allowing additional browser origins; a file opened from disk has the opaque `null` origin, which cannot be allowlisted by name. Remove this setting after local experimentation if you do not need it.
4. Open `Index.html` in your browser, choose the downloaded model, paste a transcript, and select **Extract information**. The validated JSON and corresponding read-only pegboard appear on the page. Use **Refresh models** after downloading a model if the page was already open.

To view the fictional fixture as a pegboard without starting Ollama, open `board.html` in your browser, or follow **Open the fictional sample pegboard** from `Index.html`. Both boards are fixed and read-only; scroll horizontally on narrow screens to inspect all three columns.

## Run the tests

The extraction contract checks use Node.js's built-in test runner; no test framework or package installation is needed. From the project folder, run:

```powershell
node --test
```

This runs the extraction contract tests and board data preparation tests, including duplicate IDs, relationship endpoints, verbatim evidence excerpts, timestamp order, and empty/partial board data. Add focused automated tests for new browser-independent logic in future sessions and run this suite before marking a session complete. The equivalent package script is `npm.cmd test`; PowerShell may block `npm test` when its script execution policy prevents running the `npm.ps1` wrapper.

The page calls Ollama at `http://localhost:11434` directly. It checks the returned JSON in the browser, including unique IDs, valid relationship endpoints, and verbatim transcript excerpts. With Ollama, transcript text stays on your computer, subject to Ollama and your selected local model. No API secret is used.

### Adding another model provider

The **AI provider** menu is populated from the adapters registered in [`providers.js`](providers.js). Each adapter implements `listModels()` and `generate({ model, prompt })`; [`app.js`](app.js) handles the transcript form and validates output the same way for every adapter. Ollama is the only adapter configured now. To add an external API, implement an adapter that calls a server endpoint; keep its API key on that server rather than in browser JavaScript. This provider interface is the compatibility seam, but external API calls are not available until that endpoint and adapter are added.

This browser-only setup depends on Ollama being installed and running for transcript extraction. The sample pegboard works without Ollama. Authentication and evidence inspection remain later sessions in [`plan/README.md`](plan/README.md).

## Product guardrails

- Treat extracted details as claims from the transcript, not verified facts.
- Link entities and relationships to supporting transcript passages where possible.
- Use neutral language and do not imply guilt.
- Treat extraction as a draft; preserve uncertainty and do not invent missing information.

## Project workflow rule

- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
