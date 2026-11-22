// H2 — frame-by-frame probe (H2-E014 rev 5, owner 2026-10-28): a figure lying most of a shot that pops upright for < 0.6 s
// (a pose glitch). node pipeline/h2/pose-pops.mjs <episode dir> [--file h2/parts/p03.json] [--shots a,b] — prints each pop.
// at several times and reports errors and staging warnings.
//   node pipeline/h2/validate.mjs <episode dir> [--file h2/parts/p03.json] [--shots a,b]
// Exit 1 when any shot throws. Warnings: unknown plate/meta, feet outside the plate's walk area, an actor out of
// the camera frame for most of the shot, times past the shot end.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { CHANNEL_DIR, readJson, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots = args.file ? readJson(path.resolve(dir, args.file)).shots.map((s) => ({ ...byId[s.id], ...s })) : plan.shots;
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
shots = shots.filter((s) => s.stage);

class E {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.parentNode = null; this.style = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.children.indexOf(ref); c.parentNode = this; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this._text = v; }
  get textContent() { return this._text; }
  querySelector(sel) { const cls = sel.replace(/^\./, ""); const st = [...this.children]; while (st.length) { const n = st.shift(); if ((n.attrs.class || "").split(/\s+/).includes(cls)) return n; st.push(...n.children); } return null; }
}
const roots = {};
const ctx = { window: {}, document: { createElementNS: (ns, t) => new E(t), createElement: (t) => new E(t), querySelector: (s) => roots[s] }, console, Math, JSON };
ctx.window = ctx;
vm.createContext(ctx);
ctx.H2_DATA = {
  cast: readJson(path.join(dir, "h2", "cast.json")),
  world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
  plates: loadPlatesMeta(dir),
  env: null,
};
for (const f of ["rig.js", "stage.js"]) vm.runInContext(fs.readFileSync(path.join(CHANNEL_DIR, "h2", f), "utf8"), ctx, { filename: f });
const { H2Stage } = ctx;
// probe: actors that lie most of a shot but pop upright for a few frames
for (const s of shots) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4, st = s.stage;
  if (!JSON.stringify(st).includes("lie_")) continue;
  const root = new E("div"), cam = root.appendChild(new E("div")); cam.setAttribute("class", "h2cam");
  const svg = cam.appendChild(new E("svg")); svg.setAttribute("class", "h2svg");
  const tint = cam.appendChild(new E("div")); tint.setAttribute("class", "h2tint");
  const fl = root.appendChild(new E("div")); fl.setAttribute("class", "h2flash");
  let S2; try { S2 = H2Stage.mountShot(root, { id: s.id, stage: st }, dur); } catch (e) { console.log("ERR", s.id, e.message); continue; }
  S2.dur = dur;
  const rec = {};
  for (let f = 0; f <= Math.round(dur * 30); f++) {
    const t = f / 30; H2Stage.renderShot(S2, t, (s.start || 0) + t);
    for (const A of S2.list) { if (!A.J || A.cur.hidden) continue; const J = A.J, hy = J.head.c[1], fy = Math.max(...J.foot.map((p) => p[1])); (rec[A.key] ||= []).push([t, fy - hy, A.cur.pose]); }
  }
  for (const [k, r] of Object.entries(rec)) {
    const low = r.filter((x) => x[1] < 45).length;
    if (low < r.length * 0.4) continue; // mostly upright: not a lying actor
    let run = null; const pops = [];
    r.forEach((x, i) => { const up = x[1] > 60; if (up && !run) run = { a: x[0], i }; if ((!up || i === r.length - 1) && run) { const len = x[0] - run.a; if (len < 0.6) pops.push(`${run.a.toFixed(2)}s (${(len * 30 + 1).toFixed(0)} fr, pose ${r[run.i][2] && typeof r[run.i][2] === "object" ? JSON.stringify(r[run.i][2]) : r[run.i][2]})`); run = null; } });
    if (pops.length) console.log(`${s.id} ${k} at ${(s.start || 0).toFixed(1)}: ${pops.slice(0, 6).join(", ")}`);
  }
}
