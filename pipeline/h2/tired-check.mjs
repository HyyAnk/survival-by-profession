// H2 — tired / winded gate (motion 23, 2026-11-20, owner: "the tired pose is one single bend-over-and-pant for every case";
// guide/everyday-acting.md "Tired, winded, hurt (motion 23)"): does a part rest every winded body the same way, or against what the
// narration says?
//   node pipeline/h2/tired-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--json] [--verbose]
// Mounts every shot through the engine (so it sees what the video will SHOW: a `tired` step resolved to its pose), takes every REST
// BEAT (a rest pose of H2.TIRED23 that means winded / hurt / sick, the old `pant` cycle, a `tired` step) and flags:
//   REPEAT    one actor rests in the same pose as its previous rest beat (in the same part, > 8 s apart — the same pose carried over
//             the next shots of one continuous rest is continuity, not a repeat)
//   TOP       one pose is > 50 % of the part's rest beats (with ≥ 4)
//   CLAUSE    the shot's clause says a wall / a desk / a tool / being sick / sliding down / a hurt arm, side or knee / lying / … and
//             the shot only rests in hands_on_knees / pant (the old one-size pose) — with the poses that fit
//   FOG       the clause says the breath smokes / steams and no breath on the shot has `fog` (motion ≥ 23)
//   NOBREATH  (note, not a failure) a rest pose with no breath layer on a motion-23 shot
// Exit 1 on any REPEAT / TOP / CLAUSE / FOG.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { readJson, parseArgs } from "../lib/common.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { loadEngine } = await import(pathToFileURL(path.join(HERE, "engine-node.mjs")).href);
const E = loadEngine(dir);
const H = E.ctx.H2, T23 = H.TIRED23 || {};
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots;
if (args.file) shots = readJson(path.resolve(dir, args.file)).shots.map((s) => ({ ...byId[s.id], ...s }));
else if (args.part != null) {
  const f = path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  shots = fs.existsSync(f) ? readJson(f).shots.map((s) => ({ ...byId[s.id], ...s })) : plan.shots.filter((s) => +s.story_part === +args.part);
} else {
  const pd = path.join(dir, "h2", "parts");
  const parts = fs.existsSync(pd) ? fs.readdirSync(pd).filter((f) => /^p\d+\.json$/.test(f)).sort() : [];
  shots = parts.length ? parts.flatMap((f) => readJson(path.join(pd, f)).shots.map((s) => ({ ...byId[s.id], ...s, _part: f }))) : plan.shots;
}
shots = takeView(shots, byId).filter((s) => s.stage && s.stage.look !== "recap");
const castMotion = (E.ctx.H2_DATA.cast && E.ctx.H2_DATA.cast.motion) || 1;
const mmss = (t) => { const r = Math.max(0, t); return `${Math.floor(r / 60)}:${(r % 60).toFixed(1).padStart(4, "0")}`; };
// rest poses that MEAN winded / hurt / sick (lean_wall, sit_wall, sit_slump, lie_back … also mean other things: counted only with a breath)
const REST = new Set(["hands_on_knees", "bent_hold", "hips_bent", "head_back", "brace_wall", "brace_wall_arm", "brace_low", "lean_tool", "lean_tool_low", "kneel_spent", "all_fours", "slide_wall_mid", "sit_legs_out", "lie_gasp", "retch", "retch_brace", "clutch_arm", "clutch_side", "clutch_knee"]);
const OLD = new Set(["hands_on_knees", "pant"]);
const FAM = [
  { k: "wall", re: /\b(lean|leans|leaning|slump|slumps|sag|sags|braced?|propped)\b[^.;]{0,32}\b(wall|door|pillar|post|locker|partition|tree|doorframe|column)\b|\bagainst the (wall|door|pillar)\b/i, fit: ["brace_wall", "brace_wall_arm", "lean_wall", "slide_wall_mid", "sit_wall"] },
  { k: "low", re: /\b(lean|leans|leaning|brace|braces|bracing|grip|grips|gripping|hands? (flat )?on|bent over)\b[^.;]{0,32}\b(desk|counter|sink|table|rail|railing|cart|bench|bonnet|hood|trolley|workbench|bar top)\b/i, fit: ["brace_low", "retch_brace"] },
  { k: "tool", re: /\b(lean|leans|leaning|propped|resting)\b[^.;]{0,20}\bon (the|his|her|your|a) (fork|pitchfork|bar|crowbar|pry bar|shovel|spade|staff|bat|axe|rifle|stick|crook|cane|halligan|sledge|broom|rake|pole|spear)\b/i, fit: ["lean_tool", "lean_tool_low"] },
  { k: "sick", re: /\b(throw(s|ing)? up|threw up|vomit\w*|retch\w*|gag(s|ging)?|dry[- ]heav\w*|sick on)\b/i, fit: ["retch", "retch_brace", "all_fours"] },
  { k: "slide", re: /\bslid(e|es|ing) down\b|\bsinks? (down )?(to|onto) the floor\b/i, fit: ["slide_wall_mid", "sit_wall", "sit_legs_out"] },
  { k: "arm", re: /\b(holding|clutching|cradling|gripping|grips|clutches|holds|cradles) (his|her|your|the|a) (arm|wrist|hand|shoulder|elbow)\b/i, fit: ["clutch_arm"] },
  { k: "side", re: /\b(holding|clutching|gripping|clutches|holds) (his|her|your) (side|ribs|stomach|belly|gut|chest)\b/i, fit: ["clutch_side"] },
  { k: "knee", re: /\b(knee|ankle|leg)\b[^.;]{0,24}\b(throbs?|gives?|buckles?|screams?|aches?|burns?)\b|\b(holding|clutching) (his|her|your) (knee|leg|ankle)\b|\blimp(s|ing)?\b/i, fit: ["clutch_knee"] },
  { k: "lie", re: /\b(on|onto) (his|her|your|their) backs?\b|\broll(s|ing)? off\b|\b(lies|lying|lay) (there |flat |still )?gasping\b|\bflat on the (floor|ground)\b/i, fit: ["lie_gasp", "lie_back", "sit_legs_out"] },
];
const FOG = /\bbreath\b[^.;]{0,16}\b(smokes?|smoking|steams?|steaming|clouds?|fogs?|white|mists?)\b|\b(smoking|steaming) breath\b/i;
const beats = [], issues = [];
for (const s of shots) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0));
  let S; try { S = E.mountShot(s, dur); } catch (e) { issues.push({ kind: "MOUNT", shot: s.id, msg: e.message }); continue; }
  const m23 = castMotion >= 23 || (s.stage.motion || 0) >= 23, clause = String(s.takeClause || s.clause || s.narration || ""); // a take: every shot's words
  const shotBeats = [];
  for (const A of S.list) {
    if (A.spec.kind === "zombie" || A.spec.kind === "animal") continue;
    const B = (A._m23 && A._m23.B) || [];
    const breathAt = (t) => { let c = null; for (const [t0, v] of B) if (t0 <= t + 1e-6) c = v; return c; };
    const seen = [];
    const take = (t, pose, how) => { if (seen.length && seen[seen.length - 1].pose === pose && t - seen[seen.length - 1].t < dur) return; seen.push({ t, pose }); const br = breathAt(t + 0.01); shotBeats.push({ who: String(A.who || A.key).split("@")[0], key: A.key, t: (s.start || 0) + t, pose, how, br, shot: s.id, part: s._part || s.story_part }); };
    const p0 = typeof A.pose === "string" ? A.pose : null;
    if (p0 && (REST.has(p0) || (T23[p0] && breathAt(0)))) take(0, p0, "pose");
    // E041 gate pass: a `slide_down: { slide }` step is the evac chute (OBJ evac_slide), not the wall slide — the motion-23 pass still
    // reads it and adds slide_wall_mid → sit_wall at its time; those two are no rest beat
    const evacT = ((s.stage.actors || []).find((a) => (a.key || String(a.who).split("@")[0]) === A.key)?.do || []).filter((q) => q && q.slide_down && typeof q.slide_down === "object" && q.slide_down.slide).map((q) => [q.t, q.t + 0.5 * ((q.slide_down.dur) || 1.4)]);
    const evacPose = (q) => (q.pose === "slide_wall_mid" || q.pose === "sit_wall") && evacT.some(([a, b]) => Math.abs(q.t - a) < 1e-3 || Math.abs(q.t - b) < 1e-3);
    for (const q of A.do || []) {
      if (evacT.length && evacPose(q)) continue;
      if (typeof q.pose === "string" && (REST.has(q.pose) || (T23[q.pose] && breathAt(q.t + 0.01)))) take(q.t, q.pose, "step");
      // H2-E045 pass C: a composite pose { base, arms, legs } rests in its parts too (sit_floor + arms clutch_arm = clutching)
      else if (q.pose && typeof q.pose === "object") for (const p of [q.pose.arms, q.pose.base, q.pose.legs]) if (typeof p === "string" && REST.has(p)) { take(q.t, p, "step"); break; }
      if (q.cycle && (q.cycle === "pant" || q.cycle.name === "pant")) take(q.t, "pant", "cycle");
    }
    if (A.cycle && (A.cycle === "pant" || A.cycle.name === "pant")) take(0, "pant", "cycle");
  }
  beats.push(...shotBeats);
  if (!shotBeats.length) continue;
  const poses = new Set(shotBeats.map((b) => b.pose));
  if ([...poses].every((p) => OLD.has(p))) for (const F of FAM) if (F.re.test(clause) && !(F.k === "slide" && (s.stage.objects || []).some((o) => o && o.type === "evac_slide"))) issues.push({ kind: "CLAUSE", shot: s.id, at: mmss(s.start || 0), msg: `"${clause.slice(0, 90)}" → ${F.k}: use ${F.fit.join(" / ")} (the shot only has ${[...poses].join(", ")})` });
  if (FOG.test(clause) && m23 && !shotBeats.some((b) => b.br && b.br.fog) && !Object.values(S.actors).some((A) => A._m23 && A._m23.B.some(([, v]) => v && v.fog))) issues.push({ kind: "FOG", shot: s.id, at: mmss(s.start || 0), msg: `"${clause.slice(0, 80)}" — no breath with fog: true` });
  if (m23) for (const b of shotBeats) if (!b.br && b.pose !== "pant") issues.push({ kind: "NOBREATH", shot: s.id, at: mmss(b.t), msg: `${b.key} rests in ${b.pose} with no breath layer (breath: "hard" / a tired step)` });
}
// REPEAT / TOP per part
const byPart = {};
for (const b of beats) (byPart[b.part ?? "all"] ||= []).push(b);
for (const [part, L0] of Object.entries(byPart)) {
  const L = L0.sort((a, b) => a.t - b.t), last = {};
  for (const b of L) { const pv = last[b.who]; if (pv && pv.pose === b.pose && pv.shot !== b.shot && b.t - pv.t > 8) issues.push({ kind: "REPEAT", shot: b.shot, at: mmss(b.t), msg: `${b.who} rests in ${b.pose} again (as at ${pv.shot} ${mmss(pv.t)})` }); last[b.who] = b; }
  // TOP counts REST BEATS, not shots: one continuous rest carried over the next shots (same actor + pose, ≤ 8 s between beats — what
  // REPEAT already calls continuity) is one beat (E041 gate pass: sh_s5_073_2–076 = one sit_legs_out rest across four shots)
  const L1 = [], run = {}; for (const b of L) { const pv = run[b.who]; if (!(pv && pv.pose === b.pose && b.t - pv.t <= 8)) L1.push(b); run[b.who] = b; }
  if (L1.length >= 4) { const cnt = {}; for (const b of L1) cnt[b.pose] = (cnt[b.pose] || 0) + 1; const [tp, n] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (n / L1.length > 0.5) issues.push({ kind: "TOP", shot: String(part), at: "", msg: `${tp} = ${n} of ${L1.length} rest beats in ${part}` }); }
}
const fails = issues.filter((i) => ["REPEAT", "TOP", "CLAUSE", "FOG", "MOUNT"].includes(i.kind));
if (args.json === true) { console.log(JSON.stringify({ beats, issues }, null, 1)); process.exit(fails.length && !args.report ? 1 : 0); }
if (typeof args.json === "string") fs.writeFileSync(path.resolve(args.json), JSON.stringify({ beats, issues }, null, 1));
if (args.verbose) for (const b of beats) console.log(`  beat ${mmss(b.t)} ${b.shot} ${b.key} ${b.pose}${b.br ? " · breath " + b.br.level + (b.br.fog ? " fog" : "") : ""}`);
for (const i of issues) console.log(`${i.kind.padEnd(8)} ${i.shot}${i.at ? " " + i.at : ""} — ${i.msg}`);
const cnt = {}; for (const b of beats) cnt[b.pose] = (cnt[b.pose] || 0) + 1;
console.log(`tired-check: ${shots.length} shots · ${beats.length} rest beats (${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ${n}`).join(", ") || "none"}) · ${fails.length ? fails.length + " problem(s)" : "clean"}${issues.length - fails.length ? ` · ${issues.length - fails.length} note(s)` : ""}`);
process.exit(fails.length && !args.report ? 1 : 0);
