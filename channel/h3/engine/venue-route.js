// Routes live in the stage XZ frame. A wall opening only admits a body if its leaf has cleared.
const plane = p => [p[0],p[2]];
export const isDoor = p => ["hinged_door","gym_double_doors","roller_shutter"].includes(p.type);
export const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
export const ease = t => { const u = Math.min(1,Math.max(0,t)); return u*u*(3-2*u); };
export const progress = (e,t) => ease((t-e.t0)/(e.t1-e.t0));
export function initialDoor(p) {
  return p.open ?? (p.state === "open" ? 1 : p.state === "ajar" ? .24 : 0);
}
export function fraction(events, t, start = 0) {
  let value = start;
  for (const e of events || []) {
    if (e.t0 > t) break;
    if (e.op!=="open" && e.op!=="close") continue;
    value += ((e.op === "open" ? 1 : 0)-value)*progress(e,t);
  }
  return value;
}

function wallHit(p, point, radius) {
  const axis = p.size[0] >= p.size[2] ? 0 : 1;
  const dx = point[0]-p.pos[0], dz = point[1]-p.pos[2];
  if (Math.abs(dx) >= p.size[0]/2+radius || Math.abs(dz) >= p.size[2]/2+radius) return false;
  const along = axis ? -dz : dx;
  return !p.openings?.some(o => o.y <= .08 && o.h >= 1.95 && Math.abs(o.x-along)+radius <= o.w/2);
}

function crossesDoor(p, point, radius) {
  const dx = point[0]-p.pos[0], dz = point[1]-p.pos[2];
  const yaw = p.rotY ?? (p.size?.[2]>p.size?.[0] ? Math.PI/2 : 0);
  const x = dx*Math.cos(yaw)-dz*Math.sin(yaw), z = dx*Math.sin(yaw)+dz*Math.cos(yaw);
  return Math.abs(z) < radius+.08 && Math.abs(x) < (p.width ?? Math.max(...p.size))/2 + radius;
}

export function componentBounds(c, position) {
  const [w,h,d] = c.size, side = Math.abs(Math.sin(c.rotY)) > .5;
  return { at:position || c.at, half:[side?d/2:w/2,h/2,side?w/2:d/2] };
}

export function clearRoute(world, state, from, to, event, radius=.24) {
  const length=distance(from,to), maxSpeed=["move","push"].includes(event.op)?1.3:2.25;
  if (!Number.isFinite(length) || length>500 || length>maxSpeed*(event.t1-event.t0)+.001)
    throw new Error("Venue route exceeds walking speed or distance limit");
  const frames = Math.max(1, Math.ceil(length/.06));
  const walls = world.prefabs.filter(p => p.type==="wall_box" && p.pos && p.size &&
    p.pos[1]+p.size[1]/2 > .1 && p.pos[1]-p.size[1]/2 < 1.8);
  const doors = world.prefabs.filter(isDoor);
  const obstacles = (world.components || []).filter(c => !["door","stairs","ceiling","paper","dust","crack"].includes(c.kind)
    && c.id !== event.target && !state.carried.has(c.id)).map(c=>({id:c.id,...componentBounds(c,state.positions.get(c.id))}));
  for(let i=0;i<=frames;i++) {
    const u=i/frames,t=event.t0+u*(event.t1-event.t0),point=from.map((n,j)=>n+(to[j]-n)*u);
    for(const p of walls) if(wallHit(p,point,radius)) throw new Error("Route intersects wall " + p.id);
    for(const p of doors) if(crossesDoor(p,point,radius) && fraction(state.events.get(p.id),t,initialDoor(p)) < .94)
      throw new Error("Route crosses closed door " + p.id);
    for(const {id,at,half} of obstacles) if(at[1]<1.8 && Math.abs(point[0]-at[0])<half[0]+radius && Math.abs(point[1]-at[2])<half[2]+radius)
      throw new Error("Route intersects component " + id);
    for(const cut of world.storey?.voids || []) {
      const [x,z,X,Z]=cut.rect;
      if(cut.floor && point[0]>x && point[0]<X && point[1]>z && point[1]<Z)
        throw new Error("Route crosses an open shaft " + cut.room);
    }
  }
}

export function crossing(door, from, e) {
  if(!isDoor(door)) throw new Error("Expected a door " + e.target);
  const sign=e.op==="enter"?1:-1;
  const yaw=door.rotY ?? (door.size?.[2]>door.size?.[0]?Math.PI/2:0);
  const direction=[Math.sin(yaw)*sign,Math.cos(yaw)*sign], origin=plane(door.pos);
  const delta=from.map((x,i)=>x-origin[i]);
  if(delta[0]*direction[0]+delta[1]*direction[1]>-.24 ||
    Math.abs(delta[0]*direction[1]-delta[1]*direction[0])>.28) throw new Error("Approach door on its centre line " + e.target);
  return direction.map((n,j)=>origin[j]+n*.88);
}
