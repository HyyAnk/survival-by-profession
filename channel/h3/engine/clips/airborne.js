import { HUMAN_STAND as stand } from "./human.js";

const spread = {
  pelvisPos: [0, 0.92, 0], pelvisRot: [1.42, 0, 0], lowSpineRot: [-0.18, 0, 0],
  upChestRot: [-0.17, 0, 0], headRot: [-0.58, 0, 0],
  shL: [-1.9, 0.21, 1.14], shR: [-1.9, -0.21, -1.14], elL: -0.78, elR: -0.78,
  hipL: [0.14, 0.19, 0.38], hipR: [0.12, -0.19, -0.38], kneeL: 0.94, kneeR: 1.04, ankleL: 0.62, ankleR: 0.62,
};
const hang = {
  ...stand, pelvisPos: [0, 0.96, 0], pelvisRot: [-0.19, 0, 0],
  shL: [-2.38, 0, 0.43], shR: [-2.38, 0, -0.43], elL: -0.91, elR: -0.91,
  hipL: [-0.48, 0, 0.18], hipR: [-0.38, 0, -0.15], kneeL: 0.88, kneeR: 0.78, ankleL: 0.21, ankleR: 0.26,
};
const feet = { ...hang, pelvisPos: [0, 0.9, 0], pelvisRot: [-0.09, 0, 0],
  hipL: [-0.31, 0, 0.07], hipR: [-0.29, 0, -0.07], kneeL: 0.32, kneeR: 0.31,
  shL: [-0.52, 0, 0.48], shR: [-0.52, 0, -0.48] };
const crouch = { ...stand, pelvisPos: [0, 0.63, 0], pelvisRot: [0.34, 0, 0], upChestRot: [0.28, 0, 0],
  hipL: [-1.18, 0, 0.17], hipR: [-1.16, 0, -0.17], kneeL: 1.57, kneeR: 1.51,
  ankleL: -0.73, ankleR: -0.69, shL: [-1.22, 0, 0.61], shR: [-1.22, 0, -0.61] };
function move(id, label, dur, poses) {
  return { name: "chute_" + id, label, dur, kind: "oneshot", airborne: true, upperOwn: true,
    hands: "open", expr: "focused", keys: poses.map(([u, pose]) => ({ u, pose, ease: "inOut" })) };
}
function loop(id, label, base, pitch, roll, dur) {
  return { ...move(id, label, dur, []), kind: "pose", base, hands: base === spread ? "flat" : "grip",
    keys: Array.from({ length: 16 }, (_, i) => {
      const t = Math.PI * i / 8, a = Math.sin(t), b = Math.cos(t);
      return { u: i / 16, pose: {
        pelvisRot: [base.pelvisRot[0] + 0.055 * b + pitch, 0.06 * a, roll + 0.09 * a],
        headRot: [base.headRot[0] + 0.09 * a, 0.23 * b - roll, -0.04 * a],
        kneeL: base.kneeL + 0.19 * a, kneeR: base.kneeR - 0.17 * a,
        elL: base.elL + 0.16 * b + roll, elR: base.elR - 0.14 * b - roll,
      } };
    }) };
}
export const AIRBORNE_CLIPS = [
  move("exit", "Rời cửa máy bay", 0.82, [[0, stand], [0.27, { ...crouch, pelvisRot: [0.61, 0, 0] }], [1, spread]]),
  loop("fall", "Rơi tự do", spread, 0, 0, 1.78),
  loop("bank_l", "Nghiêng trái trên không", spread, -0.13, -0.49, 1.52),
  loop("bank_r", "Nghiêng phải trên không", spread, -0.13, 0.49, 1.56),
  loop("unstable", "Chao đảo trên không", spread, 0.42, 0.64, 0.74),
  move("open", "Bung dù và khựng người", 1.12, [[0, spread], [0.31, { ...spread, shR: [0.35, 0, -0.38] }],
    [0.61, { ...hang, pelvisRot: [-0.43, 0, 0], kneeL: 1.41, kneeR: 1.34 }], [1, hang]]),
  loop("hang", "Đung đưa dưới tán dù", hang, 0, 0, 2.76),
  loop("turn_l", "Tán dù nghiêng trái", hang, 0, -0.27, 2.1),
  loop("turn_r", "Tán dù nghiêng phải", hang, 0, 0.27, 2.1),
  loop("snag", "Mắc dù, chân đạp tìm điểm tựa", hang, 0.15, 0.48, 1.05),
  move("flare", "Duỗi chân trước khi chạm đất", 0.91, [[0, hang], [1, feet]]),
  move("land", "Chạm đất và đứng dậy", 1.18, [[0, feet], [0.24, crouch], [0.52, { ...crouch, pelvisRot: [0.15, 0, 0] }], [1, stand]]),
  move("hard_land", "Chạm đất mạnh, khuỵu gối", 1.62, [[0, feet], [0.21, { ...crouch, pelvisPos: [0, 0.48, 0], kneeL: 1.98, kneeR: 1.97 }],
    [0.68, crouch], [1, stand]]),
  move("water_land", "Tiếp nước dưới dù", 0.82, [[0, feet], [1, { ...hang, shL: [-0.9, 0, 1.2], shR: [-0.9, 0, -1.2] }]]),
  move("release", "Tháo đai dù", 1.28, [[0, stand], [0.44, { ...stand, headRot: [0.55, 0, 0], shL: [-0.48, 0, -0.15], shR: [-0.48, 0, 0.15], elL: -1.94, elR: -1.94 }],
    [0.78, { ...stand, shL: [0.23, 0, 0.75], shR: [0.23, 0, -0.75] }], [1, stand]]),
];
