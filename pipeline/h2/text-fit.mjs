#!/usr/bin/env node
// H2 — TEXT FITS THE FRAME AND READS IN TIME (owner 2026-11-24, H2-E018: 25:05 "the paper's text comes up far slower than the voice —
// it should be written before the voice finishes"; 5:47 "notes cropped, the content does not all show"; 5:31 the phone's top ran off
// the frame). For every shot with a text object (paper, phone_ui, screen, notes, word) it reports:
//   CROP   the object's sheet / phone / screen leaves the camera frame (by more than 2 % of its size) while it is on screen — the camera
//          pushed in past it or it was placed too near the edge: move it in, make it smaller, or frame wider
//   LATE   its last line is still being written after 80 % of the shot (motion ≥ 44 shrinks paper / screen `step` and word `dur`
//          by itself; older levels: write a smaller `step` / `dur`, or an earlier `at`)
//   SQUEEZE a plain paper whose rows do not fit its height (motion ≥ 44 switches it to the auto-fit layout by itself; older: `fit: true`)
// Engine pass G (2026-11-30, owner on H2-E037 41:19 "zooming into the logbook is so blurry it can't be read"): an OBJ `loupe` is checked
// like the others (CROP = its bubble leaves the frame, LATE = its lines still writing after 80 % of the shot), and two PROPOSALS (info:
// they never fail the run nor block a render — h2-gate INFO) print a ready `loupe` line for writing too small to read:
//   SMALL   a page / logbook / note / screen / writing whose letters stay under 16 px on screen while it is shown
//   PUSH    the camera pushes past ×2.5 on writing to read it (the zoomed picture goes blocky) — use a loupe and keep the camera ≤ ×2.5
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
const TEXT = new Set(["paper", "phone_ui", "screen", "notes", "word", "loupe"]);
const READ = new Set(["writing", "logbook_open", "paper", "notes", "screen", "notebook_page"]); // engine pass G: SMALL / PUSH proposals
const PROPOSE = new Set(["SMALL", "PUSH"]); // info only (exit code, h2-gate)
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
    // engine pass G: a loupe — its lines written by 80 % of the shot it starts in, its bubble inside the frame (frame px unless space "stage")
    if (o.type === "loupe") {
      let S; try { S = E.mountShot(s, dur); } catch { continue; }
      const L = (E.H2Stage.LOUPE && E.H2Stage.LOUPE.info ? E.H2Stage.LOUPE.info(S) : []).find((x) => x.id === (o.id || null) && Math.abs(x.at - at) < 1e-3) || null;
      if (!L) continue;
      const [w0, w1] = winOf(at), endW = Math.max(0, ...L.writes.map((w) => w[1]), ...L.flips.map((f) => f + 0.6));
      if (endW && endW - w0 > 0.8 * (w1 - w0)) add("LATE", at, what, `the bubble's last line / page turn ends at ${(endW - w0).toFixed(1)} s of ${(w1 - w0).toFixed(1)} s — an earlier write / flip, a smaller step`);
      if (L.space !== "stage") { const b = L.box, cut = Math.max(-b[0], b[2] - 1920, -b[1], b[3] - 1080, 0); if (cut > 2) add("CROP", at, what, `the bubble runs ${Math.round(cut)} px off the frame (x ${Math.round((b[0] + b[2]) / 2)}, y ${Math.round((b[1] + b[3]) / 2)}, ${Math.round(b[2] - b[0])} × ${Math.round(b[3] - b[1])})`); }
      continue;
    }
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
// ---- engine pass G (G3): SMALL / PUSH — writing too small to read, or a camera pushed past ×2.5 to read it → a ready `loupe` line
const r0 = (v) => Math.round(v);
function letterPx(o, ob) { // the letters' cap height in stage px (null = unknown)
  const W = (ob && ob.o && ob.o._wr) || o._wr;
  if (W) return W.Lay.size * (W.TL.ST[0] ? W.TL.ST[0].k : 1);
  if (o.type === "paper" || o.type === "notes") return (o.size || 30) * 0.72 * (o.s ?? 1);
  if (o.type === "screen" && Array.isArray(o.quad) && o.quad.length >= 2) return (o.size || 32) * 0.7 * Math.hypot(o.quad[1][0] - o.quad[0][0], o.quad[1][1] - o.quad[0][1]) / 400;
  return null;
}
function centreOf(o) {
  const Q = o.quad4 || o.quad;
  if (Array.isArray(Q) && Q.length >= 3) { const P = Q.length === 3 ? [Q[0], Q[1], [Q[1][0] + Q[2][0] - Q[0][0], Q[1][1] + Q[2][1] - Q[0][1]], Q[2]] : Q; return [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length]; }
  return Number.isFinite(o.x) ? [o.x, o.y ?? 540] : null;
}
function loupeFor(o, from, at, until) {
  const L = { type: "loupe", from: from.map(r0), at: Math.round(Math.max(0, at) * 100) / 100 };
  if (until != null) L.until = Math.round(until * 100) / 100;
  if (o.type === "logbook_open") L.content = { kind: "logbook", left: { text: (o.left && o.left.text) || "", hand: (o.left && o.left.hand) || "adult" }, right: { text: (o.right && o.right.text) || "", hand: (o.right && o.right.hand) || "adult" } };
  else if (o.type === "paper" || o.type === "notes") L.content = { kind: "page", ...(o.title ? { title: o.title } : {}), lines: o.lines || [] };
  else if (o.type === "screen") { const c = centreOf(o) || from; L.content = { kind: "object", box: [r0(c[0] - 90), r0(c[1] - 60), r0(c[0] + 90), r0(c[1] + 60)], objects: [{ ...Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith("_"))), at: undefined, until: undefined }] }; } // engine-attached `_stage` etc. are circular (H2-E041)
  else L.content = { kind: "page", text: String(o.text || ""), margin: false };
  return L;
}
const firstLine = (v) => String(v).split(/\r?\n/)[0];
for (const s of collapseTakes(plan.shots)) {
  if (!s.stage || !s.stage.plate || (s.layout && s.layout !== "full")) continue;
  if (only && !(s.takeShots ? s.takeShots.some((x) => only.has(x.id)) : only.has(s.id))) continue;
  if (part && s.story_part !== part) continue;
  if (!(s.stage.objects || []).some((o) => READ.has(o.type))) continue;
  const dur = Math.max(0.2, s.end - s.start);
  const add = (code, t, what, msg) => out.push({ code, id: takeIdAt(s, t), t: s.start + t, what, msg });
  let S; try { S = E.mountShot(s, dur); } catch { continue; }
  const loupes = (s.stage.objects || []).filter((o) => o.type === "loupe" && Array.isArray(o.from));
  // the things to read: the plan's text objects + the page writing a logbook_open made at mount (one row per logbook)
  const pageOf = (x) => S.objs.find((L) => L.o.type === "logbook_open" && [L.o.left, L.o.right].some((W) => W && W.text && W.text === x.o.text));
  const items = [];
  for (const ob of S.objs) {
    const o = ob.o; if (!READ.has(o.type)) continue;
    if (o.type === "logbook_open") {
      const pages = S.objs.filter((x) => x.o.type === "writing" && x.o._wr && x.o.text && pageOf(x) === ob), px = pages.map((x) => letterPx(x.o, x)).filter(Number.isFinite);
      if (px.length) items.push({ o, px: Math.min(...px) });
      continue;
    }
    if (o.type === "writing" && (!o.text || pageOf(ob))) continue; // a logbook's page: listed with its logbook
    if ((o.type === "paper" || o.type === "screen" || o.type === "notes") && !(o.lines || []).length && !o.title) continue;
    items.push({ o, px: letterPx(o, ob) });
  }
  for (const { o, px } of items) {
    const c = centreOf(o); if (!c || !Number.isFinite(px)) continue;
    if (loupes.some((L) => Math.hypot(L.from[0] - c[0], L.from[1] - c[1]) < 80)) continue; // it has its bubble already
    const at = num(o.at, dur), until = o.until != null ? num(o.until, dur) : dur;
    let zMax = 0, inMid = false, tz = at;
    for (let t = Math.max(0, at + 0.2); t <= Math.min(dur, until) - 0.05; t += 0.25) {
      try { E.render(S, t, s.start + t); } catch { break; }
      const R = camRect(S), z = R.z, r = R.r;
      if (c[0] < r[0] || c[0] > r[2] || c[1] < r[1] || c[1] > r[3]) continue; // not in the frame now
      if (z > zMax) { zMax = z; tz = t; }
      if (z > 2.5 && Math.abs(c[0] - (r[0] + r[2]) / 2) < 0.3 * (r[2] - r[0]) && Math.abs(c[1] - (r[1] + r[3]) / 2) < 0.3 * (r[3] - r[1])) inMid = true;
    }
    if (!zMax) continue;
    const what = firstLine((o.left && o.left.text) || o.title || (o.lines && o.lines[0]) || o.text || o.type), line = JSON.stringify(loupeFor(o, c, at + 0.3, o.until != null ? until : null));
    if (inMid) add("PUSH", tz, what, `the camera pushes to ×${zMax.toFixed(1)} on the ${o.type} to read it (a zoomed plate goes blocky) — keep the camera ≤ ×2.5 and use a loupe: ${line}`);
    else if (px * zMax < 16) add("SMALL", tz, what, `letters ${(px * zMax).toFixed(0)} px on screen (< 16) — if the voice reads it, use a loupe: ${line}`);
  }
}
out.sort((a, b) => a.t - b.t);
for (const o of out) console.log(`${o.code.padEnd(8)} ${o.id.padEnd(14)} ${mmss(o.t)}  ${String(o.what).slice(0, 26).padEnd(26)} ${o.msg}`);
const bad = out.filter((o) => !PROPOSE.has(o.code)), prop = out.filter((o) => PROPOSE.has(o.code));
const cnt = (L) => Object.entries(L.reduce((m, o) => ((m[o.code] = (m[o.code] || 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(" · ");
console.log(`text-fit: ${bad.length ? cnt(bad) : "clean"}${prop.length ? ` (proposals: ${cnt(prop)} — a loupe for writing too small to read)` : ""}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(out, null, 1));
process.exit(bad.length && !args.includes("--report") ? 1 : 0);
