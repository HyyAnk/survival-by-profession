// The motion solver already chooses the arm path. Fit the visible palm to
// the support plane, preserving that path and the elbow's original pole.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { padOffset, place } from "./finger-contact.js";
import { maskOf } from "./motion.js";
import { propMask } from "./prop-layers.js";
import { groundPlane } from "./support-plane.js";

const V=(...xyz)=>new Vector3(...xyz);
const world=node=>node.getWorldPosition(V());
const up=V(0,1,0);
const depth=new WeakMap();
const recumbent=new Set(["lie_supine","lie_knee_up","lie_spread","lie_pant","lie_spent",
  "lie_prone_elbows","lie_prone_look","lie_prone_push","lie_prone_low","ground_hands"]);

const arm=(mask,side)=>!mask || mask["sh"+side] || mask["el"+side] || mask["wrist"+side];
const active=(seg,t)=>t>=seg.t0 && t<(seg.t1??seg.t0+(seg.dur??Infinity));
export function authoredArm(track,seg,side,t) {
  if(typeof seg.hands==="string" || seg.hands?.[side] || seg.prop || seg["wrist"+side]) return true;
  if(track.reach?.some(r=>r.limb==="hand"+side && active(r,t))) return true;
  const upper=track.upper?.findLast(s=>s.t0<=t);
  if(upper && upper.clip!==null && active(upper,t)) return true;
  if(track.adds?.some(a=>active(a,t) && arm(maskOf(a.mask??a.clip.mask),side))) return true;
  return track.layers?.some(layer=>{
    const item=layer.segs.findLast(s=>(s.tPose??s.t0)<=t);
    if(!item?.clip || !active(item,t)) return false;
    const mask=typeof item.clip.mask==="object"?item.clip.mask:propMask(item,maskOf(layer.mask));
    return arm(mask,side);
  });
}

export function planeContact(clip,side) {
  if(clip.seat?.arms) return "armrest";
  if(recumbent.has(clip.name) || (clip.name==="lie_shade" && side==="L")) return "floor";
  if(!clip.desk || ["nap","elbows"].includes(clip.desk)) return;
  if(side==="L") return clip.desk==="one_hand"?null:"table";
  // Keep the other motion contact's deliberate lifts (turning a page, eating,
  // reaching up to the chin, etc.) and writing trajectory intact.
  if(["palms","one_hand","brace","read","push","mouse","type"].includes(clip.desk)) return "table";
}

function plane(fig,track,s,kind) {
  const origin=world(fig.root);
  if(kind==="table") return {normal:up,point:origin.setY((s.floor??origin.y)+s.table.height)};
  const point=s.at?V(...s.at):origin.clone().addScaledVector(up,s.height??(s.kind==="seat"?.42:0));
  point.y-=s.sink??0;
  if(kind==="armrest") point.y+=s.armrest??.22;
  if(s.kind!=="ground") return {point,normal:up};
  const root={x:origin.x,y:origin.y,z:origin.z,yaw:fig.root.rotation.y};
  const {normal,high}=groundPlane(track,root,s);
  point.y+=high*track.dims.scale;
  return {point,normal:normal.transformDirection(fig.root.matrixWorld)};
}

// Flat hands have a fixed thickness along the palm normal. Cache by mesh
// instance so repeated seeks never need to search the same geometry again.
function thickness(hand,q,normal,tilt) {
  if(!depth.has(hand)) depth.set(hand,new Map());
  const offsets=depth.get(hand);
  if(offsets.has(tilt)) return offsets.get(tilt);
  const d=Math.max(...["pad","thumb"].map(name=>
    -padOffset(hand,name,q,normal).dot(normal)/hand.scale.y));
  // Animated reach corrections can take continuously varying angles.
  if(tilt===0 || tilt===.29) offsets.set(tilt,d);
  // setHandSide restores full scale after any incoming shape transition.
  return d;
}

function withinReach(target,normal,shoulder,reach) {
  const delta=target.clone().sub(shoulder);
  const height=delta.dot(normal);
  if(Math.abs(height)>reach) return false;
  const flat=delta.addScaledVector(normal,-height);
  flat.clampLength(0,Math.sqrt(reach**2-height**2));
  target.copy(shoulder).addScaledVector(normal,height).add(flat);
  return true;
}

export function fitPalm(fig,track,seg,side,kind,amount) {
  const {point,normal}=plane(fig,track,seg.support,kind);
  const wrist=fig["hand"+side],target=world(wrist),elbow=world(fig["elbow"+side]);
  const shoulder=world(fig["shoulder"+side]),scale=wrist.getWorldScale(V()).x;
  const sign=side==="L"?1:-1;
  const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(target)-.005*scale;
  const direction=target.clone().sub(elbow).projectOnPlane(normal).normalize();
  const ahead=V(0,0,1).transformDirection(fig.root.matrixWorld).projectOnPlane(normal).normalize();
  if(kind==="table") direction.lerp(ahead,seg.clip.desk==="type"?.75:.48).normalize();
  if(seg.clip.name==="ground_hands") direction.copy(ahead).negate();
  if(!direction.lengthSq()) direction.copy(ahead);
  const x=normal.clone().multiplyScalar(sign),y=direction.negate();
  // At the reach limit a flat palm forces the wrist through a right angle.
  // Let the tips take weight first, leaving the wrist higher and the elbow bent.
  const drop=shoulder.clone().sub(point).dot(normal)/reach;
  const tilt=Math.max(seg.clip.name==="ground_hands"?.29:0,.54*MathUtils.smoothstep(drop,.88,1.03));
  const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
    .multiply(new Quaternion().setFromAxisAngle(V(0,0,1),-sign*tilt));
  const distance=target.clone().sub(point).dot(normal);
  const lift=seg.clip.desk==="type"?Math.max(0,distance-track.dims.handR*scale):0;
  const surface=thickness(fig.handShape(side,"flat"),q,normal,tilt);
  target.addScaledVector(normal,surface*scale+lift-distance);
  if(!withinReach(target,normal,shoulder,reach)) return;
  fig.setHandSide(side,"flat");
  place(fig,side,target,q,amount,elbow);
}
