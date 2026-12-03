// Load the existing browser scripts in dependency order, then initialize the
// optional Firebase module before the extraction UI reads provider choices.
import "./providers.js";
import "./validation.js";
import "./board-data.js";
import "./board.js";
await import("./firebase-auth.js").catch((error) => {
  window.FirebaseAuth = { error };
});

try {
  await import("./firebase-ai-provider.js");
} catch (error) {
  // A Firebase SDK/configuration problem should not prevent Ollama from working.
  window.ExtractionProviders.gemini = {
    id: "gemini",
    label: "Gemini (Firebase Functions)",
    connectionHelp: "Could not initialize the Firebase extraction client. Check the browser console and Firebase setup.",
    async listModels() { throw new Error(error.message || "Firebase Functions could not be initialized."); },
    async generate() { throw new Error(error.message || "Firebase Functions could not be initialized."); },
  };
}

await import("./app.js");
