// H3 character viewer server: serves channel/h3 (engine, vendor, textures, viewer page) on localhost.
// Read-only static files — it never writes anything. Usage: node pipeline/h3/viewer.mjs [--port 4318] [--open]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "channel", "h3");
const args = process.argv.slice(2);
const port = Number(args[args.indexOf("--port") + 1]) || 4318;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

const server = http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || "/").split("?")[0]);
  if (rel === "/") {
    res.writeHead(302, { Location: "/viewer/" });
    return res.end();
  }
  if (rel.endsWith("/")) rel += "index.html";
  const atlas = /^\/atlas\/(?:kit\/(?:models\/[\w-]+\.mjs|kit\.mjs|item-three\.js|palette\.json)|vendor\/(?:earcut|simplex-noise|polygon-clipping)\.js|ground\/terrain\.mjs)$/.test(rel);
  const root = atlas ? path.resolve(ROOT, "../atlas") : ROOT;
  const file = path.resolve(root, "." + (atlas ? rel.slice("/atlas".length) : rel));
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end("forbidden");
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("not found: " + rel);
    }
    // engine files change while the rig is being tuned: never cache
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
});

server.listen(port, "127.0.0.1", () => {
  const url = `http://localhost:${port}/viewer/`;
  console.log(`[H3 VIEWER] ${url}`);
  if (args.includes("--open")) spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
});
