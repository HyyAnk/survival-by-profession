// Writes the H3 "pressed flat" demo stage `episodes/_h3_crush_test/` (owner 2026-12-10: a zombie crushed by a vehicle,
// a collapse or a heavy thing is pressed flat, the head always squashed, random arms / legs / the head come loose —
// engine/squash.js + sever.js `squash`, docs/h3-death-kinds.md):
//   A  a sedan drives down a road through two of the dead (`crush: true` contacts): knocked down under it, flat as the
//      front axle goes over; a third one beside the road is hit without `crush` (thrown, as before) to compare.
//   B  a beam swings down off its post onto one of the dead (fx beam_fall): crushed flat where it stands.
//   C  three of the dead walk off ledges onto hard ground: 2.6 m gets up, 5 m is killed and squashed, 11 m is smashed flat.
//   D  an explosion: two in its core are blown apart (head, arms, legs all off), one near loses a limb, one mid gets up.
//   E  four kinds of blast side by side (grenade, gas, charge, mine — blast-types.js), each with the dead at 1.3 / 2.8 / 4.8 m.
//   node pipeline/h3/motion-crush.mjs [--probe]   then  node pipeline/h3/build.mjs episodes/_h3_crush_test --skip-check
//   --probe: compiles the tracks and prints who is pressed flat when, and which parts come loose
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_crush_test");
const DURATION = 40;
const RIG = "d";
const T_BEAM = 9.0;
const BEAM = [14, 0];
// C: three ledges over hard ground (their edge at x = EDGE): 2.6 m (it gets up), 5 m (killed, squashed), 11 m (smashed)
// D: an explosion among four of the dead: two in its core (blown apart), one near (a limb or two), one mid (knocked down)
const BOOM = { at: [38, -20], t: 25.0 };
// E: four kinds of blast side by side (blast-types.js), each with three of the dead at 1.3, 2.8 and 4.8 m
const KINDS = [{ type: "grenade", at: [-24, 26], t: 32.0 }, { type: "gas", at: [-12, 26], t: 33.4 }, { type: "charge", at: [12, 26], t: 35.4 }, { type: "mine", at: [24, 26], t: 36.8 }];
const RINGS = [1.3, 2.8, 4.8];
const EDGE = 31, LEDGES = [{ id: "z5", h: 2.6, z: -5, t: 15.0 }, { id: "z6", h: 5, z: 0, t: 16.4 }, { id: "z7", h: 11, z: 5, t: 17.8 }];

const zlook = (i) => ({ zombie: true, height: 0.96 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }][i % 4] });
const cast = { rig: RIG, actors: { z1: zlook(0), z2: zlook(1), z3: zlook(2), z4: zlook(3), z5: zlook(4), z6: zlook(5), z7: zlook(6), z8: zlook(7), z9: zlook(8), z10: zlook(9), z11: zlook(10),
  ...Object.fromEntries(KINDS.flatMap((K, k) => RINGS.map((d, j) => [`e${k}${j}`, zlook(k * 3 + j)]))) } };

// --- A: the sedan, straight down the road (+z), not slowing for the dead
const car = {
  id: "car", model: { id: "car", variant: "sedan", seed: 3 }, curve: true,
  joints: { door_fl: [[0, 0]] },
  path: [{ t: 0, pos: [0, -26] }, { t: 0.6, pos: [0, -26] }, { t: 5.6, pos: [0, 12] }, { t: 7.4, pos: [0, 20], stop: true }],
};
const walk = (from, to, arrive) => ({ motion: { start: { pos: from, yaw: Math.atan2(to[0] - from[0], to[1] - from[1]) }, segs: [{ t0: 0, clip: "z_shamble", to, arrive, through: true }] } });
const actors = {
  // (they shamble down the road toward the car, on its line)
  z1: walk([0.3, -4], [0.1, -10], 9),
  z2: walk([-0.4, 3], [-0.2, -3], 9),
  // (one at the edge of the road, hit by the corner without `crush`: thrown, as before)
  z3: walk([1.6, 8.5], [0.9, 4], 9),
  // B: under the beam
  // (under the beam's free end (the beam runs along z, its post at +z): where it comes down hardest)
  z4: walk([BEAM[0], BEAM[1] - 2.4], [BEAM[0] + 0.1, BEAM[1] - 0.6], 12),
  // C: each stands on its ledge and shambles off the edge (`cause: "height"` below)
  // D: around the blast (they shamble toward it, where the noise is)
  z8: walk([BOOM.at[0] - 1.2, BOOM.at[1] - 0.6], [BOOM.at[0] - 0.3, BOOM.at[1] - 0.2], 26.5),
  z9: walk([BOOM.at[0] + 1.4, BOOM.at[1] + 0.9], [BOOM.at[0] + 0.4, BOOM.at[1] + 0.3], 26.5),
  z10: walk([BOOM.at[0] - 0.6, BOOM.at[1] + 2.9], [BOOM.at[0] - 0.4, BOOM.at[1] + 1.4], 28),
  z11: walk([BOOM.at[0] + 4.2, BOOM.at[1] - 2.2], [BOOM.at[0] + 2.6, BOOM.at[1] - 1.4], 28),
  // E: standing round each blast, facing it (each at its own angle)
  ...Object.fromEntries(KINDS.flatMap((K, k) => RINGS.map((d, j) => {
    const a = (j * 2.1 + k * 0.7), p = [K.at[0] + Math.sin(a) * d, K.at[1] + Math.cos(a) * d];
    return [`e${k}${j}`, { motion: { start: { pos: p, yaw: Math.atan2(K.at[0] - p[0], K.at[1] - p[1]) }, segs: [{ t0: 0, clip: "z_idle" }] } }];
  }))),
  ...Object.fromEntries(LEDGES.map((L) => [L.id, { motion: { start: { pos: [EDGE - 1.4, L.z], yaw: Math.PI / 2, y: L.h }, segs: [{ t0: 0, clip: "z_idle" }, { t0: L.t - 1.6, clip: "z_shamble", to: [EDGE + 0.3, L.z], arrive: L.t, through: true, fade: 0.3 }] } }])),
};
const contacts = [
  { kind: "fall", actor: "z1", zone: "torso", from: { vehicle: "car" }, crush: true },
  { kind: "fall", actor: "z2", zone: "torso", from: { vehicle: "car" }, crush: true },
  { kind: "fall", actor: "z3", zone: "torso", from: { vehicle: "car" } },
  ...LEDGES.map((L, i) => ({ kind: "fall", t: L.t, actor: L.id, cause: "height", land: i === 1 ? "back" : "front" })),
];

const prefabs = [{ type: "floor_plane", pos: [6, 0, 0], size: [80, 70], tex: "floorConcrete", repeat: [20, 18], color: "#646a74" }];
const box = (x, y0, y1, z0, z1, w, color) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true });
for (let z = -26; z < 24; z += 3) prefabs.push(box(-3.2, 0, 0.012, z, z + 1.4, 0.14, "#d8d2b8"));
// the beam's post
prefabs.push(box(BEAM[0], 0, 3.4, BEAM[1] + 2.12, BEAM[1] + 2.48, 0.36, "#5c4c3c"));
// the ledges: blocks 3 m deep, 4 m wide, their front face at x = EDGE
for (const L of LEDGES) prefabs.push(box(EDGE - 1.5, 0, L.h, L.z - 2, L.z + 2, 3, "#6d6a66"));

const world = {
  name: "H3 pressed flat (crush) demo",
  background: "#6f7c98",
  fog: { color: "#8a91a3", density: 0.012 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.25, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#a9b4cc", ground: "#4a443e", intensity: 1.0 },
    { id: "sun", type: "directional", color: "#ffd2a8", intensity: 1.6, pos: [24, 16, 18], target: [6, 0.5, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-34, 34, 30, -30], far: 90 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 pressed flat test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [car],
  fx: [{ kind: "explosion", at: BOOM.at, t: BOOM.t, size: 1, debris: 14, linger: 6 },
    ...KINDS.map((K) => ({ kind: "explosion", type: K.type, at: K.at, t: K.t, size: 1, debris: 12, linger: 5 })), { kind: "beam_fall", at: [BEAM[0], 3.2, BEAM[1]], len: 4.6, size: 0.3, yaw: 90, pivot: "a", t: T_BEAM, color: "#6b5a48" }],
  camera: { fov: 38, shots: [
    // from the roadside, the car comes through the two of them
    cam(0, 6.2, [9.5, 3.2, -8], [0, 0.6, -1], [9.0, 3.0, -2], [0, 0.4, 2], 40),
    // low, close: what is left on the road
    cam(6.2, 8.4, [3.4, 1.4, -8.5], [-0.2, 0.1, -3.5], [3.2, 1.2, -6.5], [-0.2, 0.1, -1], 36),
    // B: the beam
    cam(8.4, 13.6, [BEAM[0] + 7, 2.6, BEAM[1] - 2.5], [BEAM[0], 0.9, BEAM[1] - 0.2], [BEAM[0] + 5.6, 1.6, BEAM[1] - 2], [BEAM[0], 0.3, BEAM[1] - 0.6], 38),
    // C: the three ledges side by side, the ground in front of them
    cam(13.6, 20.6, [EDGE + 13, 5.5, 2], [EDGE, 4, 0], [EDGE + 12, 5, 1.5], [EDGE, 3.2, 0], 48),
    // low over what is left
    cam(20.6, 23.6, [EDGE + 6, 1.6, -3], [EDGE + 1.2, 0.1, 1.5], [EDGE + 5.4, 1.4, -2.4], [EDGE + 1.2, 0.1, 2], 40),
    // D: the blast, wide enough for the pieces to land in frame; then low over what is left
    cam(23.6, 28.2, [BOOM.at[0] + 9, 4.2, BOOM.at[1] + 9], [BOOM.at[0], 0.8, BOOM.at[1]], [BOOM.at[0] + 8.4, 3.8, BOOM.at[1] + 8.4], [BOOM.at[0], 0.4, BOOM.at[1]], 46),
    cam(28.2, 31.4, [BOOM.at[0] - 6.5, 2.6, BOOM.at[1] + 5], [BOOM.at[0], 0.1, BOOM.at[1]], [BOOM.at[0] - 6, 2.3, BOOM.at[1] + 4.6], [BOOM.at[0], 0.1, BOOM.at[1]], 44),
    // E: grenade + gas, then charge + mine
    cam(31.4, 35.0, [-18, 7.5, 12], [-18, 0.4, 26], [-18, 7.2, 12.6], [-18, 0.3, 26], 46),
    cam(35.0, DURATION, [18, 7.5, 12], [18, 0.4, 26], [18, 7.2, 12.6], [18, 0.3, 26], 46),
  ] },
  actors,
  contacts,
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 CRUSH] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

if (process.argv.includes("--probe")) {
  const { prepareVehicles } = await imp("vehicle-geo.js");
  await imp("clips/index.js");
  const { compileSceneTracks } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const fl = (tr.flats || []).map((f) => `flat @${f.t.toFixed(2)}`).join(" ") || "not flat";
    const sv = (tr.severs || []).map((s) => `${s.part}/${s.at}@${s.t.toFixed(2)}`).join(" ");
    console.log(`  ${id}: ${fl}${sv ? " · loose: " + sv : ""}`);
  }
}
