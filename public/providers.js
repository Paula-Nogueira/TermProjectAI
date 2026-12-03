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

    async generate({ model, prompt }) {
      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt, stream: false, format: "json", options: { temperature: 0 } }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Ollama returned HTTP ${response.status}.`);
      if (typeof data.response !== "string") throw new Error("Ollama returned an empty response. Try again.");
      return data.response;
    },
  },
};
