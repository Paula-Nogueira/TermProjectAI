const { validateRequest } = require("./extraction");

class RequestError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function createExtractHandler({ generate, validateExtraction, models, providerErrorMessage }) {
  return async function handleExtract(request) {
    if (typeof request?.auth?.uid !== "string" || !request.auth.uid) {
      throw new RequestError("unauthenticated", "Sign in before submitting a transcript.");
    }

    const input = validateRequest(request.data);
    if (input.error) throw new RequestError("invalid-argument", input.error);

    let raw;
    try {
      const allowedModels = typeof models === "function" ? await models() : models;
      if (!Array.isArray(allowedModels) || !allowedModels.includes(input.model)) {
        throw new RequestError("invalid-argument", "Choose a model currently available from this provider.");
      }
      raw = await generate({ transcript: input.transcript, model: input.model });
    } catch (error) {
      if (error instanceof RequestError) throw error;
      console.error("Extraction provider request failed", { code: error?.providerCode || error?.code || "provider-error", status: error?.providerStatus });
      if (providerErrorMessage) {
        const providerError = providerErrorMessage(error);
        if (providerError) throw new RequestError(providerError.code, providerError.message);
      }
      throw new RequestError("unavailable", "The extraction provider could not complete the request. Try again later.");
    }

    let extraction;
    try { extraction = JSON.parse(raw); }
    catch { throw new RequestError("internal", "The model returned invalid JSON. Please retry."); }
    const errors = validateExtraction(extraction, input.transcript);
    if (errors.length) throw new RequestError("internal", "The model response did not pass transcript validation. Please retry.");
    return { extraction };
  };
}

function createListModelsHandler({ listModels, requireAuth = true, failureMessage = "Hugging Face models could not be loaded. Check the server configuration and try again." }) {
  return async function handleListModels(request) {
    if (requireAuth && (typeof request?.auth?.uid !== "string" || !request.auth.uid)) {
      throw new RequestError("unauthenticated", "Sign in before listing available models.");
    }
    try { return { models: await listModels() }; }
    catch (error) {
      console.error("Model listing request failed", { code: error?.providerCode || error?.code || "provider-error", status: error?.providerStatus });
      throw new RequestError("unavailable", failureMessage);
    }
  };
}

module.exports = { RequestError, createExtractHandler, createListModelsHandler };
