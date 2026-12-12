import { Mesh, PlaneGeometry } from "../vendor/three.module.js";

/**
 * A normal shot through a wild wall still needs floor and ceiling between the set
 * and the lens. Continue the two real planes at the same texture scale. These
 * strips have no walls, colliders, lights or shadow casters; they cannot hide
 * someone standing in the room or change its illumination.
 *
 * Plan once for the entire move. A flyover, a corner view or a floor plan is
 * deliberately left alone. A real adjoining floor takes precedence over a strip.
 */
const over = (a, b, axis) => Math.min(a.max[axis], b.max[axis]) - Math.max(a.min[axis], b.min[axis]);
const edge = (box, axis, sign) => sign > 0 ? box.max[axis] : box.min[axis];

function outsideFace(room, cams) {
  if (!cams.length || cams.some((p) => p[1] <= room.min[1] || p[1] > room.max[1])) return null;
  for (const axis of [0, 2]) {
    const cross = 2 - axis;
    if (!cams.every((p) => p[cross] >= room.min[cross] && p[cross] <= room.max[cross])) continue;
    for (const sign of [-1, 1]) {
      const distances = cams.map((p) => sign * (p[axis] - edge(room, axis, sign)));
      if (Math.min(...distances) >= 0 && Math.max(...distances) > 0.05) {
        return { axis, sign, reach: Math.ceil(Math.max(...distances) + 0.25) };
      }
    }
  }
  return null;
}

// A pad around the set, a threshold or a neighbouring room should never be
// painted over. Stop against the first coplanar surface instead.
function availableLength(plane, planes, face) {
  const { axis, sign } = face;
  const start = edge(plane.box, axis, sign);
  let length = face.reach;
  for (const other of planes) {
    if (plane === other || Math.abs(other.y - plane.y) > 0.01) continue;
    if (over(plane.box, other.box, 2 - axis) <= 0.001) continue;
    if (sign * (edge(other.box, axis, sign) - start) <= 0.001) continue;
    length = Math.min(length, sign * (edge(other.box, axis, -sign) - start));
  }
  return length;
}

function extend(plane, { axis, sign }, length) {
  const { mesh, box, type } = plane;
  const strip = mesh.clone(false);
  strip.name = "cutaway:" + type;
  strip.visible = strip.castShadow = false;
  strip.geometry = mesh.geometry.clone();
  strip.position.setComponent(axis, edge(box, axis, sign) + sign * length / 2);
  const ratio = length / (box.max[axis] - box.min[axis]);
  // PlaneGeometry's V points along -Z on floors and +Z on ceilings.
  const dim = axis === 0 ? 0 : 1;
  const towardOne = (axis === 2 && type === "floor_plane" ? -sign : sign) > 0;
  strip.scale.setComponent(dim, ratio);
  const uv = strip.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getComponent(i, dim);
    uv.setComponent(i, dim, towardOne ? 1 + u * ratio : (u - 1) * ratio);
  }
  mesh.parent.add(strip);
  return strip;
}

// A generated three-wall studio needs its reverse angle. The front face points
// into the room and is culled from outside, including in the normal/depth pass.
function studioFront(world, instances, room, id) {
  const index = world.prefabs.findIndex(p => p.id === `wall_${id}_back` && p.type === "wall_box");
  const wall = instances[index]?.mesh;
  if (!wall?.parent) return null;
  const [x, y] = room.min, [x1, y1, z1] = room.max;
  const material = Array.isArray(wall.material) ? wall.material[0] : wall.material;
  const panel = new Mesh(new PlaneGeometry(x1 - x, y1 - y + 0.03), material);
  panel.name = "cutaway:studio_front";
  panel.rotation.y = Math.PI;
  panel.position.set((x + x1) / 2, (y + y1 + 0.03) / 2, z1);
  panel.visible = false;
  panel.receiveShadow = true;
  wall.parent.add(panel);
  return panel;
}

// A high shot through a cut wall can look past the edge of a legacy plan slab. Add a
// camera-only apron on those shots, leaving level shots, windows and the canon set untouched.
function planApron(mesh, box, reach) {
  const [x, y, z] = box.min, [X, , Z] = box.max;
  const strips = [[x-reach, z-reach, X+reach, z], [x-reach, Z, X+reach, Z+reach],
    [x-reach, z, x, Z], [X, z, X+reach, Z]];
  return strips.map(([a,b,c,d]) => {
    const plate = new Mesh(new PlaneGeometry(c-a,d-b),mesh.material);
    plate.name = "cutaway:plan_apron";
    plate.rotation.x = -Math.PI/2;
    plate.position.set((a+c)/2, y+0.055, (b+d)/2);
    plate.visible = false;
    plate.receiveShadow = true;
    mesh.parent.add(plate);
    return plate;
  });
}

/** Meshes are shared across matching shots. The original prefabs are never mutated. */
export function createSetExtensions(world, instances, prefabBox) {
  const planes = [];
  for (const [i, sp] of (world.prefabs || []).entries()) {
    if (sp.type !== "floor_plane" && sp.type !== "ceiling_plane") continue;
    const mesh = instances[i]?.mesh;
    if (!mesh?.parent || !mesh.geometry?.attributes?.uv) continue;
    planes.push({ i, mesh, type: sp.type, y: sp.pos[1], box: prefabBox(sp), timed: sp.showAt != null || sp.hideAt != null });
  }
  const slab = planes.find(p => world.prefabs[p.i].id === "plan_slab_floor");
  const cache = new Map();
  return (room, cams, hidden, id) => {
    const result = [];
    if (slab && !hidden.has(slab.i) && cams.length && cams.every(p => p[1] > room.max[1])) {
      const reach = Math.ceil(Math.max(...cams.map(p => p[1]-room.min[1])) * 2 + 3);
      const key = "apron/" + reach;
      if (!cache.has(key)) cache.set(key, planApron(slab.mesh,slab.box,reach));
      result.push(...cache.get(key));
    }
    if (world.rooms[id].studioFront && cams.length && cams.every(c => c[1] <= room.max[1] && c[2] < room.max[2])) {
      const key = `front/${id}`;
      if (!cache.has(key)) cache.set(key, studioFront(world, instances, room, id));
      if (cache.get(key)) result.push(cache.get(key));
    }
    const face = outsideFace(room, cams);
    if (!face) return result;
    for (const p of planes) {
      if (p.timed || hidden.has(p.i)) continue;
      const y = p.type === "floor_plane" ? room.min[1] : room.max[1];
      if (Math.abs(p.y - y) > 0.08 || Math.abs(edge(p.box, face.axis, face.sign) - edge(room, face.axis, face.sign)) > 0.05) continue;
      if (over(room, p.box, 2 - face.axis) <= 0.05) continue;
      const len = availableLength(p, planes, face);
      if (len <= 0.01) continue;
      const key = [p.i, face.axis, face.sign, len].join("/");
      if (!cache.has(key)) cache.set(key, extend(p, face, len));
      result.push(cache.get(key));
    }
    return result;
  };
}
