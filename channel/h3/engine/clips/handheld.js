import { HANDHELD } from "../prop-catalog.js";
import { HUMAN_STAND } from "./human.js";

function heldPose(id, side, action, label, [pitch, elbow, outward, roll]) {
  const sign = side === "L" ? 1 : -1;
  const shoulder = "sh" + side;
  const swing = (u) => [pitch + u, -sign * (action === "present" ? 0.32 : 0.1), sign * outward];
  const arm = { [shoulder]: swing(0), ["el" + side]: elbow, ["wrist" + side]: [0, sign * roll, sign * 0.08] };
  return {
    name: action + "_" + id + "_" + side.toLowerCase(),
    label: label + (action === "present" ? " · đưa lên" : " · cầm") + (side === "L" ? " tay trái" : " tay phải"),
    kind: "pose",
    dur: 3.8,
    mask: "arm" + side,
    hands: { [side]: id === "keys" ? "pinch" : "grip" },
    base: { ...HUMAN_STAND, ...arm },
    keys: [
      { u: 0, pose: arm },
      { u: 0.44, ease: "inOut", pose: { [shoulder]: swing(-0.012) } },
      { u: 0.82, ease: "inOut", pose: { [shoulder]: swing(0.004) } },
    ],
  };
}

export const HANDHELD_CLIPS = Object.entries(HANDHELD).flatMap(([id, [label, carry, present]]) =>
  ["L", "R"].flatMap((side) => [heldPose(id, side, "hold", label, carry), heldPose(id, side, "present", label, present)]),
);
