# Cloud Functions (not deployed — needs the paid Blaze plan)

This folder holds server-side Gemini and Hugging Face extraction endpoints
(options A/C). Cloud Functions and Secret Manager require Firebase's
pay-as-you-go **Blaze** plan, so the project does not deploy them: Gemini runs
through Firebase AI Logic in the page instead (free Spark plan), and Ollama
runs locally.

The code and its tests (`node --test` from the project root) are kept so the
Hugging Face option can be revived if the project moves to Blaze. To do that:

1. Add `"functions": { "source": "functions" }` back to `firebase.json`
   (and `"functions": { "port": 5001 }` under `emulators`).
2. Set the `GEMINI_API_KEY` / `HF_TOKEN` secrets and deploy the functions.
3. Register a browser adapter that calls these callables (see git history for
   the previous `public/firebase-ai-provider.js`).
