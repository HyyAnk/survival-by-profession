// Metres on the set's XZ plane. Walls are split at walk-through openings before padding.
const pad = 0.31;
const r3 = (n) => +n.toFixed(3);
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rect = (x, z, hx, hz) => ({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });

function wallPieces(p) {
  const [x, , z] = p.pos,
    [w, , d] = p.size;
  const alongX = w >= d,
    half = Math.max(w, d) / 2;
  const pieces = [];
  let left = -half;
  function add(right) {
    if (right <= left) return;
    const mid = (left + right) / 2,
      radius = (right - left) / 2;
    pieces.push(alongX ? rect(x + mid, z, radius, d / 2) : rect(x, z + mid, w / 2, radius));
  }
  for (const hole of [...(p.openings ?? [])].sort((a, b) => a.x - b.x)) {
    if ((hole.y ?? 0) > 0.12 || !(hole.h >= 1.85 && hole.w > 2 * pad)) continue;
    add(Math.min(half, hole.x - hole.w / 2));
    left = Math.max(left, hole.x + hole.w / 2);
  }
  add(half);
  return pieces;
}

export function setBarriers(world, solids) {
  // Prefer the prefab's own orientation and height. Keep compiler defaults for unsized solids.
  const sized = new Set(
    (world.prefabs ?? []).filter((p) => p.id && p.pos && p.size && p.collider === "solid").map((p) => p.id),
  );
  const boxes = solids
    .filter((b) => b.type !== "wall_box" && !sized.has(b.id))
    .map((b) => rect(b.cx, b.cz, b.hx, b.hz));
  for (const p of world.prefabs ?? []) {
    if (!p.pos) continue;
    const [x, y, z] = p.pos;
    if (p.size && (y - p.size[1] / 2 > 1.85 || y + p.size[1] / 2 < 0.08)) continue;
    if (p.type === "wall_box" && p.size) boxes.push(...wallPieces(p));
    // Surface colliders support props but desks and counters also occupy walking space.
    if (
      (p.collider === "surface" || p.collider === "solid") &&
      p.type !== "wall_box" &&
      p.size &&
      p.size[1] >= 0.08
    ) {
      const a = p.rotY ?? p.yaw ?? 0,
        c = Math.abs(Math.cos(a)),
        s = Math.abs(Math.sin(a));
      const [w, , d] = p.size;
      boxes.push(rect(x, z, (w * c + d * s) / 2, (w * s + d * c) / 2));
    }
    if (/^(gym_double_doors|hinged_door|cell_door)$/.test(p.type) && p.state !== "open") {
      const side = Math.abs(Math.sin(p.rotY ?? 0)) > 0.7,
        h = (p.width ?? 1.2) / 2;
      boxes.push(rect(x, z, side ? 0.1 : h, side ? h : 0.1));
    }
    if (p.type === "roller_shutter" && p.open !== 1 && p.size) boxes.push(rect(x, z, p.size[0] / 2, p.size[2] / 2));
  }
  return boxes;
}

// Parametric interval inside a box. Zero-width crossings still count as collisions.
function interval(a, b, box, margin = 0) {
  let lo = 0,
    hi = 1;
  for (const [i, k] of ["x", "z"].entries()) {
    const start = a[i],
      delta = b[i] - start,
      min = box[k + "0"] - margin,
      max = box[k + "1"] + margin;
    if (Math.abs(delta) < 1e-9) {
      if (start < min || start > max) return null;
    } else {
      const u = (min - start) / delta,
        v = (max - start) / delta;
      lo = Math.max(lo, Math.min(u, v));
      hi = Math.min(hi, Math.max(u, v));
      if (lo > hi) return null;
    }
  }
  return [lo, hi];
}

function onFloor(a, b, zones) {
  const spans = zones
    .map((z) => interval(a, b, z))
    .filter(Boolean)
    .sort((x, y) => x[0] - y[0]);
  let end = 0;
  for (const [lo, hi] of spans) {
    if (lo > end + 1e-6) return false;
    end = Math.max(end, hi);
    if (end >= 1) return true;
  }
  return false;
}

export function floorPlan(zones, barriers, others = [], recipient = null) {
  zones = zones.filter((z) => !z.y0);
  const actors = others.map(([x, z]) => rect(x, z, 0.23, 0.23));
  const boxes = [...barriers, ...actors];
  if (recipient) boxes.push(rect(...recipient, 0.23, 0.23));
  const clear = (a, b) => onFloor(a, b, zones) && !boxes.some((box) => interval(a, b, box, pad));
  // A straight arm cannot exchange an object through a partition, even at close range.
  const contact = (a, b) =>
    onFloor(a, b, zones) &&
    !barriers.some((box) => interval(a, b, box, 0.09)) &&
    !actors.some((box) => interval(a, b, box, 0.09));
  return { clear, contact, boxes };
}

// Visibility graph with a shared search for all candidate approaches. Corners outside
// the floor or inside another expanded collider are discarded before the search.
export function shortestRoute(start, goals, plan) {
  const { clear, boxes } = plan;
  const valid = goals.filter((p) => clear(p, p));
  if (!valid.length || !clear(start, start)) return null;
  const nearest = valid.toSorted((a, b) => distance(start, a) - distance(start, b))[0];
  if (clear(start, nearest)) return [start, nearest];
  const corners = boxes
    .flatMap((b) =>
      [b.x0 - pad - 0.025, b.x1 + pad + 0.025].flatMap((x) =>
        [b.z0 - pad - 0.025, b.z1 + pad + 0.025].map((z) => [r3(x), r3(z)]),
      ),
    )
    .filter((p) => clear(p, p));
  const points = [start, ...valid, ...corners],
    cost = points.map(() => Infinity),
    prev = [],
    done = new Set();
  cost[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < points.length; k++) if (!done.has(k) && cost[k] < (i < 0 ? Infinity : cost[i])) i = k;
    if (i < 0) return null;
    if (i > 0 && i <= valid.length) {
      const path = [];
      for (let k = i; k != null; k = prev[k]) path.unshift(points[k]);
      return path;
    }
    done.add(i);
    for (let j = 1; j < points.length; j++) {
      if (done.has(j)) continue;
      const next = cost[i] + distance(points[i], points[j]);
      if (next >= cost[j] || !clear(points[i], points[j])) continue;
      cost[j] = next;
      prev[j] = i;
    }
  }
}

export function approaches(start, target, plan, give) {
  const yaw = Math.atan2(start[0] - target[0], start[1] - target[1]);
  const radius = give ? 0.86 : 1.25;
  const candidates = Array.from({ length: 16 }, (_, i) => {
    const a = yaw + (i * Math.PI) / 8;
    return [r3(target[0] + radius * Math.sin(a)), r3(target[1] + radius * Math.cos(a))];
  });
  if (Math.abs(distance(start, target) - radius) < 0.045) candidates.unshift(start);
  return candidates.filter((p) => plan.contact(p, target));
}
