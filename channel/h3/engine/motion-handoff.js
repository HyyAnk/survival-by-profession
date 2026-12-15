// H3 Wave 7 item hand-off & surface placement core (`scene.items[]` Wave 7 + `scene.placedItems[]` + `actor.motion.items[]`):
//   - Actions: `take`, `stow` (into bag/backpack or body mount), `put` (world or place+slot), `give` (actor-to-actor), `draw`, `grip2`
//   - Surface resting: items rest flush on world or place+slot surfaces (0 mm float / sink)
//   - Bag stowing: stowed items hide, bag `fill` param rises with pre-built seek-safe variants
//   - Clip timing: `t: "clip"` (or omitted) resolves to the actor's clip `grab` / `release` tag time
//   - Pure function of time t (100% seek-safe, deterministic, opt-in).
import * as THREE from "../vendor/three.module.js";
import {
  makeItem,
  itemLight,
  attachItemScreen,
  resolveBodyMount,
  solveTwoHandItemIK,
  getAnchorWorld,
  evalItemJoints,
  evalKeys,
  isAutoTwoHandItem,
} from "./items.js";
import { mountPockets } from "./loot-pockets.js";
import { prepareDrop } from "./loot-drop.js";
import { makePack, packPose, updatePack } from "./loot-pack.js";
import { fitLootContacts } from "./loot-contact.js";
import { createItemKeys, resolveClipTagTime } from "./item-keys.js";
import { trackEvents } from "./motion-track.js";
import { addRestraintState, isWorn, legacyWristTransfer, restraintErrors, restraintTime, wornState } from "./restraint-state.js";
import { createRestraintFit } from "./restraint-fit.js";
import { FIST, itemGrip, poseItemHands } from "./item-hands.js";

const HERO_LAYER = 7;

const _vTmp = new THREE.Vector3();
const _vPos = new THREE.Vector3();
const _aLocPos = new THREE.Vector3();
const _qTmp = new THREE.Quaternion();
const _qTmp2 = new THREE.Quaternion();
const _eTmp = new THREE.Euler();
const _matTmp = new THREE.Matrix4();
const _scaleTmp = new THREE.Vector3();

/** Built-in local slot coordinates [x, y, z] (or { pos, joint }) for City Kit fixtures. */
const FIXTURE_SLOTS = {
  "furniture:shop_shelf": {
    0: { pos: [0, 0.14, 0.32] },
    shelf_0: { pos: [0, 0.14, 0.32] },
    bottom: { pos: [0, 0.14, 0.32] },
    1: { pos: [0, 0.572, 0.28] },
    shelf_1: { pos: [0, 0.572, 0.28] },
    2: { pos: [0, 0.975, 0.24] },
    shelf_2: { pos: [0, 0.975, 0.24] },
    mid: { pos: [0, 0.975, 0.24] },
    3: { pos: [0, 1.312, 0.20] },
    shelf_3: { pos: [0, 1.312, 0.20] },
    4: { pos: [0, 1.66, 0.16] },
    shelf_4: { pos: [0, 1.66, 0.16] },
    top: { pos: [0, 1.66, 0.16] },
  },
  "furniture:table": {
    0: { pos: [0, 0.75, 0] },
    top: { pos: [0, 0.75, 0] },
    1: { pos: [-0.35, 0.75, 0.10] },
    2: { pos: [0.35, 0.75, 0.10] },
  },
  "furniture:desk": {
    0: { pos: [0, 0.75, 0] },
    top: { pos: [0, 0.75, 0] },
    1: { pos: [-0.35, 0.75, 0.10] },
    drawer_1: { pos: [0.44, 0.57, 0.12], joint: "drawer_1" },
    drawer: { pos: [0.44, 0.57, 0.12], joint: "drawer_1" },
  },
  "furniture:filing_cabinet": {
    0: { pos: [0, 1.30, 0] },
    top: { pos: [0, 1.30, 0] },
    1: { pos: [0, 1.005, 0.12], joint: "drawer_1" },
    drawer_1: { pos: [0, 1.005, 0.12], joint: "drawer_1" },
    drawer: { pos: [0, 1.005, 0.12], joint: "drawer_1" },
  },
  "furniture:bookcase": {
    0: { pos: [0, 0.08, 0.04] },
    1: { pos: [0, 0.425, 0.04] },
    2: { pos: [0, 0.745, 0.04] },
    mid: { pos: [0, 0.745, 0.04] },
    3: { pos: [0, 1.065, 0.04] },
    4: { pos: [0, 1.405, 0.04] },
    5: { pos: [0, 1.90, 0] },
    top: { pos: [0, 1.90, 0] },
  },
  "furniture:chair": {
    0: { pos: [0, 0.482, 0.02] },
    seat: { pos: [0, 0.482, 0.02] },
  },
  "furniture:sofa": {
    0: { pos: [0, 0.42, 0.11] },
    seat: { pos: [0, 0.42, 0.11] },
  },
  "furniture:bed": {
    0: { pos: [0, 0.455, 0.05] },
    top: { pos: [0, 0.455, 0.05] },
  },
  "furniture:wardrobe": {
    0: { pos: [0, 0.08, 0.04] },
    1: { pos: [0, 1.585, 0.04] },
    top: { pos: [0, 2.00, 0] },
  },
  "appliances:fridge": {
    0: { pos: [0, 0.616, 0.05] },
    1: { pos: [0, 0.902, 0.05] },
    2: { pos: [0, 1.172, 0.05] },
    3: { pos: [0, 1.442, 0.05] },
  },
};

function toEuler(rot, yaw, deg = false) {
  const k = deg ? Math.PI / 180 : 1;
  if (Array.isArray(rot)) return new THREE.Euler((rot[0] || 0) * k, (rot[1] || 0) * k, (rot[2] || 0) * k, "XYZ");
  if (yaw != null) return new THREE.Euler(0, Number(yaw) * k, 0, "YXZ");
  return new THREE.Euler(0, 0, 0);
}

function handBasisMatrix(hand, rollDeg = 0) {
  const A2 = new THREE.Vector3(0, 0, 1);
  const P2 = new THREE.Vector3(hand === "L" ? -1 : 1, 0, 0);
  const C2 = new THREE.Vector3().crossVectors(A2, P2);
  const Mh = new THREE.Matrix4().makeBasis(A2, P2, C2);
  if (rollDeg) Mh.premultiply(new THREE.Matrix4().makeRotationZ((rollDeg * Math.PI) / 180));
  return Mh;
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

function getAnchorInItemGroup(item, name, outPos = new THREE.Vector3(), outQuat = null) {
  const a = item?.anchor?.(name);
  const node = item?.anchorNodes?.[name];
  if (node && item?.group) {
    item.group.updateWorldMatrix(true, false);
    node.updateWorldMatrix(true, false);
    _matTmp.copy(item.group.matrixWorld).invert().multiply(node.matrixWorld);
    _matTmp.decompose(outPos, _qTmp, _scaleTmp);
    if (outQuat) outQuat.copy(_qTmp);
    return a;
  }
  if (!a) {
    outPos.set(0, 0, 0);
    if (outQuat) outQuat.identity();
    return null;
  }
  outPos.set(...(a.pos || [0, 0, 0]));
  if (outQuat) {
    const vA = new THREE.Vector3(...(a.axis || a.dir || [0, 0, 1])).normalize();
    const vP = new THREE.Vector3(...(a.palm || a.up || (Math.abs(vA.y) < 0.9 ? [0, 1, 0] : [1, 0, 0])));
    vP.addScaledVector(vA, -vP.dot(vA)).normalize();
    const vC = new THREE.Vector3().crossVectors(vA, vP).normalize();
    outQuat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(vA, vP, vC));
  }
  return a;
}

function setHeroLayerFlag(group, enabled) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (enabled) o.layers.enable(HERO_LAYER);
    else o.layers.disable(HERO_LAYER);
  });
}

/**
 * Compute exact Y lift (`-minY`) so an item rests cleanly on a horizontal surface without floating or sinking.
 */
export function surfaceRestOffset(item, localQuat = null) {
  const r = item?.result?.r || item?.result;
  if (!r) return 0;
  const q = localQuat;
  const isIdentity = !q || (Math.abs(q.x) < 1e-5 && Math.abs(q.y) < 1e-5 && Math.abs(q.z) < 1e-5);
  if (isIdentity && r.bbox) return -r.bbox.min[1];

  let minY = Infinity;
  const parts = r.parts;
  if (Array.isArray(parts) && parts.length) {
    for (const part of parts) {
      if (!part?.tris?.length) continue;
      for (const v of part.tris) {
        _vTmp.set(v[0], v[1], v[2]);
        if (q) _vTmp.applyQuaternion(q);
        if (_vTmp.y < minY) minY = _vTmp.y;
      }
    }
  }
  if (!Number.isFinite(minY) && r.bbox) {
    const [x0, y0, z0] = r.bbox.min;
    const [x1, y1, z1] = r.bbox.max;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
      _vTmp.set(x, y, z);
      if (q) _vTmp.applyQuaternion(q);
      if (_vTmp.y < minY) minY = _vTmp.y;
    }
  }
  return Number.isFinite(minY) ? -minY : 0;
}

/**
 * Resolve world surface position & orientation of `(placeId, slotKey)`.
 * Supports `scene.placedItems`, `world.prefabs` (`kit_item` or custom furniture), and `scene.items`.
 */
export function resolvePlaceSlot(placeId, slotKey, { placesById, prefabsById, itemsById, placeSpecsById } = {}) {
  const pObj = placesById?.get(placeId) || prefabsById?.get(placeId) || itemsById?.get(placeId);
  if (!pObj) return null;
  const pRoot = pObj.group || pObj.wrapper || pObj.mesh || pObj.object || pObj.objects?.[0] || pObj;
  if (!pRoot) return null;
  pRoot.updateMatrixWorld(true);

  const pSpec = placeSpecsById?.get(placeId) || pObj.spec || null;
  const key = slotKey != null ? String(slotKey) : "top";
  const rawSlot = pObj.slots?.[slotKey] ?? pObj.slots?.[key] ?? pSpec?.slots?.[slotKey] ?? pSpec?.slots?.[key] ?? null;

  let slotDef = null;
  if (Array.isArray(rawSlot)) {
    slotDef = { pos: [rawSlot[0] || 0, rawSlot[1] || 0, rawSlot[2] || 0], yaw: rawSlot[3] ?? null };
  } else if (rawSlot && typeof rawSlot === "object") {
    slotDef = rawSlot;
  }

  if (!slotDef && pObj.item) {
    const itemId = pObj.item.meta?.id || pSpec?.item || pSpec?.kit?.id || "";
    const variant = pObj.item.params?.variant || pSpec?.params?.variant || pSpec?.kit?.variant || "";
    const table = FIXTURE_SLOTS[`${itemId}:${variant}`];
    if (table) slotDef = table[slotKey] ?? table[key] ?? null;
  }

  // Fallback to kit item anchor
  if (!slotDef && pObj.item?.anchor?.(key)) {
    const aPos = new THREE.Vector3();
    const aQuat = new THREE.Quaternion();
    getAnchorWorld(pObj.item, key, aPos, aQuat);
    return { pos: aPos, quat: pRoot.getWorldQuaternion(new THREE.Quaternion()) };
  }

  // Fallback to top surface height
  if (!slotDef) {
    const topY = pObj.topY ?? pObj.item?.result?.r?.bbox?.max?.[1] ?? pSpec?.size?.[1] ?? 0;
    slotDef = { pos: [0, topY, 0] };
  }

  const refNode = (slotDef.joint || slotDef.node) && pObj.item?.innerNode
    ? (pObj.item.innerNode(slotDef.joint || slotDef.node) || pRoot)
    : pRoot;
  refNode.updateMatrixWorld(true);

  const localPos = new THREE.Vector3(...(slotDef.pos || [0, 0, 0]));
  const worldPos = localPos.applyMatrix4(refNode.matrixWorld);
  const localQuat = new THREE.Quaternion().setFromEuler(toEuler(slotDef.rot, slotDef.yaw, !!slotDef.deg));
  const worldQuat = refNode.getWorldQuaternion(new THREE.Quaternion()).multiply(localQuat);
  return { pos: worldPos, quat: worldQuat };
}

function buildPlacedItem(spec, { itemKit, toonGrad, excludeFromOutline, colliders, scene }) {
  const kitId = spec.kit?.id || spec.item;
  if (!kitId) return null;
  const params = { ...(spec.kit?.variant ? { variant: spec.kit.variant } : {}), ...(spec.kit?.params || {}), ...(spec.params || {}) };
  const pose = { ...(spec.kit?.pose || {}), ...(spec.pose || {}) };
  const item = makeItem(itemKit, kitId, { params, pose, lod: spec.lod ?? 0, toonGrad });
  const pos = spec.pos || [0, 0, 0];
  const rotY = spec.rotY ?? (spec.yaw != null ? (spec.deg ? (spec.yaw * Math.PI) / 180 : spec.yaw) : 0);
  const scale = spec.scale ?? 1;

  item.group.position.set(pos[0], pos[1], pos[2]);
  if (rotY) item.group.rotation.y = rotY;
  if (scale !== 1) item.group.scale.setScalar(scale);
  scene?.add(item.group);

  let scr = null;
  if (spec.screen || spec.show) {
    scr = attachItemScreen(item, spec.screen || spec.show, { excludeFromOutline });
  }
  if (spec.light || params.on) {
    itemLight(item, { noInk: excludeFromOutline, ...(typeof spec.light === "object" ? spec.light : {}) });
  }

  const b = item.result?.bbox || item.result?.r?.bbox;
  const topY = b ? b.max[1] * scale : (spec.size?.[1] ?? 0.75);
  if (colliders && spec.collider !== false && b) {
    const sx = (b.max[0] - b.min[0]) * scale;
    const sy = (b.max[1] - b.min[1]) * scale;
    const sz = (b.max[2] - b.min[2]) * scale;
    const lx = (b.min[0] + b.max[0]) * 0.5 * scale;
    const ly = (b.min[1] + b.max[1]) * 0.5 * scale;
    const lz = (b.min[2] + b.max[2]) * 0.5 * scale;
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    const wx = pos[0] + lx * cosR + lz * sinR;
    const wy = pos[1] + ly;
    const wz = pos[2] - lx * sinR + lz * cosR;
    const variant = params.variant || "";
    const defaultKind = (kitId === "furniture" && /^(table|desk|chair|office_chair|sofa|bed)$/.test(variant)) ? "surface" : "solid";
    const colKind = typeof spec.collider === "string" ? spec.collider : defaultKind;
    const cid = spec.id || `placed_${kitId}`;
    if (sx > 0.02 && sy > 0.02 && sz > 0.02) {
      if (colKind === "surface") {
        const rw = Math.abs(cosR) * sx + Math.abs(sinR) * sz;
        const rd = Math.abs(sinR) * sx + Math.abs(cosR) * sz;
        colliders.setBox(cid, [wx, wy, wz], [rw, sy, rd], "surface");
      } else if (Math.abs(rotY) > 0.01) {
        colliders.setObb(cid, [wx, wy, wz], [sx * 0.5, sy * 0.5, sz * 0.5], rotY);
      } else {
        colliders.setBox(cid, [wx, wy, wz], [sx, sy, sz], "solid");
      }
    }
  }

  return { id: spec.id, spec, group: item.group, item, topY, slots: spec.slots || null, scr };
}

function initialStateFromAt(at, fallbackActor) {
  if (!at || typeof at !== "object") return { t: 0, mode: "hidden" };
  if (at.world) {
    return { t: 0, mode: "world", world: at.world, rot: at.rot, deg: at.deg, rest: at.rest !== false };
  }
  if (at.place != null) {
    return { t: 0, mode: "place", place: at.place, slot: at.slot ?? "top", offset: at.offset, yaw: at.yaw, rot: at.rot, deg: at.deg, rest: at.rest !== false };
  }
  if (at.pocket) return {t:0, mode:"in_pocket", actor:at.actor, pocket:at.pocket};
  if (at.mount) {
    return { t: 0, mode: "stow", actor: at.actor || fallbackActor, mount: at.mount, grip: at.grip, offset: at.offset, rot: at.rot, yaw: at.yaw, deg: at.deg };
  }
  if (at.wrists || at.restraint) return wornState(at, 0);
  if (at.actor) {
    return {
      t: 0, mode: "hand", actor: at.actor, hand: at.hand || "R",
      grip: at.grip, roll: at.roll, hang: at.hang, aim: at.aim, aimPitch: at.aimPitch,
      shape: at.shape, stance: at.stance, twoHand: at.twoHand,
    };
  }
  if (at.item) {
    return { t: 0, mode: "in_bag", bag: at.item, fillDelta: at.fill };
  }
  return { t: 0, mode: "hidden" };
}

function resolveEventTime(ev, track, kind, cursorT) {
  if (ev.t != null && ev.t !== "clip") return Number(ev.t);
  const tag = resolveClipTagTime(track, kind, {
    clipName: ev.clip || null,
    hand: ev.hand || null,
    clipStart: ev.clipStart,
    after: ev.clipStart == null ? cursorT : -1e-6,
  });
  if (!tag && ev.clipStart != null) {
    throw new Error(`[ITEM_TIMING] ${ev.item} ${ev.act} missing ${kind} on ${ev.clip} at ${ev.clipStart}`);
  }
  return tag ? tag.t : Math.max(0, cursorT);
}

function resolveWave7StatePose(entry, st, ctx) {
  const { figures, placesById, prefabsById, itemsById, placeSpecsById } = ctx;
  const item = entry.item;
  const mode = st.mode;
  if (!mode || mode === "hidden" || mode === "in_bag") return null;

  if (mode === "world") {
    const w = st.world || [0, 0, 0, 0];
    const quat = new THREE.Quaternion().setFromEuler(toEuler(st.rot, w[3] ?? st.yaw, !!st.deg));
    const lift = st.rest === false ? 0 : surfaceRestOffset(item, quat);
    const pos = new THREE.Vector3(w[0] || 0, (w[1] || 0) + lift, w[2] || 0);
    return { pos, quat, actor: null, hand: null, mode };
  }

  if (mode === "place") {
    const slot = resolvePlaceSlot(st.place, st.slot, { placesById, prefabsById, itemsById, placeSpecsById });
    if (!slot) return null;
    const localQuat = new THREE.Quaternion().setFromEuler(toEuler(st.rot, st.yaw, !!st.deg));
    const quat = slot.quat.clone().multiply(localQuat);
    const lift = st.rest === false ? 0 : surfaceRestOffset(item, localQuat);
    const pos = slot.pos.clone();
    pos.y += lift;
    if (Array.isArray(st.offset)) {
      _vTmp.set(st.offset[0] || 0, st.offset[1] || 0, st.offset[2] || 0).applyQuaternion(slot.quat);
      pos.add(_vTmp);
    }
    return { pos, quat, actor: null, hand: null, mode };
  }

  const fig = figures.get(st.actor);
  if (!fig || !fig.root?.visible) return null;
  fig.root.updateMatrixWorld(true);

  if (isWorn(st)) return entry.fit.pose(fig, st);
  if (mode === "stow" || mode === "holster") {
    const def = resolveBodyMount(fig, item, st.mount || "holster", { forceBack: !!st.forceBack });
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

  const gripName = st.grip
    || (st.stance === "carry" && item.anchor("grip_carry") ? "grip_carry" : null)
    || (hand === "L" ? (item.anchor("grip_l") ? "grip_l" : "grip_r") : "grip_r");
  const a = item.anchor(gripName) || { pos: [0, 0, 0], axis: [0, 0, 1], palm: [1, 0, 0] };
  const doHang = st.hang == null ? (item.meta?.hang === true || /bag|bucket|lantern|jerrycan|case/i.test(item.meta?.id || "")) : !!st.hang;
  const doAim = !!st.aim;

  const fit = itemGrip(fig,hand,item,st);
  const fistWorldPos = new THREE.Vector3(...(fit?.pos ?? FIST[hand])).applyMatrix4(handNode.matrixWorld);
  let itemWorldQuat;
  if (doHang || doAim) {
    fig.root.getWorldQuaternion(_qTmp);
    _eTmp.setFromQuaternion(_qTmp, "YXZ");
    const pitch = doAim ? ((st.aimPitch ?? 12) * Math.PI) / 180 : 0;
    itemWorldQuat = new THREE.Quaternion().setFromEuler(_eTmp.set(pitch, _eTmp.y + (st.hangYaw ?? 0), 0, "YXZ"));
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
  getAnchorInItemGroup(item, gripName, _aLocPos);
  const pos = fistWorldPos.sub(_aLocPos.clone().applyQuaternion(itemWorldQuat));
  return { pos, quat: itemWorldQuat, actor: st.actor, hand, mode, grip: gripName, state: st };
}

/**
 * Compile and manage Wave 7 placed items, movable `scene.items[]` (`{ id, kit, at }`),
 * actor `motion.items[]` hand-offs, bag fill levels, two-hand `grip2` IK, and `scene.itemKeys[]`.
 */
export function createWave7Items({
  sceneSpec, world, figures, prefabsById, motionTracks, sceneItems, itemsApi, itemKit,
  colliders = null, heroActorId = null, toonGrad = null, excludeFromOutline = null, scene = null,
} = {}) {
  const placedSpecs = sceneSpec?.placedItems || [];
  const rawItems = sceneSpec?.items || [];
  const wave7ItemSpecs = rawItems.filter((x) => x && (x.kit || x.at));
  const actorSpecs = sceneSpec?.actors || {};
  const hasActorItems = Object.values(actorSpecs).some((a) => a?.motion?.items?.length);
  const hasItemKeys = (sceneSpec?.itemKeys || []).length > 0;

  if (!placedSpecs.length && !wave7ItemSpecs.length && !hasActorItems && !hasItemKeys) {
    return {
      hasWave7: false,
      placesById: new Map(),
      itemsById: new Map(),
      entries: [],
      grip2Windows: [],
      itemKeys: { hasKeys: false, tracks: [], update() {} },
      update() {},
      markOccupiedHands() {},
      applyTwoHandAndHands() {},
      getStateAt: () => null,
    };
  }

  const errors = restraintErrors(sceneSpec);
  if (errors.length) throw new Error("[RESTRAINT] " + errors.join(", "));

  // Index world.prefabs specs for slot metadata
  const placeSpecsById = new Map();
  for (const pf of world?.prefabs || []) {
    if (pf?.id) placeSpecsById.set(pf.id, pf);
  }

  // 1. Build `scene.placedItems[]`
  const placesById = new Map();
  const placedScreens = [];
  for (const sp of placedSpecs) {
    if (!sp?.id) continue;
    placeSpecsById.set(sp.id, sp);
    const built = buildPlacedItem(sp, { itemKit, toonGrad, excludeFromOutline, colliders, scene });
    if (built) {
      placesById.set(sp.id, built);
      if (built.scr) placedScreens.push(built.scr);
    }
  }

  // 2. Build Wave 7 `scene.items[]` entries
  const entries = [];
  const itemsById = new Map();
  const screens = [];

  for (let i = 0; i < wave7ItemSpecs.length; i++) {
    const spec = wave7ItemSpecs[i];
    const id = spec.id || spec.name;
    const kitId = spec.kit?.id || spec.id;
    if (!id || !kitId) continue;
    const params = { ...(spec.kit?.variant ? { variant: spec.kit.variant } : {}), ...(spec.kit?.params || {}), ...(spec.params || {}) };
    const pose = { ...(spec.kit?.pose || {}), ...(spec.pose || {}) };
    const item = spec.packPath ? makePack(params,toonGrad) : makeItem(itemKit, kitId, { params, pose, lod: spec.lod ?? 0, toonGrad });
    const wrapper = new THREE.Group();
    wrapper.name = `w7_item:${id}`;
    wrapper.add(item.group);
    scene?.add(wrapper);

    if (spec.light || params.on) {
      itemLight(item, { noInk: excludeFromOutline, ...(typeof spec.light === "object" ? spec.light : {}) });
    }
    const scrSpec = spec.screen || (sceneSpec.screens || []).find((s) => s.item === id)?.show;
    if (scrSpec) {
      const scr = attachItemScreen(item, scrSpec, { excludeFromOutline });
      if (scr) screens.push(scr);
    }

    const entry = {
      id,
      spec,
      kitId,
      baseParams: params,
      pose,
      item,
      wrapper,
      states: [],
      active: null,
      fillWeight: spec.fillWeight ?? 0.35,
      isBag: kitId === "bag",
      baseFill: Number(params.fill ?? 0),
      fill: Number(params.fill ?? 0),
      bagVariants: null,
    };
    entries.push(entry);
    itemsById.set(id, entry);
  }

  // 3. Compile `actor.motion.items[]` events + clip tags into per-item state timelines & `grip2` windows
  const grip2Windows = [];
  const rawEvents = [];

  for (const [actorId, actorSpec] of Object.entries(actorSpecs)) {
    const list = actorSpec?.motion?.items;
    if (!Array.isArray(list) || !list.length) continue;
    const track = motionTracks?.get(actorId) || null;
    let grabCursor = -1e-6;
    let releaseCursor = -1e-6;
    let anyCursor = -1e-6;
    let markers;

    for (let idx = 0; idx < list.length; idx++) {
      const ev = list[idx];
      if (!ev || !ev.act || !ev.item) continue;
      const act = String(ev.act);
      const isGrabKind = act === "take" || act === "draw" || act === "grip2";
      let t;
      if (ev.t != null && ev.t !== "clip") {
        t = Number(ev.t);
      } else if (act === "bind" || act === "unbind") {
        markers ??= track ? trackEvents(track) : [];
        t = restraintTime(ev, markers, releaseCursor);
      } else {
        const cursor = isGrabKind ? grabCursor : releaseCursor;
        t = resolveEventTime(ev, track, isGrabKind ? "grab" : "release", Math.max(cursor, anyCursor));
      }
      if (isGrabKind) grabCursor = t + 1e-4;
      else releaseCursor = t + 1e-4;
      anyCursor = t;

      const legacy = legacyWristTransfer(ev, itemsById.get(ev.item)?.spec, actorSpecs, actorId, t);
      if (legacy) {
        markers ??= track ? trackEvents(track) : [];
        const cinch = markers.findLast(e => e.name === "zip_cinch" && e.t <= t && e.t >= t - 0.6);
        if (cinch) t = cinch.t;
      }
      rawEvents.push({ ...ev, act: legacy ? "bind" : act, actor: actorId, t, _order: rawEvents.length });
    }
  }

  rawEvents.sort((a, b) => a.t - b.t || a._order - b._order);

  // Seed initial state from `spec.at` for each item
  for (const entry of entries) {
    if (entry.spec.at) {
      entry.states.push({ ...initialStateFromAt(entry.spec.at, null), _i: -1 });
    } else {
      const firstEv = rawEvents.find((e) => e.item === entry.id);
      if (firstEv?.act === "draw" && firstEv.from?.mount) {
        entry.states.push({ t: 0, mode: "stow", actor: firstEv.actor, mount: firstEv.from.mount, _i: -1 });
      } else if (firstEv?.act === "take" && firstEv.from) {
        entry.states.push({ ...initialStateFromAt(firstEv.from, firstEv.actor), t: 0, _i: -1 });
      } else {
        entry.states.push({ t: 0, mode: "hidden", _i: -1 });
      }
    }
  }

  // Append actor events onto item timelines & grip2 windows
  for (const ev of rawEvents) {
    const entry = itemsById.get(ev.item);
    if (!entry) continue;
    const act = ev.act;
    const hand = ev.hand || "R";

    if (act === "bind" || act === "unbind") {
      addRestraintState(entry, ev);
    } else if (act === "take" || act === "draw") {
      entry.states.push({
        t: ev.t,
        mode: "hand",
        actor: ev.actor,
        hand,
        grip: ev.grip,
        roll: ev.roll,
        hang: ev.hang,
        hangYaw: ev.hangYaw,
        aim: ev.aim,
        aimPitch: ev.aimPitch,
        shape: ev.shape,
        stance: ev.stance,
        twoHand: ev.twoHand,
        _i: ev._order,
      });
    } else if (act === "put") {
      if (ev.to?.place != null) {
        entry.states.push({
          t: ev.t,
          mode: "place",
          place: ev.to.place,
          slot: ev.to.slot ?? "top",
          offset: ev.to.offset,
          yaw: ev.to.yaw,
          rot: ev.to.rot,
          deg: ev.to.deg,
          rest: ev.to.rest !== false,
          _i: ev._order,
        });
      } else {
        entry.states.push({
          t: ev.t,
          mode: "world",
          world: ev.to?.world || [0, 0, 0, 0],
          fall: ev.fall,
          rot: ev.to?.rot,
          deg: ev.to?.deg,
          rest: ev.to?.rest !== false,
          _i: ev._order,
        });
      }
    } else if (act === "stow") {
      if (ev.to?.pocket) {
        entry.states.push({ t:ev.t, mode:"in_pocket", actor:ev.actor, pocket:ev.to.pocket, _i:ev._order });
      } else if (ev.to?.item) {
        entry.states.push({
          t: ev.t,
          mode: "in_bag",
          bag: ev.to.item,
          fillDelta: ev.fill ?? entry.fillWeight,
          _i: ev._order,
        });
      } else if (ev.to?.backpack || ev.to?.mount === "backpack") {
        entry.states.push({ t: ev.t, mode: "hidden", stowedInBackpack: true, _i: ev._order });
      } else {
        entry.states.push({
          t: ev.t,
          mode: "stow",
          actor: ev.actor,
          mount: ev.to?.mount || "belt",
          grip: ev.grip,
          offset: ev.to?.offset,
          rot: ev.to?.rot,
          yaw: ev.to?.yaw,
          deg: ev.to?.deg,
          _i: ev._order,
        });
      }
    } else if (act === "give") {
      const toActor = ev.to?.actor;
      if (toActor) {
        entry.states.push({
          t: ev.t,
          mode: "hand",
          actor: toActor,
          hand: ev.to?.hand || "R",
          grip: ev.to?.grip ?? ev.grip,
          roll: ev.to?.roll ?? ev.roll,
          hang: ev.to?.hang ?? ev.hang,
          aim: ev.to?.aim ?? ev.aim,
          aimPitch: ev.to?.aimPitch ?? ev.aimPitch,
          shape: ev.to?.shape ?? ev.shape,
          stance: ev.to?.stance ?? ev.stance,
          _i: ev._order,
        });
      }
    } else if (act === "grip2") {
      let t1 = Infinity;
      if (ev.until === "clip") {
        const track = motionTracks?.get(ev.actor);
        const rel = resolveClipTagTime(track, "release", { clipName: ev.clip || null, hand, after: ev.t + 1e-4 });
        if (rel) t1 = rel.t;
      } else if (ev.until != null) {
        t1 = Number(ev.until);
      }
      grip2Windows.push({
        actor: ev.actor,
        itemId: ev.item,
        hand,
        anchor: ev.anchor || (hand === "L" ? "grip_l" : "grip_r"),
        t0: ev.t,
        t1,
        weight: ev.weight ?? 1,
        shape: ev.shape || "grip",
        roll: ev.roll ?? 0,
        respectPalm: ev.respectPalm,
      });
    } else if (act === "release2" || act === "ungrip2") {
      for (let k = grip2Windows.length - 1; k >= 0; k--) {
        const w = grip2Windows[k];
        if (w.actor === ev.actor && w.itemId === ev.item && (!ev.hand || w.hand === ev.hand) && w.t1 === Infinity && ev.t >= w.t0) {
          w.t1 = ev.t;
          break;
        }
      }
    }
  }

  for (const entry of entries) {
    entry.states.sort((a, b) => a.t - b.t || a._i - b._i);
    for (const [i,state] of entry.states.entries()) {
      if (!state.fall) continue;
      const prev = entry.states[i-1];
      state.dropPose = prepareDrop(entry,state,prev,motionTracks.get(prev?.actor),resolveWave7StatePose);
    }
    if (entry.states.some(isWorn)) entry.fit = createRestraintFit(entry);
  }

  // 4. Pre-build bag fill-level variants so bag `fill` rises cleanly and seek-safely
  function stateAtTime(entry, t) {
    const states = entry.states;
    if (!states.length || t < states[0].t) return null;
    let cur = states[0];
    for (let k = 1; k < states.length; k++) {
      if (t >= states[k].t) cur = states[k];
      else break;
    }
    return cur;
  }

  function computeBagFillAt(bagEntry, t) {
    let fill = bagEntry.baseFill;
    for (const other of entries) {
      if (other === bagEntry) continue;
      const st = stateAtTime(other, t);
      if (st?.mode === "in_bag" && st.bag === bagEntry.id) {
        fill += st.fillDelta ?? other.fillWeight ?? 0.35;
      }
    }
    fill = Math.max(0, Math.min(1, Math.round(fill * 100) / 100));
    const state = fill > 0.01 ? "full" : (bagEntry.baseParams.state || "empty");
    return { fill, state };
  }

  for (const entry of entries) {
    if (!entry.isBag) continue;
    const times = new Set([0]);
    for (const other of entries) {
      for (const st of other.states) {
        if (st.mode === "in_bag" || other.states.some((s) => s.mode === "in_bag" && s.bag === entry.id)) {
          times.add(Math.max(0, st.t));
        }
      }
    }
    const variants = new Map();
    const baseKey = `${entry.baseParams.state || "empty"}:${entry.baseFill.toFixed(2)}`;
    variants.set(baseKey, entry.item);
    for (const tCheck of times) {
      const { fill, state } = computeBagFillAt(entry, tCheck);
      const key = `${state}:${fill.toFixed(2)}`;
      if (variants.has(key)) continue;
      const vItem = entry.spec.packPath ? makePack({...entry.baseParams,fill},toonGrad) : makeItem(itemKit, entry.kitId, {
        params: { ...entry.baseParams, state, fill },
        pose: entry.pose,
        lod: entry.spec.lod ?? 0,
        toonGrad,
      });
      vItem.group.visible = false;
      entry.wrapper.add(vItem.group);
      variants.set(key, vItem);
    }
    entry.bagVariants = variants;
  }

  mountPockets(figures,entries,toonGrad);
  const contacts = rawEvents.filter(e => e.contact);

  // 5. Initialize `itemKeys` (`scene.itemKeys[]`)
  const itemKeys = createItemKeys({
    sceneSpec,
    motionTracks,
    placesById,
    prefabsById,
    itemsById,
    sceneItems,
  });

  const ctx = { figures, placesById, prefabsById, itemsById, placeSpecsById };

  function update(t) {
    // Joint keyframes first (so placed drawers/doors move before items in slots read them)
    itemKeys.update(t);
    for (const scr of placedScreens) scr.update(t);

    // Update bag fill levels deterministically
    for (const entry of entries) {
      if (!entry.isBag) continue;
      const { fill, state } = computeBagFillAt(entry, t);
      entry.fill = fill;
      const key = `${state}:${fill.toFixed(2)}`;
      const activeItem = entry.bagVariants?.get(key) || entry.item;
      if (entry.bagVariants) {
        for (const [k, vItem] of entry.bagVariants) {
          vItem.group.visible = k === key;
        }
      }
      entry.item = activeItem;
      if (entry.item?.params) {
        entry.item.params.fill = fill;
        entry.item.params.state = state;
      }
    }

    const samplePose = (entry,state) => entry.spec.packPath
      ? packPose(entry.spec, figures.get(entry.spec.packOwner), t)
      : resolveWave7StatePose(entry,state,ctx);
    if (contacts.length) fitLootContacts(contacts, t, ctx, (entry, slot) => {
      const state = slot.item ? stateAtTime(entry,t) : initialStateFromAt(slot);
      return state && samplePose(entry, state);
    }, getAnchorInItemGroup);

    // Position every Wave 7 scene item at time t
    for (const entry of entries) {
      const { spec, item, wrapper } = entry;
      const inWindow = (spec.showAt == null || t >= spec.showAt) && (spec.hideAt == null || t < spec.hideAt);
      const st = inWindow ? stateAtTime(entry, t) : null;
      entry.fit?.select(isWorn(st) ? st.site : null);
      if (!st || st.mode === "hidden" || st.mode === "in_bag" || st.mode === "in_pocket") {
        wrapper.visible = false;
        wrapper.position.set(0, 0, 0);
        wrapper.quaternion.identity();
        entry.active = st ? { mode: st.mode, bag: st.bag || null, state: st } : null;
        if (heroActorId) setHeroLayerFlag(wrapper, false);
        continue;
      }

      if (spec.joints) evalItemJoints(item, spec.joints, t);
      itemKeys.updateTarget?.(entry.id, t);

      if (spec.packPath) updatePack(entry,t);
      const pose = samplePose(entry, st);
      if (st.dropPose) st.dropPose(t,pose);
      if (!pose) {
        wrapper.visible = false;
        entry.active = null;
        if (heroActorId) setHeroLayerFlag(wrapper, false);
        continue;
      }

      wrapper.visible = true;
      wrapper.position.copy(pose.pos);
      wrapper.quaternion.copy(pose.quat);
      wrapper.updateMatrixWorld(true);
      if (spec.packPath) item.fitStraps(figures.get(spec.packOwner),pose.worn);

      if (heroActorId) setHeroLayerFlag(wrapper, !!pose.actor && pose.actor === heroActorId);
      entry.active = { ...pose, state: st };
    }

    for (const scr of screens) scr.update(t);
  }

  function markOccupiedHands(occupiedHands) {
    if (!occupiedHands) return;
    for (const entry of entries) {
      const active = entry.active;
      if (!entry.wrapper.visible || !active?.actor || !["hand", "wrists"].includes(active.mode)) continue;
      const id = active.actor;
      if (!occupiedHands.has(id)) occupiedHands.set(id, new Set());
      occupiedHands.get(id).add(active.hand || "R");
      if (active.mode === "wrists" && !active.state.rail) occupiedHands.get(id).add("L");
    }
  }

  function applyTwoHandAndHands(t, occupiedHands, ikSuppressed) {
    markOccupiedHands(occupiedHands);

    // 1. Primary hand shapes + auto twoHand on items that specify `twoHand`
    for (const entry of entries) {
      const fitted = poseItemHands(entry,figures,occupiedHands,t);
      const act = entry.active;
      if (!act || act.mode !== "hand" || !act.actor || !entry.wrapper.visible) continue;
      const fig = figures.get(act.actor);
      if (!fig || !fig.root?.visible) continue;
      const st = act.state || {};
      const hand = act.hand || "R";
      const supportHand = hand === "L" ? "R" : "L";

      const mainShape = st.shape ?? "grip";
      if (!fitted && mainShape && fig.setHandSide) {
        try { fig.setHandSide(hand, mainShape); } catch { /* ignore */ }
      }

      const thSpec = st.twoHand !== undefined ? st.twoHand : entry.spec.twoHand;
      const thW = thSpec === false ? 0
        : thSpec === true ? 1
        : (thSpec != null ? evalKeys(thSpec, t, 0) : (st.stance === "carry" ? 0 : (isAutoTwoHandItem(entry.item, !!st.aim) ? 1 : 0)));
      if (thW <= 0.001) continue;
      if (occupiedHands?.get(act.actor)?.has(supportHand)) continue;
      if (ikSuppressed?.get(act.actor)?.has(supportHand)) continue;
      if (solveTwoHandItemIK(fig, entry.item, { mainHand: hand, weight: thW, supportGrip: st.supportGrip, supportShape: st.supportShape, supportRoll: st.supportRoll ?? 0, respectPalm: st.respectPalm })) {
        if (occupiedHands) {
          if (!occupiedHands.has(act.actor)) occupiedHands.set(act.actor, new Set());
          occupiedHands.get(act.actor).add(supportHand);
        }
      }
    }

    // 2. Explicit `grip2` support-hand windows
    for (const w of grip2Windows) {
      if (t < w.t0 || t >= w.t1) continue;
      const entry = itemsById.get(w.itemId);
      if (!entry || !entry.wrapper.visible || entry.active?.mode !== "hand" || entry.active.actor !== w.actor) continue;
      const mainHand = entry.active.hand || "R";
      if (w.hand === mainHand) continue;
      if (occupiedHands?.get(w.actor)?.has(w.hand)) continue;
      if (ikSuppressed?.get(w.actor)?.has(w.hand)) continue;
      const fig = figures.get(w.actor);
      if (!fig || !fig.root?.visible) continue;
      if (solveTwoHandItemIK(fig, entry.item, {
        mainHand,
        weight: w.weight,
        supportGrip: w.anchor,
        supportShape: w.shape,
        supportRoll: w.roll,
        respectPalm: w.respectPalm,
      })) {
        fig.root.updateMatrixWorld(true);
        if (occupiedHands) {
          if (!occupiedHands.has(w.actor)) occupiedHands.set(w.actor, new Set());
          occupiedHands.get(w.actor).add(w.hand);
        }
      }
    }
  }

  return {
    hasWave7: true,
    placesById,
    itemsById,
    entries,
    grip2Windows,
    itemKeys,
    update,
    markOccupiedHands,
    applyTwoHandAndHands,
    getStateAt: (id, t) => {
      const entry = itemsById.get(id);
      return entry ? stateAtTime(entry, t) : null;
    },
    getItem: (id) => itemsById.get(id)?.item || placesById.get(id)?.item || null,
    getAnchorWorld(id, anchorName, outPos = new THREE.Vector3(), outQuat = null) {
      const item = itemsById.get(id)?.item || placesById.get(id)?.item;
      return item ? getAnchorWorld(item, anchorName, outPos, outQuat) : null;
    },
  };
}
