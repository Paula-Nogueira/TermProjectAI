// Gemini through Firebase AI Logic (Gemini Developer API). This works on the
// no-cost Spark plan: Firebase keeps the Gemini API key, so no server or secret
// is needed here. App Check (reCAPTCHA Enterprise) is what limits access.
import { getAI, GoogleAIBackend, getGenerativeModel } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js";
import { friendlyGeminiError, readGeminiText, readGeminiUsage } from "./gemini-response.js";
import { firebaseReady, isLocalDevelopment } from "./firebase-app.js";

export const GEMINI_MODELS = ["gemini-3.5-flash-lite"];

const firebaseAIReady = firebaseReady.then((app) =>
  getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true }));

export const geminiProvider = {
  id: "gemini",
  label: "Gemini (Firebase AI Logic, sign-in required)",
  connectionHelp: "Check that Firebase AI Logic and App Check are set up for this project.",

  async listModels() {
    await firebaseAIReady;
    return [...GEMINI_MODELS];
  },

  async generate({ model, system = "", prompt, schema }) {
    const ai = await firebaseAIReady;
    if (!GEMINI_MODELS.includes(model)) throw new Error("Choose a supported Gemini model.");
    const generativeModel = getGenerativeModel(ai, {
      model,
      ...(system ? { systemInstruction: system } : {}),
      generationConfig: {
        responseMimeType: "application/json",
        // Gemini must answer in this JSON Schema's shape.
        ...(schema ? { responseJsonSchema: schema } : {}),
        temperature: 0,
        // 8192 is accepted by every Gemini model. If a long transcript hits
        // it, the page reports that the answer was cut off.
        maxOutputTokens: 8192,
      },
    });
    let result;
    try { result = await generativeModel.generateContent(prompt); }
    catch (error) { throw new Error(friendlyGeminiError(error, { isLocalDevelopment })); }
    const text = readGeminiText(result.response, { isLocalDevelopment });
    return { text, usage: readGeminiUsage(result.response) };
  },
};
