import { frame } from "../../film-props/rehearsal/space.mjs";
import { replaceWindow } from "../attention.mjs";

const walk = (t0,to,arrive) => ({t0,clip:"walk",to,arrive,fade:.24});
const turn = (t0,yaw) => ({t0,clip:"idle_alert",yaw,fade:.48});

function sit(actor,t,z,top) {
  const m=actor.motion;
  m.segs.push(turn(t-.68,Math.PI/2),{t0:t,clip:"sit_chair_down",fade:.2,yaw:Math.PI/2},
    {t0:t+1.15,clip:"sit_chair",fade:.42,yaw:Math.PI/2,support:{kind:"seat",at:[6.79,top,z],floor:0}});
  // The generic standing dialogue gestures would dislodge both hands.
  m.upper=m.upper.filter(k=>k.t0<t);
  m.look=m.look.filter(k=>k.t0<t);
}

export function landing(scene,world,lines,{fingerContact=false}={}) {
  const at=n=>{
    const l=lines.find(l=>l.id==="s10_0"+n);
    if(!l || !(l.a>=0 && l.b>l.a)) throw Error("Missing landing line "+n);
    return l.a;
  };
  const {you,nell,june}=scene.actors;
  const bench=world.prefabs.find(p=>p.id==="stone_bench_1")?.parts[0];
  const timer=scene.items.find(i=>i.name==="timer");
  if(!bench || bench.p[0]!==6.6 || bench.p[2]!==0 || timer?.screen?.running==null ||
      timer.attach.at(-1).mount!=="wrist_l") throw Error("Check landing bench and watch blocking");
  const top=bench.p[1]+bench.s[1]/2;
  const start=at(47), press=at(48)+.68;
  june.motion.segs.push(walk(start-8,[8.02,3.75],start-5.1),turn(start-5.1,-1.9),turn(at(55),-2.91));
  you.motion.segs=you.motion.segs.filter(k=>k.t0<start-3);
  nell.motion.segs=nell.motion.segs.filter(k=>k.t0<start-5);
  nell.motion.segs.push(walk(start-4.9,[8.2,1.42],start-3.1),
    walk(start-3.1,[8.04,-1.1],start-1.2),walk(start-1.2,[7.22,-.76],start-.38));
  sit(you,start-2.3,0,top);
  sit(nell,start+.38,-.76,top);
  timer.screen.stop=press;
  // For the palm-down insert, rotate about the existing wrist socket so the LCD faces the lens.
  const rot=fingerContact?[-2.653976,-.438149,2.466852]:[0,Math.PI,0];
  timer.attach.push({...timer.attach.at(-1),t:start+1.8,rot,blend:.62});
  timer.joints={...timer.joints,start:[[press-.09,0],[press,.003,"smooth"],[at(54),.003],[at(54)+.24,0,"smooth"]]};
  const pair=["you","nell"];
  const wide=[9.7,1.56,-.25], centre=[6.95,1.13,-.38];
  const two=[8.92,1.4,-.3], faces=[6.91,1.24,-.38];
  const close=[8.17,1.38,-.42], evan=[6.88,1.3,.04];
  const reverse=[8.17,1.42,-.34], partner=[6.88,1.3,-.8];
  const buttonShot=fingerContact?[48,[7.77,1.43,-.38],[7.15,.92,-.38],28]:[48,[7.91,1.44,-.36],[7.2,.9,-.38],32];
  const hookShot=fingerContact?[54,[7.72,1.51,-.35],[7.25,.83,-.38],29]:[54,two,centre,36];
  for(const [n,pos,look,fov] of [
    [46,wide,centre,41],[47,wide,centre,41],buttonShot,
    [49,two,faces,34],[50,two,centre,36],[51,close,evan,30],[52,reverse,partner,30],
    [53,two,faces,32],hookShot,[55,[7.55,1.45,1.9],[8.02,1.41,3.75],34],
    [56,two,centre,37],[59,close,evan,30],
  ]) {
    const subjects=n===55?["june"]:look===evan?["you"]:look===partner?["nell"]:pair;
    frame(scene,at(n)+.05,subjects,pos,look,fov);
  }
  for(const [a,i,j,expr] of [[you,47,51,"exhausted"],[nell,47,51,"worried"],
      [you,51,53,"sad"],[nell,51,54,"sad"],[you,53,55,"grieving"],[nell,54,55,"grieving"]])
    a.exprTracks=replaceWindow(a.exprTracks,{t0:at(i),t1:at(j),expr});
  const hold={t0:at(47)+2.25,press,release:+(at(54)+1.45).toFixed(3),t1:at(55),actor:"you",other:"nell",prop:"timer"};
  // s10_052 explicitly keeps Nell's thumb on the same button until the link.
  if(fingerContact) hold.fingers={pressFinger:"thumb",lift:at(54),hook:+(at(54)+1.04).toFixed(3)};
  return hold;
}
