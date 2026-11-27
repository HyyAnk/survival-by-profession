#!/usr/bin/env node
// push-check.mjs — the crowd-push gate (motion 48, 2026-11-24; guide/crowd-push.md). Every shot with something solid in it (a pushable — the
// kit types, OBJ `pushable`, any object with `pushable` —, furniture / crush_rail / barrier / fence, a plates_meta pushable or obstacle on its
// plate) is mounted in the engine and checked:
//   CROSS  a crowd member / an actor walks THROUGH a standing solid thing: a plates_meta obstacle below motion 48 (only motion 48 holds crowds
//          at every obstacle), furniture / crush_rail / barrier / fence without `pushable`, or an actor (never held) through a standing
//          pushable that is not light — give the thing `pushable` (it holds the crowd, then gives), raise the shot to motion 48, route the
//          path round it, or a `cross` / `climb` step (guide/climbing.md)
//   STAND  a thing that fell in a shot stands again in a later shot of the same scene on the same plate (carry.mjs writes `stage.pushDown`
//          when cast.json carry: 1; a written `down: false` / a missing carry stands it up)
//   HEAVY  a heavy thing toppled by one walker / one shove (it should only rock): more pressers, `force: true` on the step, or a lighter `mass`
//   WARN   the engine's own warnings (an unknown plates_meta pushable name …)
// Usage: node pipeline/h2/push-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--report] [--json <out>]
// Clean = the summary line only.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { isPushable, pushKey } from "./push-lib.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a)) || args[0];
if (!dir) { console.error("usage: push-check.mjs <ep dir> [--part N | --file <part file>] [--report] [--json <out>]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null), JOUT = opt("--json", null);
const rj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const cast = rj(path.join(dir, "h2", "cast.json"), {});
const plan = rj(path.join(dir, "shots.json"), { shots: [] });
const plates = rj(path.join(dir, "h2", "plates_meta.json"), {});
const meta = new Map((plan.shots || []).map((s) => [s.id, s]));
const fmt = (t) => (t == null ? "?" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);

let shots;
if (PART || FILE) {
  const files = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f) && +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
  shots = files.flatMap((f) => (rj(path.isAbsolute(f) ? f : path.join(dir, f), { shots: [] }).shots || []).map((s) => ({ ...(meta.get(s.id) || {}), ...s })));
} else shots = (plan.shots || []).slice();
shots = takeView(shots, Object.fromEntries(meta));
shots = shots.filter((s) => s.stage && s.stage.plate && s.stage.look !== "recap").sort((a, b) => (a.start ?? 0) - (b.start ?? 0));

const SOLID = /^(furniture|crush_rail|barrier|fence)$/;
const relevant = (s) => {
  const st = s.stage, pm = plates[st.plate] || {};
  if ((st.objects || []).some((o) => isPushable(o) || SOLID.test(o && o.type))) return true;
  if ((pm.pushables && Object.keys(pm.pushables).length) || (pm.obstacles && Object.keys(pm.obstacles).length) || st.obstacles) return (st.crowd || []).length > 0 || (st.actors || []).length > 0;
  return false;
};
const todo = shots.filter(relevant);
if (!todo.length) { console.log("push-check: nothing to push (no pushables / obstacles with people near them)"); if (JOUT) fs.writeFileSync(JOUT, "[]"); process.exit(0); }

const E = loadEngine(dir);
const rows = [];
const add = (code, s, obj, msg) => rows.push({ code, id: s.id, vt: fmt(s.start), obj, msg });
const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0)) || 4;
let prevEnd = null; // { plate, scene, fallen: Map(key → shot id) }
for (const s of todo) {
  let S;
  try { S = E.mountShot(s, durOf(s)); } catch (e) { add("WARN", s, "-", `engine error: ${String(e && e.message || e).slice(0, 140)}`); continue; }
  const P = E.H2Stage.PUSH;
  const rep = P.report(S), cross = P.crossings(S), warns = P.warn(S);
  // CROSS: one line per (thing, who), the first time
  const seen = new Set();
  for (const c of cross) { const k = `${c.obj}|${c.who.replace(/#\d+$/, "")}`; if (seen.has(k)) continue; seen.add(k); const n = cross.filter((x) => x.obj === c.obj && x.who.replace(/#\d+$/, "") === c.who.replace(/#\d+$/, "")).length; add("CROSS", s, c.obj, `${c.who.replace(/#\d+$/, "")}${n > 1 ? ` (${n} of them)` : ""} walks through standing ${c.obj} at ${c.t.toFixed(2)} s — give it \`pushable\` (holds them, then gives), motion 48, route round it, or a cross step`); }
  // HEAVY
  for (const r of rep) if (r.mass === "heavy" && r.fell && !r.down0 && (r.heavyOne || (r.cause === "press" && r.maxPress <= 2.5))) add("HEAVY", s, r.obj, `heavy ${r.kind} goes over with ${r.cause === "press" ? `a press of ${r.maxPress}` : `one ${r.cause}`} — it should only rock: more pressers, \`force: true\`, or a lighter mass`);
  for (const w of warns) add("WARN", s, "-", w);
  // STAND: against the shot before in the same scene / plate
  const fallenNow = new Map();
  for (const r of rep) { const key = r.obj || r.name; if (!key) continue; const e = r.end || {}; if (e.ang > 45 || e.burst || e.collapse) fallenNow.set(key, true); }
  if (prevEnd && prevEnd.plate === s.stage.plate && prevEnd.scene === s.scene) {
    for (const [key, from] of prevEnd.fallen) {
      const o = (s.stage.objects || []).find((q) => pushKey(q) === key);
      if (!o && !(s.stage.motion >= 48 || cast.motion >= 48)) continue; // not in this shot
      const r = rep.find((q) => (q.obj || q.name) === key);
      const carried = (s.stage.pushDown || []).some((q) => (typeof q === "string" ? q : q && q.key) === key) || (o && o.down === true) || (!!cast.carry && !(o && o.down === false));
      if (r && !r.down0 && !carried) add("STAND", s, key, `${key} fell in ${from} and stands again here — \`down: true\` (or cast.json carry: 1 → carry.mjs writes stage.pushDown)`);
    }
  }
  const keepFallen = prevEnd && prevEnd.plate === s.stage.plate && prevEnd.scene === s.scene ? new Map(prevEnd.fallen) : new Map();
  for (const k of fallenNow.keys()) keepFallen.set(k, s.id);
  prevEnd = { plate: s.stage.plate, scene: s.scene, fallen: keepFallen };
}
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
const by = {}; for (const r of rows) by[r.code] = (by[r.code] || 0) + 1;
for (const r of rows) console.log(`${r.code.padEnd(6)} ${r.id} ${r.vt} ${r.obj}: ${r.msg}`);
console.log(rows.length ? `push-check: ${rows.length} problem(s) in ${todo.length} shot(s) — ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ")}` : `push-check: clean (${todo.length} shot(s))`);
