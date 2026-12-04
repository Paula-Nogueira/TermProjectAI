// Ollama running on the user's own computer. Every provider exposes the same
// shape (id, label, connectionHelp, listModels, generate) so app.js can treat
// them alike: generate({ model, system, prompt, schema }) resolves to
// { text, usage: { input, output } | null }. Never put a cloud provider's
// secret key in browser code.
export const ollamaProvider = {
  id: "ollama",
  label: "Ollama on this computer (local)",
  connectionHelp: "Ollama must be running on your computer. Allow this site's exact origin in OLLAMA_ORIGINS, restart Ollama, and grant local-network access if your browser asks.",

  async listModels() {
    const response = await fetch("http://localhost:11434/api/tags");
    if (!response.ok) throw new Error(`Ollama returned HTTP ${response.status}.`);
    const data = await response.json();
    return Array.isArray(data.models)
      ? data.models.filter((model) => typeof model.name === "string").map((model) => model.name)
      : [];
  },

  // Ollama's default context window is small and it silently drops text that
  // does not fit (including the instructions). Size it to the prompt plus
  // room for the answer, in steps, without using more memory than needed.
  contextSize(text) {
    const needed = Math.ceil(text.length / 3) + 4096;
    return [8192, 16384, 32768].find((size) => size >= needed) || 32768;
  },

  async generate({ model, system = "", prompt, schema }) {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        ...(system ? { system } : {}),
        prompt,
        stream: false,
        // A JSON Schema here makes Ollama answer in exactly that shape.
        format: schema || "json",
        options: { temperature: 0, num_ctx: this.contextSize(system + prompt) },
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Ollama returned HTTP ${response.status}.`);
    if (typeof data.response !== "string") throw new Error("Ollama returned an empty response. Try again.");
    const usage = Number.isInteger(data.prompt_eval_count) && Number.isInteger(data.eval_count)
      ? { input: data.prompt_eval_count, output: data.eval_count }
      : null;
    return { text: data.response, usage };
  },
};
