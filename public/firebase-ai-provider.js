import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js";

const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);

async function initializeExtractionApi() {
  const response = await fetch("firebase-config.json");
  if (!response.ok) throw new Error(`Could not load firebase-config.json (HTTP ${response.status}).`);
  const firebaseConfig = await response.json();
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
    throw new Error("firebase-config.json is missing apiKey, projectId, or appId.");
  }

  const siteKey = typeof firebaseConfig.recaptchaSiteKey === "string" ? firebaseConfig.recaptchaSiteKey.trim() : "";
  if (!isLocalDevelopment && !siteKey) {
    throw new Error("Add the registered reCAPTCHA Enterprise site key as recaptchaSiteKey in firebase-config.json before using the extraction service.");
  }
  if (isLocalDevelopment) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;

  const app = getApps().find((candidate) => candidate.name === "[DEFAULT]") || initializeApp(firebaseConfig);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey || "local-debug-site-key"),
    isTokenAutoRefreshEnabled: true,
  });

  const functions = getFunctions(app, "us-central1");
  if (isLocalDevelopment && new URLSearchParams(location.search).has("functionsEmulator")) {
    connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  }
  return {
    extractGemini: httpsCallable(functions, "extractGeminiTranscript", { timeout: 120_000 }),
    listGeminiModels: httpsCallable(functions, "listGeminiModels", { timeout: 25_000 }),
    extractHuggingFace: httpsCallable(functions, "extractHuggingFaceTranscript", { timeout: 120_000 }),
    listHuggingFaceModels: httpsCallable(functions, "listHuggingFaceModels", { timeout: 25_000 }),
  };
}

const extractionApiReady = initializeExtractionApi();

window.ExtractionProviders.gemini = {
  id: "gemini",
  label: "Gemini (Firebase Functions, sign-in required)",
  connectionHelp: "Check that Firebase Functions is deployed, the GEMINI_API_KEY secret is configured, and Firebase App Check is set up.",

  async listModels() {
    const api = await extractionApiReady;
    const result = await api.listGeminiModels({});
    if (!Array.isArray(result.data?.models)) throw new Error("Gemini returned an unexpected model list.");
    return result.data.models;
  },

  async generate({ model, transcript }) {
    const api = await extractionApiReady;
    const result = await api.extractGemini({ model, transcript });
    if (typeof result.data?.extraction !== "object") throw new Error("The extraction service returned an unexpected response.");
    return JSON.stringify(result.data.extraction);
  },
};

window.ExtractionProviders.huggingface = {
  id: "huggingface",
  label: "Hugging Face Inference Providers (sign-in required)",
  connectionHelp: "Check that Firebase Functions is deployed and the HF_TOKEN secret has permission to call Hugging Face Inference Providers.",

  async listModels() {
    const api = await extractionApiReady;
    const result = await api.listHuggingFaceModels({});
    if (!Array.isArray(result.data?.models)) throw new Error("Hugging Face returned an unexpected model list.");
    return result.data.models;
  },

  async generate({ model, transcript }) {
    const api = await extractionApiReady;
    const result = await api.extractHuggingFace({ model, transcript });
    if (typeof result.data?.extraction !== "object") throw new Error("The extraction service returned an unexpected response.");
    return JSON.stringify(result.data.extraction);
  },
};
