// Plate lock (owner 2026-10-17): a `base` variant keeps the base picture pixel-identical except where the story changed
// (pose, light, an object). Runs pipeline/plate_lock.py; the raw redraw is kept in <dir>/_raw/ for inspection.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PY = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "plate_lock.py");

/** Lock `out` (a fresh redraw) onto `basePath` in place. Returns {mode, changed, aligned} or {mode:"error"}. */
export function lockToPlate(basePath, out, { whole = 0.55, thresh = 26, mode = "align" } = {}) {
  if (!fs.existsSync(basePath) || !fs.existsSync(out)) return { mode: "error", error: "missing file" };
  const rawDir = path.join(path.dirname(out), "_raw");
  fs.mkdirSync(rawDir, { recursive: true });
  const raw = path.join(rawDir, path.basename(out));
  fs.copyFileSync(out, raw);
  const r = spawnSync("python", [PY, basePath, raw, out, "--mask", raw.replace(/\.jpg$/, "_mask.png"), "--whole", String(whole), "--thresh", String(thresh), "--mode", mode], { encoding: "utf8" });
  if (r.status !== 0) {
    fs.copyFileSync(raw, out);
    return { mode: "error", error: (r.stderr || "").slice(-300) };
  }
  try {
    return JSON.parse(r.stdout.trim().split("\n").pop());
  } catch {
    return { mode: "error", error: r.stdout.slice(-200) };
  }
}
