// Gemini through Firebase AI Logic (Gemini Developer API). This works on the
// no-cost Spark plan: Firebase keeps the Gemini API key, so no server or secret
// is needed here. App Check (reCAPTCHA Enterprise) is what limits access.
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js";
import { getAI, GoogleAIBackend, getGenerativeModel } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js";
import { friendlyGeminiError as describeGeminiError } from "./gemini-errors.mjs";

export const GEMINI_MODELS = ["gemini-3.5-flash-lite"];
const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);

async function initializeFirebaseAI() {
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

  // On localhost, Firebase prints an App Check debug token in the browser
  // console. Register it once in Firebase Console > App Check > Apps >
  // Manage debug tokens, and keep it private.
  if (isLocalDevelopment) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;

  const app = getApps().find((candidate) => candidate.name === "[DEFAULT]") || initializeApp(firebaseConfig);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey || "local-debug-site-key"),
    isTokenAutoRefreshEnabled: true,
  });

  return getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
}

const firebaseAIReady = initializeFirebaseAI();
const friendlyGeminiError = (error) => describeGeminiError(error, { isLocalDevelopment });

window.ExtractionProviders.gemini = {
  id: "gemini",
  label: "Gemini (Firebase AI Logic, sign-in required)",
  connectionHelp: "Check that Firebase AI Logic and App Check are set up for this project.",

  async listModels() {
    await firebaseAIReady;
    return [...GEMINI_MODELS];
  },

  async generate({ model, prompt }) {
    const ai = await firebaseAIReady;
    if (!GEMINI_MODELS.includes(model)) throw new Error("Choose a supported Gemini model.");
    const generativeModel = getGenerativeModel(ai, {
      model,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0,
        // 8192 is accepted by every Gemini model. If a long transcript hits
        // it, the page reports that the answer was cut off.
        maxOutputTokens: 8192,
      },
    });
    let result;
    try { result = await generativeModel.generateContent(prompt); }
    catch (error) { throw new Error(friendlyGeminiError(error)); }
    const finishReason = result.response.candidates?.[0]?.finishReason;
    if (finishReason === "MAX_TOKENS") {
      throw new Error("Gemini's answer was cut off because it was too long. Try a shorter transcript.");
    }
    if (finishReason && !["STOP", "FINISH_REASON_UNSPECIFIED"].includes(finishReason)) {
      throw new Error(`Gemini stopped before finishing (${finishReason}). Try again or use a different transcript.`);
    }
    try { return result.response.text(); }
    catch (error) { throw new Error(friendlyGeminiError(error)); }
  },
};
