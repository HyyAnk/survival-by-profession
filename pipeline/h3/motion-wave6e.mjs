// Writes the H3 wave-6e test stage `episodes/_h3_wave6e_dead_car/`: the dead at a car and getting onto / off a MOVING
// vehicle (engine/motion-board-moving.js, clips/at-vehicle.js, the glass from vehicle-glass.js). In turn:
//    0– 5  cA  z1 slaps the driver's window of a parked sedan, its face at the pane; dv in the seat leans away, fends
//    5–10  cB  a wrecked sedan (no glass): z3 bends in over the sill, both arms in, clawing at dw
//   10–15  cD  a car with its driver door open: z5 grabs dd by the collar, hauls it out of the seat and drags it back
//   15–23  cC  z4 climbs onto a sedan's bonnet, claws at the windscreen; the car drives off, brakes hard: thrown off
//   23–41  pk  a pickup drives off with hr in the bed; rn runs it down, jumps onto the dropped tailgate; rp is pulled in by
//              the wrist (hr kneels at the tailgate); rn jumps off over the right rail, hr over the left, both roll
//   41–44  bs  st stands in the aisle of a bus pulling away, a hand on a grab pole
//   node pipeline/h3/motion-wave6e.mjs [--probe]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6e_dead_car
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6e_dead_car");
const DURATION = 44;
const RIG = "d";

const Z = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }][i % 3] });
const cast = {
  rig: RIG,
  actors: {
    dv: { height: 1, expr: "panic", hoodie: "#3a5a7a", trousers: "#2a2c33", shoes: "#3b2f27", hair: "crop", hairColor: "#1e1a18" },
    z1: Z(0),
    dw: { height: 1, expr: "panic", shirt: "#7a3b2e", trousers: "#1c1e23", shoes: "#3b2f27", cap: "#1d1f25" },
    z3: Z(1),
    dd: { height: 1, expr: "panic", coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
    z5: Z(2),
    z4: Z(1),
    hr: { height: 1, expr: "focused", shirt: "#4f6b3a", trousers: "#2a2c33", shoes: "#3b2f27", hair: "crop", hairColor: "#1e1a18" },
    rn: { height: 1, expr: "focused", hoodie: "#8a5a2e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25" },
    rp: { height: 1, expr: "panic", shirt: "#5a4a7a", trousers: "#2a2c33", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
    st: { height: 1, expr: "calm", coat: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", hair: "crop", hairColor: "#1e1a18" },
  },
};
// the vehicles (nose +z, the model's +x = its left)
const cA = { id: "cA", model: { id: "car", variant: "sedan", seed: 3 }, curve: true, path: [{ t: 0, pos: [0, 0] }] };
const cB = { id: "cB", model: { id: "car", variant: "sedan", seed: 5, state: "wrecked" }, curve: true, path: [{ t: 0, pos: [8, 0] }] };
const cD = { id: "cD", model: { id: "car", variant: "sedan", seed: 7 }, curve: true, path: [{ t: 0, pos: [16, 0] }], joints: { door_fl: [[0, 62]] } };
const T_DRIVE = 18.0, T_BRAKE = 21.0;
const cC = { id: "cC", model: { id: "car", variant: "sedan", seed: 9 }, curve: true,
  path: [{ t: 0, pos: [24, 0] }, { t: T_DRIVE, pos: [24, 0], stop: true }, { t: T_BRAKE, pos: [24, 10.5], v: 5 }, { t: T_BRAKE + 0.9, pos: [24, 12.7], stop: true }] };
const T_GO = 23.5;
const pk = { id: "pk", model: { id: "pickup", variant: "crew_cab", seed: 2 }, curve: true, ease: "smooth",
  path: [{ t: 0, pos: [34, 0] }, { t: T_GO, pos: [34, 0], stop: true }, { t: T_GO + 2.6, pos: [34, 4.2], v: 3.2 }, { t: 40, pos: [34, 48.7], v: 3.2 }, { t: 42.5, pos: [34, 52.6] }] };
const bs = { id: "bs", model: { id: "bus", seed: 1 }, curve: true, ease: "smooth", path: [{ t: 0, pos: [48, 0] }, { t: 40.5, pos: [48, 0], stop: true }, { t: 44.5, pos: [48, 12] }] };
const VEH = [cA, cB, cD, cC, pk, bs];
const scene0 = { vehicles: VEH };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);
const V = await imp("motion-vehicle.js");
const spot = (v, name, t = 0) => { const p = V.vehiclePoint(v, name, t); return [p.x, p.z]; };
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const seat = (vehicle, clip) => ({ ride: [{ t0: 0, t1: DURATION, vehicle, seat: "seat_driver", fade: 0, fadeOut: 0 }], segs: [{ t0: 0, clip }] });
const tb = spot(pk, "tail_board");
const actors = {
  // --- cA: the slaps
  dv: { motion: { ...seat("cA", "sit_drive"), segs: [{ t0: 0, clip: "sit_drive" }, { t0: 1.2, clip: "sit_fend_window", fade: 0.35 }] } },
  z1: { motion: { start: { pos: [3.4, -1.6], yaw: yawTo([3.4, -1.6], [1.6, 0.4]) },
    segs: [{ t0: 0, clip: "z_chase", to: [2.0, 0.3], arrive: 1.2 }],
    board: [{ t: 1.25, vehicle: "cA", how: "slap", window: "fl", t1: 9.5, at: "dv" }] } },
  // --- cB: the reach in
  dw: { motion: { ...seat("cB", "sit_drive"), segs: [{ t0: 0, clip: "sit_drive" }, { t0: 5.6, clip: "sit_fend_window", fade: 0.35 }] } },
  z3: { motion: { start: { pos: [11.2, -1.4], yaw: yawTo([11.2, -1.4], [9.5, 0.4]) },
    segs: [{ t0: 0, clip: "z_idle" }, { t0: 4.6, clip: "z_chase", to: [9.8, 0.3], arrive: 5.6, fade: 0.25 }],
    board: [{ t: 5.65, vehicle: "cB", how: "reach_in", window: "fl", t1: 14, at: "dw" }] } },
  // --- cD: dragged out by the collar
  dd: { motion: { ...seat("cD", "sit_drive"), alight: [{ t: 11.0, how: "dragged", by: "z5", vehicle: "cD" }] } },
  z5: { motion: { start: { pos: [19.6, -1.2], yaw: yawTo([19.6, -1.2], [17.6, 0.4]) },
    segs: [{ t0: 0, clip: "z_idle" }, { t0: 9.6, clip: "z_chase", to: [18.25, 0.35], arrive: 10.95, fade: 0.25 }, { t0: 14.7, clip: "z_shamble", to: [20.25, -0.42], arrive: 15.35, fade: 0.35 }, { t0: 15.35, clip: "z_shamble", to: [19.65, -0.3], arrive: 16.0, fade: 0.3 }, { t0: 16.3, clip: "z_crouch_over", yaw: 0, fade: 0.3 }],
    board: [{ t: 11.0, vehicle: "cD", how: "drag_out", door: "fl", who: "dd", dist: 2.4 }] } },
  // --- cC: onto the bonnet, thrown off on the brake
  z4: { motion: { start: { pos: [25.2, 5.4], yaw: yawTo([25.2, 5.4], [24, 3.2]) },
    segs: [{ t0: 0, clip: "z_idle" }, { t0: 14.2, clip: "z_chase", to: [24, 3.35], arrive: 15.4, fade: 0.25 }],
    board: [{ t: 15.45, vehicle: "cC", how: "bonnet", off: T_BRAKE, getup: true }] } },
  // --- pk: onto / off the moving pickup
  hr: { motion: { start: { pos: tb, yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }],
    board: [{ t: 0.3, vehicle: "pk", onto: "bed" }, { t: 30.95 - 1.216, how: "haul", who: "rp" }],
    alight: [{ t: 36.2, how: "jump", side: "left" }] } },
  rn: { motion: { start: { pos: [34.4, -6.0], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 24.6, clip: "run", to: { vehicle: "pk", point: "tail_board" }, arrive: 27.0, through: true, fade: 0.3 }],
    board: [{ t: 27.0, vehicle: "pk", onto: "bed", how: "jump", spot: [-0.5, 0.5] }],
    alight: [{ t: 34.6, how: "jump", side: "right" }] } },
  rp: { motion: { start: { pos: [33.6, -4.5], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 25.2, clip: "run", to: { vehicle: "pk", point: "tail_board+-0.3,0,0" }, arrive: 30.95, through: true, fade: 0.3 }],
    board: [{ t: 30.95, vehicle: "pk", onto: "bed", how: "pulled", by: "hr", spot: [0.35, -0.35], hold: false }] } },
  // --- bs: the bus aisle
  st: { motion: { start: { pos: [48, 0], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }], board: [{ t: 0, vehicle: "bs", onto: "aisle", spot: 0.62 }] } },
};

const prefabs = [{ type: "floor_plane", pos: [24, 0, 18], size: [110, 110], tex: "floorConcrete", repeat: [28, 28], color: "#646a74" }];
const world = {
  name: "H3 wave 6e: the dead at the car, onto / off a moving vehicle",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.008 },
  look: { mode: "cine", tone: "aces", exposure: 2.1, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.6, pos: [40, 22, 4], target: [24, 0.8, 18], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-50, 50, 50, -50], far: 120 },
  ],
  fx: {},
  prefabs,
};
const P = (v, p, t = 0) => { const F = V.vehicleFrame(v, t); const q = F.pos.clone().set(...p).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos); return [+q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3)]; };
const cam = (t0, t1, v, pos0, look0, pos1 = pos0, look1 = look0, fov = 38, tv = 0) => ({ t0, t1, fov, pos0: P(v, pos0, tv), pos1: P(v, pos1, tv), look0: P(v, look0, tv), look1: P(v, look1, tv), ease: "smoothstep" });
// (a camera fixed in the vehicle's frame: where that point is at t0 and at t1, a straight line between at its speed)
const track = (t0, t1, v, pos, look, fov = 40) => ({ t0, t1, fov, pos0: P(v, pos, t0), pos1: P(v, pos, t1), look0: P(v, look, t0), look1: P(v, look, t1), ease: "linear" });
const scene = {
  title: "H3 wave 6e: the dead at the car",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: VEH,
  camera: { fov: 38, shots: [
    // the driver's side, from ahead and out to the left: the dead at the window, the one inside
    cam(0, 5.0, cA, [4.2, 1.9, 3.4], [0.8, 1.15, 0.1], [4.0, 1.85, 3.0], [0.8, 1.15, 0.1], 38),
    cam(5.0, 10.0, cB, [4.2, 1.9, 3.4], [0.8, 1.05, 0.1], [4.0, 1.85, 3.0], [0.8, 1.05, 0.1], 38),
    cam(10.0, 15.0, cD, [4.6, 2.1, -3.6], [1.4, 0.7, 0.2], [4.4, 2.1, -3.2], [1.6, 0.6, 0.2], 42),
    // the bonnet, from ahead and to the side; then from the side as it drives and brakes
    cam(15.0, 18.2, cC, [3.6, 2.2, 6.2], [0, 1.0, 1.4], [3.4, 2.2, 6.0], [0, 1.0, 1.2], 40),
    { t0: 18.2, t1: 23.0, fov: 44, pos0: [33, 3.2, 8.5], pos1: [33, 3.2, 12.5], look0: [24, 0.8, 6.5], look1: [24, 0.6, 14.5], ease: "smoothstep" },
    // the pickup, from behind and to the side, riding along with it (cut into its beats; linear = it keeps pace)
    track(23.0, 26.2, pk, [3.4, 2.4, -8.5], [0, 1.0, -2.6]),
    track(26.2, 29.6, pk, [3.0, 2.2, -6.6], [0, 1.0, -2.6]),
    track(29.6, 33.4, pk, [3.4, 2.3, -5.6], [0, 1.1, -2.6], 40),
    track(33.4, 41.0, pk, [0.4, 3.4, -8.0], [0, 0.9, -1.4], 46),
    // (inside the bus as it pulls away: a camera that rides with it)
    ...[41, 41.75, 42.5, 43.25].map((t) => track(t, Math.min(t + 0.75, DURATION), bs, [-0.9, 2.1, -0.6], [0, 1.5, 2.6], 60)),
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
console.log(`[H3 WAVE6E] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

// --- the gate, every frame with the vehicles where they are:
//   HAND_OFF   a hand held on a vehicle point (glass, bonnet, windscreen, bed, rail, pole) more than 3 cm off it
//   GLASS      a body point of the dead past a window's pane (a pane that is there) or into the door below the sill
//   SCREEN     the head of the dead on the bonnet through the windscreen
//   HOOD       a knee / ankle / the pelvis under the bonnet while it rides it
//   FOOT_OFF   standing in the bed / the aisle: a foot off the floor (± 3 cm)
//   POP        a hand-off ground <-> vehicle that jumps (the pelvis' xz acceleration over 0.07 m per frame², near a ride's
//              start / end)
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, worldJoints, bodyPoint } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { vehicleGeo } = await imp("vehicle-geo.js");
  const { windowX, hoodY } = await imp("vehicle-glass.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  let bad = 0;
  const locOf = (v, t) => { const F = V.vehicleFrame(v, t), qi = F.quat.clone().invert(); return { F, loc: (w) => w.clone().sub(F.pos).applyQuaternion(qi).multiplyScalar(1 / F.scale) }; };
  const PTS = [["headP", "headR"], ["chestP", "chestR"], ["pelvisP", "pelvisR"], ["elLP", "limbR"], ["elRP", "limbR"], ["haLP", "handR"], ["haRP", "handR"], ["knLP", "limbR"], ["knRP", "limbR"], ["anLP", "limbR"], ["anRP", "limbR"]];
  const HAND = { handL: "haLP", handR: "haRP", footL: "anLP", footR: "anRP" };
  for (const id of Object.keys(sc.actors)) {
    const tr = tracks.get(id), D = tr.dims, dead = !!cast.actors[id].zombie;
    const W = { hand: 0, handAt: "", glass: -Infinity, glassAt: "", screen: -Infinity, hood: -Infinity, hoodAt: "", foot: 0, footAt: "", pop: 0, popAt: "" };
    const reaches = (tr.reach || []).filter((r) => r.board && r.target && r.target.vehicle);
    // (holds on another body — the collar, the wrist — not the claws, which are pulses)
    const holds = (tr.reach || []).filter((r) => r.board && r.target && r.target.actor && r.t1 - r.fadeOut - r.t0 - r.fade > 0.3);
    const rides = (tr.spec.ride || []).filter((r) => r.vehicle);
    const edges = rides.flatMap((r) => [r.t0, r.t1]).filter((t) => t > 0.05 && t < DURATION - 0.05);
    const pel = [];
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = worldJoints(tr, evalTrack(tr, t));
      pel.push(J.pelvisP.clone());
      for (const r of reaches) {
        // (a pulse — a slap — holds for no time: checked at its peak frame)
        const a0 = r.t0 + r.fade, a1 = r.t1 - r.fadeOut;
        if (a1 - a0 < 0.06 ? Math.abs(t - a0) > 0.5 / 30 : t < a0 + 0.02 || t > a1 - 0.02) continue;
        const v = VS.get(r.target.vehicle), { F, loc } = locOf(v, t), want = V.vehicleLocalPoint(v, r.target.point, t, F.at);
        if (!want) continue;
        const d = Math.max(0, want.distanceTo(loc(J[HAND[r.limb]])) * F.scale - (r.surface || 0));
        if (d > W.hand) { W.hand = d; W.handAt = `${r.limb} ${r.target.point.split("+")[0]} ${t.toFixed(2)}s`; }
      }
      for (const r of holds) {
        if (t < r.t0 + r.fade + 0.02 || t > Math.min(r.t1, DURATION) - r.fadeOut - 0.02) continue;
        const o = tracks.get(r.target.actor), JO = worldJoints(o, evalTrack(o, t)), P = bodyPoint(JO, r.target);
        const d = Math.max(0, P.world.distanceTo(J[HAND[r.limb]]) - (r.surface ?? P.surface) - D.handR * D.scale);
        if (d > W.hand) { W.hand = d; W.handAt = `${r.limb} ${r.target.actor}.${r.target.point} ${t.toFixed(2)}s`; }
      }
      if (dead) {
        for (const v of VS.values()) {
          const g = vehicleGeo(v), GL = g.glass;
          if (!GL) continue;
          const { F, loc } = locOf(v, t);
          for (const [dn, w] of Object.entries(GL.windows)) {
            const d = g.doors[dn], s = w.side;
            if (d && V.jointAt(v, dn, t, F.at) > 15) continue; // (the door is open: nothing in the way)
            const L = Object.fromEntries(PTS.map(([k]) => [k, loc(J[k])]));
            for (const [k, rk] of PTS) {
              const p = L[k], r = (D[rk] * D.scale) / F.scale;
              if (p.z < w.z0 - r || p.z > w.z1 + r || p.y < 0.2) continue;
              // (only a body that comes from outside: a point deeper in than the door's own width is a rider / over the bonnet)
              if (s * p.x < s * w.xBot - 0.3) continue;
              let pen;
              if (p.y > w.yBot && p.y < w.yTop) {
                if (!w.glass) continue; // (an open window: in it goes)
                pen = r - s * (p.x - windowX(w, p.y));
              } else {
                // below the sill: not inside the door's slab (between its outer and inner faces)
                const xo = w.xBot + s * 0.03, xi = d ? d.innerX : w.xBot - s * 0.1; // (the door's face under the glass; outerX would take the mirror in)
                if (s * p.x < s * xi - r) continue;
                pen = Math.min(r - s * (p.x - xo), r - s * (xi - p.x)); // (the nearer face: out through the outer, in through the inner)
              }
              pen *= F.scale;
              if (pen > W.glass) { W.glass = pen; W.glassAt = `${v.id}/${dn}/${k} ${t.toFixed(2)}s`; }
            }
            // an arm that goes in through an open window: it crosses the door's outer face above the sill
            if (!w.glass) for (const [a, b] of [["shLP", "elLP"], ["elLP", "haLP"], ["shRP", "elRP"], ["elRP", "haRP"]]) {
              const pa = loc(J[a]), pb = loc(J[b]), xo = w.xBot + s * 0.03;
              const fa = s * (pa.x - xo), fb = s * (pb.x - xo);
              if (fa * fb >= 0) continue;
              const k = fa / (fa - fb), y = pa.y + (pb.y - pa.y) * k, z = pa.z + (pb.z - pa.z) * k;
              if (z < w.z0 || z > w.z1) continue;
              const pen = (w.yBot + (D.limbR * D.scale) / F.scale - y) * F.scale;
              if (pen > W.glass) { W.glass = pen; W.glassAt = `${v.id}/${dn}/${a}-${b} sill ${t.toFixed(2)}s`; }
            }
          }
          const H = GL.hood, WS = GL.windscreen;
          if (H && WS) {
            const hp = loc(J.headP), hr = (D.headR * D.scale) / F.scale;
            if (Math.abs(hp.x) < WS.halfW && hp.z < WS.zBot + 0.1 && hp.z > WS.zTop - 0.1 && hp.y > WS.yBot - 0.1 && hp.y < WS.yTop) {
              const dist = (hp.z - WS.zBot) * WS.n[2] + (hp.y - WS.yBot) * WS.n[1];
              W.screen = Math.max(W.screen, (hr - dist) * F.scale);
            }
            for (const [k, rk] of PTS.slice(2)) {
              const p = loc(J[k]), r = (D[rk] * D.scale) / F.scale;
              if (Math.abs(p.x) > H.halfW - 0.05 || p.z < H.z0 + 0.05 || p.z > H.z1 - 0.05) continue;
              const pen = (hoodY(H, p.z) - (p.y - r)) * F.scale;
              if (pen > W.hood) { W.hood = pen; W.hoodAt = `${v.id}/${k} ${t.toFixed(2)}s`; }
            }
          }
        }
      }
      for (const r of rides) {
        if (r.point !== "root" || !(r.seat === "bed" || r.seat === "aisle_front")) continue;
        // (standing: the climb / jump done, not yet leaving: from the clip's spot to the next hand-off)
        const on0 = r.t0 + (r.seat === "bed" ? 2.6 : 0.1), on1 = Math.min(r.t1, DURATION) - 1.4;
        if (t < on0 || t > on1) continue;
        const busy = (tr.spec.segs || []).some((s) => s.board && /haul_in|bed_jump_off/.test(s.clip) && t > s.t0 - 0.1 && t < s.t0 + 3.9);
        if (busy) continue;
        const v = VS.get(r.vehicle), { F, loc } = locOf(v, t), y0 = V.vehicleLocalPoint(v, r.seat, t, F.at).y;
        for (const k of ["anLP", "anRP"]) {
          const e = (loc(J[k]).y - y0) * F.scale - D.ankleH * D.scale;
          if (Math.abs(e) > Math.abs(W.foot)) { W.foot = e; W.footAt = `${k} ${t.toFixed(2)}s`; }
        }
      }
    }
    for (let f = 1; f < pel.length - 1; f++) {
      const t = f / 30;
      if (!edges.some((e) => Math.abs(e - t) < 0.12)) continue;
      const a = Math.hypot(pel[f + 1].x - 2 * pel[f].x + pel[f - 1].x, pel[f + 1].z - 2 * pel[f].z + pel[f - 1].z);
      if (a > W.pop) { W.pop = a; W.popAt = `${t.toFixed(2)}s`; }
    }
    const flags = [W.hand > 0.03 && "HAND_OFF", W.glass > 0.01 && "GLASS", W.screen > 0.01 && "SCREEN", W.hood > 0.015 && "HOOD", Math.abs(W.foot) > 0.03 && "FOOT_OFF", W.pop > 0.07 && "POP"].filter(Boolean);
    bad += flags.length;
    const cm = (x) => (x * 100).toFixed(1);
    console.log(`  ${id.padEnd(3)} hand ${cm(W.hand)} cm${W.handAt ? " (" + W.handAt + ")" : ""}` + (dead ? ` · glass ${W.glass === -Infinity ? "-" : cm(W.glass) + " cm (" + W.glassAt + ")"} · screen ${W.screen === -Infinity ? "-" : cm(W.screen) + " cm"} · hood ${W.hood === -Infinity ? "-" : cm(W.hood) + " cm (" + W.hoodAt + ")"}` : "") +
      ` · floor ${W.footAt ? cm(W.foot) + " cm (" + W.footAt + ")" : "-"} · hand-off ${cm(W.pop)} cm/f² ${W.popAt}` + (flags.length ? `  ${flags.join(" ")}` : "  ok"));
  }
  console.log(`[H3 WAVE6E GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
