// Contact pass, evaluated from the original animated pose on every seek.
import { Vector3, MathUtils } from "../vendor/three.module.js";
import { solveArmIK } from "./rig.js";
import { FIST } from "./items.js";
import { propContact, watchLeadIn } from "./prop-contact.js";

const local = (node,offset) => node.localToWorld(new Vector3(...offset));
const weight = (e,t) => MathUtils.smoothstep(t,e.t0,e.t0+0.42)*(1-MathUtils.smoothstep(t,e.t1-0.42,e.t1));

export function placeGrip(fig,side,point,w,offset=FIST[side],pole=null) {
  const shoulder=fig["shoulder"+side], elbow=fig["elbow"+side], hand=fig["hand"+side];
  const start=shoulder.quaternion.clone(), bend=elbow.quaternion.clone();
  const target=point.clone();
  // The analytic solver aims the wrist. Correct for the rotated grip / strap centre.
  for(let i=0;i<4;i++) {
    solveArmIK(fig,side,target,pole,1,0);
    const error=point.clone().sub(local(hand,offset));
    if(error.lengthSq()<0.000004) break;
    target.add(error);
  }
  shoulder.quaternion.slerp(start,1-w);
  elbow.quaternion.slerp(bend,1-w);
  fig.root.updateMatrixWorld(true);
}

function pass(e,figures,w,t,stagger) {
  const a=figures.get(e.from), b=figures.get(e.to);
  if(!a?.root.visible || !b?.root.visible) return;
  const contact=local(a.shoulderL,[0,0,0]).lerp(local(b.shoulderL,[0,0,0]),0.5);
  contact.y-=0.17;
  const wrist=e.mount==="wrist_l";
  const receive=stagger?MathUtils.smoothstep(t,e.t0+.16,e.t0+.61)*(1-MathUtils.smoothstep(t,e.t1-.4,e.t1)):w;
  placeGrip(b,"L",contact,receive,wrist?[0,0.03,0]:FIST.L);
  contact.y+=wrist?0.045:0.07;
  const offer=stagger?MathUtils.smoothstep(t,e.t0,e.t0+.44)*(1-MathUtils.smoothstep(t,e.t+.2,e.t1-.1)):w;
  placeGrip(a,"L",contact,offer);
}

function perform(e,t,figures,items,stagger) {
  const w=weight(e,t);
  if(e.kind==="pass") return pass(e,figures,w,t,stagger);
  const fig=figures.get(e.actor);
  if(!fig?.root.visible) return;
  if(e.kind==="speak") {
    const mouth=items.byName.get(e.prop).item.anchor("mouth").pos;
    const target=local(fig.head,[0,-0.103,0.304]);
    const facing=fig.root.getWorldQuaternion(fig.root.quaternion.clone());
    target.sub(new Vector3(...mouth).applyQuaternion(facing));
    placeGrip(fig,e.side,target,w);
  } else if(e.kind==="reach") {
    placeGrip(fig,e.side,new Vector3(...e.pos),w);
  } else if(e.kind==="ear") {
    placeGrip(fig,e.side,local(fig.head,[-0.21,-0.06,0.04]),w,[0,0.03,0]);
  } else if(e.kind==="pull") {
    const other=figures.get(e.other);
    if(!other?.root.visible) return;
    const p=local(fig.shoulderL,[0,0,0]).lerp(local(other.shoulderR,[0,0,0]),0.43);
    p.y-=0.15;
    placeGrip(fig,e.side,p,w,[0,0.03,0]);
    const dir=local(other.shoulderR,[0,0,0]).sub(p).normalize();
    const tension=MathUtils.smoothstep(t,e.t0+0.4,e.t);
    placeGrip(other,"R",p.addScaledVector(dir,0.055+0.105*tension),w);
  }
}

// Deform the soft loop only. The LCD and case stay rigid. Always use rest vertices,
// including on backwards seeks following a release.
function cord(item) {
  const centre=new Vector3(...item.anchor("wrist").pos);
  const vertices=[];
  for(const mesh of item.group.children) {
    const attr=mesh.geometry?.attributes.position;
    if(!attr) continue;
    for(let i=0;i<attr.count;i++) {
      const point=new Vector3().fromBufferAttribute(attr,i);
      if(point.y < -0.054 && Math.abs(point.distanceTo(centre)-0.047)<0.004)
        vertices.push({attr,i,point});
    }
  }
  return (end)=>{
    const delta=end && item.group.worldToLocal(end.clone()).sub(centre);
    const stretch=delta?MathUtils.clamp(delta.length()-0.047,0,0.125):0;
    const dir=delta?.normalize();
    for(const {attr,i,point} of vertices) {
      const p=point.clone();
      if(dir) {
        const side=p.clone().sub(centre).normalize().dot(dir);
        p.addScaledVector(dir,stretch*MathUtils.smoothstep(side,0,0.92));
      }
      attr.setXYZ(i,p.x,p.y,p.z);
      attr.needsUpdate=true;
    }
  };
}

export function rehearsalPass(events,figures,items,{stagger=false,grouped=false}={}) {
  const pull=events.find(e=>e.kind==="pull");
  const elastic=pull && cord(items.byName.get(pull.prop).item);
  const leadIns=grouped ? events.map(e=>watchLeadIn(e,figures,items)).filter(Boolean) : [];
  const after=[];
  return {
    pose(t) {
      after.length=0;
      for(const e of events) if(t>=e.t0 && t<e.t1) {
        const finish=grouped && propContact(e,t,figures,items,elastic);
        if(finish) after.push(finish);
        else perform(e,t,figures,items,stagger);
      }
    },
    finish(t) {
      if(grouped) {
        if(elastic) elastic(null);
        for(const prepare of leadIns) prepare(t);
        for(const finish of after) finish();
        return;
      }
      if(!elastic) return;
      const other=figures.get(pull.other);
      const held=t>pull.t0+0.45 && t<pull.t1-0.4 && other.root.visible;
      elastic(held?local(other.handR,FIST.R):null);
    },
  };
}
