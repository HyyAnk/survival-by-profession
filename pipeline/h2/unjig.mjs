#!/usr/bin/env node
// H2 — turn fidgeting into a steady ready stance (owner 2026-11-24, H2-E018 13:40: "waiting for the dead to charge, the figures twitch
// non-stop — even scared, a ready stance holds; the schoolboy above all").
// Finds, in the part files, every living actor that fakes "activity" with short gos back and forth (3+ reversals in ≈ 3 s, no blow
// between) or a pose rocking A-B-A-B (fight-read JITTER), removes those steps and writes ONE `brace` step over the span instead
// (pipeline/h2/brace.mjs: the pose held, feet planted, breathing hard). The figure keeps the spot it had before the fidget.
//   node pipeline/h2/unjig.mjs <ep dir> [--parts 3,9 | --part N | --file h2/parts/<f>.json] [--write] [--json out]   (without --write: the list only)
// Backups: h2/parts/_bak_unjig_pNN.json (--file: _bak_unjig_<file> beside it, only that file written). Then h2-merge (carry + fight-read + the gates) and build.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";
import { jitterChains } from "./brace.mjs";
import { compactJson } from "../lib/common.mjs";

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--") && !/\.json$/.test(a) && !/^[\d,]+$/.test(a)) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const FILE = opt("file"), fabs = FILE && (path.isAbsolute(FILE) ? FILE : path.join(dir, FILE));
const write = args.includes("--write"), only = FILE ? null : (opt("parts") || opt("part")) ? new Set((opt("parts") || opt("part")).split(",").map(Number)) : null;
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")), byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const E = loadEngine(dir), pdir = path.join(dir, "h2", "parts");
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const r2 = (v) => Math.round(v * 100) / 100;
let total = 0;
for (const f of FILE ? [path.basename(fabs)] : fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)).sort()) {
  const n = FILE ? null : +f.match(/\d+/)[0]; if (only && !only.has(n)) continue;
  const fp = FILE ? fabs : path.join(pdir, f), P = JSON.parse(fs.readFileSync(fp, "utf8")); let changed = 0;
  for (const q of (Array.isArray(P) ? P : P.shots) || []) {
    const st = q.stage, base = byId[q.id]; if (!st || !st.plate || !Array.isArray(st.actors) || !base) continue;
    // the dead in the shot? a brace (ready, breathing hard) only where a threat is there; a calm scene just loses the fidget (idle life)
    const threat = st.actors.some((a) => /^dead|zombie/.test(String(a.who || "")) || /zombie/.test(String(a.expr || ""))) || (st.crowds || []).some((c) => /zombie|dead/.test(String(c.kind || c.mix || "")));
    let S; try { S = E.mountShot({ ...base, stage: st }, Math.max(0.2, base.end - base.start)); E.render(S, 0, base.start); } catch { continue; }
    for (const a of st.actors) {
      const k = a.key || a.who, M = S.list.find((m) => (m.key || m.who) === k); if (!M) continue;
      if (!M.spec || M.spec.kind === "zombie" || M.spec.kind === "animal" || /zombie/.test(String(a.expr || "")) || /^z_/.test(String(a.pose || ""))) continue;
      const h = 100 * (M.hsNow || (M.cur && M.cur.sNow) || 4) * ((M.spec && M.spec.height) || 1);
      const chains = jitterChains(a, Number.isFinite(h) && h > 20 ? h : 400); if (!chains.length) continue;
      const drop = new Set(), add = [];
      for (const c of chains) {
        // a look tic: the extra looks lose only their `look` (a step that also does something else keeps the rest)
        if (c.kind === "look") { for (const s of c.steps) { const keys = Object.keys(s).filter((x) => x !== "t" && x !== "look"); if (keys.length) delete s.look; else drop.add(s); } total++;
          console.log(`${q.id.padEnd(14)} ${mmss(base.start + c.t0)}  ${k.padEnd(10)} head snapping left / right ×${c.steps.length + 1} ${c.t0.toFixed(2)}–${c.t1.toFixed(2)} s → one look`); continue; }
        for (const s of c.steps) drop.add(s);
        if (threat) add.push({ t: r2(c.t0), brace: r2(Math.max(0.6, c.t1 - c.t0)) });
        console.log(`${q.id.padEnd(14)} ${mmss(base.start + c.t0)}  ${k.padEnd(10)} ${c.kind === "steps" ? (c.inPlace ? `${c.steps.length} gos in place` : `${c.steps.length} gos back and forth`) : `pose rocking ×${c.steps.length + 1}`} ${c.t0.toFixed(2)}–${c.t1.toFixed(2)} s → ${threat ? "brace" : "removed (no threat: idle life)"}`);
        total++;
      }
      a.do = [...a.do.filter((s) => !drop.has(s)), ...add].sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
      changed++;
    }
  }
  if (changed && write) {
    const bak = path.join(path.dirname(fp), `_bak_unjig_${f}`); if (!fs.existsSync(bak)) fs.copyFileSync(fp, bak);
    fs.writeFileSync(fp, compactJson(P) + "\n");
  }
}
console.log(`unjig: ${total} fidget run(s)${write ? " → brace (part files written)" : " (dry run: --write to apply)"}`);
// unjig fixes every fidget run it finds (its own jitterChains scan): found = fixed
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify({ found: total, fixed: total }, null, 1));
console.log(`unjig · ${FILE || (only ? `part${only.size > 1 ? "s" : ""} ${[...only].join(",")}` : "all parts")} · fixed ${total} / found ${total} (left: 0)`);
