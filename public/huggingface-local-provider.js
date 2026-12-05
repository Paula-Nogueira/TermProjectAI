// Local development only. The token is held in this page's memory and sent
// only to the same-origin local proxy; it is never persisted by this adapter.
let token = "";

export const huggingFaceLocalProvider = {
  id: "huggingface",
  label: "Hugging Face Inference Providers (local development)",
  connectionHelp: "Enter a Hugging Face token with Inference Providers permission in the field above.",

  setToken(value) { token = typeof value === "string" ? value.trim() : ""; },

  async listModels() {
    const response = await fetch("/api/huggingface/models", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Hugging Face returned HTTP ${response.status}.`);
    if (!Array.isArray(data.models)) throw new Error("Hugging Face returned an unexpected model list.");
    return data.models;
  },

  async generate({ model, system = "", prompt, schema }) {
    const response = await fetch("/api/huggingface/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ model, system, prompt, schema }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Hugging Face returned HTTP ${response.status}.`);
    if (typeof data.text !== "string") throw new Error("Hugging Face returned an unexpected response.");
    return { text: data.text, usage: data.usage || null };
  },
};
