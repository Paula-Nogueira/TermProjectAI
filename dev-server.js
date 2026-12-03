const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "public");
const port = Number(process.env.TERM_PEGBOARD_PORT || 4173);
const publicFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/app.html", ["app.html", "text/html; charset=utf-8"]],
  ["/login.html", ["login.html", "text/html; charset=utf-8"]],
  ["/board.html", ["board.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/images/casefile-main-logo.png", ["images/casefile-main-logo.png", "image/png"]],
  ["/images/casefile-favicon.png", ["images/casefile-favicon.png", "image/png"]],
  ["/images/Gemini_Generated_Image_k3tyajk3tyajk3ty.png", ["images/Gemini_Generated_Image_k3tyajk3tyajk3ty.png", "image/png"]],
  ["/images/Gemini_Generated_Image_48dxne48dxne48dx.png", ["images/Gemini_Generated_Image_48dxne48dxne48dx.png", "image/png"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/bootstrap.js", ["bootstrap.js", "text/javascript; charset=utf-8"]],
  ["/board.js", ["board.js", "text/javascript; charset=utf-8"]],
  ["/board-data.js", ["board-data.js", "text/javascript; charset=utf-8"]],
  ["/providers.js", ["providers.js", "text/javascript; charset=utf-8"]],
  ["/validation.js", ["validation.js", "text/javascript; charset=utf-8"]],
  ["/firebase-ai-provider.js", ["firebase-ai-provider.js", "text/javascript; charset=utf-8"]],
  ["/firebase-auth.js", ["firebase-auth.js", "text/javascript; charset=utf-8"]],
  ["/auth-routing.mjs", ["auth-routing.mjs", "text/javascript; charset=utf-8"]],
  ["/firebase-config.json", ["firebase-config.json", "application/json; charset=utf-8"]],
]);

http.createServer((request, response) => {
  if (request.method !== "GET") {
    response.writeHead(405, { Allow: "GET" }).end("Method not allowed");
    return;
  }
  let pathname;
  try { pathname = new URL(request.url, "http://localhost").pathname; }
  catch { response.writeHead(400).end("Bad request"); return; }
  const entry = publicFiles.get(pathname);
  if (!entry) { response.writeHead(404).end("Not found"); return; }
  const filePath = path.join(root, entry[0]);
  fs.readFile(filePath, (error, contents) => {
    if (error) { response.writeHead(404).end("Not found"); return; }
    response.writeHead(200, {
      "Content-Type": entry[1],
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(contents);
  });
}).listen(port, "127.0.0.1", () => {
  process.stdout.write(`Transcript Pegboard running at http://localhost:${port}\n`);
});
