import { restPose, smoothstep } from "../motion.js";
import { ACTING_CLIPS } from "./acting.js";
import { RECLINING } from "./reclining.js";
import { SEATING } from "./seating.js";
import { HUMAN_STAND } from "./human.js";

const poses = Object.fromEntries([...ACTING_CLIPS,...RECLINING,...SEATING].map(c=>[c.name,c.base]));
poses.idle_alert=HUMAN_STAND;
const {sit_floor:floor,lie_supine:back,lie_prone:front,kneel}=poses;
const ground={kind:"ground"},seat={kind:"seat",height:.42};
const both={L:[[0,1]],R:[[0,1]]};
const transitions=[];
function pair(names,labels,from,to,dur,via,options={}) {
  for (const i of [0,1]) {
    const {support=ground,load,bed,contacts,ends}=options;
    const time=u=>i?1-u:u;
    const path=[[0,poses[from]],...via,[1,ends??poses[to]]];
    transitions.push({name:names[i],label:labels[i],kind:"oneshot",dur:dur*(i?1.09:1),
      from:i?to:from,then:i?from:to,contacts:contacts??{L:[],R:[]},hands:"flat",expr:"focused",
      support,load:load?u=>load(time(u)):undefined,bedTurn:bed?time:undefined,
      events:[{u:time(.56),name:"weight_shift"}],
      keys:path.map(([u,p])=>({u:time(u),pose:{...restPose(),...p}})).sort((a,b)=>a.u-b.u)});
  }
}
const hinge=ACTING_CLIPS.find(c=>c.name==="sit_chair_down").keys[1].pose;
pair(["seat_lower","seat_rise"],["Hạ người xuống ghế","Dồn chân đứng lên"],"idle_alert","sit_upright",1.65,
  [[.28,{...hinge,pelvisPos:[0,.81,-.12],hipL:[-.91,0,.1],hipR:[-.91,0,-.1],kneeL:1,kneeR:1}],
   [.56,hinge],[.8,{...poses.sit_upright,lowSpineRot:[.29,0,0],headRot:[-.14,0,0]}]],
  {support:seat,contacts:both,load:u=>smoothstep(.24,.8,u)});
const prop={...floor,pelvisRot:[-.69,0,.05],lowSpineRot:[.12,0,0],shL:[.27,0,.3],shR:[.36,0,-.24],
  elL:-.36,elR:-.52,hipL:[-1.53,0,.12],hipR:[-1.48,0,-.1],kneeL:1.52,kneeR:1.49};
const lowering={...back,pelvisRot:[-1.23,0,0],lowSpineRot:[.21,0,0],headRot:[.33,.12,0],
  hipL:[-.63,0,.12],kneeL:.84,hipR:[-.97,0,-.1],kneeR:1.36,shR:[.38,0,-.23],elR:-1.12};
pair(["floor_recline","supine_sit"],["Chống tay nằm xuống","Từ nằm ngửa ngồi dậy"],"sit_floor","lie_supine",2.35,
  [[.3,{...prop,pelvisPos:[0,.19,-.44]}],[.65,{...lowering,pelvisPos:[0,.19,-.23]}]]);
pair(["bed_recline","bed_rise"],["Đưa chân lên giường","Ngồi dậy thả chân xuống giường"],"sit_upright","lie_supine",3,
  [[.25,{...prop,pelvisRot:[-.36,.21,0],hipR:[-1.8,.2,-.26],kneeR:1.86}],
   [.47,{...prop,hipL:[-1.84,0,.19],kneeL:2}],[.76,lowering]],
  {bed:true,support:{kind:"bed",height:.5,depth:2.16}});
for (const [side,sign,label] of [["left",1,"trái"],["right",-1,"phải"]]) {
  const lean=poses["lie_"+side];
  pair(["roll_"+side,side+"_to_back"],["Trở mình sang "+label,"Nghiêng "+label+" về ngửa"],"lie_supine","lie_"+side,1.65,
    [[.26,{...back,headRot:[.12,.55*sign,0],hipR:[-.54,0,-.15],kneeR:.95}],
     [.68,{...lean,pelvisRot:[-Math.PI/2,sign*1.02,0],lowSpineRot:[.12,.21*sign,.08*sign]}]]);
  pair([side+"_to_prone","prone_to_"+side],["Nghiêng "+label+" sang sấp","Sấp sang nghiêng "+label],"lie_"+side,"lie_prone",1.92,
    [[.32,{...lean,shL:[-2.31,0,.26],shR:[-2.32,0,-.26],pelvisRot:[-Math.PI/2,1.84*sign,0]}],
     [.73,{...front,pelvisRot:[-Math.PI/2,2.76*sign,0],hipL:[-.32,0,.32],kneeL:.68}]],
    {ends:{...front,pelvisRot:[-Math.PI/2,Math.PI*sign,0]}});
}
pair(["prop_elbows","lower_elbows"],["Chống khuỷu ngẩng lên","Hạ người nằm sấp"],"lie_prone","lie_prone_elbows",1.22,
  [[.44,{...front,headRot:[-.29,.44,0],shL:[-1.72,0,.49],shR:[-1.72,0,-.49]}]]);
pair(["elbows_push","push_to_elbows"],["Duỗi tay nâng người","Hạ xuống khuỷu tay"],"lie_prone_elbows","lie_prone_push",1.3,
  [[.48,{...poses.lie_prone_elbows,shL:[-.9,0,.33],shR:[-.9,0,-.33],elL:-1.68,elR:-1.68}]]);
// Equivalent upright Euler branch keeps the face towards -Z as knees tuck in.
const tuck={...kneel,pelvisPos:[0,.46,0],pelvisRot:[-.88,Math.PI,0],lowSpineRot:[.32,0,0],
  hipL:[-1.15,0,.21],hipR:[-1.15,0,-.21],kneeL:1.72,kneeR:1.72,
  shL:[-.91,0,.32],shR:[-.91,0,-.32],elL:-1.08,elR:-1.08,headRot:[-.4,0,0]};
pair(["push_kneel","kneel_to_push"],["Thu gối rồi quỳ","Từ quỳ hạ xuống sấp"],"lie_prone_push","kneel",2.65,
  [[.38,tuck],[.69,{...kneel,pelvisRot:[-.27,1.42,0],lowSpineRot:[.35,0,0],headRot:[-.21,-.53,0]}]],
  {load:u=>1-smoothstep(0,.4,u)});
pair(["kneel_rise","stand_kneel"],["Từ quỳ đứng lên","Hạ một gối"],"kneel","idle_alert",1.72,
  [[.38,{...kneel,pelvisPos:[0,.58,.07],lowSpineRot:[.41,0,0],headRot:[-.29,0,0],kneeR:1.27}],
   [.7,{...hinge,pelvisPos:[0,.8,0],hipL:[-.93,0,.12],hipR:[-.61,0,-.11],kneeL:1,kneeR:.73}]],
  {load:()=>0});
export const POSTURE_TRANSITIONS=transitions;
