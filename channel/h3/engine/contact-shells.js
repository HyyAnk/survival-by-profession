import { Vector3 } from "../vendor/three.module.js";

// A fall alone is not a death. A crawling or kneeling zombie can still move.
export function activeZombie(track, t) {
  if (!track.zombie || t >= (track.killedAt ?? Infinity)) return false;
  if (track.inactive?.some(k => t >= k.t0 && t < k.t1)) return false;
  const seg = track.segs.findLast(s => s.t0 <= t);
  return seg?.expr !== "dead_closed" && !/^z_dead_still/.test(seg?.clip?.name);
}

export function contactAllowance(a, b, t) {
  return activeZombie(a,t) && activeZombie(b,t) ? .1 : 0;
}

// Capsules in world metres. The shoulder line and the shirt sides cover the
// corners missed by the old single chest sphere.
export function bodyShells(j) {
  const d = j._dims, s = d.scale;
  const chest = j.chestP.clone().lerp(j.neckP,.5);
  const out = [
    [j.headP,j.headP,d.headR*s],
    [j.pelvisP,chest,(d.chestR+.013)*s],
    [j.shLP,j.shRP,(d.chestR+.012)*s],
    [chest,j.neckP,d.limbR*s],
  ];
  for (const side of ["L","R"]) {
    const shoulder = j["sh"+side+"P"], elbow = j["el"+side+"P"], hip = j["hip"+side+"P"];
    out.push([hip.clone().lerp(j.pelvisP,.43),shoulder.clone().lerp(j.neckP,.48),d.chestR*s],
      [shoulder,elbow,(d.limbR+.012)*s], [elbow,j["ha"+side+"P"],d.limbR*s],
      [hip,j["kn"+side+"P"],d.limbR*s], [j["kn"+side+"P"],j["an"+side+"P"],d.limbR*s]);
  }
  return out;
}

const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));

// Return the shortest outward displacement. A centre exactly on an axis
// exits towards the approaching arm instead of crossing through the body.
export function capsulePush(p, r, [a,b,radius], from, allowance = 0) {
  const axis = b.clone().sub(a), n = p.clone().sub(a);
  const u = clamp(n.dot(axis)/(axis.lengthSq() || 1),0,1);
  n.addScaledVector(axis,-u);
  const limit = radius+r-2*Math.min(radius,r)*allowance;
  if (n.lengthSq() >= limit*limit) return null;
  const distance = n.length();
  if (distance < 1e-7) n.copy(from).sub(p);
  if (n.lengthSq() < 1e-12) n.set(0,1,0);
  return n.setLength(limit-distance);
}

export function nearbySolids(colliders, root, reach) {
  const boxes = [];
  if (!colliders) return boxes;
  const map = colliders.map;
  for (const c of map.candidates?.(root, reach) ?? map.values()) {
    let center, half;
    const co = Math.cos(c.rotY || 0), si = Math.sin(c.rotY || 0);
    if (c.kind === "door") {
      const dx = c.alignX*c.width/2;
      center = [c.pivot[0]+dx*co,c.pivot[1]+c.height/2,c.pivot[2]-dx*si];
      half = [c.width/2,c.height/2,c.thickness/2];
    } else if (c.kind === "obb") {
      center = c.center;
      half = c.half;
    } else if (c.kind === "solid" || c.kind === "surface") {
      if (root.x < c.min[0]-reach || root.x > c.max[0]+reach ||
          root.z < c.min[2]-reach || root.z > c.max[2]+reach) continue;
      center = c.min.map((v,i) => (v+c.max[i])/2);
      half = c.max.map((v,i) => v-center[i]);
    } else continue;
    const dx = root.x-center[0], dz = root.z-center[2];
    if (Math.abs(dx*co-dz*si) > half[0]+reach || Math.abs(dx*si+dz*co) > half[2]+reach) continue;
    if (c.kind === "door" && c.solids) {
      for (const {offset:[x,y,z],half:part} of c.solids) {
        boxes.push({center:[center[0]+x*co+z*si,center[1]+y,center[2]-x*si+z*co],
          half:part,co,si});
      }
    } else boxes.push({center,half,co,si,leaf:c.kind === "door"});
  }
  return boxes;
}

export function boxPush(p, r, {center,half,co,si}, from) {
  const local = v => {
    const x=v.x-center[0], z=v.z-center[2];
    return [x*co-z*si,v.y-center[1],x*si+z*co];
  };
  const q = local(p), start = p === from ? q : local(from);
  // Body probes test a single point, with no swept segment to clip.
  if (p === from && (Math.abs(q[0]) >= half[0]+r || Math.abs(q[1]) >= half[1]+r || Math.abs(q[2]) >= half[2]+r)) return null;
  // Clip the approach to the first face, including a very thin door that the
  // whole hand could otherwise cross between two frames.
  let enter=0, exit=1, face=-1;
  for (let i=0;i<3;i++) {
    const d=q[i]-start[i], h=half[i]+r;
    if (Math.abs(d)<1e-9) {
      if (Math.abs(start[i])>h) return null;
      continue;
    }
    const a=(-h-start[i])/d, b=(h-start[i])/d;
    if (Math.min(a,b)>enter) { enter=Math.min(a,b); face=i; }
    exit=Math.min(exit,Math.max(a,b));
    if (exit<enter) return null;
  }
  if (face<0) {
    if (q.some((v,i)=>Math.abs(v)>=half[i]+r)) return null;
    face=[0,1,2].reduce((a,b)=>half[b]-Math.abs(q[b])<half[a]-Math.abs(q[a]) ? b : a);
  }
  const delta=[0,0,0];
  delta[face]=(Math.sign(start[face]) || Math.sign(q[face]) || 1)*(half[face]+r)-q[face];
  return new Vector3(delta[0]*co+delta[2]*si,delta[1],-delta[0]*si+delta[2]*co);
}
