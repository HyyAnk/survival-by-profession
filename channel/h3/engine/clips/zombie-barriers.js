// Zombie animations for doors, gaps, holes, boarded openings, wall tops, and car windows.
// Hand-keyed for the H3 rig (head 45 cm across on a short body). Same conventions as zombie-wave1b.js.
// Owner rules: the dead strain to BITE — face presses into the gap/opening (never bows away), hands reach/claw/grab;
// cartoon, never gory; no human martial moves (`z_*` prefix, family "zombie").
//
// Each clip declares `barrier: { z, y, kind }`:
//   z     barrier face distance ahead of actor root (figure metres at height 1; multiply by actor scale)
//   y     opening sill / top-edge height (null = full-height slit/boards)
//   kind  "slit" | "under" | "hole" | "low_hole" | "boards" | "over" | "window"
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { ZOMBIE_STAND as ZS } from "./zombie.js";
import { FALL_CLIPS_Z } from "./falls.js";

const D = dimsForRig(null);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;

function armTo(side, hand, pole, ref = side === "L" ? [-1.2, 0, 0.2] : [-1.2, 0, -0.2]) {
  const s = solveArm(side === "L" ? D.shL : D.shR, new THREE.Vector3(...hand), new THREE.Vector3(...pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
const L = (hand, pole = [0.8, -0.7, -0.2]) => armTo("L", hand, pole);
const R = (hand, pole = [-0.8, -0.7, -0.2]) => armTo("R", hand, pole);

const CRAWL = FALL_CLIPS_Z.find((c) => c.name === "z_crawl").base;
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };

// ===================================================================================================================
// 1. z_reach_door_slit — pressed against a vertical cracked-open door gap (one shoulder + face wedged into the slit,
//    both arms stacked vertically along the narrow gap so neither clips the door leaf).
// ===================================================================================================================
const SLIT = {
  pelvisPos: [0, 0.79, -0.02], pelvisRot: [0.18, 0.22, 0.03], lowSpineRot: [0.16, 0.2, 0], upChestRot: [0.18, 0.22, 0.04],
  headRot: [-0.52, -0.45, 0.16],
  hipL: [-0.34, 0.06, 0.1], kneeL: 0.46, ankleL: -0.12, hipR: [0.12, 0.12, -0.12], kneeR: 0.34, ankleR: -0.28,
};
const zReachDoorSlit = {
  name: "z_reach_door_slit", label: "Zombie thò tay qua khe cửa mở hé, mặt ép sát khe", kind: "pose", dur: 1.35,
  family: "zombie",
  base: { ...SLIT, ...R([-0.2, 0.28, 0.45], [-0.4, -0.9, -0.2]), ...L([-0.06, 0.06, 0.4], [0.4, -0.9, -0.2]) },
  contacts: BOTH,
  expr: [[0, "bite_open"], [0.32, "bite_snap"], [0.44, "bite_open"], [0.78, "bite_snap"], [0.9, "bite_open"]],
  hands: [[0, "reach"], [0.28, "claw"], [0.55, "reach"], [0.78, "claw"]],
  barrier: { z: 0.48, y: null, kind: "slit" },
  keys: [
    { u: 0, pose: R([-0.18, 0.32, 0.44], [-0.4, -0.9, -0.2]) },
    { u: 0.28, ease: "inOut", pose: R([-0.22, 0.18, 0.46], [-0.4, -0.9, -0.2]) },
    { u: 0.56, pose: R([-0.16, 0.26, 0.47], [-0.4, -0.9, -0.2]) },
    { u: 0.82, ease: "inOut", pose: R([-0.22, 0.34, 0.43], [-0.4, -0.9, -0.2]) },
    { u: 0.12, pose: L([-0.08, 0.02, 0.39], [0.4, -0.9, -0.2]) },
    { u: 0.48, ease: "inOut", pose: L([-0.04, 0.14, 0.42], [0.4, -0.9, -0.2]) },
    { u: 0.78, ease: "inOut", pose: L([-0.1, 0.04, 0.39], [0.4, -0.9, -0.2]) },
    { u: 0.05, pose: { pelvisPos: [0, 0.79, -0.03], upChestRot: [0.16, 0.2, 0.04], headRot: [-0.48, -0.42, 0.16] } },
    { u: 0.55, ease: "inOut", pose: { pelvisPos: [0.005, 0.785, 0.0], upChestRot: [0.22, 0.26, 0.04], headRot: [-0.58, -0.48, 0.12] } },
  ],
};

// ===================================================================================================================
// 2. z_reach_under_door — prone flat on the floor, head pressed sideways to see through a low gap under a door /
//    partially raised roller shutter, both arms stretched far ahead along the floor sweeping & clawing under the door.
// ===================================================================================================================
const UNDER_PRONE = {
  pelvisPos: [0, 0.11, 0], pelvisRot: [1.5, 0, 0], lowSpineRot: [-0.22, 0, 0], upChestRot: [-0.28, 0, 0],
  headRot: [-0.95, 0.22, 0.35],
  hipL: [-0.06, 0.18, 0.14], kneeL: 0.08, ankleL: 0.85, hipR: [-0.08, -0.2, -0.16], kneeR: 0.1, ankleR: 0.82,
  shL: [-2.54, 0, 0.2], elL: -0.14, shR: [-2.32, 0, -0.28], elR: -0.4,
  groundK: 1, shadowScale: 1.5,
};
const zReachUnderDoor = {
  name: "z_reach_under_door", label: "Zombie nằm sát sàn thò tay qua khe gầm cửa / cửa cuốn", kind: "pose", dur: 1.45,
  family: "zombie", base: UNDER_PRONE, contacts: NONE,
  expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.42, "bite_open"], [0.78, "bite_snap"], [0.9, "bite_open"]],
  hands: [[0, "reach"], [0.24, "claw"], [0.5, "reach"], [0.74, "claw"]],
  barrier: { z: 0.78, y: 0.24, kind: "under" },
  events: [{ u: 0.24, name: "scrape_R" }, { u: 0.74, name: "scrape_L" }],
  keys: [
    // right arm: stretches flat far forward under the door, sweeps inward clawing the floor, pulls back a fraction
    { u: 0, pose: { shR: [-2.52, 0, -0.28], elR: -0.14 } },
    { u: 0.24, ease: "inOut", pose: { shR: [-2.6, 0, -0.08], elR: -0.05 } },
    { u: 0.48, ease: "in", pose: { shR: [-2.22, 0, -0.22], elR: -0.6 } },
    { u: 0.78, pose: { shR: [-2.44, 0, -0.26], elR: -0.24 } },
    // left arm: sweeps out of phase so at least one arm is always reaching far through the gap
    { u: 0.06, pose: { shL: [-2.24, 0, 0.22], elL: -0.58 } },
    { u: 0.35, pose: { shL: [-2.52, 0, 0.26], elL: -0.16 } },
    { u: 0.62, ease: "inOut", pose: { shL: [-2.6, 0, 0.1], elL: -0.05 } },
    { u: 0.88, ease: "in", pose: { shL: [-2.26, 0, 0.24], elL: -0.54 } },
    // chest & head strain slightly from side to side peering under the door edge
    { u: 0.2, pose: { upChestRot: [-0.3, 0.08, 0], headRot: [-0.98, 0.16, 0.38], pelvisPos: [0, 0.11, 0.03] } },
    { u: 0.7, pose: { upChestRot: [-0.3, -0.08, 0], headRot: [-0.98, 0.26, 0.32], pelvisPos: [0, 0.11, 0.01] } },
  ],
};

// ===================================================================================================================
// 3. z_reach_under_grab — oneshot lunge from prone under-door posture: shoots both hands deep under the door gap to
//    snatch an ankle and yank back toward the gap.
// ===================================================================================================================
const zReachUnderGrab = {
  name: "z_reach_under_grab", label: "Zombie nằm thò tay qua khe gầm cửa chộp kéo cổ chân", kind: "oneshot", dur: 1.25,
  family: "zombie", base: UNDER_PRONE, contacts: NONE,
  strike: { u: 0.28, limb: "handR", both: true }, range: 1.15, level: "floor",
  root: [{ u: 0.08, z: 0 }, { u: 0.28, z: 0.08, ease: "out" }, { u: 0.56, z: 0.02, ease: "inOut" }, { u: 1, z: 0.02 }],
  events: [{ u: 0.28, name: "grab" }],
  expr: [[0, "bite_open"], [0.26, "bite_snap"], [0.38, "bite_open"], [0.68, "bite_snap"], [0.8, "bite_open"]],
  hands: [[0, "claw"], [0.12, "reach"], [0.28, "claw"], [0.62, "reach"], [0.7, "claw"]],
  barrier: { z: 0.78, y: 0.24, kind: "under" },
  keys: [
    { u: 0, pose: { ...UNDER_PRONE } },
    { u: 0.14, ease: "out", pose: { shR: [-2.18, 0, -0.24], elR: -0.72, shL: [-2.18, 0, 0.24], elL: -0.72, upChestRot: [-0.32, 0, 0], pelvisPos: [0, 0.11, -0.02] } },
    { u: 0.28, ease: "in", pose: { shR: [-2.62, 0, -0.14], elR: -0.04, shL: [-2.62, 0, 0.14], elL: -0.04, upChestRot: [-0.24, 0, 0], headRot: [-1.0, 0.18, 0.35], pelvisPos: [0, 0.11, 0.05] } },
    { u: 0.54, ease: "inOut", pose: { shR: [-2.0, 0, -0.18], elR: -1.1, shL: [-2.0, 0, 0.18], elL: -1.1, upChestRot: [-0.34, 0, 0], pelvisPos: [0, 0.11, 0.0] } },
    { u: 0.72, ease: "inOut", pose: { shR: [-2.46, 0, -0.2], elR: -0.26, shL: [-2.2, 0, 0.22], elL: -0.78, upChestRot: [-0.3, 0.08, 0] } },
    { u: 1, pose: { ...UNDER_PRONE } },
  ],
};

// ===================================================================================================================
// 4. z_reach_wall_hole — crouched slightly at a chest/shoulder-height jagged wall breach, head shoved into the opening,
//    right arm thrust deep through clawing, left hand gripping the lower rim of the hole.
// ===================================================================================================================
const WALL_HOLE = {
  pelvisPos: [0, 0.76, -0.04], pelvisRot: [0.22, 0.08, 0.02], lowSpineRot: [0.18, 0.08, 0], upChestRot: [0.2, 0.1, 0],
  headRot: [-0.55, -0.18, 0.1],
  hipL: [-0.45, 0, 0.12], kneeL: 0.62, ankleL: -0.18, hipR: [0.08, 0.08, -0.12], kneeR: 0.42, ankleR: -0.32,
};
const zReachWallHole = {
  name: "z_reach_wall_hole", label: "Zombie thò đầu và tay qua lỗ thủng trên tường", kind: "pose", dur: 1.35,
  family: "zombie",
  base: { ...WALL_HOLE, ...R([-0.24, 0.26, 0.45], [-0.9, -0.5, -0.2]), ...L([0.22, 0.06, 0.36], [0.8, -0.8, -0.2]) },
  contacts: BOTH,
  expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.42, "bite_open"], [0.76, "bite_snap"], [0.88, "bite_open"]],
  hands: [[0, "reach"], [0.28, "claw"], [0.58, "reach"], [0.8, "claw"]],
  barrier: { z: 0.56, y: 1.15, kind: "hole" },
  keys: [
    { u: 0, pose: R([-0.22, 0.34, 0.44], [-0.9, -0.5, -0.2]) },
    { u: 0.28, ease: "inOut", pose: R([-0.34, 0.16, 0.46], [-0.9, -0.6, -0.2]) },
    { u: 0.56, pose: R([-0.16, 0.26, 0.48], [-0.9, -0.5, -0.2]) },
    { u: 0.82, ease: "inOut", pose: R([-0.3, 0.36, 0.42], [-0.9, -0.4, -0.2]) },
    // left hand stays gripping/clawing the lower rim of the hole, pulling the torso in
    { u: 0.15, pose: L([0.22, 0.05, 0.36], [0.8, -0.8, -0.2]) },
    { u: 0.56, ease: "inOut", pose: L([0.22, 0.04, 0.3], [0.8, -0.8, -0.2]) },
    { u: 0.85, pose: L([0.22, 0.06, 0.36], [0.8, -0.8, -0.2]) },
    { u: 0.05, pose: { pelvisPos: [0, 0.76, -0.05], upChestRot: [0.18, 0.08, 0], headRot: [-0.5, -0.16, 0.12] } },
    { u: 0.56, ease: "inOut", pose: { pelvisPos: [0, 0.745, -0.01], upChestRot: [0.26, 0.14, 0], headRot: [-0.62, -0.22, 0.08] } },
  ],
};

// ===================================================================================================================
// 5. z_reach_low_hole — kneeling/crouching low before a low wall breach, cellar vent, or broken bottom panel,
//    both arms reaching forward horizontally through the low opening.
// ===================================================================================================================
const LOW_HOLE = {
  pelvisPos: [0, 0.31, -0.05], pelvisRot: [0.56, 0, 0.02], lowSpineRot: [0.24, 0, 0], upChestRot: [0.2, 0, 0],
  headRot: [-0.82, 0, 0.08],
  hipL: [-1.45, -0.06, 0.18], kneeL: 2.25, ankleL: 1.55, hipR: [-1.4, 0.06, -0.18], kneeR: 2.2, ankleR: 1.55,
  shL: [-2.2, 0, 0.2], elL: -0.35, shR: [-2.42, 0, -0.2], elR: -0.16,
  groundK: 1,
};
const zReachLowHole = {
  name: "z_reach_low_hole", label: "Zombie quỳ khom thò tay qua lỗ thấp", kind: "pose", dur: 1.4,
  family: "zombie", base: LOW_HOLE, contacts: NONE,
  expr: [[0, "bite_open"], [0.34, "bite_snap"], [0.46, "bite_open"], [0.82, "bite_snap"], [0.92, "bite_open"]],
  hands: [[0, "reach"], [0.3, "claw"], [0.55, "reach"], [0.8, "claw"]],
  barrier: { z: 0.68, y: 0.55, kind: "low_hole" },
  keys: [
    { u: 0, pose: { shR: [-2.42, 0, -0.2], elR: -0.16 } },
    { u: 0.32, ease: "inOut", pose: { shR: [-2.12, 0, -0.22], elR: -0.58 } },
    { u: 0.64, ease: "inOut", pose: { shR: [-2.46, 0, -0.16], elR: -0.14 } },
    { u: 0.14, pose: { shL: [-2.12, 0, 0.22], elL: -0.56 } },
    { u: 0.5, ease: "inOut", pose: { shL: [-2.44, 0, 0.18], elL: -0.15 } },
    { u: 0.82, ease: "inOut", pose: { shL: [-2.14, 0, 0.22], elL: -0.54 } },
    { u: 0.08, pose: { upChestRot: [0.18, 0.06, 0], headRot: [-0.78, -0.08, 0.1] } },
    { u: 0.54, ease: "inOut", pose: { upChestRot: [0.24, -0.06, 0], headRot: [-0.88, 0.08, 0.06] } },
  ],
};

// ===================================================================================================================
// 6. z_reach_boards — pressed to a boarded-up window/doorway, face peering between horizontal planks, right arm
//    reaching through an UPPER plank gap and left arm reaching through a LOWER plank gap out of phase.
// ===================================================================================================================
const BOARDS = {
  pelvisPos: [0, 0.8, -0.03], pelvisRot: [0.14, 0, 0.02], lowSpineRot: [0.14, 0, 0], upChestRot: [0.14, 0, 0],
  headRot: [-0.38, 0, 0.06],
  hipL: [-0.32, 0, 0.1], kneeL: 0.44, ankleL: -0.12, hipR: [0.1, 0.08, -0.1], kneeR: 0.32, ankleR: -0.26,
};
const zReachBoards = {
  name: "z_reach_boards", label: "Zombie thò tay qua khe các tấm ván đóng cửa", kind: "pose", dur: 1.4,
  family: "zombie",
  base: { ...BOARDS, ...R([-0.24, 0.34, 0.44], [-0.9, -0.5, -0.2]), ...L([0.22, 0.04, 0.41], [0.9, -0.8, -0.2]) },
  contacts: BOTH,
  expr: [[0, "bite_open"], [0.28, "bite_snap"], [0.4, "bite_open"], [0.76, "bite_snap"], [0.88, "bite_open"]],
  hands: [[0, "reach"], [0.26, "claw"], [0.55, "reach"], [0.78, "claw"]],
  barrier: { z: 0.58, y: null, kind: "boards" },
  keys: [
    // right arm through upper horizontal slot: sweeps side-to-side along the slot
    { u: 0, pose: R([-0.16, 0.36, 0.44], [-0.9, -0.4, -0.2]) },
    { u: 0.3, ease: "inOut", pose: R([-0.34, 0.32, 0.43], [-0.9, -0.5, -0.2]) },
    { u: 0.62, ease: "inOut", pose: R([-0.14, 0.34, 0.46], [-0.9, -0.4, -0.2]) },
    // left arm through lower horizontal slot: sweeps side-to-side out of phase
    { u: 0.14, pose: L([0.32, 0.04, 0.4], [0.9, -0.8, -0.2]) },
    { u: 0.48, ease: "inOut", pose: L([0.1, 0.05, 0.42], [0.9, -0.8, -0.2]) },
    { u: 0.8, ease: "inOut", pose: L([0.3, 0.03, 0.4], [0.9, -0.8, -0.2]) },
    { u: 0.05, pose: { headRot: [-0.36, 0.1, 0.08], upChestRot: [0.12, -0.06, 0] } },
    { u: 0.55, ease: "inOut", pose: { headRot: [-0.42, -0.1, 0.04], upChestRot: [0.18, 0.06, 0] } },
  ],
};

// ===================================================================================================================
// 7. z_reach_over_top — stretching tall up onto the toes at a shoulder/neck-high wall or fence, head craned up behind
//    the raised arms so the arms stay clear of the 45 cm head while reaching up and over the top edge.
// ===================================================================================================================
const OVER_TOP = {
  pelvisPos: [0, 0.87, -0.02], pelvisRot: [0.06, 0, 0.02], lowSpineRot: [-0.04, 0, 0], upChestRot: [0.02, 0, 0],
  headRot: [-0.36, 0, 0.05],
  hipL: [-0.14, 0, 0.08], kneeL: 0.2, ankleL: 0.14, hipR: [0.04, 0.04, -0.08], kneeR: 0.18, ankleR: 0.12,
  shL: [-2.38, 0.12, 0.34], elL: -0.35, shR: [-2.12, -0.12, -0.34], elR: -0.55,
};
const zReachOverTop = {
  name: "z_reach_over_top", label: "Zombie rướn cao vươn tay qua đỉnh tường / hàng rào", kind: "pose", dur: 1.5,
  family: "zombie", base: OVER_TOP, contacts: BOTH,
  expr: [[0, "bite_open"], [0.35, "bite_snap"], [0.48, "bite_open"], [0.8, "bite_snap"], [0.92, "bite_open"]],
  hands: [[0, "reach"], [0.3, "claw"], [0.55, "reach"], [0.82, "claw"]],
  barrier: { z: 0.42, y: 1.35, kind: "over" },
  keys: [
    // right arm reaches up and forward over the wall top, then claws downward
    { u: 0, pose: { shR: [-2.42, -0.12, -0.32], elR: -0.22 } },
    { u: 0.34, ease: "inOut", pose: { shR: [-1.85, -0.12, -0.34], elR: -0.68 } },
    { u: 0.72, ease: "inOut", pose: { shR: [-2.38, -0.12, -0.32], elR: -0.26 } },
    // left arm out of phase
    { u: 0.15, pose: { shL: [-1.88, 0.12, 0.34], elL: -0.64 } },
    { u: 0.52, ease: "inOut", pose: { shL: [-2.42, 0.12, 0.32], elL: -0.22 } },
    { u: 0.86, ease: "inOut", pose: { shL: [-1.92, 0.12, 0.34], elL: -0.6 } },
    // surge upward onto toes and lean over
    { u: 0.05, pose: { pelvisPos: [0, 0.85, -0.03], upChestRot: [0.0, 0, 0], headRot: [-0.34, 0.06, 0.06] } },
    { u: 0.45, ease: "inOut", pose: { pelvisPos: [0, 0.89, 0.01], upChestRot: [0.06, 0, 0], headRot: [-0.42, -0.06, 0.04] } },
    { u: 0.85, ease: "inOut", pose: { pelvisPos: [0, 0.86, -0.02], upChestRot: [0.02, 0, 0], headRot: [-0.36, 0.04, 0.06] } },
  ],
};

// ===================================================================================================================
// 8. z_glass_slap — pressing against an intact car window (roadmap row 48), slapping palms/forearms alternately against
//    the glass and slamming the face up to the pane.
// ===================================================================================================================
const GLASS_SLAP = {
  pelvisPos: [0, 0.8, -0.04], pelvisRot: [0.08, 0, 0.02], lowSpineRot: [0.08, 0, 0], upChestRot: [0.1, 0, 0],
  headRot: [-0.22, 0, 0.06],
  hipL: [-0.34, 0, 0.1], kneeL: 0.46, ankleL: -0.12, hipR: [0.12, 0.08, -0.1], kneeR: 0.34, ankleR: -0.28,
};
const SLAP_HIT_R = R([-0.24, 0.28, 0.48], [-0.7, -0.8, -0.1]);
const SLAP_BACK_R = R([-0.28, 0.24, 0.24], [-0.8, -0.7, -0.2]);
const SLAP_HIT_L = L([0.24, 0.28, 0.48], [0.7, -0.8, -0.1]);
const SLAP_BACK_L = L([0.28, 0.24, 0.24], [0.8, -0.7, -0.2]);
const zGlassSlap = {
  name: "z_glass_slap", label: "Zombie đập cửa kính xe, áp mặt vào kính", kind: "pose", dur: 1.05,
  family: "zombie", base: { ...GLASS_SLAP, ...SLAP_BACK_R, ...SLAP_HIT_L }, contacts: BOTH,
  expr: [[0, "bite_open"], [0.22, "bite_snap"], [0.4, "bite_open"], [0.72, "bite_snap"], [0.88, "bite_open"]],
  hands: "flat",
  barrier: { z: 0.58, y: 1.02, kind: "window" },
  events: [{ u: 0.22, name: "glass_slap_R" }, { u: 0.72, name: "glass_slap_L" }],
  keys: [
    { u: 0, pose: { ...SLAP_BACK_R } },
    { u: 0.22, ease: "in", pose: { ...SLAP_HIT_R } },
    { u: 0.36, pose: { ...SLAP_HIT_R } },
    { u: 0.65, pose: { ...SLAP_BACK_R } },
    { u: 0.15, pose: { ...SLAP_HIT_L } },
    { u: 0.48, pose: { ...SLAP_BACK_L } },
    { u: 0.72, ease: "in", pose: { ...SLAP_HIT_L } },
    { u: 0.86, pose: { ...SLAP_HIT_L } },
    { u: 0.04, pose: { pelvisPos: [0, 0.8, -0.04], upChestRot: [0.06, 0.05, 0], headRot: [-0.18, 0.06, 0.08] } },
    { u: 0.22, ease: "in", pose: { pelvisPos: [0, 0.795, 0.01], upChestRot: [0.16, -0.06, 0], headRot: [-0.3, -0.06, 0.04] } },
    { u: 0.52, pose: { pelvisPos: [0, 0.8, -0.04], upChestRot: [0.06, -0.05, 0], headRot: [-0.18, -0.06, 0.08] } },
    { u: 0.72, ease: "in", pose: { pelvisPos: [0, 0.795, 0.01], upChestRot: [0.16, 0.06, 0], headRot: [-0.3, 0.06, 0.04] } },
  ],
};

// ===================================================================================================================
// 9. z_reach_in_window — leaning head and shoulders through a shattered car side window (roadmap row 48), right arm
//    reaching deep across into the cabin, left hand gripping the window sill.
// ===================================================================================================================
const WIN_REACH = {
  pelvisPos: [0, 0.78, -0.04], pelvisRot: [0.28, 0.1, 0.02], lowSpineRot: [0.22, 0.1, 0], upChestRot: [0.24, 0.12, 0],
  headRot: [-0.62, -0.2, 0.1],
  hipL: [-0.42, 0, 0.1], kneeL: 0.56, ankleL: -0.14, hipR: [0.1, 0.08, -0.12], kneeR: 0.38, ankleR: -0.28,
};
const zReachInWindow = {
  name: "z_reach_in_window", label: "Zombie thò tay qua cửa kính xe vồ người bên trong", kind: "pose", dur: 1.3,
  family: "zombie",
  base: { ...WIN_REACH, ...R([-0.34, 0.26, 0.43], [-0.9, -0.5, -0.2]), ...L([0.2, -0.02, 0.34], [0.8, -0.8, -0.2]) },
  contacts: BOTH,
  expr: [[0, "bite_open"], [0.28, "bite_snap"], [0.4, "bite_open"], [0.76, "bite_snap"], [0.88, "bite_open"]],
  hands: [[0, "reach"], [0.24, "claw"], [0.52, "reach"], [0.76, "claw"]],
  barrier: { z: 0.44, y: 1.02, kind: "window" },
  keys: [
    { u: 0, pose: R([-0.26, 0.3, 0.45], [-0.9, -0.5, -0.2]) },
    { u: 0.26, ease: "inOut", pose: R([-0.4, 0.18, 0.4], [-0.9, -0.6, -0.2]) },
    { u: 0.54, pose: R([-0.22, 0.28, 0.46], [-0.9, -0.5, -0.2]) },
    { u: 0.8, ease: "inOut", pose: R([-0.38, 0.32, 0.4], [-0.9, -0.4, -0.2]) },
    // left hand holds the sill while leaning deeper in
    { u: 0.12, pose: L([0.2, -0.02, 0.34], [0.8, -0.8, -0.2]) },
    { u: 0.54, ease: "inOut", pose: L([0.2, -0.04, 0.28], [0.8, -0.8, -0.2]) },
    { u: 0.06, pose: { pelvisPos: [0, 0.78, -0.05], upChestRot: [0.22, 0.1, 0], headRot: [-0.58, -0.18, 0.12] } },
    { u: 0.54, ease: "inOut", pose: { pelvisPos: [0, 0.77, -0.01], upChestRot: [0.3, 0.16, 0], headRot: [-0.68, -0.24, 0.08] } },
  ],
};

// ===================================================================================================================
// 10. z_reach_recoil & z_reach_recoil_low — struck/shoved/slammed while reaching through a barrier: jerks the reaching
//     arm(s) back to the chest and reels off the opening, then snaps forward again.
// ===================================================================================================================
const zReachRecoil = {
  name: "z_reach_recoil", label: "Zombie bị đánh / kẹp tay khi thò qua khe → giật rụt tay lại", kind: "oneshot", dur: 0.75,
  family: "zombie", recoil: true, base: ZS,
  root: [{ u: 0, z: 0 }, { u: 0.22, z: -0.18, ease: "out" }, { u: 0.7, z: -0.14 }, { u: 1, z: 0, ease: "inOut" }],
  contacts: { L: [[0, 0.14], [0.55, 1]], R: [[0, 0.14], [0.55, 1]] },
  events: [{ u: 0.06, name: "hit" }],
  expr: [[0, "bite_open"], [0.12, "dead_snarl"], [0.72, "bite_open"]],
  hands: [[0, "claw"], [0.12, "spread"], [0.75, "claw"]],
  keys: [
    { u: 0, pose: { ...WALL_HOLE, ...R([-0.24, 0.26, 0.44]), ...L([0.22, 0.08, 0.38]) } },
    { u: 0.18, ease: "out", pose: {
      pelvisPos: [0, 0.81, -0.04], pelvisRot: [-0.06, 0.1, 0.02], lowSpineRot: [-0.14, 0.1, 0], upChestRot: [-0.2, 0.12, 0],
      headRot: [0.22, 0.18, 0.12],
      ...R([-0.26, 0.18, 0.14], [-0.9, -0.5, -0.2]), ...L([0.24, 0.12, 0.16], [0.9, -0.5, -0.2]),
    } },
    { u: 0.55, ease: "inOut", pose: {
      pelvisPos: [0, 0.81, -0.02], pelvisRot: [0.04, 0.05, 0.02], lowSpineRot: [0.06, 0.04, 0], upChestRot: [0.08, 0.05, 0],
      headRot: [-0.1, 0.08, 0.12],
      ...R([-0.24, 0.22, 0.26], [-0.9, -0.6, -0.2]), ...L([0.22, 0.12, 0.24], [0.9, -0.6, -0.2]),
    } },
    { u: 1, pose: { ...ZS } },
  ],
};

const zReachRecoilLow = {
  name: "z_reach_recoil_low", label: "Zombie nằm khe gầm cửa bị giẫm / đánh tay → giật rụt về", kind: "oneshot", dur: 0.78,
  family: "zombie", recoil: true, base: UNDER_PRONE, contacts: NONE,
  root: [{ u: 0, z: 0 }, { u: 0.24, z: -0.14, ease: "out" }, { u: 0.75, z: -0.1 }, { u: 1, z: 0, ease: "inOut" }],
  events: [{ u: 0.06, name: "hit" }],
  expr: [[0, "bite_open"], [0.15, "dead_snarl"], [0.75, "bite_open"]],
  hands: [[0, "claw"], [0.15, "spread"], [0.78, "claw"]],
  keys: [
    { u: 0, pose: { ...UNDER_PRONE } },
    { u: 0.22, ease: "out", pose: {
      shR: [-1.85, 0, -0.32], elR: -1.35, shL: [-1.85, 0, 0.32], elL: -1.35,
      upChestRot: [-0.36, 0, 0], headRot: [-0.72, 0.28, 0.38], pelvisPos: [0, 0.12, -0.03],
    } },
    { u: 0.6, ease: "inOut", pose: {
      shR: [-2.25, 0, -0.32], elR: -0.8, shL: [-2.25, 0, 0.3], elL: -0.8,
      upChestRot: [-0.32, 0, 0], headRot: [-0.78, 0.24, 0.35], pelvisPos: [0, 0.11, -0.01],
    } },
    { u: 1, pose: { ...UNDER_PRONE } },
  ],
};

export const ZOMBIE_BARRIER_CLIPS = [
  zReachDoorSlit,
  zReachUnderDoor,
  zReachUnderGrab,
  zReachWallHole,
  zReachLowHole,
  zReachBoards,
  zReachOverTop,
  zGlassSlap,
  zReachInWindow,
  zReachRecoil,
  zReachRecoilLow,
];
