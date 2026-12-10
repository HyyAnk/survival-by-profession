// Cut in half at the waist (owner 2026-12-10, "cắt đôi", docs/h3-death-kinds.md): what is left on the figure is the upper
// half — the legs are gone from under it (engine/cut.js takes them off as a piece of their own), so it DROPS straight down
// the height of its legs, pitching forward onto its hands, and lies on its chest. The dead are not dead of it (owner rule:
// only a head blow kills the dead): `z_cut_drop` ends in the crawl's pose and `z_crawl` drags it on by the arms. The living
// die of it: `cut_drop` ends lying still, face down.
import { ZOMBIE_STAND as ZS } from "./zombie.js";
import { HUMAN_STAND as HS } from "./human.js";
import { FALL_CLIPS_Z } from "./falls.js";
import { attack } from "./combat.js";

const CRAWL = FALL_CLIPS_Z.find((c) => c.name === "z_crawl").base;
const PRONE = FALL_CLIPS_Z.find((c) => c.name === "z_dead_still_front").base;
// (the legs are hidden from the cut on: they only keep a quiet pose)
const LEGS = { hipL: [0, 0, 0.1], kneeL: 0.2, ankleL: 0, hipR: [0, 0, -0.1], kneeR: 0.2, ankleR: 0 };
const NONE = { L: [], R: [] };
const FALL = { dir: "front", zones: ["cut"], causes: ["cut"], ends: "prone", rank: 9 };
// (falling forward onto its hands carries the waist ~0.25 m on; motion-track.js scales it by the body's speed)
const ROOT = [{ u: 0, z: 0 }, { u: 0.55, z: 0.22, ease: "out" }, { u: 1, z: 0.25, ease: "out" }];

// the drop: 0.78 m of free fall ≈ 0.4 s, the arms thrown out to catch it, the chest lands at u 0.55
const drop = (stand, end) => [
  { u: 0, pose: { ...stand } },
  { u: 0.2, ease: "in", pose: { pelvisPos: [0, 0.7, 0.02], pelvisRot: [0.3, 0, 0], lowSpineRot: [0.15, 0, 0], upChestRot: [0.1, 0, 0], headRot: [-0.25, 0, 0], shL: [-1.4, 0, 0.55], elL: -0.5, shR: [-1.4, 0, -0.55], elR: -0.5, ...LEGS } },
  { u: 0.42, ease: "in", pose: { pelvisPos: [0, 0.32, 0.06], pelvisRot: [0.95, 0, 0], lowSpineRot: [0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.55, 0, 0], shL: [-2.1, 0, 0.45], elL: -0.3, shR: [-2.1, 0, -0.45], elR: -0.3 } },
  { u: 0.55, ease: "out", pose: { pelvisPos: [0, 0.13, 0.08], pelvisRot: [1.45, 0, 0], lowSpineRot: [-0.15, 0, 0], upChestRot: [-0.2, 0, 0], headRot: [-0.5, 0, 0], shL: [-2.35, 0, 0.5], elL: -1.25, shR: [-2.35, 0, -0.5], elR: -1.25 } },
  { u: 0.68, pose: { pelvisPos: [0, 0.15, 0.08], pelvisRot: [1.5, 0, 0], upChestRot: [-0.28, 0, 0], headRot: [-0.65, 0, 0] } },
  { u: 1, pose: { ...end, ...LEGS } },
];

const zCutDrop = {
  name: "z_cut_drop", label: "Zombie bị cắt đôi: nửa trên rơi xuống, chống tay (rồi bò)", kind: "oneshot", dur: 0.85,
  base: { ...CRAWL, ...LEGS }, contacts: NONE, fall: FALL, events: [{ u: 0.55, name: "hit_ground" }], root: ROOT,
  expr: [[0, "bite_open"]], hands: "claw", keys: drop(ZS, CRAWL),
};
const cutDrop = {
  name: "cut_drop", label: "Người bị cắt đôi: nửa trên rơi xuống, nằm sấp", kind: "oneshot", dur: 0.9,
  base: { ...PRONE, ...LEGS }, contacts: NONE, fall: FALL, events: [{ u: 0.55, name: "hit_ground" }], root: ROOT,
  expr: [[0, "panic"], [0.5, "dead_closed"]], hands: "limp", keys: drop(HS, PRONE),
};

// a machete swung flat at the waist (the cut's blow: `attack` with `cut: true`) — the knees bend so the blade comes level
// with the belt, the hips and chest drive it through and on across
const GUARD_L = { shL: [-0.95, -0.35, 0.22], elL: -1.6 };
const READY_BLADE = { ...HS, lowSpineRot: [0.05, -0.08, 0], upChestRot: [0.06, -0.12, 0], headRot: [-0.04, 0.18, 0], shR: [-0.6, 0.3, -0.25], elR: -1.7, wristR: [0.6, 0, 0], ...GUARD_L };
const bladeCutWaist = attack({
  name: "blade_cut_waist", label: "Dao rựa: chém ngang thắt lưng", family: "blade", blow: "side", level: "mid", range: 1.12, tip: [0, 0, 0.45], dur: 0.82, strikeU: 0.48, ready: READY_BLADE,
  wind: { pelvisPos: [0, 0.78, -0.03], pelvisRot: [0, -0.35, 0], lowSpineRot: [0.08, -0.4, 0], upChestRot: [0.12, -0.5, 0], headRot: [0.1, 0.85, 0], shR: [-0.25, 0, -0.95], elR: -1.2, wristR: [1.5, -0.5, 0], ...GUARD_L },
  hit: { pelvisPos: [0, 0.7, 0.05], pelvisRot: [0.1, 0.2, 0], lowSpineRot: [0.22, 0.3, 0], upChestRot: [0.26, 0.42, 0], headRot: [0.2, -0.7, 0], shR: [-0.62, 0, 0.12], elR: -0.1, wristR: [1.5, 0, 0], shL: [-0.5, 0, 0.55], elL: -1.2 },
  follow: { pelvisPos: [0, 0.7, 0.06], pelvisRot: [0.1, 0.35, 0], lowSpineRot: [0.24, 0.5, 0], upChestRot: [0.28, 0.65, 0], headRot: [0.18, -0.9, 0], shR: [-0.55, 0, 0.95], elR: -0.4, wristR: [1.35, 0, 0], shL: [-0.3, 0, 0.6], elL: -1.0 },
});

export const CUT_CLIPS = [zCutDrop, cutDrop, bladeCutWaist];
