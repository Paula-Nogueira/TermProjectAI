const { initializeApp } = require("firebase-admin/app");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { createExtractHandler, createListModelsHandler, RequestError } = require("./src/extract-handler");
const { generateWithGemini, listGeminiModels, generateWithHuggingFace, listHuggingFaceModels } = require("./src/extraction");
const { validateExtraction } = require("./src/validation");

initializeApp();

const geminiApiKey = defineSecret("GEMINI_API_KEY");
const huggingFaceToken = defineSecret("HF_TOKEN");
const enforceAppCheck = process.env.FUNCTIONS_EMULATOR !== "true";
let hfModelsCache = [];
let hfModelsCachedAt = 0;

async function getHuggingFaceModels() {
  if (Date.now() - hfModelsCachedAt < 5 * 60_000 && hfModelsCache.length) return hfModelsCache;
  hfModelsCache = await listHuggingFaceModels({ token: huggingFaceToken.value() });
  hfModelsCachedAt = Date.now();
  return hfModelsCache;
}

function callable(handler) {
  return async (request) => {
    try { return await handler(request); }
    catch (error) {
      if (error instanceof RequestError) throw new HttpsError(error.code, error.message);
      throw new HttpsError("internal", "The extraction request could not be completed.");
    }
  };
}

const handleGeminiExtract = createExtractHandler({
  models: () => listGeminiModels({ apiKey: geminiApiKey.value() }),
  generate: ({ transcript, model }) => generateWithGemini({ transcript, model, apiKey: geminiApiKey.value() }),
  validateExtraction,
  providerErrorMessage(error) {
    if (error?.providerStatus === 429) return { code: "resource-exhausted", message: "The Gemini API rate limit was reached. Wait a little and try again." };
    if ([401, 403].includes(error?.providerStatus)) return { code: "failed-precondition", message: "The Gemini API key or project does not have access to this model." };
    if (error?.providerStatus === 404) return { code: "failed-precondition", message: "This Gemini model is no longer available. Refresh the model list and choose another model." };
    return null;
  },
});
const handleGeminiListModels = createListModelsHandler({
  requireAuth: false,
  listModels: () => listGeminiModels({ apiKey: geminiApiKey.value() }),
  failureMessage: "Gemini models could not be loaded. Check the server secret and API project access.",
});
const handleHuggingFaceExtract = createExtractHandler({
  models: getHuggingFaceModels,
  generate: ({ transcript, model }) => generateWithHuggingFace({ transcript, model, token: huggingFaceToken.value() }),
  validateExtraction,
});
const handleHuggingFaceListModels = createListModelsHandler({ listModels: getHuggingFaceModels });

exports.extractGeminiTranscript = onCall({
  region: "us-central1",
  enforceAppCheck,
  timeoutSeconds: 120,
  memory: "512MiB",
  maxInstances: 5,
  secrets: [geminiApiKey],
}, callable(handleGeminiExtract));

exports.listGeminiModels = onCall({
  region: "us-central1",
  enforceAppCheck,
  timeoutSeconds: 25,
  maxInstances: 2,
  secrets: [geminiApiKey],
}, callable(handleGeminiListModels));

exports.extractHuggingFaceTranscript = onCall({
  region: "us-central1",
  enforceAppCheck,
  timeoutSeconds: 120,
  memory: "512MiB",
  maxInstances: 5,
  secrets: [huggingFaceToken],
}, callable(handleHuggingFaceExtract));

exports.listHuggingFaceModels = onCall({
  region: "us-central1",
  enforceAppCheck,
  timeoutSeconds: 25,
  maxInstances: 2,
  secrets: [huggingFaceToken],
}, callable(handleHuggingFaceListModels));
