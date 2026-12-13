import { Quaternion, Vector3 } from "../vendor/three.module.js";
import { fkPose, solveArm } from "./motion-ik.js";
import { smoothstep } from "./motion.js";

export function placeWrist(P,D,F,side,target,pole) {
  const arm = solveArm(F["sh"+side+"P"],target,pole,D.arm1,D.arm2);
  P.q["sh"+side] = F.chestQ.clone().invert().multiply(arm.q);
  P.n["el"+side] = arm.elbow;
}

export function checkDesk(s,clip,D) {
  const table=s.table;
  if (!clip.desk && !table) return;
  if (!table || ![table.height,table.edge,table.thickness??.04].every(Number.isFinite) ||
      table.edge<.08 || table.edge>.67*D.scale || (table.thickness??.04)<=0)
    throw Error("Invalid table or table out of reach");
  const h=s.at ? s.at[1]-(s.floor??0) : s.height??.42;
  if (s.kind==="seat" && table.height-(table.thickness??.04)<h+(D.pelvisR+D.limbR)*D.scale)
    throw Error("Table leaves no knee clearance");
  if (table.height>h+(s.kind==="stand"?1.2:.57)*D.scale) throw Error("Table too high");
}

function wrist(id,side,F,D,top,edge,u) {
  const left=side==="L", sign=left?1:-1;
  const cycle=2*Math.PI*u, lift=Math.sin(Math.PI*u)**2;
  const pos=F.pelvisP.clone();
  pos.y=top+D.handR;
  pos.x+=sign*.165;
  pos.z+=edge+.095;
  if (id==="type") {
    pos.x+=-sign*.065+.015*Math.sin(2*cycle);
    pos.y+=.013*(1+sign*Math.cos(4*cycle));
    pos.z+=.02*Math.cos(3*cycle);
  }
  if (id==="nap") {pos.x-=sign*.09;pos.z+=left?.105:.025;}
  if (left) return pos;
  switch(id) {
    case "chin": return F.headP.clone().add(new Vector3(-.05,-D.headR-D.handR,.045));
    case "mouse": pos.x-=.05+.045*Math.sin(cycle);pos.z+=.033*Math.sin(2*cycle);break;
    case "write": case "sign":
      pos.x+=.12-.13*(id==="sign"?u:Math.min(1,u/.82)*(1-smoothstep(.82,1,u)))+.014*Math.cos(6*cycle);
      pos.z+=.016*Math.sin(6*cycle);pos.y+=.008;break;
    case "page": pos.x+=.29*smoothstep(.16,.84,u);pos.y+=.13*lift;break;
    case "eat": pos.lerp(F.headP.clone().add(new Vector3(-.06,-.16,.218)),lift);break;
    case "reach": pos.z+=.24*lift;pos.y+=.046*lift;break;
    case "push": pos.z+=.2*smoothstep(.18,.77,u);break;
  }
  return pos;
}

export function deskContact(P,D,s,root,id,u) {
  const top=(s.table.height+(s.floor??root.y??0)-(root.y??0))/D.scale;
  const edge=s.table.edge/D.scale;
  if (id==="nap") {
    const original=P.q.lowSpineRot.clone();
    let lo=-.95,hi=.44;
    for(let i=0;i<14;i++) {
      const angle=(lo+hi)/2;
      P.q.lowSpineRot.copy(original).multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),angle));
      if(fkPose(P,D).headP.y<top+D.headR+2*D.handR) hi=angle;
      else lo=angle;
    }
  }
  const F=fkPose(P,D);
  for(const side of ["L","R"]) {
    if(id==="one_hand" && side==="L") continue;
    const sign=side==="L"?1:-1;
    const target=wrist(id,side,F,D,top,edge,u);
    const pole=new Vector3(sign,.48,-.63);
    const sh=F["sh"+side+"P"];
    if(id==="elbows") {
      const dy=top+D.limbR-sh.y;
      const dz=Math.sqrt(Math.max(0,D.arm1**2-dy*dy));
      pole.set(0,dy,dz);
      target.copy(sh).add(pole).add(new Vector3(-sign*.09,.095,.225));
    }
    // Keep the hand on the plane when horizontal reach runs out.
    const max=Math.sqrt(Math.max(0,((D.arm1+D.arm2)*.996)**2-(target.y-sh.y)**2-(target.x-sh.x)**2));
    target.z=Math.min(target.z,sh.z+max);
    placeWrist(P,D,F,side,target,pole);
  }
}

export function chairPosition(s,clip,u) {
  const distance=(s.travel??.18)*clip.slide*smoothstep(.17,.81,u);
  return [s.at[0]+Math.sin(s.yaw??0)*distance,s.at[1],s.at[2]+Math.cos(s.yaw??0)*distance];
}

// The visual chair and its collision volume follow the same absolute clock as the hips.
export function movingChairs(tracks,instances,colliders) {
  const paths=new Map();
  for (const track of tracks.values()) for (const seg of track.segs) {
    const s=seg.support;
    if (!seg.clip?.slide || !s?.chair) continue;
    const group=instances.get(s.chair)?.group;
    if (!group) throw Error("Missing sliding chair "+s.chair);
    if (!paths.has(group)) paths.set(group,[]);
    paths.get(group).push(seg);
  }
  return t=>{
    for (const [group,segs] of paths) {
      const seg=segs.findLast(a=>a.t0<=t)??segs[0],s=seg.support;
      const [x,y,z]=chairPosition(s,seg.clip,(t-seg.t0)*seg.rate/seg.clip.dur);
      group.position.set(x,s.floor??0,z);
      const h=y-group.position.y;
      colliders.setObb(s.chair,[x,y-h/2,z],[(s.width??.46)/2,h/2,(s.depth??.44)/2],s.yaw??0);
    }
  };
}
