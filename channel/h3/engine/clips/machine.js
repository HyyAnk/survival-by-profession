// Caught in a machine (owner 2026-12-10, "bị máy cuốn", docs/h3-death-kinds.md): a hand caught in the rollers of a press
// line (engine/machine.js) — dragged in by it in jerks, leaning back, feet skidding (`caught_drag`), then pulled in head
// first (`caught_in`: bent over, dived, lifted onto the nip, gone into the housing). The dead come out of the far end on
// the belt pressed flat as paper (`caught_flat`, `caught_drop` off the belt's end, `caught_lie`); the living do not come
// out (the machine jams). `caught_free` / `z_caught_free`: torn loose at the last moment, thrown back (the dead leave the
// arm in the rollers). Cartoon, never gory. Laid out by motion-track.js `caught` contacts.
// Figure axes: +z = toward the machine (the actor faces it the whole time); root paths in metres x the actor's scale and
// stretched by the segment's `to`.
import { ZOMBIE_STAND as ZS } from "./zombie.js";
import { HUMAN_STAND as HS } from "./human.js";
import { FALL_CLIPS_Z } from "./falls.js";

const NONE = { L: [], R: [] };
const PRONE = FALL_CLIPS_Z.find((c) => c.name === "z_dead_still_front").base;

// leaning back against the pull: the hips down and back, the feet braced in front, the free arm thrown back for balance
const BRACE = {
  pelvisPos: [0, 0.8, -0.06], pelvisRot: [-0.18, 0.12, 0], lowSpineRot: [-0.16, 0.05, 0], upChestRot: [-0.12, 0.1, 0], headRot: [0.1, -0.15, 0],
  hipL: [-0.55, 0, 0.12], kneeL: 0.55, ankleL: 0.15, hipR: [0.15, 0, -0.1], kneeR: 0.35, ankleR: -0.1,
  shL: [0.4, 0, 0.9], elL: -0.5, shR: [-1.35, 0, -0.1], elR: -0.05,
};
// the jerks of the pull: a yank (forward), the body caught up, braced again, a bigger yank
const DRAG_ROOT = [
  { u: 0, z: 0 }, { u: 0.16, z: 0.2, ease: "out" }, { u: 0.34, z: 0.24 }, { u: 0.52, z: 0.52, ease: "out" }, { u: 0.68, z: 0.56 },
  { u: 0.86, z: 0.9, ease: "out" }, { u: 1, z: 1 },
];
const dragKeys = [
  { u: 0, pose: { ...BRACE } },
  { u: 0.16, ease: "out", pose: { pelvisRot: [0.12, 0.05, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.2, 0, 0], shL: [-0.6, 0, 0.7], elL: -0.9, hipL: [-0.2, 0, 0.12], kneeL: 0.3, hipR: [-0.3, 0, -0.1], kneeR: 0.5 } },
  { u: 0.34, pose: { ...BRACE, shL: [0.6, 0, 1.1], elL: -0.3 } },
  { u: 0.52, ease: "out", pose: { pelvisRot: [0.18, -0.08, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.15, 0, 0], headRot: [0.25, 0.1, 0], shL: [-1.1, 0, 0.5], elL: -0.8, hipL: [-0.1, 0, 0.12], kneeL: 0.25, hipR: [-0.45, 0, -0.1], kneeR: 0.7 } },
  { u: 0.68, pose: { ...BRACE, pelvisRot: [-0.1, 0.15, 0], shL: [0.2, 0, 1.3], elL: -0.6 } },
  { u: 0.86, ease: "out", pose: { pelvisPos: [0, 0.78, 0.02], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.2, 0, 0], shL: [-1.5, 0, 0.4], elL: -0.4, hipL: [-0.1, 0, 0.12], kneeL: 0.4, hipR: [-0.5, 0, -0.1], kneeR: 0.6 } },
  { u: 1, pose: { pelvisPos: [0, 0.8, 0], pelvisRot: [0.2, 0, 0], shL: [-1.2, 0, 0.6], elL: -0.5 } },
];
const caughtDrag = {
  name: "caught_drag", label: "Tay bị trục cuốn: bị kéo giật từng cú, ngả người ghì lại, chân trượt", kind: "oneshot", dur: 1.3,
  base: { ...HS, ...BRACE }, contacts: NONE, expr: "panic", hands: [[0, "spread"]], root: DRAG_ROOT, keys: dragKeys,
  events: [{ u: 0.16, name: "skid" }, { u: 0.52, name: "skid" }, { u: 0.86, name: "skid" }],
};
const zCaughtDrag = {
  ...caughtDrag, name: "z_caught_drag", label: "Zombie bị trục cuốn tay: bị kéo giật, ghì lại", base: { ...ZS, ...BRACE }, expr: "bite_open", hands: [[0, "claw"]],
};

// pulled in head first: bent over the rollers, dived, lifted onto the nip, lying straight out (PRONE, the arms ahead)
const DIVE = {
  ...PRONE, pelvisRot: [1.571, 0, 0], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0], headRot: [-0.2, 0, 0],
  shL: [-3.0, 0, 0.15], elL: -0.1, shR: [-3.0, 0, -0.15], elR: -0.1, hipL: [0.05, 0, 0.06], kneeL: 0.1, ankleL: 0.6, hipR: [0.05, 0, -0.06], kneeR: 0.1, ankleR: 0.6,
  groundK: 0, // (held up in the air by the rollers: not "resting on the ground" — that would lower it onto the floor)
};
const inKeys = [
  { u: 0, pose: { pelvisPos: [0, 0.8, 0], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.15, 0, 0], shL: [-1.2, 0, 0.6], elL: -0.5, shR: [-1.35, 0, -0.1], elR: -0.05 } },
  { u: 0.35, ease: "out", pose: { pelvisPos: [0, 0.74, 0.05], pelvisRot: [1.2, 0, 0], lowSpineRot: [0.05, 0, 0], upChestRot: [0, 0, 0], headRot: [-0.45, 0, 0], shL: [-2.9, 0, 0.2], elL: -0.2, shR: [-2.9, 0, -0.15], elR: -0.1, hipL: [-0.9, 0, 0.1], kneeL: 0.5, hipR: [-0.7, 0, -0.1], kneeR: 0.4 } },
  { u: 0.85, ease: "out", pose: { ...DIVE } },
  { u: 1, pose: { ...DIVE } },
];
// (bent down over the rollers first, the head brought down to the nip — still outside — then it goes in fast)
const IN_ROOT = [{ u: 0, z: 0 }, { u: 0.35, z: -0.05, ease: "out" }, { u: 1, z: 1, ease: "in" }];
const IN_Y = [[0, 0], [0.35, 0.02], [0.5, 0.5], [0.7, 0.92], [0.85, 1], [1, 1]]; // (lifted onto the nip as it folds over: never under the apron)
const caughtIn = {
  name: "caught_in", label: "Bị lôi tuột vào máy, đầu vào trước", kind: "oneshot", dur: 0.95, base: { ...HS, ...DIVE }, contacts: NONE,
  expr: "panic", hands: [[0, "spread"]], root: IN_ROOT, rootY: IN_Y, keys: inKeys, events: [{ u: 0.6, name: "machine_in" }],
};
const zCaughtIn = { ...caughtIn, name: "z_caught_in", label: "Zombie bị lôi tuột vào máy", base: { ...ZS, ...DIVE }, expr: "bite_open", hands: [[0, "claw"]] };

// out on the far side: flat, carried along the belt (root 0 -> 1 straight; the time is the belt's: segment `rate`)
const FLAT = { ...DIVE, groundK: 1, headRot: [0, 0, 0.1], shL: [-2.9, 0, 0.35], shR: [-2.8, 0, -0.4], hipL: [0.05, 0, 0.14], hipR: [0.05, 0, -0.12] };
const caughtFlat = {
  name: "caught_flat", label: "Trôi ra trên băng tải, dẹt như tờ giấy", kind: "oneshot", dur: 1, base: { ...ZS, ...FLAT }, contacts: NONE,
  expr: "dead_closed", hands: "limp", root: [{ u: 0, z: 0 }, { u: 1, z: 1 }], keys: [{ u: 0, pose: { ...FLAT } }, { u: 1, pose: { ...FLAT } }],
};
const caughtDrop = {
  name: "caught_drop", label: "Rơi khỏi đầu băng tải xuống sàn", kind: "oneshot", dur: 0.45, base: { ...ZS, ...FLAT }, contacts: NONE,
  expr: "dead_closed", hands: "limp", root: [{ u: 0, z: 0 }, { u: 1, z: 1, ease: "out" }], rootY: [[0, 0], [1, 1]],
  keys: [{ u: 0, pose: { ...FLAT } }, { u: 1, pose: { ...FLAT } }], events: [{ u: 1, name: "hit_ground" }],
};
const caughtLie = {
  name: "caught_lie", label: "Nằm dẹt trên sàn", kind: "pose", dur: 4, base: { ...ZS, ...FLAT }, contacts: NONE, expr: "dead_closed", hands: "limp",
  keys: [{ u: 0, pose: { ...FLAT } }],
};

// torn loose: a last yank back, thrown backwards two steps, caught upright again
const FREE_ROOT = [{ u: 0, z: 0 }, { u: 0.45, z: -0.75, ease: "out" }, { u: 1, z: -1, ease: "out" }]; // (backwards)
const freeKeys = (stand) => [
  { u: 0, pose: { pelvisPos: [0, 0.78, 0.02], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.2, 0, 0], shL: [-1.5, 0, 0.4], elL: -0.4, shR: [-1.35, 0, -0.1], elR: -0.05 } },
  { u: 0.2, ease: "out", pose: { pelvisPos: [0, 0.82, -0.1], pelvisRot: [-0.35, 0, 0], lowSpineRot: [-0.25, 0, 0], upChestRot: [-0.2, 0, 0], headRot: [0.3, 0, 0], shL: [-2.3, 0, 1.0], elL: -0.3, shR: [-2.0, 0, -1.0], elR: -0.3, hipL: [-0.5, 0, 0.12], kneeL: 0.4, hipR: [0.3, 0, -0.1], kneeR: 0.2 } },
  { u: 0.5, pose: { pelvisPos: [0, 0.76, -0.04], pelvisRot: [-0.1, 0, 0.05], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.05, 0, 0], shL: [-0.6, 0, 1.2], elL: -0.6, shR: [-0.5, 0, -1.2], elR: -0.6, hipL: [0.3, 0, 0.12], kneeL: 0.6, hipR: [-0.35, 0, -0.1], kneeR: 0.5 } },
  { u: 1, ease: "out", pose: { ...stand, pelvisPos: [0, stand.pelvisPos?.[1] ?? 0.86, 0] } },
];
const caughtFree = {
  name: "caught_free", label: "Giật thoát khỏi trục, bật ngửa lùi lại", kind: "oneshot", dur: 1.0, base: { ...HS }, contacts: NONE,
  expr: "panic", hands: [[0, "spread"], [0.7, "open"]], root: FREE_ROOT, keys: freeKeys(HS),
  events: [{ u: 0.5, name: "step" }, { u: 0.8, name: "step" }],
};
const zCaughtFree = {
  ...caughtFree, name: "z_caught_free", label: "Zombie giật ra, để lại cánh tay trong máy, loạng choạng lùi", base: { ...ZS }, expr: "bite_open",
  hands: [[0, "claw"]], keys: freeKeys(ZS),
};

export const MACHINE_CLIPS = [caughtDrag, zCaughtDrag, caughtIn, zCaughtIn, caughtFlat, caughtDrop, caughtLie, caughtFree, zCaughtFree];
