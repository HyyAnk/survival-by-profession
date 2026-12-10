// Head smashed (owner 2026-12-10, "đập nát đầu", docs/h3-death-kinds.md): the stomp onto the head of one that lies on the
// ground — the right knee drawn up high, the arms out for balance, the heel driven straight down onto it, held a beat,
// back to the stance. An attack clip (clips/combat.js `attack`): `{ kind: "attack", move: "stomp_head", point: "head" }`
// on one that lies; motion-track.js flattens the head (headsmash.js) — a stomp always smashes.
import { attack, LEG } from "./combat.js";
import { HUMAN_STAND as HS } from "./human.js";

const STOMP_STAND = { hipL: [-0.2, 0, 0.08], kneeL: 0.3, ankleL: -0.12 };
const stompHead = attack({
  name: "stomp_head", label: "Giẫm nát đầu (kẻ nằm dưới đất)", family: "unarmed", limb: "footR", blow: "stomp", level: "floor", range: 0.42, step: 0.12,
  hands: "fist", ready: HS, dur: 0.95, windU: 0.4, strikeU: 0.56, followU: 0.72,
  contacts: { L: [[0, 1]], R: [[0, 0.2], [0.56, 1]] },
  legs: {
    wind: { ...STOMP_STAND, hipR: [-1.45, 0, -0.06], kneeR: 2.0, ankleR: 0.15 },
    hit: { hipL: [-0.05, 0, 0.08], kneeL: 0.45, ankleL: -0.2, hipR: [-0.55, 0, -0.06], kneeR: 0.5, ankleR: 0.05 },
    follow: { hipL: [-0.05, 0, 0.08], kneeL: 0.45, ankleL: -0.2, hipR: [-0.5, 0, -0.06], kneeR: 0.45, ankleR: 0.05 },
  },
  // (up: the weight back on the left leg, the arms out; down: the whole weight dropped through the heel, the eyes on it)
  wind: { pelvisPos: [0, 0.88, -0.04], pelvisRot: [-0.1, 0, 0], lowSpineRot: [-0.08, 0, 0], upChestRot: [-0.04, 0, 0], headRot: [0.35, 0, 0],
    shL: [-0.4, 0, 0.9], elL: -0.5, shR: [-0.4, 0, -0.9], elR: -0.5 },
  hit: { pelvisPos: [0, 0.8, 0.04], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.14, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.55, 0, 0],
    shL: [0.1, 0, 0.55], elL: -0.6, shR: [0.1, 0, -0.55], elR: -0.6 },
  follow: { pelvisPos: [0, 0.8, 0.04], pelvisRot: [0.1, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.5, 0, 0],
    shL: [0.15, 0, 0.45], elL: -0.5, shR: [0.15, 0, -0.45], elR: -0.5 },
  end: { ...HS, ...LEG.stand },
  expr: [[0, "grim"], [0.36, "shout"], [0.8, "grim"]],
});

export const SMASH_CLIPS = [stompHead];
