// A layer on the current sampled motion pose, before prop contacts. Never integrate dt.
import { MathUtils, Vector3 } from "../vendor/three.module.js";
import { placeGrip } from "./prop-rehearsal.js";
import { FIST } from "./items.js";

const ease=MathUtils.smoothstep;
const world=node=>node.getWorldPosition(new Vector3());
// Forward pitch, rib cage, sideways inclination in radians. The neck follows the eyes.
const accents={
  offer:[.17,.105,.02], receive:[.23,.075,-.045], strain:[.18,.14,-.06],
  brace:[.12,-.075,.04], attend:[.22,.09,.025], project:[-.038,.044,0],
  listen:[.04,.045,.11], lower:[.36,.11,.018], settle:[.23,.082,-.055],
  speak:[.02,.054,.015], hear:[.035,.034,-.036],
};

function pose(fig,c,t,target) {
  const age=t-c.t0, left=c.t1-t;
  const [pitch,lean,roll]=accents[c.role];
  const head=ease(age,.06,c.quiet?.51:.32)*ease(left,0,.36);
  const torso=ease(age,.13,c.quiet?.73:.48)*ease(left,0,.48);
  const breath=Math.sin(2*Math.PI*age/(c.quiet?3.9:2.8));
  const beat=ease(age,.29,.52)*ease(.96-age,0,.44);
  const reply=c.role==="hear";
  const talk=reply || c.role==="speak";
  let yaw=0;
  if(talk && target) {
    const local=fig.root.worldToLocal(target.clone());
    // A voice behind the actor should not flip the neck at +/- pi.
    yaw=MathUtils.clamp(Math.atan2(local.x,Math.max(.18,local.z)),-1,1);
  }
  fig.lowerSpine.rotateX(torso*(lean*.36+.008*breath));
  fig.upperChest.rotateX(torso*(lean*.64+.014*breath));
  fig.upperChest.rotateY(torso*yaw*(reply?.12:.17));
  fig.upperChest.rotateZ(torso*roll*.46);
  if(talk) {
    const q=fig.head.quaternion.clone();
    fig.head.rotation.y=yaw*(c.quiet?.79:.62);
    fig.head.quaternion.slerp(q,1-head);
  }
  fig.head.rotateX(head*(pitch+(reply?.083:.032)*beat));
  fig.head.rotateZ(head*roll);
  fig.root.updateMatrixWorld(true);
}

function restArm(fig,side,point,amount,offset) {
  const pole=world(fig["shoulder"+side]);
  pole.y-=.52;
  const hand=fig["hand"+side];
  hand.quaternion.slerp(hand.quaternion.clone().identity(),amount);
  placeGrip(fig,side,point,amount,offset,pole);
}

function hands(h,figures,t) {
  const a=figures.get(h.actor), b=figures.get(h.other);
  if(!a.root.visible || !b.root.visible) return;
  const hand=world(a.shoulderL).lerp(world(b.shoulderR),.5);
  const forward=new Vector3(0,0,1).transformDirection(a.root.matrixWorld);
  hand.addScaledVector(forward,.255);
  hand.y-=.29;
  const button=ease(t,h.press-.18,h.press)*(1-ease(t,h.release-.73,h.release-.48));
  const touch=ease(t,h.release-1.02,h.release-.61)*(1-ease(t,h.release,h.release+.46));
  const hold=ease(t,h.t0,h.press-.49)*(1-ease(t,h.release+.4,h.t1));
  const reach=ease(t,h.t0+.45,h.press-.1)*(1-ease(t,h.release+.14,h.t1-.15));
  restArm(a,"L",hand,hold,[0,.03,0]);
  hand.y+=.08-.03*button-.074*touch;
  hand.addScaledVector(forward,.09*touch);
  restArm(b,"R",hand,reach,FIST.R);
}

export function filmActingPass(plan,figures) {
  return t=>{
    const active=plan.cues.filter(c=>t>c.t0 && t<c.t1 && figures.get(c.actor).root.visible &&
      (!c.other || figures.get(c.other).root.visible));
    // Resolve both sight lines from one pose, independent of cast iteration order.
    const targets=active.map(c=>c.other && world(figures.get(c.other).head));
    active.forEach((c,i)=>pose(figures.get(c.actor),c,t,targets[i]));
    const h=plan.hold;
    if(h && !h.fingers && t>h.t0 && t<h.t1) hands(h,figures,t);
  };
}
