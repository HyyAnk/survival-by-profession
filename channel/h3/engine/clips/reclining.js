// Roll about the body's long axis. The head always points towards -Z,
// including when the actor turns onto the other shoulder.
const half = Math.PI / 2;
const back = {
  pelvisPos:[0,.19,0], pelvisRot:[-half,0,0],groundK:1,shadowScale:1.75,
  lowSpineRot:[.018,0,0],upChestRot:[.04,0,0],headRot:[.06,.04,0],
  hipL:[-.035,0,.09],hipR:[-.035,0,-.09],kneeL:.08,kneeR:.08,ankleL:.65,ankleR:.65,
  shL:[-.07,0,.23],shR:[-.07,0,-.23],elL:-.18,elR:-.18,
};
const side = {
  ...back,pelvisRot:[-half,half,0],lowSpineRot:[.1,0,.1],upChestRot:[.06,0,.11],
  headRot:[.09,.08,.05],hipL:[-.55,0,0],hipR:[-.78,0,-.13],kneeL:.81,kneeR:1.05,
  shL:[-1.36,0,-.16],elL:-1.55,shR:[-.62,0,-.16],elR:-1.13,
};
const prone = {
  ...back,pelvisRot:[-half,Math.PI,0],lowSpineRot:[-.07,0,0],upChestRot:[-.16,0,0],
  headRot:[-.06,1.16,0],hipL:[0,0,.13],hipR:[0,0,-.13],ankleL:1.1,ankleR:1.1,
  shL:[-2.45,0,.66],shR:[-2.45,0,-.66],elL:-.95,elR:-.95,
};
function mirror(p) {
  const r={...p,pelvisRot:[-half,-half,0]};
  for(const k of ["lowSpineRot","upChestRot","headRot"]) r[k]=[p[k][0],-p[k][1],-p[k][2]];
  for(const [a,b] of [["L","R"],["R","L"]]) {
    for(const k of ["hip","sh"]) {
      const [x,y,z]=p[k+a];
      r[k+b]=[x,-y,-z];
    }
    for(const k of ["knee","ankle","el"]) r[k+b]=p[k+a];
  }
  return r;
}
function rest(name,label,pose,patch={},expr="calm",dur=6) {
  const base={...pose,...patch};
  const [x,y,z]=base.upChestRot;
  const [a,b,c]=base.headRot;
  const breath = expr==="panic" ? .058 : .018;
  return {name:"lie_"+name,label,kind:"pose",base,expr,dur,hands:"open",support:{kind:"ground"},
    contacts:{L:[],R:[]},keys:[
      {u:0,pose:{upChestRot:[x,y,z],headRot:[a,b,c]}},
      {u:.43,pose:{upChestRot:[x-breath,y,z],headRot:[a-.017,b+.037,c]}},
      {u:.83,pose:{upChestRot:[x+.003,y,z],headRot:[a,b-.021,c]}}]};
}
const raised={lowSpineRot:[-.24,0,0],upChestRot:[-.33,0,0],headRot:[-.55,0,0],
  shL:[-1.38,0,.28],shR:[-1.38,0,-.28],elL:-1.34,elR:-1.34};
export const RECLINING = [
  rest("supine","Nằm ngửa duỗi thẳng",back),
  rest("knee_up","Nằm ngửa co gối",back,{hipL:[-1.08,0,.12],kneeL:2.03,ankleL:-.29}),
  rest("hands_behind","Nằm kê tay sau gáy",back,{shL:[-2.58,0,1.1],shR:[-2.58,0,-1.1],elL:-1.83,elR:-1.83}),
  rest("belly_hands","Nằm đặt tay trên bụng",back,{shL:[.28,-1.08,.42],shR:[.38,1.08,-.36],elL:-1.73,elR:-1.95}),
  rest("spread","Nằm dang tay",back,{shL:[0,0,1.39],shR:[0,0,-1.49],hipR:[-.04,0,-.29]}),
  rest("pant","Nằm thở dốc",back,{headRot:[-.16,-.47,0],shL:[-.26,0,.58]},"panic",1.66),
  rest("shade","Nằm che mắt",back,{shR:[-1.87,1.12,-.64],elR:-1.93}),
  rest("spent","Nằm kiệt sức",back,{headRot:[.12,.8,0],hipL:[-.45,.16,.34],kneeL:.81,shR:[-.3,0,-1.14]},"sad"),
  rest("left","Nằm nghiêng trái",side),
  rest("right","Nằm nghiêng phải",mirror(side)),
  rest("curled","Nằm co người",side,{hipL:[-1.37,0,0],hipR:[-1.49,0,-.16],kneeL:2,kneeR:2.16,lowSpineRot:[.31,0,.12]}),
  rest("pillow_arm","Nằm nghiêng kê tay",side,{shL:[-2.55,0,-.22],elL:-1.15,headRot:[.14,.12,-.14]}),
  rest("hug_pillow","Nằm nghiêng ôm gối",side,{shR:[-1.1,.22,-.26],elR:-1.63,hipR:[-1.28,0,-.27]}),
  rest("side_prop","Nằm nghiêng chống tay",side,{lowSpineRot:[.09,0,.38],upChestRot:[.1,0,.32],shL:[-.39,0,.98],elL:-1.46}),
  rest("side_straight","Nằm nghiêng duỗi chân",side,{hipL:[0,0,0],hipR:[-.14,0,-.1],kneeL:.06,kneeR:.18}),
  rest("cold","Nằm nghiêng thu mình",mirror({...side,hipR:[-1.27,0,-.12],kneeR:2,shR:[-.72,.36,-.17],elR:-2.18}),{},"sad",2.7),
  rest("prone","Nằm sấp quay đầu",prone),
  rest("prone_hands","Nằm sấp kê hai tay",prone,{shL:[-2.81,0,.37],shR:[-2.76,0,-.48],elL:-1.64,elR:-1.67}),
  rest("prone_elbows","Nằm sấp chống khuỷu",prone,raised),
  rest("prone_look","Nằm sấp ngẩng nhìn",prone,{...raised,headRot:[-.76,.52,0],upChestRot:[-.47,0,0]}),
  rest("prone_knee","Nằm sấp co chân",prone,{hipR:[-.42,.75,-.8],kneeR:1.2,headRot:[.06,-1.15,0]}),
  rest("prone_low","Nằm sát đất",prone,{shL:[.06,0,.17],shR:[.09,0,-.22],elL:-.09,elR:-.15}),
  rest("prone_rest","Nghỉ sau khi trườn",prone,{shL:[-2.92,0,.27],elL:-.41,shR:[-1.26,0,-.86],headRot:[-.24,-.71,0]},"sad",3),
  rest("prone_push","Chống tay nâng thân",prone,{...raised,lowSpineRot:[-.68,0,0],upChestRot:[-.48,0,0],shL:[-.63,0,.18],shR:[-.63,0,-.18],elL:-.42,elR:-.42}),
];
