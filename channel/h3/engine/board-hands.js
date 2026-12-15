// Fit the pins to the visible board after the scene item and grip2 poses.
// Preserve the board transform and use the same rig solve on forward or reverse seeks.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { padOffset, place } from "./finger-contact.js";
import { authoredArm } from "./support-hands.js";
import { segTau } from "./hitstop.js";

const V=(...p)=>new Vector3(...p);
const at=node=>node.getWorldPosition(V());
const smooth=MathUtils.smoothstep;
const clips=new Set(["hold_board","hammer_nail","hammer_nail_high"]);

function pinSurface(boards,fig,clip) {
  const root=at(fig.root), forward=V(0,0,1).transformDirection(fig.root.matrixWorld);
  const height=root.y+(clip.nail?.[1]??1.18)*fig.root.scale.y;
  let best,score=Infinity;
  for(const {spec:b,mesh} of boards) {
    if(!mesh.visible || !mesh.parent.visible) continue;
    const center=at(mesh), normal=V(0,0,1).transformDirection(mesh.matrixWorld);
    if(normal.dot(forward)>0) normal.negate();
    const offset=root.clone().sub(center), distance=offset.dot(normal);
    if(normal.dot(forward)>-.42 || distance<.15 || distance>.73*fig.root.scale.y) continue;
    const along=V(1,0,0).transformDirection(mesh.matrixWorld);
    const dx=offset.dot(along);
    if(Math.abs(dx)>b.len/2-.08) continue;
    const point=center.addScaledVector(along,dx).addScaledVector(normal,b.bt/2);
    const error=Math.abs(point.y-height);
    if(error>.27 || error+distance*.2>=score) continue;
    best={point,normal,along,dx,width:b.len};
    score=error+distance*.2;
  }
  return best;
}

// The second hand may be locked to a loose plank in front of the fixed board.
// Only replace the two standard grips, leaving custom attachment poses intact.
function carriedPlank(wave,id,t) {
  const entry=wave?.entries?.find(e=>e.kitId==="plank" && e.item?.params?.variant==="plank" &&
    e.item.params.state!=="broken" && e.active?.mode==="hand" && e.active.actor===id &&
    e.active.hand==="R" && e.wrapper.visible);
  if(!entry || entry.active.state?.shape || entry.active.state?.roll || entry.active.state?.grip) return;
  const {wrapper,item}=entry;
  const normal=V(1,0,0).transformDirection(wrapper.matrixWorld);
  const pair=wave.grip2Windows?.some(w=>w.actor===id && w.hand==="L" && w.itemId===entry.id &&
    t>=w.t0 && t<w.t1 && w.anchor==="grip_l" && w.weight===1 && !w.roll && w.shape==="grip");
  return {normal,pair,point:side=>{
    const p=wrapper.localToWorld(V(...item.anchor("grip_"+side.toLowerCase()).pos));
    return p.addScaledVector(normal,item.anchor("nail_1").pos[0]);
  }};
}

function clearFace(palm,q,scale,target,normal,contact) {
  const clearance=Math.max(...["pad","thumb"].map(part=>-padOffset(palm,part,q,normal).dot(normal)))*scale/palm.scale.y;
  const gap=target.clone().sub(contact).dot(normal);
  target.addScaledVector(normal,Math.max(0,clearance-gap));
}

function pin(fig,side,plane,plank,amount) {
  const sign=side==="L"?1:-1;
  const wrist=fig["hand"+side],scale=wrist.getWorldScale(V()).x;
  const {normal,point,along,dx,width}=plane;
  const handNormal=plank?.normal??normal;
  const lateral=V().crossVectors(handNormal,V(0,1,0)).normalize().multiplyScalar(sign);
  const shift=MathUtils.clamp(dx+.25*scale*lateral.dot(along),-.5*width+.08,.5*width-.08)-dx;
  const contact=point.clone().addScaledVector(along,shift);
  const face=plank && plank.point(side);
  if(face) {
    contact.copy(face).addScaledVector(normal,Math.max(0,point.clone().sub(face).dot(normal)));
  }
  const aim=V(0,1,0).addScaledVector(lateral,-.38).projectOnPlane(handNormal).normalize();
  const x=handNormal.clone().multiplyScalar(sign), y=aim.clone().negate();
  const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,V().crossVectors(x,y)));
  q.multiply(new Quaternion().setFromAxisAngle(V(0,0,1),-sign*.37));
  const target=contact.clone().addScaledVector(aim,-.093*scale);
  const original=at(wrist);
  if(face) {
    // While lifting from below the waist the forearm still points down.
    // Delay the upward turn until the elbow has room to bend.
    amount*=smooth(face.y-at(fig.root).y,.74*scale,1.15*scale);
    if(side==="L") amount*=smooth(handNormal.dot(normal),-.15,.45);
  }
  target.lerp(original,1-amount);
  q.slerp(wrist.getWorldQuaternion(new Quaternion()),1-amount);
  const palm=fig.handShape(side,"flat");
  clearFace(palm,q,scale,target,normal,point);
  if(face && (side==="R" || handNormal.dot(normal)>0)) clearFace(palm,q,scale,target,plank.normal,face);
  const shoulder=at(fig["shoulder"+side]),elbow=at(fig["elbow"+side]);
  const pole=shoulder.clone().addScaledVector(lateral,.24*scale).addScaledVector(V(0,1,0),-.52*scale);
  const radius=shoulder.distanceTo(elbow)+elbow.distanceTo(original)-.005*scale;
  const delta=target.clone().sub(shoulder);
  if(delta.length()>radius) {
    const depth=delta.dot(normal);
    if(Math.abs(depth)>=radius) return;
    delta.projectOnPlane(normal).setLength(Math.sqrt(radius*radius-depth*depth));
    target.copy(shoulder).add(delta).addScaledVector(normal,depth);
  }
  fig.setHandSide(side,"flat");
  place(fig,side,target,q,1,pole.lerp(elbow,1-amount));
}

export function boardSurfaces(prefabsById) {
  return Array.from(prefabsById?.values()??[]).flatMap(inst=>inst.layout?.boards?inst.boards:[]);
}

// A closed hand can cross a lower slat on its way to a higher one. Test
// the deformed grip against each visible rectangle in the board's frame.
export function gripClearance(boards,fig,side) {
  const hand=fig.handShape(side,"grip"), p=V(), push=V();
  hand.updateWorldMatrix(true,true);
  for(const {mesh,spec} of boards) {
    if(!mesh.visible || !mesh.parent.visible) continue;
    const inv=mesh.matrixWorld.clone().invert(), root=at(fig.root).applyMatrix4(inv);
    const sign=Math.sign(root.z), x=spec.len/2, y=spec.bh/2;
    if(Math.abs(root.z)<.15 || Math.abs(root.z)>.75*fig.root.scale.y) continue;
    const wrist=at(hand).applyMatrix4(inv);
    if(Math.abs(wrist.y)>y+.24 || Math.abs(wrist.x)>x+.24 || Math.abs(wrist.z)>.24) continue;
    let depth=0;
    for(const part of hand.children) {
      if(!part.isMesh || !part.visible) continue;
      const local=inv.clone().multiply(part.matrixWorld);
      for(let i=0;i<part.geometry.attributes.position.count;i++) {
        part.getVertexPosition(i,p).applyMatrix4(local);
        const edge=Math.max(Math.abs(p.x)-x,Math.abs(p.y)-y);
        const weight=1-smooth(edge,0,.06);
        depth=Math.max(depth,(spec.bt/2+.001-sign*p.z)*weight);
      }
    }
    if(depth>push.length()) push.set(0,0,sign).transformDirection(mesh.matrixWorld).multiplyScalar(depth);
  }
  return push;
}

export function boardHands({scene,figures,motionTracks,wave7Items,prefabsById,turns},busy=()=>false) {
  const boards=boardSurfaces(prefabsById);
  const actors=[];
  if(boards.length) for(const [id,track] of motionTracks) {
    const fig=figures.get(id);
    if(track.freeze || track.zombie || !fig?.handShape?.("L","rest") || fig.isZombie) continue;
    for(const [i,s] of track.segs.entries()) {
      if(!clips.has(s.clip?.name)) continue;
      actors.push({id,track,fig,s,prev:track.segs[i-1]});
    }
  }
  return t=>{
    for(const {id,track,fig,s,prev} of actors) {
      if(turns?.isDead(id,t) || t<(s.tPose??s.t0) || t>=s.t1 || !fig.root.visible || !fig.handShape("L","rest").parent.visible) continue;
      const hold=s.clip.name==="hold_board", u=segTau(s,t)/s.clip.dur;
      const enter=hold?smooth(t,s.tPose??s.t0,(s.tPose??s.t0)+.2):prev?.clip?.name==="hold_board"?1:smooth(u,0,.11);
      const amount=hold?enter:enter*(1-smooth(u,.74,.955));
      if(!amount) continue;
      const plane=pinSurface(boards,fig,s.clip);
      if(!plane) continue;
      if(!hold && prev?.clip?.name==="hold_board" && u<.16) {
        const lower=pinSurface(boards,fig,prev.clip);
        if(lower && lower.point.distanceToSquared(plane.point)>.001 && lower.normal.dot(plane.normal)>.99) {
          const advance=smooth(u,0,.16);
          plane.point.lerp(lower.point,1-advance).addScaledVector(plane.normal,.052*Math.sin(Math.PI*advance));
        }
      }
      const plank=hold && carriedPlank(wave7Items,id,t);
      for(const side of hold?["L","R"]:["L"]) {
        if(authoredArm(track,s,side,t) || side==="L" && fig.shieldGroup?.visible) continue;
        if(busy(id,side,t) && !(plank && (side==="R" || plank.pair))) continue;
        if(scene.ik?.some(k=>k.actor===id && k.side===side && t>=k.t0 && t<k.t1) ||
          scene.contacts?.some(c=>t>=c.t0 && t<c.t1 &&
            (c.by===id && c.limb==="hand"+side || c.on===id && c.point==="hand"+side))) continue;
        pin(fig,side,plane,plank,amount);
      }
    }
  };
}
