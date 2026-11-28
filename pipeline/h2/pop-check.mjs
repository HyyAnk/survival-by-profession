#!/usr/bin/env node
// H2 — nobody pops in or vanishes in the middle of the picture (owner 2026-11-24, H2-E018 27:58: "the schoolboy and a dead one suddenly
// appear — why does the engine so often forget people or make them pop in?"). The engine draws what the plan says; a plan that SHOWS an
// actor (`show: true`, or an actor that starts `hidden`) or HIDES one (`hide: true`) mid-shot makes him appear / disappear on the spot.
// For every such step this mounts the shot and looks at the frame just after it:
//   POPIN   he shows up inside the picture (more than 6 % in from every edge) — bring him in: walk / run in from off-frame, out of a door
//           (a hinge / rolldoor), out of a vehicle (`alight` / `get_out`), up through the floor (`emerge`), out of a wall (`wall_out`), out of the
//           water (`surface`), down a rope … or start him in the shot from t 0
//   VANISH  he disappears inside the picture without leaving it — walk him out of frame / through a door, `get_in` a vehicle, or `fade`
// A show / hide at the same moment on two copies of one person (a rider ↔ his twin on foot) is the vehicle case: use `get_out` / `get_in`.
//   node pipeline/h2/pop-check.mjs <ep dir> [--check] [--part N] [--report] [--json out.json]   (--check = the part files as they are now)      exit 1 when any (unless --report)
import fs from "node:fs";
import path from "node:path";
import { loadEngine, camRect } from "./engine-node.mjs";
import { collapseTakes, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")), part = opt("part") ? +opt("part") : null;
// --check: the part files' CURRENT stages over shots.json in memory (+ the carry pass) — writes nothing, for agents fixing parts in parallel
if (args.includes("--check")) {
  const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t])), pdir = path.join(dir, "h2", "parts");
  for (const f of fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f))) for (const q of JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8")).shots || []) {
    const t = byId[q.id]; if (!t) continue; if (q.stage !== undefined) t.stage = q.stage; if (q.cut !== undefined) t.cut = q.cut; else delete t.cut;
  }
  const { applyCarry } = await import("./carry.mjs"); applyCarry(dir, plan, { report: false, quiet: true });
}
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const SAFE = /^(board|alight|get_out|get_in|emerge|wall_out|surface|climb_out|climb_cab|mount|dismount|rope|fast_rope|abseil|drop_in|enter|exit)$/;
const E = loadEngine(dir), out = [];
const META = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, "h2", "plates_meta.json"), "utf8")); } catch { return {}; } })();
for (const s of collapseTakes(plan.shots)) {
  const st = s.stage; if (!st || !st.plate || (s.layout && s.layout !== "full") || !Array.isArray(st.actors)) continue;
  if (part && s.story_part !== part) continue;
  const dur = Math.max(0.2, s.end - s.start), ev = [];
  for (const a of st.actors) {
    const k = a.key || a.who, steps = a.do || [];
    const safe = (t) => steps.some((q) => Math.abs((q.t ?? 0) - t) < 0.6 && Object.keys(q).some((x) => SAFE.test(x)));
    for (const q of steps) {
      if (typeof q.t !== "number" || q.t < 0.05 || q.t > dur - 0.05) continue;
      if (q.show && !safe(q.t)) ev.push({ k, t: q.t, code: "POPIN" });
      if (q.hide && !q.fade && !safe(q.t)) ev.push({ k, t: q.t, code: "VANISH" });
    }
  }
  if (!ev.length) continue;
  let S; try { S = E.mountShot(s, dur); } catch { continue; }
  for (const e of ev) {
    const tt = e.code === "POPIN" ? e.t + 0.03 : Math.max(0, e.t - 0.03);
    try { E.render(S, tt, s.start + tt); } catch { continue; }
    const A = S.actors[e.k], c = A && A.cur; if (!c || c.hidden || !Number.isFinite(c.x)) continue;
    const r = camRect(S).r, w = r[2] - r[0], h = r[3] - r[1], m = 0.06;
    const inside = c.x > r[0] + m * w && c.x < r[2] - m * w && c.y > r[1] + m * h && c.y < r[3] + 0.25 * h; // feet may be below the frame
    if (!inside) continue;
    // a far speck (under 4 % of the frame height) is not seen popping; a door that opens / shuts within 0.8 s right where he is = he
    // comes through it
    const fh = 100 * (A.hsNow || c.sNow || 1) * ((A.spec && A.spec.height) || 1); if (fh < 0.04 * h) continue;
    // a door that moves within 0.8 s AND whose opening is where he is (measured plates_meta door quad, or the object's own x / w)
    const doorNear = (st.objects || []).some((o) => {
      if (!/^(hinge|rolldoor|slidedoor|doors|shutter|door_hands|oak_doors|fire_door|lift_car)$/.test(o.type)) return false;
      if (!(Array.isArray(o.open) ? o.open : []).some((kk) => Array.isArray(kk) && Math.abs(kk[0] - e.t) < 0.8)) return false;
      let x0 = null, x1 = null;
      const D = typeof o.door === "string" && META[st.plate] && META[st.plate].doors && META[st.plate].doors[o.door];
      if (D && Array.isArray(D.quad)) { const xs = D.quad.map((q) => q[0]); x0 = Math.min(...xs); x1 = Math.max(...xs); }
      else if (Number.isFinite(o.x)) { x0 = o.x; x1 = o.x + (Number.isFinite(o.w) ? o.w : 0); }
      if (x0 == null) return true; // a door we cannot place: give it the benefit
      const pad = Math.max(0.6 * (x1 - x0), 0.5 * fh);
      return c.x > x0 - pad && c.x < x1 + pad;
    });
    if (doorNear) continue;
    const sidT = takeIdAt(s, e.t), lt = e.t - ((s.takeShots || []).find((x) => x.id === sidT) || { off: 0 }).off; // a take: the shot's own clock in the message
    out.push({ xy: [c.x, c.y], h: fh, code: e.code, id: sidT, t: s.start + e.t, who: e.k, msg: e.code === "POPIN" ? `appears inside the picture at ${lt.toFixed(2)} s (${Math.round(c.x)}, ${Math.round(c.y)}) — bring him in (walk in, a door, get_out, emerge …)` : `disappears inside the picture at ${lt.toFixed(2)} s — walk him out / through a door, get_in, or fade` });
  }
}
// a SWAP (one copy hides as the other shows, at the same moment and the same spot: a jumper becoming a stander) is seamless
const swapped = new Set();
for (const a of out) for (const b of out) if (a !== b && a.id === b.id && a.code === "VANISH" && b.code === "POPIN" && Math.abs(a.t - b.t) < 0.06 && a.xy && b.xy && Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) < 0.35 * (a.h || 100)) { swapped.add(a); swapped.add(b); }
for (let i = out.length - 1; i >= 0; i--) if (swapped.has(out[i])) out.splice(i, 1);
out.sort((a, b) => a.t - b.t);
for (const o of out) console.log(`${o.code.padEnd(7)} ${o.id.padEnd(14)} ${mmss(o.t)}  ${String(o.who).padEnd(10)} ${o.msg}`);
const by = {}; for (const o of out) by[o.code] = (by[o.code] || 0) + 1;
console.log(`pop-check: ${out.length ? Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(out.map(({ xy, h, ...o }) => o), null, 1));
process.exit(out.length && !args.includes("--report") ? 1 : 0);
