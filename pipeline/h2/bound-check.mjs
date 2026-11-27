#!/usr/bin/env node
// H2 — RESTRAINTS gate (2026-11-24, restraints pass; guide pipeline/h2/guide/restraints.md). Mounts every shot with a bound actor or a
// restraint step in the engine (engine-node) and reports:
//   PROP    a bound actor is given a prop (prop / prop2 on the actor or a step) while its hands are tied — the engine drops it
//   CHAIN   a living actor's go runs past its chain / tie (the engine stops it at the end; write the go to the limit, or `snap: true`
//           on the go when the jerk is meant); a go of an actor tied to a chair (dropped)
//   FREE    hands / chain / ankles freed with no free / slip_out step — inside a shot (a `bound` step) or between two shots in a row
//           (bound at the end of one, not at the start of the next, same part and plate / scene); a free with nothing bound
//   SWITCH  hands front ↔ back with no step_through / new cuffing — inside a shot or between two shots in a row
//   BLOW    a blow tied hands cannot make (a punch, a weapon blow, a combo) — the engine maps it (front: joined fists / kick, back:
//           head / kick / shoulder); write the mapped blow
//   SPEED   a shackled actor walks faster than a shuffle (> 75 units/s)
//   NOTE    other engine notes (a step without a target, a knife on cuffs, slipping cuffs …)
// One line per finding: code, shot, mm:ss, who, detail. Exit 1 when any is found (unless --report).
//   node pipeline/h2/bound-check.mjs <ep dir> [--part N] [--file <part / demo json>] [--check] [--shots a,b] [--report] [--json out.json]
// --check: the part files' stages over shots.json in memory (what h2-merge would make), like fight-read.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t]));
if (args.includes("--check")) {
  const pdir = path.join(dir, "h2", "parts");
  for (const f of fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f))) for (const q of JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8")).shots || []) {
    const t = byId[q.id]; if (t && q.stage !== undefined) t.stage = q.stage;
  }
}
let shots = plan.shots;
if (opt("file")) shots = JSON.parse(fs.readFileSync(path.resolve(dir, opt("file")), "utf8")).shots.map((s) => ({ ...(byId[s.id] || {}), ...s }));
const part = opt("part") ? +opt("part") : null, only = opt("shots") ? new Set(opt("shots").split(",")) : null;
const STEPK = ["bound", "cuff", "zip_tie", "chain_to", "lead_prisoner", "free", "slip_out", "step_through"];
const newTie = (w) => w && typeof w === "object" && (w.how || w.to || w.hands || w.by || w.point);
const castB = (who) => { const [id, v] = String(who || "").split("@"), c = ((CAST.characters || {})[id]) || null; return !!(c && (c.bound !== undefined || (v && c.variants && c.variants[v] && c.variants[v].bound !== undefined))); };
const has = (s) => (s.stage.actors || []).some((a) => a.bound !== undefined || castB(a.who) || (s.stage.bound && s.stage.bound[a.key || String(a.who || "").split("@")[0]] !== undefined) || (a.do || []).some((q) => q && (STEPK.some((k) => q[k] !== undefined) || newTie(q.tie_hands))));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const E = loadEngine(dir), CAST = E.ctx.H2_DATA.cast || {};
const out = [], ends = []; // ends: per shot in order { s, sum, keys }
let n = 0;
for (const s of takeView(shots, byId)) {
  if (!s.stage || !s.stage.plate || (s.layout && s.layout !== "full")) continue;
  if (only && !(s.takeShots ? s.takeShots.some((x) => only.has(x.id)) : only.has(s.id))) continue;
  if (part && s.story_part !== part) continue;
  const keys = new Set((s.stage.actors || []).map((a) => a.key || String(a.who || "").split("@")[0]));
  if (!has(s)) { ends.push({ s, sum: {}, keys }); continue; }
  n++;
  const d = Math.max(0.2, (s.end ?? 4) - (s.start ?? 0));
  let S; try { S = E.mountShot(s, d); } catch (e) { out.push({ code: "ERROR", id: s.id, t: s.start || 0, who: "", msg: String(e.message).slice(0, 120) }); continue; }
  const add = (code, who, t, msg) => out.push({ code, id: t != null ? takeIdAt(s, t) : s.id, t: (s.start || 0) + (t || 0), who, msg });
  for (const w of S._rswarn || []) {
    const m = /^(CHAIN|FREE|BLOW|SPEED) (\S+?):\s*(.*)$/.exec(w), tm = /at ([\d.]+)/.exec(w);
    if (m) add(m[1], m[2], tm ? +tm[1] : 0, m[3]);
    else if (/hands \w+ → \w+ at/.test(w)) add("SWITCH", w.split(":")[0], tm ? +tm[1] : 0, w.slice(w.indexOf(":") + 2));
    else add("NOTE", w.split(":")[0], tm ? +tm[1] : 0, w.slice(w.indexOf(":") + 2));
  }
  // PROP: a written prop in tied hands
  const R = E.H2Stage.RST;
  for (const A of S.list) {
    if (!A._rs) continue;
    const props = [{ t: 0, p: A.prop, k: "prop" }, { t: 0, p: A.prop2, k: "prop2" }, ...(A.do || []).filter((q) => q.prop !== undefined || q.prop2 !== undefined).map((q) => ({ t: q.t, p: q.prop !== undefined ? q.prop : q.prop2, k: q.prop !== undefined ? "prop" : "prop2" }))];
    for (const x of props) {
      if (!x.p) continue;
      const st = R.state(A, x.t + 0.05);
      if (st && st.hands !== "none") add("PROP", A.key, x.t, `${x.k} ${typeof x.p === "string" ? x.p : x.p.type} in hands tied ${st.hands} (${st.by}) — dropped by the engine`);
    }
  }
  ends.push({ s, sum: R.summary(S, d), keys });
}
// between shots: the same actor in two shots in a row of one part (and plate or scene)
for (let i = 1; i < ends.length; i++) {
  const a = ends[i - 1], b = ends[i];
  if (a.s.story_part !== b.s.story_part) continue;
  if (a.s.scene != null && b.s.scene != null && a.s.scene !== b.s.scene) continue; // another scene: a time skip
  if (a.s.stage.plate !== b.s.stage.plate && (a.s.scene == null || a.s.scene !== b.s.scene)) continue;
  for (const [k, e] of Object.entries(a.sum)) {
    if (!b.keys.has(k) || !e.end) continue;
    const st = b.sum[k] ? b.sum[k].start : null, A0 = e.end;
    const add = (code, msg) => out.push({ code, id: b.s.id, t: b.s.start || 0, who: k, msg });
    if (A0.hands !== "none" && (!st || st.hands === "none")) add("FREE", `hands tied ${A0.hands} at the end of ${a.s.id}, free here with no free / slip_out step`);
    else if (A0.hands !== "none" && st && st.hands !== A0.hands) add("SWITCH", `hands ${A0.hands} at the end of ${a.s.id}, ${st.hands} here with no step_through`);
    if (A0.to && (!st || !st.to)) add("FREE", `chained / tied to a ${A0.to.anchor} at the end of ${a.s.id}, loose here`);
    if (A0.ankles && (!st || !st.ankles)) add("FREE", `ankles shackled at the end of ${a.s.id}, free here`);
  }
}
out.sort((a, b) => a.t - b.t);
const real = out.filter((r) => r.code !== "NOTE");
for (const r of out) console.log(`${r.code.padEnd(6)} ${r.id}  ${mmss(r.t)}  ${r.who}  ${r.msg}`);
console.log(real.length ? `bound-check: ${real.length} issue(s) in ${n} shot(s) with restraints${out.length > real.length ? ` (+ ${out.length - real.length} note(s))` : ""}` : `bound-check: clean (${n} shot(s) with restraints${out.length ? `, ${out.length} note(s)` : ""})`);
if (opt("json")) fs.writeFileSync(path.resolve(opt("json")), JSON.stringify(out, null, 1));
process.exit(real.length && !args.includes("--report") ? 1 : 0);
