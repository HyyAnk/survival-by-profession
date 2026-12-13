// Support points are in world metres. Without an anchor the clip owns XZ
// and height is measured from the actor's floor, including on raised storeys.
import { Vector3 } from "../vendor/three.module.js";
import { bodySpheres, fkPose, solveFoot, solveLeg } from "./motion-ik.js";
import { chairPosition, checkDesk, deskContact, placeWrist } from "./desk-contact.js";
import { alignPlane, groundPlane } from "./support-plane.js";
import { soleHeight } from "./foot-contact.js";
import { clamp, cloneQPose, lerp, smoothstep } from "./motion.js";

export function checkSupport(s,clip,D) {
  if (!["seat","bed","ground","stand"].includes(s.kind)) throw Error("Unknown posture support");
  checkDesk(s,clip,D);
  if (s.slope!=null && !(Array.isArray(s.slope) && s.slope.length===2 && s.slope.every(Number.isFinite) && Math.hypot(...s.slope)<=.42))
    throw Error("Invalid support slope");
  if (clip.slide && ((s.chair && !s.at) || !Number.isFinite(s.yaw??0) || !(Number.isFinite(s.travel??.18) && (s.travel??.18)>0 && (s.travel??.18)<=.45)))
    throw Error("Invalid sliding chair support");
  if (s.at != null && !(Array.isArray(s.at) && s.at.length === 3 && s.at.every(Number.isFinite)))
    throw Error("Expected support.at XYZ");
  for (const key of ["height","footrest","sink","depth","width","floor","armrest","back"]) {
    if (s[key] != null && !Number.isFinite(s[key])) throw Error("Invalid support." + key);
  }
  const h = s.at ? s.at[1] - (s.floor ?? 0) : s.height ?? (s.kind === "seat" ? .42 : 0);
  if (h < 0 || (s.kind === "seat" && (h < .15 || h > 1.1)) ||
      (s.footrest ?? 0) < 0 || (s.footrest != null && s.footrest >= h) ||
      (s.sink ?? 0) < 0 || (s.sink ?? 0) > Math.min(.12,h) ||
      (s.depth ?? 1) <= 0 || (s.width ?? 1) <= 0) throw Error("Invalid support dimensions");
}

function anchor(s,root,D) {
  if (!s.at) return new Vector3(0,(s.height ?? (s.kind === "seat" ? .42 : 0))/D.scale,0);
  return new Vector3(s.at[0]-root.x,s.at[1]-(root.y || 0),s.at[2]-root.z)
    .applyAxisAngle(new Vector3(0,1,0),-root.yaw).divideScalar(D.scale);
}

export function supportGaps(P,D,normal = new Vector3(0,1,0)) {
  const f = fkPose(P,D);
  const gaps = bodySpheres(f,D).map(([name,p,r]) => [name,p.dot(normal)-r*normal.length()]);
  for (const side of ["L","R"]) gaps.push(["sole"+side,
    f["an"+side+"P"].dot(normal)-soleHeight(D,f["ft"+side+"Q"],normal)]);
  return gaps;
}

function seatFeet(P,D,s,root,feet,seat) {
  const F = fkPose(P,D);
  const floor = ((s.floor ?? root.y ?? 0) - (root.y ?? 0) + (s.footrest ?? 0))/D.scale;
  const drop = F.pelvisP.y - floor - D.ankleH;
  const free = drop > D.legLen + .15;
  for (const side of ["L","R"]) {
    const sign = side === "L" ? 1 : -1;
    const hip = F["hip"+side+"P"];
    const cross = seat.cross && side === "R";
    const target = hip.clone().add(cross ? new Vector3(.36,-.21,.43) :
      new Vector3(sign*.036,free ? -D.legLen : -drop,D.legLen*.98));
    if (seat.edge && !free) target.z-=Math.max(0,(s.depth??.46)/2-.105)/D.scale;
    if (seat.footOffset && !free) target.z+=seat.footOffset/D.scale;
    const leg = solveFoot(D,hip,{pos:target,surface:floor,w:free?0:1,pitch:0,authored:free?.35:0},
      cross ? new Vector3(.2,.8,1) : new Vector3(sign*.09,0,1),0);
    P.q["hip"+side] = F.pelvisQ.clone().invert().multiply(leg.q);
    P.n["knee"+side] = leg.knee;
    P.n["ankle"+side] = leg.angle;
    P.n["ankleRoll"+side] = leg.roll;
    feet[side] = {planted:!free&&!cross,w:free||cross?0:1,stepping:false};
  }
}

function chairArms(P,D,s,seat,top) {
  const F = fkPose(P,D);
  for (const side of ["L","R"]) {
    const sign = side === "L" ? 1 : -1;
    const target = seat.arms ? new Vector3(F.pelvisP.x+sign*(s.width ?? .54)/2/D.scale,
      top+(s.armrest ?? .22)/D.scale+D.handR,F.pelvisP.z+.2) :
      F["kn"+side+"P"].clone().add(new Vector3(-sign*.05,.085,.16));
    placeWrist(P,D,F,side,target,new Vector3(sign*.25,-1,-.6));
  }
}

function restArms(P,D,name) {
  const F = fkPose(P,D), y = F.pelvisP.y-D.pelvisR;
  for (const side of ["L","R"]) {
    const sign = side==="L"?1:-1;
    const shoulder=F["sh"+side+"P"];
    let target, pole = new Vector3(sign,-.22,.12);
    if (name==="ground_cross") {
      const ankle=new Vector3(F.pelvisP.x-sign*.085,y+(sign>0?.155:.09),F.pelvisP.z+(sign>0?.36:.27));
      const leg=solveLeg(F["hip"+side+"P"],ankle,new Vector3(sign,.24,.4),D.legLen);
      P.q["hip"+side]=F.pelvisQ.clone().invert().multiply(leg.q);
      P.n["knee"+side]=leg.knee;
      P.n["ankle"+side]=.85;
      P.n["ankleRoll"+side]=0;
    } else if (name==="ground_hands") {
      target = new Vector3(F.pelvisP.x+sign*.23,y+D.handR,F.pelvisP.z-.29);
      pole = new Vector3(sign,0,-1);
    } else if (name==="lie_prone_elbows" || name==="lie_prone_look") {
      const dy = y+D.limbR-shoulder.y;
      const dz = -Math.sqrt(Math.max(0,D.arm1**2-dy**2));
      pole = new Vector3(0,dy,dz);
      target = shoulder.clone().add(pole).add(new Vector3(0,0,-D.arm2));
    } else if (name==="lie_prone_hands" || name==="lie_hands_behind") {
      const dir = name==="lie_prone_hands" ? -sign : sign;
      target = new Vector3(F.headP.x+dir*.185,y+D.handR,F.headP.z+.09);
      pole = new Vector3(dir,0,.12);
    } else if (name==="lie_shade" && side==="R") {
      target = F.headP.clone().add(new Vector3(.035,D.headR+.045,-.015));
    }
    if (target) placeWrist(P,D,F,side,target,pole);
  }
}

function clearFace(P,D) {
  const f=fkPose(P,D);
  for(const side of ["L","R"]) {
    const hand=f["ha"+side+"P"],d=hand.clone().sub(f.headP);
    const gap=D.headR+D.handR+.003;
    if(d.length()>=gap) continue;
    const goal=f.headP.clone().add(d.setLength(gap));
    const pole=f["el"+side+"P"].clone().sub(f["sh"+side+"P"]);
    placeWrist(P,D,f,side,goal,pole);
  }
}

function fit(P,track,s,root,feet,clip,u) {
  const D=track.dims;
  if (clip.slide && s.at) s={...s,at:chairPosition(s,clip,u)};
  const seat = clip.slide ? {footOffset:(s.travel??.18)*(clip.slide>0?1-smoothstep(.17,.81,u):smoothstep(.17,.81,u))} : clip.seat ?? {};
  const a = anchor(s,root,D), p = P.pos.pelvisPos;
  if (s.at) { p.x = a.x; p.z = a.z; }
  else if (clip.slide) p.z+=clip.slide*(s.travel??.18)*smoothstep(.17,.81,u)/D.scale;
  const top = a.y - (s.sink ?? seat.sink ?? 0)/D.scale;
  if (s.kind === "seat") {
    p.y = top + D.pelvisR - D.s0;
    if (seat.edge) p.z += Math.max(0,(s.depth ?? .46)/2-.105)/D.scale;
    if (seat.back && s.back != null) {
      const f = fkPose(P,D);
      p.z += f.pelvisP.z - f.neckP.z + D.chestR - s.back/D.scale;
    }
    seatFeet(P,D,s,root,feet,seat);
    if (seat.arms || seat.braced) chairArms(P,D,s,seat,top);
  } else if (s.kind!=="stand") {
    if (clip.bedTurn) {
      const turn=clip.bedTurn(u);
      p.z=a.z+((s.depth??2.16)/2-.13)*(1-smoothstep(.08,.86,turn))/D.scale;
      p.y=top+D.pelvisR-D.s0;
      const sit=cloneQPose(P);
      seatFeet(sit,D,s,root,feet,{});
      if (turn>.04) for(const side of ["L","R"]) feet[side]={w:0,planted:false,stepping:true};
      mix(P,sit,1-smoothstep(.04,.38,turn));
      if (turn<.38) return;
    }
    if (clip.from==="lie_prone_elbows" || clip.then==="lie_prone_elbows") {
      const braced=cloneQPose(P);
      restArms(braced,D,"lie_prone_elbows");
      mix(P,braced,1-smoothstep(0,.28,clip.from==="lie_prone_elbows"?u:1-u));
    } else restArms(P,D,clip.name);
    if (clip.name==="ground_tree" && s.back!=null) {
      const f=fkPose(P,D);
      p.z+=f.pelvisP.z-f.neckP.z+D.chestR-s.back/D.scale;
    }
    clearFace(P,D);
    const {normal,high}=s.kind==="ground"?groundPlane(track,root,s):{normal:new Vector3(0,1,0),high:0};
    alignPlane(P,normal);
    const origin=a.x*normal.x+a.z*normal.z;
    p.y += top+high+origin-Math.min(...supportGaps(P,D,normal).map(([,gap])=>gap));
  }
  if (clip.desk) deskContact(P,D,s,root,clip.desk,u);
}

// Accumulate the same weights as the authored crossfade, even while seeking backwards.
export function fitSupports(track,root,P,feet,active,phase) {
  let total = 0;
  const source = cloneQPose(P);
  for (const {seg,e} of active) {
    const s = seg.support;
    if (!s || !e) continue;
    const weight = e * (seg.clip.load?.(phase(seg)) ?? 1);
    if (weight <= 0) continue;
    const candidate = cloneQPose(source), locks = {};
    fit(candidate,track,s,root,locks,seg.clip,phase(seg));
    total += weight;
    const w = weight/total;
    if (weight >= .5) Object.assign(feet,locks);
    if (total === weight) Object.assign(P,candidate);
    else mix(P,candidate,w);
  }
  if (total && total < 1) mix(P,source,1-total);
  refitPlantedFeet(track.dims,active,root,P,feet,total);
}

function refitPlantedFeet(D,active,root,P,feet,total) {
  const transfer=active.find(a=>a.e>0 && ["seat_lower","seat_rise"].includes(a.seg.clip?.name));
  const seats=active.filter(a=>a.e>0 && a.seg.support?.kind==="seat");
  if (transfer || (seats.length>1 && !seats.some(a=>a.seg.clip.seat?.cross))) {
    const s=(transfer??seats[0]).seg.support;
    const a=anchor(s,root,D),f=fkPose(P,D);
    const floor=((s.floor??root.y??0)-(root.y??0))/D.scale;
    for (const side of ["L","R"]) {
      const sign=side==="L"?1:-1;
      const target=new Vector3((s.at?a.x:0)+sign*(D.hipX+.036),floor+D.ankleH,
        (s.at?a.z:-.39)+D.legLen*.98);
      const goal=f["an"+side+"P"].clone();
      if(transfer) goal.lerp(target,Math.min(1,transfer.e+total));
      if(!transfer && !feet[side].planted) continue;
      goal.y=floor+D.ankleH;
      const leg=solveFoot(D,f["hip"+side+"P"],{pos:goal,surface:floor,w:1,pitch:0,authored:0},new Vector3(sign*.09,0,1),0);
      P.q["hip"+side]=f.pelvisQ.clone().invert().multiply(leg.q);
      P.n["knee"+side]=leg.knee;
      P.n["ankle"+side]=leg.angle;
      P.n["ankleRoll"+side]=leg.roll;
      feet[side]={w:1,planted:true,stepping:false};
    }
  }
}

function mix(P,B,w) {
  P.pos.pelvisPos.lerp(B.pos.pelvisPos,w);
  for (const k in P.q) P.q[k].slerp(B.q[k],w);
  for (const k in P.n) P.n[k] = lerp(P.n[k],B.n[k] ?? 0,clamp(w,0,1));
}
