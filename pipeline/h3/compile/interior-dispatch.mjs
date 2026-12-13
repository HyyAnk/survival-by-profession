// Existing police pilot, control room only. Desk-local metres, +Z towards the operator.
import { hash32 } from "../../../channel/atlas/kit/kit.mjs";

const box = (p, s, c) => ({ k: "box", p, s, c });
const graphite = "#293640", steel = "#85949a";

function callLog(v) {
  return {
    id: "log", w: 0.244, d: 0.354, h: 0.034,
    parts: [
      box([0, 0.009, 0], [0.244, 0.018, 0.354], v & 1 ? "#bd7737" : "#376075"),
      box([0, 0.026, -0.153], [0.092, 0.016, 0.026], steel),
      { k: "decal", t: "callSlip", v, p: [0, 0.03, 0.011], s: [0.21, 0.285], n: "y" },
    ],
  };
}

// A headset hanging on its dock. The centre post bears the band, the sliders
// meet the pads, and the boom projects towards the front of the workstation.
function headset() {
  const parts = [
    box([0, 0.009, -0.04], [0.148, 0.018, 0.122], graphite),
    box([0, 0.1025, -0.04], [0.024, 0.169, 0.024], steel),
    box([0, 0.196, -0.04], [0.178, 0.018, 0.034], graphite),
  ];
  for (const x of [-0.081, 0.081]) {
    parts.push(
      box([x, 0.154, -0.04], [0.016, 0.066, 0.024], "#d49445"),
      box([x, 0.0865, -0.04], [0.042, 0.069, 0.076], "#19262e"),
    );
  }
  parts.push(
    box([-0.081, 0.079, 0.05], [0.012, 0.012, 0.104], graphite),
    box([-0.081, 0.079, 0.119], [0.032, 0.032, 0.034], "#19262e"),
  );
  return { id: "headset", w: 0.204, d: 0.272, h: 0.205, parts };
}

function inbox(v) {
  return {
    id: "inbox", w: 0.27, d: 0.346, h: 0.092,
    parts: [
      box([0, 0.009, 0], [0.27, 0.018, 0.346], graphite),
      box([-0.128, 0.055, 0], [0.014, 0.074, 0.346], graphite),
      box([0.128, 0.055, 0], [0.014, 0.074, 0.346], graphite),
      box([0, 0.034, -0.006], [0.216, 0.032, 0.282], "#ded7bf"),
      box([0, 0.057, 0.01], [0.224, 0.014, 0.298], v & 1 ? "#36908b" : "#ba603a"),
      box([0.004, 0.073, 0.003], [0.2, 0.018, 0.252], "#ece5cf"),
      box([v & 2 ? 0.05 : -0.05, 0.073, 0.144], [0.078, 0.018, 0.024], "#dfa142"),
    ],
  };
}

export function dispatchDetail({ desks, boards, place, print, seed }) {
  for (const board of boards) {
    if (board.kind === "map") print(board, "dispatchMap");
    if (board.kind === "roster") print(board, "dispatchRoster");
  }
  for (const desk of desks) {
    const v = (hash32(`${seed}:${desk.id}:dispatch`) >>> 12) & 3;
    const radio = desk.variant === "radio_desk";
    // Reserve both tiers before filtering for camera distance. Keep the centre
    // clear for the console and the rear left cable grommet clear on every desk.
    const slots = [
      { tier: "base", detail: radio ? callLog(v) : inbox(v), side: v & 1 ? 1 : -1 },
      { tier: "near", detail: radio ? headset() : callLog(v), side: v & 1 ? -1 : 1 },
    ];
    for (const { tier, detail, side } of slots) {
      const x = side * Math.min(0.49, desk.w / 2 - detail.w / 2 - 0.045);
      if (Math.abs(x) < 0.32 || x * side < 0) continue;
      for (const z of [v & 2 ? 0.12 : 0.085, 0.015]) {
        if (place(desk, { ...detail, tier, x, z })) break;
      }
    }
  }
}
