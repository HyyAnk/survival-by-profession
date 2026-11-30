// H2 — small fire / cooking gate (2026-11-24, guide/small-fires.md): do the shots' small fires, stoves, candles, lanterns and pots make sense?
//   node pipeline/h2/fire-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json | --demo <file.json>] [--json out] [--report] [--verbose]
// Mounts every shot that has a campfire / stove / candle / lantern / pot / kettle / pan / can / roast_stick / burn_item or a small-fire step
// through the engine (so it sees what the video will SHOW: steps expanded, fires' levels over time) and flags:
//   LIGHT_NOSRC  a `light` step with no flame in that hand (no match / lighter / ferro struck just before, no lit torch) and no lit `from`
//   LIT_NOSTEP   a campfire that catches inside the shot (laid / out → smoke / flame / blaze) with no `light` step on it
//   STEAM_OFF    a pot / kettle / pan / can that simmers / boils but sits on nothing (no `on_fire`) and is not held
//   STEAM_COLD   a vessel that boils on a stove / fire that is not lit then
//   HOT_HANDLE   a hot vessel taken with `cloth: false`
//   NOTARGET / NOFIRE  a step's target (fire / pot / candle …) is not in the shot
//   LIGHT_FAR    a torch dipped into a ground fire from too near / too far (the rag would miss the flames) or facing away
//   STATE       the same fire / stove / candle / lantern / pot changes state across a cut of one place (same plate, same scene: the end of
//                one shot vs the start of the next) with no action at the start of the next shot and no time skip in its line — carry.mjs
//                carries it (cast.json carry: 1), or write the state the line means
// Exit 1 on any of them. h2-merge runs it on the whole episode (h2/fire_check.json).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { readJson, writeJson, parseArgs } from "../lib/common.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { loadEngine } = await import(pathToFileURL(path.join(HERE, "engine-node.mjs")).href);
const E = loadEngine(dir);
const SF = E.H2Stage.SF;
const sp = path.join(dir, "shots.json"), plan = fs.existsSync(sp) ? readJson(sp) : { shots: [] };
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots;
if (args.demo) shots = readJson(path.resolve(String(args.demo))).shots;
else if (args.file) shots = readJson(path.resolve(dir, String(args.file))).shots.map((s) => ({ ...byId[s.id], ...s }));
else if (args.part != null) {
  const f = path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  shots = fs.existsSync(f) ? readJson(f).shots.map((s) => ({ ...byId[s.id], ...s })) : plan.shots.filter((s) => +s.story_part === +args.part);
} else shots = plan.shots;
shots = takeView(shots, byId);
shots = shots.filter((s) => s && s.stage && s.stage.plate && s.stage.look !== "recap");
const TYPES = new Set(SF.TYPES), STEPS = SF.STEPS;
const mine = (s) => (s.stage.objects || []).some((o) => o && TYPES.has(o.type)) || (s.stage.actors || []).some((a) => a && (a.lamp || (a.prop && a.prop.type === "rag_torch" && a.prop.lit) || (a.do || []).some((q) => SF.isStep(q))));
const TIME_SKIP = /^\W*(at (noon|dawn|dusk|sunset|sunrise|nightfall|midnight|first light|daybreak|\d)|later\b|much later|by (noon|dawn|dusk|nightfall|night|evening|morning|midday|afternoon|sunset|the time|then)|(an?|one|two|three|four|five|six|several|some|a few) (minutes?|hours?|days?)\b.*\blater|(hours?|minutes?|days?) later|that (night|evening|afternoon|morning)|the next (morning|day|night)|next (morning|day)|overnight|in the (morning|afternoon|evening|night)|after (dark|noon|midnight|an hour|two hours)|when (night|dawn|dusk) )/i;
const mmss = (t) => { const r = Math.max(0, t || 0); return `${Math.floor(r / 60)}:${(r % 60).toFixed(1).padStart(4, "0")}`; };
const issues = [];
let prev = null, n = 0;
for (const s of shots) {
  const sameplace = prev && prev.s.stage.plate === s.stage.plate && (prev.s.scene ?? null) === (s.scene ?? null);
  if (!mine(s)) { if (!sameplace) prev = null; continue; }
  const dur = Math.max(0.3, (s.end ?? 0) - (s.start ?? 0) || 4);
  let S; try { S = E.mountShot(s, dur); } catch (e) { issues.push({ code: "MOUNT", shot: s.id, at: mmss(s.start), msg: e.message }); prev = null; continue; }
  n++;
  for (const w of SF.warn(S)) issues.push({ code: w.code, shot: s.id, at: mmss(s.start), msg: w.msg });
  const st0 = SF.stateAt(S, 0.02);
  if (sameplace && prev.end.length) {
    const skip = TIME_SKIP.test(String(s.narration || s.clause || ""));
    for (const q of st0) {
      const m = prev.end.find((p) => p.type === q.type && (q.id && p.id ? p.id === q.id : Math.hypot(p.x - q.x, p.y - q.y) < 80));
      if (!m) continue;
      const want = q.type === "campfire" && skip ? SF.decay(m.state, 1500) : m.state;
      const near = (a, b) => a === b || (q.type === "campfire" && ((a === "flame" && b === "blaze") || (a === "blaze" && b === "flame"))) || (["pot", "kettle", "pan", "can"].includes(q.type) && ((a === "simmer" && b === "boil") || (a === "boil" && b === "simmer")));
      if (near(want, q.state) || (skip && q.type !== "campfire")) continue;
      if (SF.acted(S, q.id) && q.state !== want) { const st1 = SF.stateAt(S, 0.6).find((x) => x.id === q.id); if (st1 && near(st1.state, want)) continue; }
      issues.push({ code: "STATE", shot: s.id, at: mmss(s.start), msg: `${q.type} ${q.id || `@${q.x},${q.y}`} was ${m.state} at the end of ${prev.s.id}, starts ${q.state} here (${skip ? "after a time skip it would be " + want : "no time skip in the line"}) → carry it (cast.json carry: 1 + h2-merge) or write the state the line means` });
    }
  }
  prev = { s, end: SF.stateAt(S, dur) };
}
const bad = issues.filter((i) => i.code !== "MOUNT" || true);
for (const i of bad) console.log(`${i.code.padEnd(11)} ${i.shot} (${i.at}) ${i.msg}`);
const sum = bad.length ? `fire-check: ${bad.length} problem(s) in ${n} small-fire shot(s) (${[...new Set(bad.map((i) => i.code))].join(" / ")})` : `fire-check: clean (${n} small-fire shot(s))`;
console.log(sum);
if (args.json) writeJson(path.resolve(String(args.json)), { summary: sum, issues: bad });
process.exit(bad.length && !args.report ? 1 : 0);
