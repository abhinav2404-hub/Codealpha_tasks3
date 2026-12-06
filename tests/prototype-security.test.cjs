const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { Writable } = require("node:stream");
const { handlePreviewRequest } = require("../preview-server.cjs");

const root = path.resolve(__dirname, "..");

function request(method, url) {
  return new Promise((resolve) => {
    class MockResponse extends Writable {
      constructor() { super(); this.chunks = []; this.headers = {}; this.statusCode = 0; }
      writeHead(status, headers = {}) { this.statusCode = status; this.headers = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value])); return this; }
      _write(chunk, encoding, callback) { this.chunks.push(Buffer.from(chunk)); callback(); }
    }
    const response = new MockResponse();
    response.on("finish", () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(response.chunks).toString() }));
    handlePreviewRequest({ method, url }, response);
  });
}

test("prototype has a restrictive policy and no remote dependencies or unsafe DOM sinks", () => {
  const html = fs.readFileSync(path.join(root, "prototype.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "prototype.css"), "utf8");
  const js = fs.readFileSync(path.join(root, "prototype.js"), "utf8");
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /script-src 'self'/);
  assert.doesNotMatch(`${html}\n${css}\n${js}`, /https?:\/\//i);
  assert.doesNotMatch(js, /\b(?:eval|Function|fetch|XMLHttpRequest)\s*\(/);
  assert.doesNotMatch(js, /\.innerHTML\s*=/);
  assert.match(js, /\.textContent\s*=/);
});

test("preview server handler only serves allow-listed app assets with security headers", async () => {
  const page = await request("GET", "/");
  assert.equal(page.status, 200);
  assert.match(page.headers["content-security-policy"], /connect-src 'none'/);
  assert.equal(page.headers["x-content-type-options"], "nosniff");
  assert.equal(page.headers["x-frame-options"], "DENY");
  assert.match(page.body, /SonaFlair/);

  const script = await request("GET", "/prototype-engine.js");
  assert.equal(script.status, 200);
  assert.match(script.headers["content-type"], /javascript/);
  assert.match(script.body, /encodeMidi/);

  const head = await request("HEAD", "/prototype.css");
  assert.equal(head.status, 200);
  assert.equal(head.body, "");

  const authStyles = await request("GET", "/auth.css");
  assert.equal(authStyles.status, 200);
  assert.match(authStyles.headers["content-security-policy"], /style-src 'self'/);

  assert.equal((await request("GET", "/README.md")).status, 404);
  assert.equal((await request("GET", "/%2e%2e%2fREADME.md")).status, 404);
  const deniedMethod = await request("POST", "/");
  assert.equal(deniedMethod.status, 405);
  assert.equal(deniedMethod.headers.allow, "GET, HEAD");
});
