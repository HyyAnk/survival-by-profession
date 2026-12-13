import { ACTING_CLIPS } from "./acting.js";
import { SEATING } from "./seating.js";

const floor=ACTING_CLIPS.find(c=>c.name==="sit_floor").base;
const open={shL:[-.15,0,.27],shR:[-.15,0,-.27],elL:-.44,elR:-.44};
const legs={hipL:[-1.41,0,.15],hipR:[-1.41,0,-.15],kneeL:.15,kneeR:.15,ankleL:.52,ankleR:.52};
function ground(id,label,change,expr="calm") {
  const base={...floor,...change},[x,y,z]=base.headRot;
  return {name:"ground_"+id,label,kind:"pose",dur:4.9,base,expr,hands:"open",support:{kind:"ground"},
    contacts:{L:[],R:[]},keys:[{u:0,pose:{headRot:[x,y,z]}},{u:.46,pose:{headRot:[x+.03,y+.18,z]}}]};
}
export const GROUND_REST=[
  ground("cross","Ngồi xếp bằng",{hipL:[-1.87,-1.14,.66],hipR:[-1.87,1.14,-.66],kneeL:2.22,kneeR:2.37,ankleL:.75,ankleR:.75}),
  ground("stretch","Ngồi duỗi chân",{...legs,...open}),
  ground("one_knee","Co một gối, duỗi một chân",{hipR:legs.hipR,kneeR:.18,ankleR:.54,shR:open.shR,elR:-.51}),
  ground("hands","Ngồi chống hai tay ra sau",{...legs,lowSpineRot:[-.12,0,0],upChestRot:[.08,0,0],
    shL:[.39,0,.29],shR:[.39,0,-.29],elL:-.24,elR:-.24}),
  ground("tree","Ngồi tựa gốc cây",{...legs,lowSpineRot:[.04,0,0],headRot:[-.1,.42,0],hipR:[-2.1,.2,-.29],kneeR:1.72}),
  ground("slope","Ngồi trên dốc",{...open,hipL:[-1.88,0,.29],hipR:[-1.88,0,-.29],kneeL:1.18,kneeR:1.18}),
  ground("cold","Co ro vì lạnh",{hipL:[-2.43,0,.08],hipR:[-2.43,0,-.08],kneeL:2.42,kneeR:2.42,
    lowSpineRot:[.42,0,0],headRot:[.46,-.08,.13]},"sad"),
  ground("under_table","Nép dưới bàn",{...legs,pelvisRot:[-1.45,0,0],lowSpineRot:[.21,0,0],upChestRot:[.08,0,0],
    hipL:[-.43,0,.19],hipR:[-.44,0,-.19],kneeL:.34,kneeR:.36,headRot:[.26,.58,.04],...open},"panic"),
  ...[["step","Ngồi trên bậc",.34],["curb","Ngồi mép vỉa hè",.18]].map(([id,label,height])=>({
    ...SEATING.find(c=>c.name===(id==="step"?"sit_elbows_knees":"sit_relaxed")),
    name:"ground_"+id,label,support:{kind:"seat",height}})),
];
