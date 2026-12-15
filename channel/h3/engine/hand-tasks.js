// A hand-carried item has already been attached for this seek. Keep that
// fitted grip while solving the opposite hand or the tip of the instrument.
import { MathUtils, Matrix4, Quaternion, Vector3 } from "../vendor/three.module.js";
import { place } from "./finger-contact.js";
import { closeItemHand, itemGrip } from "./item-hands.js";
import { freezeFwd } from "./motion-track.js";
import { segTau } from "./hitstop.js";

const V=(...v)=>new Vector3(...v);
const Q=()=>new Quaternion();
const world=node=>node.getWorldPosition(V());
const rotation=node=>node.getWorldQuaternion(Q());
const ease=MathUtils.smoothstep;
const up=V(0,1,0);
const active=(s,t)=>s.t0<=t && t<(s.t1??Infinity);
const pulse=(u,a,b,c,d)=>ease(u,a,b)*(1-ease(u,c,d));

function facing(fig,direction,axis=up) {
  const x=V().crossVectors(axis,direction).normalize();
  const y=V().crossVectors(axis,x);
  return rotation(fig.root).multiply(Q().setFromRotationMatrix(new Matrix4().makeBasis(x,y,axis)));
}

function hold(fig,entry) {
  const hand=fig.handR, {wrapper}=entry;
  const offset=hand.worldToLocal(world(wrapper)).multiplyScalar(hand.getWorldScale(V()).x);
  const relative=rotation(hand).invert().multiply(rotation(wrapper));
  return {
    offset,relative,
    move(pos,q) {
      place(fig,"R",pos,q,1,world(fig.elbowR));
      const actual=rotation(hand);
      wrapper.position.copy(world(hand)).add(offset.applyQuaternion(actual));
      wrapper.quaternion.copy(actual).multiply(relative);
      entry.active.pos?.copy(wrapper.position);
      entry.active.quat?.copy(wrapper.quaternion);
      wrapper.updateMatrixWorld(true);
    },
  };
}

function write(fig,entry,seg,u) {
  const {table,floor=0}=seg.support;
  const grip=hold(fig,entry);
  // The kit's positive barrel axis terminates at the nib. Turn the pen in
  // the pinch so the thumb stays above the desk, with the pinky side down.
  grip.relative.multiply(Q().setFromAxisAngle(up,Math.PI));
  const scale=fig.handR.getWorldScale(V()).x;
  grip.offset.z=.065-.082*scale;
  const q=facing(fig,V(.77,0,.64)).multiply(Q().setFromAxisAngle(V(1,0,0),-.12))
    .multiply(Q().setFromAxisAngle(up,-.4));
  const tip=V(...entry.item.anchor("tip").pos).applyQuaternion(grip.relative).add(grip.offset).applyQuaternion(q);
  const wrist=world(fig.handR).add(V(-.065,0,.05).applyQuaternion(rotation(fig.root)));
  const lift=seg.clip.cyclic?pulse(u%1,.81,.9,.93,1):ease(u,.89,1);
  wrist.y=floor+table.height+.001+.018*lift-tip.y;
  grip.move(wrist,q);
}

// Rig D paints the mouth at (256,384) on a 512-square spherical face.
// The patch follows the current camera. Sample the same correction as the
// renderer, never the patch matrix left over from a previous render.
function lips(fig,camera) {
  const face=fig.head.getObjectByProperty("material",fig.faceMat);
  const {radius,thetaStart,thetaLength}=face.geometry.parameters;
  const theta=thetaStart+.75*thetaLength;
  const p=V(0,radius*Math.cos(theta),radius*Math.sin(theta));
  if(!camera) return face.parent.localToWorld(p);
  camera.updateWorldMatrix(true,false);
  fig.alignFace.call(face,null,null,camera);
  return face.localToWorld(p);
}

function bottle(fig,entry,u,camera) {
  const grip=hold(fig,entry);
  const sip=pulse(u,.30,.43,.59,.73);
  // Shift the grasp down the taper as the bottle rises. Keeping the thumb
  // on the narrow neck would put the back of it inside the cheek.
  const scale=fig.handR.getWorldScale(V()).x;
  grip.offset.z+=(.022+.14*(scale-1.038))*sip;
  const thumb=fig.handShape("R","grip").getObjectByName("thumb");
  thumb.morphTargetInfluences[0]=MathUtils.lerp(thumb.morphTargetInfluences[0],.965,sip);
  const mouth=sip && lips(fig,camera);
  const outward=sip && mouth.clone().sub(world(fig.head)).normalize().applyQuaternion(rotation(fig.root).invert());
  const axis=V(sip?-.8*outward.x:0,-.1,-1).normalize();
  const q=facing(fig,V(.59,0,.81)).slerp(facing(fig,V(.6,.8,0),axis),sip);
  const spout=V(...entry.item.anchor("spout").pos).applyQuaternion(grip.relative).add(grip.offset).applyQuaternion(q);
  const wrist=world(fig.handR);
  if(sip) wrist.lerp(mouth.sub(spout),sip);
  grip.move(wrist,q);
}

function lid(fig,joint,u) {
  const reach=pulse(u,.035,.135,.855,.965);
  if(!reach) return;
  const twist=pulse(u,.14,.22,.8,.855);
  const lift=pulse(u,.22,.26,.755,.8);
  const carry=pulse(u,.25,.326,.695,.765);
  const scale=fig.handL.getWorldScale(V()).x;
  // Fit the 36 mm knurled ring between the two morphed surfaces. Interpolate
  // the three fitted hand sizes without scaling the cap along with the hand.
  const k=MathUtils.clamp((scale-1.038)/.104,-1,1);
  const small=Math.min(0,k), large=Math.max(0,k);
  const offset=V(-.0582+.0016*small+.0006*large,-.1194+.0025*small+.005*large,
    .0088-.00345*small-.0028*large).multiplyScalar(scale);
  const pad=.451+.025*small+.068*large, thumb=1+.116*small;
  const angle=.59+.52*twist;
  const q=facing(fig,V(-Math.cos(angle),0,Math.sin(angle)));
  const pivot=world(joint).addScaledVector(up,.0075+.052*lift);
  const wrist=pivot.sub(offset.clone().applyQuaternion(q));
  const aside=world(fig.handL).add(V(.18,0,.015).applyQuaternion(rotation(fig.root)));
  wrist.lerp(aside,carry);
  place(fig,"L",wrist,q,reach,world(fig.elbowL));
  closeItemHand(fig,"L",{shape:"pinch",pad,thumb},pulse(u,.08,.14,.855,.91));
  if(!twist) return;
  const centre=world(fig.handL).add(offset.applyQuaternion(rotation(fig.handL)));
  joint.position.copy(joint.parent.worldToLocal(centre.addScaledVector(up,-.0075)));
  const upright=rotation(fig.root).multiply(Q().setFromAxisAngle(up,.52*twist));
  joint.quaternion.copy(rotation(joint.parent).invert()).multiply(upright);
  joint.updateMatrixWorld(true);
}

function directed(scene,track,seg,id,t,time) {
  return seg.hands || seg.prop || seg.wristR || seg.wristL ||
    track.reach?.some(s=>active(s,t) && s.limb?.startsWith("hand")) ||
    track.upper?.some(s=>s.clip && active(s,t)) || track.adds?.some(s=>active(s,t)) ||
    track.layers?.some(layer=>layer.segs.some(s=>s.clip && active(s,t))) ||
    scene.ik?.some(s=>s.actor===id && active(s,time)) ||
    scene.contacts?.some(s=>active(s,time) && (s.by===id || s.on===id)) ||
    scene.rehearsal?.some(s=>active(s,time) && [s.actor,s.from,s.to,s.other].includes(id));
}

export function handTasks({figures,motionTracks,sceneItems,wave7Items,scene,turns},busy) {
  const tasks=[];
  for(const entry of [...(sceneItems?.entries??[]),...(wave7Items?.entries??[])]) {
    const {item,spec}=entry;
    const key=item?.meta?.id+":"+item?.params?.variant;
    const drink=key==="bottle:water" && item.params.state==="closed";
    const pen=key==="paperwork:pen" && item.params.state==="open";
    if(!drink && !pen || spec?.joints?.cap!=null || spec?.pose?.cap!=null || spec?.twoHand!=null) continue;
    const cap=drink && item.innerNode("cap")?.parent;
    if(drink && !cap) continue;
    tasks.push({entry,cap,rest:cap && cap.position.clone()});
  }
  return (time,camera)=>{
    for(const {entry,cap,rest} of tasks) {
      if(cap) {
        cap.position.copy(rest);
        cap.quaternion.identity();
        cap.updateMatrixWorld(true);
      }
      const {active:a,wrapper,item}=entry, s=a?.state;
      if(!wrapper.visible || a?.mode!=="hand" || a.hand!=="R" || a.blendK<1 || !s ||
        s.shape || s.grip || s.roll || s.aim || s.hang || s.twoHand!=null) continue;
      const id=a.actor, fig=figures.get(id), track=motionTracks.get(id);
      if(!fig?.root.visible || !track || fig.isZombie || turns?.isDead(id,time) || !itemGrip(fig,"R",item,s)) continue;
      const t=freezeFwd(track.freeze,time);
      const seg=track.segs.findLast(s=>(s.tPose??s.t0)<=t);
      if(!seg?.clip || !active(seg,t) || directed(scene,track,seg,id,t,time)) continue;
      const u=segTau(seg,t)/seg.clip.dur;
      if(cap && seg.clip.name==="drink_bottle" && !busy(id,"L")) {
        bottle(fig,entry,u,camera);
        lid(fig,cap,u);
      } else if(!cap && seg.support?.table && ["desk_write","desk_sign"].includes(seg.clip.name)) {
        write(fig,entry,seg,u);
      }
    }
  };
}
