// Pose strip of TWO (or more) bodies of a motion stage at N moments — the skeletons from the side and from the front of
// the first actor, as drawn (final bodies: rides, reaches, bites) — judging carries, drags, hugs, a hand pulled up
// without the browser. The one-body strip is pipeline/h3/motion-strip.mjs.
//   node pipeline/h3/motion-pair-strip.mjs <episodeDir> --actors a,b[,c] --t0 s --t1 s [--n 10] [--out file.png]
//        [--prop <pair prop id>]  (draws that `scene.pairProps` prop as a box)
// Drawing: pipeline/h3/motion_pair_strip.py (Pillow). First actor black / red / blue, the others grey-green.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
if (!epArg || !opt("--actors")) {
  console.error("Usage: node pipeline/h3/motion-pair-strip.mjs <episodeDir> --actors a,b --t0 s --t1 s [--n 10] [--out file.png] [--prop id]");
  process.exit(1);
}
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");
const epDir = path.resolve(epArg);
const scene = readJson(path.join(epDir, "scene.json"));
const cast = readJson(path.join(epDir, "cast.json"));
const tracks = compileSceneTracks(scene, Object.entries(cast.actors), (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
const ids = opt("--actors").split(",");
for (const id of ids) if (!tracks.has(id)) throw new Error(`no motion actor "${id}"`);
const N = Number(opt("--n", 10));
const t0 = Number(opt("--t0", 0)), t1 = Number(opt("--t1", scene.duration));
const KEYS = ["pelvisP", "chestP", "neckP", "headP", "shLP", "elLP", "haLP", "shRP", "elRP", "haRP", "hipLP", "knLP", "anLP", "hipRP", "knRP", "anRP"];
let propAt = null;
const propId = opt("--prop", null);
if (propId) {
  const { pairPropAt } = await imp("props-pair.js");
  const spec = (scene.pairProps || []).find((p) => p.id === propId);
  if (!spec) throw new Error(`no pair prop "${propId}"`);
  propAt = (t) => pairPropAt(spec, t, (id, tt) => worldJoints(tracks.get(id), evalTrack(tracks.get(id), tt)));
}
const frames = [];
for (let i = 0; i < N; i++) {
  const t = N === 1 ? t0 : t0 + ((t1 - t0) * i) / (N - 1);
  const bodies = ids.map((id) => {
    const tr = tracks.get(id);
    const res = evalTrack(tr, t);
    const W = worldJoints(tr, res);
    const J = {};
    for (const k of KEYS) J[k] = [W[k].x, W[k].y, W[k].z];
    return { id, J, headR: tr.dims.headR * tr.dims.scale, clip: res.clip, yaw: res.root.yaw };
  });
  const f = { t: Number(t.toFixed(2)), bodies };
  if (propAt) {
    const p = propAt(t);
    if (p) f.prop = p.corners.map((c) => [c.x, c.y, c.z]);
  }
  frames.push(f);
}
const out = path.resolve(opt("--out", path.join(os.tmpdir(), `h3_pair_${ids.join("_")}.png`)));
const tmp = path.join(os.tmpdir(), `h3_pair_${process.pid}.json`);
fs.writeFileSync(tmp, JSON.stringify({ title: `${path.basename(epDir)} · ${ids.join(" + ")} · ${t0}-${t1}s`, frames }));
const r = spawnSync("python", [path.join(ROOT, "pipeline", "h3", "motion_pair_strip.py"), tmp, out], { stdio: "inherit" });
fs.unlinkSync(tmp);
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(`[H3 PAIR STRIP] ${out}`);
