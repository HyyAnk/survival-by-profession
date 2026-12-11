// Turning ON SCREEN (2026-12-10): a living one becomes one of the dead, the same figure (H2 `turn: "slow" | "fast" |
// "wake"`, pipeline/h2/guide/turning.md). Three one-shots that start in a living pose and end in the dead stance
// (ZOMBIE_STAND), so the z_* clips follow them (`z_idle`, `z_shamble`, `z_lunge_bite` …):
//   turn_slow  standing, sick: doubles over, drops to the knees, convulses, sags still (eyes shut) — the eyes snap
//              open dead, the head jerks up, it rises in the dead stance (6 s)
//   turn_fast  a seizure on its feet: arches, jerks, folds over (eyes shut) — the head snaps up and it lunges (2.6 s)
//   turn_wake  a body lying still on its back (`lie_back`): a twitch, the eyes open dead, it sits up stiff at the waist,
//              rolls onto its knees and stands up dead (3.6 s)
// The LOOK goes with the clip (engine/turn.js, opt-in by playing one of these clips): every clip carries two events —
// `turn_pale` (the skin starts to go grey-green) and `turn_dead` (fully grey-green; the drawn face becomes a dead face
// — glowing eyes, toothed mouth —, the hands claws, the neck thrust forward). Before `turn_dead` the face shows the
// clip's own living expression (`dead_closed` = the living face with the eyes shut).
// Owner rules: cartoon, never gory (no wound, no blood — it greys and twitches); the dead never speak.
// Conventions as human.js / zombie.js.
import { HUMAN_STAND as STAND } from "./human.js";
import { ZOMBIE_STAND as ZSTAND } from "./zombie.js";

const HANG_ARMS = { shL: [0.1, 0, 0.12], elL: -0.15, shR: [0.1, 0, -0.12], elR: -0.15 };
// both knees down, the body upright over them (as acting.js tend: the thighs upright, the shins flat behind)
const KNEEL2 = {
  pelvisPos: [0, 0.52, -0.02], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.1, 0, 0],
  hipL: [-0.25, -0.04, 0.1], kneeL: 1.62, ankleL: 0.65, hipR: [-0.25, 0.04, -0.1], kneeR: 1.62, ankleR: 0.65,
  shL: [-0.25, 0, 0.18], elL: -0.6, shR: [-0.25, 0, -0.18], elR: -0.6,
};
// sat back on the heels, folded forward over the thighs, the head hanging, the arms limp on the floor beside the knees
const SLUMP = {
  pelvisPos: [0, 0.34, -0.08], pelvisRot: [0.55, 0, 0], lowSpineRot: [0.45, 0, 0.04], upChestRot: [0.3, 0, 0.04], headRot: [0.45, 0.1, 0.2],
  hipL: [-1.62, -0.04, 0.12], kneeL: 2.45, ankleL: 0.75, hipR: [-1.62, 0.04, -0.12], kneeR: 2.45, ankleR: 0.75,
  shL: [-0.35, 0, 0.3], elL: -0.1, shR: [-0.35, 0, -0.3], elR: -0.1,
};
// one knee down (the right), the left foot planted in front — rising
const KNEEL1 = {
  pelvisPos: [0, 0.48, -0.02], pelvisRot: [0.3, 0, 0.03], lowSpineRot: [0.2, 0, -0.03], upChestRot: [0.12, 0, 0], headRot: [-0.3, 0, 0.12],
  hipL: [-1.5, -0.08, 0.1], kneeL: 1.6, ankleL: -0.12, hipR: [0.12, 0.06, -0.06], kneeR: 1.68, ankleR: 0.6,
  shL: [-0.5, 0.1, 0.2], elL: -0.5, shR: [-0.7, -0.1, -0.2], elR: -0.4,
};
const conv = (k, s) => ({ lowSpineRot: [0.14 - 0.22 * k, 0.05 * s, 0.06 * s], upChestRot: [0.1 - 0.3 * k, 0.04 * s, 0.05 * s], headRot: [0.15 - 0.6 * k, 0.15 * s, 0.15 * s] });

const turnSlow = {
  name: "turn_slow", label: "Biến thành zombie (chậm): gập người, quỳ, co giật, gục — mở mắt chết, đứng dậy", kind: "oneshot", dur: 6.0, base: STAND, then: "z_idle",
  contacts: { L: [[0, 0.27], [0.8, 1]], R: [[0, 0.25], [0.9, 1]] },
  expr: [[0, "grim"], [0.14, "panic"], [0.3, "grim"], [0.5, "dead_closed"], [0.7, "dead_snarl"], [0.73, "bite_open"], [0.82, "dead_snarl"]],
  hands: [[0, "fist"], [0.1, "flat"], [0.45, "spread"], [0.52, "open"], [0.7, "spread"]],
  events: [{ u: 0.1, name: "turn_pale" }, { u: 0.33, name: "knees_ground" }, { u: 0.7, name: "turn_dead" }, { u: 0.9, name: "on_feet" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    // sick: a sway, a hand to the belly
    { u: 0.08, ease: "inOut", pose: { ...STAND, pelvisPos: [0.01, 0.85, 0], lowSpineRot: [0.12, 0, 0.05], upChestRot: [0.1, 0, 0.04], headRot: [0.15, 0.1, 0.06], shR: [-0.45, 0.4, -0.1], elR: -1.6 } },
    // doubles over, the hands on the thighs
    { u: 0.2, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.8, -0.05], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.4, 0, 0.04], upChestRot: [0.25, 0, 0], headRot: [0.2, 0, 0.05],
      hipL: [-0.5, 0, 0.09], kneeL: 0.62, ankleL: -0.1, hipR: [-0.3, 0, -0.09], kneeR: 0.55, ankleR: -0.2, shL: [-0.7, 0, 0.12], elL: -0.2, shR: [-0.7, 0, -0.12], elR: -0.2 } },
    // down on both knees
    { u: 0.33, ease: "in", pose: { ...KNEEL2 } },
    // convulsions: the chest jerks back and forward, the head with it (every ~0.2 s)
    { u: 0.37, ease: "out", pose: { ...conv(1, 1) } },
    { u: 0.4, pose: { ...conv(-0.2, -1) } },
    { u: 0.43, ease: "out", pose: { ...conv(0.85, -1) } },
    { u: 0.46, pose: { ...conv(-0.1, 1) } },
    { u: 0.49, ease: "out", pose: { ...conv(0.6, 1) } },
    // sags, still
    { u: 0.58, ease: "inOut", pose: { ...SLUMP } },
    { u: 0.69, pose: { ...SLUMP, headRot: [0.5, 0.12, 0.22] } },
    // the head jerks up (the eyes open dead)
    { u: 0.72, ease: "out", pose: { ...SLUMP, lowSpineRot: [0.3, 0, 0.04], upChestRot: [0.1, 0, 0.04], headRot: [-0.5, 0.0, 0.14] } },
    // up onto one knee, then onto its feet in the dead stance
    { u: 0.8, ease: "inOut", pose: { ...KNEEL1 } },
    { u: 0.92, ease: "inOut", pose: { ...ZSTAND, pelvisPos: [0, 0.72, 0], pelvisRot: [0.25, 0, 0.03], hipL: [-0.75, 0, 0.08], kneeL: 1.0, hipR: [-0.1, 0.15, -0.1], kneeR: 0.8 } },
    { u: 1, ease: "inOut", pose: { ...ZSTAND } },
  ],
};

const turnFast = {
  name: "turn_fast", label: "Biến thành zombie (nhanh): co giật đứng, gập người — ngẩng phắt, lao tới", kind: "oneshot", dur: 2.6, base: STAND, then: "z_idle",
  root: [{ u: 0, z: 0 }, { u: 0.6, z: 0 }, { u: 0.8, z: 0.5, ease: "inOut" }, { u: 1, z: 0.55 }],
  contacts: { L: [[0, 0.6], [0.84, 1]], R: [[0, 0.66], [0.92, 1]] },
  expr: [[0, "panic"], [0.06, "shout"], [0.36, "dead_closed"], [0.5, "dead_snarl"], [0.6, "bite_open"], [0.9, "dead_snarl"]],
  hands: [[0, "fist"], [0.06, "spread"], [0.38, "open"], [0.5, "spread"]],
  events: [{ u: 0.03, name: "turn_pale" }, { u: 0.5, name: "turn_dead" }, { u: 0.62, name: "leap" }],
  keys: [
    { u: 0, pose: { ...STAND } },
    // seizure: the body arches back, the arms flung out, then folds, arches, folds
    // (2026-12-11, fight v2a: the arch reads in a still frame from any side — the arms flung up and out in front, the head thrown
    //  right back, the knees buckling; between the arches it doubles over with the elbows in)
    { u: 0.06, ease: "out", pose: { ...STAND, pelvisPos: [0, 0.8, 0.03], pelvisRot: [-0.14, 0, 0], lowSpineRot: [-0.36, 0, 0.06], upChestRot: [-0.3, 0, 0.06], headRot: [-0.8, 0.18, 0.12],
      kneeL: 0.6, kneeR: 0.5, shL: [-2.2, 0.2, 0.6], elL: -0.45, shR: [-2.1, -0.2, -0.65], elR: -0.55 } },
    { u: 0.12, ease: "out", pose: { pelvisPos: [0, 0.79, -0.02], lowSpineRot: [0.42, 0.06, -0.05], upChestRot: [0.3, 0.06, -0.05], headRot: [0.5, -0.12, -0.12], shL: [-0.3, 0.2, 0.5], elL: -1.2, shR: [-0.4, -0.2, -0.45], elR: -1.25 } },
    { u: 0.18, ease: "out", pose: { pelvisPos: [0, 0.8, 0.03], lowSpineRot: [-0.32, -0.06, 0.07], upChestRot: [-0.28, -0.06, 0.07], headRot: [-0.75, 0.12, 0.18], shL: [-2.4, 0.25, 0.65], elL: -0.4, shR: [-2.35, -0.25, -0.6], elR: -0.45 } },
    { u: 0.24, ease: "out", pose: { pelvisPos: [0, 0.78, -0.02], lowSpineRot: [0.38, 0.05, -0.06], upChestRot: [0.28, 0.05, -0.05], headRot: [0.45, 0.12, -0.14], shL: [-0.25, 0.2, 0.5], elL: -1.15, shR: [-0.25, -0.2, -0.5], elR: -1.2 } },
    { u: 0.3, ease: "out", pose: { pelvisPos: [0, 0.8, 0.02], lowSpineRot: [-0.22, 0, 0.1], upChestRot: [-0.2, 0, 0.1], headRot: [-0.6, 0.22, 0.28], shL: [-2.0, 0.2, 0.55], elL: -0.5, shR: [-1.95, -0.2, -0.5], elR: -0.6 } },
    // folds over, hanging, still
    { u: 0.4, ease: "inOut", pose: { ...STAND, pelvisPos: [0, 0.76, -0.05], pelvisRot: [0.35, 0, 0], lowSpineRot: [0.5, 0, 0.05], upChestRot: [0.35, 0, 0.05], headRot: [0.55, 0.1, 0.15],
      hipL: [-0.55, 0, 0.09], kneeL: 0.75, ankleL: -0.12, hipR: [-0.35, 0, -0.09], kneeR: 0.7, ankleR: -0.25, shL: [-0.45, 0, 0.15], elL: -0.1, shR: [-0.45, 0, -0.15], elR: -0.1 } },
    { u: 0.5, pose: { pelvisPos: [0, 0.755, -0.05], headRot: [0.6, 0.12, 0.18] } },
    // the head snaps up
    { u: 0.55, ease: "out", pose: { pelvisPos: [0, 0.78, -0.03], pelvisRot: [0.2, 0, 0.03], lowSpineRot: [0.25, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.45, 0, 0.12], shL: [-0.7, 0.1, 0.2], elL: -0.5, shR: [-0.8, -0.1, -0.2], elR: -0.5 } },
    // and lunges: arms up and out at what is in front
    { u: 0.72, ease: "in", pose: { ...ZSTAND, pelvisPos: [0, 0.78, 0.06], pelvisRot: [0.2, 0, 0], lowSpineRot: [0.22, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.45, 0, 0.08],
      hipL: [-0.75, 0, 0.08], kneeL: 0.8, ankleL: -0.1, hipR: [0.35, 0, -0.08], kneeR: 0.35, ankleR: -0.45, shL: [-1.55, -0.3, 0.2], elL: -0.4, shR: [-1.55, 0.3, -0.2], elR: -0.4 } },
    { u: 0.86, ease: "out", pose: { ...ZSTAND, pelvisPos: [0, 0.8, 0.03], shL: [-1.2, -0.2, 0.18], elL: -0.6, shR: [-1.25, 0.2, -0.18], elR: -0.6 } },
    { u: 1, ease: "inOut", pose: { ...ZSTAND } },
  ],
};

// lying on the back (as acting.js lie_back), dead still
const LIE = {
  pelvisPos: [0, 0.1, 0], pelvisRot: [-1.57, 0, 0], lowSpineRot: [0.02, 0, 0], upChestRot: [0.02, 0, 0], headRot: [0.1, 0.25, 0],
  hipL: [-0.02, 0, 0.08], kneeL: 0.08, ankleL: 0.5, hipR: [-0.1, 0.04, -0.1], kneeR: 0.12, ankleR: 0.45,
  shL: [0.0, 0, 0.3], elL: -0.2, shR: [0.0, 0, -0.38], elR: -0.3, groundK: 1, shadowScale: 1.7,
};
const turnWake = {
  name: "turn_wake", label: "Xác nằm bất động mở mắt chết, ngồi bật dậy, quỳ, đứng lên thành zombie", kind: "oneshot", dur: 3.6, base: LIE, then: "z_idle",
  root: [{ u: 0, z: 0 }, { u: 0.52, z: 0 }, { u: 0.72, z: 0.3, ease: "inOut" }, { u: 0.86, z: 0.42, ease: "inOut" }, { u: 1, z: 0.44 }],
  contacts: { L: [[0.84, 1]], R: [[0.93, 1]] },
  expr: [[0, "dead_closed"], [0.26, "dead_snarl"], [0.45, "bite_open"], [0.55, "dead_snarl"]],
  hands: [[0, "open"], [0.12, "spread"], [0.16, "open"], [0.3, "spread"]],
  events: [{ u: 0.0, name: "turn_pale" }, { u: 0.26, name: "turn_dead" }, { u: 0.4, name: "sit_up" }, { u: 0.92, name: "on_feet" }],
  keys: [
    { u: 0, pose: { ...LIE } },
    // a twitch: a hand, the head
    { u: 0.12, ease: "out", pose: { ...LIE, shR: [-0.25, 0, -0.5], elR: -0.6, headRot: [0.18, 0.15, 0.05] } },
    { u: 0.17, pose: { ...LIE, headRot: [0.12, 0.22, 0] } },
    // the eyes open; the head lolls up off the floor
    { u: 0.27, ease: "out", pose: { ...LIE, headRot: [0.35, 0.05, 0], upChestRot: [0.08, 0, 0] } },
    // sits up stiff, like a hinge at the hips: legs flat, the arms lifting off the floor
    { u: 0.42, ease: "inOut", pose: { ...LIE, pelvisPos: [0, 0.12, 0], pelvisRot: [-0.35, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.15, 0, 0.1],
      hipL: [-1.2, 0, 0.1], kneeL: 0.15, ankleL: 0.45, hipR: [-1.2, 0, -0.1], kneeR: 0.2, ankleR: 0.45, shL: [-0.8, 0, 0.25], elL: -0.3, shR: [-0.8, 0, -0.25], elR: -0.3, groundK: 1 } },
    // the knees drawn up, rolling forward onto them
    { u: 0.55, ease: "inOut", pose: { pelvisPos: [0, 0.14, 0], pelvisRot: [-0.15, 0, 0], lowSpineRot: [0.35, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.4, 0, 0.1],
      hipL: [-1.8, 0, 0.12], kneeL: 2.2, ankleL: 0.1, hipR: [-1.75, 0, -0.12], kneeR: 2.15, ankleR: 0.1, shL: [-1.0, 0, 0.3], elL: -0.3, shR: [-1.0, 0, -0.3], elR: -0.3, groundK: 1 } },
    { u: 0.72, ease: "inOut", pose: { ...KNEEL2, pelvisPos: [0, 0.5, -0.02], pelvisRot: [0.45, 0, 0], lowSpineRot: [0.3, 0, 0], headRot: [-0.45, 0, 0.1], shL: [-0.9, 0, 0.2], elL: -0.3, shR: [-0.9, 0, -0.2], elR: -0.3, groundK: 0 } },
    { u: 0.82, ease: "inOut", pose: { ...KNEEL1 } },
    { u: 0.93, ease: "inOut", pose: { ...ZSTAND, pelvisPos: [0, 0.72, 0], pelvisRot: [0.25, 0, 0.03], hipL: [-0.75, 0, 0.08], kneeL: 1.0, hipR: [-0.1, 0.15, -0.1], kneeR: 0.8 } },
    { u: 1, ease: "inOut", pose: { ...ZSTAND } },
  ],
};

/** The turn clips and the moments of their look (engine/turn.js reads the events `turn_pale` / `turn_dead`). */
export const TURN_CLIPS = [turnSlow, turnFast, turnWake];
export const TURN_EVENTS = { pale: "turn_pale", dead: "turn_dead" };
