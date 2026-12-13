// Writes the H3 test stage `episodes/_h3_wave2_guns/`: wave 2 of the move list, firearm HANDLING (clips/firearms.js) on
// real scenes —
//   A) a pump shotgun fired at three of the dead that charge, `shotgun_pump` after every round (the fore-end rides with the hand)
//   B) reloads: a rifle magazine standing (`reload`), a rifle magazine kneeling (`longgun_aim_kneel` -> `reload_kneel`),
//      shotgun shells standing (`reload_shells`)
//   C) out of rounds: `dry_fire` (the click, a look at the gun) -> `butt_strike` kills the one that is on him ->
//      `muzzle_shove` staggers the next -> `gun_club_ready` (the gun turned over, held by the barrel) -> `gun_club_down` kills it
//   D) the pistol: draw -> `pistol_aim2` (Weaver) and a head shot -> `pistol_point_blank` (left palm on the chest of the
//      next, the shot from the hip) -> `pistol_dry_fire` -> `pistol_reload` -> `holster` (the pistol stays on the hip)
//   E) `longgun_patrol` over a walk -> `longgun_aim_down` at one that crawls -> the shot
//   node pipeline/h3/motion-wave2-guns.mjs     then node pipeline/h3/motion-check.mjs episodes/_h3_wave2_guns
// The long gun as a club: the attacker has `carry: false` and holds its stance in `upper` (so a blow can let go of it).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave2_guns");
const R = Math.PI / 2;
const T = [0, 8.5, 16, 26.5, 36.5]; // scene starts
const X = [0, 14, 28, 42, 56]; // each scene on its own patch of the floor
const DURATION = 45;

const LOOKS = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }, { hoodie: "#57504a" }];
const zombieLook = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", ...LOOKS[i % LOOKS.length] });
const DEAD = ["za1", "za2", "za3", "zc1", "zc2", "zd1", "zd2", "zl1"];
const hero = (o) => ({ height: 1.02, trousers: "#1c2530", shoes: "#22262b", expr: "focused", ...o });
const cast = {
  rig: "d",
  actors: {
    sg: hero({ shirt: "#2b4257", vest: "#1a2026", helmet: "#1d2329", longGun: true }),
    r1: hero({ shirt: "#4a5a3c", cap: "#2b3125", longGun: { kind: "rifle" } }),
    r2: hero({ hoodie: "#3a3e47", hair: "crop", hairColor: "#2a2422", longGun: { kind: "rifle" } }),
    r3: hero({ coat: "#4a4038", hair: "swept_crop", hairColor: "#282320", longGun: true }),
    d1: hero({ shirt: "#8a5a44", hair: "crop", hairColor: "#2a2422", longGun: true, expr: "grim" }),
    p1: hero({ hoodie: "#3a3e47", cap: "#1d1f25", pistol: true }),
    w1: hero({ shirt: "#324c64", vest: "#1e242a", helmet: "#1d2329", longGun: { wood: "#2a2d31", metal: "#15181c" } }),
    ...Object.fromEntries(DEAD.map((id, i) => [id, zombieLook(i)])),
  },
};

const world = {
  name: "H3 wave 2 guns test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.026 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.18, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.7 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [34, 14, 16], target: [28, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-44, 44, 14, -14], far: 60 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.4, pos: [22, 4.2, -5], target: [28, 1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [30, 0, 0], size: [110, 60], tex: "floorConcrete", repeat: [25, 14], color: "#566070" },
    { type: "wall_box", pos: [30, 5, -18], size: [110, 10, 0.2], tex: "wallHall", repeat: [14, 2] },
  ],
};

const actors = {};
const contacts = [];
const shots = [];
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
/** One of the dead: waits, then at t0 comes at `target` (the chase pace) and does not stop until something stops it. */
const dead = (id, pos, target, t0, gap = 0.9) => {
  actors[id] = { motion: { start: { pos, yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, pace: "z_chase", to: { actor: target, gap, at: t0 }, through: true, fade: 0.35 }] } };
};
const aims = {};
/** A round at the head of `on`: an aim window round it (its target is read off the tracks below), the fall by the table. */
const fire = (t, who, on, aim = true) => {
  shots.push({ t, actor: who, on });
  if (aim) (aims[who] ||= []).push({ t0: t - 0.55, t1: t + 0.25, target: [0, 1.4, 0], fade: 0.25, fadeOut: 0.2, on });
  contacts.push({ kind: "fall", t: t + 0.03, actor: on, cause: "shot", zone: "head", from: { actor: who } });
};

// --- A) the pump shotgun: three rounds, a pump after each
{
  const t = [1.6, 3.4, 5.2].map((v) => v + T[0]);
  actors.sg = { motion: { start: { pos: [X[0], 0], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }], upper: [{ t0: T[0] + 0.2, clip: "longgun_raise", fade: 0.1 }, { t0: T[0] + 0.68, clip: "longgun_aim", fade: 0.08 }] } };
  for (const tk of t) actors.sg.motion.upper.push({ t0: tk + 0.2, clip: "shotgun_pump", fade: 0.06 }, { t0: tk + 0.75, clip: "longgun_aim", fade: 0.08 });
  actors.sg.motion.upper.push({ t0: t[2] + 1.5, clip: "longgun_ready", fade: 0.5 });
  dead("za1", [X[0] + 7, -0.5], "sg", T[0] + 0.3);
  dead("za2", [X[0] + 9, 0.5], "sg", T[0] + 0.3);
  dead("za3", [X[0] + 11, -0.2], "sg", T[0] + 0.3);
  fire(t[0], "sg", "za1");
  fire(t[1], "sg", "za2");
  fire(t[2], "sg", "za3");
}

// --- B) reloads: rifle standing, rifle kneeling, shells standing
{
  const t0 = T[1] + 0.6;
  actors.r1 = { motion: { start: { pos: [X[1], -1.3], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }], carry: false,
    upper: [{ t0: 0, clip: "longgun_ready", fade: 0 }, { t0, clip: "reload", fade: 0.15 }, { t0: t0 + 2.3, clip: "longgun_raise", fade: 0.1 }, { t0: t0 + 2.78, clip: "longgun_aim", fade: 0.08 }, { t0: t0 + 4.6, clip: "longgun_ready", fade: 0.5 }] } };
  actors.r2 = { motion: { start: { pos: [X[1], 0], yaw: R }, carry: false,
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: t0 - 0.4, clip: "longgun_aim_kneel", fade: 0.55 }, { t0: t0 + 0.5, clip: "reload_kneel", fade: 0.25 }, { t0: t0 + 2.8, clip: "longgun_aim_kneel", fade: 0.35 }, { t0: t0 + 5.2, clip: "idle_alert", fade: 0.6 }],
    upper: [{ t0: 0, clip: "longgun_ready", fade: 0 }, { t0: t0 - 0.45, clip: null, fade: 0.3 }, { t0: t0 + 5.2, clip: "longgun_ready", fade: 0.5 }] } };
  actors.r3 = { motion: { start: { pos: [X[1], 1.3], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }], carry: false,
    upper: [{ t0: 0, clip: "longgun_ready", fade: 0 }, { t0: t0 + 0.3, clip: "reload_shells", fade: 0.15 }, { t0: t0 + 3.1, clip: "longgun_ready", fade: 0.2 }] } };
}

// --- C) out of rounds: the click, the butt, the muzzle shove, the gun as a club
{
  const s = T[2];
  actors.d1 = { motion: { start: { pos: [X[2], 0], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }], carry: false,
    upper: [{ t0: 0, clip: "longgun_ready", fade: 0 }, { t0: s + 0.3, clip: "longgun_raise", fade: 0.1 }, { t0: s + 0.78, clip: "longgun_aim", fade: 0.08 },
      { t0: s + 1.5, clip: "dry_fire", fade: 0.06 }, { t0: s + 2.55, clip: "longgun_ready", fade: 0.3 },
      // (turned over only once the shove has handed the gun back — an upper key inside a blow gives way to it — so the club
      //  comes down from the barrel grip, not from the ready carry)
      { t0: s + 5.2, clip: "gun_club_ready", fade: 0.25 }],
    aim: [{ t0: s + 0.7, t1: s + 1.62, target: { actor: "zc1", y: 1.35 }, fade: 0.25, fadeOut: 0.12 }] } };
  dead("zc1", [X[2] + 5.6, 0.2], "d1", s + 0.4);
  dead("zc2", [X[2] + 7.5, -0.8], "d1", s + 1.2);
  contacts.push({ kind: "attack", t: s + 3.0, by: "d1", on: "zc1", move: "butt_strike", point: "head", after: "idle_alert" });
  contacts.push({ kind: "attack", t: "meet", from: s + 4.0, by: "d1", on: "zc2", move: "muzzle_shove", point: "chest", after: "idle_alert" });
  contacts.push({ kind: "attack", t: s + 6.05, by: "d1", on: "zc2", move: "gun_club_down", point: "head", after: "idle_alert" });
}

// --- D) the pistol: Weaver, point blank, the click, a reload, the holster
{
  const s = T[3];
  actors.p1 = { motion: { start: { pos: [X[3], 0], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: s + 8.4, clip: "idle_alert", fade: 0.3, prop: "holster" }],
    upper: [{ t0: s + 0.2, clip: "pistol_draw", fade: 0.12 }, { t0: s + 0.98, clip: "pistol_aim2", fade: 0.22 },
      { t0: s + 2.6, clip: "pistol_point_blank", fade: 0.25 }, { t0: s + 4.2, clip: "pistol_aim", fade: 0.3 },
      { t0: s + 4.6, clip: "pistol_dry_fire", fade: 0.06 }, { t0: s + 5.6, clip: "pistol_reload", fade: 0.15 }, { t0: s + 7.2, clip: "pistol_aim", fade: 0.08 },
      { t0: s + 7.6, clip: "holster", fade: 0.08 }, { t0: s + 8.5, clip: null, fade: 0.3 }] } };
  dead("zd1", [X[3] + 7.5, -0.4], "p1", s + 0.3);
  dead("zd2", [X[3] + 5.6, 0.3], "p1", s + 0.4, 0.62);
  fire(s + 1.9, "p1", "zd1");
  // point blank: the left palm on its chest (holding it off), the round from the hip into the head
  contacts.push({ kind: "hold", t0: s + 3.45, t1: s + 3.95, by: "p1", limb: "handL", on: "zd2", point: "chest", hand: "flat", strut: true, fade: 0.2, release: s + 3.9 });
  fire(s + 3.8, "p1", "zd2", false);
}

// --- E) patrol: the gun carried high across the chest on a walk, then aimed down at one that crawls
{
  const s = T[4];
  actors.w1 = { motion: { start: { pos: [X[4] - 3, -1.2], yaw: R }, carry: false,
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: s + 0.3, clip: "walk", to: [X[4] + 2.2, -0.4], fade: 0.35 }, { t0: s + 5.1, clip: "idle_alert", yaw: R, fade: 0.45 }],
    upper: [{ t0: 0, clip: "longgun_patrol", fade: 0 }, { t0: s + 5.5, clip: "longgun_aim_down", fade: 0.35 }, { t0: s + 7.6, clip: "longgun_ready", fade: 0.5 }] } };
  actors.zl1 = { motion: { start: { pos: [X[4] + 3.9, -0.2], yaw: -R }, segs: [{ t0: 0, clip: "z_prone_reach" }] } };
  fire(s + 6.6, "w1", "zl1");
}

for (const [who, list] of Object.entries(aims)) actors[who].motion.aim = [...(actors[who].motion.aim || []), ...list];

const scene = {
  title: "H3 wave 2 guns test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  ballistics: true,
  camera: {
    fov: 40,
    shots: [
      cam(T[0], T[1], [X[0] + 4.4, 1.7, 7.4], [X[0] + 4.4, 0.9, 0], [X[0] + 4.2, 1.6, 6.8], [X[0] + 4.0, 0.9, 0]),
      cam(T[1], T[2], [X[1] + 3.2, 1.4, 5.6], [X[1] + 0.4, 0.8, 0], [X[1] + 3.0, 1.35, 5.2], [X[1] + 0.4, 0.8, 0]),
      cam(T[2], T[3], [X[2] + 2.6, 1.4, 6.2], [X[2] + 2.0, 0.9, 0], [X[2] + 2.4, 1.3, 5.8], [X[2] + 1.8, 0.9, 0]),
      cam(T[3], T[4], [X[3] + 2.6, 1.4, 6.0], [X[3] + 2.0, 0.9, 0], [X[3] + 2.4, 1.3, 5.6], [X[3] + 1.8, 0.9, 0]),
      cam(T[4], DURATION, [X[4] + 1.0, 1.6, 6.8], [X[4] + 0.5, 0.7, -0.6], [X[4] + 2.0, 1.5, 6.2], [X[4] + 1.6, 0.7, -0.4]),
    ],
  },
  actors,
  contacts,
  shots,
};

// every round goes where the head really is at that moment (compiled once with rough targets, read off, written back)
{
  const tracks = compileSceneTracks(scene, Object.entries(cast.actors), (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
  for (const sh of shots) {
    const tr = tracks.get(sh.on), J = worldJoints(tr, evalTrack(tr, sh.t));
    sh.target = [J.headP.x, J.headP.y, J.headP.z].map((v) => +v.toFixed(3));
    const a = (actors[sh.actor].motion.aim || []).find((w) => w.on === sh.on);
    if (a) (a.target = sh.target), delete a.on;
    const did = tr.segs.filter((s) => s.t0 >= sh.t - 0.01 && s.t0 <= sh.t + 0.1).map((s) => s.clip.name);
    console.log(`  ${sh.t.toFixed(2).padStart(6)}s  ${sh.actor} -> ${sh.on.padEnd(4)} head  ${did.join(", ") || "-"}  @ ${J.headP.x.toFixed(2)}, ${J.headP.y.toFixed(2)}, ${J.headP.z.toFixed(2)}`);
    sh.zone = "head";
  }
  // where each club blow's striking end is when it lands (the weapon frame's butt / muzzle vs the target point)
  for (const c of contacts.filter((k) => k.kind === "attack")) {
    const A = tracks.get(c.by), seg = A.segs.find((s) => s.clip.name === c.move && s.t0 >= (typeof c.t === "number" ? c.t - 1.2 : c.from - 0.5));
    if (!seg) continue;
    const clip = getClip(c.move), tl = seg.t0 + (clip.strike.u * clip.dur - seg.offset) / seg.rate;
    console.log(`  attack ${c.move.padEnd(14)} by ${c.by} on ${c.on} lands at ${tl.toFixed(2)}s`);
  }
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE 2 GUNS] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts, ${shots.length} shots)`);
