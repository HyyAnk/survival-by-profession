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
  function visit(b, insert, ignore) {
    for (let i = Math.floor((b.x-b.rx)/CELL); i <= Math.floor((b.x+b.rx)/CELL); i++) {
      for (let j = Math.floor((b.z-b.rz)/CELL); j <= Math.floor((b.z+b.rz)/CELL); j++) {
        const key = i + "," + j;
        let list = cells.get(key);
        if (insert) {
          if (!list) cells.set(key, list = []);
          list.push(b);
        } else if (list?.some(a => (!ignore || a.source !== ignore) && !separated(a,b) && !separated(b,a))) return true;
      }
    }
    return false;
  }
  return { add: b => visit(b, true), blocked: (b,ignore) => visit(b, false, ignore) };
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
    if (size) fixed.add({ ...box(pl.at, pl.rot ?? 0, size), source: pl });
  }
  for (const post of streets?.posts ?? []) fixed.add(box(post.center, 0, [.45,.45]));
  function reserve(at, rot, model, pad, surface, source) {
    const b = box(at, rot, vehicles[model] ?? (Array.isArray(pad) ? pad : [pad,pad]));
    if (fixed.blocked(b, source) || reserved.blocked(b) ||
        !fits(b, (x,z) => isDry(x,z) && surface(x,z))) return false;
    reserved.add(b);
    return true;
  }
  function blocked(at, rot, model, pad) {
    return reserved.blocked(box(at, rot, vehicles[model] ?? [pad,pad]));
  }
  return { reserve, blocked };
}

// Shared static footprints for the D7 walking lanes and D8 roots.
function occupiedSpace(colliders, props) {
  const occupied = spatialIndex();
  for (const c of colliders) {
    if (c.h < .12 || !c.half) continue;
    occupied.add(box(c.center,(c.rot ?? 0)*180/Math.PI,c.half));
  }
  for (const pl of props) {
    if (pl.m === "street_kit" && !pl.walkBoxes) {
      const half = pl.p?.piece === "car" ? [2.6,1.2] : [.64,.64];
      occupied.add(box(pl.at,pl.rot ?? 0,half));
    } else if (pl.m === "plaza_kit" || pl.m === "park_kit") {
      const r = Math.max(2,(pl.p?.size ?? 5)*.55);
      occupied.add(box(pl.at,0,[r,r]));
    } else if (pl.m === "apocalypse_remains" || pl.p?.piece === "cart_tipped" || pl.p?.piece === "trash_pile") {
      occupied.add(box(pl.at,0,[.9,.9]));
    }
  }
  return occupied;
}

export function plantingSpace(colliders, props, walkers) {
  const occupied = occupiedSpace(colliders,props);
  for (const m of walkers) occupied.add(box([m.x0,m.z0],m.yaw*180/Math.PI,[.48,m.reach+.58]));
  return (x,z,r) => !occupied.blocked(box([x,z],0,[r,r]));
}

// Reserve the complete swept corridor for arbitrary shot times.
export function walkingSpace(colliders, props) {
  const occupied = occupiedSpace(colliders,props);
  return (at, yaw, reach) => {
    const path = box(at,yaw*180/Math.PI,[.48,reach+.58]);
    if (occupied.blocked(path)) return false;
    occupied.add(path);
    return true;
  };
}
