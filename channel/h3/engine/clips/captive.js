// Full-body counterparts to the Wave 7 front-wrist poses. Targets are in
// chest space, so a twist or a breath carries both wrists by the same amount.
import { ACTING_CLIPS } from "./acting.js";
import { armTo, boundArms, SURVIVAL_PAIR_CLIPS } from "./survival-pair.js";

const source = Object.fromEntries([...ACTING_CLIPS, ...SURVIVAL_PAIR_CLIPS].map(c => [c.name, c]));
export const front = source.bound_stand.base;
export const behindArms = (dx = 0, dy = 0, dz = 0) => ({
  ...armTo("L", [0.083 + dx, -0.17 + dy, -0.205 + dz], [0.85, -0.55, -0.65]),
  ...armTo("R", [-0.083 + dx, -0.17 + dy, -0.205 + dz], [-0.85, -0.55, -0.65]),
  wristL: [0.05, 0.32, 0.15], wristR: [0.05, -0.32, -0.15],
});
export const behind = { ...front, ...behindArms(), upChestRot: [0.11, 0, 0], headRot: [0.11, 0, 0] };
const key = (u, pose) => ({ u, pose, ease: "inOut" });
const floor = { L: [], R: [] };
const both = source.bound_stand.contacts;

function hold(name, label, base, contacts, keys) {
  return { name, label, base, kind: "pose", dur: 3.8, contacts, stand: contacts === both,
    expr: "grim", hands: "grip", keys: [key(0, base), ...keys] };
}

const backStand = hold("bound_back_stand", "Đứng, hai tay sau lưng", behind, both, [
  key(0.28, { headRot: [0.04, -0.38, 0.06], upChestRot: [0.08, -0.09, 0.02], ...behindArms(-0.012, 0.016) }),
  key(0.64, { headRot: [0.22, 0.12, -0.03], upChestRot: [0.16, 0.05, -0.03], ...behindArms(0.01, -0.008) }),
]);

const backSit = hold("bound_back_sit", "Ngồi, hai tay sau lưng", {
  ...source.bound_sit.base, ...behindArms(), upChestRot: [0.18, 0, 0],
}, both, [
  key(0.36, { headRot: [0.34, -0.12, 0], upChestRot: [0.22, -0.07, 0.03], ...behindArms(0, 0.018) }),
  key(0.71, { headRot: [0.02, 0.33, 0], upChestRot: [0.15, 0.04, 0] }),
]);
backSit.stand = false;

function kneeling(rear) {
  const arms = rear ? behindArms : boundArms;
  const base = { ...source.kneel_tend.base, pelvisRot: [0.11, 0, 0],
    hipL: [-0.12, -0.04, 0.09], hipR: [-0.12, 0.04, -0.09],
    lowSpineRot: [0.12, 0, 0], upChestRot: [0.12, 0, 0], headRot: [0.2, 0, 0],
    ...arms() };
  return hold(rear ? "bound_back_kneel" : "bound_kneel",
    rear ? "Quỳ, hai tay sau lưng" : "Quỳ, hai tay phía trước", base, floor, [
      key(0.32, { headRot: [-0.15, -0.24, 0.04], upChestRot: [0.06, -0.1, 0], ...arms(0.01, 0.02) }),
      key(0.72, { headRot: [0.33, 0.11, 0], upChestRot: [0.19, 0.05, -0.03], ...arms(-0.01, -0.012) }),
    ]);
}

const legsTogether = { hipL: [-0.13, 0, -0.024], hipR: [-0.13, 0, 0.024],
  kneeL: 0.24, kneeR: 0.24, ankleL: 0.35, ankleR: 0.35 };
function lying(wrists) {
  const base = { ...source.lie_back.base, ...legsTogether, headRot: [0.13, -0.18, 0],
    ...(wrists ? boundArms(0, 0.07, 0.02) : {}), groundK: 1 };
  const hands = wrists ? { hands: "grip" } : { hands: "open" };
  return { ...hold(wrists ? "bound_lie" : "ankles_bound_lie",
    wrists ? "Nằm ngửa, hai tay trước ngực" : "Nằm, hai chân bị trói", base, floor, [
      key(0.33, { headRot: [0.17, 0.31, 0], upChestRot: [0.065, 0.02, 0],
        ...(wrists ? boundArms(0, 0.1, 0.035) : { shR: [-0.1, 0.1, -0.62], elR: -0.82 }) }),
      key(0.68, { headRot: [0.09, 0.04, 0], upChestRot: [0.02, -0.04, 0] }),
    ]), ...hands };
}

const chair = hold("bound_chair", "Bị trói vào ghế", {
  ...source.bound_sit.base, pelvisPos: [0, 0.559, -0.39], hipL: [-1.4, 0, -0.018], hipR: [-1.4, 0, 0.018],
  lowSpineRot: [0.04, 0, 0], upChestRot: [0.02, 0, 0],
}, floor, [
  key(0.29, { headRot: [0.09, -0.44, 0.05], upChestRot: [0.075, -0.045, 0], ...boundArms(0, 0.05, 0.065) }),
  key(0.52, { headRot: [0.25, -0.25, 0], upChestRot: [0.025, 0, 0] }),
  key(0.78, { headRot: [-0.09, 0.19, 0.02], upChestRot: [0.055, 0.035, 0] }),
]);

const post = hold("bound_post", "Bị trói vào cột", {
  ...front, lowSpineRot: [-0.015, 0, 0], upChestRot: [0, 0, 0],
}, both, [
  key(0.23, { headRot: [-0.17, 0.28, 0.06], upChestRot: [0.045, 0.04, 0], ...boundArms(0, 0.08) }),
  key(0.43, { headRot: [0.17, 0.19, 0], upChestRot: [0, 0, 0], ...boundArms() }),
  key(0.72, { headRot: [0.1, -0.36, 0], upChestRot: [0.025, -0.04, 0] }),
]);

function struggle(rear) {
  const base = rear ? behind : front;
  const arms = rear ? behindArms : boundArms;
  const pull = (u, turn, lift, lean) => key(u, {
    ...arms(turn * 0.065, lift, rear ? -lift * 0.28 : lift * 0.36),
    lowSpineRot: [lean * 0.55, turn * 0.46, -turn * 0.08],
    upChestRot: [lean, turn, -turn * 0.24], headRot: [0.15 - lean, -turn * 0.75, turn * 0.18],
  });
  return { ...hold(rear ? "bound_back_struggle" : "bound_struggle",
    rear ? "Giằng tay sau lưng" : "Vùng vẫy khi bị trói", base, both, [
      pull(0.16, -0.14, 0.025, 0.16), pull(0.25, 0.28, 0.125, -0.065),
      pull(0.43, 0.08, 0.035, 0.11), pull(0.56, -0.3, 0.1, 0.015),
      pull(0.69, -0.06, 0.025, 0.23), pull(0.86, 0.02, 0.005, 0.14),
    ]), dur: 2.15, events: [{ u: 0.25, name: "restraint_tug" }, { u: 0.56, name: "restraint_tug" }] };
}

// Same planted feet and stride for both actors. Only the upper-body performance differs.
function gait(name, label, upper, hands = "grip") {
  const walk = source.bound_walk;
  return { ...walk, name, label, hands, keys: walk.keys.map(({ u, pose }) =>
    ({ u, pose: { ...pose, ...upper(Math.cos(u * 2 * Math.PI)) } })) };
}
const backWalk = gait("bound_back_walk", "Đi, hai tay sau lưng", c => ({
  ...behindArms(0, 0.008 * c), headRot: [0.09, -0.08, 0.025 * c],
}));
const escort = gait("escort_walk", "Áp giải, giữ cánh tay", c => ({
  ...armTo("R", [-0.39, -0.025 + 0.01 * c, 0.18], [-0.9, -0.85, -0.24]),
  shL: [0.28 * c, -0.03, 0.17], elL: -0.35 + 0.09 * c, wristL: [0, 0, 0],
  wristR: [0.12, 0.18, -0.16], headRot: [0.05, -0.18, 0],
}), { L: "open", R: "grab" });

export const CAPTIVE_CLIPS = [backStand, backSit, backWalk, kneeling(false), kneeling(true),
  lying(false), lying(true), chair, post, struggle(false), struggle(true), escort];
