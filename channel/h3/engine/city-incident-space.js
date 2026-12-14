// A local-space rectangle uses the City Kit convention: forward is +Z, rotation in degrees.
// Half-extents include mirrors and a small gap between queued vehicles.
const vehicles = {
  car: [1.13, 2.62], pickup: [1.2, 2.92], van: [1.25, 3.23],
  bus: [1.76, 6.45], truck: [1.42, 4.6], emergency: [1.6, 5], military: [1.6, 4.5],
};
const CELL = 12;

function box([x, z], rot, [w, d]) {
  const a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return { x, z, w, d, c, s, rx: Math.abs(c)*w + Math.abs(s)*d, rz: Math.abs(s)*w + Math.abs(c)*d };
}

function separated(a, b) {
  const x = a.x - b.x, z = a.z - b.z;
  const c = Math.abs(a.c*b.c + a.s*b.s), s = Math.abs(a.s*b.c - a.c*b.s);
  return Math.abs(x*a.c - z*a.s) >= a.w + b.w*c + b.d*s ||
    Math.abs(x*a.s + z*a.c) >= a.d + b.d*c + b.w*s;
}

function fits(b, allowed) {
  for (const u of [-b.w, 0, b.w]) for (const v of [-b.d, 0, b.d]) {
    if (!allowed(b.x + u*b.c + v*b.s, b.z - u*b.s + v*b.c)) return false;
  }
  return true;
}

function spatialIndex() {
  const cells = new Map();
  function visit(b, insert) {
    for (let i = Math.floor((b.x-b.rx)/CELL); i <= Math.floor((b.x+b.rx)/CELL); i++) {
      for (let j = Math.floor((b.z-b.rz)/CELL); j <= Math.floor((b.z+b.rz)/CELL); j++) {
        const key = i + "," + j;
        let list = cells.get(key);
        if (insert) {
          if (!list) cells.set(key, list = []);
          list.push(b);
        } else if (list?.some(a => !separated(a,b) && !separated(b,a))) return true;
      }
    }
    return false;
  }
  return { add: b => visit(b, true), blocked: b => visit(b, false) };
}

// Automatic major incidents are planned first. Reserve their complete footprint even
// before the tail arrives. Later background and authored props cannot occupy that space.
export function createIncidentSpace(layout, streets, isDry) {
  const fixed = spatialIndex(), reserved = spatialIndex();
  for (const pl of layout.place) {
    if (pl.bridge || pl.m === "ground_kit") continue;
    let size;
    if (!pl.prop) size = [(pl.p?.w ?? 12)/2, (pl.p?.d ?? 12)/2];
    else if (pl.m === "street_kit" && pl.p?.piece === "car") size = [2.6, 1.2];
    else if (pl.m === "street_kit") size = [.85,.85];
    else if (pl.m === "plaza_kit" || pl.m === "park_kit") size = [3,3];
    if (size) fixed.add(box(pl.at, pl.rot ?? 0, size));
  }
  for (const post of streets?.posts ?? []) fixed.add(box(post.center, 0, [.45,.45]));
  function reserve(at, rot, model, pad, surface) {
    const b = box(at, rot, vehicles[model] ?? [pad,pad]);
    if (fixed.blocked(b) || reserved.blocked(b) ||
        !fits(b, (x,z) => isDry(x,z) && surface(x,z))) return false;
    reserved.add(b);
    return true;
  }
  function blocked(at, rot, model, pad) {
    return reserved.blocked(box(at, rot, vehicles[model] ?? [pad,pad]));
  }
  return { reserve, blocked };
}
