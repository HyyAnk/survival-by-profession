// Loop seams of every gait (cycle clip) of the H3 motion core: the pose step across the wrap (u = 1 -> 0) against the
// steps inside the cycle, at 30 fps. A seam far above the clip's own fastest step is a jerk that repeats every stride.
//   node pipeline/h3/motion-seams.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "../lib/common.mjs";
const imp = (f) => import(pathToFileURL(path.join(ROOT, "channel", "h3", "engine", f)).href);
await imp("clips/index.js");
const { clipNames, getClip, sampleClip } = await imp("motion.js");
const ROT = ["pelvisRot", "lowSpineRot", "upChestRot", "headRot", "shL", "shR", "hipL", "hipR"], NUM = ["elL", "elR", "kneeL", "kneeR", "ankleL", "ankleR"];
const step = (A, B) => {
  let worst = 0, who = "";
  for (const k of ROT) { const d = 2 * Math.acos(Math.min(1, Math.abs(A.q[k].dot(B.q[k])))) * 57.3; if (d > worst) { worst = d; who = k; } }
  for (const k of NUM) { const d = Math.abs(A.n[k] - B.n[k]) * 57.3; if (d > worst) { worst = d; who = k; } }
  const py = Math.abs(A.pos.pelvisPos.y - B.pos.pelvisPos.y) * 1000, px = Math.hypot(A.pos.pelvisPos.x - B.pos.pelvisPos.x, A.pos.pelvisPos.z - B.pos.pelvisPos.z) * 1000;
  return { worst, who, py, px };
};
for (const n of clipNames()) {
  const c = getClip(n);
  if (c.kind !== "cycle") continue;
  const N = Math.max(8, Math.round(c.dur * 30));
  const steps = [];
  for (let i = 0; i < N; i++) steps.push(step(sampleClip(c, i / N), sampleClip(c, ((i + 1) % N) / N)));
  // the wrap = the step that crosses u = 1 -> 0: compare the steps around the seam with the rest
  const seam = [steps[N - 1], steps[0], steps[N - 2]];
  const inner = steps.slice(1, N - 2).map((s) => s.worst).sort((a, b) => a - b);
  const med = inner[Math.floor(inner.length / 2)], max = inner[inner.length - 1];
  const sw = Math.max(...seam.map((s) => s.worst));
  const s0 = seam.find((s) => s.worst === sw);
  const flag = sw > max * 1.25 && sw > 8 ? "  <-- SEAM" : "";
  console.log(`${n.padEnd(22)} seam ${sw.toFixed(1)} deg (${s0.who}) · inside: median ${med.toFixed(1)}, max ${max.toFixed(1)} · pelvis at seam ${Math.max(...seam.map((s) => s.py)).toFixed(0)} mm up/down, ${Math.max(...seam.map((s) => s.px)).toFixed(0)} mm sideways (inside max ${Math.max(...steps.slice(1, N - 2).map((s) => s.py)).toFixed(0)} / ${Math.max(...steps.slice(1, N - 2).map((s) => s.px)).toFixed(0)})${flag}`);
}
