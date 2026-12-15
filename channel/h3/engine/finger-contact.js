// Absolute positions in the seating frame. The watch is mounted to A before
// B reaches for the moving plunger, so neither hand follows last frame's pose.
import { Matrix4, MathUtils, Object3D, Quaternion, Vector3 } from "../vendor/three.module.js";
import { solveArmIK } from "./rig.js";
import { fingerSkin } from "./finger-pose.js";

const V=(...xyz)=>new Vector3(...xyz);
const world=node=>node.getWorldPosition(V());
const ease=MathUtils.smoothstep;
const basis=(x,y,z)=>new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
const up=V(0,1,0);
// Seat the selected pad on the moving cap, including the mirrored scale.
export function padOffset(hand,part,rotation,normal) {
  const mesh=hand.getObjectByName(part);
  const attr=mesh.geometry.attributes.position;
  const axis=normal.clone().applyQuaternion(rotation.clone().invert()).multiply(hand.scale);
  let low=Infinity, at=V();
  const v=V();
  for(let i=0;i<attr.count;i++) {
    v.fromBufferAttribute(attr,i);
    const projected=v.dot(axis);
    if(projected<low) { low=projected; at.copy(v); }
  }
  return at.multiply(hand.scale).applyQuaternion(rotation);
}

export function place(fig,side,position,orientation,amount,poleHint) {
  if(amount<=0) return;
  const shoulder=fig["shoulder"+side], hand=fig["hand"+side];
  const pole=poleHint??world(shoulder).addScaledVector(up,-.52);
  // The analytic skeleton has nominal lengths. Costume/build fitting can
  // shorten either bone. Refine the full solve, then blend exactly once.
  const elbow=fig["elbow"+side], start=shoulder.quaternion.clone(), bend=elbow.quaternion.clone();
  const aim=position.clone();
  for(let i=0;i<4;i++) {
    solveArmIK(fig,side,aim,pole,1,0);
    const delta=position.clone().sub(world(hand));
    if(delta.lengthSq()<1e-10) break;
    aim.add(delta);
  }
  const relative=hand.parent.getWorldQuaternion(new Quaternion()).invert().multiply(orientation);
  shoulder.quaternion.slerp(start,1-amount);
  elbow.quaternion.slerp(bend,1-amount);
  hand.quaternion.slerp(relative,amount);
  fig.root.updateMatrixWorld(true);
}

// The hand's local X axis points away from the left palm. The right is mirrored.
export function buttonPose(fig,side,command,flat,normal,top,clearance) {
  const finger=command.pressFinger??"index";
  const shape=finger==="index"?"press":side==="R"?"link":"open";
  const q=flat.clone();
  if(finger==="index") q.multiply(new Quaternion().setFromAxisAngle(V(0,0,1),side==="L"?-.39:.39));
  const tip=padOffset(fig.handShape(side,shape),finger,q,normal);
  const wrist=top.clone().addScaledVector(normal,clearance).addScaledVector(tip,-fig["hand"+side].getWorldScale(V()).x);
  return {shape,q,wrist};
}

export function contactTiming(h,t) {
  const {hook,lift}=h.fingers;
  return {
    left:ease(t,h.t0,h.press-.62)*(1-ease(t,h.release+.68,h.t1)),
    right:ease(t,h.t0+.45,h.press-.28)*(1-ease(t,h.release+.52,h.t1-.12)),
    press:ease(t,h.press-.47,h.press-.09)*(1-ease(t,lift+.24,lift+.53)),
    pair:ease(t,lift+.25,hook-.16),
    curl:ease(t,hook-.35,hook)*(1-ease(t,h.release+.06,h.release+.48)),
    separate:ease(t,h.release,h.release+.69),
  };
}

export function fingerContactPass(h,figures,items) {
  const a=figures.get(h.actor), b=figures.get(h.other);
  const joint=items?.byName.get(h.prop)?.item.innerNode("start");
  if(!joint) throw Error("Missing live stopwatch button");
  const cap=new Object3D();
  cap.name="contact:start";
  cap.position.set(.022,.045,0);
  joint.add(cap);
  const left=fingerSkin(a.handShape("L","link"),"L");
  const right=fingerSkin(b.handShape("R","link"),"R");
  const active=t=>t>h.t0 && t<h.t1 && a.root.visible && b.root.visible;
  function frame(t) {
    const k=contactTiming(h,t);
    const forward=V(0,0,1).transformDirection(a.root.matrixWorld);
    const across=V().crossVectors(up,forward).normalize();
    const centre=world(a.shoulderL).lerp(world(b.shoulderR),.5)
      .addScaledVector(forward,.26).addScaledVector(up,-.32);
    return {k,forward,across,centre};
  }
  return {
    pose(t) {
      const curl=active(t)?contactTiming(h,t).curl:0;
      left(curl);
      right(curl);
      if(!active(t)) return;
      const {k,forward,across,centre}=frame(t);
      a.setHandSide("L","link");
      const gap=.025+.039*k.pair-.006*k.curl+.075*k.separate;
      const wrist=centre.addScaledVector(across,-gap);
      place(a,"L",wrist,basis(up,forward.negate(),across.negate()),k.left);
    },
    finish(t) {
      if(!active(t)) return;
      const {k,forward,across,centre}=frame(t);
      const reach=basis(up.clone().negate(),across,forward);
      const joined=basis(up.clone().negate(),forward.clone().negate(),across);
      const top=world(cap);
      const normal=V(0,1,0).transformDirection(cap.matrixWorld);
      const {shape,q,wrist}=buttonPose(b,"R",h.fingers,reach,normal,top,.044*(1-k.press)-.00015);
      b.setHandSide("R",k.pair>.45?"link":shape);
      const together=centre.addScaledVector(across,.064-.006*k.curl+.09*k.separate)
        .addScaledVector(up,.015+.035*(1-k.curl)).addScaledVector(forward,-.017);
      wrist.lerp(together,k.pair);
      // Clear the case before turning the palm alongside the partner's hand.
      wrist.addScaledVector(across,.055*Math.sin(Math.PI*k.pair));
      place(b,"R",wrist,q.slerp(joined,k.pair),k.right);
    },
  };
}
