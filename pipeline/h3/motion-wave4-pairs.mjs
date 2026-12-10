// Writes the H3 wave-4 test stage `episodes/_h3_wave4_pairs/`: two bodies (roadmap rows 32–36, `motion.ride`):
//   A fireman lift -> carry -> set down · B cradle · C piggyback · D collar drag (two hands, one hand) ·
//   E ankle drag (forward, backward) · F help up · G embrace · H tend · I stretcher (+ a patient on it) · J crate (lift,
//   carry, set down) · K beam · L a dead one thrown over a rail · M a dead one slammed into a wall (killed)
//   node pipeline/h3/motion-wave4-pairs.mjs [--seq]     (default: every scene at once in its own place — quick checks;
//   --seq = one after the other, the camera cuts with them — for a render)  then motion-check / pair strips:
//   node pipeline/h3/motion-pair-strip.mjs episodes/_h3_wave4_pairs --actors fm,cas --t0 0.5 --t1 4
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { TWOBODY_RIDES: RIDES } = await imp("clips/twobody.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileTrack, evalTrack, worldJoints } = await imp("motion-track.js");

const SEQ = process.argv.includes("--seq");
const OUT = path.join(ROOT, "episodes", "_h3_wave4_pairs");
const R = Math.PI / 2;
const SCENE_LEN = 13.5;

const living = (i, extra = {}) => ({
  height: [1, 0.98, 1.02, 0.99][i % 4], trousers: ["#1c1e23", "#262b33", "#2b2620", "#1f2530"][i % 4], shoes: ["#5d4737", "#22262b", "#3b2f27"][i % 3],
  ...[{ hoodie: "#3a3e47", cap: "#1d1f25" }, { shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73" }, { coat: "#4a4038", hair: "swept_crop", hairColor: "#282320" }, { shirt: "#324c64", vest: "#1e242a" }, { hoodie: "#5a4a3c" }][i % 5],
  expr: "focused", ...extra,
});
const dead = (i) => ({
  zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }][i % 3],
});
const cast = { rig: "d", actors: {} };
const actors = {};
const contacts = [];
const pairProps = [];
const shotsCam = [];
const prefabs = [];
const dimsOf = (id) => dimsForRig(cast.rig, cast.actors[id]);
const speedOf = (clip, id) => {
  const c = getClip(clip);
  const D = dimsOf(id);
  return (c.stride / c.dur) * D.k * D.scale;
};
// a gait move from x0 to x1: the time it takes (+ the start / stop inside the segment)
const walkTime = (clip, id, dist) => Math.abs(dist) / speedOf(clip, id) + 0.75;
const at = (clip, u) => u * getClip(clip).dur;
// where a ride's `at` spot is in the world for a carrier at [x, z] facing yaw (x = its left, z = its front)
const atWorld = (x, z, yaw, a) => [x + a[0] * Math.cos(yaw) + a[1] * Math.sin(yaw), z - a[0] * Math.sin(yaw) + a[1] * Math.cos(yaw)];
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

let order = 0;
/** One scene in its own place: `build(T)` adds actors / contacts with times from T; x = its place. */
function scene(name, x, build, camFrom = [2.2, 1.6, 6.2], camTo = [2.4, 0.9, 0]) {
  const T = SEQ ? order * SCENE_LEN : 0;
  order++;
  build(T);
  shotsCam.push({ name, x, T, camFrom, camTo });
}

// --- A) fireman's lift, carry, set down ------------------------------------------------------------------------
scene("fireman", 0, (T) => {
  cast.actors.fm = living(0, { expr: "grim" });
  cast.actors.cas = living(1, { expr: "calm" });
  const lift = T + 0.6, LD = getClip("fireman_lift").dur, SD = getClip("fireman_set_down").dur;
  const drape = lift + at("fireman_lift", 0.46), fadeIn = 0.25;
  const walk = lift + LD + 0.5, dist = 3.6, arrive = walk + walkTime("fireman_walk", "fm", dist);
  const down = arrive + 0.6, release = down + at("fireman_set_down", 0.56), fadeOut = 0.28;
  actors.fm = { motion: { start: { pos: [0, 0], yaw: R }, segs: [
    { t0: 0, clip: "idle_alert" },
    { t0: lift, clip: "fireman_lift", fade: 0.3 },
    { t0: lift + LD, clip: "fireman_carry", fade: 0.25 },
    { t0: walk, clip: "fireman_walk", to: [dist, 0], arrive, fade: 0.45 },
    { t0: arrive + 0.2, clip: "fireman_carry", fade: 0.5 },
    { t0: down, clip: "fireman_set_down", fade: 0.3 },
    { t0: down + SD, clip: "idle_alert", fade: 0.3 },
  ], look: [{ t0: lift, t1: lift + 1.2, target: { actor: "cas", y: 0.5 }, weight: 0.6, fade: 0.3 }] } };
  // the casualty sits slumped in front of him, facing him: its root (its feet) on the ride's `at` spot; its clips start
  // with his (carried_lift / carried_set_down), its wrists in his hands while he pulls it up / lets it down
  actors.cas = { motion: { start: { pos: atWorld(0, 0, R, RIDES.fireman.at), yaw: -R }, segs: [
    { t0: 0, clip: "limp_sit" },
    { t0: lift, clip: "carried_lift", fade: 0.15 },
    { t0: lift + LD, clip: "carried_shoulder", fade: 0.15 },
    { t0: down, clip: "carried_set_down", fade: 0.15 },
    { t0: down + SD, clip: "limp_sit", fade: 0.2 },
  ], ride: [{ t0: drape, t1: release, on: "fm", ...RIDES.fireman, fade: fadeIn, fadeOut }] } };
  for (const [t0, t1] of [[lift + at("fireman_lift", 0.19), lift + at("fireman_lift", 0.38)], [down + at("fireman_set_down", 0.58), down + at("fireman_set_down", 0.84)]]) {
    contacts.push({ kind: "hold", t0, t1, by: "cas", limb: "handL", on: "fm", point: "handR", offset: [0, 0, 0], surface: 0.02, fade: 0.12, hand: "open", lean: 0 });
    contacts.push({ kind: "hold", t0, t1, by: "cas", limb: "handR", on: "fm", point: "handL", offset: [0, 0, 0], surface: 0.02, fade: 0.12, hand: "open", lean: 0 });
  }
}, [1.6, 1.5, 5.6], [1.8, 0.9, 0]);

// --- B) cradle -------------------------------------------------------------------------------------------------
scene("cradle", 8, (T) => {
  cast.actors.cr = living(2, { expr: "sad" });
  cast.actors.cb = living(3, { height: 0.92, expr: "calm" });
  const go = T + 1.0, dist = 3, arrive = go + walkTime("cradle_walk", "cr", dist);
  actors.cr = { motion: { start: { pos: [8, 0], yaw: R }, segs: [
    { t0: 0, clip: "cradle_carry" }, { t0: go, clip: "cradle_walk", to: [8 + dist, 0], arrive, fade: 0.45 }, { t0: arrive + 0.05, clip: "cradle_carry", fade: 0.4 },
  ], look: [{ t0: 0, t1: T + SCENE_LEN, target: { actor: "cb", y: 0.9 }, weight: 0.5 }] } };
  actors.cb = { motion: { start: { pos: [8.3, 0], yaw: 0 }, segs: [{ t0: 0, clip: "carried_cradle" }],
    ride: [{ t0: 0, t1: T + SCENE_LEN + 20, on: "cr", ...RIDES.cradle, fade: 0, fadeOut: 0 }] } };
}, [9.8, 1.5, 5.4], [9.6, 0.9, 0]);

// --- C) piggyback ----------------------------------------------------------------------------------------------
scene("piggyback", 16, (T) => {
  cast.actors.pg = living(4, { expr: "grim" });
  cast.actors.pr = living(0, { height: 0.9, expr: "sad", cap: null, hoodie: "#7a3f3a", hair: "crop", hairColor: "#3a2a22" });
  const go = T + 1.0, dist = 3, arrive = go + walkTime("piggyback_walk", "pg", dist);
  actors.pg = { motion: { start: { pos: [16, 0], yaw: R }, segs: [
    { t0: 0, clip: "piggyback" }, { t0: go, clip: "piggyback_walk", to: [16 + dist, 0], arrive, fade: 0.45 }, { t0: arrive + 0.05, clip: "piggyback", fade: 0.4 },
  ] } };
  actors.pr = { motion: { start: { pos: [15.75, 0], yaw: R }, segs: [{ t0: 0, clip: "piggyback_ride" }],
    ride: [{ t0: 0, t1: T + SCENE_LEN + 20, on: "pg", ...RIDES.piggyback, fade: 0, fadeOut: 0 }] } };
  // the arms over the shoulders (the elbows on the shoulder tops), the hands on the carrier's upper chest: in the clip
}, [18.4, 1.5, 5.4], [17.6, 0.9, 0]);

// --- D) collar drag: two hands (z = 0) and one hand (z = 3), walking backward -----------------------------------
scene("collar", 24, (T) => {
  for (const [k, z, clip] of [["", 0, "drag_collar"], ["1", 3, "drag_collar_1h"]]) {
    const dc = "dc" + k, dd = "dd" + k;
    cast.actors[dc] = living(k ? 1 : 2, { expr: "grim" });
    cast.actors[dd] = living(k ? 3 : 4, { expr: "calm" });
    const go = T + 0.8, dist = 3, arrive = go + walkTime(clip, dc, dist), stop = arrive + 0.3;
    actors[dc] = { motion: { start: { pos: [24, z], yaw: R }, segs: [
      // (it stands in its drag pose until it has let go: a gait's stop fades the NEXT pose in early)
      { t0: 0, clip }, { t0: go, clip, to: [24 - dist, z], arrive, fade: 0.3 }, { t0: arrive, clip, fade: 0.3 }, { t0: stop + 0.6, clip: "idle_alert", fade: 0.6 },
    ] } };
    const ride = k ? { ...RIDES.drag_collar, joint: "handR", offset: [0.24, -0.06, 0] } : RIDES.drag_collar;
    actors[dd] = { motion: { start: { pos: [24 + ride.at[1], z], yaw: R }, segs: [{ t0: 0, clip: "dragged_collar" }, { t0: stop, clip: "lie_back", fade: 0.6 }],
      ride: [{ t0: 0, t1: stop + 0.6, on: dc, ...ride, fade: 0, fadeOut: 0.6 }] } };
  }
}, [22.6, 1.8, 7.2], [22.6, 0.5, 1.5]);

// --- E) ankle drag: forward (the body behind, z = 0) and backward (facing it, z = 3); the dragged one is a corpse -----
scene("ankles", 32, (T) => {
  for (const [k, z, clip, ride] of [["", 0, "drag_ankles", RIDES.drag_ankles], ["1", 3, "drag_ankles_back", RIDES.drag_ankles_back]]) {
    const da = "da" + k, zc = "zc" + k;
    cast.actors[da] = living(k ? 0 : 3, { expr: "grim" });
    cast.actors[zc] = dead(k ? 1 : 0);
    const dir = k ? -1 : 1, go = T + 0.8, dist = 3, arrive = go + walkTime(clip, da, dist), stop = arrive + 0.3;
    actors[da] = { motion: { start: { pos: [32, z], yaw: R }, segs: [
      { t0: 0, clip }, { t0: go, clip, to: [32 + dir * dist, z], arrive, fade: 0.3 }, { t0: arrive, clip, fade: 0.3 }, { t0: stop + 0.6, clip: "idle_alert", fade: 0.6 },
    ] } };
    // (lying on its back, feet toward the dragger: its own yaw is the dragger's + the ride's yaw)
    actors[zc] = { motion: { start: { pos: [32 + ride.at[1], z], yaw: R + ride.yaw }, segs: [{ t0: 0, clip: "dragged_ankles" }, { t0: stop, clip: "z_dead_still", fade: 0.6 }],
      ride: [{ t0: 0, t1: stop + 0.6, on: da, ...ride, fade: 0, fadeOut: 0.4 }] }, exprTracks: [{ t0: 0, t1: 999, expr: "dead_closed" }] };
  }
}, [31.6, 1.8, 7.4], [31.8, 0.5, 1.5]);

// --- F) help up ------------------------------------------------------------------------------------------------
scene("help_up", 40, (T) => {
  cast.actors.hu = living(1, { expr: "focused" });
  cast.actors.su = living(2, { expr: "sad" });
  const go = T + 1.0, D = getClip("help_up").dur;
  actors.hu = { motion: { start: { pos: [40, 0], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: go, clip: "help_up", fade: 0.25 }, { t0: go + D, clip: "idle_alert", fade: 0.3 }],
    look: [{ t0: 0, t1: go + D, target: { actor: "su", y: 0.6 }, weight: 0.6 }] } };
  actors.su = { motion: { start: { pos: [40.68, 0], yaw: -R }, segs: [{ t0: 0, clip: "sit_floor" }, { t0: go, clip: "helped_up", fade: 0.25 }, { t0: go + D, clip: "idle_alert", fade: 0.3 }] } };
  // the one who is pulled holds on to the hand that pulls it (the helper's hand leads: its arm is keyed)
  contacts.push({ kind: "hold", t0: go + at("helped_up", 0.12), t1: go + at("helped_up", 0.86), by: "su", limb: "handR", on: "hu", point: "handR", surface: 0.07, fade: 0.16, fadeOut: 0.12, hand: "grip", lean: 0.3 });
}, [41.4, 1.4, 4.6], [40.3, 0.7, 0]);

// --- G) embrace ------------------------------------------------------------------------------------------------
const EMB_GAP = 0.34;
scene("embrace", 48, (T) => {
  cast.actors.e1 = living(3, { expr: "sad" });
  cast.actors.e2 = living(4, { height: 0.96, expr: "sad", hoodie: "#7a6a52" });
  const go = T + 0.6, x1 = 48 - EMB_GAP / 2, x2 = 48 + EMB_GAP / 2;
  const a1 = go + walkTime("walk", "e1", 1.4), a2 = go + walkTime("walk", "e2", 1.4), meet = Math.max(a1, a2);
  actors.e1 = { motion: { start: { pos: [x1 - 1.4, 0], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: go, clip: "walk", to: [x1, 0], arrive: meet, fade: 0.4 }, { t0: meet, clip: "embrace", yaw: R, fade: 0.5 }] } };
  actors.e2 = { motion: { start: { pos: [x2 + 1.4, 0], yaw: -R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: go, clip: "walk", to: [x2, 0], arrive: meet, fade: 0.4 }, { t0: meet, clip: "embrace", yaw: -R, fade: 0.5 }] } };
  // arms round each other: the left hand high on the other's back (over its right shoulder), the right one low (its waist)
  for (const [a, b] of [["e1", "e2"], ["e2", "e1"]]) {
    contacts.push({ kind: "hold", t0: meet + 0.1, t1: T + SCENE_LEN, by: a, limb: "handL", on: b, point: "chest", offset: [-0.17, 0.08, -0.1], surface: 0.03, fade: 0.6, hand: "open", lean: 0 });
    contacts.push({ kind: "hold", t0: meet + 0.2, t1: T + SCENE_LEN, by: a, limb: "handR", on: b, point: "pelvis", offset: [0.17, 0.1, -0.08], surface: 0.03, fade: 0.6, hand: "open", lean: 0 });
  }
}, [48.9, 1.5, 3.6], [48.0, 1.1, 0]);

// --- H) tend ---------------------------------------------------------------------------------------------------
scene("tend", 56, (T) => {
  cast.actors.tn = living(0, { expr: "focused" });
  cast.actors.pt = living(2, { expr: "sad" });
  const go = T + 0.5, kneelAt = go + walkTime("walk", "tn", 1.0);
  // the patient on its back along x (head toward -x); the one who tends comes from -z, kneels at its chest, facing +z
  actors.pt = { motion: { start: { pos: [56.8, 0], yaw: R }, segs: [{ t0: 0, clip: "lie_back" }] } };
  actors.tn = { motion: { start: { pos: [56.55, -1.4], yaw: 0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: go, clip: "walk", to: [56.55, -0.55], arrive: kneelAt, fade: 0.4 }, { t0: kneelAt, clip: "tend_down", yaw: 0, fade: 0.3 }, { t0: kneelAt + getClip("tend_down").dur, clip: "tend", fade: 0.3 },
  ], look: [{ t0: kneelAt + 2.5, t1: kneelAt + 4, target: { actor: "pt", y: 0.15 }, weight: 0.5, fade: 0.5 }] } };
  const on = kneelAt + 0.9;
  contacts.push({ kind: "hold", t0: on, t1: T + SCENE_LEN, by: "tn", limb: "handR", on: "pt", point: "chest", offset: [0, 0, 0.12], surface: 0.1, fade: 0.4, hand: "flat", lean: 0.3 });
  contacts.push({ kind: "hold", t0: on + 0.1, t1: T + SCENE_LEN, by: "tn", limb: "handL", on: "pt", point: "chest", offset: [0, 0.05, 0.12], surface: 0.1, fade: 0.4, hand: "flat", lean: 0.3 });
}, [57.6, 1.5, 3.2], [56.6, 0.4, -0.1]);

// --- I) stretcher (a patient on it rides the rear bearer's hands) -----------------------------------------------
// the grips: where each bearer's hands are, from its own clip (measured once on a lone track)
function handsFwd(clip, id) {
  const D = dimsOf(id);
  const tr = compileTrack({ start: { pos: [0, 0], yaw: 0 }, segs: [{ t0: 0, clip }] }, { id, dims: D, duration: 2 });
  const J = worldJoints(tr, evalTrack(tr, 1));
  return { z: (J.haLP.z + J.haRP.z) / 2, y: (J.haLP.y + J.haRP.y) / 2 };
}
scene("stretcher", 64, (T) => {
  cast.actors.sr = living(1, { expr: "focused" });
  cast.actors.sf = living(3, { expr: "focused" });
  cast.actors.sp = living(4, { expr: "calm" });
  const GRIP = 1.9, hr = handsFwd("stretcher_rear_hold", "sr"), hf = handsFwd("stretcher_front_hold", "sf");
  const gap = GRIP + hr.z - hf.z; // front root ahead of the rear root
  const go = T + 1.0, dist = 3, arrive = go + walkTime("stretcher_rear", "sr", dist);
  for (const [id, x0, gait, hold] of [["sr", 64, "stretcher_rear", "stretcher_rear_hold"], ["sf", 64 + gap, "stretcher_front", "stretcher_front_hold"]]) {
    actors[id] = { motion: { start: { pos: [x0, 0], yaw: R }, segs: [{ t0: 0, clip: hold }, { t0: go, clip: gait, to: [x0 + dist, 0], arrive, fade: 0.4 }, { t0: arrive + 0.05, clip: hold, fade: 0.4 }] } };
  }
  pairProps.push({ id: "stretcher", type: "stretcher", size: [2.4, 0.56, 0.06], by: [{ actor: "sr", grip: "hands", at: [-GRIP / 2, 0, 0] }, { actor: "sf", grip: "hands", at: [GRIP / 2, 0, 0] }] });
  // the patient: on its back along the stretcher, head toward the front bearer, its pelvis 0.2 m behind the middle of the
  // bed (its 45 cm head then lies on the bed, clear of the front bearer's hands); `lie_stretcher` lies flat with straight legs
  // and a curled upper spine, so pelvis, heels and head all rest on the canvas (its top = the prop's centre plane)
  actors.sp = { motion: { start: { pos: [64 + GRIP / 2 - 0.2, 0], yaw: -R }, segs: [{ t0: 0, clip: "lie_stretcher" }],
    ride: [{ t0: 0, t1: T + SCENE_LEN + 20, on: "sr", joint: "hands", frame: "root", point: "pelvis", yaw: Math.PI, offset: [0, 0.098, GRIP / 2 - 0.2], rot: [0, 0, 0], at: [0, GRIP / 2 - 0.2], fade: 0, fadeOut: 0 }] } };
}, [66.4, 1.8, 6.0], [65.6, 0.7, 0]);

// --- J) crate: lifted from the floor, carried (the lead walks backward), set down ---------------------------------
scene("crate", 72, (T) => {
  cast.actors.cf = living(2, { expr: "focused" });
  cast.actors.cl = living(0, { expr: "focused" });
  // the palms on the two side faces, IN m in from each end, GY m above the middle (each bearer's own reach: they differ in size)
  const LEN = 0.62, IN = 0.05, GY = 0.08, hf = handsFwd("crate_hold", "cf"), hl = handsFwd("crate_hold", "cl");
  const gap = LEN - 2 * IN + hf.z + hl.z;
  const lift = T + 0.8, go = lift + getClip("pair_lift").dur + 0.2, dist = 3, arrive = go + walkTime("crate_follow", "cf", dist), set = arrive + 0.4;
  actors.cf = { motion: { start: { pos: [72, 0], yaw: R }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: lift, clip: "pair_lift", fade: 0.3 }, { t0: go - 0.2, clip: "crate_hold", fade: 0.2 }, { t0: go, clip: "crate_follow", to: [72 + dist, 0], arrive, fade: 0.4 },
    { t0: arrive + 0.05, clip: "crate_hold", fade: 0.35 }, { t0: set, clip: "pair_set", fade: 0.25 }, { t0: set + getClip("pair_set").dur, clip: "idle_alert", fade: 0.3 },
  ] } };
  actors.cl = { motion: { start: { pos: [72 + gap, 0], yaw: -R }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: lift, clip: "pair_lift", fade: 0.3 }, { t0: go - 0.2, clip: "crate_hold", fade: 0.2 }, { t0: go, clip: "crate_lead_back", to: [72 + gap + dist, 0], arrive, fade: 0.7 },
    { t0: arrive + 0.05, clip: "crate_hold", fade: 0.35 }, { t0: set, clip: "pair_set", fade: 0.25 }, { t0: set + getClip("pair_set").dur, clip: "idle_alert", fade: 0.3 },
  ] } };
  pairProps.push({ id: "crate", type: "crate", size: [LEN, 0.46, 0.4], floor: true, t0: lift + at("pair_lift", 0.42), t1: set + at("pair_set", 0.55),
    by: [{ actor: "cf", grip: "hands", at: [-LEN / 2 + IN, GY, 0] }, { actor: "cl", grip: "hands", at: [LEN / 2 - IN, GY, 0] }] });
}, [74.0, 1.5, 5.4], [73.6, 0.6, 0]);

// --- K) beam on two right shoulders -----------------------------------------------------------------------------
scene("beam", 80, (T) => {
  cast.actors.b1 = living(3, { expr: "focused" });
  cast.actors.b2 = living(1, { expr: "focused" });
  const go = T + 1.0, dist = 3, arrive = go + walkTime("beam_shoulder", "b1", dist), GAP = 1.8;
  for (const [id, x0] of [["b1", 80], ["b2", 80 + GAP]]) {
    actors[id] = { motion: { start: { pos: [x0, 0], yaw: R }, segs: [{ t0: 0, clip: "beam_shoulder" }, { t0: go, clip: "beam_shoulder", to: [x0 + dist, 0], arrive, fade: 0.3 }] } };
  }
  pairProps.push({ id: "beam", type: "beam", size: [3.4, 0.12, 0.12], by: [{ actor: "b1", grip: "handR", at: [-GAP / 2, -0.04, 0] }, { actor: "b2", grip: "handR", at: [GAP / 2, -0.04, 0] }] });
}, [82.6, 1.7, 5.6], [81.8, 1.0, 0]);

// --- L) a dead one thrown over a rail -----------------------------------------------------------------------------
scene("throw_over", 88, (T) => {
  cast.actors.th = living(2, { expr: "shout" });
  cast.actors.zt = dead(1);
  const ride = RIDES.throw_over, go = T + 1.8, grab = go + at("throw_over", 0.18), heave = go + at("throw_over", 0.3), rel = go + at("throw_over", 0.62);
  const k = dimsOf("th").k * dimsOf("th").scale;
  // the dead one charges in at it (a chase from 2.6 m, biting at the face) and is caught at the belt while still coming:
  // its root where the thrower's hands (0.38 m in front of its root, which has stepped in 0.12) + the ride's offset put its pelvis
  const thX = 88.0, zX = thX + 0.12 * k + 0.38 + ride.offset[2];
  const relX = thX + 0.3 * k + ride.at[1];
  prefabs.push({ type: "wall_box", pos: [relX + 0.36, 0.5, 0], size: [0.06, 1.0, 2.4], tex: "wallHall", repeat: [1, 1] });
  actors.th = { motion: { start: { pos: [thX, 0], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: go, clip: "throw_over", fade: 0.2 }, { t0: go + getClip("throw_over").dur, clip: "idle_alert", fade: 0.3 }],
    look: [{ t0: 0, t1: rel + 0.6, target: { actor: "zt", y: 1.4 }, weight: 0.6 }] } };
  const chase = grab + 0.12 - walkTime("z_chase", "zt", 2.6);
  actors.zt = { motion: { start: { pos: [zX + 2.6, 0], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0: chase, clip: "z_chase", to: [zX + 0.1, 0], arrive: grab + 0.12, through: true, fade: 0.25 },
    { t0: grab, clip: "z_held_struggle", fade: 0.25 }, { t0: heave, clip: "z_hoisted", fade: 0.4 }],
    ride: [{ t0: grab, t1: rel, on: "th", ...ride, fade: 0.25, fadeOut: 0.18 }],
    look: [{ t0: 0, t1: rel, target: { actor: "th", y: 1.5 }, weight: 0.7 }] } };
  contacts.push({ kind: "fall", t: rel, actor: "zt", cause: "rail", from: { actor: "th" }, to: 0 });
}, [89.2, 1.6, 5.4], [89.2, 0.9, 0]);

// --- M) a dead one slammed into a wall (the one bare-hand kill) ----------------------------------------------------
scene("slam_wall", 96, (T) => {
  cast.actors.sl = living(4, { expr: "shout" });
  cast.actors.zs = dead(2);
  const ride = RIDES.slam_wall, D = getClip("slam_wall").dur, catchAt = T + 2.2, go = catchAt - at("slam_wall", 0.12), slam = go + at("slam_wall", 0.72);
  const k = dimsOf("sl").k * dimsOf("sl").scale;
  // where the slammer is at the slam (its root turned round and 0.3 back) and the dead one 0.55 beyond it: the wall behind
  const slX = 96, zAt = slX - 0.3 * k - ride.at[1], wallX = zAt - 0.26 * dimsOf("zs").scale;
  prefabs.push({ type: "wall_box", pos: [wallX - 0.1, 1.4, 0], size: [0.2, 2.8, 3.0], tex: "wallHall", repeat: [1, 1] });
  actors.sl = { motion: { start: { pos: [slX, 0], yaw: R }, segs: [{ t0: 0, clip: "brace" }, { t0: go, clip: "slam_wall", fade: 0.15 },
    // (then a step back off the body that slid down the wall: its head ends ~0.25 m from where it stood; straight back —
    // `over: true`, the piles pass would otherwise bow the path round the legs it walks away from)
    { t0: go + D, clip: "idle_alert", fade: 0.3 }, { t0: go + D + 0.45, clip: "backpedal", to: [slX + 0.45 * k, 0], arrive: go + D + 1.5, over: true, fade: 0.3 }, { t0: go + D + 1.5, clip: "idle_alert", fade: 0.4 }],
    look: [{ t0: 0, t1: slam, target: { actor: "zs", y: 1.5 }, weight: 0.6 }] } };
  actors.zs = { motion: { start: { pos: [slX + 3.2, 0], yaw: -R }, segs: [
    { t0: 0, clip: "z_idle" }, { t0: T + 0.6, clip: "z_run", to: [slX + ride.at[1] + 0.1, 0], arrive: catchAt, through: true, fade: 0.3 }, { t0: catchAt, clip: "z_held_struggle", fade: 0.2 },
  ], ride: [{ t0: catchAt, t1: slam, on: "sl", ...ride, fade: 0.25, fadeOut: 0.1 }] } };
  // the claws clutch the slammer's collar from the catch to the slam (never flung out beside its head)
  for (const [limb, point] of [["handL", "shoulderR"], ["handR", "shoulderL"]])
    contacts.push({ kind: "hold", t0: catchAt - 0.12, t1: slam - 0.1, by: "zs", limb, on: "sl", point, offset: [0, -0.02, 0.1], surface: 0.03, hand: "claw", lean: 0, fade: 0.15, fadeOut: 0.25 });
  contacts.push({ kind: "fall", t: slam, actor: "zs", clip: "z_wall_slump", dir: "wall", from: { actor: "sl" }, kill: true });
}, [97.6, 1.5, 4.8], [95.8, 0.9, 0]);

// ---------------------------------------------------------------------------------------------------------------
const DURATION = SEQ ? order * SCENE_LEN : SCENE_LEN;
const world = {
  name: "H3 wave 4 — two bodies (night lot)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.02 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.7 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [60, 14, 16], target: [48, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-60, 60, 14, -14], far: 80 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.2, pos: [40, 5, -4], target: [48, 1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [48, 0, 0], size: [140, 40], tex: "floorConcrete", repeat: [32, 10], color: "#566070" },
    { type: "wall_box", pos: [48, 5, -12], size: [140, 10, 0.2], tex: "wallHall", repeat: [18, 2] },
    ...prefabs,
  ],
};
const camera = {
  fov: 38,
  shots: shotsCam.map((s, i) => {
    const t0 = SEQ ? s.T : (i * DURATION) / shotsCam.length, t1 = SEQ ? s.T + SCENE_LEN : ((i + 1) * DURATION) / shotsCam.length;
    return cam(t0, t1, s.camFrom, s.camTo, [s.camFrom[0] - 0.3, s.camFrom[1] - 0.1, s.camFrom[2] - 0.4], s.camTo);
  }),
};
const sceneJson = { title: "H3 wave 4 — two bodies", duration: DURATION, capsuleRadius: 0.2, audio: {}, camera, actors, contacts, pairProps, shots: [] };
ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", sceneJson);
console.log(`[H3 WAVE4 PAIRS] wrote ${OUT} (${DURATION}s${SEQ ? ", one scene after the other" : ", all scenes at once"}, ${Object.keys(actors).length} actors, ${contacts.length} contacts, ${pairProps.length} pair props)`);
