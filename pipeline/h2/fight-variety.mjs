// H2 — fight variety gate (2026-11-07, guide/fight-variety.md): does a fight keep repeating one blow / one fall?
//   node pipeline/h2/fight-variety.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--motion N] [--json] [--verbose]
// Mounts every shot with a strike / combo / aimed gunfire through the engine (so it sees what the episode will SHOW: motion 8
// varies the blows and the falls, adds set-up blows), then per attacker in video order:
//   REPEAT  the same blow as that attacker's previous blow in > 25 % of its blows
//   TOP     one blow > 45 % of an attacker's blows (with ≥ 8 blows)
//   RUN     3+ identical blows in a row (listed with shot id + mm:ss)
//   FALLS   the same kill fall as the previous kill in > 35 % of the kills (≥ 6 kills)
// H2-E038 A (flame weeder): BURN strikes (combat-tiers.mjs isBurnStrike) are skipped for REPEAT / TOP / RUN (the burner is the
// job's tool: every burst is the same by nature); their targets' falls count in FALLS at the fall time — the engine's `down` step
// when it writes one, else the written `burn.style` (strike or the dead's own `burn`), else one of the engine's varied falls.
// --motion N measures as if h2/cast.json had that level (compare 7 vs 8). Exit 1 on any REPEAT / TOP / FALLS.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { readJson, parseArgs } from "../lib/common.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock
import { isBurnStrike, burnSchedule, actorBurn } from "./combat-tiers.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { loadEngine } = await import(pathToFileURL(path.join(HERE, "engine-node.mjs")).href);
const E = loadEngine(dir);
if (args.motion != null) E.ctx.H2_DATA.cast.motion = +args.motion;
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots;
if (args.file) shots = readJson(path.resolve(dir, args.file)).shots.map((s) => ({ ...byId[s.id], ...s }));
else if (args.part != null) {
  const f = path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  shots = fs.existsSync(f) ? readJson(f).shots.map((s) => ({ ...byId[s.id], ...s })) : plan.shots.filter((s) => +s.part === +args.part);
} else shots = plan.shots;
shots = takeView(shots, byId);
// 2026-11-23 (H2-E018 v13, sh_s7_026 Leo's pitchfork pin): a shot whose blows are only motion-26 steps (fend / pin / trip / takedown /
// clinch, the engine turns them into strikes — a pin's head kill by the bearer or the ally in `kill`) or a motion-22 muzzle_shove is a fight shot
const STEPBLOW = (s) => (s.stage.actors || []).some((a) => (a.do || []).some((q) => q && (q.fend || q.pin || q.trip || q.takedown || q.clinch || q.muzzle_shove)));
shots = shots.filter((s) => s.stage && s.stage.look !== "recap" && (JSON.stringify(s.stage).match(/"(strike|combo)"/) || STEPBLOW(s) || (s.stage.objects || []).some((o) => o.type === "flame_jet") || (s.stage.objects || []).some((o) => o.type === "gunfire" && (o.target || o.targets)))).sort((a, b) => (a.start || 0) - (b.start || 0));
const mmss = (t) => { const r = Math.max(0, t); return `${Math.floor(r / 60)}:${(r % 60).toFixed(1).padStart(4, "0")}`; };
const base = (p) => (typeof p === "string" ? p.replace(/~[du]\d+/, "").replace(/__short$/, "") : p && typeof p === "object" ? "(pose " + (p.base || "") + [...JSON.stringify(p)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36).slice(0, 4) + ")" : "(pose)"); // a pose written as an object: by its content // a stance restyle (~s1) is a different-looking blow; a knee fit is not
const seq = {}, kills = [];
let burnN = 0, burnSkip = 0;
let WB = new Set(); // the burn strikes as written in the shot (key@t): the engine may resolve a written "auto" into another pose name
const isBurnQ = (A, q, dur) => !!q.strike && (WB.has(`${A.key}@${+q.t}`) || isBurnStrike(A, q.strike, q.t, dur) || Array.isArray(q.strike.targets) || !!q.strike._burn);
for (const s of shots) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0));
  WB = new Set(); for (const a of s.stage.actors || []) for (const q of a.do || []) { const t = typeof q.t === "string" && /%$/.test(q.t) ? (parseFloat(q.t) / 100) * dur : +q.t; if (q.strike && isBurnStrike(a, q.strike, t, dur)) WB.add(`${a.key || String(a.who).split("@")[0]}@${t}`); }
  let S; try { S = E.mountShot(s, dur); } catch (e) { console.log(`  ! ${s.id}: mount failed (${e.message})`); continue; }
  for (const A of S.list) {
    if (A.spec.kind !== "zombie") for (const q of A.do || []) if (q.strike && q.strike.pose && isBurnQ(A, q, dur)) burnSkip++; else if (q.strike && q.strike.pose) (seq[A.key] ||= []).push({ t: (s.start || 0) + q.t, pose: base(q.strike.pose) + (q.strike._restyled ? "" : ""), shot: s.id, fin: !!q.strike._fin });
    { // H2-E038 A: a burning dead falls at its burn fall (own `burn`, else a burn strike at it) — counted here only when the engine wrote no down step for it
      let b = actorBurn(A, dur), style = b && b.style;
      if (!b) for (const B of S.list) for (const q of B.do || []) if (isBurnQ(B, q, dur)) for (const x of burnSchedule(q.strike, q.t)) if (x.key === A.key && !b) { b = { at: x.catch, fall: x.fall }; style = q.strike.burn && q.strike.burn.style; }
      if (b && !(A.do || []).some((q) => q.down && q.t >= b.at - 0.05)) kills.push({ t: (s.start || 0) + b.fall, style: style || `burn~${++burnN}`, shot: s.id });
    }
    for (const q of A.do || []) if (q.down && (typeof q.down === "object" ? !q.down.alive && q.down.dur !== 0 && !q.down.shut : true)) { /* not a body already dead re-posed at a cut */ const st = typeof q.down === "string" ? q.down : q.down.style || "fold"; kills.push({ t: (s.start || 0) + q.t, style: st, shot: s.id }); }
  }
}
const out = { attackers: {}, falls: null, fails: [] };
for (const [who, L0] of Object.entries(seq)) {
  const L = L0.sort((a, b) => a.t - b.t), n = L.length; if (n < 2) continue;
  const cnt = {}; let rep = 0, run = 1; const runs = [];
  L.forEach((b, i) => { cnt[b.pose] = (cnt[b.pose] || 0) + 1; if (i && b.pose === L[i - 1].pose) { rep++; run++; } else { if (run >= 3) runs.push({ ...L[i - run], n: run }); run = 1; } });
  if (run >= 3) runs.push({ ...L[n - run], n: run });
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  const r = { blows: n, distinct: Object.keys(cnt).length, repeat: rep / (n - 1), top: top[0], topShare: top[1] / n, setups: L.filter((b) => b.fin).length, runs };
  out.attackers[who] = r;
  if (n >= 5 && r.repeat > 0.25) out.fails.push(`REPEAT ${who}: ${Math.round(r.repeat * 100)} % of the blows repeat the one before`);
  if (n >= 8 && r.topShare > 0.45) out.fails.push(`TOP ${who}: ${r.top} is ${Math.round(r.topShare * 100)} % of the blows`);
}
kills.sort((a, b) => a.t - b.t);
if (kills.length >= 2) {
  const cnt = {}; let rep = 0; kills.forEach((k, i) => { cnt[k.style] = (cnt[k.style] || 0) + 1; if (i && k.style === kills[i - 1].style) rep++; });
  out.falls = { kills: kills.length, distinct: Object.keys(cnt).length, repeat: rep / (kills.length - 1), styles: cnt };
  if (kills.length >= 6 && out.falls.repeat > 0.35) out.fails.push(`FALLS: ${Math.round(out.falls.repeat * 100)} % of the kills fall like the one before`);
}
if (args.json === true) { console.log(JSON.stringify(out, null, 1)); process.exit(out.fails.length && !args.report ? 1 : 0); }
if (typeof args.json === "string") fs.writeFileSync(path.resolve(args.json), JSON.stringify(out, null, 1));
const motion = E.ctx.H2_DATA.cast.motion ?? 1;
console.log(`fight variety · ${path.basename(dir)} · motion ${motion} · ${shots.length} fight shots${burnSkip ? ` · ${burnSkip} burn strikes (not counted as blows)` : ""}`);
for (const [who, r] of Object.entries(out.attackers)) {
  console.log(`  ${who.padEnd(10)} ${String(r.blows).padStart(4)} blows · ${String(r.distinct).padStart(2)} kinds · same as before ${String(Math.round(r.repeat * 100)).padStart(3)} % · top ${r.top} ${Math.round(r.topShare * 100)} %${r.setups ? ` · ${r.setups} set-up blows` : ""}`);
  for (const x of r.runs.slice(0, args.verbose ? 99 : 5)) console.log(`      RUN ${x.n}× ${x.pose} from ${x.shot} (${mmss(x.t)})`);
}
if (out.falls) console.log(`  kills ${out.falls.kills} · ${out.falls.distinct} falls · same as before ${Math.round(out.falls.repeat * 100)} % · ${Object.entries(out.falls.styles).map(([k, v]) => `${k} ${v}`).join(", ")}`);
for (const f of out.fails) console.log("  ! " + f);
if (!out.fails.length) console.log("  varied: no REPEAT / TOP / FALLS");
process.exit(out.fails.length && !args.report ? 1 : 0);
