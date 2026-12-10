// Writes the H3 wave-6b-2 test stage `episodes/_h3_wave6b_climb/`: the high places (engine/motion-board.js climbs,
// clips/vehicles.js bed_climb / cab_climb_in / stand_ride, the way out = the way in played backwards).
//   bk  climbs into a pickup's bed over the tailgate (drops it, hands on its end, a knee up, stands), rides standing with a
//       hand on the rail while the pickup drives off through a turn, climbs back down at the stop (the tailgate lifted shut)
//   pd  the pickup's driver: gets in through its driver door (the kit pickup's driver side is −x: the mirrored car clip)
//   tc  climbs up into a box truck's cab (the step, the grab handles, sits, pulls the door shut), later climbs down facing
//       the cab and walks off
//   node pipeline/h3/motion-wave6b-climb.mjs [--probe]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6b_climb
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6b_climb");
const DURATION = 22;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    bk: { height: 1, expr: "focused", shirt: "#7a3b2e", trousers: "#2a2c33", shoes: "#3b2f27", hair: "crop", hairColor: "#1e1a18" },
    pd: { height: 1, expr: "calm", hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25" },
    tc: { height: 1, expr: "focused", coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
  },
};
const T_GO = 9.0, T_STOP = 14.6;
const pk = {
  id: "pk", model: { id: "pickup", variant: "crew_cab", seed: 2 }, curve: true, ease: "brake", round: 4,
  path: [{ t: 0, pos: [0, 0] }, { t: T_GO, pos: [0, 0] }, { t: T_GO + 2.8, pos: [0, 10] }, { t: T_GO + 4.6, pos: [6, 15.5] }, { t: T_STOP, pos: [8.6, 16.4] }],
};
const tk = { id: "tk", model: { id: "truck", variant: "box", seed: 4 }, curve: true, yaw: Math.PI, path: [{ t: 0, pos: [9, 3] }] };
const scene0 = { vehicles: [pk, tk] };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);
const V = await imp("motion-vehicle.js");
const spot = (v, name, t = 0) => { const p = V.vehiclePoint(v, name, t); return [p.x, p.z]; };
const from = (b, dx, dz) => [b[0] + dx, b[1] + dz];
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const tailB = spot(pk, "tail_board"), pdB = spot(pk, "board_fl"), tcB = spot(tk, "board_fl");
const tailEnd = spot(pk, "tail_board", T_STOP);
const bk0 = from(tailB, -1.2, -2.0), pd0 = from(pdB, -2.0, -1.2), tc0 = from(tcB, 1.8, 1.4);
const actors = {
  bk: { motion: {
    start: { pos: bk0, yaw: yawTo(bk0, tailB) },
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.2, clip: "walk", to: { vehicle: "pk", point: "tail_board" }, arrive: 2.2, fade: 0.3 }, { t0: 21.4, clip: "idle_alert", fade: 0.3 }],
    board: [{ t: 2.3, vehicle: "pk", onto: "bed" }],
    alight: [{ t: 17.0 }],
  } },
  pd: { motion: {
    start: { pos: pd0, yaw: yawTo(pd0, pdB) },
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.3, clip: "walk", to: { vehicle: "pk", point: "board_fl" }, arrive: 2.4, fade: 0.3 }],
    board: [{ t: 2.5, vehicle: "pk", door: "fl" }],
  } },
  tc: { motion: {
    start: { pos: tc0, yaw: yawTo(tc0, tcB) },
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: 3.0, clip: "walk", to: { vehicle: "tk", point: "board_fl" }, arrive: 4.9, fade: 0.3 },
      { t0: 15.9, clip: "walk", to: from(tcB, 1.8, -1.6), arrive: 18.4, fade: 0.3 }, { t0: 18.4, clip: "idle_alert", fade: 0.4 }],
    board: [{ t: 5.0, vehicle: "tk", door: "fl" }],
    alight: [{ t: 12.2 }],
  } },
};
void tailEnd;

const prefabs = [{ type: "floor_plane", pos: [4, 0, 8], size: [70, 70], tex: "floorConcrete", repeat: [18, 18], color: "#646a74" }];
const world = {
  name: "H3 wave 6b-2: the high places",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.01 },
  look: { mode: "cine", tone: "aces", exposure: 2.1, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.6, pos: [22, 18, 4], target: [4, 0.8, 8], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-24, 24, 24, -24], far: 70 },
  ],
  fx: {},
  prefabs,
};
// camera points in a vehicle's frame where it stands at t (model metres before its scale)
const P = (v, p, t = 0) => { const F = V.vehicleFrame(v, t); const q = F.pos.clone().set(...p).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos); return [+q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3)]; };
const cam = (t0, t1, v, pos0, look0, pos1 = pos0, look1 = look0, fov = 38, tv = 0) => ({ t0, t1, fov, pos0: P(v, pos0, tv), pos1: P(v, pos1, tv), look0: P(v, look0, tv), look1: P(v, look1, tv), ease: "smoothstep" });
const scene = {
  title: "H3 wave 6b-2 climb test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [pk, tk],
  camera: { fov: 38, shots: [
    // the pickup's back, from behind and to the side: the tailgate drops, bk climbs in
    cam(0, 5.4, pk, [-3.6, 2.4, -8.2], [0, 0.95, -2.4], [-3.4, 2.4, -7.8], [0, 1.0, -2.2], 40),
    // the truck's driver side, from behind the open door: tc climbs up into the cab
    cam(5.4, 9.0, tk, [-5.6, 2.1, -1.2], [-1.1, 1.25, 2.3], [-5.4, 2.1, -0.9], [-1.1, 1.3, 2.3], 40),
    // the pickup drives off with bk standing in the bed
    { t0: 9.0, t1: 12.2, fov: 40, frame: { on: "bk", size: "wide", from: 240, height: 5 }, follow: "pan" },
    // tc climbs down facing the cab
    cam(12.2, 15.8, tk, [-5.6, 2.1, -1.2], [-1.1, 1.3, 2.3], [-5.4, 2.1, -0.9], [-1.1, 1.2, 2.3], 40),
    // the pickup stopped: bk climbs back down over the tailgate and lifts it shut
    cam(15.8, DURATION, pk, [-3.8, 2.4, -8.0], [0, 0.95, -2.4], [-3.6, 2.4, -7.6], [0, 0.95, -2.4], 40, T_STOP),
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
console.log(`[H3 WAVE6B CLIMB] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

// --- the climb gate: held hands on their points (≤ 3 cm), no body point through an open door leaf, the head under the cab
// roof once inside, the feet ON the bed floor while it rides standing (± 3 cm) — every frame, the vehicles where they are
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { vehicleGeo } = await imp("vehicle-geo.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  let bad = 0;
  const locOf = (v, t) => { const F = V.vehicleFrame(v, t), qi = F.quat.clone().invert(); return { F, loc: (w) => w.clone().sub(F.pos).applyQuaternion(qi).multiplyScalar(1 / F.scale) }; };
  for (const id of Object.keys(sc.actors)) {
    const tr = tracks.get(id), D = tr.dims;
    const W = { hand: 0, handAt: "", leaf: Infinity, leafAt: "", head: -Infinity, foot: 0, footAt: "", per: {} };
    const reaches = (tr.reach || []).filter((r) => r.board && r.target && r.target.vehicle);
    const stands = (tr.spec.ride || []).filter((r) => r.point === "root" && r.seat === "bed");
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = worldJoints(tr, evalTrack(tr, t));
      for (const r of reaches) {
        const mid = (r.t0 + r.t1) / 2, short = r.t0 + r.fade > r.t1 - r.fadeOut;
        if (short ? Math.abs(t - mid) > 0.5 / 30 : t < r.t0 + r.fade || t > r.t1 - r.fadeOut) continue;
        const v = VS.get(r.target.vehicle), { F, loc } = locOf(v, t);
        // (a foot: its ankle an ankle height over the point)
        const foot = r.limb.startsWith("foot"), want = V.vehicleLocalPoint(v, r.target.point, t, F.at);
        if (foot) want.y += (D.ankleH * D.scale) / F.scale;
        const d = want.distanceTo(loc(J[{ handL: "haLP", handR: "haRP", footL: "anLP", footR: "anRP" }[r.limb]])) * F.scale;
        if (d > W.hand) { W.hand = d; W.handAt = `${r.target.point} ${t.toFixed(2)}s`; }
        const key = `${r.limb}:${r.target.point.split("+")[0]}@${r.t0.toFixed(1)}`;
        W.per[key] = Math.max(W.per[key] || 0, d);
      }
      for (const v of VS.values()) {
        const g = vehicleGeo(v), { F, loc } = locOf(v, t);
        for (const [dn, d] of Object.entries(g.doors)) {
          const ang = V.jointAt(v, dn, t, F.at);
          if (ang < 3) continue;
          const a = (ang * Math.PI) / 180, ax = d.axis[1] > 0 ? 1 : -1;
          const dx = d.along[0] * Math.cos(a) + ax * d.along[1] * Math.sin(a), dz = -ax * d.along[0] * Math.sin(a) + d.along[1] * Math.cos(a);
          for (const k of ["pelvisP", "chestP", "headP", "knLP", "knRP", "anLP", "anRP", "elLP", "elRP"]) {
            const p = loc(J[k]);
            if (p.y < d.yMin - 0.05 || p.y > d.yMax + 0.05) continue;
            const px = p.x - d.pivot[0], pz = p.z - d.pivot[2], along = px * dx + pz * dz;
            if (along < 0.05 || along > d.len) continue;
            const off = Math.abs(px * dz - pz * dx) * F.scale - (k === "headP" ? D.headR : /^(kn|an|el)/.test(k) ? D.limbR : 0.12) * D.scale;
            if (off < W.leaf) { W.leaf = off; W.leafAt = `${v.id}/${dn}/${k} ${t.toFixed(2)}s`; }
          }
        }
        // inside a cab (between the door lines, ahead of the cab's back): the head under its roof (the bbox top less 5 cm,
        // the truck's box excepted: the cab roof is measured by the door tops)
        const hp = loc(J.headP), dl = Object.values(g.doors)[0];
        if (dl && Math.abs(hp.x) < Math.abs(dl.innerX) - 0.05 && hp.z < dl.pivot[2] + 0.4 && hp.z > dl.pivot[2] - dl.len - 0.6) W.head = Math.max(W.head, hp.y + (D.headR * D.scale) / F.scale - (dl.yMax + 0.02));
      }
      // standing in the bed (the climb done, the climb-out not begun): both feet on the floor
      for (const r of stands) {
        const on0 = r.t0 + 3.0, on1 = Math.min(r.t1, DURATION) - 0.2 - (r.t1 < DURATION ? 2.6 : 0);
        if (t < on0 || t > on1) continue;
        const v = VS.get(r.vehicle), { F, loc } = locOf(v, t), bedY = V.vehicleLocalPoint(v, "bed", t, F.at).y;
        for (const k of ["anLP", "anRP"]) {
          const e = (loc(J[k]).y - bedY) * F.scale - D.ankleH * D.scale;
          if (Math.abs(e) > Math.abs(W.foot)) { W.foot = e; W.footAt = `${k} ${t.toFixed(2)}s`; }
        }
      }
    }
    if (process.argv.includes("--verbose")) console.log("   ", Object.entries(W.per).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(" · "));
    const flags = [W.hand > 0.03 && "HAND_OFF", W.leaf < -0.01 && "THROUGH_DOOR", W.head > 0.005 && "HEAD_ROOF", Math.abs(W.foot) > 0.03 && "FOOT_OFF_FLOOR"].filter(Boolean);
    bad += flags.length;
    console.log(`  ${id.padEnd(4)} hand gap ${(W.hand * 100).toFixed(1)} cm (${W.handAt}) · door leaf ${W.leaf === Infinity ? "-" : (W.leaf * 100).toFixed(1) + " cm (" + W.leafAt + ")"} · head vs roof ${W.head === -Infinity ? "-" : (W.head * 100).toFixed(1) + " cm"} · feet on bed ${W.footAt ? (W.foot * 100).toFixed(1) + " cm (" + W.footAt + ")" : "-"}` + (flags.length ? `  ${flags.join(" ")}` : "  ok"));
  }
  console.log(`[H3 WAVE6B CLIMB GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
