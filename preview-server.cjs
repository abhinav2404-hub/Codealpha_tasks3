"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ASSET_ROOT = __dirname;
const ASSETS = new Map([
  ["/", ["prototype.html", "text/html; charset=utf-8"]],
  ["/prototype.html", ["prototype.html", "text/html; charset=utf-8"]],
  ["/prototype.css", ["prototype.css", "text/css; charset=utf-8"]],
  ["/auth.css", ["auth.css", "text/css; charset=utf-8"]],
  ["/prototype.js", ["prototype.js", "text/javascript; charset=utf-8"]],
  ["/prototype-engine.js", ["prototype-engine.js", "text/javascript; charset=utf-8"]],
]);
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

function handlePreviewRequest(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD", "Cache-Control": "no-store" }).end();
    return;
  }
  let pathname;
  try { pathname = new URL(request.url, "http://localhost").pathname; }
  catch { response.writeHead(400).end("Bad request"); return; }
  const asset = ASSETS.get(pathname);
  if (!asset) { response.writeHead(404, { "Cache-Control": "no-store" }).end("Not found"); return; }
  const [filename, contentType] = asset;
  const fullPath = path.join(ASSET_ROOT, filename);
  fs.stat(fullPath, (error, stat) => {
    if (error || !stat.isFile()) { response.writeHead(404, { "Cache-Control": "no-store" }).end("Not found"); return; }
    response.writeHead(200, {
      "Content-Type": contentType,
      "Content-Security-Policy": CSP,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Cache-Control": "no-store",
    });
    if (request.method === "HEAD") { response.end(); return; }
    fs.createReadStream(fullPath).pipe(response);
  });
}

function createPreviewServer() {
  return http.createServer(handlePreviewRequest);
}

if (require.main === module) {
  const rawPort = Number(process.env.MELODYAI_PORT || 8765);
  if (!Number.isInteger(rawPort) || rawPort < 0 || rawPort > 65535) throw new RangeError("MELODYAI_PORT must be between 0 and 65535");
  const server = createPreviewServer();
  server.listen(rawPort, "127.0.0.1", () => console.log(`SonaFlair prototype at http://127.0.0.1:${server.address().port}`));
}

module.exports = { createPreviewServer, handlePreviewRequest };
