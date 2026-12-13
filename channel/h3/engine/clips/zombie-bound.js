// Reactions only. The lunge and claw beats never create a combat hit or move the anchor.
import { behind, behindArms, front } from "./captive.js";
import { armTo, boundArms, cuffKey, SURVIVAL_PAIR_CLIPS } from "./survival-pair.js";
import { ZOMBIE_CLIPS } from "./zombie.js";

const shamble = ZOMBIE_CLIPS.find(c => c.name === "z_shamble");
const rail = SURVIVAL_PAIR_CLIPS.find(c => c.name === "cuff_to_rail");
const feet = { L: [[0, 1]], R: [[0, 1]] };
const key = (u, pose) => ({ u, pose, ease: "inOut" });
const snap = [[0, "dead_snarl"], [0.24, "bite_open"], [0.52, "bite_snap"],
  [0.6, "bite_open"], [0.7, "bite_snap"], [0.85, "dead_snarl"]];

// Shoulders turn together with the chest. Never drive just one of two bound wrists.
function pair(rear) {
  const arms = rear ? behindArms : boundArms;
  const prefix = rear ? "z_bound_back_" : "z_bound_";
  const where = rear ? "sau lưng" : "phía trước";
  const bend = (lean, turn, tilt, lift = 0, reach = 0) => ({
    lowSpineRot: [0.09 + lean * 0.44, turn * 0.42, -0.03],
    upChestRot: [0.13 + lean * 0.56, turn, -turn * 0.19],
    headRot: [-0.1 - lean * 0.56, -turn * 0.52, tilt],
    ...arms(turn * 0.056, lift, rear ? -lift * 0.26 : reach),
  });
  const base = { ...(rear ? behind : front), ...bend(0, 0, 0.17) };
  const pose = { kind: "pose", stand: true, base, contacts: feet, hands: "claw", expr: "dead_snarl" };
  const idle = {
    ...pose, name: prefix + "stand", label: "Zombie lắc lư, tay bị giữ " + where, dur: 3.1,
    keys: [key(0, base), key(0.24, bend(0.11, -0.09, 0.24, 0.02)),
      key(0.43, bend(-0.04, 0.08, -0.1, 0.04)), key(0.52, bend(0.04, 0.12, 0.06)),
      key(0.82, bend(0.16, 0.035, 0.32, -0.014))],
  };
  const fight = {
    ...pose, kind: "oneshot", then: idle.name, previewFrom: idle.name, name: prefix + "struggle", label: "Zombie giật người, tay bị giữ " + where, dur: 1.95,
    expr: [[0, "dead_snarl"], [0.18, "bite_open"], [0.36, "dead_snarl"], [0.58, "bite_open"], [0.79, "dead_snarl"]],
    events: [{ u: 0.22, name: "restraint_tug" }, { u: 0.62, name: "restraint_tug" }],
    keys: [key(0, base), key(0.12, bend(0.16, -0.12, 0.34, 0.02)),
      key(0.22, bend(-0.19, 0.31, -0.22, 0.15, 0.08)), key(0.32, bend(0.1, 0.19, -0.32, 0.07)),
      key(0.45, bend(0.23, 0.08, 0.32)), key(0.62, bend(-0.12, -0.35, 0.23, 0.135, 0.09)),
      key(0.71, bend(0.21, -0.2, -0.12, 0.052)), key(0.86, bend(0.07, 0.04, 0.23)), key(1, base)],
  };
  const bite = {
    ...pose, name: prefix + "bite", label: "Zombie chồm cắn, tay bị giữ " + where, kind: "oneshot",
    dur: 1.55, then: idle.name, previewFrom: idle.name, expr: snap, events: [{ u: 0.52, name: "bound_snap" }, { u: 0.7, name: "bound_snap" }],
    keys: [key(0, base), key(0.25, bend(-0.18, -0.14, 0.24, 0.025)),
      key(0.46, bend(0.48, 0.04, -0.16, 0.11, 0.09)), key(0.52, bend(0.57, 0.09, -0.23, 0.12, 0.12)),
      key(0.61, bend(0.34, 0, -0.07, 0.06, 0.08)), key(0.7, bend(0.5, -0.1, 0.09, 0.1, 0.1)),
      key(0.88, bend(0.08, -0.05, 0.29)), key(1, base)],
  };
  const walk = {
    ...shamble, name: prefix + "walk", label: "Zombie lê bước, tay bị giữ " + where, hands: "claw",
    keys: shamble.keys.map(k => ({ ...k, pose: { ...k.pose, ...arms(0, 0.017 * Math.cos(2 * Math.PI * k.u)) } })),
  };
  return [idle, fight, bite, walk];
}

const forward = pair(false);
const frontClaw = {
  ...forward[0], kind: "oneshot", then: forward[0].name, previewFrom: forward[0].name, name: "z_bound_claw", label: "Zombie quờ cả hai tay bị trói", dur: 1.7,
  events: [{ u: 0.44, name: "bound_swipe" }],
  keys: [key(0, { ...boundArms(), upChestRot: [0.13, 0, 0], headRot: [-0.1, 0, 0.17] }),
    key(0.19, { ...boundArms(0.04, 0.09), upChestRot: [0.03, 0.2, -0.06] }),
    key(0.39, { ...boundArms(0.035, 0.26, 0.185), upChestRot: [0.25, 0.09, -0.06], headRot: [-0.22, 0, -0.1] }),
    key(0.53, { ...boundArms(-0.04, 0.18, 0.2), upChestRot: [0.34, -0.17, 0.04] }),
    key(0.71, { ...boundArms(-0.015, 0.03, 0.12), upChestRot: [0.21, -0.14, 0.07] }), key(1, forward[0].base)],
};

// The right hand stays at the original rail point. Only the left arm can sweep.
function tethered(bite) {
  const pull = (u, k, x, y, z, tilt) => key(u, {
    ...cuffKey(0.022 * k, 0.033 * k, k, 0, (bite ? 0.44 : 0.12) * k),
    headRot: [-0.12 - (bite ? 0.19 : 0.06) * k, -x * 0.45, tilt],
    ...armTo("L", [x, y, z], [0.8, -0.65, -0.28]),
  });
  return {
    ...rail, kind: "oneshot", then: rail.name, previewFrom: rail.name, name: bite ? "z_rail_bite" : "z_rail_claw", dur: bite ? 1.55 : 1.8,
    label: bite ? "Zombie chồm cắn khi bị còng vào lan can" : "Zombie cào bằng tay tự do",
    expr: bite ? snap : "dead_snarl", hands: { R: "claw", L: "reach" },
    events: [{ u: 0.52, name: bite ? "bound_snap" : "bound_swipe" }],
    keys: [pull(0, 0, 0.18, -0.14, 0.16, 0.16), pull(0.27, 0.2, 0.36, 0.12, 0.28, 0.29),
      pull(0.43, 0.9, 0.24, 0.18, 0.45, -0.1), pull(0.52, 1, 0.09, 0.1, 0.47, -0.16),
      pull(0.69, 0.7, 0.045, -0.06, 0.31, 0.07), pull(0.84, 0.25, 0.14, -0.18, 0.21, 0.24),
      pull(1, 0, 0.18, -0.14, 0.16, 0.16)],
  };
}

export const ZOMBIE_BOUND_CLIPS = [...forward, ...pair(true), frontClaw, tethered(false), tethered(true)];
