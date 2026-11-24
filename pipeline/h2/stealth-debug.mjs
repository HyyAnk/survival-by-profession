#!/usr/bin/env node
// stealth-debug.mjs — print what the stealth pass simulated for every shot of a demo / part file (events per dead one, the hero's
// mode / spotted state every 0.5 s). Engine check only. Usage: node pipeline/h2/stealth-debug.mjs <ep dir> <file.json> [--shots a,b]
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
const [dir, file, ...rest] = process.argv.slice(2);
const want = rest.includes("--shots") ? new Set(rest[rest.indexOf("--shots") + 1].split(",")) : null;
const E = loadEngine(path.resolve(dir));
const shots = JSON.parse(fs.readFileSync(path.resolve(file), "utf8")).shots.filter((s) => s.stage && (!want || want.has(s.id)));
for (const s of shots) {
  const dur = (s.end ?? 4) - (s.start ?? 0);
  const S = E.mountShot(s, dur);
  const ST = E.H2Stage.STEALTH, R = ST.report(S);
  console.log(`\n== ${s.id} (${dur}s) active=${ST.on(S)} warn=${JSON.stringify(ST.warn(S))}`);
  if (!R) continue;
  for (const g of R.agents) console.log(`  ${g.id}: ${g.ev.map((e) => `${e.t.toFixed(1)} ${e.kind}${e.nk ? "(" + e.nk + ")" : ""}${e.target ? ">" + e.target : ""}`).join(" · ") || "-"}`);
  for (const n of R.noises.filter((n) => n.kind !== "step" || n.heard.length)) console.log(`  noise ${n.t.toFixed(2)} ${n.kind} r${n.r.toFixed(1)} heard by ${n.heard.join(",") || "-"}`);
  for (const k of Object.keys(R.T)) { const row = []; for (let t = 0; t < dur; t += 0.5) { const h = ST.heroAt(S, k, t); row.push(`${t.toFixed(1)}:${h.mode[0]}${h.spotted ? "!" : ""}${h.seenBy.length ? "s" + h.seenBy.length : ""}`); } console.log(`  ${k}: ${row.join(" ")}`); }
  for (let t = 0; t <= dur; t += dur / 6) E.render(S, t);
}
