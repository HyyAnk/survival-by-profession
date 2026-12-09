// Close-up judging stage for the H3 motion core: the camera goes right up to one joint of one actor at chosen moments
// of an existing stage (hands on a weapon, a hand on another body, a foot on the ground).
//   node pipeline/h3/motion-closeup.mjs <episodeDir> --actor fa --part handR --at "2.3,2.6,4.25" [--dist 0.9] [--side 1]
// writes episodes/_h3_closeup/ (the same world, cast and scene, other camera) — then build + snapshot it at those times.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir, readJson } from "../lib/common.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
if (!epArg || !opt("--actor") || !opt("--at")) {
  console.error('Usage: node pipeline/h3/motion-closeup.mjs <episodeDir> --actor <id> --part handR --at "t1,t2,…" [--dist 0.9] [--side 1]');
  process.exit(1);
}
const epDir = path.resolve(epArg);
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const scene = readJson(path.join(epDir, "scene.json"));
const cast = readJson(path.join(epDir, "cast.json"));
const world = readJson(path.join(epDir, "world.json"));
const tracks = compileSceneTracks(scene, Object.entries(cast.actors), (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
const tr = tracks.get(opt("--actor"));
if (!tr) throw new Error(`no motion actor "${opt("--actor")}" in ${epDir}`);
const KEY = { handR: "haRP", handL: "haLP", footR: "anRP", footL: "anLP", head: "headP", chest: "chestP" }[opt("--part", "handR")] || "haRP";
const dist = Number(opt("--dist", 0.9)), side = Number(opt("--side", 1));
const times = opt("--at").split(",").map(Number).sort((a, b) => a - b);
const shots = [];
times.forEach((t, i) => {
  const res = evalTrack(tr, t);
  const p = worldJoints(tr, res)[KEY];
  // from the actor's front-left / front-right, a little above
  const yaw = res.root.yaw + side * 0.9;
  const pos = [p.x + Math.sin(yaw) * dist, p.y + 0.18 * dist, p.z + Math.cos(yaw) * dist];
  const t0 = i === 0 ? 0 : (times[i - 1] + t) / 2, t1 = i === times.length - 1 ? scene.duration : (t + times[i + 1]) / 2;
  shots.push({ t0, t1, fov: 30, pos0: pos, pos1: pos, look0: [p.x, p.y, p.z], look1: [p.x, p.y, p.z], ease: "linear" });
});
const out = path.join(ROOT, "episodes", "_h3_closeup");
ensureDir(out);
const write = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", { ...world, name: "H3 close-up (judging)", look: { ...(world.look || {}), dof: null } });
write("cast.json", cast);
write("scene.json", { ...scene, title: "H3 close-up", camera: { fov: 30, shots } });
console.log(`[H3 CLOSEUP] wrote ${out} — ${opt("--actor")} ${opt("--part", "handR")} at ${times.join(", ")} s`);
