// Read-only checks on the rendered matrices. Positive gaps are in air,
// negative gaps are below the surface. The offline probes inspect full cuts.
import { Vector3 } from "../vendor/three.module.js";
import { itemGrip } from "./item-hands.js";
import { authoredArm, planeContact } from "./support-hands.js";
import { lapClearance } from "./hand-clearance.js";
import { freezeFwd } from "./motion-track.js";

const mm=value=>Math.round(value*10000)/10;
const active=(s,t)=>s.t0<=t && t<(s.t1??Infinity);
const live=(fig,id,t,turns)=>fig?.root.visible && !fig.isZombie && !turns?.isDead(id,t);
const sides=["L","R"];

function buttons({scene,sceneItems}) {
  const list=[];
  const hold=scene.filmActing?.hold;
  if(hold?.fingers) list.push({actor:hold.other,side:"R",prop:hold.prop,
    finger:hold.fingers.pressFinger??"index",start:hold.press-.04,end:hold.fingers.lift});
  for(const e of scene.rehearsal??[]) {
    if(e.kind!=="pass" || e.mount!=="wrist_l") continue;
    const at=sceneItems?.byName.get(e.prop)?.spec.screen?.start;
    if(Number.isFinite(at)) list.push({actor:e.from,side:"L",prop:e.prop,
      finger:e.pressFinger??"index",start:at-.04,end:at+.06});
  }
  return list;
}

function checkButton(fig,entry,{actor,side,prop,finger},flag) {
  const cap=entry?.item.innerNode("start")?.getObjectByName("contact:start");
  const shape=fig.handShape(side,fig.getHands()[side]);
  const mesh=shape?.getObjectByName(finger);
  const target=prop+"/"+finger;
  if(!cap || !entry.wrapper.visible) return flag("missing-button",actor,side,1,prop);
  if(!mesh?.visible || !shape.visible || !shape.parent.visible ||
    (fig.getHands()[side]==="press")!==(finger==="index"))
    return flag("wrong-finger",actor,side,1,target);
  const local=cap.matrixWorld.clone().invert().multiply(mesh.matrixWorld), p=new Vector3();
  let depth=Infinity, distance=Infinity;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    mesh.getVertexPosition(i,p).applyMatrix4(local);
    distance=Math.min(distance,p.lengthSq());
    if(Math.abs(p.x)<.0046 && Math.abs(p.z)<.0046) depth=Math.min(depth,p.y);
  }
  // A lateral miss cannot be described as a signed vertical gap.
  if(!Number.isFinite(distance)) flag("invalid-finger",actor,side,1,target);
  else if(!Number.isFinite(depth)) flag("button-miss-mm",actor,side,mm(Math.sqrt(distance)),target);
  else if(Math.abs(depth)>.002) flag("button-gap-mm",actor,side,mm(depth),target);
}

function planeGap(hand,height) {
  let low=Infinity;
  for(const name of ["pad","thumb"]) {
    const mesh=hand.getObjectByName(name), e=mesh.matrixWorld.elements;
    const p=mesh.geometry.attributes.position;
    // Neither flat nor rest has morph targets.
    for(let i=0;i<p.count;i++)
      low=Math.min(low,e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13]);
  }
  return low-height;
}

function support(fig,id,track,scene,time,flag) {
  const t=freezeFwd(track.freeze,time);
  const seg=track.segs.findLast(s=>s.t0<=t), clip=seg?.clip, s=seg?.support;
  if(!clip || t<seg.t0+Math.max(.3,seg.fade??0) || t>seg.t1-.25) return;
  const hold=scene.filmActing?.hold;
  const shapes=fig.getHands();
  for(const side of sides) {
    const name=shapes[side];
    if(!["rest","flat"].includes(name) || authoredArm(track,seg,side,t)) continue;
    if(scene.ik?.some(e=>e.actor===id && e.side===side && active(e,time)) ||
      scene.contacts?.some(e=>active(e,time) && (e.by===id || e.on===id)) ||
      scene.rehearsal?.some(e=>active(e,time) && [e.from,e.to,e.other,e.actor].includes(id))) continue;
    if(hold && active(hold,time) &&
      (id===hold.actor && side==="L" || id===hold.other && side==="R")) continue;
    const hand=fig.handShape(side,name);
    if(!hand?.visible || !hand.parent.visible) continue;
    let gap, target;
    if(name==="rest") {
      // The upcoming seat pose starts shaping the hand during the descent,
      // well before the lap carries weight. Only check sustained supports.
      if(!clip.seat && !["sit_chair","kneel","desk_one_hand","ground_stretch"].includes(clip.name)) continue;
      const bench=clip.name==="sit_chair" && s?.at && hold?.actor===id && side==="R" && seg.t0<hold.press;
      target=bench?"bench":"lap";
      gap=bench?planeGap(hand,s.at[1]):lapClearance(fig,side);
      if(gap===null) {flag("lap-miss",id,side,1,target);continue;}
    } else {
      if(!s) continue;
      target=planeContact(clip,side);
      const y=fig.root.matrixWorld.elements[13];
      if(target==="table" && s.table && clip.desk!=="type") gap=planeGap(hand,(s.floor??y)+s.table.height);
      else if(target==="armrest") gap=planeGap(hand,(s.at?.[1]??y+(s.height??.42))-(s.sink??0)+(s.armrest??.22));
      else continue;
    }
    if(Math.abs(gap)>.006) flag("support-gap-mm",id,side,mm(gap),target);
  }
}

function grip(fig,id,side,item,state,target,flag) {
  if(state.twoHand || state.stance==="carry") return;
  const profile=itemGrip(fig,side,item,state);
  if(!profile) return;
  const key=state.grip??(side==="L" && item.anchor("grip_l")?"grip_l":"grip_r");
  const anchor=item.anchor(key);
  if(!anchor) return flag("missing-grip",id,side,1,target);
  const node=item.anchorNodes?.[key];
  const actual=node?new Vector3().setFromMatrixPosition(node.matrixWorld):
    new Vector3(...anchor.pos).applyMatrix4(item.group.matrixWorld);
  const expected=new Vector3(...profile.pos).applyMatrix4(fig["hand"+side].matrixWorld);
  const drift=actual.distanceTo(expected);
  if(drift>.005) flag("grip-drift-mm",id,side,mm(drift),target);
  if(fig.getHands()[side]!==profile.shape) return flag("grip-shape",id,side,1,target);
  const hand=fig.handShape(side,profile.shape);
  for(const part of ["pad","thumb"]) {
    const weight=hand.getObjectByName(part)?.morphTargetInfluences?.[0];
    const error=Math.abs(1-weight-profile[part]);
    if(!Number.isFinite(error)) flag("invalid-grip",id,side,1,target+"/"+part);
    else if(error>.12) flag("grip-curl-pct",id,side,Math.round(error*100),target+"/"+part);
  }
}

export function handChecks(context) {
  const {scene,figures,turns,motionTracks,sceneItems,wave7Items}=context;
  const presses=buttons(context);
  const entries=[...(sceneItems?.entries??[]),...(wave7Items?.entries??[])];
  const actors=Array.from(figures).filter(([,f])=>!f.isZombie && f.handShape?.("L","rest"));
  return (time,flag)=>{
    for(const p of presses) {
      if(time<p.start || time>p.end) continue;
      const fig=figures.get(p.actor);
      if(live(fig,p.actor,time,turns)) checkButton(fig,sceneItems?.byName.get(p.prop),p,flag);
    }
    for(const {active:a,states,spec,item,wrapper} of entries) {
      if(!wrapper.visible || a?.mode!=="hand" || a.blendK<1 || !a.state || spec.twoHand ||
        time-a.state.t<.14 || states.some(s=>s.t>time && s.t-time<.14)) continue;
      const fig=figures.get(a.actor);
      if(!live(fig,a.actor,time,turns)) continue;
      const track=motionTracks?.get(a.actor);
      const t=freezeFwd(track?.freeze,time);
      const clip=track?.segs.findLast(s=>active(s,t))?.clip?.name;
      if(["drink_bottle","desk_write","desk_sign"].includes(clip)) continue;
      grip(fig,a.actor,a.hand??"R",item,a.state,spec.name??spec.id,flag);
    }
    // Sample clothing at 4 Hz on a 24 fps grid, using time rather than a
    // frame counter so repeated and reversed seeks make identical decisions.
    const sample=Math.round(time*24)%6===0;
    for(const [id,fig] of actors) {
      if(!live(fig,id,time,turns)) continue;
      const track=motionTracks?.get(id);
      if(sample && track) support(fig,id,track,scene,time,flag);
      for(const h of fig.heldItems??[]) if(h.visible) {
        const {hand,item,opts}=h.userData;
        grip(fig,id,hand,item,opts,item.meta.id,flag);
      }
    }
  };
}
