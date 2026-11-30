#!/usr/bin/env node
// Verify that local font `H2Hand` (Segoe Print 400 + 700, used by H2 notes/boards/text-fit in build.mjs)
// actually resolves in headless Chrome via `document.fonts.check`, rather than silently falling back.
// Zero npm dependencies — runs on both the home PC and rented Windows bench PCs.
//   node pipeline/remote/check-font.mjs [--font-name H2Hand] [--local "Segoe Print"] [--json]
// Exit 0 when present and loaded; exit 2 when missing; exit 1 if no Chromium/Chrome/Edge binary was found.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const args = process.argv.slice(2);
const opt = (k, def) => { const i = args.indexOf("--" + k); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const asJson = args.includes("--json");
const fontFamily = opt("font-name", "H2Hand");
const localRegular = opt("local", "Segoe Print");
const localBold = opt("local-bold", localRegular === "Segoe Print" ? "Segoe Print Bold" : `${localRegular} Bold`);

function findChrome() {
  const envBin = process.env.SBP_CHROME_BIN || process.env.CHROME_PATH;
  if (envBin && fs.existsSync(envBin)) return envBin;

  const candidates = [];
  if (process.platform === "win32") {
    const pf = process.env["ProgramFiles"] || "C:\\Program Files";
    const pf86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    const local = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    candidates.push(
      path.join(pf, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(pf86, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(local, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
      path.join(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
    );
    // Also search HyperFrames / Playwright downloaded chrome-headless-shell / chrome binaries
    for (const root of [
      path.join(os.homedir(), ".cache", "hyperframes"),
      path.join(local, "ms-playwright"),
    ]) {
      if (!fs.existsSync(root)) continue;
      const walk = (d, depth = 0) => {
        if (depth > 5) return;
        let entries;
        try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
        for (const e of entries) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) walk(p, depth + 1);
          else if (/^(chrome|chrome-headless-shell)\.exe$/i.test(e.name)) candidates.push(p);
        }
      };
      walk(root);
    }
  } else {
    candidates.push("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser");
  }
  return candidates.find((c) => fs.existsSync(c)) || null;
}

const chrome = findChrome();
if (!chrome) {
  const msg = "check-font: no Chrome / Edge / chrome-headless-shell binary found to run document.fonts.check";
  if (asJson) console.log(JSON.stringify({ ok: false, error: msg }));
  else console.error(msg);
  process.exit(1);
}

const cssFamily = JSON.stringify(fontFamily);
const cssReg = JSON.stringify(localRegular);
const cssRegNoSp = JSON.stringify(localRegular.replace(/\s+/g, ""));
const cssBold = JSON.stringify(localBold);
const cssBoldNoSp = JSON.stringify(localBold.replace(/\s+/g, "-"));

const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>H2 Font Check</title>
<style>
@font-face { font-family: ${cssFamily}; src: local(${cssBold}), local(${cssBoldNoSp}), local(${cssReg}); font-weight: 700; }
@font-face { font-family: ${cssFamily}; src: local(${cssReg}), local(${cssRegNoSp}); font-weight: 400; }
</style></head><body>
<pre id="out">PENDING</pre>
<script>
(async () => {
  const out = document.getElementById("out");
  try {
    const sample = "The quick brown fox 0123456789 WMmw";
    const loaded400 = await document.fonts.load('400 24px ${fontFamily}', sample).catch(() => []);
    const loaded700 = await document.fonts.load('700 24px ${fontFamily}', sample).catch(() => []);
    await document.fonts.ready;
    const check400 = document.fonts.check('400 24px ${fontFamily}', sample);
    const check700 = document.fonts.check('700 24px ${fontFamily}', sample);
    const faces = Array.from(document.fonts).filter((f) => f.family.replace(/["']/g, "") === ${cssFamily}).map((f) => ({ weight: f.weight, status: f.status }));
    const cv = document.createElement("canvas");
    const ctx = cv.getContext("2d");
    ctx.font = '700 32px monospace';
    const wMono = ctx.measureText(sample).width;
    ctx.font = '700 32px sans-serif';
    const wSans = ctx.measureText(sample).width;
    ctx.font = '700 32px ${cssFamily}, monospace';
    const wHandMono = ctx.measureText(sample).width;
    ctx.font = '700 32px ${cssFamily}, sans-serif';
    const wHandSans = ctx.measureText(sample).width;
    const distinctFromFallback = Math.abs(wHandMono - wMono) > 1.0 && Math.abs(wHandSans - wSans) > 1.0 && Math.abs(wHandMono - wHandSans) < 0.5;
    const ok = Boolean(check400 && check700 && loaded400.some((f) => f.status === "loaded") && loaded700.some((f) => f.status === "loaded") && distinctFromFallback);
    out.textContent = JSON.stringify({ ok, family: ${cssFamily}, local: ${cssReg}, check400, check700, faces, wMono: +wMono.toFixed(1), wSans: +wSans.toFixed(1), wHandMono: +wHandMono.toFixed(1), wHandSans: +wHandSans.toFixed(1), distinctFromFallback });
  } catch (e) {
    out.textContent = JSON.stringify({ ok: false, family: ${cssFamily}, local: ${cssReg}, check400: false, check700: false, distinctFromFallback: false, error: String(e) });
  }
})();
</script></body></html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const url = `http://127.0.0.1:${port}/`;

let result = null;
const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-font-"));
try {
  const isShell = /chrome-headless-shell/i.test(path.basename(chrome));
  const flags = [
    ...(isShell ? ["--headless"] : ["--headless=new"]),
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--no-sandbox",
    "--virtual-time-budget=3000",
    "--dump-dom",
    url,
  ];
  const r = await new Promise((resolve) => {
    const child = spawn(chrome, flags, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    const timer = setTimeout(() => { try { child.kill(); } catch {} }, 25000);
    child.stdout.on("data", (d) => { stdout += d; });
    child.stderr.on("data", (d) => { stderr += d; });
    child.on("close", (status) => { clearTimeout(timer); resolve({ status, stdout, stderr }); });
    child.on("error", (err) => { clearTimeout(timer); resolve({ status: 1, stdout, stderr: err.message }); });
  });
  const m = /<pre id="out">([\s\S]*?)<\/pre>/i.exec(r.stdout || "");
  if (!m) throw new Error(`Chrome dump-dom did not render result (exit ${r.status}): ${(r.stderr || "").slice(-300)}`);
  result = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
} finally {
  server.close();
  try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
}

if (asJson) {
  console.log(JSON.stringify({ ...result, chrome }, null, 2));
} else if (result.ok) {
  console.log(`check-font: OK — ${result.family} (${result.local}) loaded via document.fonts.check (400=${result.check400}, 700=${result.check700}, width=${result.wHandMono}px vs mono=${result.wMono}px/sans=${result.wSans}px)`);
} else {
  console.error(`MISSING FONT: ${result.family} (${result.local}) is NOT installed or failed to load (check400=${result.check400}, check700=${result.check700}, distinct=${result.distinctFromFallback}) — notes/boards/text-fit would silently fall back to system font! Install Segoe Print (segoepr.ttf / segoeprb.ttf).`);
}
process.exit(result.ok ? 0 : 2);
