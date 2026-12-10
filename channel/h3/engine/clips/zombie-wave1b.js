// Wave 1 (rest) of the H3 move list, the dead: at a barrier, on a body, low on the floor, the wall slump.
// Hand-keyed for this rig (a head 45 cm across on a short body). Roadmap rows 15, 16, 17 + the wall slump + the
// roll onto the front after a leg hit that ends on the back. Same conventions as zombie.js / falls.js.
// Owner rules: the dead are there to BITE — the face strains at the prey (for one that lies: down to it), hands grab
// and cling, never a lunge that bows the head away; no human martial moves (claws, grabs, pounding only); cartoon.
//
// A barrier is NOT a collider: the stage puts the body against it. Each barrier clip says where its barrier stands:
// `barrier: { z, y }` = the face of the barrier in the actor's frame (figure metres at height 1: multiply by the
// actor's scale), y = the height of a top edge it reaches over (null = a full-height door / mesh / bars).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, dimsForRig } from "../motion-ik.js";
import { ZOMBIE_STAND as ZS, ZOMBIE_FALLS } from "./zombie.js";
import { FALL_CLIPS_Z } from "./falls.js";

const D = dimsForRig(null);
const _e = new THREE.Euler();
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
// the wrist at `hand` in CHEST space (x = its left, y up, z forward; shoulders at (±0.15, 0.22, 0), the head's centre at
// (0, 0.5, 0), radius ≈ 0.2), the elbow toward `pole` -> { shX, elX } (as acting.js armTo: the Euler triplet nearest `ref`)
function armTo(side, hand, pole, ref = side === "L" ? [-1.2, 0, 0.2] : [-1.2, 0, -0.2]) {
  const s = solveArm(side === "L" ? D.shL : D.shR, new THREE.Vector3(...hand), new THREE.Vector3(...pole), D.arm1, D.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
const L = (hand, pole = [1, -0.6, -0.2]) => armTo("L", hand, pole);
const R = (hand, pole = [-1, -0.6, -0.2]) => armTo("R", hand, pole);

const SUPINE = ZOMBIE_FALLS.back.keys[ZOMBIE_FALLS.back.keys.length - 1].pose;
const CRAWL = FALL_CLIPS_Z.find((c) => c.name === "z_crawl").base;
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const NONE = { L: [], R: [] };

// ===================================================================================================================
// Row 15 — at a barrier
// ===================================================================================================================
// --- z_bang: pounding a door with the fists and forearms, one arm after the other, the head shoved at the gap.
// Square to the door, the left foot a little forward; each blow drives the chest and the face in after it.
const BANG = {
  pelvisPos: [0, 0.8, -0.04], pelvisRot: [0.04, 0, 0.02], lowSpineRot: [0.05, 0, -0.02], upChestRot: [0.06, 0, 0], headRot: [-0.12, 0, 0.06],
  hipL: [-0.38, 0, 0.1], kneeL: 0.5, ankleL: -0.12, hipR: [0.12, 0.08, -0.1], kneeR: 0.36, ankleR: -0.3,
};
const BANG_UP_L = { shL: [-2.55, 0, 0.5], elL: -0.7 }, BANG_HIT_L = L([0.28, 0.27, 0.51], [0.4, -1, 0]), BANG_REST_L = L([0.28, 0.31, 0.48], [0.4, -1, 0]);
const BANG_UP_R = { shR: [-2.55, 0, -0.5], elR: -0.7 }, BANG_HIT_R = R([-0.28, 0.27, 0.51], [-0.4, -1, 0]), BANG_REST_R = R([-0.28, 0.31, 0.48], [-0.4, -1, 0]);
const zBang = {
  name: "z_bang", label: "Zombie đập cửa (nắm tay, cẳng tay; đầu dí vào khe)", kind: "pose", dur: 1.1, base: { ...BANG, ...BANG_UP_R, ...BANG_REST_L },
  contacts: BOTH, expr: [[0, "bite_open"], [0.2, "bite_snap"], [0.4, "bite_open"], [0.7, "bite_snap"], [0.9, "bite_open"]], hands: "claw",
  barrier: { z: 0.65, y: null },
  events: [{ u: 0.2, name: "bang_R" }, { u: 0.7, name: "bang_L" }],
  keys: [
    // right arm: up (u 0) -> down onto the door (0.2) -> rests there -> up again
    { u: 0, pose: { ...BANG_UP_R } },
    { u: 0.2, ease: "in", pose: { ...BANG_HIT_R } },
    { u: 0.34, pose: { ...BANG_REST_R } },
    { u: 0.62, pose: { shR: [-1.9, 0.1, -0.55], elR: -1.1 } },
    // left arm: half a cycle later
    { u: 0.12, pose: { shL: [-1.9, -0.1, 0.55], elL: -1.1 } },
    { u: 0.5, pose: { ...BANG_UP_L } },
    { u: 0.7, ease: "in", pose: { ...BANG_HIT_L } },
    { u: 0.84, pose: { ...BANG_REST_L } },
    // the body: driven in on each blow, the head shoved at the gap (the face stays level — it never bows)
    { u: 0.02, pose: { pelvisPos: [0.0, 0.8, -0.04], upChestRot: [0.04, 0.04, 0], headRot: [-0.1, 0.05, 0.08] } },
    { u: 0.22, ease: "in", pose: { pelvisPos: [-0.012, 0.795, 0.03], upChestRot: [0.12, -0.05, 0], headRot: [-0.2, -0.06, 0.02] } },
    { u: 0.52, pose: { pelvisPos: [0.0, 0.8, -0.04], upChestRot: [0.04, -0.04, 0], headRot: [-0.1, -0.05, 0.1] } },
    { u: 0.72, ease: "in", pose: { pelvisPos: [0.012, 0.795, 0.03], upChestRot: [0.12, 0.05, 0], headRot: [-0.2, 0.06, 0.12] } },
  ],
};

// --- z_strain: pressed against a fence / a barricade, the weight leaned in from the back leg, both hands clamped on
// the top rail, the face strained over it at the prey; the whole body heaves in on the rail and sags back.
const STRAIN = {
  pelvisPos: [0, 0.76, -0.06], pelvisRot: [0.28, 0, 0.02], lowSpineRot: [0.12, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.5, 0, 0.05],
  hipL: [-0.6, 0, 0.1], kneeL: 0.78, ankleL: -0.1, hipR: [0.16, 0.06, -0.1], kneeR: 0.34, ankleR: -0.2,
};
// the hands on the rail (chest space; the pull: the chest has come ~3 cm closer, so the same rail spot is nearer)
const STRAIN_GRIP = { ...L([0.17, 0.07, 0.19], [1, -0.3, -0.4]), ...R([-0.17, 0.07, 0.19], [-1, -0.3, -0.4]) };
const STRAIN_PULL = { ...L([0.17, 0.06, 0.15], [1, -0.3, -0.4]), ...R([-0.17, 0.06, 0.15], [-1, -0.3, -0.4]) };
const zStrain = {
  name: "z_strain", label: "Zombie ép vào hàng rào, dồn sức, tay vươn qua", kind: "pose", dur: 1.6, base: { ...STRAIN, ...STRAIN_GRIP },
  contacts: BOTH, expr: [[0, "bite_open"], [0.4, "bite_snap"], [0.52, "bite_open"]], hands: "claw",
  barrier: { z: 0.21, y: 0.89 },
  keys: [
    // both hands clamp the top rail about shoulder width apart, the elbows out; the strain pulse: the body heaves in over
    // the rail (u 0.4) pulling on it (the elbows bend, the hands stay), then sags back (u 0.9); the face strains over it
    { u: 0, pose: { pelvisPos: [0, 0.765, -0.07], pelvisRot: [0.26, 0.02, 0.02], lowSpineRot: [0.1, 0.03, 0], headRot: [-0.48, 0.06, 0.05], ...STRAIN_GRIP } },
    { u: 0.4, ease: "inOut", pose: { pelvisPos: [0.01, 0.75, -0.03], pelvisRot: [0.32, -0.02, 0.02], lowSpineRot: [0.16, -0.03, 0], headRot: [-0.6, -0.05, 0.08], kneeR: 0.26, ...STRAIN_PULL } },
    { u: 0.9, ease: "inOut", pose: { pelvisPos: [-0.005, 0.77, -0.075], pelvisRot: [0.25, 0.01, 0.02], lowSpineRot: [0.09, 0.0, 0], headRot: [-0.46, 0.02, 0.04], kneeR: 0.36, ...STRAIN_GRIP } },
  ],
};

// --- z_reach_through: pressed to bars (a grille, a gap), the right shoulder shoved forward and the right arm through
// to the shoulder, clawing up and down; the left arm through lower, clawing out of time; the face pressed at the gap.
const THROUGH = {
  pelvisPos: [0, 0.8, -0.02], pelvisRot: [0.16, 0.12, 0.02], lowSpineRot: [0.18, 0.12, 0], upChestRot: [0.2, 0.16, 0], headRot: [-0.55, -0.28, 0.14],
  hipL: [-0.3, 0, 0.1], kneeL: 0.42, ankleL: -0.1, hipR: [0.1, 0.1, -0.12], kneeR: 0.32, ankleR: -0.28,
};
const zReachThrough = {
  name: "z_reach_through", label: "Zombie thò tay qua song sắt / khe, cào; mặt dí vào khe", kind: "pose", dur: 1.3,
  base: { ...THROUGH, ...R([-0.34, 0.32, 0.44]), ...L([0.0, 0.16, 0.42]) },
  contacts: BOTH, expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.42, "bite_open"], [0.8, "bite_snap"], [0.9, "bite_open"]], hands: [[0, "reach"], [0.25, "claw"], [0.55, "reach"], [0.75, "claw"]],
  barrier: { z: 0.6, y: null },
  keys: [
    { u: 0, pose: R([-0.3, 0.44, 0.44], [-1, -0.3, -0.3]) },
    { u: 0.28, ease: "inOut", pose: R([-0.4, 0.16, 0.42], [-1, -0.5, -0.2]) },
    { u: 0.55, pose: R([-0.28, 0.32, 0.47], [-1, -0.4, -0.3]) },
    { u: 0.8, ease: "inOut", pose: R([-0.42, 0.36, 0.42], [-1, -0.3, -0.2]) },
    { u: 0.1, pose: L([0.04, 0.1, 0.4], [1, -0.6, -0.2]) },
    { u: 0.45, ease: "inOut", pose: L([-0.02, 0.28, 0.42], [1, -0.5, -0.2]) },
    { u: 0.75, ease: "inOut", pose: L([0.08, 0.16, 0.4], [1, -0.6, -0.2]) },
    // the body strains in with the long reaches
    { u: 0.05, pose: { pelvisPos: [0, 0.8, -0.03], upChestRot: [0.18, 0.14, 0], headRot: [-0.52, -0.24, 0.16] } },
    { u: 0.55, ease: "inOut", pose: { pelvisPos: [0.005, 0.795, 0.0], upChestRot: [0.24, 0.2, 0], headRot: [-0.6, -0.32, 0.1] } },
  ],
};

// ===================================================================================================================
// Row 16 — on a body
// ===================================================================================================================
// --- z_crouch_over: down on both knees beside one that lies, bent right over it, tearing at it — one hand grabs down
// and tugs up toward the mouth, then the other; the face goes down to the body between the tugs. With a `bite`
// contact (point "nearest") the bite layer lays the face on the body; give it `hands: false` to keep the tearing hands.
// Stage it with the knees ~0.3 m from the body's middle, facing it.
const OVER = {
  pelvisPos: [0, 0.31, -0.04], pelvisRot: [0.7, 0, 0], lowSpineRot: [0.42, 0, 0], upChestRot: [0.28, 0, 0], headRot: [-0.3, 0, 0.08],
  hipL: [-1.45, -0.1, 0.22], kneeL: 2.25, ankleL: 1.6, hipR: [-1.4, 0.1, -0.22], kneeR: 2.25, ankleR: 1.6,
  shL: [-1.5, 0, 0.3], elL: -0.9, shR: [-1.5, 0, -0.3], elR: -0.9,
};
const zCrouchOver = {
  name: "z_crouch_over", label: "Zombie quỳ cúi trên người nằm, cào xé", kind: "pose", dur: 1.4, base: OVER, contacts: NONE,
  expr: [[0, "bite_open"], [0.16, "bite_snap"], [0.3, "bite_open"], [0.66, "bite_snap"], [0.8, "bite_open"]], hands: [[0, "claw"], [0.12, "reach"], [0.18, "claw"], [0.62, "reach"], [0.68, "claw"]],
  events: [{ u: 0.16, name: "tear_R" }, { u: 0.66, name: "tear_L" }],
  keys: [
    // right hand: down into the body (0.15) -> tugs up to the chest (0.38) -> back down
    { u: 0, pose: { shR: [-1.55, 0, -0.35], elR: -0.9 } },
    { u: 0.15, ease: "in", pose: { shR: [-1.95, 0, -0.2], elR: -0.25 } },
    { u: 0.38, ease: "out", pose: { shR: [-1.0, 0, -0.45], elR: -1.75 } },
    { u: 0.7, pose: { shR: [-1.5, 0, -0.35], elR: -0.9 } },
    // left hand: half a cycle later
    { u: 0.2, pose: { shL: [-1.5, 0, 0.35], elL: -0.9 } },
    { u: 0.65, ease: "in", pose: { shL: [-1.95, 0, 0.2], elL: -0.25 } },
    { u: 0.88, ease: "out", pose: { shL: [-1.0, 0, 0.45], elL: -1.75 } },
    // the torso rocks back on each tug, the face goes down to the body between them
    { u: 0.12, pose: { pelvisRot: [0.76, 0.05, 0], lowSpineRot: [0.48, 0.06, 0], headRot: [-0.18, 0.1, 0.06], hipL: [-1.51, -0.1, 0.22], hipR: [-1.46, 0.1, -0.22] } },
    { u: 0.36, ease: "out", pose: { pelvisRot: [0.6, -0.04, 0], lowSpineRot: [0.32, -0.06, 0], headRot: [-0.45, -0.05, 0.1], hipL: [-1.35, -0.1, 0.22], hipR: [-1.3, 0.1, -0.22] } },
    { u: 0.62, pose: { pelvisRot: [0.76, -0.05, 0], lowSpineRot: [0.48, -0.06, 0], headRot: [-0.18, -0.1, 0.1], hipL: [-1.51, -0.1, 0.22], hipR: [-1.46, 0.1, -0.22] } },
    { u: 0.86, ease: "out", pose: { pelvisRot: [0.6, 0.04, 0], lowSpineRot: [0.32, 0.06, 0], headRot: [-0.45, 0.05, 0.06], hipL: [-1.35, -0.1, 0.22], hipR: [-1.3, 0.1, -0.22] } },
  ],
};

// --- z_on_top: on all fours over one that lies on its back (knees astride its hips, hands pinning its shoulders),
// the face driven down at the face that the arms below hold off — it surges down, is held, surges again.
// Stage it facing along the body toward its head, the hips over the other's hips; the one below holds it off with
// `hold` contacts (`strut`) on its head / chest, and a `bite` (point "head", hands false) aims the face.
const TOP = {
  pelvisPos: [0, 0.46, 0], pelvisRot: [1.0, 0, 0], lowSpineRot: [0.16, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.1, 0, 0.06],
  hipL: [-1.0, 0, 0.42], kneeL: 1.5, ankleL: 0.55, hipR: [-1.0, 0, -0.42], kneeR: 1.5, ankleR: 0.55,
  shL: [-1.3, 0, 0.16], elL: -0.35, shR: [-1.3, 0, -0.16], elR: -0.35,
};
const zOnTop = {
  name: "z_on_top", label: "Zombie đè lên người nằm ngửa, ghì vai, chồm mặt xuống", kind: "pose", dur: 1.15, base: TOP, contacts: NONE,
  expr: [[0, "bite_open"], [0.3, "bite_snap"], [0.4, "bite_open"], [0.72, "bite_snap"], [0.8, "bite_open"]], hands: "claw",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.47, -0.02], pelvisRot: [0.98, 0.03, 0], lowSpineRot: [0.14, 0, 0], headRot: [-0.14, 0.06, 0.06], elL: -0.3, elR: -0.35 } },
    // surge 1: the arms give, chest and face drive down
    { u: 0.3, ease: "inOut", pose: { pelvisPos: [0, 0.41, 0.06], pelvisRot: [1.12, -0.03, 0], lowSpineRot: [0.3, 0, 0], headRot: [0.2, -0.06, 0.04], elL: -1.25, elR: -1.2, shL: [-1.15, 0, 0.2], shR: [-1.15, 0, -0.2] } },
    { u: 0.5, pose: { pelvisPos: [0, 0.47, -0.01], pelvisRot: [0.98, 0, 0], lowSpineRot: [0.14, 0, 0], headRot: [-0.12, 0, 0.06], elL: -0.35, elR: -0.4, shL: [-1.3, 0, 0.16], shR: [-1.3, 0, -0.16] } },
    // surge 2, smaller, a twist
    { u: 0.72, ease: "inOut", pose: { pelvisPos: [0.01, 0.43, 0.04], pelvisRot: [1.08, 0.06, 0], lowSpineRot: [0.26, 0.08, 0], headRot: [0.14, 0.12, 0.1], elL: -1.0, elR: -0.8 } },
  ],
};

// ===================================================================================================================
// Row 17 — low on the floor
// ===================================================================================================================
// --- z_floor_claw: prone, propped on one forearm, raking at a foot / a leg in reach with the other — then the other
// way round; the chest heaves up on each rake, the head comes up after it, the jaws snap. The striking version of
// `z_prone_reach` (a pose that loops; the stage lays `strike` / `hold` contacts on the foot it gets).
const FC_PROP_L = { shL: [-1.15, 0, 0.12], elL: -1.5 }, FC_PROP_R = { shR: [-1.15, 0, -0.12], elR: -1.5 };
const zFloorClaw = {
  name: "z_floor_claw", label: "Zombie nằm sấp cào vồ chân / cẳng chân", kind: "pose", dur: 1.5, base: CRAWL, contacts: NONE,
  expr: [[0, "bite_open"], [0.28, "bite_snap"], [0.38, "bite_open"], [0.76, "bite_snap"], [0.86, "bite_open"]], hands: [[0, "reach"], [0.25, "claw"], [0.5, "reach"], [0.74, "claw"]],
  events: [{ u: 0.25, name: "claw_R" }, { u: 0.74, name: "claw_L" }],
  keys: [
    // right arm: from its elbow on the floor (upper arm ~straight down under the shoulder, forearm flat ahead) up and
    // out (0.14) -> raked down and back along the floor (0.3) -> the elbow back down, propping (0.5..0.9)
    { u: 0, pose: { ...FC_PROP_R } },
    { u: 0.14, ease: "inOut", pose: { shR: [-2.2, 0, -0.3], elR: -0.2 } },
    { u: 0.3, ease: "in", pose: { shR: [-1.75, 0, -0.3], elR: -0.9 } },
    { u: 0.5, pose: { ...FC_PROP_R } },
    { u: 0.9, pose: { ...FC_PROP_R } },
    // left arm: propping first (the chest rides on that elbow), then its own rake
    { u: 0.05, pose: { ...FC_PROP_L } },
    { u: 0.45, pose: { ...FC_PROP_L } },
    { u: 0.62, ease: "inOut", pose: { shL: [-2.2, 0, 0.3], elL: -0.2 } },
    { u: 0.78, ease: "in", pose: { shL: [-1.75, 0, 0.3], elL: -0.9 } },
    // the chest stays low over the propping elbow, heaves up a little on each rake and lurches toward the foot
    { u: 0.16, pose: { upChestRot: [-0.3, 0.1, 0], lowSpineRot: [-0.22, 0.04, 0], headRot: [-1.0, -0.1, 0], pelvisPos: [0, 0.12, 0.03], pelvisRot: [1.5, 0.05, 0.05] } },
    { u: 0.4, pose: { upChestRot: [-0.2, 0, 0], lowSpineRot: [-0.16, 0, 0], headRot: [-0.95, 0, 0], pelvisPos: [0, 0.12, 0.0], pelvisRot: [1.5, 0, 0] } },
    { u: 0.64, pose: { upChestRot: [-0.3, -0.1, 0], lowSpineRot: [-0.22, -0.04, 0], headRot: [-1.0, 0.1, 0], pelvisPos: [0, 0.12, 0.04], pelvisRot: [1.5, -0.05, -0.05] } },
    { u: 0.9, pose: { upChestRot: [-0.2, 0, 0], lowSpineRot: [-0.16, 0, 0], headRot: [-0.95, 0, 0], pelvisPos: [0, 0.12, 0.0], pelvisRot: [1.5, 0, 0] } },
  ],
};

// --- z_drag_self: the legs are dead — it lies flat, chest on the floor, and hauls itself on by its arms: one arm
// reaches far ahead and claws in, the body is dragged up to it in a lurch (the hips twist, the dead legs trail and
// splay), then the other. Slower and flatter than `z_crawl` (which rides propped up on its arms) and it moves in
// surges: still while an arm reaches, fast while it hauls.
const DRAG = {
  pelvisPos: [0, 0.11, 0], pelvisRot: [1.56, 0, 0], lowSpineRot: [-0.2, 0, 0], upChestRot: [-0.24, 0, 0], headRot: [-1.0, 0, 0],
  hipL: [-0.1, 0.3, 0.18], kneeL: 0.05, ankleL: 0.9, hipR: [-0.12, -0.35, -0.24], kneeR: 0.08, ankleR: 0.85,
  shL: [-2.2, 0, 0.36], elL: -0.05, shR: [-1.3, 0, -1.1], elR: -1.5, groundK: 1, shadowScale: 1.5,
};
// (stride 0.6: per half cycle the body moves 0.3 — held still for u 0.3..0.5 while the arm reaches, then hauled)
const DRAG_A = 0.06;
const zDragSelf = {
  name: "z_drag_self", label: "Zombie liệt chân, nằm sát đất lết thân bằng hai tay", kind: "cycle", dur: 1.8, stride: 0.6, base: DRAG, contacts: NONE,
  expr: "bite_open", hands: "claw",
  events: [{ u: 0.0, name: "drag_L" }, { u: 0.5, name: "drag_R" }],
  keys: [
    // left arm: planted far ahead (u 0) -> hauls the body up to it (0.3) -> stays down while the body rests (0.5) ->
    // lifted and swung forward while the right one hauls (0.5..0.8) -> planted again, waiting (0.8..1)
    { u: 0, pose: { shL: [-2.2, 0, 0.36], elL: -0.05 } },
    { u: 0.3, ease: "inOut", pose: { shL: [-1.3, 0, 1.1], elL: -1.5 } },
    { u: 0.5, ease: "linear", pose: { shL: [-1.35, 0, 1.1], elL: -1.45 } },
    { u: 0.65, pose: { shL: [-2.2, 0, 1.0], elL: -1.3 } },
    { u: 0.8, ease: "out", pose: { shL: [-2.2, 0, 0.36], elL: -0.05 } },
    { u: 0.99, ease: "linear", pose: { shL: [-2.2, 0, 0.36], elL: -0.05 } },
    // right arm: half a cycle later
    { u: 0.0, pose: { shR: [-1.35, 0, -1.1], elR: -1.45 } },
    { u: 0.15, pose: { shR: [-2.2, 0, -1.0], elR: -1.3 } },
    { u: 0.3, ease: "out", pose: { shR: [-2.2, 0, -0.36], elR: -0.05 } },
    { u: 0.5, ease: "linear", pose: { shR: [-2.2, 0, -0.36], elR: -0.05 } },
    { u: 0.8, ease: "inOut", pose: { shR: [-1.3, 0, -1.1], elR: -1.5 } },
    // the lurch: the body hauled up to the hand (u 0..0.3), still while the arm reaches (0.3..0.5), and again
    { u: 0, pose: { pelvisPos: [0, 0.11, -DRAG_A], pelvisRot: [1.56, 0.06, 0.08], upChestRot: [-0.24, 0.1, 0], headRot: [-1.0, -0.08, 0] } },
    { u: 0.3, ease: "inOut", pose: { pelvisPos: [0, 0.11, DRAG_A], pelvisRot: [1.56, -0.04, -0.05], upChestRot: [-0.3, -0.04, 0], headRot: [-0.92, 0.04, 0] } },
    { u: 0.5, ease: "linear", pose: { pelvisPos: [0, 0.11, -DRAG_A], pelvisRot: [1.56, -0.06, -0.08], upChestRot: [-0.24, -0.1, 0], headRot: [-1.0, 0.08, 0] } },
    { u: 0.8, ease: "inOut", pose: { pelvisPos: [0, 0.11, DRAG_A], pelvisRot: [1.56, 0.04, 0.05], upChestRot: [-0.3, 0.04, 0], headRot: [-0.92, -0.04, 0] } },
    // the dead legs only trail: a little roll with the hips
    { u: 0.15, pose: { hipL: [-0.1, 0.32, 0.2], hipR: [-0.12, -0.33, -0.22] } },
    { u: 0.65, pose: { hipL: [-0.1, 0.28, 0.16], hipR: [-0.12, -0.37, -0.26] } },
  ],
};

// --- z_ankle_grab: lying on the floor (prone), it snaps both hands out at an ankle that passes in front of it,
// clutches it and hauls it back toward its mouth. `strike.u` = the moment the hands close on it; `range` = root to
// the ankle (figure metres). A stage holds the ankle with `hold` contacts from that moment and trips the one it
// caught (`fall`, cause "trip").
const zAnkleGrab = {
  name: "z_ankle_grab", label: "Zombie nằm vồ cổ chân người đi qua, giật về", kind: "oneshot", dur: 1.3, base: CRAWL, contacts: NONE,
  strike: { u: 0.26, limb: "handR", both: true }, range: 0.95, level: "floor",
  root: [{ u: 0.1, z: 0 }, { u: 0.3, z: 0.05, ease: "out" }, { u: 0.6, z: 0.1, ease: "inOut" }, { u: 1, z: 0.1, ease: "inOut" }],
  events: [{ u: 0.26, name: "grab" }],
  expr: [[0, "bite_open"], [0.24, "bite_snap"], [0.34, "bite_open"], [0.62, "bite_snap"], [0.7, "bite_open"], [0.84, "bite_snap"], [0.92, "bite_open"]], hands: [[0, "claw"], [0.12, "reach"], [0.27, "claw"], [0.6, "reach"], [0.68, "claw"], [0.76, "reach"], [0.84, "claw"]],
  keys: [
    { u: 0, pose: { ...CRAWL } },
    // a coil: the chest low on the left elbow, the right arm drawn back
    { u: 0.14, ease: "out", pose: { upChestRot: [-0.3, 0, 0], lowSpineRot: [-0.22, 0, 0], headRot: [-1.0, 0, 0], shR: [-1.2, 0, -0.3], elR: -1.45, ...FC_PROP_L } },
    // the snatch: both hands shoot out along the floor at the ankle (~10 cm up)
    { u: 0.26, ease: "in", pose: { upChestRot: [-0.26, 0, 0], lowSpineRot: [-0.2, 0, 0], headRot: [-1.05, 0, 0], shR: [-2.25, 0, -0.2], elR: -0.12, shL: [-2.25, 0, 0.2], elL: -0.14, pelvisPos: [0, 0.12, 0.04] } },
    // the haul: the hands dragged back to the chest along the floor while the body slides up to the foot, the face to it
    { u: 0.5, ease: "inOut", pose: { upChestRot: [-0.22, 0, 0], lowSpineRot: [-0.18, 0, 0], headRot: [-0.95, 0, 0], shR: [-1.1, 0, -0.16], elR: -1.8, shL: [-1.1, 0, 0.16], elL: -1.8, pelvisPos: [0, 0.12, 0.04] } },
    // it keeps clawing at what it caught, one hand then the other, the jaws snapping at it
    { u: 0.64, ease: "inOut", pose: { shR: [-1.85, 0, -0.22], elR: -0.6, headRot: [-1.1, -0.06, 0], upChestRot: [-0.28, 0.06, 0] } },
    { u: 0.78, ease: "inOut", pose: { shR: [-1.3, 0, -0.18], elR: -1.4, shL: [-1.85, 0, 0.22], elL: -0.6, headRot: [-1.0, 0.06, 0], upChestRot: [-0.24, -0.06, 0] } },
    { u: 0.92, ease: "inOut", pose: { shL: [-1.3, 0, 0.18], elL: -1.4, headRot: [-1.08, 0, 0], upChestRot: [-0.26, 0, 0] } },
    { u: 1, pose: { ...FC_PROP_R, ...FC_PROP_L, headRot: [-1.0, 0, 0], upChestRot: [-0.22, 0, 0], lowSpineRot: [-0.18, 0, 0], pelvisPos: [0, 0.12, 0.0] } },
  ],
};

// ===================================================================================================================
// The wall slump (a fall) and the roll onto the front
// ===================================================================================================================
// --- z_wall_slump: its back to a wall, hit in the head from the front: the head snaps back against the wall, the
// knees go, it slides down the wall to sit against it, knees up, arms limp, and the head lolls onto a shoulder.
// The wall is behind it: stand its root 0.25 figure-m (× scale) in front of the wall (head and back then ride on it). `fall.dir`
// "wall" keeps it out of the general pick (a stage / an attack names it: `fall: "z_wall_slump"`).
const WALL_SIT = {
  pelvisPos: [0, 0.12, -0.1], pelvisRot: [-0.42, 0, 0.06], lowSpineRot: [0.2, 0, 0.08], upChestRot: [0.36, 0, 0.2], headRot: [0.95, 0.3, 0.7],
  hipL: [-1.05, -0.12, 0.2], kneeL: 1.45, ankleL: -0.1, hipR: [-0.95, 0.12, -0.22], kneeR: 1.25, ankleR: -0.05,
  shL: [-0.3, 0, 0.32], elL: -0.4, shR: [-0.35, 0, -0.34], elR: -0.35, groundK: 1, shadowScale: 1.3,
};
const zWallSlump = {
  name: "z_wall_slump", label: "Zombie dựa tường trúng đầu → trượt xuống ngồi, đầu gục", kind: "oneshot", dur: 2.0, base: ZS,
  root: [{ u: 0, z: 0 }],
  contacts: { L: [[0, 0.34]], R: [[0, 0.33]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.08, name: "wall" }, { u: 0.5, name: "seat_ground" }],
  expr: [[0, "bite_open"], [0.04, "dead_closed"]], hands: [[0, "claw"], [0.05, "limp"]],
  fall: { dir: "wall", zones: ["head"], causes: ["melee", "shot", "push"], ends: "sit", rank: 1 },
  keys: [
    { u: 0, pose: { ...ZS, groundK: 0 } },
    // the head snaps back, the back slams flat against the wall
    { u: 0.06, ease: "out", pose: {
      pelvisPos: [0, 0.83, -0.1], pelvisRot: [-0.04, 0, 0.02], lowSpineRot: [0.04, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.42, 0.1, 0.05],
      shL: [-0.5, 0, 0.5], elL: -0.6, shR: [-0.55, 0, -0.5], elR: -0.5,
    } },
    { u: 0.14, pose: { headRot: [-0.1, 0.12, 0.1], upChestRot: [0.06, 0, 0], shL: [-0.1, 0, 0.35], elL: -0.3, shR: [-0.1, 0, -0.35], elR: -0.3 } },
    { u: 0.22, ease: "inOut", pose: { pelvisPos: [0, 0.74, -0.11], pelvisRot: [-0.1, 0, 0.03], lowSpineRot: [0.08, 0, 0.01], upChestRot: [0.08, 0, 0.02] } },
    // the knees go: it slides down the wall, the back stays on it
    { u: 0.32, ease: "in", pose: {
      pelvisPos: [0, 0.5, -0.12], pelvisRot: [-0.22, 0, 0.04], lowSpineRot: [0.16, 0, 0.02], upChestRot: [0.25, 0, 0.03], headRot: [0.4, 0.15, 0.2],
      hipL: [-1.0, -0.08, 0.16], kneeL: 1.9, ankleL: -0.5, hipR: [-0.98, 0.08, -0.18], kneeR: 1.95, ankleR: -0.5,
      shL: [-0.15, 0, 0.3], elL: -0.3, shR: [-0.15, 0, -0.32], elR: -0.25, groundK: 0,
    } },
    { u: 0.5, ease: "in", pose: { ...WALL_SIT, pelvisPos: [0, 0.13, -0.1], headRot: [0.3, 0.15, 0.25], groundK: 0.8 } },
    { u: 0.58, pose: { pelvisPos: [0, 0.14, -0.09], headRot: [0.45, 0.2, 0.3], upChestRot: [0.3, 0, 0.1], lowSpineRot: [0.18, 0, 0.04], groundK: 1 } },
    // the head lolls onto the shoulder; the right leg slides out a little
    { u: 0.78, ease: "inOut", pose: { ...WALL_SIT, upChestRot: [0.42, 0.05, 0.32], lowSpineRot: [0.22, 0, 0.14], headRot: [1.0, 0.32, 0.76] } },
    { u: 1, ease: "inOut", pose: { ...WALL_SIT, upChestRot: [0.5, 0.08, 0.42], lowSpineRot: [0.24, 0, 0.2], headRot: [1.1, 0.4, 0.85], hipR: [-0.7, 0.16, -0.26], kneeR: 0.7, ankleR: 0.2 } },
  ],
};

// --- z_roll_prone: on its back after a leg hit, it rolls over onto its front (onto its right side, then over), the
// left arm swinging across, and ends in the crawl's pose — `z_crawl` follows on. A roll keeps the head where it was:
// the root turns half round with it (the body ends with its head the way its head lay).
// (dense keys, eased once here and interpolated linearly: the pelvis turn and the root turn stay in step — Euler
// channels interpolated one by one between sparse keys would swing the body off its axis half-way)
function rollKeys(U0, U1, n = 18) {
  const out = [];
  const x = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  let prev = [SUPINE.pelvisRot[0], 0, 0];
  for (let i = 0; i <= n; i++) {
    const s = i / n, u = U0 + (U1 - U0) * s, f = s * s * (3 - 2 * s);
    const phi = Math.PI * f;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -phi)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), phi)).multiply(x);
    _e.setFromQuaternion(q, "XYZ");
    const e1 = [_e.x, _e.y, _e.z], e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
    const dist = (e) => e.reduce((m, v, k) => m + wrapPi(v - prev[k]) ** 2, 0);
    const e = (dist(e2) < dist(e1) ? e2 : e1).map((v, k) => r3(prev[k] + wrapPi(v - prev[k])));
    prev = e;
    out.push({ u: r3(u), f, rot: e });
  }
  return out;
}
// (the crawl pose with the pelvis turn written one full turn down, the way the roll keys run)
const CRAWL_WRAP = { ...CRAWL, pelvisRot: [CRAWL.pelvisRot[0] - 2 * Math.PI, CRAWL.pelvisRot[1], CRAWL.pelvisRot[2]] };
// the end pose: the crawl's base with the right arm opened out (its tight fold reads as a zigzag on a body just rolled over)
const CRAWL_END = { ...CRAWL_WRAP, shR: [-1.8, 0, -0.42], elR: -1.05 };
// the roll itself over u = a .. b: onto the right side and over, the left arm swinging across, the head turning with it
const rollPart = (a, b) => {
  const K = rollKeys(a, b), at = (s) => r3(a + (b - a) * s);
  return {
    root: K.map((k) => ({ u: k.u, x: -0.22 * k.f, z: 0, yaw: Math.PI * k.f, ease: "linear" })),
    keys: [
      { u: 0, pose: { ...SUPINE } },
      ...K.map((k) => ({ u: k.u, ease: "linear", pose: { pelvisRot: k.rot } })),
      // (the spine stays straight while it is on its side — an arch there would bend it sideways; it arches up once prone)
      { u: at(0.27), pose: { shL: [-1.6, 0, -0.2], elL: -0.6, shR: [-0.2, 0, -0.5], elR: -0.6, headRot: [-0.1, -0.5, 0], hipL: [-0.5, 0, -0.1], kneeL: 0.8, lowSpineRot: [0.04, 0, 0], upChestRot: [0.02, 0, 0] } },
      { u: at(0.58), pose: { shL: [-2.4, 0, 0.1], elL: -0.5, shR: [-1.0, 0, -0.3], elR: -1.4, headRot: [-0.3, -0.35, 0], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0] } },
      { u: at(0.84), pose: { lowSpineRot: [-0.08, 0, 0], upChestRot: [-0.08, 0, 0], headRot: [-0.55, -0.15, 0] } },
      // (on its side the body rides on the shoulder and the hip, the head clear of the ground: a body that "rests" there
      //  would be settled down until the head sinks, and the spine would be arched SIDEWAYS to lift it)
      { u: at(0.16), pose: { pelvisPos: [0, 0.13, 0], groundK: 0.6 } },
      { u: at(0.5), pose: { pelvisPos: [0, 0.23, 0], groundK: 0 } },
      { u: at(0.86), ease: "inOut", pose: { pelvisPos: [0, 0.13, 0], groundK: 0.7 } },
      { u: b, ease: "inOut", pose: { ...CRAWL_END } },
    ],
  };
};
// --- z_roll_prone: on its back after a leg hit, it rolls over onto its front and ends in the crawl's pose (`z_crawl`
// follows on). A roll keeps the head where it was: the root turns half round with it — the head ends the way it lay,
// i.e. AWAY from whatever knocked it onto its back.
const R1 = rollPart(0.12, 0.86);
const zRollProne = {
  name: "z_roll_prone", label: "Zombie nằm ngửa (gãy chân) lật sấp để bò tiếp", kind: "oneshot", dur: 1.4, base: SUPINE, contacts: NONE,
  root: R1.root, events: [{ u: 0.5, name: "roll" }, { u: 0.84, name: "hit_ground" }],
  expr: [[0, "dead_snarl"], [0.3, "bite_open"]], hands: [[0, "spread"], [0.5, "claw"]],
  keys: [...R1.keys, { u: 1, pose: { ...CRAWL_END } }],
};
// --- z_roll_prone_turn: the same roll, then it hauls itself round on its belly (half a turn about its chest, the dead
// legs swept round behind) until its head points where it faced before it fell — toward what knocked it down. The
// one to use when the crawl goes back at the prey in front of it (a fall backward leaves the head away from it).
const R2 = rollPart(0.05, 0.47), PIV0 = 0.53, PIV1 = 0.95, CH = 0.27;
const pivot = Array.from({ length: 13 }, (_, i) => {
  const s = i / 12, f = s * s * (3 - 2 * s), psi = Math.PI * (1 + f);
  // the chest stays where the roll left it, (x -0.22, z -CH): the root swings round it
  return { u: r3(PIV0 + (PIV1 - PIV0) * s), x: r3(-0.22 - CH * Math.sin(psi)), z: r3(-CH - CH * Math.cos(psi)), yaw: psi, ease: "linear" };
});
const zRollProneTurn = {
  name: "z_roll_prone_turn", label: "Zombie nằm ngửa lật sấp rồi xoay người quay lại phía con mồi", kind: "oneshot", dur: 2.5, base: SUPINE, contacts: NONE,
  root: [...R2.root, ...pivot.slice(1)],
  events: [{ u: 0.28, name: "roll" }, { u: 0.46, name: "hit_ground" }, { u: 0.62, name: "drag_L" }, { u: 0.82, name: "drag_R" }],
  expr: [[0, "dead_snarl"], [0.2, "bite_open"]], hands: [[0, "spread"], [0.3, "claw"]],
  keys: [
    ...R2.keys,
    // hauling round: the left arm reaches out to the side it turns to and claws it round, then the right
    { u: 0.62, pose: { shL: [-2.3, 0, 0.95], elL: -0.3, shR: [-1.4, 0, -0.5], elR: -1.6, upChestRot: [-0.38, 0.18, 0], headRot: [-0.75, 0.3, 0] } },
    { u: 0.74, ease: "inOut", pose: { shL: [-1.4, 0, 0.6], elL: -1.6, shR: [-2.4, 0, -0.4], elR: -0.4, upChestRot: [-0.4, 0.06, 0], headRot: [-0.8, 0.15, 0] } },
    { u: 0.84, pose: { shL: [-2.3, 0, 0.8], elL: -0.35, shR: [-1.6, 0, -0.45], elR: -1.25, upChestRot: [-0.38, 0.12, 0] } },
    { u: 0.95, ease: "inOut", pose: { ...CRAWL_END } },
    { u: 1, pose: { ...CRAWL_END } },
  ],
};

export const ZOMBIE_WAVE1B_CLIPS = [zBang, zStrain, zReachThrough, zCrouchOver, zOnTop, zFloorClaw, zDragSelf, zAnkleGrab, zWallSlump, zRollProne, zRollProneTurn];
