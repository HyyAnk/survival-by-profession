// Writes the H3 wave-5b test stage `episodes/_h3_wave5b_climb/`:
//   A ld   ladder prefab UP (`ladder_on` -> `climb_ladder` -> `ladder_off`) & DOWN (`ladder_down_on` -> `climb_ladder_down` -> `ladder_down_off`)
//   B rp   rope prefab UP (`rope_on` -> `climb_rope` -> `rope_off`) & DOWN (`climb_rope_down` -> `rope_down_off`)
//   C mn   mantle onto a 1.25 m chest-high wall (`mantle`)
//   D wc   high wall climb onto a 1.95 m solid wall (`wall_climb`)
//   E vl   jog -> mirrored vault to the left (`vault_left`)
//   F sl   walk UP a `ramp` prefab, across landing, walk DOWN a `ramp` prefab (slope pitch + height)
//   G zs   zombie walking UP and DOWN a `stairs` prefab (`z_stairs_up` -> `z_stairs_down`) — allowed; ladders blocked!
//   node pipeline/h3/motion-wave5b-climb.mjs [--probe]
//   node pipeline/h3/motion-check.mjs episodes/_h3_wave5b_climb
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { MOVING_PROPS: MP } = await imp("clips/moving.js");
const { dimsForRig } = await imp("motion-ik.js");
const { paceMps } = await imp("pace.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave5b_climb");
const DURATION = 18;
const RIG = "d";
const LANE = 3.6;
const X = (i) => i * LANE;

const D = dimsForRig(RIG, { height: 1 });
const S = D.scale;
const ws = D.k * D.scale;
const speedOf = (clip) => (getClip(clip).stride / getClip(clip).dur) * ws;

const cast = {
  rig: RIG,
  actors: {
    ld: { height: 1, expr: "focused", hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25" },
    rp: { height: 1, expr: "focused", coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
    mn: { height: 1, expr: "focused", shirt: "#5f6b52", trousers: "#2d3548", shoes: "#4e3c2f", hair: "crop", hairColor: "#3a2a20" },
    wc: { height: 1, expr: "focused", shirt: "#6f4e42", trousers: "#222630", shoes: "#3b2f27", beanie: "#24303f" },
    vl: { height: 1, expr: "focused", hoodie: "#455162", trousers: "#1c1e23", shoes: "#4e3c2f", hair: "crop", hairColor: "#1a1816" },
    sl: { height: 1, expr: "calm", shirt: "#7d7463", trousers: "#2a2d33", shoes: "#3b2f27", cap: "#2b3948" },
    zs: { zombie: true, height: 1, expr: "dead_snarl", shirt: "#5e676d", trousers: "#2a2d33", shoes: "#2c2420", hair: "messy_zombie" },
  },
};

const box = (id, x, y0, y1, z0, z1, w, color) => ({ id, type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true });
const prefabs = [{ type: "floor_plane", pos: [11, 0, 4], size: [80, 60], tex: "floorConcrete", repeat: [20, 15], color: "#58606b" }];
const actors = {};
const R0 = 0;

// --- A: ladder prefab UP + roof walk + ladder prefab DOWN
{
  const x = X(0);
  const gap = MP.ladder.gap * S, pz = MP.ladder.onZ * S, cycles = 2;
  const top = (2 * cycles + MP.ladder.offRungs) * gap;
  const roofZ1 = pz + 3.2;
  prefabs.push({ id: "lad_up", type: "ladder", at: [x, 0, pz], base: 0, top, gap, rotY: 0 });
  prefabs.push(box("roof_a", x, 0, top, pz + 0.05, roofZ1, 2.8, "#665e57"));
  prefabs.push({ id: "lad_down", type: "ladder", at: [x, 0, roofZ1 + 0.03], base: 0, top, gap, rotY: Math.PI });
  const cDur = getClip("climb_ladder").dur, dDur = getClip("climb_ladder_down").dur;
  const tOff = 1.9 + cycles * cDur;
  const tWalkStart = tOff + 2.6;
  const walk = paceMps("walk", D);
  const endRoofZ = roofZ1 + 0.03 - 0.5 * S;
  const startRoofZ = pz + (MP.ladder.z + 0.5) * S;
  const tWalkArr = tWalkStart + Math.max(0.9, (endRoofZ - startRoofZ) / walk);
  const tTurn = tWalkArr + 0.85;
  const tDownOn = tTurn;
  const tDownClimb = tDownOn + 2.5;
  const tDownOff = tDownClimb + cycles * dDur;
  actors.ld = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.6, clip: "ladder_on", fade: 0.25, ladder: "lad_up" },
        { t0: 1.9, clip: "climb_ladder", fade: 0.12 },
        { t0: tOff, clip: "ladder_off", fade: 0.12 },
        { t0: tWalkStart, clip: "walk", to: [x, endRoofZ], arrive: tWalkArr, fade: 0.3 },
        { t0: tWalkArr, clip: "idle_alert", yaw: Math.PI, fade: 0.7 },
        { t0: tDownOn, clip: "ladder_down_on", yaw: Math.PI, fade: 0.25, ladder: "lad_down" },
        { t0: tDownClimb, clip: "climb_ladder_down", fade: 0.12 },
        { t0: tDownOff, clip: "ladder_down_off", fade: 0.12 },
        { t0: tDownOff + 1.3, clip: "idle_alert", fade: 0.3 },
      ],
    },
  };
}

// --- B: rope prefab UP (`rope_on` -> `climb_rope` -> `rope_off`), then descend `climb_rope_down` -> `rope_down_off`
{
  const x = X(1);
  const rz = MP.rope.onZ * S;
  const top = 2.4;
  prefabs.push({ id: "rope_up", type: "rope", at: [x, 0, rz], base: 0, top: top + 1.6 });
  prefabs.push(box("plat_b", x, 0, top, rz + 0.22, rz + 2.4, 2.4, "#5c646d"));
  const rDur = getClip("climb_rope").dur;
  actors.rp = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.5, clip: "rope_on", fade: 0.25, rope: "rope_up" },
        { t0: 1.65, clip: "climb_rope", fade: 0.12 },
        { t0: 1.65 + 2 * rDur, clip: "rope_off", toY: top, fade: 0.12 },
        { t0: 1.65 + 2 * rDur + 1.9, clip: "idle_alert", fade: 0.3 },
      ],
    },
  };
  // Second rope lane beside it for rope descent (`climb_rope_down` -> `rope_down_off`)
  const x2 = x + 1.4;
  prefabs.push({ id: "rope_dn", type: "rope", at: [x2, 0, rz], base: 0, top: 3.4 });
  const rdDur = getClip("climb_rope_down").dur;
  actors.rp2 = {
    motion: {
      start: { pos: [x2, 0], yaw: R0, y: 3 * 0.56 * S },
      segs: [
        { t0: 0, clip: "climb_rope_down", rope: "rope_dn" },
        { t0: 3 * rdDur, clip: "rope_down_off", fade: 0.12 },
        { t0: 3 * rdDur + 1.15, clip: "idle_alert", fade: 0.3 },
      ],
    },
  };
  cast.actors.rp2 = { height: 1, expr: "focused", shirt: "#4c5a46", trousers: "#1c1e23", shoes: "#3b2f27", cap: "#1c2230" };
}

// --- C: mantle onto a 1.25 m chest-high wall/crate
{
  const x = X(2) + 1.0;
  const wz = MP.mantle.z * S, top = MP.mantle.top * S;
  prefabs.push(box("wall_c", x, 0, top, wz, wz + 1.6, 2.2, "#756a5d"));
  actors.mn = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.8, clip: "mantle", toY: top, fade: 0.2 },
        { t0: 2.35, clip: "idle_alert", fade: 0.3 },
      ],
    },
  };
}

// --- D: high wall climb onto a 1.95 m solid wall
{
  const x = X(3) + 1.0;
  const wz = MP.wallClimb.z * S, top = MP.wallClimb.top * S;
  prefabs.push(box("wall_d", x, 0, top, wz, wz + 1.8, 2.4, "#6b6258"));
  actors.wc = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.8, clip: "wall_climb", toY: top, fade: 0.2 },
        { t0: 3.15, clip: "idle_alert", fade: 0.3 },
      ],
    },
  };
}

// --- E: jog -> mirrored vault to the left (`vault_left`)
{
  const x = X(4) + 1.0;
  const t1 = 0.3 + 2.0 / speedOf("jog") + 0.35;
  const wz = 2.0 + MP.vault.z * S;
  prefabs.push(box("wall_e", x, 0, MP.vault.top * S, wz, wz + MP.vault.depth, 2.4, "#7a6f62"));
  actors.vl = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.3, clip: "jog", to: [x, 2.0], arrive: t1, through: true, fade: 0.3 },
        { t0: t1, clip: "vault_left", fade: 0.14 },
        { t0: t1 + 1.1, pace: "walk", to: [x, 7.2], fade: 0.3 },
      ],
    },
  };
}

// --- F: ramp up, landing, ramp down (`ramp` prefabs -> foot pitch + height)
{
  const x = X(5) + 1.0;
  const run = 3.8, rise = 1.1, z0 = 0.8, zl = z0 + run, zd = zl + 1.4;
  prefabs.push({ id: "ramp_up", type: "ramp", from: [x, 0, z0], dir: [0, 1], run, rise, width: 1.8 });
  prefabs.push({ id: "land_f", type: "ramp", from: [x, rise, zl], dir: [0, 1], run: zd - zl, rise: 0, width: 1.8 });
  prefabs.push({ id: "ramp_dn", type: "ramp", from: [x, rise, zd], dir: [0, 1], run, rise: -rise, width: 1.8 });
  const walk = paceMps("walk", D);
  const endZ = zd + run + 1.0;
  const tArr = 0.4 + endZ / walk;
  actors.sl = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.4, pace: "walk", to: [x, endZ], arrive: tArr, fade: 0.3 },
        { t0: tArr, clip: "idle_alert", fade: 0.4 },
      ],
    },
  };
}

// --- G: zombie walking UP a `stairs` prefab, landing, walking DOWN a `stairs` prefab
{
  const x = X(6) + 1.2;
  const rise = 0.17, run = 0.28, steps = 8, z0 = 1.0;
  const L = (steps - 1) * run, H = steps * rise, zl = z0 + L, zd = zl + 1.3;
  prefabs.push({ id: "z_st_up", type: "stairs", from: [x, 0, z0], dir: [0, 1], steps, run: steps * run, rise: H, width: 1.4 });
  prefabs.push(box("z_land", x, 0, H, zl, zd, 1.4, "#767c80"));
  prefabs.push({ id: "z_st_dn", type: "stairs", from: [x, H, zd], dir: [0, 1], steps, run: steps * run, rise: -H, width: 1.4 });
  const up = paceMps("z_stairs_up", D), down = paceMps("z_stairs_down", D), walk = paceMps("z_chase", D);
  const e = 0.15, out = 0.8;
  const t1 = 0.3 + (z0 - e) / walk;
  const t2 = t1 + (zl + 0.45 - (z0 - e)) / up;
  const t3 = t2 + (zd - e - (zl + 0.45)) / walk;
  const t4 = t3 + (zd + L + out - (zd - e)) / down;
  actors.zs = {
    motion: {
      start: { pos: [x, 0], yaw: R0 },
      segs: [
        { t0: 0, clip: "z_idle" },
        { t0: 0.3, pace: "z_chase", to: [x, z0 - e], arrive: t1, through: true, fade: 0.3 },
        { t0: t1, clip: "z_stairs_up", to: [x, zl + 0.45], arrive: t2, through: true, stairs: { from: [x, z0], rise, run, steps }, fade: 0.3 },
        { t0: t2, pace: "z_chase", to: [x, zd - e], arrive: t3, through: true, fade: 0.3 },
        { t0: t3, clip: "z_stairs_down", to: [x, zd + L + out], arrive: t4, stairs: { from: [x, zd], rise: -rise, run, steps }, fade: 0.3 },
        { t0: t4, clip: "z_idle", fade: 0.4 },
      ],
    },
  };
}

const world = {
  name: "H3 wave 5b: climb, walls, ropes, slopes, zombie stairs",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.01 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#20242e", intensity: 0.85 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.1, pos: [26, 15, 16], target: [12, 1.0, 3], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-28, 28, 20, -20], far: 70 },
  ],
  fx: {},
  prefabs,
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 wave 5b climb test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 40,
    shots: [
      cam(0, 6.0, [-5.5, 4.6, -5.2], [5.0, 1.4, 1.2], [-4.5, 4.4, -4.8], [6.0, 1.5, 1.4]),
      cam(6.0, 12.0, [5.5, 4.4, -5.2], [11.5, 1.4, 1.4], [6.5, 4.2, -4.8], [13.0, 1.4, 1.8]),
      cam(12.0, DURATION, [14.5, 4.6, 12.0], [21.5, 1.0, 3.8], [15.5, 4.5, 11.5], [22.5, 1.0, 4.2]),
    ],
  },
  actors,
  contacts: [],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE5B CLIMB] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, ${prefabs.length} prefabs)`);

if (process.argv.includes("--probe")) {
  const { compileTrack } = await imp("motion-track.js");
  const mustReject = (label, zombie, segs, re) => {
    let err = null;
    try {
      compileTrack({ segs }, { dims: D, duration: 5, zombie, id: "z_test", world });
    } catch (e) {
      err = e.message;
    }
    if (!err || !re.test(err)) {
      console.error(`[FAIL] expected ${re} for ${label}, got: ${err}`);
      process.exitCode = 1;
    } else {
      console.log(`  [PASS] blocked ${label}: ${err.split("—")[0].trim()}`);
    }
  };
  console.log("[H3 WAVE5B PROBE] checking zombie stairs-only / no-ladder rules:");
  mustReject("zombie ladder_on", true, [{ t0: 0, clip: "ladder_on" }], /ZOMBIE_LADDER/);
  mustReject("zombie climb_ladder", true, [{ t0: 0, clip: "climb_ladder" }], /ZOMBIE_LADDER/);
  mustReject("zombie ladder_down_on", true, [{ t0: 0, clip: "ladder_down_on" }], /ZOMBIE_LADDER/);
  mustReject("zombie seg.ladder", true, [{ t0: 0, clip: "z_idle", ladder: "lad_up" }], /ZOMBIE_LADDER/);
  mustReject("zombie climb_rope", true, [{ t0: 0, clip: "climb_rope" }], /ZOMBIE_CLIMB/);
  mustReject("zombie vault", true, [{ t0: 0, clip: "vault" }], /ZOMBIE_CLIMB/);
  mustReject("zombie climb_fence", true, [{ t0: 0, clip: "climb_fence" }], /ZOMBIE_CLIMB/);
  mustReject("zombie wall_climb", true, [{ t0: 0, clip: "wall_climb" }], /ZOMBIE_CLIMB/);
  // Zombie stairs MUST succeed
  compileTrack({ segs: [{ t0: 0, clip: "z_stairs_up", to: [0, 2.8], arrive: 4, stairs: { from: [0, 0], rise: 0.17, run: 0.28, steps: 8 } }] }, { dims: D, duration: 5, zombie: true, id: "z_ok", world });
  console.log("  [PASS] zombie z_stairs_up allowed");
}
