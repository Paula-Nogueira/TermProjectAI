// Local static server for `npm run dev`: serves every file in public/, like
// Firebase Hosting does, so new files need no extra setup here.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const port = Number(process.env.TERM_PEGBOARD_PORT || 4173);
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// Read local development secrets without adding a runtime dependency. Values
// already present in the process environment take precedence over .env.
function loadLocalEnv() {
  const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".env");
  let contents;
  try { contents = fs.readFileSync(envPath, "utf8"); }
  catch { return; }
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || Object.hasOwn(process.env, match[1])) continue;
    process.env[match[1]] = match[2].replace(/^(?:"(.*)"|'(.*)')$/, (_, double, single) => double ?? single);
  }
}

async function readJsonBody(request, limit = 300_000) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > limit) throw Object.assign(new Error("Request body is too large."), { status: 413 });
  }
  try { return JSON.parse(body); }
  catch { throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 }); }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(value));
}

export async function handleLocalHuggingFace(request, response, { token = "", fetchImpl = fetch } = {}) {
  const requestToken = request.headers?.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  token = requestToken || token || process.env.HF_TOKEN;
  if (!token) return sendJson(response, 503, { error: "Enter your Hugging Face token in the provider field above." });
  try {
    if (request.method === "GET" && request.url === "/api/huggingface/models") {
      const result = await fetchImpl("https://router.huggingface.co/v1/models", {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20_000),
      });
      const payload = await result.json().catch(() => ({}));
      if (!result.ok || !Array.isArray(payload.data)) return sendJson(response, result.status || 502, { error: "Hugging Face could not return its available models. Check the token's Inference Providers permission." });
      return sendJson(response, 200, { models: [...new Set(payload.data.map((item) => item?.id).filter((id) => typeof id === "string" && id.trim()))].sort() });
    }
    if (request.method !== "POST" || request.url !== "/api/huggingface/generate") {
      return sendJson(response, 404, { error: "Not found." });
    }
    const data = await readJsonBody(request);
    if (typeof data.model !== "string" || !data.model.trim() || typeof data.prompt !== "string" || typeof data.system !== "string") {
      return sendJson(response, 400, { error: "A model, system instruction, and prompt are required." });
    }
    const result = await fetchImpl("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: data.model,
        messages: [
          { role: "system", content: `${data.system}\n\nReturn JSON matching this schema:\n${JSON.stringify(data.schema || {})}` },
          { role: "user", content: data.prompt },
        ],
        temperature: 0,
        max_tokens: 8192,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(110_000),
    });
    const payload = await result.json().catch(() => ({}));
    if (!result.ok) return sendJson(response, result.status, { error: payload.error?.message || "Hugging Face could not complete the extraction. Try another model." });
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) return sendJson(response, 502, { error: "Hugging Face returned an empty response. Try another model." });
    const usage = payload.usage && Number.isInteger(payload.usage.prompt_tokens) && Number.isInteger(payload.usage.completion_tokens)
      ? { input: payload.usage.prompt_tokens, output: payload.usage.completion_tokens }
      : null;
    return sendJson(response, 200, { text, usage });
  } catch (error) {
    return sendJson(response, error.status || 502, { error: error.status ? error.message : "The local Hugging Face request failed. Check your connection and token." });
  }
}

// Map a URL path to a file inside public/, or null if it is not allowed.
export function resolvePublicFile(urlPath, publicRoot = root) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(urlPath, "http://localhost").pathname); }
  catch { return null; }
  if (pathname.endsWith("/")) pathname += "index.html";
  const filePath = path.resolve(publicRoot, `.${pathname}`);
  if (!filePath.startsWith(publicRoot + path.sep)) return null;
  if (path.relative(publicRoot, filePath).split(path.sep).some((part) => part.startsWith("."))) return null;
  if (!contentTypes[path.extname(filePath).toLowerCase()]) return null;
  return filePath;
}

function startServer() {
  return http.createServer((request, response) => {
    if (request.url?.startsWith("/api/huggingface/")) {
      handleLocalHuggingFace(request, response);
      return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
      return;
    }
    const filePath = resolvePublicFile(request.url);
    if (!filePath) { response.writeHead(404).end("Not found"); return; }
    fs.readFile(filePath, (error, contents) => {
      if (error) { response.writeHead(404).end("Not found"); return; }
      response.writeHead(200, {
        "Content-Type": contentTypes[path.extname(filePath).toLowerCase()],
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : contents);
    });
  }).listen(port, "127.0.0.1", () => {
    process.stdout.write(`Transcript Pegboard running at http://localhost:${port}\n`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  loadLocalEnv();
  startServer();
}
