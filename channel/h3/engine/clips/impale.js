// Pinned / run through (owner 2026-12-10, "bị ghim / xuyên", docs/h3-death-kinds.md): the dead hit by a shaft — an arrow,
// a bolt, a spear, a stake, a rebar — that throws them back against a wall and pins them there. Hand-keyed for this rig
// (a head 45 cm across on a short body). The shaft itself is drawn by engine/impale.js; motion-track.js `impale`
// contacts pick these clips. A wall pin stands the root 0.34 figure-m (× scale) in front of the wall: head and back on it.
import { ZOMBIE_STAND as ZS } from "./zombie.js";

const BOTH = { L: [[0, 1]], R: [[0, 1]] };

// hung on the wall by the head: the back flat on it, the knees gone soft, the arms hanging, the head held upright
// by the shaft (it cannot loll) — dead still
const PIN_HEAD = {
  pelvisPos: [0, 0.75, -0.1], pelvisRot: [-0.06, 0, 0.04], lowSpineRot: [0.02, 0, 0.03], upChestRot: [0.0, 0, 0.02], headRot: [-0.04, 0.0, 0.03],
  hipL: [-0.24, -0.05, 0.1], kneeL: 0.56, ankleL: -0.3, hipR: [-0.28, 0.05, -0.12], kneeR: 0.62, ankleR: -0.3,
  shL: [-0.06, 0, 0.24], elL: -0.18, shR: [-0.08, 0, -0.26], elR: -0.14,
};
// pinned through the body, alive: the back on the wall, the arms reaching, the face straining forward (`z_pinned`
// of combat2.js follows on and does the struggling)
const PIN_BODY = {
  pelvisPos: [0, 0.82, -0.02], pelvisRot: [-0.04, 0, 0], lowSpineRot: [-0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [-0.36, 0, 0],
  hipL: [-0.12, 0.05, 0.12], kneeL: 0.3, ankleL: -0.18, hipR: [-0.1, -0.05, -0.12], kneeR: 0.28, ankleR: -0.18,
  shL: [-1.0, -0.3, 0.3], elL: -0.5, shR: [-1.0, 0.3, -0.3], elR: -0.5,
};

// --- z_pin_wall_head: a shaft through the head throws it back against the wall behind it; it is held there by the head,
// the arms fly up and drop, the knees go — it hangs. Its root travels back (the stage scales the travel with `to`).
const zPinWallHead = {
  name: "z_pin_wall_head", label: "Zombie trúng tên/giáo vào đầu → bật ngửa, bị ghim treo trên tường", kind: "oneshot", dur: 0.9, base: ZS,
  root: [{ u: 0, z: 0 }, { u: 0.2, z: -0.55, ease: "out" }, { u: 1, z: -0.55 }],
  contacts: { L: [[0.3, 1]], R: [[0.34, 1]] },
  events: [{ u: 0.0, name: "head_hit" }, { u: 0.2, name: "wall" }],
  expr: [[0, "bite_open"], [0.03, "dead_closed"]], hands: [[0, "claw"], [0.1, "limp"]],
  keys: [
    { u: 0, pose: { ...ZS } },
    // the head snaps back, the arms fling up and forward, the feet leave their spots
    { u: 0.1, ease: "out", pose: { pelvisPos: [0, 0.8, -0.06], pelvisRot: [-0.12, 0, 0], lowSpineRot: [-0.1, 0, 0], upChestRot: [-0.12, 0, 0], headRot: [-0.42, 0, 0],
      shL: [-1.1, 0, 0.5], elL: -0.5, shR: [-1.2, 0, -0.5], elR: -0.4, hipL: [-0.3, 0, 0.1], kneeL: 0.3, hipR: [0.1, 0, -0.1], kneeR: 0.4 } },
    // the back slams flat against the wall
    { u: 0.22, ease: "in", pose: { pelvisPos: [0, 0.8, -0.1], pelvisRot: [-0.06, 0, 0], lowSpineRot: [0.0, 0, 0], upChestRot: [-0.02, 0, 0], headRot: [-0.12, 0, 0],
      shL: [-0.7, 0, 0.45], elL: -0.4, shR: [-0.8, 0, -0.45], elR: -0.35, hipL: [-0.2, -0.05, 0.1], kneeL: 0.3, hipR: [-0.2, 0.05, -0.12], kneeR: 0.34 } },
    // the arms drop, the knees give
    { u: 0.45, ease: "in", pose: { pelvisPos: [0, 0.77, -0.1], headRot: [-0.06, 0, 0.02], shL: [-0.1, 0, 0.26], elL: -0.2, shR: [-0.12, 0, -0.28], elR: -0.16, kneeL: 0.5, kneeR: 0.55 } },
    { u: 0.62, ease: "out", pose: { ...PIN_HEAD, pelvisPos: [0, 0.74, -0.1], kneeL: 0.6, kneeR: 0.66 } },
    { u: 1, ease: "inOut", pose: { ...PIN_HEAD } },
  ],
};
const zPinnedHead = {
  name: "z_pinned_head", label: "Zombie bị ghim đầu trên tường (đã chết, treo)", kind: "pose", dur: 4, base: PIN_HEAD, contacts: BOTH, expr: "dead_closed", hands: "limp",
  keys: [{ u: 0, pose: { ...PIN_HEAD } }, { u: 0.5, ease: "inOut", pose: { kneeL: 0.58, kneeR: 0.63, shL: [-0.05, 0, 0.25] } }],
};
// --- z_pin_wall_body: a shaft through the body throws it back against the wall and holds it there — alive, it goes
// straight on struggling (`z_pinned` follows)
const zPinWallBody = {
  name: "z_pin_wall_body", label: "Zombie trúng giáo/tên vào thân → bật vào tường, bị ghim sống", kind: "oneshot", dur: 0.55, base: ZS,
  root: [{ u: 0, z: 0 }, { u: 0.3, z: -0.5, ease: "out" }, { u: 1, z: -0.5 }],
  contacts: { L: [[0.38, 1]], R: [[0.42, 1]] },
  events: [{ u: 0.0, name: "body_hit" }, { u: 0.3, name: "wall" }],
  expr: [[0, "bite_open"], [0.1, "bite_snap"], [0.5, "bite_open"]], hands: "claw",
  keys: [
    { u: 0, pose: { ...ZS } },
    { u: 0.15, ease: "out", pose: { pelvisPos: [0, 0.82, -0.04], lowSpineRot: [-0.16, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.1, 0, 0], shL: [-0.6, 0, 0.5], elL: -0.6, shR: [-0.7, 0, -0.5], elR: -0.5 } },
    { u: 0.34, ease: "in", pose: { ...PIN_BODY, headRot: [-0.15, 0, 0], shL: [-0.7, -0.2, 0.4], shR: [-0.75, 0.2, -0.4] } },
    { u: 1, ease: "out", pose: { ...PIN_BODY } },
  ],
};

export const IMPALE_CLIPS = [zPinWallHead, zPinnedHead, zPinWallBody];
