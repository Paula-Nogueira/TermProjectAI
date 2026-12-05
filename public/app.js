import { validateExtraction } from "./validation.js";
import { saveLatestBoard, saveTranscriptDraft, takeTranscriptDraft } from "./session-store.js";
import { ollamaProvider } from "./ollama-provider.js";
import { MAX_TRANSCRIPT_LENGTH, EXTRACTION_INSTRUCTIONS, buildExtractionPrompt } from "./extraction-prompt.js";
import { EXTRACTION_SCHEMA, expandExtraction, describeRemoved } from "./extraction-format.js";
import { segmentTranscript } from "./transcript-segments.js";

// The Firebase modules load from Google's CDN. If that fails (offline, blocked),
// keep the page usable with Ollama and explain what is missing.
const auth = await import("./firebase-auth.js").catch((error) => ({
  async getCurrentUser() { throw error; },
}));
const geminiProvider = await import("./gemini-provider.js")
  .then((module) => module.geminiProvider)
  .catch((error) => ({
    id: "gemini",
    label: "Gemini (Firebase AI Logic)",
    connectionHelp: "Could not initialize Firebase AI Logic. Check the browser console and Firebase setup.",
    async listModels() { throw new Error(error.message || "Firebase AI Logic could not be initialized."); },
    async generate() { throw new Error(error.message || "Firebase AI Logic could not be initialized."); },
  }));
const providers = { gemini: geminiProvider, ollama: ollamaProvider };
// The HF token proxy exists only in `npm run dev`; Firebase Hosting stays on
// Spark and never exposes this provider in the deployed app.
if (["localhost", "127.0.0.1"].includes(location.hostname) && location.port !== "5000") {
  const { huggingFaceLocalProvider } = await import("./huggingface-local-provider.js");
  providers.huggingface = huggingFaceLocalProvider;
}

const form = document.querySelector("#transcript-form");
const transcriptInput = document.querySelector("#transcript");
const providerSelect = document.querySelector("#provider");
const providerHelp = document.querySelector("#provider-help");
const ollamaSetup = document.querySelector("#ollama-setup");
const ollamaOrigin = document.querySelector("#ollama-origin");
const huggingFaceSetup = document.querySelector("#huggingface-setup");
const huggingFaceTokenInput = document.querySelector("#huggingface-token");
const modelSelect = document.querySelector("#model");
const refreshButton = document.querySelector("#refresh-models");
const submitButton = document.querySelector("#submit-button");
const copyButton = document.querySelector("#copy-button");
const status = document.querySelector("#status");
const result = document.querySelector("#result code");
const boardReady = document.querySelector("#board-ready");
const signinNote = document.querySelector("#signin-note");
let provider = null;

function showResult(value) {
  // Treat model output as text so it cannot execute as HTML.
  result.textContent = value;
}

async function loadModels() {
  refreshButton.disabled = true;
  providerSelect.disabled = true;
  modelSelect.disabled = true;
  modelSelect.replaceChildren(new Option("Loading models…", ""));
  status.textContent = `Connecting to ${provider.label}…`;
  try {
    const models = await provider.listModels();
    modelSelect.replaceChildren();
    if (models.length === 0) {
      modelSelect.add(new Option("No models available", ""));
      status.textContent = `${provider.label} is available, but it returned no models.`;
      return;
    }
    for (const model of models) modelSelect.add(new Option(model, model));
    modelSelect.disabled = false;
    status.textContent = `Connected to ${provider.label}. Found ${modelSelect.options.length} model${modelSelect.options.length === 1 ? "" : "s"}.`;
  } catch (error) {
    modelSelect.replaceChildren(new Option("Could not load models", ""));
    status.textContent = error instanceof TypeError
      ? `Could not connect to ${provider.label}. ${provider.connectionHelp || "Check the provider connection and try again."}`
      : error.message;
  } finally {
    refreshButton.disabled = false;
    providerSelect.disabled = false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  boardReady.hidden = true;
  copyButton.disabled = true;
  showResult("No validated extraction is available for the current submission.");
  // Sign-in comes first, whatever else is missing: every extraction needs an
  // account, and the pasted transcript is kept for the way back.
  try {
    const user = await auth.getCurrentUser();
    if (!user) {
      // Keep the pasted transcript for when the user comes back signed in.
      saveTranscriptDraft(transcriptInput.value);
      status.textContent = "Sign in to extract. Taking you to the sign-in page…";
      location.assign("login.html?returnTo=app.html");
      return;
    }
  } catch (error) {
    status.textContent = `Authentication is unavailable. ${error.message || "Check Firebase setup and try again."}`;
    return;
  }

  const transcript = transcriptInput.value.trim();
  if (!transcript) {
    status.textContent = "Paste a transcript before submitting.";
    transcriptInput.focus();
    return;
  }
  if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
    status.textContent = `Transcript is too long. Keep it under ${MAX_TRANSCRIPT_LENGTH.toLocaleString("en")} characters.`;
    return;
  }
  if (!modelSelect.value) {
    status.textContent = "Choose an available model before submitting.";
    return;
  }

  const activeProvider = provider;
  submitButton.disabled = true;
  refreshButton.disabled = true;
  providerSelect.disabled = true;
  copyButton.disabled = true;
  status.textContent = `Extracting with ${modelSelect.value} via ${activeProvider.label}…`;
  showResult("Working…");

  try {
    const { sentences, speakers, numberedTranscript } = segmentTranscript(transcript);
    const { text, usage } = await activeProvider.generate({
      model: modelSelect.value,
      system: EXTRACTION_INSTRUCTIONS,
      prompt: buildExtractionPrompt(numberedTranscript, speakers),
      schema: EXTRACTION_SCHEMA,
    });
    let compact;
    try { compact = JSON.parse(text); }
    catch { throw new Error("The model did not return valid JSON. Try again or choose another model."); }
    const { extraction, removed, errors: formatErrors } = expandExtraction(compact, { sentences, speakers });
    const validationErrors = extraction ? validateExtraction(extraction, transcript) : formatErrors;
    if (validationErrors.length) {
      throw new Error(`The model response did not pass validation: ${validationErrors.slice(0, 3).join("; ")}. Try again or choose another model.`);
    }

    showResult(JSON.stringify(extraction, null, 2));
    const boardSaved = saveLatestBoard(extraction);
    boardReady.hidden = !boardSaved;
    const removedNote = describeRemoved(removed);
    status.textContent = `Extraction complete. The JSON passed validation in this page.${removedNote ? ` ${removedNote}` : ""}${usage ? ` Used ${usage.input.toLocaleString("en")} input and ${usage.output.toLocaleString("en")} output tokens.` : ""}${boardSaved ? "" : " This browser blocks tab storage, so the board page cannot show it; the JSON is below."}`;
    copyButton.disabled = false;
  } catch (error) {
    status.textContent = error instanceof TypeError
      ? `Could not reach ${activeProvider.label}. ${activeProvider.connectionHelp || "Check the provider connection and try again."}`
      : error.message;
    showResult("No validated extraction is available.");
  } finally {
    submitButton.disabled = false;
    refreshButton.disabled = false;
    providerSelect.disabled = false;
  }
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(result.textContent);
    status.textContent = "JSON copied to clipboard.";
  } catch {
    status.textContent = "Clipboard access was unavailable. Select and copy the JSON above.";
  }
});

function selectProvider() {
  provider = providers[providerSelect.value];
  const isOllama = provider?.id === "ollama";
  const isHuggingFace = provider?.id === "huggingface";
  if (isHuggingFace) provider.setToken(huggingFaceTokenInput.value.trim());
  else {
    if (providers.huggingface) providers.huggingface.setToken("");
    huggingFaceTokenInput.value = "";
  }
  providerHelp.textContent = isOllama
    ? "Use the Ollama service running on your own computer."
    : "Transcript text is sent to the selected provider.";
  ollamaSetup.hidden = !isOllama;
  huggingFaceSetup.hidden = !isHuggingFace;
  ollamaOrigin.textContent = window.location.origin;
  loadModels();
}

huggingFaceTokenInput.addEventListener("input", () => {
  if (provider?.id === "huggingface") provider.setToken(huggingFaceTokenInput.value.trim());
});

// Back from signing in: put the transcript the user had pasted back in place.
const draft = takeTranscriptDraft();
if (draft && !transcriptInput.value) transcriptInput.value = draft;
auth.getCurrentUser()
  .then((user) => { signinNote.hidden = Boolean(user); })
  .catch(() => {});

for (const [id, adapter] of Object.entries(providers)) {
  if (typeof adapter.listModels !== "function" || typeof adapter.generate !== "function") continue;
  providerSelect.add(new Option(adapter.label || id, id));
}
providerSelect.addEventListener("change", selectProvider);
refreshButton.addEventListener("click", loadModels);
if (providerSelect.options.length > 0) {
  providerSelect.value = providerSelect.options[0].value;
  selectProvider();
} else {
  providerSelect.add(new Option("No providers configured", ""));
  providerSelect.disabled = true;
  refreshButton.disabled = true;
  status.textContent = "No AI providers are configured.";
}
