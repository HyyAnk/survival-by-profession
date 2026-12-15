// Human rehearsal contacts. Use the fitted arm lengths and the two
// shoulders as a moving frame. Positions and timing come from the event.
import { Matrix4, MathUtils, Object3D, Quaternion, Vector3 } from "../vendor/three.module.js";
import { buttonPose, place } from "./finger-contact.js";
import { closeHand } from "./human-hand.js";

const V=(...xyz)=>new Vector3(...xyz);
const world=n=>n.getWorldPosition(V());
const up=V(0,1,0), ease=MathUtils.smoothstep;
const rot=(x,y,z)=>new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
const neg=v=>v.clone().negate();
const cross=(x,y)=>V().crossVectors(x,y).normalize();
const axis=(a,b)=>world(b).sub(world(a)).setY(0).normalize();
const weight=(e,t)=>ease(t,e.t0,e.t0+.5)*(1-ease(t,e.t1-.48,e.t1));

// Ease only the ends of long reaches so the middle can travel at steady speed.
function reachWeight(t,start,end) {
  const x=MathUtils.clamp((t-start)/(end-start),0,1);
  const edge=.2;
  if(x<edge) return x*x/(2*edge*(1-edge));
  if(x>1-edge) return 1-(1-x)*(1-x)/(2*edge*(1-edge));
  return (x-edge/2)/(1-edge);
}

function at(fig,side,point,q,w,offset) {
  const scale=fig["hand"+side].getWorldScale(V()).x;
  place(fig,side,point.clone().addScaledVector(V(...offset).applyQuaternion(q),-scale),q,w);
}
function frame(a,b,side) {
  const A=a["shoulder"+side], B=b.shoulderL;
  const d=axis(A,B);
  return {d,front:cross(d,up),centre:world(A).lerp(world(B),.5).addScaledVector(up,-.17)};
}

// Rotate about the live wrist socket, including the partially lifted arm.
// Interpolating two case positions cuts the loop away from the moving wrist.
function mountWatch(entry,hand,orientation,amount) {
  const q=entry.wrapper.quaternion.slerp(orientation,amount);
  entry.wrapper.position.copy(hand.localToWorld(V(0,.03,0)))
    .sub(V(...entry.item.anchor("wrist").pos).applyQuaternion(q));
}

// The carried dial has a fixed orientation relative to the pinching hand,
// independent of the direction between the two actors.
const dialInHand=new Quaternion().setFromAxisAngle(V(0,0,1),.56-Math.PI/2)
  .multiply(new Quaternion().setFromAxisAngle(up,Math.PI/2));
const indexCentre=V(-.049,-.134,.034);
function carryWatch(a,entry) {
  const held=a.handL.getWorldQuaternion(new Quaternion()).multiply(dialInHand);
  entry.wrapper.quaternion.copy(held);
  entry.wrapper.position.copy(a.handL.localToWorld(indexCentre.clone()))
    .sub(V(0,.018,.0275).applyQuaternion(held));
  entry.wrapper.updateMatrixWorld(true);
}

// Before the lift, follow only the final donor attachment. Read active after
// scene.items has sampled this frame, including when seeking backwards.
export function watchLeadIn(e,figures,items) {
  if(e.kind!=="pass" || e.mount!=="wrist_l" || e.pressFinger==="thumb") return;
  const entry=items.byName.get(e.prop), a=figures.get(e.from);
  if(entry?.spec.screen?.start==null) return;
  const state=entry.states?.findLast(s=>s.t<e.t);
  if(state?.actor!==e.from || state.hand!=="L" || (state.mode && state.mode!=="hand")) return;
  return t=>{
    if(t>=e.t0 || entry.active?.state!==state || !entry.wrapper.visible || !a?.root.visible ||
      entry.active.blendK<1 || !a.handShape("L","press")?.parent.visible) return;
    a.setHandSide("L","press");
    a.handShape("L","press").getObjectByName("thumb").morphTargetInfluences[0]=1;
    carryWatch(a,entry);
  };
}

// Give the receiver the entire handle. The giver cradles the flared end
// while the receiving fingers close, then retracts underneath it.
function horn(e,t,a,b,entry) {
  const {d,front,centre}=frame(a,b,"L");
  const w=weight(e,t);
  const reach=ease(t,e.t0+.14,e.t-.06)*(1-ease(t,e.t1-.38,e.t1));
  const offer=ease(t,e.t0,e.t-.15)*(1-ease(t,e.t+.14,e.t1-.09));
  const q=rot(front,d,up);
  const grip=centre.clone().addScaledVector(d,.05);
  at(b,"L",grip,q,reach,[-.037,-.052,0]);
  const support=grip.clone().addScaledVector(d,-.125).addScaledVector(up,.043);
  at(a,"L",support,rot(neg(up),neg(d),neg(front)),offer,[-.023,-.074,0]);
  return ()=>{
    entry.wrapper.quaternion.slerp(rot(front,up,neg(d)),w);
    const supportPoint=a.handL.localToWorld(V(-.023,-.074,0))
      .sub(V(0,.043,.125).applyQuaternion(entry.wrapper.quaternion));
    const held=b.handL.localToWorld(V(-.037,-.052,0));
    entry.wrapper.position.lerp(supportPoint.lerp(held,ease(t,e.t-.08,e.t+.09)),w);
    entry.wrapper.updateMatrixWorld(true);
    if(offer>.05) closeHand(a,"L","cup",offer);
    if(reach>.1) closeHand(b,"L","grip",ease(t,e.t-.36,e.t-.03));
  };
}

function watch(e,t,a,b,entry) {
  const {d,front,centre}=frame(a,b,"L");
  centre.addScaledVector(d,.052).addScaledVector(up,-.052);
  const w=weight(e,t);
  const x=up.clone().add(front).normalize();
  const receiver=rot(x,d,cross(x,d));
  b.setHandSide("L","open");
  at(b,"L",centre,receiver,w,[0,.03,0]);
  const dial=rot(neg(front),up,d);
  // Aim at the socket's landing point. Following the receiver's half-raised
  // arm would ease a second moving target into the giver's own arm blend.
  const socket=centre.clone().addScaledVector(up,.09);
  return ()=>{
    const grip=e.pressFinger==="thumb" && t<e.t ? {
      p:a.handL.worldToLocal(entry.wrapper.position.clone()),
      q:a.handL.getWorldQuaternion(new Quaternion()).invert().multiply(entry.wrapper.quaternion),
    } : null;
    // Line up outside the fingertips, then slide along the hand to the socket.
    if(t<e.t) {
      const feed=ease(t,e.t-.31,e.t);
      entry.wrapper.position.copy(socket).addScaledVector(d,-.224*(1-feed));
      entry.wrapper.quaternion.copy(dial);
    } else mountWatch(entry,b.handL,dial,w);
    entry.wrapper.updateMatrixWorld(true);
    const joint=entry.item.innerNode("start");
    let mark=joint.getObjectByName("contact:start");
    if(!mark) {
      mark=new Object3D();
      mark.name="contact:start";
      mark.position.set(.022,.045,0);
      joint.add(mark);
    }
    const button=world(mark);
    const start=entry.spec.screen.start;
    const hover=.029*(1-ease(t,start-.46,start-.09)+ease(t,start+.09,start+.32));
    const approach=d.clone().addScaledVector(front,.78).normalize();
    const {shape,q,wrist}=buttonPose(a,"L",e,rot(up,neg(approach),cross(approach,up)),up,button,hover-.0003);
    a.setHandSide("L",shape);
    const carry=dial.clone().multiply(dialInHand.clone().invert());
    if(shape==="press") {
      const open=ease(t,e.t+.05,e.t+.32);
      const lift=ease(t,e.t+.14,start-.55);
      const pinch=entry.wrapper.localToWorld(V(0,.018,.0275+.022*open))
        .addScaledVector(indexCentre.clone().applyQuaternion(carry),-a.handL.getWorldScale(V()).x);
      wrist.lerp(pinch,1-lift).addScaledVector(up,.024*Math.sin(Math.PI*lift)+.019*Math.sin(Math.PI*open));
      q.slerp(carry,1-lift);
      a.handShape("L","press").getObjectByName("thumb").morphTargetInfluences[0]=1-open;
    }
    // Lead with the elbow while the case is close to the chest, then lower it
    // as the index comes across the face. Avoid folding the wrist backwards.
    const raise=shape==="press"?1-ease(t,e.t+.05,start-.54):0;
    const pole=world(a.shoulderL).addScaledVector(front,-.42).addScaledVector(up,-.065+.235*raise);
    place(a,"L",wrist,q,reachWeight(t,e.t0,e.t-.13)*(1-reachWeight(t,start+.095,e.t1)),pole);
    // During the lift the arm is still blending into IK. Carry the case from
    // the actual pinching fingers until the loop reaches the receiving hand.
    if(shape==="press" && t<e.t) carryWatch(a,entry);
    else if(grip) {
      const lock=reachWeight(t,e.t0,Math.min(e.t0+.23,e.t));
      entry.wrapper.position.lerp(a.handL.localToWorld(grip.p),1-lock);
      entry.wrapper.quaternion.slerp(a.handL.getWorldQuaternion(new Quaternion()).multiply(grip.q),1-lock);
      entry.wrapper.updateMatrixWorld(true);
    }
  };
}

function pull(e,t,a,b,entry,elastic) {
  const {d,front,centre}=frame(a,b,"R");
  const w=weight(e,t);
  const load=.42*ease(t,e.t0+.45,e.t0+1.02)+.58*ease(t,e.t0+1.02,e.t);
  const tension=load*(1-ease(t,e.t1-.78,e.t1-.42));
  const back=d.clone().addScaledVector(up,.52).addScaledVector(front,-.44).normalize();
  const edge=cross(up,back);
  const left=rot(cross(back,edge),back,edge);
  b.setHandSide("L","cup");
  const pivot=centre.addScaledVector(d,.025);
  at(b,"L",pivot,left,w,[0,.03,0]);
  // Present the near side of the cord clear of the supporting palm.
  const dir=neg(d).addScaledVector(front,-.88).normalize();
  const end=pivot.clone().addScaledVector(dir,.047+.116*tension);
  const q=rot(neg(front),neg(d),up);
  const pinch=[.0575,-.1055,.021];
  at(a,"R",end,q,w,pinch);
  return ()=>{
    closeHand(a,"R","pinch",ease(t,e.t0+.21,e.t0+.61)*(1-ease(t,e.t1-.52,e.t1-.18)));
    const z=cross(dir,up);
    mountWatch(entry,b.handL,rot(dir,up,z),w);
    entry.wrapper.updateMatrixWorld(true);
    elastic(tension>0?end:null);
  };
}

export function propContact(e,t,figures,items,elastic) {
  if(e.kind==="ear") {
    const f=figures.get(e.actor);
    if(!f?.root.visible) return;
    const out=V(-1,0,0).transformDirection(f.root.matrixWorld);
    const forward=cross(out,up);
    const q=rot(forward,neg(up),out);
    const target=f.head.localToWorld(V(-.253,-.064,.066));
    const w=ease(t,e.t0,Math.min(e.t,e.t0+1.08))*(1-ease(t,Math.max(e.t,e.t1-1.04),e.t1));
    at(f,"L",target,q,w,[0,.03,0]);
    closeHand(f,"L","cup",.35+.65*w);
    return ()=>{};
  }
  const pass=e.kind==="pass";
  if(!pass && e.kind!=="pull") return;
  const a=figures.get(pass?e.from:e.other), b=figures.get(pass?e.to:e.actor);
  if(!a?.root.visible || !b?.root.visible) return;
  const entry=items.byName.get(e.prop);
  if(!pass) return pull(e,t,a,b,entry,elastic);
  if(e.mount==="wrist_l" && entry.spec.screen?.start!=null) return watch(e,t,a,b,entry);
  if(entry.spec.id==="megaphone") return horn(e,t,a,b,entry);
}
