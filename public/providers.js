// Provider adapters share this interface so the extraction UI is not tied to
// one model host. Add future providers here; cloud credentials belong on a server.
window.ExtractionProviders = {
  ollama: {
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
    contextSize(prompt) {
      const needed = Math.ceil(prompt.length / 3) + 4096;
      return [8192, 16384, 32768].find((size) => size >= needed) || 32768;
    },

    async generate({ model, prompt }) {
      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
          format: "json",
          options: { temperature: 0, num_ctx: this.contextSize(prompt) },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Ollama returned HTTP ${response.status}.`);
      if (typeof data.response !== "string") throw new Error("Ollama returned an empty response. Try again.");
      return data.response;
    },
  },
};
