const { initializeApp } = require("firebase-admin/app");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { createExtractHandler, createListModelsHandler, RequestError } = require("./src/extract-handler");
const { GEMINI_MODELS, generateWithGemini, generateWithHuggingFace, listHuggingFaceModels } = require("./src/extraction");
const { validateExtraction } = require("./src/validation");

initializeApp();

const geminiApiKey = defineSecret("GEMINI_API_KEY");
const huggingFaceToken = defineSecret("HF_TOKEN");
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
  models: GEMINI_MODELS,
  generate: ({ transcript, model }) => generateWithGemini({ transcript, model, apiKey: geminiApiKey.value() }),
  validateExtraction,
});
const handleHuggingFaceExtract = createExtractHandler({
  models: getHuggingFaceModels,
  generate: ({ transcript, model }) => generateWithHuggingFace({ transcript, model, token: huggingFaceToken.value() }),
  validateExtraction,
});
const handleHuggingFaceListModels = createListModelsHandler({ listModels: getHuggingFaceModels });

exports.extractGeminiTranscript = onCall({
  region: "us-central1",
  enforceAppCheck: true,
  timeoutSeconds: 120,
  memory: "512MiB",
  maxInstances: 5,
  secrets: [geminiApiKey],
}, callable(handleGeminiExtract));

exports.extractHuggingFaceTranscript = onCall({
  region: "us-central1",
  enforceAppCheck: true,
  timeoutSeconds: 120,
  memory: "512MiB",
  maxInstances: 5,
  secrets: [huggingFaceToken],
}, callable(handleHuggingFaceExtract));

exports.listHuggingFaceModels = onCall({
  region: "us-central1",
  enforceAppCheck: true,
  timeoutSeconds: 25,
  maxInstances: 2,
  secrets: [huggingFaceToken],
}, callable(handleHuggingFaceListModels));
