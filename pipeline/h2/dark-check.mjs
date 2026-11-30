#!/usr/bin/env node
// dark-check.mjs — the darkness gate (darkness pass 2026-11-28, no motion level; guide/darkness.md). Every shot with `stage.dark` is mounted
// in the engine and played every 0.2 s; how lit each figure is comes from H2Stage.DARK.litAt (the lights the frame really drew):
//   NOLIGHT  nothing lights the shot at any sample (no torch, no lamp, no fire, no flash) — the viewer sees black: give someone a torch,
//            add a `pools` lamp, or drop `dark`
//   UNSEEN   a blow lands where neither the attacker's nor the target's head is lit (< 0.35) — the contact must be seen (owner rule: every
//            kill's contact on screen): aim the beam at it, step into a pool, or time it on a muzzle flash
//   HERO     the hero ("you…") stays unlit for more than 70 % of the shot — the story's face is lost in the dark: a spill pool, a headtorch,
//            or a lamp on the hero's side (a short reveal shot is fine: `dark.hero: "ok"` on the stage)
//   PLATE    `dark.plate` names a twin plate that is not in h2/plates/
//   WARN     the engine's own warnings (a beam following a missing actor, no light at all with auto off)
// Usage: node pipeline/h2/dark-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--json <out>] [--verbose]
// Clean = the summary line only. Exit 1 on any issue.
import fs from "node:fs";
import path from "node:path";
import { loadEngine } from "./engine-node.mjs";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a));
if (!dir) { console.error("usage: dark-check.mjs <ep dir> [--part N | --file <part file>] [--json <out>]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null), JOUT = opt("--json", null), VERB = args.includes("--verbose");
const rj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const plan = rj(path.join(dir, "shots.json"), { shots: [] });
const meta = new Map((plan.shots || []).map((s) => [s.id, s]));
const fmt = (t) => (t == null ? "?" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);

let shots;
if (PART || FILE) {
  const files = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f) && +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
  shots = files.flatMap((f) => (rj(path.isAbsolute(f) ? f : path.join(dir, f), { shots: [] }).shots || []).map((s) => ({ ...(meta.get(s.id) || {}), ...s })));
} else shots = (plan.shots || []).slice();
const darkOn = (d) => d != null && d !== false && d !== 0;
const todo = shots.filter((s) => s.stage && s.stage.plate && darkOn(s.stage.dark));
if (!todo.length) { console.log("dark-check: no dark shots"); if (JOUT) fs.writeFileSync(JOUT, "[]"); process.exit(0); }

const E = loadEngine(dir);
const DK = E.H2Stage.DARK;
const rows = [];
const add = (code, s, who, t, msg) => rows.push({ code, id: s.id, vt: fmt((s.start ?? 0) + (t || 0)), who, t: t == null ? null : +t.toFixed(1), msg });
const durOf = (s) => Math.max(0.2, (s.end ?? 0) - (s.start ?? 0)) || 4;
const LIT = 0.35;

for (const s of todo) {
  const st = s.stage, d = st.dark, D = durOf(s);
  if (d && typeof d === "object" && d.plate && !fs.existsSync(path.join(dir, "h2", "plates", `${d.plate}.jpg`))) add("PLATE", s, null, null, `dark.plate "${d.plate}" is not in h2/plates/`);
  let S;
  try { S = E.mountShot(s, D); } catch (e) { add("WARN", s, null, null, `mount failed: ${e.message}`); continue; }
  const sum = DK.summary(S) || { warn: [] };
  for (const w of sum.warn || []) add("WARN", s, null, null, w);
  // the blows of the shot: { t, by, target }
  const blows = [];
  for (const a of st.actors || []) { const key = a.key || String(a.who).split("@")[0]; for (const q of a.do || []) if (q && q.strike && typeof q.t === "number") blows.push({ t: q.t, by: key, target: typeof q.strike === "object" ? q.strike.target : null }); }
  const hero = (st.actors || []).find((a) => /^you(@|$)/.test(String(a.who || "")));
  const heroKey = hero ? hero.key || String(hero.who).split("@")[0] : null;
  let anyLight = false, heroDark = 0, heroN = 0;
  const N = Math.max(1, Math.round(D / 0.2));
  const headLit = (key) => { const A = S.actors[key]; return A && A.headPx && A.cur && !A.cur.hidden ? DK.litAt(S, A.headPx[0], A.headPx[1]) : null; };
  for (let i = 0; i <= N; i++) {
    const t = Math.min(D - 0.01, i * 0.2);
    try { E.render(S, t); } catch (e) { add("WARN", s, null, t, `render failed: ${e.message}`); break; }
    const L = (S._dkNow && S._dkNow.L) || [];
    if (L.some((l) => l.k > 0.05)) anyLight = true;
    if (heroKey) { const v = headLit(heroKey); if (v != null) { heroN++; if (v < LIT) heroDark++; } }
  }
  if (!anyLight) add("NOLIGHT", s, null, null, "nothing lights this dark shot at any moment");
  if (heroN && heroDark / heroN > 0.7 && !(d && typeof d === "object" && d.hero === "ok")) add("HERO", s, heroKey, null, `the hero is unlit ${Math.round((100 * heroDark) / heroN)} % of the shot`);
  for (const b of blows) {
    try { E.render(S, Math.min(D - 0.01, b.t)); } catch { continue; }
    const a = headLit(b.by), v = b.target ? headLit(b.target) : null;
    if ((a == null || a < LIT) && (v == null || v < LIT)) add("UNSEEN", s, b.by, b.t, `blow on ${b.target || "?"} lands in the dark (attacker ${a == null ? "-" : a.toFixed(2)}, target ${v == null ? "-" : v.toFixed(2)})`);
  }
  if (VERB) console.log(`  ${s.id}: beams ${(sum.beams || []).join(",") || "-"} · pools ${sum.pools} · auto ${sum.auto}${heroN ? ` · hero dark ${Math.round((100 * heroDark) / heroN)} %` : ""}`);
}

for (const r of rows) console.log(`${r.code.padEnd(8)} ${r.id} ${r.vt}${r.who ? ` ${r.who}` : ""}${r.t != null ? ` t=${r.t}` : ""} — ${r.msg}`);
const byCode = rows.reduce((m, r) => ((m[r.code] = (m[r.code] || 0) + 1), m), {});
console.log(`dark-check: ${todo.length} dark shot(s) — ${rows.length ? Object.entries(byCode).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
process.exit(rows.length && !args.includes("--report") ? 1 : 0);
