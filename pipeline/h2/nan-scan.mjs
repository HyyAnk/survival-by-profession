#!/usr/bin/env node
// H2 — NaN scan (H2-E036, 2026-11-16: a `mullions` region given as a box drew "MNaN,NaN …" — invisible in validate's checks,
// a broken shape in the render). Mounts every stage shot in the node engine (rig.js + stage.js on the tiny DOM of
// engine-node.mjs), renders it every --step s (default 0.1) plus just after every keyed time in the stage ([t, …] keys such as
// open / shake windows, do-step t / at) and the end, and reports the first `NaN` in any drawn SVG attribute / transform, or a
// mount / render error. Prints only the offending shot ids; exit 1 when any is found, else 0.
// H2-E016 (2026-11-21): the old 5 moments (0, ¼, ½, ¾, end) missed a 0.2 s NaN window (a hinge `shake: [[0.5, 0.2]]` with no
// amplitude) that the render then hit; --quick keeps the 5 moments.
//   node pipeline/h2/nan-scan.mjs <ep dir> [--file h2/parts/pNN.json] [--shots a,b] [--step 0.1] [--quick]
// Run by `run.mjs h2-merge` after the merge (whole episode). validate.mjs makes the same NaN check on its own renders.
import path from "node:path";
import { readJson, parseArgs } from "../lib/common.mjs";
import { El, loadEngine } from "./engine-node.mjs";
import { expandTakes, collapseTakes } from "./takes.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || "");
if (!args._[0]) { console.error("usage: nan-scan.mjs <ep dir> [--file h2/parts/pNN.json] [--shots a,b]"); process.exit(2); }
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
let shots = args.file ? expandTakes(readJson(path.resolve(dir, args.file)).shots, byId).map((s) => ({ ...byId[s.id], ...s })) : plan.shots || [];
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
shots = collapseTakes(shots.filter((s) => s.stage));

const { H2Stage } = loadEngine(dir);
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
function findNaN(n) {
  const st = [n];
  while (st.length) {
    const e = st.pop();
    for (const [k, v] of Object.entries(e.attrs || {})) if (/NaN/.test(v)) return `<${e.tagName}${e.attrs.class ? ` .${e.attrs.class}` : ""}> ${k}="${String(v).slice(0, 60)}"`;
    if (e.style && typeof e.style.transform === "string" && /NaN/.test(e.style.transform)) return `<${e.tagName}> transform ${e.style.transform.slice(0, 60)}`;
    st.push(...(e.children || []));
  }
  return null;
}
// every time written in the stage: [t, …] key rows (first number of a row of 2+ numbers) and t / at fields; sampled just after
function keyTimes(node, out = new Set()) {
  if (Array.isArray(node)) {
    if (node.length >= 2 && node.every((v) => typeof v === "number") && Number.isFinite(node[0])) { out.add(node[0]); out.add(node[0] + node[1] / 2); }
    for (const v of node) if (v && typeof v === "object") keyTimes(v, out);
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) { if ((k === "t" || k === "at") && typeof v === "number") out.add(v); else if (v && typeof v === "object") keyTimes(v, out); }
  }
  return out;
}
const step = Math.max(0.02, Number(args.step) || 0.1);
function sampleTimes(stage, dur) {
  if (args.quick) return [0, 0.25, 0.5, 0.75, 0.999].map((f) => dur * f);
  const T = new Set([dur * 0.999]);
  for (let t = 0; t < dur; t += step) T.add(+t.toFixed(4));
  for (const k of keyTimes(stage)) for (const e of [0.01, 0.04]) if (k + e >= 0 && k + e < dur) T.add(+(k + e).toFixed(4));
  return [...T].sort((a, b) => a - b);
}
let bad = 0;
for (const s of shots) {
  const dur = s.dur || Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
  const root = new El("div"), cam = root.appendChild(new El("div")); cam.setAttribute("class", "h2cam");
  const svg = cam.appendChild(new El("svg")); svg.setAttribute("class", "h2svg");
  cam.appendChild(new El("div")).setAttribute("class", "h2tint");
  root.appendChild(new El("div")).setAttribute("class", "h2flash");
  let hit = null;
  try {
    const S = H2Stage.mountShot(root, { id: s.id, stage: s.stage }, dur);
    S.dur = dur;
    for (const t of sampleTimes(s.stage, dur)) {
      try { H2Stage.renderShot(S, t, (s.start || 0) + t); } catch (e) { hit = `t=${t.toFixed(2)} RENDER ERROR ${e.message}`; break; }
      const n = findNaN(root);
      if (n) { hit = `t=${t.toFixed(2)} ${n}`; break; }
    }
  } catch (e) { hit = `MOUNT ERROR ${e.message}`; }
  if (hit) { bad++; console.log(`NaN ${s.id}${s.start != null ? ` · ${fmt(s.start)}` : ""}: ${hit}`); }
}
console.log(`nan-scan: ${shots.length} stage shots · ${bad} with NaN / errors`);
process.exit(bad ? 1 : 0);
