// Muse2API client (local Muse2API Studio, OpenAI-style): same generateImage() result shape as imgstudio.mjs, so the
// pipeline can draw an episode through Muse. Selected per episode by episode.json → image_backend: "muse" (or the env
// SBP_IMAGE_BACKEND=muse). One lane per Muse account that is on and has a cookie (Muse runs one job per account).
// Config: channel.config.json → image.muse { base_url, dir, attempts, timeout_s }.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, loadConfig, sleep, log } from "./common.mjs";

export const cfg = { base_url: "http://127.0.0.1:18610", dir: "Muse2API_VI_Portable_1.6.8", attempts: 3, timeout_s: 600, ...(loadConfig().image.muse || {}) };
const museDir = path.resolve(ROOT, cfg.dir);
const ROLE = { character: "character", creature: "character", plate: "scene", location: "scene" };
const MAX_REF_BYTES = 4.5 * 1024 * 1024;

function apiKey() {
  if (process.env.MUSE2API_KEY) return process.env.MUSE2API_KEY;
  const env = path.join(museDir, ".env");
  const line = fs.existsSync(env) && fs.readFileSync(env, "utf8").split(/\r?\n/).find((l) => l.startsWith("MUSE2API_KEY="));
  if (!line) throw new Error(`No Muse2API key: set MUSE2API_KEY or keep ${env}`);
  return line.slice("MUSE2API_KEY=".length).trim();
}

/** accounts that are on and have a cookie = jobs Muse runs at once */
export function museLanes() {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(museDir, "data", "accounts.json"), "utf8"));
    const list = Array.isArray(raw) ? raw : raw.accounts || Object.values(raw);
    return Math.max(1, list.filter((a) => a.enabled !== false && a.cookies).length);
  } catch {
    return 1;
  }
}

export async function call(method, p, body) {
  const res = await fetch(cfg.base_url + p, {
    method,
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${text.slice(0, 300)}`), { status: res.status });
  return JSON.parse(text);
}

// a reference over Muse's 5 MB limit is sent as a smaller jpg
export function dataUrl(p) {
  let file = p;
  if (fs.statSync(p).size > MAX_REF_BYTES) {
    file = path.join(path.dirname(p), `.muse_ref_${path.basename(p, path.extname(p))}.jpg`);
    spawnSync("ffmpeg", ["-v", "error", "-y", "-i", p, "-vf", "scale='min(2048,iw)':-2", "-q:v", "4", file]);
  }
  const ext = path.extname(file).toLowerCase();
  const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

// Muse answers webp (or png): the pipeline keeps every picture as .jpg
async function save(url, outPath) {
  const res = await fetch(url.startsWith("http") ? url : cfg.base_url + url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmp = outPath + ".muse" + path.extname(new URL(url, cfg.base_url).pathname);
  fs.writeFileSync(tmp, buf);
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", tmp, "-q:v", "2", outPath], { encoding: "utf8" });
  fs.rmSync(tmp, { force: true });
  if (r.status !== 0) throw new Error(`jpg convert failed: ${r.stderr}`);
  // 2026-11-18: from 00:29 UTC Muse returned 498×280 preview webps on every account (H2-E019 plates) — never keep a
  // preview: below MIN_WIDTH the picture is a failure, and the rest of this run skips Muse (straight to the imgstudio fallback)
  const pr = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", outPath], { encoding: "utf8" });
  const [w, h] = String(pr.stdout || "").trim().split(",").map(Number);
  if (w && w < MIN_WIDTH) {
    fs.rmSync(outPath, { force: true });
    museThumbOnly = true;
    throw Object.assign(new Error(`Muse returned a ${w}×${h} preview (< ${MIN_WIDTH} px wide)`), { small: true });
  }
  return fs.statSync(outPath).size;
}
const MIN_WIDTH = 1000;
let museThumbOnly = false;

// Muse follows the channel boilerplate very literally (H1-E006 QA): the W01 zombie "ragged accessory (a cap…)" put
// Otto's flat cap on zombies, and the generic framing line added figures to empty plates and diagrams.
function museTune(prompt) {
  let p = prompt.replace(/at most one ragged accessory \(a cap, a torn tie, a bandage\)/, "at most one ragged accessory (a torn tie or a bandage); zombies are always bareheaded, never a hat or cap, and wear NO clothes: bare stick bodies like the reference sheet, never shirts, jackets or rags");
  const scene = (p.match(/Scene: ([\s\S]*?)(?:\n|$)/) || [])[1] || "";
  if (/No main characters in this image\./.test(p) && /\b(no people|no figures?|nobody|no one|empty|no hands)\b/i.test(scene))
    p += "\nIMPORTANT: this picture has NO people and NO zombies at all: no stick figures, heads or hands anywhere.";
  return p;
}

/** job = imgstudio job + refRoles?: string[] (character | creature | plate | location, same order as refs) */
export async function generateImageMuse(j) {
  const refs = (j.refs || []).slice(0, 8);
  const prompt = museTune(typeof j.prompt === "function" ? j.prompt(refs.length) : j.prompt);
  const reasons = [];
  if (museThumbOnly) return { ok: false, reasons: ["Muse returns preview-size pictures only (this run)"] };
  for (let attempt = 1; attempt <= cfg.attempts; attempt++) {
    if (museThumbOnly) break;
    try {
      const body = { prompt, aspect_ratio: j.aspect || "16:9", prompt_language: "en" };
      if (refs.length) {
        body.reference_images = refs.map(dataUrl);
        body.reference_roles = refs.map((_, i) => ROLE[j.refRoles?.[i]] || "reference");
      }
      const task = await call("POST", "/v1/images/tasks", body);
      const t0 = Date.now();
      let t;
      for (;;) {
        await sleep(5000);
        t = await call("GET", `/v1/images/tasks/${task.id}`);
        if (t.status === "completed" || t.status === "failed") break;
        if (Date.now() - t0 > cfg.timeout_s * 1000) throw new Error(`no result after ${cfg.timeout_s}s`);
      }
      if (t.status === "failed") throw new Error(t.error || "failed");
      const bytes = await save(t.url || t.result.url, j.outPath);
      return { ok: true, provider: "Muse", provider_id: "muse-image", image_id: task.id, cost_vnd: 0, reused: false, bytes, refs_used: refs.length, key: null, fallback_used: false, reasons, account: t.account };
    } catch (e) {
      reasons.push(`Muse #${attempt}: ${e.message}`);
      log(`  ! ${path.basename(j.outPath)} Muse attempt ${attempt} failed: ${e.message}`);
      // 429 = Muse's queue is full: wait longer before the next try
      if (attempt < cfg.attempts) await sleep((e.status === 429 ? 30000 : 8000) * attempt);
    }
  }
  return { ok: false, reasons };
}
