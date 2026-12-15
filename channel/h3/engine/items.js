// H3 item loader (W7, docs/world-loader.md): City Kit v2 items (docs/item-models.md) in the engine —
//   makeItem()         an item as a three.js group with its joints (live setJoint) and its anchors,
//   holdItem()         puts a grip anchor (grip_r / grip_l / any grip_*) into a figure's fist (rig v2 / v3: fig.handR / fig.handL),
//   solveTwoHandItemIK() keeps the free support hand onto `grip_l` / `grip_r` automatically via 2-bone arm IK,
//   createSceneItems() timeline prop lifecycle (world, prefab, hand, stow/holster, pick up, put down, hand over) + joint keying,
//   itemLight()        a lamp at a `light` / `beam` point of an item that is on.
// The hand frame (rig v3 makeFist): the fist centre is ≈ [±0.012, -0.071, 0] under the hand joint, the thumb side is +Z,
// the palm faces +X on the right hand (−X on the left). A grip anchor says `axis` (little finger → thumb) and `palm`
// (handle → palm): the item is turned so axis → +Z and palm → ±X, and moved so the grip point sits in the fist.
import * as THREE from "../vendor/three.module.js";
import { buildItem } from "../../atlas/kit/item-three.js";
import { builtModels } from "./city.js";
import { createScreenSurface } from "./screens3d.js";
import { itemPalette, fitCoachNumber, fitShieldCuff, shieldLoops } from "./item-finishes.js";
import { shieldAttachment } from "./prop-catalog.js";
import { fitHeldShield, placeShield, shieldDepth } from "./prop-shield.js";
import { fitCrateHands } from "./prop-crate.js";
import { FIST, itemGrip, closeItemHand, poseItemHands } from "./item-hands.js";
import { solveArmIK } from "./rig.js";

const HERO_LAYER = 7;

/** Load the item catalog + modules (browser). base = URL of channel/atlas/kit/ (ends with '/'). */
export async function loadItemKit(base) {
  const json = async (f) => (await fetch(base + f)).json();
  const [items, palette, wanted] = await Promise.all([json("items.json"), json("palette.json"), json("wanted.json")]);
  const LIB = {}, built = await builtModels(base);
  await Promise.all([...items.models, ...wanted.models].filter((w) => !built || built.has(w.id)).map(async (w) => { try { LIB[w.id] = await import(`${base}models/${w.id}.mjs`); } catch { /* not built yet */ } }));
  return { LIB, palette, catalog: Object.fromEntries(items.models.map((m) => [m.id, m])) };
}

function buildAnchorNode(a) {
  const obj = new THREE.Object3D();
  obj.name = `anchor:${a.name}`;
  obj.position.set(...(a.pos || [0, 0, 0]));
  const vA = new THREE.Vector3(...(a.axis || a.dir || [0, 0, 1]));
  if (vA.lengthSq() < 1e-8) vA.set(0, 0, 1);
  vA.normalize();
  const vP = new THREE.Vector3(...(a.palm || a.up || (Math.abs(vA.y) < 0.9 ? [0, 1, 0] : [1, 0, 0])));
  vP.addScaledVector(vA, -vP.dot(vA));
  if (vP.lengthSq() < 1e-8) vP.set(Math.abs(vA.x) < 0.9 ? 1 : 0, Math.abs(vA.x) < 0.9 ? 0 : 1, 0).addScaledVector(vA, -vA.x).normalize();
  vP.normalize();
  const vC = new THREE.Vector3().crossVectors(vA, vP).normalize();
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(vA, vP, vC));
  return obj;
}

/**
 * @param {object} kit   { LIB, palette } from loadItemKit
 * @param {string} id    item id (items.json)
 * @param {object} [o]   { params: { variant, state, on, seed, … }, pose: { joint: value }, lod, toonGrad }
 * @returns {{ group, setJoint, anchor(name), anchors, meta, params }}
 */
export function makeItem(kit, id, { params = {}, pose = {}, lod = 0, toonGrad = null } = {}) {
  const mod = kit.LIB[id];
  if (!mod) throw new Error(`item "${id}" is not built (no channel/atlas/kit/models/${id}.mjs)`);
  const mats = new Map();
  const toon = (hex) => { if (!mats.has(hex)) mats.set(hex, toonGrad ? new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad }) : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 })); return mats.get(hex); };
  const palette = itemPalette(kit.palette,id,params);
  const it = buildItem(THREE, { mod, meta: mod.meta, palette, LIB: kit.LIB, toon, params, lod, pose });
  if (id === "bus") fitCoachNumber(it.g,params);
  it.g.name = `item:${id}`;
  const anchors = Object.fromEntries((it.r.anchors || []).map((a) => [a.name, a]));
  const restPose = Object.fromEntries((it.r.joints || []).map((j) => [j.name, pose[j.name] ?? j.rest ?? 0]));
  const innerNode = it.innerNode || (() => it.g);
  const anchorNodes = {};
  for (const a of it.r.anchors || []) {
    const parent = innerNode(a.node ?? null) || it.g;
    const node = buildAnchorNode(a);
    parent.add(node);
    anchorNodes[a.name] = node;
  }
  return {
    group: it.g,
    ...(id === "riot_shield" && lod < 2 ? { fitCuff: fitShieldCuff(it.g, anchors.arm_l.pos) } : {}),
    setJoint: it.setJoint,
    part: it.part,
    innerNode,
    anchors,
    anchorNodes,
    restPose,
    anchor: (n) => anchors[n] || null,
    meta: mod.meta,
    params: it.p,
    result: it.r,
  };
}

export { FIST };

const _awPos = new THREE.Vector3();
const _awQuat = new THREE.Quaternion();
const _awMat = new THREE.Matrix4();
const _awAxis = new THREE.Vector3();
const _awPalm = new THREE.Vector3();
const _awCross = new THREE.Vector3();

/** Exact world position and world basis quaternion (columns: axis, palm, axis×palm) of an item anchor, following joints. */
export function getAnchorWorld(item, name, outPos = new THREE.Vector3(), outQuat = null) {
  const node = item?.anchorNodes?.[name];
  if (node) {
    node.updateWorldMatrix(true, false);
    node.getWorldPosition(outPos);
    if (outQuat) node.getWorldQuaternion(outQuat);
    return item.anchor(name);
  }
  const a = item?.anchor?.(name);
  if (!a || !item?.group) return null;
  item.group.updateWorldMatrix(true, false);
  outPos.set(...(a.pos || [0, 0, 0])).applyMatrix4(item.group.matrixWorld);
  if (outQuat) {
    const b = buildAnchorNode(a);
    item.group.getWorldQuaternion(outQuat).multiply(b.quaternion);
  }
  return a;
}

/** Local position and local basis quaternion of an anchor relative to `item.group`, including live joint deformation. */
function getAnchorInItemGroup(item, name, outPos = new THREE.Vector3(), outQuat = null) {
  const a = item?.anchor?.(name);
  const node = item?.anchorNodes?.[name];
  if (node && item?.group) {
    item.group.updateWorldMatrix(true, false);
    node.updateWorldMatrix(true, false);
    _awMat.copy(item.group.matrixWorld).invert().multiply(node.matrixWorld);
    _awMat.decompose(outPos, _awQuat, _awAxis);
    if (outQuat) outQuat.copy(_awQuat);
    return a;
  }
  if (!a) {
    outPos.set(0, 0, 0);
    if (outQuat) outQuat.identity();
    return null;
  }
  outPos.set(...(a.pos || [0, 0, 0]));
  if (outQuat) outQuat.copy(buildAnchorNode(a).quaternion);
  return a;
}

function handBasisMatrix(hand, rollDeg = 0) {
  const A2 = new THREE.Vector3(0, 0, 1);
  const P2 = new THREE.Vector3(hand === "L" ? -1 : 1, 0, 0);
  const C2 = new THREE.Vector3().crossVectors(A2, P2);
  const Mh = new THREE.Matrix4().makeBasis(A2, P2, C2);
  if (rollDeg) Mh.premultiply(new THREE.Matrix4().makeRotationZ((rollDeg * Math.PI) / 180));
  return Mh;
}

/** Whether an item auto-enables two-hand IK when held and a `grip_l` anchor exists. */
export function isAutoTwoHandItem(item, aim = false) {
  const id = String(item?.meta?.id || "");
  if (item?.meta?.twoHand === false) return false;
  if (item?.meta?.twoHand === true) return true;
  if (/carbine|shotgun|rifle|bow|axe|bat|pole|sword|pry|hammer|burner|cutter|container|mounted/i.test(id)) return true;
  if (aim && /pistol/i.test(id)) return true;
  return false;
}

/**
 * Put an item's grip into a fist. The item group is re-parented under fig.handR / fig.handL.
 * @param {object} fig     a figure from createFigure3 / createFigure (needs handR / handL)
 * @param {object} item    from makeItem
 * @param {object} [o]     { hand: 'R' | 'L', grip: anchor name (default grip_r on the right hand, grip_l or grip_r on the left),
 *                           roll: extra turn about the handle (deg), shape: hand shape to set (default 'grip' when the rig has it),
 *                           hang: true = the item hangs upright from the fist (bags, buckets, lanterns): its +Y stays world-up and it
 *                           turns with the body; call updateHeld(fig) after posing the figure each frame,
 *                           aim: true = the item points where the body faces (torches, cameras, spray): its +Z along the body's
 *                           heading, tipped down `aimPitch` degrees (default 12), grip in the fist; also re-solved by updateHeld,
 *                           twoHand: true | false | 'auto' | keys (auto = true on two-handed weapons/tools when free hand has no item),
 *                           supportGrip: secondary grip anchor (default 'grip_l' when held in 'R'),
 *                           supportShape: hand shape for the support hand (default 'grip', 'cup' on pistol),
 *                           supportRoll: extra roll (deg) on the support hand around the handle axis,
 *                           joints: optional { [jointName]: value | [[t, val, ease?], ...] } animated at time t }
 */
export function holdItem(fig, item, opts = {}) {
  if (item.meta?.id === "riot_shield") opts = { ...opts, hand: "L", grip: "grip_l", twoHand: false };
  const { hand = "R", grip = null, roll = 0, shape = "grip", hang = null, aim = false, aimPitch = 12 } = opts;
  const doHang = hang == null ? (item.meta?.hang === true || /bag|bucket|lantern|jerrycan|case/i.test(item.meta?.id || "")) : hang;
  const handNode = hand === "L" ? fig.handL : fig.handR;
  if (!handNode) throw new Error("holdItem: the figure has no hand joints");
  const name = grip
    || (opts.stance === "carry" && item.anchor("grip_carry") ? "grip_carry" : null)
    || (hand === "L" ? (item.anchor("grip_l") ? "grip_l" : "grip_r") : "grip_r");
  const a = item.anchor(name) || { pos: [0, 0, 0], axis: [0, 0, 1], palm: [1, 0, 0] };
  // item-frame basis (axis, palm, axis × palm) → hand-frame basis (+Z, ±X, …)
  const A = new THREE.Vector3(...(a.axis || [0, 0, 1])).normalize();
  const Pm = new THREE.Vector3(...(a.palm || [1, 0, 0])); Pm.addScaledVector(A, -Pm.dot(A)).normalize();
  const C = new THREE.Vector3().crossVectors(A, Pm);
  const Mi = new THREE.Matrix4().makeBasis(A, Pm, C);
  const fit = itemGrip(fig,hand,item,opts);
  const Mh = handBasisMatrix(hand, roll + (fit?.roll ?? 0));
  const R = new THREE.Matrix4().multiplyMatrices(Mh, Mi.clone().transpose());
  // the hand node carries the figure's scale: undo it so the item keeps its real size in metres
  handNode.updateWorldMatrix(true, false);
  const ws = new THREE.Vector3(); handNode.getWorldScale(ws);
  const holder = new THREE.Group(); holder.name = `hold:${hand}:${name}`;
  holder.position.set(...(fit?.pos ?? FIST[hand]));
  holder.scale.setScalar(1 / (ws.x || 1));
  const inner = item.group;
  if (doHang || aim) {   // grip point in the fist; the item upright (hang) or pointing ahead (aim), turned with the body (updateHeld)
    inner.quaternion.identity(); inner.position.set(-a.pos[0], -a.pos[1], -a.pos[2]);
    holder.userData.hang = { root: fig.root, hand: handNode, pitch: aim ? (aimPitch * Math.PI) / 180 : 0 };
  } else {
    inner.quaternion.setFromRotationMatrix(R);
    inner.position.copy(new THREE.Vector3(...a.pos).applyMatrix4(R).multiplyScalar(-1));
  }
  holder.add(inner); handNode.add(holder);
  holder.userData.item = item;
  holder.userData.hand = hand;
  holder.userData.grip = name;
  holder.userData.aim = !!aim;
  holder.userData.opts = opts;
  (fig.heldItems ||= []).push(holder);
  if (doHang || aim) solveHang(holder);
  if (fit) closeItemHand(fig,hand,fit);
  else if (fig.setHands && shape) {
    try {
      if (fig.setHandSide) fig.setHandSide(hand, shape);
      else fig.setHands({ [hand]: shape });
    } catch { /* shape not in this rig */ }
  }
  if (item.meta?.id === "riot_shield") fitHeldShield(fig, holder);
  return holder;
}

/** A spot / point light at an item point (`light`, `beam`, `lamp`…) when the item is on; returns the light or null. */
export function itemLight(item, { point = null, color = 0xfff1d0, intensity = 18, distance = 25, angle = 0.42, cone = false, noInk = null } = {}) {
  const a = item.anchor(point || "light") || item.anchor("beam") || item.anchor("lamp");
  if (!a) return null;
  const dir = new THREE.Vector3(...(a.dir || [0, 0, 1]));
  const L = new THREE.SpotLight(color, intensity, distance, angle, 0.45, 1.6);
  L.position.set(...a.pos);
  L.target.position.set(...a.pos).add(dir);
  const parent = item.innerNode?.(a.node ?? null) || item.group;
  parent.add(L, L.target);
  let beamMesh = null;
  if (cone) {   // the beam made visible: a faint additive cone (daylight hides a spot light's own effect)
    const len = 1.4, geo = new THREE.ConeGeometry(Math.tan(angle) * len, len, 20, 1, true);
    geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2);   // apex at the origin, opening along +Z
    beamMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beamMesh.position.set(...a.pos); beamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    beamMesh.name = "beam"; parent.add(beamMesh); if (noInk) noInk.push(beamMesh);
  }
  item._itemLight = { light: L, beam: beamMesh };
  return L;
}

const _q = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _e = new THREE.Euler();
function solveHang(holder) {
  const { root, hand } = holder.userData.hang;
  root.updateWorldMatrix(true, false); hand.updateWorldMatrix(true, false);
  const { pitch } = holder.userData.hang;
  root.getWorldQuaternion(_q); _e.setFromQuaternion(_q, "YXZ"); _q.setFromEuler(_e.set(pitch, _e.y, 0, "YXZ"));   // body yaw (+ tip down to aim)
  hand.getWorldQuaternion(_qh);
  holder.quaternion.copy(_qh.invert().multiply(_q));
}

/** Re-solve the hanging items of a figure after its pose changed (call once per frame, after applyPoseState). */
export function updateHeld(fig, t = null) {
  for (const h of fig.heldItems || []) {
    const { item, hand, opts } = h.userData;
    if (h.visible && item.meta?.id === "riot_shield") fitHeldShield(fig, h);
    const fit = h.visible && itemGrip(fig,hand,item,opts);
    if (fit) closeItemHand(fig,hand,fit);
    if (t != null && h.userData.opts?.joints && h.userData.item) evalItemJoints(h.userData.item, h.userData.opts.joints, t);
    if (h.userData.hang) solveHang(h);
  }
}

// ---------------------------------------------------------------------------
// Curve evaluation & City Kit joint animation (pure functions of t, seek-safe)
// ---------------------------------------------------------------------------
const KEY_EASE = {
  linear: (u) => u,
  smooth: (u) => u * u * (3 - 2 * u),
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  step: () => 0,
};

/** Evaluate scalar value at `t` from number or `[[t, val, ease?], ...]` keyframes (matches motion-vehicle.js). */
export function evalKeys(keys, t, fallback = 0) {
  if (keys == null) return fallback;
  if (typeof keys === "number") return keys;
  if (typeof keys === "boolean") return keys ? 1 : 0;
  if (!Array.isArray(keys) || !keys.length) return fallback;
  if (typeof keys[0] === "number") return keys[0];
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) {
      const dt = b[0] - a[0];
      if (dt <= 1e-6) return b[1];
      const fn = KEY_EASE[b[2] || "smooth"] || KEY_EASE.smooth;
      return THREE.MathUtils.lerp(a[1], b[1], fn(THREE.MathUtils.clamp((t - a[0]) / dt, 0, 1)));
    }
  }
  return keys[keys.length - 1][1];
}

/**
 * Reset every joint of `item` to restPose and apply `jointsSpec` ({ [jointName]: value | [[t, val, ease?], ...] })
 * deterministically at time `t`. Seeking backward always yields exact state.
 */
export function evalItemJoints(item, jointsSpec, t) {
  if (!item?.setJoint) return;
  for (const [jName, restVal] of Object.entries(item.restPose || {})) {
    const k = jointsSpec?.[jName];
    const v = k !== undefined ? evalKeys(k, t, restVal) : restVal;
    item.setJoint(jName, v);
  }
  // also set any joint not listed in restPose if item defines it via setJoint
  if (jointsSpec) {
    for (const [jName, k] of Object.entries(jointsSpec)) {
      if (item.restPose && jName in item.restPose) continue;
      item.setJoint(jName, evalKeys(k, t, 0));
    }
  }
}

// ---------------------------------------------------------------------------
// Two-hand IK on City Kit `grip_l` / `grip_r`
// ---------------------------------------------------------------------------
const _ikGripPos = new THREE.Vector3();
const _ikAnchorQ = new THREE.Quaternion();
const _ikMatW = new THREE.Matrix4();
const _ikHandMh = new THREE.Matrix4();
const _ikRw = new THREE.Matrix4();
const _ikQuatA = new THREE.Quaternion();
const _ikQuatB = new THREE.Quaternion();
const _ikFistOff = new THREE.Vector3();
const _ikWristTgt = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikElbowQ = new THREE.Quaternion();
const _ikPrevWristQ = new THREE.Quaternion();
const _ikLocalWristQ = new THREE.Quaternion();
const _ikScaleV = new THREE.Vector3();
const _ikRollQ = new THREE.Quaternion();

/**
 * Solve arm two-bone IK + wrist orientation so the support hand cleanly holds `grip_l` (or `grip_r`).
 * Call AFTER base body pose, capsule separation, `updateHeld` / `sceneItems.update`, and grounding.
 */
export function solveTwoHandItemIK(fig, item, opts = {}) {
  if (!fig || !item || !fig.root?.visible) return false;
  const mainHand = opts.mainHand || opts.hand || "R";
  const supportHand = mainHand === "L" ? "R" : "L";
  const weight = THREE.MathUtils.clamp(opts.weight ?? 1, 0, 1);
  if (weight <= 0.001) return false;

  const gripName = opts.supportGrip || (supportHand === "L" ? "grip_l" : "grip_r");
  if (!item.anchor?.(gripName)) return false;

  const elbowNode = supportHand === "L" ? fig.elbowL : fig.elbowR;
  const handNode = supportHand === "L" ? fig.handL : fig.handR;
  const shoulderNode = supportHand === "L" ? fig.shoulderL : fig.shoulderR;
  if (!elbowNode || !handNode || !shoulderNode || !fig.upperChest) return false;

  fig.root.updateMatrixWorld(true);
  item.group.updateMatrixWorld(true);
  getAnchorWorld(item, gripName, _ikGripPos, _ikAnchorQ);

  // World columns of anchor basis: _awAxis (thumb +Z), _awPalm (palm ±X), _awCross
  _ikMatW.makeRotationFromQuaternion(_ikAnchorQ);
  _ikMatW.extractBasis(_awAxis, _awPalm, _awCross);

  // Hand local basis -> Mh
  const isLeft = supportHand === "L";
  const A2 = new THREE.Vector3(0, 0, 1);
  const P2 = new THREE.Vector3(isLeft ? -1 : 1, 0, 0);
  const C2 = new THREE.Vector3().crossVectors(A2, P2);
  _ikHandMh.makeBasis(A2, P2, C2);

  // Candidate A: authored palm direction (+_awPalm)
  _ikMatW.makeBasis(_awAxis, _awPalm, _awCross);
  _ikRw.multiplyMatrices(_ikMatW, _ikHandMh.clone().transpose());
  _ikQuatA.setFromRotationMatrix(_ikRw);

  // Candidate B: flipped palm direction (-_awPalm, 180 deg around thumb axis _awAxis)
  _ikMatW.makeBasis(_awAxis, _awPalm.clone().negate(), _awCross.clone().negate());
  _ikRw.multiplyMatrices(_ikMatW, _ikHandMh.clone().transpose());
  _ikQuatB.setFromRotationMatrix(_ikRw);

  if (opts.supportRoll) {
    _ikRollQ.setFromAxisAngle(_awAxis, (opts.supportRoll * Math.PI) / 180);
    _ikQuatA.premultiply(_ikRollQ);
    _ikQuatB.premultiply(_ikRollQ);
  }

  // Downward + outward pole hint in upperChest local space so the support elbow tucks naturally below the barrel/handle
  _ikPole.set(isLeft ? 0.55 : -0.55, -0.75, -0.35);
  fig.upperChest.localToWorld(_ikPole);

  _ikPrevWristQ.copy(handNode.quaternion);
  handNode.getWorldScale(_ikScaleV);
  const scale = _ikScaleV.x || 1;

  // Quick pass-1 IK to get natural forearm orientation and test if authored palm twists the wrist upside down
  let qHandWorld = _ikQuatA;
  if (!opts.respectPalm) {
    const oldShoulder = shoulderNode.quaternion.clone(), oldElbow = elbowNode.quaternion.clone();
    _ikFistOff.set(...FIST[supportHand]).applyQuaternion(_ikQuatA).multiplyScalar(scale);
    _ikWristTgt.copy(_ikGripPos).sub(_ikFistOff);
    solveArmIK(fig, supportHand, _ikWristTgt, _ikPole, 1.0, 0);
    fig.root.updateMatrixWorld(true);
    elbowNode.getWorldQuaternion(_ikElbowQ);
    const angA = _ikElbowQ.angleTo(_ikQuatA);
    const angB = _ikElbowQ.angleTo(_ikQuatB);
    if (angB + 0.35 < angA) qHandWorld = _ikQuatB;
    // Discard the trial pose so a partial blend starts at the animated arm.
    shoulderNode.quaternion.copy(oldShoulder);
    elbowNode.quaternion.copy(oldElbow);
  }

  // Exact pass-2 IK placing the support fist center onto grip_l world position
  _ikFistOff.set(...FIST[supportHand]).applyQuaternion(qHandWorld).multiplyScalar(scale);
  _ikWristTgt.copy(_ikGripPos).sub(_ikFistOff);
  solveArmIK(fig, supportHand, _ikWristTgt, _ikPole, weight, 0);

  // Align wrist cleanly to qHandWorld (preserving previous pose proportion when weight < 1)
  fig.root.updateMatrixWorld(true);
  elbowNode.getWorldQuaternion(_ikElbowQ);
  _ikLocalWristQ.copy(_ikElbowQ).invert().multiply(qHandWorld);
  if (weight >= 0.999) handNode.quaternion.copy(_ikLocalWristQ);
  else handNode.quaternion.copy(_ikPrevWristQ).slerp(_ikLocalWristQ, weight);

  // Update support hand shape without clobbering the main hand shape
  if (weight >= 0.45 && fig.setHandSide) {
    const defShape = /pistol/i.test(item.meta?.id || "") ? "cup" : "grip";
    try { fig.setHandSide(supportHand, opts.supportShape || defShape); } catch { /* ignore */ }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Scene Prop Lifecycle & Joint Keying (scene.items[])
// ---------------------------------------------------------------------------
function toEuler(rot, yaw, deg = false) {
  const k = deg ? Math.PI / 180 : 1;
  if (Array.isArray(rot)) return new THREE.Euler((rot[0] || 0) * k, (rot[1] || 0) * k, (rot[2] || 0) * k, "XYZ");
  if (yaw != null) return new THREE.Euler(0, Number(yaw) * k, 0, "YXZ");
  return new THREE.Euler(0, 0, 0);
}

function normalizeAttachStates(spec) {
  const raw = Array.isArray(spec.attach) && spec.attach.length
    ? spec.attach
    : [{
        t: spec.showAt ?? 0,
        mode: spec.mode || (spec.actor ? "hand" : spec.parent ? "prefab" : "world"),
        actor: spec.actor,
        hand: spec.hand,
        grip: spec.grip,
        stance: spec.stance,
        mount: spec.mount,
        parent: spec.parent,
        pos: spec.pos,
        rot: spec.rot,
        yaw: spec.yaw,
        deg: spec.deg,
        offset: spec.offset,
        roll: spec.roll,
        hang: spec.hang,
        aim: spec.aim,
        aimPitch: spec.aimPitch,
        shape: spec.shape,
        twoHand: spec.twoHand,
        supportGrip: spec.supportGrip,
        supportShape: spec.supportShape,
        supportRoll: spec.supportRoll,
      }];
  return raw.map((s, idx) => {
    const state = spec.id === "riot_shield" ? shieldAttachment(s) : s;
    return { ...state, t: Number(s.t ?? 0), _i: idx };
  })
    .sort((a, b) => a.t - b.t || a._i - b._i);
}

const _pTmp = new THREE.Vector3();
const _qTmp = new THREE.Quaternion();
const _qTmp2 = new THREE.Quaternion();
const _eTmp = new THREE.Euler();
const _aLocPos = new THREE.Vector3();
const _sTmp = new THREE.Vector3();

function evalLightOn(lightSpec, t) {
  if (!lightSpec) return false;
  if (typeof lightSpec === "boolean") return lightSpec;
  const on = lightSpec.on;
  if (on == null) return true;
  if (typeof on === "boolean") return on;
  if (Array.isArray(on)) {
    for (const w of on) {
      if (Array.isArray(w) && t >= w[0] && t < w[1]) return true;
    }
    return false;
  }
  return !!on;
}

function setHeroLayerFlag(group, enabled) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (enabled) o.layers.enable(HERO_LAYER);
    else o.layers.disable(HERO_LAYER);
  });
}

function basisQuatFromDirUp(dir, up) {
  const d = new THREE.Vector3(...(dir || [0, 0, 1]));
  if (d.lengthSq() < 1e-8) d.set(0, 0, 1);
  d.normalize();
  const u = new THREE.Vector3(...(up || (Math.abs(d.y) < 0.9 ? [0, 1, 0] : [1, 0, 0])));
  u.addScaledVector(d, -u.dot(d));
  if (u.lengthSq() < 1e-8) u.set(Math.abs(d.x) < 0.9 ? 1 : 0, Math.abs(d.x) < 0.9 ? 0 : 1, 0).addScaledVector(d, -d.x);
  u.normalize();
  const c = new THREE.Vector3().crossVectors(d, u).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, u, c));
}

export function resolveBodyMount(fig, item, mount = "holster", { forceBack = false } = {}) {
  const id = String(item?.meta?.id || "");
  const isLong = /carbine|shotgun|rifle|bow|axe|bat|pole|sword|pry|hammer|riot_shield/i.test(id);
  let m = mount || (isLong ? "back" : "holster");
  if (m === "wrist_l" || m === "wrist_r") {
    const left = m === "wrist_l";
    return { mount:m, bone:left ? "handL" : "handR", pos:[0,0.03,0],
      dir:[0,1,0], up:[left ? 0.7 : -0.7,0,0.7], rot:[0,0,0] };
  }
  if (m === "belt") m = "holster";
  const mm = fig?.mountMeta || {};
  const clothBack = mm.coat ? 0.022 : mm.jacket ? 0.014 : 0;
  const clothFront = mm.coat ? 0.020 : mm.jacket ? 0.012 : 0;
  const clothHip = mm.coat ? 0.022 : mm.jacket ? 0.010 : 0;
  let packPush = 0;
  if (m === "back" && mm.hasBackpack && !forceBack) {
    if (/^(carbine|shotgun|hunting_rifle|bow)$/.test(id) && item?.anchor?.("mount_chest")) m = "chest";
    else packPush = 0.14;
  }

  if (m === "back") {
    const upright = id === "riot_shield" || id === "radio" || (id === "bow" && item?.params?.variant !== "crossbow");
    const qUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI * 0.5);
    const qTilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.52);
    return {
      mount: m,
      bone: "upperChest",
      pos: [upright ? 0 : -0.02, id === "riot_shield" ? -0.055 : 0.08, -(id === "riot_shield" ? shieldDepth(mm) : 0.125 + clothBack + packPush)],
      dir: upright ? [0, 1, 0] : [-0.45, 0.89, 0],
      up: [0, 0, -1],
      quat: qTilt.multiply(qUp),
    };
  }
  if (m === "chest") {
    const upright = id === "radio" || id === "binoculars";
    return {
      mount: m,
      bone: "upperChest",
      pos: [0.02, -0.055, 0.14 + clothFront],
      dir: upright ? [0, 1, 0] : [0.76, -0.65, 0],
      up: [0, 0, 1],
      rot: [0, Math.PI * 0.5, -0.35],
    };
  }
  if (m === "belt_l") {
    return {
      mount: m,
      bone: "pelvis",
      pos: [0.155 + clothHip, -0.02, 0.02],
      dir: [0, -0.97, 0.25],
      up: [1, 0, 0],
      rot: [Math.PI * 0.58, 0, 0],
    };
  }
  if (m === "pelvis_back" || m === "pelvis") {
    return {
      mount: m,
      bone: "pelvis",
      pos: m === "pelvis_back" ? [0, 0.01, -(0.125 + clothHip)] : [0, 0, 0.135 + clothHip],
      dir: m === "pelvis_back" ? [0.85, -0.52, 0] : [0, 0, 1],
      up: m === "pelvis_back" ? [0, 0, -1] : [0, 1, 0],
      rot: [0, 0, 0],
    };
  }
  if (m === "shoulder_r") {
    return {
      mount: m,
      bone: "upperChest",
      pos: [0.165 + clothHip, -0.06, 0.0],
      dir: [0, -1, 0],
      up: [1, 0, 0],
      rot: [Math.PI * 0.5, 0, 0],
    };
  }
  if (m === "head") {
    return {
      mount: m,
      bone: "head",
      pos: [0, 0.06, 0.18],
      dir: [0, 0, 1],
      up: [0, 1, 0],
      rot: [0, 0, 0],
    };
  }
  // holster / belt_r
  return {
    mount: "holster",
    bone: "holster",
    pos: [-(0.155 + clothHip), -0.02, 0.02],
    dir: [0, -0.97, 0.25],
    up: [-1, 0, 0],
    rot: [Math.PI * 0.58, 0, 0],
  };
}

function resolveStateWorldPose(entry, st, figures, prefabsById) {
  const item = entry.item;
  const mode = st.mode || (st.actor ? "hand" : st.parent ? "prefab" : "world");
  if (mode === "hidden") return null;

  if (mode === "world") {
    const pos = new THREE.Vector3(...(st.pos || [0, 0, 0]));
    const quat = new THREE.Quaternion().setFromEuler(toEuler(st.rot, st.yaw, !!st.deg));
    return { pos, quat, actor: null, hand: null, mode };
  }

  if (mode === "prefab") {
    const pInst = prefabsById?.get?.(st.parent);
    const pObj = pInst?.group || pInst?.mesh || pInst?.object || pInst?.objects?.[0] || pInst;
    if (!pObj) return null;
    pObj.updateMatrixWorld(true);
    let localPos = new THREE.Vector3(...(st.pos || st.offset || [0, 0, 0]));
    if (st.anchor) {
      if (pInst?.item) {
        getAnchorInItemGroup(pInst.item, st.anchor, _aLocPos);
        localPos = _aLocPos.clone().add(new THREE.Vector3(...(st.offset || st.pos || [0, 0, 0])));
      } else if (st.anchor === "top" && pInst?.topY != null) {
        localPos = new THREE.Vector3(0, pInst.topY, 0).add(new THREE.Vector3(...(st.offset || st.pos || [0, 0, 0])));
      }
    }
    const localQuat = new THREE.Quaternion().setFromEuler(toEuler(st.rot, st.yaw, !!st.deg));
    const pos = localPos.applyMatrix4(pObj.matrixWorld);
    const quat = pObj.getWorldQuaternion(new THREE.Quaternion()).multiply(localQuat);
    return { pos, quat, actor: null, hand: null, mode };
  }

  const fig = figures.get(st.actor);
  if (!fig || !fig.root?.visible) return null;
  fig.root.updateMatrixWorld(true);

  if (mode === "stow" || mode === "holster") {
    const def = resolveBodyMount(fig, item, st.mount || (mode === "holster" ? "holster" : "back"), { forceBack: !!st.forceBack });
    const useHolsterNode = def.bone === "holster" && fig.holsterAnchor && fig.holsterAnchor.visible && !fig._itemManagedPistol;
    const node = useHolsterNode ? fig.holsterAnchor : (fig[def.bone] || (def.bone === "holster" ? fig.pelvis : fig.upperChest || fig.pelvis));
    node.updateWorldMatrix(true, false);
    const localPos = new THREE.Vector3(...(st.offset || st.pos || (useHolsterNode ? [0, -0.01, 0.03] : def.pos)));
    const m = def.mount;
    const anchorName = st.grip || st.mountAnchor || (
      m === "chest" && item.anchor("mount_chest") ? "mount_chest"
      : m === "back" && item.anchor("mount_back") ? "mount_back"
      : (m === "holster" || m === "belt_r" || m === "belt_l" || m === "pelvis_back") && item.anchor("mount_belt") ? "mount_belt"
      : item.anchor("mount_back") ? "mount_back"
      : item.anchor("holster") ? "holster"
      : item.anchor("sling") ? "sling"
      : null
    );
    const anchorDef = anchorName ? item.anchor(anchorName) : null;
    let localQuat;
    if (anchorDef && (anchorDef.up || anchorDef.palm)) {
      getAnchorInItemGroup(item, anchorName, _aLocPos, _qTmp);
      localQuat = basisQuatFromDirUp(def.dir, def.up).multiply(_qTmp.clone().invert());
      if (st.rot || st.yaw != null) localQuat.multiply(new THREE.Quaternion().setFromEuler(toEuler(st.rot, st.yaw, !!st.deg)));
    } else {
      localQuat = (st.rot || st.yaw != null)
        ? new THREE.Quaternion().setFromEuler(toEuler(st.rot, st.yaw, !!st.deg))
        : (def.quat ? def.quat.clone() : new THREE.Quaternion().setFromEuler(toEuler(def.rot, null, false)));
      if (anchorName) getAnchorInItemGroup(item, anchorName, _aLocPos);
    }
    const mountWorldPos = localPos.applyMatrix4(node.matrixWorld);
    const mountWorldQuat = node.getWorldQuaternion(new THREE.Quaternion()).multiply(localQuat);
    if (anchorName) mountWorldPos.sub(_aLocPos.clone().applyQuaternion(mountWorldQuat));
    return { pos: mountWorldPos, quat: mountWorldQuat, actor: st.actor, hand: null, mode, mount: m, state: st };
  }

  // mode === "hand"
  const hand = st.hand || "R";
  const handNode = hand === "L" ? fig.handL : fig.handR;
  if (!handNode) return null;
  handNode.updateWorldMatrix(true, false);

  const lift = entry.spec.id === "crate" && item.anchor("lift_l") && item.anchor("lift_r");
  const gripName = st.grip || (lift ? (hand === "R" ? "lift_l" : "lift_r") : null)
    || (st.stance === "carry" && item.anchor("grip_carry") ? "grip_carry" : null)
    || (hand === "L" ? (item.anchor("grip_l") ? "grip_l" : "grip_r") : "grip_r");
  const a = item.anchor(gripName) || { pos: [0, 0, 0], axis: [0, 0, 1], palm: [1, 0, 0] };
  const doHang = st.hang == null ? (item.meta?.hang === true || /bag|bucket|lantern|jerrycan|case|^megaphone$/i.test(item.meta?.id || "")) : !!st.hang;
  const doAim = !!st.aim;

  const fit = itemGrip(fig,hand,item,st);
  const fistWorldPos = new THREE.Vector3(...(fit?.pos ?? FIST[hand])).applyMatrix4(handNode.matrixWorld);
  let itemWorldQuat;
  if (lift || doHang || doAim) {
    (lift ? fig.upperChest : fig.root).getWorldQuaternion(_qTmp);
    _eTmp.setFromQuaternion(_qTmp, "YXZ");
    const pitch = doAim ? ((st.aimPitch ?? 12) * Math.PI) / 180 : 0;
    itemWorldQuat = new THREE.Quaternion().setFromEuler(_eTmp.set(pitch, _eTmp.y, 0, "YXZ"));
  } else {
    const A = new THREE.Vector3(...(a.axis || [0, 0, 1])).normalize();
    const Pm = new THREE.Vector3(...(a.palm || [1, 0, 0])); Pm.addScaledVector(A, -Pm.dot(A)).normalize();
    const C = new THREE.Vector3().crossVectors(A, Pm);
    const Mi = new THREE.Matrix4().makeBasis(A, Pm, C);
    const Mh = handBasisMatrix(hand, (st.roll || 0) + (fit?.roll ?? 0));
    const R = new THREE.Matrix4().multiplyMatrices(Mh, Mi.clone().transpose());
    const qLocal = new THREE.Quaternion().setFromRotationMatrix(R);
    itemWorldQuat = handNode.getWorldQuaternion(new THREE.Quaternion()).multiply(qLocal);
  }
  if (lift && st.twoHand) {
    const mid = fig.upperChest.worldToLocal(fistWorldPos);
    mid.x = 0;
    mid.z = Math.max(mid.z, 0.36);
    mid.y = Math.max(mid.y, 0.045);
    const pos = fig.upperChest.localToWorld(mid);
    pos.y -= item.anchor(gripName).pos[1];
    return { pos, quat: itemWorldQuat, actor: st.actor, hand, mode, state: st };
  }
  getAnchorInItemGroup(item, gripName, _aLocPos);
  const pos = fistWorldPos.sub(_aLocPos.clone().applyQuaternion(itemWorldQuat));
  return { pos, quat: itemWorldQuat, actor: st.actor, hand, mode, state: st };
}

/**
 * Compile and manage timeline-driven City Kit props (`sceneSpec.items[]`) with joint animation and full carrier lifecycle.
 */
export function createSceneItems({ sceneSpec, figures, prefabsById, heroActorId = null, toonGrad = null, excludeFromOutline = null, scene, itemKit }) {
  const entries = [];
  const byName = new Map();
  const screens = [];

  for (let i = 0; i < (sceneSpec.items || []).length; i++) {
    const spec = sceneSpec.items[i];
    if (!spec?.id || spec.kit || spec.at) continue;
    const item = makeItem(itemKit, spec.id, { params: spec.params || {}, pose: spec.pose || {}, toonGrad });
    const wrapper = new THREE.Group();
    wrapper.name = `scene_item:${spec.name || spec.id}:${i}`;
    wrapper.add(item.group);
    scene.add(wrapper);
    if (spec.light || spec.params?.on) itemLight(item, { noInk: excludeFromOutline, ...(typeof spec.light === "object" ? spec.light : {}) });
    const scrSpec = spec.screen || (sceneSpec.screens || []).find((s) => s.item === spec.name || s.sceneItemIndex === i)?.show;
    if (scrSpec) {
      const scr = attachItemScreen(item, scrSpec, { excludeFromOutline });
      if (scr) screens.push(scr);
    }
    const entry = {
      name: spec.name || null,
      spec,
      item,
      wrapper,
      states: normalizeAttachStates(spec),
      active: null,
    };
    if (spec.id === "riot_shield") {
      entry.loops = shieldLoops(item.group, item.anchor("mount_back").pos);
    }
    entries.push(entry);
    if (entry.name) byName.set(entry.name, entry);
    // Take over native rig gear if scene.items explicitly manages pistol or riot_shield for an actor
    if (spec.id === "pistol" || spec.id === "riot_shield") {
      for (const st of entry.states) {
        if (!st.actor || (st.mode && st.mode !== "hand" && st.mode !== "stow" && st.mode !== "holster")) continue;
        const fig = figures.get(st.actor);
        if (!fig) continue;
        if (spec.id === "pistol") {
          fig._itemManagedPistol = true;
          if (fig.pistolGroup) fig.pistolGroup.visible = false;
          if (fig.holsterAnchor) fig.holsterAnchor.visible = false;
        } else if (spec.id === "riot_shield") {
          fig._itemManagedShield = true;
          if (fig.shieldGroup) fig.shieldGroup.visible = false;
        }
      }
    }
  }

  // An archived scene can pair a right-hand shield with a left-hand prop.
  // Resolve that pair once, before the hand scheduler reads these states.
  const switched = new Set();
  for (const {spec} of entries) {
    if (spec.id !== "riot_shield") continue;
    for (const s of spec.attach ?? [spec]) if (s.actor && s.hand === "R") switched.add(s.actor);
  }
  for (const {spec, states} of entries) {
    if (spec.id === "riot_shield") continue;
    for (const s of states) {
      if (s.mode !== "hand" || s.hand !== "L" || !switched.has(s.actor)) continue;
      s.hand = "R";
      if (s.grip === "grip_l") s.grip = "grip_r";
    }
  }

  function update(t) {
    for (const entry of entries) {
      const { spec, item, wrapper, states } = entry;
      const inWindow = (spec.showAt == null || t >= spec.showAt) && (spec.hideAt == null || t < spec.hideAt);
      if (!inWindow || !states.length || t < states[0].t) {
        wrapper.visible = false;
        entry.active = null;
        if (heroActorId) setHeroLayerFlag(wrapper, false);
        continue;
      }

      // Apply keyframed joints first so joint-mounted anchors (fore_end, break, lid) reflect frame pose
      if (spec.joints) evalItemJoints(item, spec.joints, t);
      if (item._itemLight) {
        const on = evalLightOn(spec.light, t);
        item._itemLight.light.visible = on;
        if (item._itemLight.beam) item._itemLight.beam.visible = on;
      }

      let idx = 0;
      for (let k = 0; k < states.length; k++) {
        if (t >= states[k].t) idx = k;
        else break;
      }
      const cur = states[idx];
      const prev = idx > 0 ? states[idx - 1] : null;
      const curPose = resolveStateWorldPose(entry, cur, figures, prefabsById);
      if (!curPose) {
        wrapper.visible = false;
        entry.active = null;
        if (heroActorId) setHeroLayerFlag(wrapper, false);
        continue;
      }

      wrapper.visible = true;
      if (spec.id === "riot_shield" && placeShield(entry, figures.get(cur.actor), cur, prev, t)) {
        if (heroActorId) setHeroLayerFlag(wrapper, cur.actor === heroActorId);
        continue;
      }
      let blendK = 1;
      if (prev && cur.blend > 0 && t < cur.t + cur.blend) {
        const prevPose = resolveStateWorldPose(entry, prev, figures, prefabsById);
        if (prevPose) {
          const u = THREE.MathUtils.clamp((t - cur.t) / cur.blend, 0, 1);
          blendK = u * u * (3 - 2 * u);
          wrapper.position.copy(prevPose.pos).lerp(curPose.pos, blendK);
          wrapper.quaternion.copy(prevPose.quat).slerp(curPose.quat, blendK);
          if (prevPose.hand && prevPose.hand === curPose.hand && prevPose.actor === curPose.actor) {
            // Interpolate the local contact before rotating it. Linear world
            // translation cuts through the hand when a long prop turns.
            const fig = figures.get(curPose.actor), hand = curPose.hand;
            const joint = fig["hand" + hand];
            const grip = itemGrip(fig,hand,item,cur);
            const pivot = new THREE.Vector3(...(grip?.pos ?? FIST[hand])).applyMatrix4(joint.matrixWorld);
            const local = pose => pivot.clone().sub(pose.pos).applyQuaternion(pose.quat.clone().invert());
            const offset = local(prevPose).lerp(local(curPose), blendK).applyQuaternion(wrapper.quaternion);
            wrapper.position.copy(pivot).sub(offset);
          }
        } else {
          wrapper.position.copy(curPose.pos);
          wrapper.quaternion.copy(curPose.quat);
        }
      } else {
        wrapper.position.copy(curPose.pos);
        wrapper.quaternion.copy(curPose.quat);
      }
      if (heroActorId) setHeroLayerFlag(wrapper, !!curPose.actor && curPose.actor === heroActorId);
      entry.active = { ...curPose, blendK, state: cur };
    }
    for (const scr of screens) scr.update(t);
  }

  function applyTwoHandAndHands(t, occupiedHands, ikSuppressed) {
    for (const entry of entries) {
      const fitted = poseItemHands(entry,figures,occupiedHands,t);
      const act = entry.active;
      if (!act || act.mode !== "hand" || !act.actor || !entry.wrapper.visible) continue;
      const fig = figures.get(act.actor);
      if (!fig || !fig.root?.visible) continue;
      const st = act.state || {};
      const hand = act.hand || "R";
      const supportHand = hand === "L" ? "R" : "L";

      // Main hand shape (if holding cleanly or near settled)
      const mainShape = st.shape ?? (entry.spec.id === "keys" ? "pinch" : entry.spec.id === "crate" ? "flat" : "grip");
      if (!fitted && mainShape && act.blendK >= 0.45 && fig.setHandSide) {
        try { fig.setHandSide(hand, mainShape); } catch { /* ignore */ }
      }

      // Two-hand IK onto grip_l / grip_r (disabled in "carry" stance unless explicitly requested)
      const thSpec = st.twoHand !== undefined ? st.twoHand : entry.spec.twoHand;
      let thW = thSpec === false ? 0
        : thSpec === true ? 1
        : (thSpec != null ? evalKeys(thSpec, t, 0) : (st.stance === "carry" ? 0 : (isAutoTwoHandItem(entry.item, !!st.aim) ? 1 : 0)));
      if (thW > 0.001 && act.blendK < 1) {
        const prev = entry.states[entry.states.indexOf(st) - 1];
        if (!prev?.twoHand || prev.mode !== "hand" || prev.actor !== act.actor || prev.hand !== hand) thW *= act.blendK;
      }
      if (thW <= 0.001) continue;
      if (occupiedHands.get(act.actor)?.has(supportHand)) continue;
      if (ikSuppressed.get(act.actor)?.has(supportHand)) continue;

      if (entry.spec.id === "crate") {
        fitCrateHands(fig, entry.item, thW);
        continue;
      }
      solveTwoHandItemIK(fig, entry.item, {
        mainHand: hand,
        weight: thW,
        supportGrip: st.supportGrip ?? entry.spec.supportGrip,
        supportShape: st.supportShape ?? entry.spec.supportShape,
        supportRoll: st.supportRoll ?? entry.spec.supportRoll ?? 0,
        respectPalm: st.respectPalm ?? entry.spec.respectPalm,
      });
    }
  }

  return {
    entries,
    byName,
    screens,
    update,
    applyTwoHandAndHands,
    getActiveItemForActor(actorId, anchorName = null) {
      for (const e of entries) {
        if (!e.wrapper.visible || !e.active || e.active.mode !== "hand" || e.active.actor !== actorId) continue;
        if (!anchorName || e.item.anchor(anchorName)) return e.item;
      }
      return null;
    },
    getItemByName(name) {
      return byName.get(name)?.item || null;
    },
  };
}

/**
 * Mount a live animated CanvasTexture onto a City Kit item's `screen` or `page` anchor
 * (phone, tablet, laptop, workstation, appliances, utility_panel, map, clipboard). Returns `{ mesh, update(t) }` or null.
 */
export function attachItemScreen(item, screenSpec, { excludeFromOutline = null, boost = 1.05 } = {}) {
  const a = item?.anchor?.("screen") || item?.anchor?.("page");
  if (!a || !screenSpec) return null;
  const [sw, sh] = a.size || [0.16, 0.10];
  const dir = new THREE.Vector3(...(a.dir || [0, 0, 1])).normalize();
  const upIn = new THREE.Vector3(...(a.up || [0, 1, 0])).normalize();
  const right = new THREE.Vector3().crossVectors(upIn, dir).normalize();
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  const orthoUp = new THREE.Vector3().crossVectors(dir, right).normalize();
  const basis = new THREE.Matrix4().makeBasis(right, orthoUp, dir);

  const resW = 512;
  const resH = Math.max(160, Math.round(resW * (sh / Math.max(0.02, sw))));
  const surf = createScreenSurface(screenSpec, { w: resW, h: resH, frameChrome: false, boost });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), surf.material);
  mesh.position.set(...a.pos).addScaledVector(dir, 0.0025);
  mesh.quaternion.setFromRotationMatrix(basis);
  mesh.name = "item_screen";
  const parent = item.innerNode?.(a.node ?? null) || item.group;
  parent.add(mesh);
  excludeFromOutline?.push(mesh);
  return { mesh, update: surf.update };
}
