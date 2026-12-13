import { ACTING_CLIPS } from "./acting.js";

const chair = ACTING_CLIPS.find(c=>c.name==="sit_chair").base;
const relax = {shL:[.04,0,.15],elL:-.24,shR:[.04,0,-.15],elR:-.24};
function sit(name,label,lean,head,pose={},seat={},expr="calm") {
  const base = {...chair,lowSpineRot:[.62*lean,0,0],upChestRot:[.38*lean,0,0],headRot:head,...pose};
  const [pitch,yaw,roll] = base.upChestRot;
  return {name:"sit_"+name,label,kind:"pose",dur:5.6,base,seat,expr,hands:"open",
    support:{kind:"seat",height:seat.height ?? .42},contacts:{L:[[0,1]],R:seat.cross?[]:[[0,1]]},
    keys:[{u:0,pose:{upChestRot:base.upChestRot,headRot:head}},
      {u:.4,pose:{upChestRot:[pitch-.022,yaw,roll],headRot:[head[0]-.02,head[1]+.055,head[2]]}},
      {u:.77,pose:{upChestRot:[pitch+.008,yaw,roll],headRot:[head[0]+.016,head[1]-.03,head[2]]}}]};
}

export const SEATING = [
  sit("upright","Ngồi thẳng lưng",.065,[0,0,0]),
  sit("relaxed","Ngồi thả lỏng",.2,[.1,.18,.06],{shR:[-.2,.04,-.22],elR:-.72}),
  sit("lean_back","Tựa lưng ghế",-.15,[.14,0,0],{...relax},{back:true}),
  sit("lean_forward","Chồm về trước",.55,[-.19,.04,0],{shL:[.23,0,.15],shR:[.23,0,-.15],elL:-.66,elR:-.66}),
  sit("edge","Ngồi mép ghế",.36,[-.2,0,0],{...relax},{edge:true}),
  sit("cross_legs","Ngồi vắt chân",.13,[.1,-.15,.04],{hipR:[-1.65,-.25,.42],kneeR:1.42},{cross:true}),
  sit("elbows_knees","Tì khuỷu lên gối",.73,[.15,.05,0],{shL:[.4,0,.1],shR:[.4,0,-.1],elL:-1.3,elR:-1.3},{braced:true}),
  sit("armrest","Gác tay lên thành ghế",.03,[.04,.16,0],{shL:[.08,0,.4],shR:[.08,0,-.4],elL:-1.45,elR:-1.45},{arms:true}),
  sit("stool","Ngồi ghế đẩu",.24,[-.16,.3,0],{...relax},{height:.35}),
  sit("high_stool","Ngồi ghế cao",.11,[-.08,-.21,0],{elR:-.8},{height:.76}),
  sit("sofa_sink","Ngồi lún trên sofa",-.23,[.22,.1,.08],{shL:[-.14,0,.65],elL:-1},{height:.4,sink:.04,back:true}),
  sit("sideways","Ngồi xoay người",.16,[-.08,.48,0],{lowSpineRot:[.1,.39,0],upChestRot:[.08,.35,.04],shL:[.33,0,.26],elL:-.36}),
  sit("exhausted","Ngồi kiệt sức",.72,[.38,-.09,.14],{...relax,upChestRot:[.32,0,.08]},{},"sad"),
  sit("sleep","Ngủ gật trên ghế",.36,[.47,.1,-.29],{...relax,lowSpineRot:[.21,0,-.09]},{},"blink"),
  sit("alert","Ngồi cảnh giác",.42,[-.28,-.44,0],{upChestRot:[.18,-.16,0]},{edge:true},"panic"),
];
