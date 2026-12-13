import { hash01 } from "../motion.js";

// Sparse offsets only. IK runs after these gestures so load-bearing joints stay anchored.
function detail(id,label,dur,peak,release={},at=.42) {
  const zero=Object.fromEntries(Object.keys({...peak,...release}).map(k=>[k,
    Array.isArray(peak[k]??release[k])?[0,0,0]:0]));
  return {name:"rest_"+id,label,dur,kind:"additive",mask:Object.fromEntries(Object.keys(zero).map(k=>[k,1])),
    keys:[{u:0,pose:zero},{u:at,pose:{...zero,...peak}},{u:at+(1-at)*.53,pose:{...zero,...release}},
      {u:.97,pose:zero}]};
}
export const REST_DETAILS=[
  detail("breath","Thở đều",4.6,{upChestRot:[-.034,0,0],headRot:[-.014,0,0]},{upChestRot:[.009,0,0]}),
  detail("sigh","Thở dài",6.2,{lowSpineRot:[-.033,0,0],upChestRot:[-.076,0,0]},
    {lowSpineRot:[.049,0,0],headRot:[.105,0,0]},.26),
  detail("scan","Liếc nhìn xung quanh",5.7,{headRot:[-.05,.49,.04],upChestRot:[0,.09,0]},
    {headRot:[.05,-.28,0]}),
  detail("doze","Gật gù",5.3,{headRot:[.21,.04,-.12],upChestRot:[.04,0,0]},{headRot:[-.055,0,.02]},.59),
  detail("shiver","Run nhẹ",.42,{upChestRot:[.02,.018,-.019],headRot:[-.016,.02,0]},
    {upChestRot:[-.019,-.018,.017]},.25),
  detail("shift","Đổi bên tựa",6.8,{lowSpineRot:[0,.073,-.08],upChestRot:[0,-.03,.06]},
    {lowSpineRot:[0,-.046,.061]}),
  detail("stretch","Vươn vai",6.5,{shL:[-1.7,0,.51],shR:[-1.77,0,-.52],elL:-.31,elR:-.32,
    upChestRot:[-.094,0,0],headRot:[-.15,0,0]},{shL:[-.93,0,.47],shR:[-.96,0,-.51]},.45),
  detail("wrist","Khẽ xoay cổ tay",3.6,{wristR:[.12,-.14,.19],elR:-.095},{wristR:[-.05,.07,-.1]}),
  detail("startle","Giật mình khi nghỉ",3.4,{headRot:[-.16,.28,0],upChestRot:[.092,0,0],elL:-.19,elR:-.24},
    {headRot:[.034,.15,0]},.09),
  detail("guard","Co người vì đau",2.75,{lowSpineRot:[.065,-.038,0],headRot:[.12,.04,.09],elL:-.14},
    {upChestRot:[.032,0,0]}),
];
const moods={
  relaxed:["calm","breath","shift"],sleep:["blink","breath","doze"],
  tired:["sad","sigh","doze"],alert:["focused","scan","breath"],
  pain:["grim","guard","sigh"],cold:["grim","shiver","breath"],
  unconscious:["blink","breath"],
};

export function restDetails(segs,seed,duration) {
  const layers=[];
  for (const seg of segs) {
    if (seg.mood==null) continue;
    if (!Object.hasOwn(moods,seg.mood) || !seg.support) throw Error("Unsupported posture mood "+seg.mood);
    const [expr,...names]=moods[seg.mood];
    seg.expr??=expr;
    if(seg.mood==="unconscious") seg.hands="limp";
    for (const [i,name] of names.entries()) {
      const t0=seg.t0+(i?.55*hash01(seed+seg.t0):0),t1=Math.min(duration,seg.t1);
      if(t0<t1) layers.push({t0,t1,clip:"rest_"+name,fade:.32,fadeOut:.32,
        weight:seg.mood==="unconscious"?.25:1,rate:.9+.18*hash01(seed+seg.t0+i)});
    }
  }
  return layers;
}
