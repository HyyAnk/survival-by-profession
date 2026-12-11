// Writes the H3 wave-6f test stage `episodes/_h3_wave6f_heavy/`:
// Heavy work_machine, military, emergency & large truck joint automation + roof hatch entry, roof climb/stand, and truck bed boarding/standing:
//    0–12  tk      military:tank drives (scroll track_l/r), turret+gun track fx target, `gn` climbs onto cupola (`onto: "hatch"`, `hatch_in` -> `hatch_gunner`, `hatch_top` rotates with `turret`, not flipped with open `hatch` lid)
//    0–12  pb      military:plow_beast drives and auto-dips `plow` to shove stalled `stCar` aside (`attachVehicleShoves` collision auto blade/plow dip)
//    0–10  ap      military:apc parked; `rf` walks to rear, climbs onto roof (`onto: "roof"`, `roof_climb` -> `roof_stand` -> `roof_crouch`)
//    0–12  trBox   truck:box parked; `tb` walks to rear, opens `rear_door`, climbs onto cargo deck (`onto: "cargo"`, `truck_climb` -> `stand_ride`)
//    0–16  trFlat  truck:flatbed drives with lowered `ramp`; `tf` runs up and jumps onto moving deck (`onto: "cargo", how: "jump"`), rides holding headache rack, jumps off (`how: "jump"`)
//    0–12  wmFk    work_machine:forklift (`cab_open_in` doorless cab + `mast` slide automation), `wmEx` excavator (`slew`+`boom`+`bucket` IK), `fe` fire_engine (`ladder`), `rv` riot_van (`cage`), `wmDz` dozer (`blade`)
//
//   node pipeline/h3/motion-wave6f-heavy.mjs [--probe]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6f_heavy
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6f_heavy");
const DURATION = 16;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    gn: { height: 1, expr: "focused", shirt: "#3a4f38", trousers: "#2a2d26", shoes: "#1e1e1e", helmet: "#2c3428" },
    rf: { height: 1, expr: "focused", hoodie: "#4a5568", trousers: "#1f242c", shoes: "#2c221d", hair: "crop", hairColor: "#1b1714" },
    tb: { height: 1, expr: "focused", jacket: "#5c4028", trousers: "#2b303a", shoes: "#3b2f27", beanie: "#2f4f7a" },
    tf: { height: 1, expr: "focused", hoodie: "#8a5a2e", trousers: "#1c1e23", shoes: "#4d382a", cap: "#1d1f25" },
    op1: { height: 1, expr: "focused", overalls: "#d9822b", trousers: "#2a2d33", shoes: "#3b2f27", hardhat: "#e0b034" },
  },
};

const tk = {
  id: "tk",
  model: { id: "military", variant: "tank", seed: 1 },
  curve: true,
  ease: "smooth",
  path: [{ t: 0, pos: [0, 0], stop: true }, { t: 4.5, pos: [0, 0], stop: true }, { t: 10.5, pos: [0, 14] }],
};
const pb = {
  id: "pb",
  model: { id: "military", variant: "plow_beast", seed: 2 },
  curve: true,
  shoves: [{ target: "stCar" }],
  path: [{ t: 0, pos: [14, -4] }, { t: 8, pos: [14, 18] }],
};
const stCar = {
  id: "stCar",
  model: { id: "car", variant: "sedan", seed: 4, state: "wrecked" },
  curve: true,
  yaw: 1.35,
  path: [{ t: 0, pos: [14.2, 6.5] }],
};
const ap = {
  id: "ap",
  model: { id: "military", variant: "apc", seed: 3 },
  curve: true,
  path: [{ t: 0, pos: [26, 0] }],
};
const trBox = {
  id: "trBox",
  model: { id: "truck", variant: "box", seed: 5 },
  curve: true,
  path: [{ t: 0, pos: [38, 0] }],
};
const trFlat = {
  id: "trFlat",
  model: { id: "truck", variant: "flatbed", seed: 6 },
  curve: true,
  ease: "smooth",
  path: [{ t: 0, pos: [50, 0], stop: true }, { t: 2.0, pos: [50, 0], stop: true }, { t: 5.0, pos: [50, 5.2], v: 3.0 }, { t: 16.0, pos: [50, 38.2], v: 3.0 }],
};
const wmFk = {
  id: "wmFk",
  model: { id: "work_machine", variant: "forklift", seed: 7 },
  curve: true,
  path: [{ t: 0, pos: [62, 0] }],
  hydraulics: { mast: { t0: 3.5, t1: 5.5, to: 1.25 } },
};
const wmEx = {
  id: "wmEx",
  model: { id: "work_machine", variant: "excavator", seed: 8 },
  curve: true,
  path: [{ t: 0, pos: [74, 0] }],
  hydraulics: { target: [[0, [78, 1.0, 5.0]], [4, [70, 2.2, 5.0]]] },
};
const wmDz = {
  id: "wmDz",
  model: { id: "work_machine", variant: "dozer", seed: 9 },
  curve: true,
  path: [{ t: 0, pos: [86, 0] }, { t: 6, pos: [86, 12] }],
  plow_shove: { at: 2.0, dur: 1.6 },
};
const fe = {
  id: "fe",
  model: { id: "emergency", variant: "fire_engine", seed: 10 },
  curve: true,
  path: [{ t: 0, pos: [98, 0] }],
  hydraulics: { ladder: { t0: 1.0, t1: 3.5, to: 52 } },
};
const rv = {
  id: "rv",
  model: { id: "emergency", variant: "riot_van", seed: 11 },
  curve: true,
  path: [{ t: 0, pos: [110, 0] }],
  hydraulics: { cage: { t0: 1.0, t1: 2.5, to: 80 } },
};

const VEH = [tk, pb, stCar, ap, trBox, trFlat, wmFk, wmEx, wmDz, fe, rv];
const fx = [
  { kind: "tank_fire", vehicle: "tk", t: 6.0, until: 10.0, target: [6, 1.4, 16] },
];

const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
await prepareVehicles({ vehicles: VEH }, KIT);
const V = await imp("motion-vehicle.js");
const pt = (v, n, t = 0) => { const p = V.vehiclePoint(v, n, t); return [p.x, p.z]; };

const actors = {
  gn: {
    motion: {
      start: { pos: pt(tk, "hatch_deck"), yaw: Math.PI },
      segs: [{ t0: 0, clip: "idle_alert" }],
      board: [{ t: 0, vehicle: "tk", onto: "hatch" }],
    },
  },
  rf: {
    motion: {
      start: { pos: [pt(ap, "roof_board")[0], pt(ap, "roof_board")[1] - 1.6], yaw: 0 },
      segs: [
        { t0: 0, clip: "walk", to: { vehicle: "ap", point: "roof_board" }, arrive: 1.4 },
        { t0: 5.5, clip: "roof_crouch", fade: 0.4 },
      ],
      board: [{ t: 1.5, vehicle: "ap", onto: "roof" }],
    },
  },
  tb: {
    motion: {
      start: { pos: [pt(trBox, "cargo_board")[0], pt(trBox, "cargo_board")[1] - 1.5], yaw: 0 },
      segs: [{ t0: 0, clip: "walk", to: { vehicle: "trBox", point: "cargo_board" }, arrive: 1.3 }],
      board: [{ t: 1.4, vehicle: "trBox", onto: "cargo" }],
    },
  },
  tf: {
    motion: {
      start: { pos: [pt(trFlat, "cargo_board")[0] + 1.1, pt(trFlat, "cargo_board")[1] - 4.0], yaw: 0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 2.2, clip: "run", to: { vehicle: "trFlat", point: "cargo_board" }, arrive: 4.8, through: true, fade: 0.25 },
      ],
      board: [{ t: 4.8, vehicle: "trFlat", onto: "cargo", how: "jump" }],
      alight: [{ t: 10.6, how: "jump", side: "left" }],
    },
  },
  op1: {
    motion: {
      start: { pos: [pt(wmFk, "cab_enter")[0] + 1.3, pt(wmFk, "cab_enter")[1]], yaw: -Math.PI / 2 },
      segs: [{ t0: 0, clip: "walk", to: { vehicle: "wmFk", point: "cab_enter" }, arrive: 1.1 }],
      board: [{ t: 1.2, vehicle: "wmFk" }],
    },
  },
};

const prefabs = [{ type: "floor_plane", pos: [55, 0, 12], size: [160, 120], tex: "floorConcrete", repeat: [32, 32], color: "#646a74" }];
const world = {
  name: "Wave 6f Heavy",
  background: "#0b1018",
  look: { mode: "cine", tone: "aces", exposure: 2.0 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.5, pos: [60, 28, 10], target: [55, 1.0, 4], castShadow: true, shadowSize: 2048, bounds: [-70, 70, 70, -70], far: 160 },
  ],
  prefabs,
};
const stage = {
  id: "s01",
  title: "Wave 6f Heavy Vehicles, Roof Hatch, Roof Climb & Truck Bed",
  duration: DURATION,
  capsuleRadius: 0.2,
  vehicles: VEH,
  fx,
  actors,
  camera: {
    fov: 44,
    shots: [
      { t0: 0, t1: 5, pos0: [-4.0, 4.2, -4.0], pos1: [-4.0, 4.2, -3.0], look0: [0.0, 2.2, 0.0], look1: [0.0, 2.2, 1.0], ease: "smoothstep" },
      { t0: 5, t1: 9, pos0: [29.5, 3.8, -6.5], pos1: [29.5, 3.8, -5.5], look0: [26.0, 2.0, -1.5], look1: [26.0, 2.0, -1.0], ease: "smoothstep" },
      { t0: 9, t1: 12, pos0: [42.0, 3.6, -7.0], pos1: [42.0, 3.6, -6.0], look0: [38.0, 1.8, -1.5], look1: [38.0, 1.8, -1.0], ease: "smoothstep" },
      { t0: 12, t1: DURATION, pos0: [55.0, 4.2, 16.0], pos1: [55.0, 4.2, 26.0], look0: [50.0, 2.0, 22.0], look1: [50.0, 2.0, 32.0], ease: "linear" },
    ],
  },
};

ensureDir(OUT);
fs.writeFileSync(path.join(OUT, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(OUT, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(OUT, "scene.json"), JSON.stringify(stage, null, 2));
fs.mkdirSync(path.join(OUT, "h3"), { recursive: true });
fs.writeFileSync(path.join(OUT, "h3", "s01.json"), JSON.stringify(stage, null, 2));
fs.writeFileSync(
  path.join(OUT, "episode.json"),
  JSON.stringify({ id: "wave6f_heavy", method: "H3", h3: true, title: "Wave 6f Heavy", parts: [{ n: 1, title: "Wave 6f Heavy", scenes: ["s01"] }] }, null, 2),
);
console.log(`wrote ${OUT}`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  let bad = 0;

  // 1) Heavy joint + anchor chain checks
  const checks = [];
  const check = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    if (!ok) bad++;
  };

  // Tank: turret tracks at t=6, hatch lid opens > 60 deg at t=2, hatch_top stays upright (does NOT flip when hatch lid opens!), tracks scroll at t=8
  const tkV = VS.get("tk");
  const tkTurret6 = V.jointAt(tkV, "turret", 6);
  const tkHatch2 = V.jointAt(tkV, "hatch", 2);
  const tkHatchTop0 = V.vehicleLocalPoint(tkV, "hatch_top", 0);
  const tkHatchTop2 = V.vehicleLocalPoint(tkV, "hatch_top", 2);
  const tkScroll8 = V.jointAt(tkV, "track_l", 8);
  check("tank_turret_aim", Math.abs(tkTurret6) > 5, `turret@6s=${tkTurret6.toFixed(1)}deg`);
  check("tank_hatch_open", tkHatch2 > 60, `hatch@2s=${tkHatch2.toFixed(1)}deg`);
  check("tank_hatch_top_upright", tkHatchTop0 && tkHatchTop2 && Math.abs(tkHatchTop2.y - tkHatchTop0.y) < 0.08, `hatch_top dy=${(tkHatchTop2.y - tkHatchTop0.y).toFixed(3)}m`);
  check("tank_track_scroll", tkScroll8 > 1.0, `track_l@8s=${tkScroll8.toFixed(2)}m`);

  // Plow_beast collision shove auto-dips plow & moves stCar
  const pbV = VS.get("pb"), stV = VS.get("stCar");
  const st0 = V.vehicleAt(stV, 0), stEnd = V.vehicleAt(stV, 12);
  const pbPlow4 = V.jointAt(pbV, "plow", 4.4);
  check("plow_beast_shove_car", Math.hypot(stEnd.x - st0.x, stEnd.z - st0.z) > 1.5, `stCar moved ${Math.hypot(stEnd.x - st0.x, stEnd.z - st0.z).toFixed(2)}m`);

  // Forklift, excavator, dozer, fire_engine, riot_van
  const fkV = VS.get("wmFk"), exV = VS.get("wmEx"), dzV = VS.get("wmDz"), feV = VS.get("fe"), rvV = VS.get("rv");
  const fkFork0 = V.vehiclePoint(fkV, "fork", 0), fkFork6 = V.vehiclePoint(fkV, "fork", 6);
  const exSlew4 = V.jointAt(exV, "slew", 4), exBucket0 = V.vehiclePoint(exV, "bucket", 0), exBucket4 = V.vehiclePoint(exV, "bucket", 4);
  const dzBlade2 = V.jointAt(dzV, "blade", 2.2);
  const feTip0 = V.vehiclePoint(feV, "ladder_top", 0), feTip4 = V.vehiclePoint(feV, "ladder_top", 4);
  const rvCage3 = V.jointAt(rvV, "cage", 3);
  check("forklift_mast_lift", fkFork6.y - fkFork0.y > 0.9, `fork dy=${(fkFork6.y - fkFork0.y).toFixed(2)}m`);
  check("excavator_slew_ik", Math.abs(exSlew4) > 15 && Math.hypot(exBucket4.x - exBucket0.x, exBucket4.z - exBucket0.z) > 1.0, `slew=${exSlew4.toFixed(1)}deg`);
  check("dozer_blade_dip", dzBlade2 < -1, `blade@2.2s=${dzBlade2.toFixed(1)}deg`);
  check("fire_ladder_raise", feTip4.y - feTip0.y > 2.5, `ladder_top dy=${(feTip4.y - feTip0.y).toFixed(2)}m`);
  check("riot_van_cage", rvCage3 > 40, `cage@3s=${rvCage3.toFixed(1)}deg`);
  // Check cargo/ramp joints automatically driven by truck boarding
  const trBoxRear2 = V.jointAt(VS.get("trBox"), "rear_door", 2.5);
  const trFlatRamp5 = V.jointAt(VS.get("trFlat"), "ramp", 5.0);
  check("truck_box_rear_door", trBoxRear2 > 0.8, `rear_door=${trBoxRear2.toFixed(2)}m`);
  check("truck_flatbed_ramp", trFlatRamp5 > 70, `ramp=${trFlatRamp5.toFixed(1)}deg`);

  for (const c of checks) console.log(`  [${c.ok ? "OK" : "FAIL"}] ${c.name.padEnd(24)} ${c.detail}`);

  // 2) Actor reach / hand-off pop / elevated floor attachment checks
  const PTS = ["anLP", "anRP", "haLP", "haRP"];
  const locOf = (v, t) => {
    const F = V.vehicleFrame(v, t), inv = F.quat.clone().invert();
    return { F, loc: (wp) => wp.clone().sub(F.pos).applyQuaternion(inv).divideScalar(F.scale) };
  };
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id), D = tr.dims, reaches = (tr.reach || []).filter((r) => r.board && r.target?.vehicle), rides = (tr.spec.ride || []).filter((r) => r.vehicle);
    let worstHand = 0, worstFoot = 0, worstPop = 0, worstInfo = "";
    const pel = [], edges = new Set();
    for (const s of tr.spec.segs || []) if (s.board) edges.add(s.t0);
    for (const r of rides) if (r.board) { edges.add(r.t0); if (r.t1 < DURATION) edges.add(r.t1); }
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const ev = evalTrack(tr, t);
      const J = worldJoints(tr, ev);
      pel.push(J.pelvisP.clone());
      for (const r of reaches) {
        if (t < r.t0 + (r.fade || 0) + 0.05 || t > r.t1 - (r.fadeOut || 0) - 0.05) continue;
        let ptT = null;
        if (r.target.vehicle) ptT = V.vehiclePoint(VS.get(r.target.vehicle), r.target.point, t);
        if (!ptT) continue;
        const hp = J[r.limb === "handL" ? "haLP" : r.limb === "handR" ? "haRP" : r.limb === "footL" ? "anLP" : "anRP"];
        const d = hp.distanceTo(ptT);
        if (d > worstHand) { worstHand = d; worstInfo = `${r.limb}@${r.target.point} ${t.toFixed(2)}s`; }
      }
const stepFloor = (r, id) => {
        if (id === "gn") return r.seat === "roof_top";
        return r.seat === "roof_top" || r.seat === "cargo";
      };
      for (const r of rides) {
        if (r.point !== "root" || !stepFloor(r, id)) continue;
        if (t < r.t0 + 3.2 || t > Math.min(r.t1, DURATION) - 0.5) continue;
        if (id === "tf" && t > 10.4) continue;
        const v = VS.get(r.vehicle), { F, loc } = locOf(v, t), y0 = V.vehicleLocalPoint(v, r.seat, t, F.at).y;
        for (const k of ["anLP", "anRP"]) {
          const e = (loc(J[k]).y - y0) * F.scale - D.ankleH * D.scale;
          if (Math.abs(e) > Math.abs(worstFoot)) worstFoot = e;
        }
      }
    }
    for (let f = 1; f < pel.length - 1; f++) {
      const t = f / 30;
      if (![...edges].some((e) => Math.abs(e - t) < 0.12)) continue;
      const a = Math.hypot(pel[f + 1].x - 2 * pel[f].x + pel[f - 1].x, pel[f + 1].z - 2 * pel[f].z + pel[f - 1].z);
      if (a > worstPop) worstPop = a;
    }
    const actorBad = (worstHand > 0.04 ? 1 : 0) + (Math.abs(worstFoot) > 0.04 ? 1 : 0) + (worstPop > 0.09 ? 1 : 0);
    bad += actorBad;
    console.log(`  actor ${id.padEnd(4)} hand ${(worstHand * 100).toFixed(1)}cm ${worstInfo ? "(" + worstInfo + ")" : ""} · floor ${(worstFoot * 100).toFixed(1)}cm · pop ${(worstPop * 100).toFixed(1)}cm/f² ${actorBad ? "FAIL" : "ok"}`);
  }
  console.log(`[H3 WAVE6F GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
