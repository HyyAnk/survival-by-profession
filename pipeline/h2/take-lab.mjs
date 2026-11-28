#!/usr/bin/env node
// H2 — TAKE LAB (2026-11-28): try the Master Take compiler on a SHORT window of an episode without touching the episode.
// Rebuilds the window's planned (pre-fuse) shots from the part files, fuses them in memory twice — as today ("base") and with the
// bridge-walk pre-roll ("pre") — and prints every bridge walk between shots: how far, how long, how much of it runs in the shot
// BEFORE the line (pre) and how much eats the head of the next line (head), its pace, and the cuts the take had to keep.
// With --snap it also writes a sandbox `_anim_` folder (only the window's plates) and a contact sheet per mode.
//
//   node pipeline/h2/take-lab.mjs <ep dir> --from <shot id> --to <shot id> [--snap] [--out episodes/_anim_take_lab]
//   node pipeline/h2/take-lab.mjs <ep dir> --part 1            (scan a part: lists the takes with bridges, worst first)
//
// Nothing is written into <ep dir>; the sandbox is a separate folder.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, ensureDir, parseArgs } from "../lib/common.mjs";
import { applyFuseTakes } from "./fuse-takes.mjs";
import { expandTakes } from "./takes.mjs";
import { castHasInjury, dayOfBar } from "./injury-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const plan = readJson(path.join(dir, "shots.json"));
const cast = readJson(path.join(dir, "h2", "cast.json"), { characters: {} });
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));

// the planned stages (part files), as h2-merge copies them — before fuse / carry rewrote them
const planned = new Map();
const pdir = path.join(dir, "h2", "parts");
for (const f of fs.readdirSync(pdir).filter((x) => /^p\d+\.json$/.test(x)).sort()) {
  for (const s of expandTakes(readJson(path.join(pdir, f)).shots || [], byId)) planned.set(s.id, s);
}
const KEYS = ["stage", "sfx", "fx", "focus", "motion", "marks", "foley", "cut"];
const injury = castHasInjury(cast);
function prefuse(id) {
  const t = JSON.parse(JSON.stringify(byId[id])), p = planned.get(id);
  if (p) for (const k of KEYS) if (p[k] !== undefined) t[k] = JSON.parse(JSON.stringify(p[k]));
  // a hand-authored take (`take: [...]` in the part file) keeps its take / time — the compiler leaves those alone
  if (t.stage) delete t.stage.carry;
  if (t.stage && injury && t.stage.day == null) { const d = dayOfBar(t.bar || ((plan.scenes || {})[t.scene] || {}).bar); if (d != null) t.stage.day = d; }
  if (t.stage && (!t.layout || t.layout === "full")) t.layout = "full";
  return t;
}

function windowIds() {
  const ids = plan.shots.map((s) => s.id);
  if (args.part) return plan.shots.filter((s) => String(s.story_part) === String(args.part)).map((s) => s.id);
  const a = ids.indexOf(args.from), b = ids.indexOf(args.to || args.from);
  if (a < 0 || b < a) { console.error("give --from <shot id> --to <shot id> (in order) or --part N"); process.exit(1); }
  return ids.slice(a, b + 1);
}

function fuse(ids, preroll) {
  const mini = { ...plan, shots: ids.map(prefuse) };
  const rep = applyFuseTakes(dir, mini, { force: true, report: false, quiet: true, trace: true, preroll });
  return { mini, rep };
}

const ids = windowIds();
const base = fuse(ids, false), pre = fuse(ids, true);
const r2 = (v) => Math.round(v * 100) / 100;
const head = (b) => r2(Math.max(0, b.dur - b.pre));

if (args.part) {
  // scan: takes ranked by how much bridge walking eats the head of lines today
  const byTake = new Map();
  for (const b of base.rep.bridges) { const k = b.at; byTake.set(k, (byTake.get(k) || 0) + head(b)); }
  const rows = [...byTake.entries()].sort((p, q) => q[1] - p[1]).slice(0, 15);
  console.log(`part ${args.part}: ${base.rep.fused} takes · ${base.rep.bridges.length} bridge walks · ${base.rep.splits.length} cuts kept (pre-roll: ${pre.rep.fused} takes, ${pre.rep.splits.length} cuts kept)`);
  for (const [id, h] of rows) console.log(`  ${id}  head of line spent walking: ${h.toFixed(2)} s  (${(byId[id].clause || byId[id].narration || "").slice(0, 60)})`);
  process.exit(0);
}

function summary(name, R) {
  const B = R.rep.bridges;
  const heads = B.filter((b) => !b.split && !b.dropped && !b.absorb).map(head);
  const fast = B.filter((b) => !b.split && !b.dropped && b.speedH > 2.0).length;
  console.log(`\n[${name}] takes ${R.rep.fused} (${R.rep.shotsFused} shots) · cuts kept ${R.rep.splits.length}${R.rep.splits.length ? " (" + R.rep.splits.map((s) => `${s.at}:${s.why}`).join(", ") + ")" : ""}`);
  console.log(`  bridge walks ${heads.length} · absorbed ${B.filter((b) => b.absorb).length} · head of next line spent walking: total ${r2(heads.reduce((a, b) => a + b, 0))} s, worst ${r2(Math.max(0, ...heads))} s · fast (> 2 figure heights/s) ${fast} · dropped (no room → figure jumps) ${B.filter((b) => b.dropped).length}`);
  for (const b of R.rep.splitBridges || []) console.log(`   (cut) ${b.at} ${b.key.padEnd(14)} ${String(b.dist).padStart(4)} px  dur ${b.dur.toFixed(2)} s  pre ${b.pre.toFixed(2)}  ${b.speedH.toFixed(2)} h/s  lim ${b.lim}  → ${b.split}${b.idle != null ? `  idle from ${b.idle}` : ""}`);
  for (const b of B) console.log(`   ${b.at} ${b.key.padEnd(14)} ${String(b.dist).padStart(4)} px  dur ${b.dur.toFixed(2)} s  pre ${b.pre.toFixed(2)}  head ${head(b).toFixed(2)}  ${b.speedH.toFixed(2)} h/s${b.absorb ? "  ABSORBED (stays put)" : ""}${b.idle != null ? `  idle from ${b.idle}` : ""}${b.split ? "  CUT " + b.split : ""}${b.dropped ? "  DROPPED" : ""}`);
}
console.log(`window ${ids[0]} … ${ids[ids.length - 1]}: ${ids.length} shots, ${r2(byId[ids[ids.length - 1]].end - byId[ids[0]].start)} s`);
for (const id of ids) console.log(`  ${id} ${r2(byId[id].end - byId[id].start)} s  ${(byId[id].clause || byId[id].narration || "").slice(0, 80)}`);
summary("base = today", base);
summary("pre = pre-roll", pre);

if (args.snap) {
  // sandbox: the window's shots (both modes, renamed) in an `_anim_` folder with only the plates they use
  const out = path.resolve(args.out || path.join(dir, "..", "_anim_take_lab"));
  ensureDir(path.join(out, "h2", "plates"));
  for (const f of ["episode.json"]) fs.copyFileSync(path.join(dir, f), path.join(out, f));
  for (const f of ["cast.json", "plates_meta.json", "env.json"]) if (fs.existsSync(path.join(dir, "h2", f))) fs.copyFileSync(path.join(dir, "h2", f), path.join(out, "h2", f));
  if (fs.existsSync(path.join(dir, "h2", "fg"))) fs.cpSync(path.join(dir, "h2", "fg"), path.join(out, "h2", "fg"), { recursive: true });
  const plates = new Set(base.mini.shots.map((s) => s.stage && s.stage.plate).filter(Boolean));
  for (const p of plates) for (const suf of [".jpg", "__ext.jpg", "__iron.png", "__kmap.png"]) { const src = path.join(dir, "h2", "plates", p + suf); if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, "h2", "plates", p + suf)); }
  const dj = readJson(path.join(dir, "h2", "plates", "depth.json"), null); if (dj) writeJson(path.join(out, "h2", "plates", "depth.json"), dj);
  const t0 = byId[ids[0]].start, span = byId[ids[ids.length - 1]].end - t0 + 1;
  const shots = [];
  for (const [tag, R, k] of [["base", base, 0], ["pre", pre, 1]]) for (const s of R.mini.shots) {
    const c = { ...s, id: `${s.id}__${tag}`, start: s.start - t0 + k * span, end: s.end - t0 + k * span };
    if (c.stage && c.stage.take) c.stage = { ...c.stage, take: { ...c.stage.take, master: `${c.stage.take.master}__${tag}`, ids: c.stage.take.ids.map((x) => `${x}__${tag}`) } };
    shots.push(c);
  }
  writeJson(path.join(out, "shots.json"), { ...plan, shots, music_cues: [] });
  const at = String(args.at || "0.03,0.5,0.97");
  for (const tag of ["base", "pre"]) {
    const want = shots.filter((s) => s.id.endsWith(`__${tag}`)).map((s) => s.id).join(",");
    const r = spawnSync(process.execPath, [path.join(HERE, "preview.mjs"), out, "--shots", want, "--tag", tag, "--at", at], { encoding: "utf8", maxBuffer: 1 << 26 });
    const line = (r.stdout + r.stderr).split("\n").find((x) => /contact-sheet|no stage shots|Error/i.test(x)) || "preview failed";
    console.log(`  ${tag}: ${line}`);
  }
}
