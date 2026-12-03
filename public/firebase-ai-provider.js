import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js";
import { getAI, getGenerativeModel, GoogleAIBackend } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);

async function initializeGemini() {
  const response = await fetch("firebase-config.json");
  if (!response.ok) throw new Error(`Could not load firebase-config.json (HTTP ${response.status}).`);
  const firebaseConfig = await response.json();
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
    throw new Error("firebase-config.json is missing apiKey, projectId, or appId.");
  }

  const siteKey = typeof firebaseConfig.recaptchaSiteKey === "string" ? firebaseConfig.recaptchaSiteKey.trim() : "";
  if (!isLocalDevelopment && !siteKey) {
    throw new Error("Add the registered reCAPTCHA Enterprise site key as recaptchaSiteKey in firebase-config.json before using Gemini.");
  }
  if (isLocalDevelopment) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;

  const app = getApps().find((candidate) => candidate.name === "[DEFAULT]") || initializeApp(firebaseConfig);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey || "local-debug-site-key"),
    isTokenAutoRefreshEnabled: true,
  });

  const ai = getAI(app, {
    backend: new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true,
  });
  return { ai };
}

const geminiReady = initializeGemini();

window.ExtractionProviders.gemini = {
  id: "gemini",
  label: "Gemini (Firebase AI Logic)",
  connectionHelp: "Check that Firebase AI Logic is set up for the Gemini Developer API and App Check is configured. For localhost, register the generated App Check debug token.",

  async listModels() {
    return [GEMINI_MODEL];
  },

  async generate({ model, prompt }) {
    if (model !== GEMINI_MODEL) throw new Error("Choose Gemini 3.5 Flash-Lite.");
    const { ai } = await geminiReady;
    const generativeModel = getGenerativeModel(ai, {
      model: GEMINI_MODEL,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0,
        maxOutputTokens: 8192,
      },
    });
    const result = await generativeModel.generateContent(prompt);
    const text = result.response.text().trim();
    if (!text) throw new Error("Gemini returned an empty response. Try again.");
    return text;
  },
};
