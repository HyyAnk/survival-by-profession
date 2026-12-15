// Segment tests against the prepared solid wall patches and oriented fixture
// bounds. Wall holes stay open. Animated chairs and actors are never blockers.
function boxTest(center, size, yaw = 0, tilt = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const [w, h, d] = size.map(n => n / 2);
  return (a, b) => {
    const x = a[0]-center[0], z = a[2]-center[2], dx = b[0]-a[0], dz = b[2]-a[2];
    let lo = .0001, hi = .9999;
    function slab(offset, step, half) {
      if (Math.abs(step) < 1e-8) return Math.abs(offset) < half;
      const t = -offset / step, r = half / Math.abs(step);
      lo = Math.max(lo, t-r);
      hi = Math.min(hi, t+r);
      return lo < hi;
    }
    const u = x*c-z*s, du = dx*c-dz*s, v = a[1]-center[1], dv = b[1]-a[1];
    return slab(u*ct+v*st, du*ct+dv*st, w) && slab(v*ct-u*st, dv*ct-du*st, h) && slab(x*s+z*c, dx*s+dz*c, d);
  };
}

function partition({ axis, plane, patches }) {
  const u = 2-axis;
  return (a, b) => {
    const t = (plane-a[axis]) / (b[axis]-a[axis]);
    if (!(t > 0 && t < 1)) return false;
    const x = a[u]+(b[u]-a[u])*t, y = a[1]+(b[1]-a[1])*t;
    return patches.some(([l,r,s,h]) => l <= x && x <= r && s <= y && y <= h);
  };
}

export function lineOfSight(room) {
  const tests = [];
  for (const f of room.faces) {
    if (f.axis === 1) continue;
    if (f.plane > room.box[0][f.axis]+f.half && f.plane < room.box[1][f.axis]-f.half)
      tests.push(partition(f));
  }
  for (const b of room.blockers) {
    if (b.kind === "wall") continue; // actual cutouts above
    if (b.at) tests.push(boxTest([b.at[0], b.at[1]+b.size[1]/2, b.at[2]], b.size, b.yaw));
    else if (b.parts) {
      for (const part of b.parts) if (part.k === "box") tests.push(boxTest(part.p, part.s, part.ry, part.rz));
    } else if (b.pos && b.size?.length === 3) tests.push(boxTest(b.pos, b.size, b.yaw));
  }
  return (a, b) => {
    for (const blocked of tests) if (blocked(a, b)) return false;
    return true;
  };
}
