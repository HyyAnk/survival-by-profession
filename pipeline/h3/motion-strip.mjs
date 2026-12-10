// Pose strip of a clip (or a short chain of clips) of the H3 motion core: the skeleton drawn from the side and from
// the front at N moments — a 2-second look at a move without the browser (authoring / judging hand-keyed clips).
//   node pipeline/h3/motion-strip.mjs <clip>[,<clip>…] [--out file.png] [--n 12] [--from <clip>] [--weapon bat]
//        [--grip]  (second hand on the handle)  [--zombie]  [--t0 s --t1 s]  [--target dist,height] (a strike target:
//        the clip's own strike lands its hand / weapon end there)
// The drawing itself is done by pipeline/h3/motion_strip.py (Pillow).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { ROOT } from "../lib/common.mjs";

const args = process.argv.slice(2);
const names = (args.find((a) => !a.startsWith("-")) || "").split(",").filter(Boolean);
if (!names.length) {
  console.error("Usage: node pipeline/h3/motion-strip.mjs <clip>[,<clip>…] [--out file.png] [--n 12] [--from clip] [--weapon bat] [--grip] [--zombie] [--target dist,height]");
  process.exit(1);
}
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { getClip } = await imp("motion.js");
const { compileTrack, evalTrack, worldJoints } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const zombie = args.includes("--zombie");
const weapon = opt("--weapon", null);
const WEAPON_LEN = { bat: 0.78, pipe: 0.7, machete: 0.6, knife: 0.22 };
// (the start: --from, else the one-shot's own `previewFrom` like the viewer, else the idle stance)
const first0 = getClip(names[0]);
const from = opt("--from", first0 && first0.kind === "oneshot" && first0.previewFrom ? first0.previewFrom : zombie ? "z_idle" : "idle_alert");
const lead = 0.6;
const segs = [{ t0: 0, clip: from }];
let t = lead;
const marks = [];
for (const n of names) {
  const c = getClip(n);
  segs.push({ t0: t, clip: n, fade: 0.2 });
  if (c.strike) marks.push({ t: t + c.strike.u * c.dur, name: "strike" });
  for (const e of c.events || []) marks.push({ t: t + e.u * c.dur, name: e.name });
  t += c.kind === "oneshot" ? c.dur : c.dur * 2;
}
const duration = t + 0.5;
const D = dimsForRig("d", { height: 1, zombie });
const spec = { start: { pos: [0, 0], yaw: 0 }, segs };
if (weapon) spec.upper = [{ t0: 0, clip: { machete: "blade_ready", knife: "knife_ready" }[weapon] || "melee_ready", fade: 0 }, { t0: lead + 0.05, clip: null, fade: 0.2 }];
if (args.includes("--grip")) spec.reach = [{ t0: 0, t1: duration, limb: "handL", target: { actor: "me", point: "handR" }, grip: -0.09, fade: 0, surface: 0, hand: "grip" }];
const first = getClip(names[0]);
// --auto: the clip's own range and the height of its level
const target = args.includes("--auto") && first.range ? `${(first.range * D.scale).toFixed(3)},${{ high: 1.45, mid: 1.05, low: 0.42, floor: 0.22 }[first.level] ?? 1.2}` : opt("--target", null);
if (target && first.strike) {
  const [dist, h] = target.split(",").map(Number);
  const tHit = lead + first.strike.u * first.dur;
  spec.reach = [...(spec.reach || []), { t0: tHit - 0.14, t1: tHit + 0.18, limb: first.strike.limb, target: [0, h, dist], fade: 0.14, fadeOut: 0.14, lean: 0.6, surface: 0, tip: first.strike.tip }];
}
const tr = compileTrack(spec, { id: "me", dims: D, duration, zombie });
// (a reach onto the own hand reads the own body: give the lone track its own joints)
tr.actorJoints = () => null;
const N = Number(opt("--n", 12));
const t0 = Number(opt("--t0", lead - 0.1)), t1 = Number(opt("--t1", duration - 0.45));
const frames = [];
const KEYS = ["pelvisP", "chestP", "neckP", "headP", "shLP", "elLP", "haLP", "shRP", "elRP", "haRP", "hipLP", "knLP", "anLP", "hipRP", "knRP", "anRP"];
for (let i = 0; i < N; i++) {
  const tt = t0 + ((t1 - t0) * i) / (N - 1);
  const res = evalTrack(tr, tt);
  const W = worldJoints(tr, res);
  const J = {};
  for (const k of KEYS) J[k] = [W[k].x, W[k].y, W[k].z];
  // toes and the weapon
  const ft = (s) => {
    const v = { x: 0, y: 0, z: 0.105 * D.scale };
    const q = W._F["ft" + s + "Q"];
    const p = W["an" + s + "P"];
    const vz = { x: 2 * (q.x * q.z + q.w * q.y), y: 2 * (q.y * q.z - q.w * q.x), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    return [p.x + vz.x * v.z, p.y + vz.y * v.z, p.z + vz.z * v.z];
  };
  J.toeL = ft("L");
  J.toeR = ft("R");
  if (weapon) {
    const q = W._F.haRQ, p = W.haRP, L = (WEAPON_LEN[weapon] || 0.7) * D.scale * (getClip(res.clip).reverseGrip ? -1 : 1);
    const vz = { x: 2 * (q.x * q.z + q.w * q.y), y: 2 * (q.y * q.z - q.w * q.x), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    J.tip = [p.x + vz.x * L, p.y + vz.y * L, p.z + vz.z * L];
  }
  const near = marks.find((m) => Math.abs(m.t - tt) < (t1 - t0) / (N - 1) / 2);
  frames.push({ t: Number((tt - lead).toFixed(2)), J, mark: near ? near.name : "", clip: res.clip, feet: [res.feet.L.w > 0.5 ? 1 : 0, res.feet.R.w > 0.5 ? 1 : 0] });
}
const out = path.resolve(opt("--out", path.join(os.tmpdir(), `h3_strip_${names[0]}.png`)));
const tmp = path.join(os.tmpdir(), `h3_strip_${process.pid}.json`);
fs.writeFileSync(tmp, JSON.stringify({ title: names.join(" -> ") + (weapon ? ` · ${weapon}` : ""), headR: D.headR * D.scale, frames, target: target ? target.split(",").map(Number) : null }));
const r = spawnSync("python", [path.join(ROOT, "pipeline", "h3", "motion_strip.py"), tmp, out], { stdio: "inherit" });
fs.unlinkSync(tmp);
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(`[H3 STRIP] ${out}`);
