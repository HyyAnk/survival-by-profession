// Fit the grouped mesh after terrain IK, keeping the original contact clock,
// elbow pole, trajectory, and all independent reaches in the motion track.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { padOffset, place } from "./finger-contact.js";
import { closeHand } from "./human-hand.js";
import { freezeFwd } from "./motion-track.js";
import { maskOf } from "./motion.js";
import { propMask } from "./prop-layers.js";

const V=(...xyz)=>new Vector3(...xyz);
const up=V(0,1,0);
const world=node=>node.getWorldPosition(V());
const rotation=(x,y,z=V().crossVectors(x,y))=>new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
const active=(row,t)=>t>=row.t0 && t<(row.t1??Infinity);
const arm=(mask,side)=>!mask || mask["sh"+side] || mask["el"+side] || mask["wrist"+side];
const smooth=MathUtils.smoothstep;

function assigned(track,seg,side,t) {
  if(typeof seg.hands==="string" || seg.hands?.[side] || seg["wrist"+side] || seg.prop || seg.board) return true;
  if(track.reach.some(r=>!r.terrainGrip && r.limb==="hand"+side && active(r,t))) return true;
  if(track.adds.some(a=>active(a,t) && arm(maskOf(a.mask),side))) return true;
  return track.layers.some(layer=>{
    const row=layer.segs.findLast(s=>(s.tPose??s.t0)<=t);
    if(!row?.clip || !active(row,t)) return false;
    const mask=typeof row.clip.mask==="object"?row.clip.mask:propMask(row,maskOf(layer.mask));
    return arm(mask,side);
  });
}

// The prefab has its first rung at .85 gap, with side rails 36 mm wide.
// Hand-authored abstract ladders have integral rungs and no implied rails.
function rungPoint(r,scale) {
  const {frame:f,rail}=r.terrainGrip;
  const axis=V(f.fz,0,-f.fx), origin=V(f.p.x,f.base,f.p.z);
  const delta=V(...r.target).sub(origin);
  let along=delta.dot(axis), level=Math.round((delta.y-.02*scale)/f.gap);
  if(rail) {
    const limit=Math.max(0,rail.width/2-.018-.05*scale);
    along=MathUtils.clamp(along,-limit,limit);
    const count=Math.max(2,Math.floor((Math.max(.6,f.top-f.base)-.08)/f.gap));
    if(level>count) return null;
    level=Math.max(1,level)-.15;
  }
  return origin.addScaledVector(axis,along).addScaledVector(up,level*f.gap);
}

function ropePoint(r,others,scale) {
  const {frame:f,rail}=r.terrainGrip;
  const point=V(f.p.x,r.target[1],f.p.z);
  const partner=others.find(other=>other.limb!==r.limb && other.terrainGrip.on==="rope" &&
    other.t0<r.t1 && r.t0<other.t1 && Math.abs(other.target[1]-point.y)<.12*scale);
  const sign=partner && (partner.target[1]===point.y ? (r.limb==="handL"?1:-1) : Math.sign(point.y-partner.target[1]));
  if(partner) point.y=(partner.target[1]+point.y)/2+sign*.062*scale;
  // Knots are wider than the bore of the curled hand. Pick a stable side
  // of each knot once, including when two hands pass on the same span.
  if(rail) {
    const i=Math.round((point.y-f.base)/.55), knot=f.base+i*.55;
    const clearance=.061*scale+1.45*rail.radius;
    if(i>0 && knot<=f.top && Math.abs(point.y-knot)<clearance)
      point.y=knot+(sign || Math.sign(point.y-knot) || 1)*clearance;
  }
  return point;
}

// Blend in world space. The elbow itself rotates during the IK fade, so
// interpolating the wrist relative to that moving frame can flip a thumb.
function fit(fig,side,target,q,k,elbow) {
  const joint=fig["hand"+side];
  const start=joint.getWorldQuaternion(new Quaternion());
  place(fig,side,target,q,k,elbow);
  if(k===1) return;
  const parent=joint.parent.getWorldQuaternion(new Quaternion());
  joint.quaternion.copy(parent.invert().multiply(start.slerp(q,k)));
  joint.updateMatrixWorld(true);
}

function grip(fig,side,r,k) {
  const {frame:f,on}=r.terrainGrip;
  const sign=side==="L"?1:-1, rope=on==="rope" || r.vertical;
  const forward=V(f.fx,0,f.fz), across=V(f.fz,0,-f.fx);
  const z=rope?up:across.clone().multiplyScalar(-sign);
  const y=rope?forward.multiplyScalar(-.98).addScaledVector(across,.20*sign).normalize():
    forward.multiplyScalar(-.74).addScaledVector(up,-.67).normalize();
  const q=rotation(V().crossVectors(y,z),y,z);
  // Mesh-space centre of the channel between the closing pad and thumb.
  const scale=fig["hand"+side].getWorldScale(V()).x;
  const offset=rope?V(-sign*.055,-.046,0):V(-sign*.039,-.061,0);
  const target=r.point.clone().addScaledVector(offset.applyQuaternion(q),-scale);
  const elbow=world(fig["elbow"+side]);
  if(rope) {
    const shoulder=world(fig["shoulder"+side]);
    const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(world(fig["hand"+side]))-.002;
    const plan=Math.hypot(target.x-shoulder.x,target.z-shoulder.z);
    const rise=Math.sqrt(Math.max(0,reach**2-plan**2));
    target.y=MathUtils.clamp(target.y,shoulder.y-rise,shoulder.y+rise);
  }
  closeHand(fig,side,"grip",MathUtils.lerp(.23,rope?.90:.95,k));
  const thumb=fig.handShape(side,"grip").getObjectByName("thumb");
  thumb.morphTargetInfluences[0]=1-MathUtils.lerp(.15,rope?.12:.92,k);
  fit(fig,side,target,q,k,elbow);
}

function support(fig,side,r,k) {
  const {frame:f,top}=r.terrainGrip;
  const y=top??f?.top;
  if(y==null) return;
  const normal=up.clone().multiplyScalar(side==="L"?1:-1);
  const target=V(...r.target), elbow=world(fig["elbow"+side]);
  const shoulder=world(fig["shoulder"+side]);
  const direction=target.clone().sub(elbow).setY(0);
  // In a vault the body crosses the wrist. Let the palm fan sideways
  // instead of keeping fingers straight ahead behind a passing shoulder.
  const forward=V(f.fx,0,f.fz);
  const along=direction.dot(forward);
  direction.addScaledVector(forward,.05*Math.max(0,1+along));
  if(direction.lengthSq()<1e-8) direction.copy(forward);
  const q=rotation(normal,direction.normalize().negate());
  fig.setHandSide(side,"flat");
  const hand=fig.handShape(side,"flat"),scale=fig["hand"+side].getWorldScale(V()).x;
  target.y=y-scale*Math.min(...["pad","thumb"].map(p=>padOffset(hand,p,q,up).y));
  const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(world(fig["hand"+side]))-.002;
  const height=target.y-shoulder.y;
  const radius=Math.sqrt(Math.max(0,reach**2-height**2));
  const delta=target.clone().sub(shoulder).setY(0);
  if(Math.abs(height)>reach) k*=1-smooth(Math.abs(height)-reach,0,.12);
  target.copy(shoulder).addScaledVector(up,height).add(delta.clampLength(0,radius));
  place(fig,side,target,q,k,elbow);
}

function balance(fig,side,k) {
  const joint=fig["hand"+side];
  const back=world(fig["elbow"+side]).sub(world(joint)).setY(0).normalize();
  if(!back.lengthSq()) return;
  const q=rotation(up.clone().multiplyScalar(side==="L"?1:-1),back);
  const parent=joint.parent.getWorldQuaternion(new Quaternion());
  joint.quaternion.slerp(parent.invert().multiply(q),k);
  joint.updateMatrixWorld(true);
}

function windows(track,side) {
  const holds=track.reach.filter(r=>r.terrainGrip && r.limb.startsWith("hand"));
  return holds.filter(r=>r.limb==="hand"+side).map(r=>{
    const {on,frame}=r.terrainGrip;
    const scale=track.dims.scale;
    if(on==="rung" && frame) {
      const point=rungPoint(r,scale);
      if(point) return {...r,point};
      // Above the last rung the prefab continues with two upright rails.
      const along=(side==="L"?1:-1)*r.terrainGrip.rail.width/2;
      const y=r.terrainGrip.rail.loop?r.target[1]:frame.top-.06*scale;
      return {...r,vertical:true,point:V(frame.p.x+along*frame.fz,y,frame.p.z-along*frame.fx)};
    }
    if(on==="rope" && frame) return {...r,point:ropePoint(r,holds,scale)};
    return r;
  });
}

function sample(fig,track,seg,side,rows,t) {
  if(seg.clip?.name==="balance_walk") {
    const amount=seg.fade>0?smooth(t,seg.t0,seg.t0+seg.fade):1;
    balance(fig,side,amount*(1-smooth(t,seg.t1-.2,seg.t1)));
    return;
  }
  const r=rows.findLast(row=>active(row,t));
  if(!r) {
    if(!seg.noGrips && seg.clip?.climb && fig.getHands()[side]==="grip") closeHand(fig,side,"grip",.23);
    return;
  }
  const k=(r.fade?smooth(t,r.t0,r.t0+r.fade):1)*(r.fadeOut?1-smooth(t,r.t1-r.fadeOut,r.t1):1);
  if(r.point) grip(fig,side,r,k);
  else if(r.hand==="flat" && ["top","ledge"].includes(r.terrainGrip.on)) support(fig,side,r,k);
}

export function traversalHands(scene,figures,motionTracks,busy=()=>false) {
  const actors=[];
  for(const [id,track] of motionTracks) {
    const fig=figures.get(id);
    if(!fig?.handShape?.("L","rest") || fig.isZombie || track.zombie) continue;
    if(!track.reach.some(r=>r.terrainGrip) && !track.segs.some(s=>s.clip?.name==="balance_walk")) continue;
    actors.push({id,track,fig,L:windows(track,"L"),R:windows(track,"R")});
  }
  return time=>{
    for(const actor of actors) {
      const {id,track,fig}=actor;
      if(!fig.root.visible) continue;
      const t=freezeFwd(track.freeze,time),seg=track.segs.findLast(s=>s.t0<=t);
      if(!seg) continue;
      for(const side of ["L","R"]) {
        if(busy(id,side,time) || assigned(track,seg,side,t)) continue;
        sample(fig,track,seg,side,actor[side],t);
      }
    }
  };
}
