#!/usr/bin/env node
// H2 — TEXT FITS THE FRAME AND READS IN TIME (owner 2026-11-24, H2-E018: 25:05 "the paper's text comes up far slower than the voice —
// it should be written before the voice finishes"; 5:47 "notes cropped, the content does not all show"; 5:31 the phone's top ran off
// the frame). For every shot with a text object (paper, phone_ui, screen, notes, word) it reports:
//   CROP   the object's sheet / phone / screen leaves the camera frame (by more than 2 % of its size) while it is on screen — the camera
//          pushed in past it or it was placed too near the edge: move it in, make it smaller, or frame wider
//   LATE   its last line is still being written after 80 % of the shot (motion ≥ 44 shrinks paper / screen `step` and word `dur`
//          by itself; older levels: write a smaller `step` / `dur`, or an earlier `at`)
//   SQUEEZE a plain paper whose rows do not fit its height (motion ≥ 44 switches it to the auto-fit layout by itself; older: `fit: true`)
//   node pipeline/h2/text-fit.mjs <ep dir> [--part N] [--shots a,b] [--report] [--json out.json]     exit 1 when any (unless --report)
import fs from "node:fs";
import path from "node:path";
import { loadEngine, camRect } from "./engine-node.mjs";
import { collapseTakes, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
const cast = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, "h2", "cast.json"), "utf8")); } catch { return {}; } })();
const part = opt("part") ? +opt("part") : null, only = opt("shots") ? new Set(opt("shots").split(",")) : null;
const TEXT = new Set(["paper", "phone_ui", "screen", "notes", "word"]);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const num = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v || 0);
// the object's box in stage px (null = no fixed box: a quad-mapped screen, a hud overlay)
function boxOf(o) {
  if (o.hud || o.quad4 || o.quad) return null;
  if (o.type === "paper" || o.type === "notes") {
    const s = o.s ?? 1, w = (o.w || 520) * s, h = (o.h || 380) * s, a = ((o.rot || 0) * Math.PI) / 180;
    const W = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), H = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
    return [o.x - W / 2, o.y - H / 2, o.x + W / 2, o.y + H / 2];
  }
  if (o.type === "phone_ui") { const x = o.x ?? 1380, y = o.y ?? 560, w = o.w || 430, h = w * 2.02; return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; }
  if (o.type === "screen" && Number.isFinite(o.x) && Number.isFinite(o.y)) { const w = o.w || 600, h = o.h || 340; return [o.x, o.y, o.x + w, o.y + h]; }
  return null;
}
const E = loadEngine(dir), out = [];
for (const s of collapseTakes(plan.shots)) {
  if (!s.stage || !s.stage.plate || (s.layout && s.layout !== "full")) continue;
  if (only && !(s.takeShots ? s.takeShots.some((x) => only.has(x.id)) : only.has(s.id))) continue;
  if (part && s.story_part !== part) continue;
  const objs = (s.stage.objects || []).filter((o) => TEXT.has(o.type)); if (!objs.length) continue;
  const dur = Math.max(0.2, s.end - s.start), m44 = (cast.motion || 0) >= 44 || (s.stage.motion || 0) >= 44;
  const add = (code, t, what, msg) => out.push({ code, id: takeIdAt(s, t), t: s.start + t, what, msg });
  // the window of the shot a text starts in (a take: that shot's own [off, off + dur), not the whole take) — LATE reads against it
  const winOf = (t) => { const L = s.takeShots; if (!L) return [0, dur]; let k = 0; for (let i = 0; i < L.length; i++) if (t >= L[i].off - 1e-4) k = i; return [L[k].off, L[k].off + ((L[k].end ?? 0) - (L[k].start ?? 0))]; };
  for (const o of objs) {
    const at = num(o.at, dur), until = o.until != null ? num(o.until, dur) : dur, what = o.title || o.from || (o.lines && o.lines[0]) || o.text || o.type;
    // LATE / SQUEEZE (what the engine will draw: motion 44 fixes both by itself)
    if (!m44 && (o.type === "paper" || o.type === "screen")) {
      const n = (o.lines || []).length + (o.title ? 1 : 0), step = o.step || (o.type === "paper" ? 0.6 : 0.35), end = at + 0.3 + (n - 0.1) * step;
      const [w0, w1] = winOf(at), wd = w1 - w0;
      if (n && end - w0 > 0.8 * wd) add("LATE", at, what, `the last line is written at ${(end - w0).toFixed(1)} s of ${wd.toFixed(1)} s — step ${step} → ≤ ${Math.max(0.3, (0.7 * wd - (at - w0) - 0.3) / (n - 0.1)).toFixed(2)}`);
      if (o.type === "paper" && !o.fit && 60 + (n - 1) * 46 + 22 > (o.h || 380)) add("SQUEEZE", at, what, `${n} rows need ${60 + (n - 1) * 46 + 22} px, the sheet is ${o.h || 380} — fit: true or a taller sheet`);
    }
    if (!m44 && o.type === "word") { const [w0, w1] = winOf(at); if (at + (o.dur || 1.5) - w0 > 0.85 * (w1 - w0)) add("LATE", at, what, `written until ${(at + (o.dur || 1.5) - w0).toFixed(1)} s of ${(w1 - w0).toFixed(1)} s`); }
    // CROP: sample the camera while the object is on
    const B = boxOf(o); if (!B) continue;
    let S; try { S = E.mountShot(s, dur); } catch { continue; }
    let worst = 0, wt = 0;
    for (let t = Math.max(0, at + 0.3); t <= Math.min(dur, until) - 0.05; t += 0.25) {
      try { E.render(S, t, s.start + t); } catch { break; }
      const r = camRect(S).r, bw = B[2] - B[0], bh = B[3] - B[1];
      const cut = Math.max((r[0] - B[0]) / bw, (B[2] - r[2]) / bw, (r[1] - B[1]) / bh, (B[3] - r[3]) / bh, 0);
      if (cut > worst) { worst = cut; wt = t; }
    }
    if (worst > 0.02) add("CROP", wt, what, `${Math.round(worst * 100)} % of the ${o.type === "phone_ui" ? "phone" : o.type} is outside the frame — move it in (x ${Math.round(o.x)}, y ${Math.round(o.y)}), make it smaller or frame wider`);
  }
}
out.sort((a, b) => a.t - b.t);
const by = {}; for (const o of out) by[o.code] = (by[o.code] || 0) + 1;
for (const o of out) console.log(`${o.code.padEnd(8)} ${o.id.padEnd(14)} ${mmss(o.t)}  ${String(o.what).slice(0, 26).padEnd(26)} ${o.msg}`);
console.log(`text-fit: ${out.length ? Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(out, null, 1));
process.exit(out.length && !args.includes("--report") ? 1 : 0);
