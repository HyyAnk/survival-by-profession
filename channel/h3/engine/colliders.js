import * as THREE from "../vendor/three.module.js";

/**
 * Automatic 3D WorldColliders + Limb/Surface Clamping + Capsule Separation.
 * Eliminates character/furniture/floor/door clipping without per-scene hand-tuning.
 */
export function createWorldColliders() {
  const map = new Map();

  function setBox(id, center, size, kind = "solid") {
    const [cx, cy, cz] = center;
    const [sx, sy, sz] = size;
    map.set(id, {
      id,
      kind,
      min: [cx - sx * 0.5, cy - sy * 0.5, cz - sz * 0.5],
      max: [cx + sx * 0.5, cy + sy * 0.5, cz + sz * 0.5],
    });
  }

  /**
   * Register/update a swinging door leaf (hinged at pivot, extending [-width, 0] along local X when rotY = 0).
   */
  function setDoor(id, pivot, width, height, thickness, rotY, alignX = -1) {
    map.set(id, {
      id,
      kind: "door",
      pivot: [...pivot],
      width,
      height,
      thickness,
      rotY,
      alignX, // -1 means leaf spans [-width..0], +1 means [0..+width]
    });
  }

  /**
   * Register an oriented solid box (city buildings, world-loader.md): center [x, y, z], half sizes [hx, hy, hz],
   * turned rotY radians about +Y (local = rotate the world offset by rotY, the city loader's convention).
   */
  function setObb(id, center, half, rotY) {
    map.set(id, { id, kind: "obb", center: [...center], half: [...half], rotY, reach: Math.hypot(half[0], half[2]) });
  }

  function list() {
    return Array.from(map.values());
  }

  return { setBox, setDoor, setObb, list, map };
}

/**
 * Query whether (x, y, z) lies inside or below a horizontal "surface" collider's top plane.
 */
function surfaceFloorY(x, y, z, colliders, margin = 0.03) {
  let minY = margin;
  for (const c of colliders) {
    if (c.kind !== "surface") continue;
    if (x >= c.min[0] - 0.04 && x <= c.max[0] + 0.04 && z >= c.min[2] - 0.04 && z <= c.max[2] + 0.04) {
      if (y <= c.max[1] + margin && y >= c.max[1] - 0.55) {
        minY = Math.max(minY, c.max[1] + margin);
      }
    }
  }
  return minY;
}

/**
 * Push a 2D circle (center x,z, radius r) out of a vertical OBB door leaf if overlapping.
 */
function pushOutOfDoor(pos, radius, door) {
  const dx = pos.x - door.pivot[0];
  const dz = pos.z - door.pivot[2];
  const cos = Math.cos(-door.rotY);
  const sin = Math.sin(-door.rotY);
  // Rotate world offset into door local space
  const lx = dx * cos + dz * sin;
  const lz = -dx * sin + dz * cos;

  const minX = door.alignX < 0 ? -door.width : 0;
  const maxX = door.alignX < 0 ? 0 : door.width;
  const halfT = door.thickness * 0.5;

  const closestX = THREE.MathUtils.clamp(lx, minX, maxX);
  const closestZ = THREE.MathUtils.clamp(lz, -halfT, halfT);
  const ox = lx - closestX;
  const oz = lz - closestZ;
  const distSq = ox * ox + oz * oz;

  if (distSq >= radius * radius) return;

  let pushLx = 0;
  let pushLz = 0;
  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const pen = radius - dist;
    pushLx = (ox / dist) * pen;
    pushLz = (oz / dist) * pen;
  } else {
    pushLz = lz >= 0 ? radius + halfT - lz : -(radius + halfT + lz);
  }

  // Rotate push vector back to world space (+rotY)
  const cw = Math.cos(door.rotY);
  const sw = Math.sin(door.rotY);
  pos.x += pushLx * cw + pushLz * sw;
  pos.z += -pushLx * sw + pushLz * cw;
}

/**
 * Push a 2D circle (center x,z, radius r) out of a solid AABB (furniture/walls).
 */
function pushOutOfSolidBox(pos, radius, box) {
  const cx = THREE.MathUtils.clamp(pos.x, box.min[0], box.max[0]);
  const cz = THREE.MathUtils.clamp(pos.z, box.min[2], box.max[2]);
  const ox = pos.x - cx;
  const oz = pos.z - cz;
  const distSq = ox * ox + oz * oz;
  if (distSq >= radius * radius) return;
  if (distSq > 1e-6) {
    const d = Math.sqrt(distSq);
    const pen = radius - d;
    pos.x += (ox / d) * pen;
    pos.z += (oz / d) * pen;
  } else {
    const dl = pos.x - box.min[0];
    const dr = box.max[0] - pos.x;
    const df = pos.z - box.min[2];
    const db = box.max[2] - pos.z;
    const m = Math.min(dl, dr, df, db);
    if (m === dl) pos.x = box.min[0] - radius;
    else if (m === dr) pos.x = box.max[0] + radius;
    else if (m === df) pos.z = box.min[2] - radius;
    else pos.z = box.max[2] + radius;
  }
}

/**
 * Separate active upright/wrestling actor capsules horizontally so bodies never clip into each other.
 */
export function separateActorCapsules(entries, minRadius = 0.21) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < entries.length; i++) {
      const A = entries[i];
      if (!A.fig.root.visible || A.noSeparate) continue;
      for (let j = i + 1; j < entries.length; j++) {
        const B = entries[j];
        if (!B.fig.root.visible || B.noSeparate) continue;
        const dx = B.fig.root.position.x - A.fig.root.position.x;
        const dz = B.fig.root.position.z - A.fig.root.position.z;
        const d = Math.hypot(dx, dz);
        const minD = (A.radius ?? minRadius) + (B.radius ?? minRadius);
        if (d < minD && d > 1e-4) {
          const push = (minD - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          if (!A.pinned) {
            A.fig.root.position.x -= nx * push * (B.pinned ? 2 : 1);
            A.fig.root.position.z -= nz * push * (B.pinned ? 2 : 1);
          }
          if (!B.pinned) {
            B.fig.root.position.x += nx * push * (A.pinned ? 2 : 1);
            B.fig.root.position.z += nz * push * (A.pinned ? 2 : 1);
          }
        }
      }
    }
  }
}

const _pFootL = new THREE.Vector3();
const _pFootR = new THREE.Vector3();
const _pKneeL = new THREE.Vector3();
const _pKneeR = new THREE.Vector3();
const _pHead = new THREE.Vector3();
const _pChest = new THREE.Vector3();

/**
 * Enforce all WorldColliders on a figure after its pose & IK are evaluated:
 *  1) Prevent body/head from penetrating swinging doors or solid walls.
 *  2) Prevent knees/feet from penetrating furniture surfaces (desk/bench) or sinking below floor.
 */
export function enforceFigureColliders(fig, worldColliders, { isOnSurface = false, bodyRadius = 0.24 } = {}) {
  if (!fig.root.visible) return;
  const colliders = worldColliders.list();

  // 1) Resolve horizontal penetration against doors & solid obstacles (when not intentionally seated/on-desk)
  if (!isOnSurface) {
    fig.root.updateMatrixWorld(true);
    fig.head.getWorldPosition(_pHead);
    fig.chestAnchor.getWorldPosition(_pChest);
    const probes = [_pChest, _pHead];
    for (const c of colliders) {
      if (c.kind === "door") {
        for (const pr of probes) {
          if (pr.y >= c.pivot[1] && pr.y <= c.pivot[1] + c.height) {
            const beforeX = pr.x;
            const beforeZ = pr.z;
            pushOutOfDoor(pr, bodyRadius, c);
            fig.root.position.x += pr.x - beforeX;
            fig.root.position.z += pr.z - beforeZ;
          }
        }
      } else if (c.kind === "solid") {
        for (const pr of probes) {
          if (pr.y >= c.min[1] && pr.y <= c.max[1]) {
            const beforeX = pr.x;
            const beforeZ = pr.z;
            pushOutOfSolidBox(pr, bodyRadius, c);
            fig.root.position.x += pr.x - beforeX;
            fig.root.position.z += pr.z - beforeZ;
          }
        }
      } else if (c.kind === "obb") {
        for (const pr of probes) {
          const dx = pr.x - c.center[0], dz = pr.z - c.center[2];
          if (Math.abs(dx) > c.reach + bodyRadius || Math.abs(dz) > c.reach + bodyRadius) continue;
          if (pr.y < c.center[1] - c.half[1] || pr.y > c.center[1] + c.half[1]) continue;
          const co = Math.cos(c.rotY), si = Math.sin(c.rotY);
          const loc = { x: dx * co - dz * si, z: dx * si + dz * co };
          pushOutOfSolidBox(loc, bodyRadius, { min: [-c.half[0], 0, -c.half[2]], max: [c.half[0], 0, c.half[2]] });
          const wx = loc.x * co + loc.z * si, wz = -loc.x * si + loc.z * co;   // back to world
          fig.root.position.x += wx - dx;
          fig.root.position.z += wz - dz;
          pr.x = c.center[0] + wx; pr.z = c.center[2] + wz;
        }
      }
    }
  }

  // 2) Resolve leg/knee penetration against surfaces (booking desk, bench) and floor
  for (let iter = 0; iter < 4; iter++) {
    fig.root.updateMatrixWorld(true);
    fig.ankleL.getWorldPosition(_pFootL);
    fig.ankleR.getWorldPosition(_pFootR);
    fig.kneeL.getWorldPosition(_pKneeL);
    fig.kneeR.getWorldPosition(_pKneeR);

    let changed = false;

    const fixLeg = (kneePt, footPt, hip, knee) => {
      const floorK = surfaceFloorY(kneePt.x, kneePt.y, kneePt.z, colliders, 0.03);
      const floorF = surfaceFloorY(footPt.x, footPt.y, footPt.z, colliders, 0.03);
      const penK = floorK - kneePt.y;
      const penF = floorF - footPt.y;

      if (penK > 0.004 || penF > 0.004) {
        if (isOnSurface) {
          // On a desk/bed: lift hip flexion upward (toward chest) & bend knee tightly so legs rest ON surface
          const lift = Math.max(penK, penF);
          const step = Math.min(0.45, lift * 1.35 + 0.08);
          hip.rotation.x -= step;
          knee.rotation.x += step * 0.55;
          changed = true;
        } else {
          // On the concrete floor: gently raise pelvis if feet/knees dipped below floor
          const lift = Math.max(penK, penF);
          fig.pelvis.position.y += lift * 0.85;
          changed = true;
        }
      }
    };

    fixLeg(_pKneeL, _pFootL, fig.hipL, fig.kneeL);
    fixLeg(_pKneeR, _pFootR, fig.hipR, fig.kneeR);

    // Also clamp head above floor when collapsed
    if (!isOnSurface) {
      fig.head.getWorldPosition(_pHead);
      const headFloor = 0.19;
      if (_pHead.y < headFloor) {
        fig.pelvis.position.y += (headFloor - _pHead.y);
        changed = true;
      }
    }
    if (!changed) break;
  }
}
