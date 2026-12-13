import { Triangle, Vector3 } from "../vendor/three.module.js";
import { propMask } from "./prop-layers.js";
import { wristBend } from "./prop-wrist.js";
import { dimsFromFig } from "./motion-ik.js";

// A crossfade within one layer has one owner. Only compare independent layers.
export function handOwners(layers, time) {
  const owners = [];
  for (const layer of layers) {
    const seg = layer.segs.findLast((s) => s.t0 <= time);
    if (!seg?.clip || time < seg.t0 + seg.fade) continue;
    const mask = propMask(seg, layer.mask);
    for (const side of ["L", "R"]) if (!mask || mask["wrist" + side]) owners.push(side);
  }
  return owners;
}

// Screening thresholds for stylised rig D, in world metres. These are visual
// review candidates, not proof of a mesh intersection.
export function checkPropFrame({ contacts, hulls, probes, previous, center, time, owners = [] }) {
  const flags = new Set();
  for (const { palm, anchor, wrist, side, settled } of contacts) {
    if (!palm.toArray().every(Number.isFinite) || !wrist.toArray().every(Number.isFinite)) {
      flags.add("invalid");
      continue;
    }
    if (wristBend(wrist) > 1.36) flags.add("wrist" + side);
    if (settled && anchor && palm.distanceTo(anchor) > 0.035) flags.add("gap" + side);
    if (settled && !anchor && hulls.length && hulls.every((box) => box.distanceToPoint(palm) > 0.065)) flags.add("gap" + side);
  }
  for (const { point, radius, zone } of probes) {
    if (hulls.some((box) => box.distanceToPoint(point) < radius && (!box.touches || box.touches(point, radius))))
      flags.add(zone);
  }
  const dt = time - previous?.time;
  if (dt > 0 && dt < 0.09 && center.distanceTo(previous.center) > 0.08 + 3.5 * dt) flags.add("jump");
  if (new Set(owners).size !== owners.length) flags.add("conflict");
  return [...flags];
}

export function bodyProbes(fig, otherPalm = null) {
  const world = (node) => node.getWorldPosition(new Vector3());
  const { limbR, handR, scale } = dimsFromFig(fig);
  const probes = [
    { point: world(fig.head), radius: 0.16, zone: "head" },
    { point: world(fig.upperChest).lerp(world(fig.neck), 0.46), radius: 0.108, zone: "body" },
    { point: world(fig.pelvis), radius: 0.09, zone: "body" },
  ];
  if (otherPalm) probes.push({ point: otherPalm, radius: handR * scale, zone: "hand" });
  for (const side of ["L", "R"]) {
    const elbow = world(fig["elbow" + side]),
      hand = world(fig["hand" + side]);
    for (const u of [0, 0.36, 0.65]) probes.push({ point: elbow.clone().lerp(hand, u), radius: 0.03, zone: "arm" });
    const knee = world(fig["knee" + side]);
    for (const end of [world(fig["hip" + side]), world(fig["ankle" + side])]) {
      for (const u of [0.2, 0.4, 0.6, 0.8, 1])
        probes.push({ point: knee.clone().lerp(end, u), radius: limbR * scale, zone: "leg" });
    }
    probes.push({ point: knee, radius: limbR * scale, zone: "leg" });
  }
  if (fig.mountMeta.hasBackpack)
    probes.push({ point: fig.upperChest.localToWorld(new Vector3(0, 0.1, -0.2)), radius: 0.11, zone: "pack" });
  return probes;
}

// A merged prop can have a large empty interior. Only confirm candidates
// whose surface actually enters the probe, including non-uniform scales.
export function propHull(node) {
  const { geometry, matrixWorld } = node;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const inverse = matrixWorld.clone().invert(),
    local = new Vector3();
  const tri = new Triangle(),
    nearest = new Vector3();
  const {
    index,
    attributes: { position },
  } = geometry;
  const vertex = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrixWorld);
  return {
    distanceToPoint(point) {
      local.copy(point).applyMatrix4(inverse).clamp(geometry.boundingBox.min, geometry.boundingBox.max);
      return local.applyMatrix4(matrixWorld).distanceTo(point);
    },
    touches(point, radius) {
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        vertex(tri.a, i);
        vertex(tri.b, i + 1);
        vertex(tri.c, i + 2);
        if (tri.closestPointToPoint(point, nearest).distanceToSquared(point) < radius * radius) return true;
      }
      return false;
    },
  };
}
