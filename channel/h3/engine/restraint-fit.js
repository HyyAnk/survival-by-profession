// Closed display for City Kit restraints. A rigid carried object can't follow two
// independent bones. Keep its material and fit each loop in its own forearm frame.
import * as THREE from "../vendor/three.module.js";
import { isWorn, restraintKind } from "./restraint-state.js";
import { bodyAttachment } from "./restraint-body.js";

const Z = new THREE.Vector3(0, 0, 1);
const Y = new THREE.Vector3(0, 1, 0);
const IDENTITY = new THREE.Quaternion();

function mainMaterial(item) {
  let best = 0, material;
  item.group.traverse(o => {
    if (!o.isMesh) return;
    const size = o.geometry.attributes.position.count;
    if (size > best) {
      best = size;
      material = Array.isArray(o.material) ? o.material[0] : o.material;
    }
  });
  return material;
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeLoop(kind, material, heavy) {
  const group = new THREE.Group();
  const rope = kind === "rope", metal = kind === "cuffs";
  const radius = metal ? 0.043 : 0.042;
  const thickness = rope ? 0.005 : metal ? 0.0045 : 0.0025;
  const ring = new THREE.TorusGeometry(radius, thickness, 8, 32);
  for (const offset of rope ? [-0.009, 0, 0.009] : metal ? [-0.004, 0.004] : [0]) {
    const loop = mesh(group, ring, material, 0, 0, offset);
    if (!metal && !rope) loop.scale.z = heavy ? 2.8 : 1.9;
  }
  if (metal) {
    mesh(group, new THREE.BoxGeometry(0.022, 0.024, 0.018), material, radius, 0, 0);
    mesh(group, new THREE.CylinderGeometry(0.005, 0.005, 0.022, 10), material, -radius, 0, 0).rotation.x = Math.PI / 2;
  } else if (!rope) {
    mesh(group, new THREE.BoxGeometry(0.013, 0.016, 0.012), material, 0, radius, 0);
    mesh(group, new THREE.BoxGeometry(0.045, 0.003, 0.009), material, -0.021, radius + 0.004, 0).rotation.z = -0.14;
  }
  return { group, radius, axis: new THREE.Vector3(), rim: new THREE.Vector3() };
}

function locate(loop, fig, side, scale, ankle) {
  const hand = fig[(ankle ? "ankle" : "hand") + side];
  const elbow = fig[(ankle ? "knee" : "elbow") + side] || hand?.parent;
  if (!hand || !elbow) return false;
  hand.getWorldPosition(loop.group.position);
  elbow.getWorldPosition(loop.axis).sub(loop.group.position);
  if (loop.axis.lengthSq() < 1e-10) return false;
  loop.axis.normalize();
  loop.group.position.addScaledVector(loop.axis, (ankle ? 0.079 : 0.017) * scale);
  const radius = ankle ? 0.064 : (fig.mountMeta?.wristRadius ?? 0.037) + 0.006;
  loop.group.scale.setScalar(scale * radius / loop.radius);
  return true;
}

function orient(loop, other, basis, tangent) {
  const { group, rim, axis, radius } = loop;
  rim.subVectors(other.group.position, group.position).projectOnPlane(axis);
  if (rim.lengthSq() < 1e-10) rim.copy(Math.abs(axis.y) < 0.9 ? Y : Z).projectOnPlane(axis);
  rim.normalize();
  tangent.crossVectors(axis, rim);
  group.quaternion.setFromRotationMatrix(basis.makeBasis(rim, tangent, axis));
  rim.multiplyScalar(radius * group.scale.x).add(group.position);
}

function makeBridge(parent, kind, material) {
  const link = kind === "cuffs";
  const pieces = [];
  const geometry = link ? new THREE.TorusGeometry(1, 0.22, 6, 12) : new THREE.CylinderGeometry(1, 1, 1, 8);
  for (let i = 0; i < (link ? 3 : 1); i++) pieces.push(mesh(parent, geometry, material));
  const direction = new THREE.Vector3();
  return (a, b, scale) => {
    const length = direction.subVectors(b, a).length();
    parent.visible = length > 0.002;
    if (!parent.visible) return;
    parent.position.lerpVectors(a, b, 0.5);
    parent.quaternion.setFromUnitVectors(Y, direction.normalize());
    const width = scale * (kind === "rope" ? 0.005 : link ? 0.0065 : 0.0035);
    for (const [i, part] of pieces.entries()) {
      part.position.y = link ? (i - 1) * length / 3 : 0;
      part.scale.set(width, link ? length * 0.21 : length, width);
      part.rotation.y = i % 2 ? Math.PI / 2 : 0;
    }
  };
}

export function createRestraintFit(entry) {
  const kind = restraintKind(entry.spec);
  const material = mainMaterial(entry.item);
  const fits = new Map();
  for (const state of entry.states.filter(isWorn)) {
    if (fits.has(state.site)) continue;
    const site = state.site;
    const fit = site === "wrists" || site === "ankles" ? limbAttachment(entry, kind, material, site)
      : bodyAttachment(site, material);
    fit.group.name = "worn:" + kind + ":" + site;
    entry.wrapper.add(fit.group);
    fits.set(site, fit);
  }
  return {
    select(site) {
      entry.item.group.visible = !site;
      for (const [id, fit] of fits) fit.group.visible = id === site;
    },
    pose: (fig, state) => fits.get(state.site).pose(fig, state),
  };
}

function limbAttachment(entry, kind, material, site) {
  const worn = new THREE.Group();
  const ankle = site === "ankles";
  const prefix = ankle ? "ankle:" : "wrist:";
  const heavy = entry.baseParams.variant === "heavy";
  const a = makeLoop(kind, material, heavy), b = makeLoop(kind, material, heavy);
  const bridge = new THREE.Group();
  const connect = makeBridge(bridge, kind, material);
  a.group.name = prefix + "R";
  worn.add(a.group, b.group, bridge);
  const basis = new THREE.Matrix4(), tangent = new THREE.Vector3(), center = new THREE.Vector3();
  return {
    group: worn,
    pose(fig, state) {
      const scale = fig.root.matrixWorld.getMaxScaleOnAxis();
      if (!locate(a, fig, "R", scale, ankle)) return null;
      if (state.rail) {
        b.group.position.fromArray(state.rail);
        b.group.scale.setScalar(1);
        b.axis.copy(Y);
      } else if (!locate(b, fig, "L", scale, ankle)) return null;
      b.group.name = state.rail ? "rail" : prefix + "L";
      center.lerpVectors(a.group.position, b.group.position, 0.5);
      a.group.position.sub(center);
      b.group.position.sub(center);
      orient(a, b, basis, tangent);
      orient(b, a, basis, tangent);
      connect(a.rim, b.rim, scale);
      return { pos: center, quat: IDENTITY, mode: state.mode, actor: state.actor };
    },
  };
}
