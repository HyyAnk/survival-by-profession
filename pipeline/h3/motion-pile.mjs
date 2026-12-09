// Writes the H3 pile test stage `episodes/_h3_pile_test/`: bodies on the ground are ground —
//   1) the living and a body in the way: round it · across it, treading on it · one foot up on it · both feet on it
//   2) the dead tread on the dead: a charge across bodies, cut down at the fighter's feet — the fresh ones fall onto the old
//   3) a mass kill: twelve run into a rifle's line of fire and come to lie on each other, the last ones climb the pile
// Owner rule (2026-12-09): on their feet two bodies overlap by at most ~10 % of the thinner part, once one is down by
// ~40 % (motion-track.js SINK) — that is what lets a foot stand on a body and a pile grow.
//   node pipeline/h3/motion-pile.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_pile_test");
const R = Math.PI / 2;
const CUT = [13.2, 22.4];
const DURATION = 36;

const LOOKS = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }, { hoodie: "#57504a" }];
const zombieLook = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", ...LOOKS[i % LOOKS.length] });
const LAID = ["c1", "c2", "c3", "b1", "b2", "b3"];
const CHARGE = ["zb1", "zb2", "zb3", "zb4"];
const HORDE = Array.from({ length: 12 }, (_, i) => "zm" + (i + 1));

const cast = {
  rig: "d",
  actors: {
    w: { height: 1.02, hoodie: "#5a4a3c", trousers: "#1c1e23", shoes: "#3b2f27", hair: "swept_crop", hairColor: "#282320", expr: "grim" },
    fb: { height: 1.0, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", melee: "machete", expr: "grim" },
    g: { height: 1.02, shirt: "#2b4257", vest: "#1a2026", helmet: "#1d2329", trousers: "#1c2530", shoes: "#22262b", longGun: true, expr: "focused" },
    ...Object.fromEntries([...LAID, ...CHARGE, ...HORDE].map((id, i) => [id, zombieLook(i)])),
  },
};

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 40; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-12 + h(i, 12.9898) * 52, 2.4 + h(i, 78.233) * 3.2, -8 - h(i, 39.425) * 8], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = {
  name: "H3 pile test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [22, 11, 13], target: [16, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-30, 30, 12, -12], far: 50 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [11, 4.2, -3], target: [16, 1, 0.5] },
    { id: "rimWarm", type: "directional", color: "#ff9d4d", intensity: 1.5, pos: [21, 2.6, -3.5], target: [16, 1.1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [16, 0, 0], size: [100, 60], tex: "floorConcrete", repeat: [23, 14], color: "#566070" },
    { type: "wall_box", pos: [16, 5, -18], size: [100, 10, 0.2], tex: "wallHall", repeat: [13, 2] },
    ...orbs,
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

const actors = {};
const contacts = [];
// a body that lies there from the start (yaw 0 = it lies along z, head toward -z; its hips are at `pos`)
const laid = (id, x, z, yaw) => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs: [{ t0: 0, clip: "z_dead_still" }] } });
const hit = (by, on, o = {}) => contacts.push({ kind: "attack", t: "meet", by, on, move: "auto", ...o });

// --- 1) the living and a body in the way --------------------------------------------------------------------------
// c1 lies across his way: he goes ROUND it (the default of the living: `corpses: "around"`).
// c2 lies across his way: this stretch says `over: true` — he walks straight on and treads on it: one foot on its belly,
// the next on its outstretched arm (arms and hands are ground too).
// c3: he stops short of it, puts ONE foot up on it (clip `foot_on_body`), then steps up and stands on it with BOTH feet.
const C3 = { x: 9.2, z: 0.5 };
laid("c1", 2.3, 0.65, 0);
laid("c2", 5.6, 0.4, Math.PI); // (moved below: one of his footfalls comes down on its belly, the next one on its ARM)
laid("c3", C3.x, C3.z, Math.PI); // (head toward +z: his right foot comes down on the belly)
const T1 = { go: 0.5, past1: 3.6, past2: 6.3, at3: 7.9, footUp: 8.1, stepUp: 9.9, on: 10.9, off: 12.0 };
actors.w = {
  motion: {
    start: { pos: [-0.6, 0.5], yaw: R },
    segs: [
      { t0: 0, clip: "idle_alert" },
      { t0: T1.go, clip: "walk", to: [3.9, 0.5], arrive: T1.past1, through: true, fade: 0.35 },
      { t0: T1.past1, clip: "walk", to: [7.2, 0.5], arrive: T1.past2, through: true, over: true, fade: 0.2 },
      { t0: T1.past2, clip: "walk", to: [C3.x - 0.42, C3.z], arrive: T1.at3, fade: 0.2 },
      { t0: T1.footUp, clip: "foot_on_body", yaw: R, fade: 0.25 },
      { t0: T1.stepUp, clip: "walk", to: [C3.x - 0.02, C3.z + 0.13], arrive: T1.on, over: true, yaw: R, smooth: 0.3, fade: 0.3 },
      { t0: T1.on, clip: "idle_alert", yaw: R, fade: 0.35 },
      { t0: T1.off, clip: "walk", to: [11.6, 0.5], arrive: DURATION, over: true, fade: 0.35 },
    ],
    look: [{ t0: 7.2, t1: 11.9, target: [C3.x, 0.2, C3.z + 0.3], weight: 0.6, fade: 0.5 }],
  },
};

// --- 2) the dead tread on the dead ---------------------------------------------------------------------------------
// three bodies lie between them and the fighter; they run straight across (the default of the dead: `corpses: "over"`)
// and are cut down as they come — each new body falls where the fight is, onto what lies there already
const FB = { x: 15.2, z: 0.5 };
actors.fb = { motion: { start: { pos: [FB.x, FB.z], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };
laid("b1", 17.3, 0.62, 0);
laid("b2", 18.5, 0.3, Math.PI);
laid("b3", 19.7, 0.55, 0.5);
CHARGE.forEach((id, i) => {
  const x = 23 + i * 1.9, z = [0.35, 0.7, 0.5, 0.42][i], t0 = CUT[0] + 0.5 + i * 0.75;
  const arrive = t0 + (x - FB.x - 0.55) / speedOf("z_run", id) + 0.5;
  actors[id] = { motion: { start: { pos: [x, z], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, clip: "z_run", to: { actor: "fb", gap: 0.55, at: t0 }, arrive, through: true, fade: 0.35 }, { t0: arrive, clip: "z_grapple", fade: 0.3 }] } };
});
hit("fb", "zb1");
hit("fb", "zb2", { point: "chest", result: "stagger", strength: 1.2 });
hit("fb", "zb2");
hit("fb", "zb3");
hit("fb", "zb4");

// --- 3) a mass kill: the pile ----------------------------------------------------------------------------------------
// a rifle on a line; twelve run into it one after the other and drop within two steps of each other. Whoever falls
// where a body lies comes to rest ON it (pressed in by ~40 %), whoever comes after runs up over the pile.
const G = { x: 28.6, z: 0.5 };
const KILL = { x: 33.2, z: 0.5 };
const FALLS = ["z_dead_fwd", "z_dead_back", "z_dead_crumple", "z_dead_spin", "z_dead_fold", "z_dead_knees"];
const T3 = { first: CUT[1] + 2.0, every: 0.62 };
const shots = [];
HORDE.forEach((id, i) => {
  const tk = T3.first + i * T3.every;
  const kx = KILL.x + [0.2, 0.75, 0, 0.5, 0.95, 0.3, 0.6, 0.1, 0.85, 0.4, 0.65, 0.25][i];
  const kz = KILL.z + [0.1, -0.35, 0.4, -0.1, 0.3, -0.45, 0.05, 0.45, -0.25, 0.2, -0.05, 0.35][i];
  // (a stream: they all set off together, strung out along the way in — nobody stands waiting in anybody's path)
  const v = speedOf("z_run", id);
  const t0 = CUT[1] + 0.2;
  const z0 = kz + ((i % 3) - 1) * 0.45;
  const x0 = kx + Math.sqrt(Math.max(0, (v * (tk - t0 - 0.35)) ** 2 - (z0 - kz) ** 2));
  actors[id] = {
    motion: {
      start: { pos: [x0, z0], yaw: -R },
      segs: [
        { t0: 0, clip: "z_idle" },
        { t0, clip: "z_run", to: [kx - 0.6, kz], arrive: tk + 0.6 / v, through: true, fade: 0.3 },
        { t0: tk, clip: FALLS[i % FALLS.length], yaw: -R, fade: 0.07, impact: true },
      ],
      hits: [{ t: tk, fromActor: "g", strength: 0.9 }],
    },
  };
  shots.push({ t: tk, id });
});
const lastShot = T3.first + (HORDE.length - 1) * T3.every;
actors.g = {
  motion: {
    start: { pos: [G.x, G.z], yaw: R },
    segs: [{ t0: 0, clip: "idle_alert" }],
    upper: [{ t0: CUT[1] + 0.9, clip: "longgun_raise", fade: 0.1 }, { t0: CUT[1] + 1.38, clip: "longgun_aim", fade: 0.08 }, { t0: lastShot + 1.3, clip: null, fade: 0.8 }],
    aim: [{ t0: CUT[1] + 1.0, t1: lastShot + 1.2, target: [KILL.x + 0.6, 1.3, KILL.z], fade: 0.4, fadeOut: 0.7 }],
  },
};

const scene = {
  title: "H3 pile test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 40,
    shots: [
      cam(0, 6.6, [1.8, 1.25, 6.4], [2.2, 0.7, 0.5], [5.8, 1.2, 6.0], [5.6, 0.7, 0.5]),
      // (from above and to the side: the body's head lies toward the camera and must not hide the feet on its belly)
      cam(6.6, CUT[0], [6.3, 2.6, 5.8], [8.6, 0.85, 0.5], [6.8, 2.5, 5.4], [8.9, 0.8, 0.5]),
      cam(CUT[0], CUT[1], [17.6, 1.35, 6.8], [17.4, 0.8, 0.5], [16.6, 1.25, 6.2], [16.6, 0.8, 0.5]),
      cam(CUT[1], CUT[1] + 9.5, [32.0, 1.7, 6.6], [33.4, 0.7, 0.5], [32.6, 1.5, 6.0], [33.6, 0.6, 0.5]),
      cam(CUT[1] + 9.5, DURATION, [35.6, 1.25, 4.4], [33.7, 0.45, 0.5], [34.6, 1.05, 3.8], [33.6, 0.4, 0.5]),
    ],
  },
  actors,
  contacts,
  shots: [],
};

// --- what the stage reads off the compiled tracks: a footfall for c2 to lie under, the rifle's targets
const entries = Object.entries(cast.actors);
const dimsOf = (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg);
{
  const tracks = compileSceneTracks(scene, entries, dimsOf);
  const steps = ["L", "R"].flatMap((f) => tracks.get("w").locks[f].map((I) => ({ ...I, f }))).filter((I) => I.ta > T1.past1 + 0.3 && I.tb < T1.past2 - 0.3).sort((a, b) => a.ta - b.ta);
  // the body as it lies now, relative to its hips: the middle of its belly, and the arm that points the way he walks
  const c2 = tracks.get("c2");
  const J = worldJoints(c2, evalTrack(c2, 1));
  const rel = (v) => ({ x: v.x - J.pelvisP.x, z: v.z - J.pelvisP.z });
  const belly = rel(J.pelvisP.clone().lerp(J.chestP, 0.55));
  const side = J.haLP.x > J.haRP.x ? "L" : "R";
  const arm = [rel(J["el" + side + "P"]), rel(J["ha" + side + "P"])];
  // the footfall nearest to x = 5.6 goes onto the belly; the footfall after it (the other foot, half a stride on) onto the forearm
  const k = steps.reduce((m, I, n) => (Math.abs(I.x - 5.6) < Math.abs(steps[m].x - 5.6) ? n : m), 0);
  const first = steps[k], next = steps[k + 1];
  if (first) {
    let hx = first.x - belly.x, hz = first.z - belly.z;
    if (next) {
      // where the forearm is at the x of the next footfall; the body is moved along its own length (z) until it is under it
      const u = Math.max(0.15, Math.min(0.85, (next.x - hx - arm[0].x) / (arm[1].x - arm[0].x || 1e-6)));
      const want = next.z - (arm[0].z + (arm[1].z - arm[0].z) * u);
      hx = next.x - (arm[0].x + (arm[1].x - arm[0].x) * u) ;
      // (the first footfall must stay on the torso: between the hips and the chest, a hand's width to either side)
      const chest = rel(J.chestP);
      const lo = first.z - Math.max(0, chest.z) - 0.06, hi = first.z - Math.min(0, chest.z) + 0.06;
      hz = Math.max(lo, Math.min(hi, want));
      hx = Math.max(first.x - 0.07, Math.min(first.x + 0.07, hx));
    }
    actors.c2.motion.start.pos = [Number(hx.toFixed(3)), Number(hz.toFixed(3))];
    T1.treads = [first, next].filter(Boolean).map((I) => ({ f: I.f, t: (I.ta + I.tb) / 2 }));
  }
}
const tracks = compileSceneTracks(scene, entries, dimsOf);
scene.shots = shots.map(({ t, id }) => {
  const tr = tracks.get(id);
  const p = worldJoints(tr, evalTrack(tr, t)).headP;
  return { t, actor: "g", target: [Number(p.x.toFixed(3)), Number(p.y.toFixed(3)), Number(p.z.toFixed(3))] };
});

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
for (const tr of T1.treads || []) {
  const res = evalTrack(tracks.get("w"), tr.t);
  console.log(`  tread: foot ${tr.f} at ${tr.t.toFixed(2)}s stands ${(res.standsOn[tr.f] * 1000).toFixed(0)} mm over the floor`);
}
console.log(`[H3 PILE TEST] wrote ${OUT} (${DURATION}s, ${entries.length} actors, ${contacts.length} contacts, ${scene.shots.length} shots)`);
