import { presentAt } from "./actor-presence.js";
import { Vector3 } from "../vendor/three.module.js";
import { boxPush, contactAllowance, nearbySolids } from "./contact-shells.js";

// Resolve the remaining head/torso overlap after leaning. Work on private
// world-space probes so evaluating A before B or B before A gives the same pose.
function entry(track, t, read) {
  const { result, joints:j } = read(track,t);
  const d = track.dims, r = result.root;
  const points = [[j.headP,d.headR*d.scale],[j.chestP.clone().lerp(j.neckP,.5),d.chestR*d.scale],
    [j.pelvisP,d.pelvisR*d.scale]];
  const supported = Object.values(result.reaching).some(c=>c.floor && c.w>.99);
  return { track, result, points, anchor:new Vector3(r.x,0,r.z), offset:new Vector3(), supported,
    boxes:nearbySolids(track.solidsAt?.(t),r,1.75*d.scale) };
}

function move(a,v,k) {
  a.offset.addScaledVector(v,k);
  for (const [p] of a.points) p.addScaledVector(v,k);
}

function separate(a,b,allowance) {
  const share = a.supported!==b.supported ? (a.supported ? 0 : 1) : .5;
  for (const [p,r] of a.points) for (const [q,s] of b.points) {
    const touch=r+s-allowance*2*Math.min(r,s);
    const dy=p.y-q.y;
    if (p.distanceToSquared(q)>=touch*touch) continue;
    const dir=p.clone().sub(q).setY(0);
    const len=dir.length();
    if (len<1e-7) dir.set(1,0,0);
    dir.setLength(Math.sqrt(Math.max(0,touch*touch-dy*dy))-len);
    move(a,dir,share);
    move(b,dir,share-1);
  }
}

// A leaning head and a displaced pelvis must leave a thin leaf on the
// same side. Use the authored body centre, never the last rendered frame.
// Only constrain the panel itself. Its free edge and openings stay usable.
export function bodyPush(p,r,box,anchor) {
  const push=boxPush(p,r,box,p);
  if (!push || !box.leaf) return push;
  const {center,half,co,si}=box;
  const dx=p.x-center[0], dz=p.z-center[2];
  if (Math.abs(dx*co-dz*si)>half[0] || Math.abs(p.y-center[1])>half[1]) return push;
  const side=(anchor.x-center[0])*si+(anchor.z-center[2])*co;
  const distance=dx*si+dz*co;
  const k=(Math.sign(side)||1)*(half[2]+r)-distance;
  return new Vector3(si*k,0,co*k);
}

function resolve(tracks,t,read) {
  const entries = new Map();
  for (const [id,tr] of tracks) if (tr.spec.solidContacts && presentAt(tr.presence ?? tr.spec,t))
    entries.set(id,entry(tr,t,read));
  const pairs=[];
  for (const a of entries.values()) {
    for (const id of a.track.others || []) {
      const b=entries.get(id);
      if (!b || a.track.rank>=b.track.rank || a.points[2][0].distanceToSquared(b.points[2][0])>6.25) continue;
      pairs.push([a,b,contactAllowance(a.track,b.track,t)]);
    }
  }
  for (let pass=0;pass<8;pass++) {
    for (const [a,b,k] of pairs) separate(a,b,k);
    for (const a of entries.values()) for (const box of a.boxes) for (const [p,r] of a.points) {
      const push=bodyPush(p,r,box,a.anchor);
      if (push) move(a,push,1);
    }
  }
  for (const a of entries.values()) {
    const {x,y,z}=a.offset, root=a.result.root;
    if (x || y || z) a.result={...a.result,root:{...root,x:root.x+x,y:(root.y||0)+y,z:root.z+z}};
  }
  return entries;
}

export function contactFrame(tracks,read) {
  let time, entries;
  return (id,t)=>{
    if (t!==time) {
      entries=resolve(tracks,t,read);
      time=t;
    }
    return entries.get(id);
  };
}
