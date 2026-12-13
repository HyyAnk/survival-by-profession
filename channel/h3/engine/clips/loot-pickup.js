import { action } from "./loot-pose.js";
import { ACTING_CLIPS } from "./acting.js";

const styles = {
  quick:["Nhặt nhanh một tay",1.29,.5,1.42],
  squat:["Ngồi xổm nhặt đồ",2.14,.493,1.41],
  kneel:["Quỳ nhặt đồ",2.52,.45,1.295],
  stride:["Bước tới cúi nhặt",1.83,.48,1.42],
  pinch:["Nhặt vật nhỏ bằng đầu ngón tay",1.94,.414,1.31],
  long:["Nâng vật dài bằng hai tay",2.27,.424,1.23],
  heavy:["Dùng sức nhấc vật nặng",2.94,.393,1.12],
  repeat:["Cúi nhặt món tiếp theo",1.55,.441,1.27],
  corner:["Nghiêng người nhặt trong góc",2.18,.448,1.3],
  inspect:["Nhặt lên xem",2.64,.45,1.32],
};
function pickup([mode,[label,dur,height,lean]]) {
  const both = mode==="long" || mode==="heavy", inspect = mode==="inspect";
  const x = both ? -.248 : mode==="corner" ? -.278 : -.105;
  const load = {height,lean,depth:mode==="squat" ? -.124 : -.052,turn:mode==="corner" ? .31 : .08,look:-.34,
    R:[x,.123,.39], L:both ? [.25,.125,.394] : [.221,.422,.194]};
  const lift = {...load,depth:-.052,height:height+.133,lean:lean*.73,R:[x,.415,.377],L:both ? [.25,.42,.38] : [.224,.525,.25]};
  const carry = {lean:both ? .21:.124,look:inspect ? .21:.12,R:[x,inspect?1.33:1.078,.324],
    L:both ? [.25,1.09,.32] : undefined};
  const u = mode==="heavy" ? .409 : .46;
  const clip = action("loot_pick_"+mode,label,dur,[
    [0,mode==="repeat" ? {height:.688,lean:.48,look:.27} : null],
    [.205,{...lift,look:.23,lean:.64,height:.64}],[u-.04,load],[u+.04,load],
    [mode==="heavy" ? .72:.614,lift],[.879,carry],[1,inspect?{...carry,gaze:-.14,R:[-.071,1.305,.295]}:carry],
  ], {grab:{u,hand:"R"},events:[{u,name:"grab"}],
    hands:[[0,"open"],[u,both?"grip":{R:mode==="pinch"?"pinch":"grip",L:"open"}]]});
  if (mode==="kneel") {
    const knee = ACTING_CLIPS.find(c=>c.name==="kneel").base;
    for (const frame of clip.keys.slice(2,4)) {
      for (const k of ["hipR","kneeR","ankleR","hipL","kneeL","ankleL"]) frame.pose[k]=knee[k];
    }
    clip.contacts={L:[[0,1]],R:[[0,.13],[.86,1]]};
  }
  if (mode==="stride") {
    clip.root=[{u:.42,z:.158,x:0,ease:"inOut"},{u:.64,z:.174,x:0},{u:1,z:.342,x:0,ease:"inOut"}];
    clip.contacts={L:[[0,.06],[.36,1]],R:[[0,.63],[.95,1]]};
  }
  return clip;
}
export const PICKUP_CLIPS = Object.entries(styles).map(pickup);
