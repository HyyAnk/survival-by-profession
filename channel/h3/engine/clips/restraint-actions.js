// Matched performances. Contact markers drive the prop timeline, including when
// the stage retimes a clip. A release ends with the two arms moving independently.
import { HUMAN_STAND as STAND } from "./human.js";
import { armTo, boundArms, tierAt, untieAt } from "./survival-pair.js";
import { behind, behindArms, front } from "./captive.js";

const feet = { L: [[0, 1]], R: [[0, 1]] };
const key = (u, pose) => ({ u, pose, ease: "inOut" });
const relaxed = { ...STAND, wristL: [0, 0, 0], wristR: [0, 0, 0] };
const working = { kind: "oneshot", stand: true, contacts: feet, base: relaxed, expr: "focused" };
const cinch = 0.65, free = 0.7;

const cuff = {
  ...working, name: "cuff_wrists", label: "Còng hai cổ tay", dur: 2.6,
  grab: { u: 0.22, hand: "R" }, release: { u: cinch, hand: "R" },
  hands: [[0, { R: "grip", L: "open" }], [0.25, "grab"], [0.72, "open"]],
  events: [{ u: 0.37, name: "cuff_touch" }, { u: cinch, name: "cuff_close" }],
  keys: [
    key(0, relaxed), key(0.17, tierAt(0.52, 0.14, -0.13, 0.05, -0.13)),
    key(0.36, tierAt(1, 0.10, -0.065, 0.028, 0)),
    key(0.48, tierAt(1, 0.083, -0.019, 0.055, -0.02)),
    key(cinch, tierAt(1, 0.075, -0.083, 0, 0.025)),
    key(0.79, tierAt(0.6, 0.15, -0.16, -0.035, -0.09)), key(1, relaxed),
  ],
};

const uncuff = {
  ...working, name: "uncuff", label: "Mở còng cho người khác", dur: 2.2,
  hands: [[0, "open"], [0.22, { L: "grab", R: "pinch" }], [0.76, "open"]],
  release: { u: free, hand: "R" }, events: [{ u: free, name: "cuff_open" }],
  keys: [
    key(0, relaxed), key(0.25, untieAt(1, 0.085, -0.115, 0.02, -0.02)),
    key(0.44, { ...untieAt(1, 0.08, -0.05, 0.04, 0), wristR: [0.32, 0.38, -0.19] }),
    key(0.58, { ...untieAt(1, 0.08, -0.045, 0.027, 0), wristR: [0.2, -0.18, 0.12] }),
    key(free, untieAt(1, 0.083, -0.085, 0.015, 0)), key(0.84, untieAt(0.55, 0.17, -0.16, 0, -0.15)),
    key(1, relaxed),
  ],
};

function receiving(rear) {
  const meet = rear ? behind : front;
  const arms = rear ? behindArms : boundArms;
  const z = rear ? -0.18 : 0.17;
  const side = {
    ...armTo("L", [0.185, -0.21, z], [1, -0.7, -0.5]),
    ...armTo("R", [-0.185, -0.21, z], [-1, -0.7, -0.5]),
  };
  return { ...working, name: rear ? "cuffed_back" : "cuffed", label: rear ? "Bị còng sau lưng" : "Bị còng phía trước",
    dur: cuff.dur, then: rear ? "bound_back_stand" : "bound_stand",
    expr: [[0, "focused"], [0.55, "grim"]], hands: [[0, "open"], [0.35, "grip"]],
    events: [{ u: cinch, name: "cuff_close" }],
    keys: [
      key(0, relaxed), key(0.16, { ...side, headRot: [0.16, rear ? 0.44 : -0.08, 0] }),
      key(0.32, meet), key(0.52, { ...arms(0.007, 0.017), headRot: [0.24, 0.12, 0.03] }),
      key(cinch, { ...arms(0, 0.032), headRot: [0.03, 0.16, -0.03], upChestRot: [0.15, 0, 0] }),
      key(0.78, { ...arms(), headRot: [0.21, 0.06, 0] }), key(1, meet),
    ] };
}

function released(rear) {
  const base = rear ? behind : front;
  const arms = rear ? behindArms : boundArms;
  const spread = {
    ...armTo("L", [0.205, -0.18, rear ? -0.185 : 0.195], [1, -0.68, -0.42]),
    ...armTo("R", [-0.215, -0.16, rear ? -0.165 : 0.185], [-1, -0.68, -0.42]),
  };
  return { ...working, base, name: rear ? "released_back" : "released",
    label: rear ? "Được tháo trói sau lưng" : "Được giải thoát, thả lỏng tay",
    dur: uncuff.dur, then: "idle_alert", expr: [[0, "grim"], [free, "calm"]],
    hands: [[0, "grip"], [free, "open"]], events: [{ u: free, name: "wrists_free" }],
    keys: [
      key(0, base), key(0.34, { ...arms(0, 0.025), headRot: [0.26, rear ? 0.4 : 0, 0] }),
      key(free, { ...base, headRot: [0.19, 0.05, 0] }),
      key(0.84, { ...spread, upChestRot: [0.01, 0.045, 0.01], headRot: [0.06, -0.18, 0] }),
      key(1, relaxed),
    ] };
}

const breakFree = {
  ...working, name: "bound_break_free", label: "Giằng ra rồi lấy lại thăng bằng", dur: 2.0, base: front,
  then: "idle_alert", hands: [[0, "grip"], [0.56, "open"]], expr: [[0, "grim"], [0.56, "surprised"], [0.81, "focused"]],
  events: [{ u: 0.56, name: "wrists_free" }],
  keys: [
    key(0, front), key(0.23, { ...boundArms(0.024, 0.067), upChestRot: [0.14, 0.12, 0.03] }),
    key(0.45, { ...boundArms(-0.012, 0.09), upChestRot: [0.21, -0.07, 0], headRot: [0.24, 0, 0] }),
    key(0.56, { ...boundArms(0, 0.145), upChestRot: [-0.025, 0, 0] }),
    key(0.7, { shL: [-0.44, 0.01, 0.79], shR: [-0.33, 0.02, -0.92], elL: -0.9, elR: -0.62,
      upChestRot: [-0.12, 0.16, -0.07], headRot: [-0.09, -0.14, 0] }),
    key(0.86, { shL: [-0.18, 0, 0.39], shR: [-0.12, 0, -0.42], elL: -0.58, elR: -0.4,
      upChestRot: [0.09, -0.04, 0.03], headRot: [0.31, 0.04, 0] }), key(1, relaxed),
  ],
};

export const RESTRAINT_ACTIONS = [cuff, uncuff, receiving(false), receiving(true), released(false), released(true), breakFree];
