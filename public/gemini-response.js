// Reads Gemini replies and turns Firebase AI Logic errors into messages a
// user can act on. Kept free of browser APIs so it can be tested.
export function friendlyGeminiError(error, { isLocalDevelopment = false } = {}) {
  const status = Number(error?.customErrorData?.status) || 0;
  const text = `${error?.code || ""} ${error?.message || ""}`.toLowerCase();
  if (status === 429 || /\b429\b|too many requests|quota|rate.?limit|exhausted/.test(text)) {
    return "Gemini's free usage limit was reached. Wait a minute (or until tomorrow for the daily limit) and try again, or use Ollama.";
  }
  if ([500, 502, 503, 504].includes(status) || /\b50[0234]\b|overloaded|unavailable|internal error/.test(text)) {
    return "Gemini is busy right now. Wait a moment and try again, or use Ollama.";
  }
  if (/api.not.enabled|has not been used|is disabled/.test(text)) {
    return "Firebase AI Logic is not enabled for this project. Enable it in Firebase Console > AI Logic (Gemini Developer API).";
  }
  if (status === 401 || status === 403 || /app.?check|attestation/.test(text)) {
    return isLocalDevelopment
      ? "Gemini rejected this request. On localhost, register the App Check debug token printed in the browser console (Firebase Console > App Check > Manage debug tokens)."
      : "Gemini rejected this request. Check that Firebase AI Logic and App Check are set up for this site.";
  }
  if (status === 404 || /\b404\b|models\/\S+ is not found|model .*not found/.test(text)) {
    return "This Gemini model is not available to the project. Choose another model.";
  }
  return `Gemini could not complete the extraction. ${error?.message || ""}`.trim();
}

// Token counts reported by Gemini, or null. Thinking tokens are billed and
// limited like output tokens, so they are counted with the output.
export function readGeminiUsage(response) {
  const usage = response?.usageMetadata;
  if (!usage || !Number.isInteger(usage.promptTokenCount)) return null;
  return {
    input: usage.promptTokenCount,
    output: (usage.candidatesTokenCount || 0) + (usage.thoughtsTokenCount || 0),
  };
}

// Returns the text of a Gemini response, or throws a readable error when the
// answer was cut off, stopped early, or blocked.
export function readGeminiText(response, { isLocalDevelopment = false } = {}) {
  const finishReason = response?.candidates?.[0]?.finishReason;
  if (finishReason === "MAX_TOKENS") {
    throw new Error("Gemini's answer was cut off because it was too long. Try a shorter transcript.");
  }
  if (finishReason && !["STOP", "FINISH_REASON_UNSPECIFIED"].includes(finishReason)) {
    throw new Error(`Gemini stopped before finishing (${finishReason}). Try again or use a different transcript.`);
  }
  try { return response.text(); }
  catch (error) { throw new Error(friendlyGeminiError(error, { isLocalDevelopment })); }
}
