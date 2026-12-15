// A rider follows the sampled carrier in motion-carry. Only then fit the palms.
// Never read back a corrected hand into a motion track or move either root.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { place } from "./finger-contact.js";
import { closeHand } from "./human-hand.js";

const V=(...v)=>new Vector3(...v);
const world=n=>n.getWorldPosition(V());
const up=V(0,1,0);
const smooth=MathUtils.smoothstep;
const active=(s,t)=>s.t0<=t && t<(s.t1??Infinity);

function placeUnder(fig,side,center,normal,along,depth,weight,pole) {
  const sign=side==="L"?1:-1;
  const scale=fig["hand"+side].getWorldScale(V()).x;
  const x=normal.clone().multiplyScalar(sign);
  const y=along.projectOnPlane(normal).normalize().negate();
  const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,V().crossVectors(x,y)));
  const wrist=center.addScaledVector(normal,depth+.024*scale).addScaledVector(y,.072*scale);
  const elbow=pole??world(fig["elbow"+side]);
  closeHand(fig,side,"cup",weight*.5);
  place(fig,side,wrist,q,weight,elbow);
}

function cradle(fig,rider,side,w) {
  // The rider lies across the forearms. The left hand cups the lower back,
  // the right bears the outer thigh, clear of the crook behind the knee.
  const back=side==="L";
  const start=world(back?rider.pelvis:rider.hipL);
  const end=world(back?rider.upperChest:rider.kneeL);
  const axis=end.clone().sub(start).normalize();
  const normal=up.clone().negate().projectOnPlane(axis).normalize();
  const along=V(0,0,1).transformDirection(fig.root.matrixWorld);
  const radius=back?(rider.mountMeta.jacket || rider.mountMeta.coat?.130:.109):.086;
  placeUnder(fig,side,start.lerp(end,back?.86:.58),normal,along,radius*rider.root.scale.x,w);
}

function piggyback(fig,rider,side,w) {
  // The elbow passes outside the thigh. The fingers curl underneath it.
  const sign=side==="L"?1:-1;
  const knee=world(rider["knee"+side]);
  const normal=V(-sign*.2,-.43,1).transformDirection(fig.root.matrixWorld);
  const along=V(sign*.18,-1,-.43).transformDirection(fig.root.matrixWorld);
  placeUnder(fig,side,knee,normal,along,.086*rider.root.scale.x,w);
}

// Let the passenger hold the shoulder or jacket rather than keeping a fist in midair.
function steady(rider,carrier,side,back,w) {
  const sign=side==="L"?1:-1;
  const across=V(1,0,0).transformDirection(carrier.upperChest.matrixWorld);
  const front=V(0,0,1).transformDirection(carrier.upperChest.matrixWorld);
  const vertical=V(0,1,0).transformDirection(carrier.upperChest.matrixWorld);
  const center=world(carrier[back?"shoulder"+side:"shoulderL"]);
  const along=back?vertical.clone().negate().addScaledVector(across,-.48*sign):
    across.clone().negate().addScaledVector(front,-.45);
  const normal=back?front.clone().addScaledVector(vertical,.36).normalize():up.clone();
  center.addScaledVector(across,back?-.07*sign:.031).addScaledVector(vertical,back?-.115:0);
  const pole=world(rider["shoulder"+side]).addScaledVector(up,back?.42:.04)
    .addScaledVector(across,back?.06*sign:.15).addScaledVector(front,back?0:-.49);
  placeUnder(rider,side,center,normal,along,(back?.131:.083)*carrier.root.scale.x,w,pole);
}

function authored(track,seg,side,t) {
  if(typeof seg.hands==="string" || seg.hands?.[side] || seg.prop || seg["wrist"+side]) return true;
  if(track.reach.some(r=>r.limb==="hand"+side && active(r,t))) return true;
  if(track.adds.some(a=>active(a,t))) return true;
  return track.layers.some(layer=>layer.segs.some(s=>s.clip && active(s,t)));
}

export function carryHands(figures,tracks,busy) {
  const rides=[];
  for(const [id,riding] of tracks) for(const r of riding.rides?.list??[]) {
    if(r.vehicle || r.joint!=="chest" || r.point!=="pelvis" || r.ground || r.rot || r.frame!=="joint") continue;
    const rider=figures.get(id),fig=figures.get(r.on),track=tracks.get(r.on);
    if(!fig?.handShape?.("L","rest") || !rider || rider.isZombie || fig.isZombie || !track || track.freeze || riding.freeze) continue;
    rides.push({id,r,fig,track,rider,riding});
  }
  return t=>{
    for(const {id,r,fig,track,rider,riding} of rides) {
      if(!active(r,t) || !fig.root.visible || !rider.root.visible) continue;
      const seg=track.segs.findLast(s=>s.t0<=t);
      const passenger=riding.segs.findLast(s=>s.t0<=t);
      const pose=passenger?.clip?.name;
      const carrier=seg?.clip?.name;
      const fit=pose==="carried_cradle" && ["cradle_carry","cradle_walk"].includes(carrier)?cradle:
        pose==="piggyback_ride" && ["piggyback","piggyback_walk"].includes(carrier)?piggyback:null;
      if(!fit) continue;
      const w=(r.fade?smooth(t,r.t0,r.t0+r.fade):1)*(r.fadeOut?1-smooth(t,r.t1-r.fadeOut,r.t1):1);
      if(!w) continue;
      for(const side of ["L","R"]) {
        if(!busy(r.on,side) && !authored(track,seg,side,t)) fit(fig,rider,side,w);
        if((fit===piggyback || side==="R") && !busy(id,side) && !authored(riding,passenger,side,t))
          steady(rider,fig,side,fit===piggyback,w);
      }
    }
  };
}
