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

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer();
