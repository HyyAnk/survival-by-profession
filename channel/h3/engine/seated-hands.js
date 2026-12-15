// Supported Rig D hands, solved from the sampled legs before interactive reaches.
import { Matrix4, MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { padOffset, place } from "./finger-contact.js";
import { authoredArm, fitPalm, planeContact } from "./support-hands.js";
import { fitLap } from "./hand-clearance.js";
import { freezeFwd } from "./motion-track.js";

const V=(...v)=>new Vector3(...v);
const up=V(0,1,0);
const world=node=>node.getWorldPosition(V());

function rest(fig,side,seat,amount,lowering,landing) {
  const sign=side==="L"?1:-1;
  const hip=world(fig["hip"+side]), knee=world(fig["knee"+side]);
  const forward=knee.clone().sub(hip).setY(0).normalize()
    .lerp(V(0,0,1).transformDirection(fig.root.matrixWorld),lowering).normalize();
  const outside=V().crossVectors(up,forward).multiplyScalar(sign);
  const coat=fig.mountMeta.coat;
  const hand=fig.handShape(side,"rest"), scale=fig["hand"+side].getWorldScale(V()).x;
  fig.setHandSide(side,"rest");
  const incline=landing?0:(1-lowering)*Math.atan2(knee.y-hip.y,Math.hypot(knee.z-hip.z,knee.x-hip.x));
  const slope=seat!==null?.455:(coat?.307:.045)-incline;
  const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(
    up.clone().multiplyScalar(sign),forward.clone().negate(),outside.clone().negate()
  )).multiply(new Quaternion().setFromAxisAngle(V(0,0,1),-sign*slope));
  const wrist=hip.clone().lerp(knee,seat!==null?.01:coat?.69:.65);
  if(seat!==null) {
    // Set the pads just inside the front edge. Keep the wrist above the slab.
    wrist.addScaledVector(outside,.134*scale);
    wrist.y=seat-scale*Math.min(...["pad","thumb"].map(part=>padOffset(hand,part,q,up).y));
  } else {
    // Seed reach from the leg axis, then fit to the deformed clothing.
    const radius=scale*(coat?.113:.081);
    wrist.y+=radius;
    // A reclined torso may put the knee outside arm reach. Slide the palm
    // up the same thigh instead of letting a straight elbow lift the hand.
    if(!landing) {
      const shoulder=world(fig["shoulder"+side]),elbow=world(fig["elbow"+side]);
      const length=shoulder.distanceTo(elbow)+elbow.distanceTo(world(fig["hand"+side]))-.009*scale;
      const axis=knee.clone().sub(hip).normalize();
      const delta=wrist.clone().sub(shoulder);
      const excess=delta.lengthSq()-length**2;
      if(excess>0) {
        const along=delta.dot(axis);
        wrist.addScaledVector(axis,-MathUtils.clamp(along-Math.sqrt(Math.max(0,along**2-excess)),0,.13*scale));
      }
    }
    if(lowering<1) fitLap(fig,side,wrist,q,scale);
    // Clear the rising knee first. The palm settles as the pelvis takes weight.
    const above=hip.clone().addScaledVector(forward,.295*scale)
      .addScaledVector(outside,.054*scale).addScaledVector(up,.151*scale);
    wrist.lerp(above,lowering);
  }
  const pole=world(fig["shoulder"+side]).addScaledVector(forward,-.44)
    .addScaledVector(outside,.16).addScaledVector(up,-.39);
  place(fig,side,wrist,q,amount,pole);
}

function plan(seg,side) {
  const clip=typeof seg.clip==="string"?{name:seg.clip}:seg.clip;
  if(!clip) return;
  if(clip.name==="sit_chair" || clip.name==="kneel" && side==="L" ||
      clip.name==="desk_one_hand" && side==="L" || clip.name==="ground_stretch") return "lap";
  if(!seg.support) return;
  if(clip.seat && !clip.seat.cross && !clip.seat.braced && !clip.seat.arms) return "lap";
  return planeContact(clip,side);
}

function windows(track,hold) {
  const result=[];
  for(const [i,seg] of track.segs.entries()) {
    const L=plan(seg,"L"),R=plan(seg,"R");
    if(!L && !R) continue;
    const prev=track.segs[i-1],next=track.segs[i+1];
    const before=prev?.clip?.name??prev?.clip;
    const name=seg.clip?.name??seg.clip;
    const landing=hold && name==="sit_chair" && seg.support?.at && seg.t0<hold.press;
    const lower=landing || L==="lap" && R==="lap" && (before==="sit_chair_down" || before==="seat_lower");
    const begin=lower?Math.max(prev?.t0??0,seg.t0-1.1):seg.t0;
    const end=seg.t1??next?.t0??Infinity;
    result.push({seg,L,R,begin,end,lower,landing,prev,next});
  }
  return result;
}

export function seatedHands(scene,figures,motionTracks,busy=()=>false) {
  const h=scene.filmActing?.hold;
  const actors=[];
  for(const [id,fig] of figures) {
    const track=motionTracks?.get(id)??scene.actors?.[id]?.motion;
    if(!track?.segs || fig?.isZombie || !fig?.handShape?.("L","rest")) continue;
    const hold=id===h?.actor || id===h?.other?h:null;
    const schedule=windows(track,hold);
    if(schedule.length) actors.push({id,fig,track,schedule,hold});
  }
  return time=>{
    for(const {id,fig,track,schedule,hold} of actors) {
      if(!fig.root.visible) continue;
      const t=track.freeze?freezeFwd(track.freeze,time):time;
      const row=schedule.findLast(w=>w.begin<=t && t<w.end);
      if(!row) continue;
      const {seg,prev,next,begin,end,lower,landing}=row;
      const lowering=lower?1-MathUtils.smoothstep(t,seg.t0-.46,seg.t0+.23):0;
      for(const side of ["L","R"]) {
        const kind=row[side];
        if(!kind || authoredArm(track,seg,side,t) || !["open","flat","rest"].includes(fig.getHands()[side])) continue;
        if(busy(id,side,time) || t<seg.t0 && prev && authoredArm(track,prev,side,t)) continue;
        const bench=landing && id===hold.actor && side==="R";
        const enter=lower?MathUtils.smoothstep(t,begin,begin+.54):
          !prev || plan(prev,side)===kind?1:MathUtils.smoothstep(t,begin,begin+(seg.fade??.25));
        const leave=next && plan(next,side)!==kind?MathUtils.smoothstep(t,end-.25,end):0;
        const amount=(bench?1-lowering:enter)*(1-leave);
        if(amount<=0) continue;
        if(kind==="lap") rest(fig,side,bench?seg.support.at[1]:null,amount,lowering,landing);
        else fitPalm(fig,track,seg,side,kind,amount);
      }
    }
  };
}
