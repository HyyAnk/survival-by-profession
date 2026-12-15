// Post-placement comfort pass for Rig D. A clip's grip tag is also used by
// empty-handed extras. Only actual contacts have a world-space constraint.
import { MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { relaxWrists } from "./arm-joints.js";
import { place } from "./finger-contact.js";
import { boardSurfaces, gripClearance } from "./board-hands.js";
import { FIST, itemGrip } from "./item-hands.js";
import { freezeFwd } from "./motion-track.js";
import { easePropWrist, wristBend } from "./prop-wrist.js";

const world=node=>node.getWorldPosition(new Vector3());
const active=(entry,t)=>entry.t0<=t && t<(entry.t1??Infinity);
const sides=["L","R"];
const freeLimit=1.04; // start of relaxWrists' soft limit for a human
const unbound=new Set(["grip","grab","pinch","cup","flat","open","fist"]);

// A small pole adjustment can reduce the remaining bend without changing
// either end of the arm. Use the actual fitted lengths, not the reference rig.
function balanceElbow(fig,side) {
  const upper=fig["shoulder"+side], elbow=fig["elbow"+side], hand=fig["hand"+side];
  const key="wrist"+side, sh="sh"+side;
  const pose={q:{[sh]:upper.quaternion,[key]:hand.quaternion},n:{["el"+side]:elbow.rotation.x}};
  const dims={arm1:elbow.position.length(),arm2:hand.position.length()};
  for(let i=0;i<4;i++) {
    const w=MathUtils.smoothstep(wristBend(pose.q[key]),.7,1.3);
    if(!w) break;
    easePropWrist(pose,side,dims,w);
  }
  upper.quaternion.copy(pose.q[sh]);
  hand.quaternion.copy(pose.q[key]);
}

// In the repair clips a round grip permits rotation about local Z. The prop
// has already been placed. Keep its centre and axis fixed, bringing the wrist
// round the grip toward the elbow, then solve the arm to that new wrist.
function rollAtGrip(fig,side,bend) {
  const upper=fig["shoulder"+side], elbow=fig["elbow"+side], hand=fig["hand"+side];
  const pivot=hand.localToWorld(new Vector3(...FIST[side]));
  const orientation=hand.getWorldQuaternion(new Quaternion()), pole=world(elbow);
  const aim=pivot.clone().sub(pole).applyQuaternion(orientation.clone().invert());
  const weight=MathUtils.smoothstep(bend,freeLimit,1.8)*MathUtils.smoothstep(Math.hypot(aim.x,aim.y),.01,.06);
  const roll=Math.atan2(aim.x,-aim.y)*weight;
  const rotation=orientation.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),roll));
  // The legacy fist centre sits inside the new pad. At full closure a
  // 30 mm cylinder touches both pad and thumb at the measured centre below.
  const centre=new Vector3(side==="R"?.043:-.043,-.058,0);
  const offset=new Vector3(...FIST[side]).lerp(centre,weight).multiplyScalar(hand.getWorldScale(new Vector3()).x);
  const wrist=pivot.sub(offset.applyQuaternion(rotation));
  const saved=[upper,elbow,hand].map(joint=>joint.quaternion.clone());
  place(fig,side,wrist,rotation,1,pole);
  balanceElbow(fig,side);
  if(world(hand).distanceToSquared(wrist)>1e-6 || wristBend(hand.quaternion)>bend)
    [upper,elbow,hand].forEach((joint,i)=>joint.quaternion.copy(saved[i]));
}

function freeWrist(fig,side) {
  const key="wrist"+side, hand=fig["hand"+side];
  const pose={q:{[key]:hand.quaternion}};
  relaxWrists(pose,null,{[side==="R"?"handL":"handR"]:true},false);
  hand.quaternion.copy(pose.q[key]);
}

function roundGrip(entries,id,fig,side) {
  const entry=entries?.find(({active:a,wrapper})=>wrapper.visible && a?.mode==="hand" &&
    a.actor===id && (a.hand??"R")===side);
  // This fit has only been measured on the standard repair handle.
  if(entry?.kitId!=="hammer" || entry.item?.params?.variant!=="claw") return false;
  const state=entry?.active.state;
  return state && !state.grip && !state.hang && !state.aim && !state.roll && !state.shape &&
    !state.twoHand && !itemGrip(fig,side,entry.item,state) && entry;
}

function clearGrip(boards,fig,side,entry) {
  let push=gripClearance(boards,fig,side);
  if(!push.lengthSq()) return;
  const hand=fig["hand"+side], from=world(hand), {wrapper,active}=entry;
  const before=hand.getWorldQuaternion(new Quaternion()), pole=world(fig["elbow"+side]);
  // Keep the elbow on its original side. Let the wrist and its attachment
  // turn together when drawing back would otherwise overbend the wrist.
  for(let i=0;i<3 && push.lengthSq()>1e-10;i++) {
    place(fig,side,push.add(world(hand)),hand.getWorldQuaternion(new Quaternion()),1,pole);
    if(wristBend(hand.quaternion)<=freeLimit) break;
    freeWrist(fig,side);
    push=gripClearance(boards,fig,side);
  }
  const turn=hand.getWorldQuaternion(new Quaternion()).multiply(before.invert());
  wrapper.position.sub(from).applyQuaternion(turn).add(world(hand));
  wrapper.quaternion.premultiply(turn);
  active.pos?.copy(wrapper.position);
  active.quat?.copy(wrapper.quaternion);
  wrapper.updateMatrixWorld(true);
}

function directed(scene,track,id,side,seg,time,t) {
  return seg?.prop || seg?.["wrist"+side] || typeof seg?.hands==="string" || seg?.hands?.[side] ||
    track.reach?.some(r=>r.limb==="hand"+side && active(r,t)) ||
    scene.ik?.some(r=>r.actor===id && r.side===side && active(r,time)) ||
    scene.contacts?.some(c=>active(c,time) && (c.by===id && c.limb==="hand"+side ||
      c.on===id && c.point==="hand"+side));
}

export function wristComfort({figures,motionTracks,turns,scene,wave7Items,prefabsById},busy) {
  const boards=boardSurfaces(prefabsById);
  const actors=[];
  for(const [id,track] of motionTracks) {
    const fig=figures.get(id);
    if(!fig?.handShape?.("L","rest") || fig.isZombie || track.zombie || track.weapon) continue;
    actors.push({id,fig,track});
  }
  return time=>{
    for(const {id,fig,track} of actors) {
      if(!fig.root.visible || turns?.isDead(id,time)) continue;
      let changed=false;
      for(const side of sides) {
        const hand=fig["hand"+side];
        const bend=wristBend(hand.quaternion);
        if(bend<=freeLimit && !(boards.length && side==="R" && fig.getHands().R==="grip")) continue;
        const t=freezeFwd(track.freeze,time);
        const seg=track.segs.findLast(s=>(s.tPose??s.t0)<=t);
        const shape=fig.getHands()[side];
        if(!seg || !unbound.has(shape) || directed(scene,track,id,side,seg,time,t)) continue;
        if(shape==="flat" && (seg.clip?.nail || seg.clip?.name==="hold_board")) continue;
        if(busy(id,side,time)) {
          // The attachment can change one frame before the hold clip ends.
          if(!seg.clip?.nail && seg.clip?.name!=="hold_board") continue;
          const entry=shape==="grip" && roundGrip(wave7Items?.entries,id,fig,side);
          if(!entry) continue;
          if(bend>freeLimit) rollAtGrip(fig,side,bend);
          if(boards.length && !track.freeze) clearGrip(boards,fig,side,entry);
        } else if(bend>freeLimit) freeWrist(fig,side);
        changed=true;
      }
      if(changed) fig.root.updateMatrixWorld(true);
    }
  };
}
