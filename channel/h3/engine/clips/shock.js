// Electrocuted (owner 2026-12-10, "điện giật", docs/h3-death-kinds.md): the body locks stiff — up on its toes, the back
// arched, the head thrown back, the arms flung out with the fingers spread — and shakes in fast small jerks while the
// current runs (a pose that loops every 0.2 s). Hand-keyed for this rig. motion-track.js `shock` contacts play it for
// `dur` seconds, then the body drops (`z_dead_crumple` / `fall_crumple`, or a fall it gets up from). The arcs, the sparks
// and the scorch are drawn by engine/shock.js + fx-scene.js.
import { ZOMBIE_STAND as ZS } from "./zombie.js";
import { HUMAN_STAND as HS } from "./human.js";

const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const LOCK = {
  pelvisPos: [0, 0.9, -0.02], pelvisRot: [-0.1, 0, 0], lowSpineRot: [-0.16, 0, 0], upChestRot: [-0.18, 0, 0], headRot: [-0.46, 0, 0],
  hipL: [0.02, 0, 0.1], kneeL: 0.06, ankleL: -0.42, hipR: [0.04, 0, -0.1], kneeR: 0.06, ankleR: -0.42,
  shL: [-0.55, 0, 1.45], elL: -0.12, shR: [-0.55, 0, -1.45], elR: -0.12,
};
// (one jerk: the whole body twitches a few centimetres and degrees one way — four of them, round the lock, every 0.05 s)
const J = (a, b, c) => ({
  pelvisPos: [0.012 * a, 0.9 + 0.012 * b, -0.02], pelvisRot: [-0.1 + 0.04 * c, 0.04 * a, 0.03 * b], lowSpineRot: [-0.16 - 0.05 * b, 0.05 * c, 0.04 * a],
  upChestRot: [-0.18 + 0.06 * a, -0.05 * b, 0.05 * c], headRot: [-0.46 + 0.12 * c, 0.14 * a, 0.12 * b],
  shL: [-0.55 + 0.22 * b, 0.1 * c, 1.45 + 0.18 * a], elL: -0.12 - 0.18 * Math.abs(c), shR: [-0.55 - 0.22 * a, -0.1 * b, -1.45 + 0.18 * c], elR: -0.12 - 0.18 * Math.abs(a),
  kneeL: 0.06 + 0.1 * Math.abs(b), kneeR: 0.06 + 0.1 * Math.abs(a),
});
const keys = [{ u: 0, pose: J(1, -1, 0.5) }, { u: 0.25, pose: J(-1, 0.6, -1) }, { u: 0.5, pose: J(0.4, 1, 1) }, { u: 0.75, pose: J(-0.7, -0.5, -0.4) }];

const zShock = {
  name: "z_shock", label: "Zombie bị điện giật: cứng đơ, giật bần bật", kind: "pose", dur: 0.2, base: { ...ZS, ...LOCK }, contacts: BOTH,
  expr: "bite_open", hands: "claw", keys,
};
const shock = {
  name: "shock", label: "Người bị điện giật: cứng đơ, giật bần bật", kind: "pose", dur: 0.2, base: { ...HS, ...LOCK }, contacts: BOTH,
  expr: "panic", hands: "spread", keys,
};

export const SHOCK_CLIPS = [zShock, shock];
