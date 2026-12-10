// H3 item loader (W7, docs/world-loader.md): City Kit v2 items (docs/item-models.md) in the engine —
//   makeItem()  an item as a three.js group with its joints (live setJoint) and its anchors,
//   holdItem()  puts a grip anchor (grip_r / grip_l / any grip_*) into a figure's fist (rig v2 / v3: fig.handR / fig.handL),
//   itemLight() a lamp at a `light` / `beam` point of an item that is on.
// The hand frame (rig v3 makeFist): the fist centre is ≈ [±0.012, -0.071, 0] under the hand joint, the thumb side is +Z,
// the palm faces +X on the right hand (−X on the left). A grip anchor says `axis` (little finger → thumb) and `palm`
// (handle → palm): the item is turned so axis → +Z and palm → ±X, and moved so the grip point sits in the fist.
import * as THREE from "../vendor/three.module.js";
import { buildItem } from "../../atlas/kit/item-three.js";
import { builtModels } from "./city.js";
import { createScreenSurface } from "./screens3d.js";

/** Load the item catalog + modules (browser). base = URL of channel/atlas/kit/ (ends with '/'). */
export async function loadItemKit(base) {
  const json = async (f) => (await fetch(base + f)).json();
  const [items, palette, wanted] = await Promise.all([json("items.json"), json("palette.json"), json("wanted.json")]);
  const LIB = {}, built = await builtModels(base);
  await Promise.all([...items.models, ...wanted.models].filter((w) => !built || built.has(w.id)).map(async (w) => { try { LIB[w.id] = await import(`${base}models/${w.id}.mjs`); } catch { /* not built yet */ } }));
  return { LIB, palette, catalog: Object.fromEntries(items.models.map((m) => [m.id, m])) };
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
  const it = buildItem(THREE, { mod, meta: mod.meta, palette: kit.palette, LIB: kit.LIB, toon, params, lod, pose });
  it.g.name = `item:${id}`;
  const anchors = Object.fromEntries((it.r.anchors || []).map((a) => [a.name, a]));
  return { group: it.g, setJoint: it.setJoint, part: it.part, anchors, anchor: (n) => anchors[n] || null, meta: mod.meta, params: it.p, result: it.r };
}

const FIST = { R: [0.012, -0.071, 0], L: [-0.012, -0.071, 0] };

/**
 * Put an item's grip into a fist. The item group is re-parented under fig.handR / fig.handL.
 * @param {object} fig     a figure from createFigure3 / createFigure (needs handR / handL)
 * @param {object} item    from makeItem
 * @param {object} [o]     { hand: 'R' | 'L', grip: anchor name (default grip_r on the right hand, grip_l or grip_r on the left),
 *                           roll: extra turn about the handle (deg), shape: hand shape to set (default 'grip' when the rig has it),
 *                           hang: true = the item hangs upright from the fist (bags, buckets, lanterns): its +Y stays world-up and it
 *                           turns with the body; call updateHeld(fig) after posing the figure each frame,
 *                           aim: true = the item points where the body faces (torches, cameras, spray): its +Z along the body's
 *                           heading, tipped down `aimPitch` degrees (default 12), grip in the fist; also re-solved by updateHeld }
 */
export function holdItem(fig, item, { hand = "R", grip = null, roll = 0, shape = "grip", hang = null, aim = false, aimPitch = 12 } = {}) {
  if (hang == null) hang = item.meta?.hang === true || /bag|bucket|lantern|jerrycan|case/i.test(item.meta?.id || "");
  const handNode = hand === "L" ? fig.handL : fig.handR;
  if (!handNode) throw new Error("holdItem: the figure has no hand joints");
  const name = grip || (hand === "L" ? (item.anchor("grip_l") ? "grip_l" : "grip_r") : "grip_r");
  const a = item.anchor(name) || { pos: [0, 0, 0], axis: [0, 0, 1], palm: [1, 0, 0] };
  // item-frame basis (axis, palm, axis × palm) → hand-frame basis (+Z, ±X, …)
  const A = new THREE.Vector3(...(a.axis || [0, 0, 1])).normalize();
  const Pm = new THREE.Vector3(...(a.palm || [1, 0, 0])); Pm.addScaledVector(A, -Pm.dot(A)).normalize();
  const C = new THREE.Vector3().crossVectors(A, Pm);
  const A2 = new THREE.Vector3(0, 0, 1), P2 = new THREE.Vector3(hand === "L" ? -1 : 1, 0, 0), C2 = new THREE.Vector3().crossVectors(A2, P2);
  const Mi = new THREE.Matrix4().makeBasis(A, Pm, C), Mh = new THREE.Matrix4().makeBasis(A2, P2, C2);
  const R = new THREE.Matrix4().multiplyMatrices(Mh, Mi.clone().transpose());
  if (roll) R.premultiply(new THREE.Matrix4().makeRotationZ((roll * Math.PI) / 180));
  // the hand node carries the figure's scale: undo it so the item keeps its real size in metres
  handNode.updateWorldMatrix(true, false);
  const ws = new THREE.Vector3(); handNode.getWorldScale(ws);
  const holder = new THREE.Group(); holder.name = `hold:${hand}:${name}`;
  holder.position.set(...FIST[hand]);
  holder.scale.setScalar(1 / (ws.x || 1));
  const inner = item.group;
  if (hang || aim) {   // grip point in the fist; the item upright (hang) or pointing ahead (aim), turned with the body (updateHeld)
    inner.quaternion.identity(); inner.position.set(-a.pos[0], -a.pos[1], -a.pos[2]);
    holder.userData.hang = { root: fig.root, hand: handNode, pitch: aim ? (aimPitch * Math.PI) / 180 : 0 };
  } else {
    inner.quaternion.setFromRotationMatrix(R);
    inner.position.copy(new THREE.Vector3(...a.pos).applyMatrix4(R).multiplyScalar(-1));
  }
  holder.add(inner); handNode.add(holder);
  (fig.heldItems ||= []).push(holder);
  if (hang || aim) solveHang(holder);
  if (fig.setHands && shape) { try { fig.setHands({ [hand]: shape }); } catch { /* shape not in this rig */ } }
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
  item.group.add(L, L.target);
  if (cone) {   // the beam made visible: a faint additive cone (daylight hides a spot light's own effect)
    const len = 1.4, geo = new THREE.ConeGeometry(Math.tan(angle) * len, len, 20, 1, true);
    geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2);   // apex at the origin, opening along +Z
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(...a.pos); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    m.name = "beam"; item.group.add(m); if (noInk) noInk.push(m);
  }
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
export function updateHeld(fig) { for (const h of fig.heldItems || []) if (h.userData.hang) solveHang(h); }

/**
 * Mount a live animated CanvasTexture onto a City Kit item's `screen` or `page` anchor
 * (phone, tablet, laptop, workstation, map, clipboard). Returns `{ mesh, update(t) }` or null.
 */
export function attachItemScreen(item, screenSpec, { excludeFromOutline = null, boost = 1.05 } = {}) {
  const a = item.anchor("screen") || item.anchor("page");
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
  item.group.add(mesh);
  excludeFromOutline?.push(mesh);
  return { mesh, update: surf.update };
}
