// Optional stage-level direction on an existing upright, side-by-side hold.
// Align the wrists from the same two sampled shoulders on every seek.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { place } from "./finger-contact.js";
import { closeHand } from "./human-hand.js";
import { laceSkin } from "./laced-fingers.js";

const V=(...p)=>new Vector3(...p);
const world=n=>n.getWorldPosition(V());
const up=V(0,1,0);
const smooth=MathUtils.smoothstep;
const frame=(x,y)=>new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(x,y,V().crossVectors(x,y))
);

// Find a small neighbourhood in bind space once. Only those vertices follow
// the moving sleeve or collar during the hold. The wrist need not be skinned.
function clothSamples(fig,side,shoulder) {
  const bone=fig[(shoulder?"shoulder":"elbow")+side], list=[], p=V();
  const origin=shoulder ? V() : fig["hand"+side].position;
  fig.root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh) return;
    const i=mesh.skeleton.bones.indexOf(bone);
    if(i<0) return;
    const local=mesh.skeleton.boneInverses[i].clone().multiply(mesh.bindMatrix);
    const pos=mesh.geometry.attributes.position, indices=[];
    for(let j=0;j<pos.count;j++) {
      p.fromBufferAttribute(pos,j).applyMatrix4(local);
      if(p.distanceToSquared(origin)<.145**2) indices.push(j);
    }
    if(indices.length) list.push({mesh,indices});
  });
  return list;
}

function shoulder({a,b,side,other,sign,across,front,samples},w) {
  const scale=a["hand"+side].getWorldScale(V()).x;
  const center=world(b["shoulder"+other]),along=front.clone().addScaledVector(across,.26).normalize();
  const p=V(), z=V().crossVectors(up,along);
  let top=.04*scale;
  for(const {mesh,indices} of samples) {
    if(!mesh.visible) continue;
    for(const i of indices) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(center);
      if(Math.abs(p.dot(z))<.035*scale && Math.abs(p.dot(along))<.065*scale) top=Math.max(top,p.y);
    }
  }
  const q=frame(up.clone().multiplyScalar(sign),along.clone().negate());
  const wrist=center.addScaledVector(up,top+(.020+.18*(1-w))*scale)
    .addScaledVector(along,-.066*scale).addScaledVector(across,-.135*(1-w));
  const pole=world(a["shoulder"+side]).addScaledVector(front,-.46).addScaledVector(up,-.2);
  closeHand(a,side,"cup",.12*w);
  place(a,side,wrist,q,smooth(w,0,.72),pole);
}

function holdWrist({a,b,side,other,sign,across,front,center,samples},w) {
  const unit=a["hand"+side].getWorldScale(V()).x;
  const scale=b["hand"+other].getWorldScale(V()).x;
  const pole=world(b["shoulder"+other]).addScaledVector(front,-.3).addScaledVector(across,-.08);
  const q=frame(across.clone().multiplyScalar(-sign),up);
  b.setHandSide(other,"rest");
  place(b,other,center,q,w,pole);
  const axis=world(b["elbow"+other]).sub(world(b["hand"+other])).normalize();
  const back=V().crossVectors(axis,across).normalize().multiplyScalar(sign);
  const along=V().crossVectors(back,axis).normalize().multiplyScalar(sign);
  const normal=back.clone().multiplyScalar(-sign);
  const rot=frame(normal,along.clone().negate()).multiply(new Quaternion().setFromAxisAngle(V(0,0,1),.55*sign));
  const contact=world(b["hand"+other]).addScaledVector(axis,.052*scale),p=V();
  let radius=.04*scale;
  for(const {mesh,indices} of samples) {
    if(!mesh.visible) continue;
    for(const i of indices) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(contact);
      if(Math.abs(p.dot(axis))<.024*scale && Math.abs(p.dot(along))<.05*scale)
        radius=Math.max(radius,-p.dot(back));
    }
  }
  // A broad cuff meets the heel sooner than a bare, tapered forearm.
  const heel=.0055*(1-smooth(radius/scale,.044,.065))*unit;
  const wrist=contact.addScaledVector(back,-radius+heel-.09*(1-w)).addScaledVector(along,-.079*unit);
  const from=world(a["shoulder"+side]).addScaledVector(across,.035).addScaledVector(front,-.29);
  closeHand(a,side,"cup",w);
  place(a,side,wrist,rot,w,from);
}

function interlace({a,b,side,other,sign,across,front,center,skins},w) {
  const unit=(a["hand"+side].getWorldScale(V()).x+b["hand"+other].getWorldScale(V()).x)*.5;
  const q=frame(across.clone().multiplyScalar(-sign),up);
  const along=front.clone().multiplyScalar(-1);
  for(const [i,fig,s,k] of [[0,a,side,1],[1,b,other,-1]]) {
    const wrist=center.clone().addScaledVector(across,-k*(.027+.119*(1-w))*unit)
      .addScaledVector(along,k*.0075*unit);
    const pole=world(fig["shoulder"+s]).addScaledVector(front,-.32).addScaledVector(across,.1*k);
    fig.setHandSide(s,"cup");
    skins[i](smooth(w,.58,1),unit/fig["hand"+s].getWorldScale(V()).x);
    place(fig,s,wrist,q,smooth(w,0,.66),pole);
  }
}

export function directedHold(c,a,b,side) {
  const other=side==="L"?"R":"L", sign=side==="L"?1:-1;
  if(c.offset?.some(Boolean)) return;
  const rest=c.clasp==="shoulder" && c.point==="shoulder"+other && c.hand==="open";
  const pair=c.point==="hand"+other && c.hand==="grip";
  const lace=pair && c.clasp==="interlace";
  if(!rest && !lace && !(pair && c.clasp==="wrist")) return;
  const skins=lace ? [laceSkin(a,side),laceSkin(b,other)] : [];
  const samples=lace ? [] : clothSamples(b,other,rest);
  const solve=rest ? shoulder : lace ? interlace : holdWrist;
  return {
    reset() {for(const show of skins) show(null);},
    pose(w,busy) {
      if(busy(c.on,other)) return;
      const front=V(0,0,1).transformDirection(a.root.matrixWorld);
      const across=V().crossVectors(up,front).normalize().multiplyScalar(sign);
      const delta=world(b.root).sub(world(a.root));
      if(front.dot(V(0,0,1).transformDirection(b.root.matrixWorld))<.75 ||
         delta.dot(across)<.36 || delta.length()>.88) return;
      const center=world(a["shoulder"+side]).lerp(world(b["shoulder"+other]),.5)
        .addScaledVector(front,.139).addScaledVector(up,-.492);
      solve({a,b,side,other,sign,across,front,center,skins,samples},w);
    },
  };
}
