// Writes the H3 wave-6b test stage `episodes/_h3_wave6b_board/`: getting in and out of a car (engine/motion-board.js,
// `motion.board` / `motion.alight`, clips/vehicles.js car_get_in / car_get_out / car_dive_in, mirrored `_m` for the doors
// on the other side). A parked sedan, turned on the lot (its frame is not the world's):
//   drv  walks to the driver's door, gets in (handle, the door opens, steps in back first, sits, swings the legs in, pulls
//        it shut), hands to the wheel; later gets out (the door pushed shut behind) and walks off
//   pas  the front passenger door, the other side (mirrored); later gets out fast and leaves the door open
//   run  jogs up to the rear left door and dives in head first, the door slammed behind
//   node pipeline/h3/motion-wave6b-board.mjs [--probe]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6b_board
//   --probe: the board gate — the hand on the handle / pull when it holds, the body clear of the door leaf while it
//   passes, the head under the roof once inside
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6b_board");
const DURATION = 15;
const RIG = "d";
const CAR_POS = [1.5, 0.8], CAR_YAW = 0.35;

const cast = {
  rig: RIG,
  actors: {
    drv: { height: 1, expr: "focused", hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25" },
    pas: { height: 1, expr: "calm", coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
    run: { height: 1, expr: "panic", shirt: "#7a3b2e", trousers: "#2a2c33", shoes: "#3b2f27", hair: "crop", hairColor: "#1e1a18" },
  },
};
const car = { id: "car", model: { id: "car", variant: "sedan", seed: 3 }, curve: true, yaw: CAR_YAW, path: [{ t: 0, pos: CAR_POS }] };
const scene0 = { vehicles: [car] };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);
const V = await imp("motion-vehicle.js");
const spot = (name) => { const p = V.vehiclePoint(car, name, 0); return [p.x, p.z]; };
const walkTo = (t0, arrive, clip, door) => ({ t0, clip, to: { vehicle: "car", point: "board_" + door }, arrive, fade: 0.3 });

const bFL = spot("board_fl"), bFR = spot("board_fr"), bRL = spot("board_rl"), sFL = spot("shut_fl");
const from = (b, dx, dz) => [b[0] + dx, b[1] + dz];
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const drv0 = from(bFL, 1.65, -1.15), pas0 = from(bFR, -2.3, 1.6), run0 = from(bRL, 3.2, -3.9);
const actors = {
  drv: { motion: {
    start: { pos: drv0, yaw: yawTo(drv0, bFL) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo(0.1, 2.0, "walk", "fl"), { t0: 11.6, clip: "walk", to: from(sFL, 1.7, -1.0), arrive: 13.6, fade: 0.3 }, { t0: 13.6, clip: "idle_alert", fade: 0.4 }],
    board: [{ t: 2.05, vehicle: "car", door: "fl" }],
    alight: [{ t: 9.0 }],
  } },
  pas: { motion: {
    start: { pos: pas0, yaw: yawTo(pas0, bFR) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo(0.3, 2.7, "walk", "fr"), { t0: 11.35, clip: "walk", to: from(bFR, -2.0, 0.1), arrive: 13.4, fade: 0.3 }, { t0: 13.4, clip: "idle_alert", fade: 0.4 }],
    board: [{ t: 2.75, vehicle: "car", door: "fr" }],
    alight: [{ t: 9.7, how: "quick" }],
  } },
  run: { motion: {
    start: { pos: run0, yaw: yawTo(run0, bRL) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo(3.15, 5.4, "jog", "rl")],
    board: [{ t: 5.45, vehicle: "car", door: "rl", how: "dive" }],
  } },
};

const prefabs = [{ type: "floor_plane", pos: [0, 0, 0], size: [60, 60], tex: "floorConcrete", repeat: [16, 16], color: "#646a74" }];
const world = {
  name: "H3 wave 6b: getting in and out",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.01 },
  look: { mode: "cine", tone: "aces", exposure: 2.1, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.6, pos: [18, 16, 14], target: [1, 0.8, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-14, 14, 14, -14], far: 60 },
  ],
  fx: {},
  prefabs,
};
const P = (p) => { const F = V.vehicleFrame(car, 0); const v = F.pos.clone().set(...p).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0: P(pos0), pos1: P(pos1), look0: P(look0), look1: P(look1), ease: "smoothstep" });
// (camera points in the car's frame, model metres before its scale: +x its left / the driver's side, +z its nose)
const scene = {
  title: "H3 wave 6b board test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [car],
  camera: { fov: 38, shots: [
    // the driver's side, front quarter: the driver gets in, the runner dives into the back
    cam(0, 7.4, [4.6, 1.9, 3.4], [0.9, 0.75, -0.3], [4.4, 1.9, 3.0], [0.9, 0.8, -0.4], 40),
    // the passenger side, high: the passenger got in, they sit
    cam(7.4, 9.6, [-4.2, 2.6, 2.4], [-0.2, 0.8, -0.3], [-4.0, 2.5, 2.1], [-0.2, 0.8, -0.3], 38),
    // high, from the front: both get out, one on each side
    cam(9.6, DURATION, [0.4, 5.2, 6.4], [0.2, 0.5, -0.8], [0.4, 5.0, 6.0], [0.2, 0.5, -0.8], 42),
  ] },
  actors,
  contacts: [],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE6B BOARD] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

// --- the board gate
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { vehicleGeo } = await imp("vehicle-geo.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const spec = sc.vehicles[0], g = vehicleGeo(spec);
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  let bad = 0;
  const F = V.vehicleFrame(spec, 0), qi = F.quat.clone().invert();
  const loc = (w) => w.clone().sub(F.pos).applyQuaternion(qi).multiplyScalar(1 / F.scale);
  for (const id of Object.keys(sc.actors)) {
    const tr = tracks.get(id), D = tr.dims;
    const Wst = { hand: 0, handAt: "", leaf: Infinity, leafAt: "", head: -Infinity };
    const reaches = (tr.reach || []).filter((r) => r.board && r.target && r.target.vehicle);
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = worldJoints(tr, evalTrack(tr, t));
      // hands that hold (the middle of the window, faded fully in)
      for (const r of reaches) {
        // (where it holds fully — or, a short grip that never quite does, the middle of its window)
        const mid = (r.t0 + r.t1) / 2, short = r.t0 + r.fade > r.t1 - r.fadeOut;
        if (short ? Math.abs(t - mid) > 0.5 / 30 : t < r.t0 + r.fade || t > r.t1 - r.fadeOut) continue;
        const want = V.vehicleLocalPoint(spec, r.target.point, t), got = loc(J[r.limb === "handL" ? "haLP" : "haRP"]);
        const d = want.distanceTo(got) * F.scale;
        if (d > Wst.hand) { Wst.hand = d; Wst.handAt = `${r.target.point} ${t.toFixed(2)}s`; }
        Wst.per = Wst.per || {};
        const key = `${r.limb}:${r.target.point}@${r.t0.toFixed(1)}`;
        Wst.per[key] = Math.max(Wst.per[key] || 0, d);
      }
      // the door leaves: every body point vs each open leaf (a flat panel from the hinge, its own angle)
      for (const [dn, d] of Object.entries(g.doors)) {
        const ang = V.jointAt(spec, dn, t);
        if (ang < 3) continue;
        const a = (ang * Math.PI) / 180;
        // the leaf's direction (shut = `along`), turned about the hinge's axis
        const ax = d.axis[1] > 0 ? 1 : -1;
        const dx = d.along[0] * Math.cos(a) + ax * d.along[1] * Math.sin(a), dz = -ax * d.along[0] * Math.sin(a) + d.along[1] * Math.cos(a);
        for (const k of ["pelvisP", "chestP", "headP", "knLP", "knRP", "anLP", "anRP", "elLP", "elRP"]) {
          const p = loc(J[k]);
          if (p.y < d.yMin - 0.05 || p.y > d.yMax + 0.05) continue;
          const px = p.x - d.pivot[0], pz = p.z - d.pivot[2];
          const along = px * dx + pz * dz;
          if (along < 0.05 || along > d.len) continue;
          const off = Math.abs(px * dz - pz * dx) * F.scale - (k === "headP" ? D.headR : k.startsWith("kn") || k.startsWith("an") || k.startsWith("el") ? D.limbR : 0.12) * D.scale;
          if (off < Wst.leaf) { Wst.leaf = off; Wst.leafAt = `${dn}/${k} ${t.toFixed(2)}s`; }
        }
      }
      // inside: the head under the roof
      const hp = loc(J.headP);
      if (Math.abs(hp.x) < g.bbox.max[0] - 0.15 && hp.z < g.bbox.max[2] - 0.6 && hp.z > g.bbox.min[2] + 0.6) Wst.head = Math.max(Wst.head, hp.y + (D.headR * D.scale) / F.scale - (g.bbox.max[1] - 0.05));
    }
    if (process.argv.includes("--verbose")) console.log("   ", Object.entries(Wst.per || {}).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(" · "));
    const flags = [Wst.hand > 0.03 && "HAND_OFF", Wst.leaf < -0.01 && "THROUGH_DOOR", Wst.head > 0.005 && "HEAD_ROOF"].filter(Boolean);
    bad += flags.length;
    console.log(`  ${id.padEnd(4)} hand gap ${(Wst.hand * 100).toFixed(1)} cm (${Wst.handAt}) · door leaf ${Wst.leaf === Infinity ? "-" : (Wst.leaf * 100).toFixed(1) + " cm (" + Wst.leafAt + ")"} · head vs roof ${Wst.head === -Infinity ? "-" : (Wst.head * 100).toFixed(1) + " cm"}` + (flags.length ? `  ${flags.join(" ")}` : "  ok"));
  }
  console.log(`[H3 WAVE6B BOARD GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
