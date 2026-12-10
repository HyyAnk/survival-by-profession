// Drowning (owner 2026-12-10, "chết đuối", docs/h3-death-kinds.md). Deep water (over the head): the root rides `floatY`
// under the water line (motion-terrain.js, segment `water: <y>`), the pose does the rest. Cartoon, never gory.
//   the living: `drown_struggle` (upright, the face turned up out of the water, arms slapping the surface, legs kicking,
//   the head bobbing under and up) → `drown_under` (the arms go up, the head goes under, it sinks and goes limp; the pose
//   holds) → `drown_float` (later it comes up and floats face down, still, the arms hanging).
//   the dead do not breathe (and only a head blow kills them): `z_drown_struggle` (thrashing, clawing at the air) →
//   `z_drown_under` (goes under) → `z_drown_hang` (hangs in the murk under the surface, swaying, arms drifting up — out of
//   the fight, not dead).
// motion-track.js `drown` contacts lay them out; engine/drown.js draws the splashes, rings and bubbles.
import { ZOMBIE_STAND as ZS } from "./zombie.js";
import { HUMAN_STAND as HS } from "./human.js";

const NONE = { L: [], R: [] };
// (root depth under the water line, figure units: the head's centre ~0.12 above the surface when upright)
export const DROWN_FLOAT = { upright: 1.2, float: 0.2, hang: 1.7 };

// upright in the water: leaning back, the face up, the legs kicking under it
const UP = {
  pelvisPos: [0, 0.9, 0], pelvisRot: [-0.12, 0, 0], lowSpineRot: [-0.08, 0, 0], upChestRot: [-0.12, 0, 0], headRot: [-0.5, 0, 0],
  hipL: [-0.3, 0, 0.12], kneeL: 0.6, ankleL: 0.5, hipR: [-0.1, 0, -0.12], kneeR: 0.3, ankleR: 0.5,
  shL: [-1.2, 0, 1.0], elL: -0.4, shR: [-1.2, 0, -1.0], elR: -0.4,
};
// one round of thrashing: an arm up high, then down flat on the water (a slap: a splash), the other the other way round;
// the head goes under at the middle (the pelvis drops 0.14) and comes up gasping
const struggleKeys = (claw) => [
  { u: 0, pose: { shL: [-2.7, 0, 0.45], elL: -0.3, shR: [-0.9, 0, -1.35], elR: -0.15, pelvisPos: [0, 0.92, 0], headRot: [-0.55, 0.15, 0], hipL: [-0.55, 0, 0.12], kneeL: 0.9, hipR: [0.05, 0, -0.12], kneeR: 0.2 } },
  { u: 0.25, ease: "in", pose: { shL: [-0.9, 0, 1.35], elL: -0.15, shR: [-1.9, 0, -0.8], elR: -0.6, pelvisPos: [0, 0.86, 0], headRot: [-0.4, 0, 0] } },
  { u: 0.45, pose: { pelvisPos: [0, 0.77, 0], headRot: [-0.15, -0.1, 0], upChestRot: [0.05, 0, 0], shL: [-1.4, 0, 1.0], shR: [-2.7, 0, -0.45], elR: -0.3, hipL: [0.05, 0, 0.12], kneeL: 0.2, hipR: [-0.55, 0, -0.12], kneeR: 0.9 } },
  { u: 0.75, ease: "in", pose: { shR: [-0.9, 0, -1.35], elR: -0.15, shL: [-1.9, 0, 0.8], elL: -0.6, pelvisPos: [0, 0.9, 0], headRot: [-0.6, -0.15, 0], upChestRot: [-0.15, 0, 0] } },
  ...(claw ? [{ u: 0.6, pose: { elL: -0.9, elR: -0.2 } }] : []),
];
// going under: both arms reach up out of the water, the head goes down past them, then the body sinks on, going slack
// (the sinking itself is the root's `rootY` curve to the segment's `toY`, set by motion-track.js: the pose keeps the pelvis)
const underKeys = (stand) => [
  { u: 0, pose: { ...stand, ...UP } },
  { u: 0.22, ease: "out", pose: { pelvisPos: [0, 0.8, 0], headRot: [-0.75, 0, 0], shL: [-2.95, 0, 0.25], elL: -0.15, shR: [-2.95, 0, -0.25], elR: -0.15 } },
  { u: 0.45, ease: "in", pose: { pelvisPos: [0, 0.86, 0], headRot: [-0.6, 0, 0], shL: [-2.8, 0, 0.35], elL: -0.3, shR: [-2.8, 0, -0.35], elR: -0.3 } },
  { u: 1, ease: "out", pose: { pelvisPos: [0, 0.86, 0], pelvisRot: [0.1, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.15, 0, 0], headRot: [0.25, 0, 0.1], shL: [-2.3, 0, 0.6], elL: -0.6, shR: [-2.1, 0, -0.7], elR: -0.5, hipL: [-0.2, 0, 0.1], kneeL: 0.5, hipR: [-0.35, 0, -0.1], kneeR: 0.7, ankleL: 0.4, ankleR: 0.4 } },
];

const UNDER_ROOT = [[0, 0], [0.2, 0.05], [0.5, 0.45], [1, 1]];

const drownStruggle = {
  name: "drown_struggle", label: "Đuối nước: vùng vẫy, ngửa mặt, tay đập nước", kind: "pose", dur: 1.1, floatY: DROWN_FLOAT.upright,
  base: { ...HS, ...UP }, contacts: NONE, expr: "panic", hands: "spread",
  events: [{ u: 0.25, name: "splash" }, { u: 0.75, name: "splash" }], keys: struggleKeys(false),
};
const drownUnder = {
  name: "drown_under", label: "Đuối nước: giơ tay lên rồi chìm hẳn", kind: "oneshot", dur: 1.8, floatY: DROWN_FLOAT.upright,
  base: { ...HS, ...UP }, contacts: NONE, expr: [[0, "panic"], [0.5, "dead_closed"]], hands: [[0, "spread"], [0.6, "limp"]],
  events: [{ u: 0.3, name: "splash" }], rootY: UNDER_ROOT, keys: underKeys(HS),
};
// face down at the surface, the arms and legs hanging slack under it; a slow bob and a slow turn
const FLOAT = {
  pelvisPos: [0, 0.25, 0], pelvisRot: [1.45, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.25, 0, 0],
  hipL: [0.35, 0, 0.18], kneeL: 0.5, ankleL: 0.6, hipR: [0.3, 0, -0.2], kneeR: 0.4, ankleR: 0.6,
  shL: [-0.35, 0, 0.65], elL: -0.5, shR: [-0.3, 0, -0.7], elR: -0.45,
};
const drownFloat = {
  name: "drown_float", label: "Chết đuối: nổi úp mặt trên mặt nước", kind: "pose", dur: 4, floatY: DROWN_FLOAT.float,
  base: { ...HS, ...FLOAT }, contacts: NONE, expr: "dead_closed", hands: "limp",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.25, 0], pelvisRot: [1.45, 0, 0.02] } },
    { u: 0.5, pose: { pelvisPos: [0, 0.23, 0], pelvisRot: [1.47, 0, -0.02], shL: [-0.4, 0, 0.6], shR: [-0.25, 0, -0.75] } },
  ],
};

const zDrownStruggle = {
  name: "z_drown_struggle", label: "Zombie rơi xuống nước sâu: quẫy, cào lên không", kind: "pose", dur: 1.0, floatY: DROWN_FLOAT.upright,
  base: { ...ZS, ...UP }, contacts: NONE, expr: "bite_open", hands: "claw",
  events: [{ u: 0.25, name: "splash" }, { u: 0.75, name: "splash" }], keys: struggleKeys(true),
};
const zDrownUnder = {
  name: "z_drown_under", label: "Zombie chìm xuống", kind: "oneshot", dur: 1.6, floatY: DROWN_FLOAT.upright,
  base: { ...ZS, ...UP }, contacts: NONE, expr: "bite_open", hands: "claw",
  events: [{ u: 0.3, name: "splash" }], rootY: UNDER_ROOT, keys: underKeys(ZS),
};
// hanging in the murk: upright-ish, the head hung, the arms drifting up and swaying — it does not die, it is just gone
const HANG = {
  pelvisPos: [0, 0.9, 0], pelvisRot: [0.1, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.2, 0, 0],
  hipL: [-0.25, 0, 0.1], kneeL: 0.5, ankleL: 0.4, hipR: [-0.4, 0, -0.1], kneeR: 0.75, ankleR: 0.4,
  shL: [-2.3, 0, 0.6], elL: -0.6, shR: [-2.1, 0, -0.7], elR: -0.5,
};
const zDrownHang = {
  name: "z_drown_hang", label: "Zombie lơ lửng dưới nước đục, đung đưa (không chết)", kind: "pose", dur: 3.2, floatY: DROWN_FLOAT.hang,
  base: { ...ZS, ...HANG }, contacts: NONE, expr: "bite_open", hands: "claw",
  keys: [
    { u: 0, pose: { pelvisPos: [0.02, 0.9, 0], pelvisRot: [0.1, 0.08, 0.04], shL: [-2.4, 0, 0.5], shR: [-2.0, 0, -0.8], headRot: [0.2, 0.15, 0] } },
    { u: 0.5, pose: { pelvisPos: [-0.02, 0.86, 0], pelvisRot: [0.14, -0.08, -0.04], shL: [-2.1, 0, 0.75], shR: [-2.35, 0, -0.55], headRot: [0.3, -0.15, 0] } },
  ],
};

export const DROWN_CLIPS = [drownStruggle, drownUnder, drownFloat, zDrownStruggle, zDrownUnder, zDrownHang];
