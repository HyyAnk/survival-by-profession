// Refine authored two-person holds after both motion tracks have been sampled.
// Never feed the result back into the other actor's track or a rider attachment.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { place } from "./finger-contact.js";
import { closeHand } from "./human-hand.js";
import { carryHands } from "./partner-carry.js";
import { directedHold } from "./partner-holds.js";

const V=(...v)=>new Vector3(...v);
const world=node=>node.getWorldPosition(V());
const up=V(0,1,0);
const frame=(x,y)=>new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(x,y,V().crossVectors(x,y))
);

function meet(a,b,w,centerAt=null) {
  const axis=world(b.shoulderR).sub(world(a.shoulderR));
  axis.y*=.62;
  if(Math.hypot(axis.x,axis.z)<.12) return;
  axis.normalize();
  const normal=V().crossVectors(up,axis).normalize();
  const center=centerAt??world(a.handR).lerp(world(b.handR),.5);
  // Support each other at the pads, with both thumbs above the clasp. The
  // opposed cup profiles touch at 126 mm along, 72 mm across for a unit rig.
  for(const [fig,sign] of [[a,1],[b,-1]]) {
    const k=fig.handR.getWorldScale(V()).x;
    // Draw back along the line of the arms before rotating out of the clasp.
    // The small sideways arc keeps the two thumbs clear on entry and release.
    const across=.036+(.012+.24*w**3)*(1-w);
    const pos=center.clone().addScaledVector(axis,-sign*(.063+.24*(1-w))*k)
      .addScaledVector(normal,-sign*across*k);
    const q=frame(normal.clone().multiplyScalar(sign),axis.clone().multiplyScalar(-sign))
      .multiply(new Quaternion().setFromAxisAngle(V(1,0,0),.25));
    const pole=world(fig.shoulderR).addScaledVector(up,-.42).addScaledVector(normal,-sign*.22);
    closeHand(fig,"R","cup",.75*w);
    place(fig,"R",pos,q,MathUtils.smoothstep(w,0,.75),pole);
  }
}

const upright=new Set(["stand_relaxed","wait_shift","idle_alert","walk","walk_tired_mocap","walk_old_mocap"]);
const forward=f=>V(0,0,1).transformDirection(f.root.matrixWorld);

function handshake(a,b,c,t,w) {
  if(forward(a).dot(forward(b))>-.6) return;
  const start=world(a.shoulderR),end=world(b.shoulderR);
  if(start.distanceTo(end)>1.05 || end.clone().sub(start).dot(forward(a))<.45) return;
  const elapsed=t-c.t0-(c.fade??.2);
  const shake=MathUtils.clamp(elapsed/.84,0,1);
  // One short greeting. The authored window owns both the reach and release.
  const lift=.04*Math.sin(4*Math.PI*shake)*Math.sin(Math.PI*shake);
  meet(a,b,w,start.lerp(end,.5).addScaledVector(up,-.30+lift));
}

function beside(a,b,side,w) {
  const sign=side==="L"?1:-1, other=sign===1?"R":"L";
  const front=forward(a), across=V().crossVectors(up,front).normalize();
  const d=world(b.root).sub(world(a.root));
  if(front.dot(forward(b))<.75 || d.dot(across)*sign<.3 || d.length()>.9) return;
  const center=world(a["shoulder"+side]).lerp(world(b["shoulder"+other]),.5)
    .addScaledVector(front,.115).addScaledVector(up,-.51);
  const normal=across.clone().negate().applyAxisAngle(up,.58);
  const tangent=front.clone().applyAxisAngle(up,.58);
  for(const [f,s,k] of [[a,side,sign],[b,other,-sign]]) {
    const scale=f["hand"+s].getWorldScale(V()).x;
    const wrist=center.clone().addScaledVector(tangent,k*.034*scale)
      .addScaledVector(normal,k*.0193*scale).addScaledVector(across,-k*.115*(1-w)*scale);
    const pole=world(f["shoulder"+s]).addScaledVector(front,-.3).addScaledVector(across,.1*k);
    closeHand(f,s,"cup",.4*w);
    const q=frame(normal,up)
      .multiply(new Quaternion().setFromAxisAngle(V(1,0,0),-k*.21+.22))
      .multiply(new Quaternion().setFromAxisAngle(V(0,0,1),k*.135));
    place(f,s,wrist,q,w,pole);
  }
}

function assist(fig,other,c,side,w) {
  const chest=other.upperChest,sign=side==="L"?1:-1;
  const back=V(0,0,-1).transformDirection(chest.matrixWorld);
  const out=V(-sign,0,0).transformDirection(chest.matrixWorld);
  const [x,y,z]=c.offset;
  // Bring the wrist around the near side before laying the pad on the back.
  const scale=fig["hand"+side].getWorldScale(V()).x;
  const target=chest.localToWorld(V(x,y,z)).addScaledVector(out,(.139+.25*(1-w))*scale)
    .addScaledVector(back,(.035+.46*(1-w))*scale).addScaledVector(up,-.20*(1-w));
  const pole=world(fig["shoulder"+side]).addScaledVector(back,.52).addScaledVector(up,-.28);
  closeHand(fig,side,"cup",.16*w);
  place(fig,side,target,frame(back.multiplyScalar(sign),out),MathUtils.smoothstep(w,0,.46),pole);
}

function embrace(fig,other,c,side,w,vest) {
  const upper=c.point==="chest", body=upper?other.upperChest:other.pelvis;
  const sign=side==="L"?1:-1;
  const out=V(-sign,0,0).transformDirection(body.matrixWorld);
  const back=V(0,0,-1).transformDirection(body.matrixWorld);
  const lined=other.mountMeta.jacket || other.mountMeta.coat;
  const [x,y,z]=c.offset;
  const depth=-z-(upper ? .016 : .024)+(lined ? .017 : 0)+(vest ? .014 : 0);
  const target=body.localToWorld(V(x,y,-depth))
    .addScaledVector(back,.032*fig["hand"+side].getWorldScale(V()).x);
  // Slide a low hand up the ribs if the prescribed waist is outside the
  // arm's reach. Leave enough bend for the elbow to pass round the side.
  if(!upper) {
    const shoulder=world(fig["shoulder"+side]),elbow=world(fig["elbow"+side]);
    const length=shoulder.distanceTo(elbow)+elbow.distanceTo(world(fig["hand"+side]))-.057;
    const delta=shoulder.sub(target),axis=up.clone().transformDirection(body.matrixWorld);
    const rise=delta.dot(axis);
    const lift=rise-Math.sqrt(Math.max(0,length*length-delta.lengthSq()+rise*rise));
    target.addScaledVector(axis,MathUtils.clamp(lift,0,.2));
  }
  const q=frame(back.multiplyScalar(sign),out.clone());
  if(!upper) q.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),.48))
    .multiply(new Quaternion().setFromAxisAngle(V(0,0,1),-.32));
  const pole=world(fig["shoulder"+side]).addScaledVector(out,.48).addScaledVector(up,upper ? .06 : -.27);
  closeHand(fig,side,"cup",.14*w);
  place(fig,side,target,q,w,pole);
}

function clipAt(track,t) {
  const s=track?.segs.findLast(s=>s.t0<=t);
  if(!s || t>=s.t1 || s.hands || s.prop) return null;
  return s.clip?.name??s.clip;
}

function amount(c,t) {
  const fade=c.fade??.2, out=c.fadeOut??.25;
  return (fade?MathUtils.smoothstep(t,c.t0,c.t0+fade):1)
    *(out?1-MathUtils.smoothstep(t,c.t1-out,c.t1):1);
}

export function partnerHands(scene,figures,motionTracks,busy=()=>false,castById) {
  const carry=carryHands(figures,motionTracks,busy);
  const pairs=[];
  for(const c of scene.contacts??[]) {
    if(c.kind!=="hold" || c.keepHand || c.by===c.on || !/^hand[LR]$/.test(c.limb) ||
      c.frame || c.release!=null || c.weight!=null && c.weight!==1) continue;
    const a=figures.get(c.by),b=figures.get(c.on);
    const side=c.limb.at(-1);
    if(!a?.handShape?.(side,"cup") || !b?.handShape?.("R","cup") || a.isZombie || b.isZombie) continue;
    const by=motionTracks.get(c.by),on=motionTracks.get(c.on);
    if(!by || !on || by.freeze || on.freeze) continue;
    pairs.push({c,a,b,by,on,side,hold:c.clasp && directedHold(c,a,b,side)});
  }
  return t=>{
    for(const {hold} of pairs) hold?.reset();
    carry(t);
    for(const {c,a,b,by,on,side,hold} of pairs) {
      if(!(t>=c.t0 && t<c.t1) || !a.root.visible || !b.root.visible || busy(c.by,side)) continue;
      const first=clipAt(by,t),second=clipAt(on,t),w=amount(c,t);
      if(!w) continue;
      if(c.clasp) {
        if(upright.has(first) && upright.has(second)) hold?.pose(w,busy);
        continue;
      }
      if(side==="R" && c.point==="handR" && c.hand==="grip" && !c.offset?.some(Boolean) && !busy(c.on,"R")) {
        if(first==="helped_up" && second==="help_up") meet(b,a,w);
        if(first==="help_up" && second==="helped_up") meet(a,b,w);
        if(upright.has(first) && upright.has(second)) handshake(a,b,c,t,w);
      }
      if(upright.has(first) && upright.has(second)) {
        const other=side==="L"?"R":"L";
        if(c.hand==="grip" && c.point==="hand"+other && !c.offset?.some(Boolean) && !busy(c.on,other))
          beside(a,b,side,w);
        if(c.hand==="open" && c.point==="chest" && c.offset?.length===3 &&
          c.offset.every(Number.isFinite) && c.offset[2]<0 && forward(a).dot(forward(b))>.75 &&
          !b.mountMeta.hasBackpack) assist(a,b,c,side,w);
      }
      if(first==="embrace" && second==="embrace" && c.hand==="open" &&
         c.offset?.length===3 && c.offset.every(Number.isFinite) && c.offset[2]<0 &&
         c.point===(side==="L"?"chest":"pelvis") && !b.mountMeta.hasBackpack)
        embrace(a,b,c,side,w,castById?.get(c.on)?.vest);
    }
  };
}
