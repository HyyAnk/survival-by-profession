// Body-weight shifts in local rig coordinates. Legs counter-rotate as the pelvis
// lifts. The L forearm crosses the chest while the R hand finds the floor.
const brace = (u, tilt, roll, curl, chin, reach, left, right) => ({
  u, pose: {
    pelvisRot: [tilt,roll*.37,roll*.21],
    lowSpineRot: [curl*.44,roll*.32,roll*.6],
    upChestRot: [curl*.56,roll*.68,roll*.4],
    headRot: [chin,-roll*.53,-roll*.51],
    shL: [-.46-.56*reach,.14,.35], elL:-1.25+reach*.79,
    shR: [.24+reach*.38,-.12,-.58+roll*.35], elR:-1.14+reach*.81,
    wristR: [.36,0,.09],
    hipL:[-left-1.55-tilt,.08,.23], kneeL:left*1.45, ankleL:-.25,
    hipR:[-right-1.55-tilt,-.1,-.26], kneeR:right*1.48, ankleR:-.17,
  },
});
const recoil = (u, bend, turn, head, arm) => ({u, pose:{
  lowSpineRot:[bend*.42,turn*.35,turn*.27], upChestRot:[bend*.58,turn*.65,turn*.48],
  headRot:[head,-turn*.58,turn*-.47], shL:[-arm,.03,arm*.34], shR:[arm*.6,0,-arm*.25],
  elL:-arm*.46,elR:-arm*.25,
}});
export const RECOVERY_CLIPS = [
  {
    name:"brace_resist", label:"Ghì vai rồi nhích người ra", kind:"additive", mask:"torso", loop:false, dur:1,
    keys:[recoil(0,0,0,0,0),recoil(.24,-.12,.055,.025,0),recoil(.5,-.22,.13,.08,0),
      recoil(.77,-.145,.07,.04,0),recoil(1,0,0,0,0)],
  },
  {
    name:"floor_brace_rise", label:"Chống tay, hụt sức rồi gượng dậy", kind:"oneshot",
    dur:4.38, contacts:{L:[],R:[]}, hands:"flat", expr:"exhausted",
    base:{pelvisPos:[0,.12,0],groundK:1,shadowScale:1.5},
    keys:[
      brace(0,-1.52,.02,.15,.41,.03,1.02,.95),
      brace(.105,-1.49,.18,.25,.5,.24,1.21,.74),
      brace(.21,-1.21,.39,.47,.39,.53,1.14,.57),
      brace(.28,-1.12,.42,.46,.27,.62,1.08,.52),
      brace(.39,-1.45,.19,.23,.38,.22,.91,.45),
      brace(.44,-1.49,.16,.17,.18,.16,.88,.46),
      brace(.495,-1.46,.24,.28,.39,.3,1.13,.48),
      brace(.61,-1.02,.37,.46,.37,.74,1.17,.56),
      brace(.73,-.71,.27,.44,.15,.91,1.03,.38),
      brace(.8,-.74,.21,.31,.09,.86,1.04,.42),
      brace(.9,-.79,.16,.39,.17,.78,.92,.45),
      brace(1,-.88,.22,.41,.21,.72,.99,.5),
    ],
  },
  {
    name:"decelerate", label:"Vai chững lại, đầu theo sau", kind:"additive", mask:"upper", loop:false, dur:1,
    keys:[recoil(0,0,0,0,0),recoil(.19,.13,.09,-.02,.16),recoil(.34,.11,.16,.15,.21),
      recoil(.59,-.052,-.06,.08,-.07),recoil(.78,-.016,-.03,-.075,.03),recoil(1,0,0,0,0)],
  },
  {
    name:"winded", label:"Gồng vai rồi thở hắt", kind:"additive", mask:"torso", loop:false, dur:1,
    keys:[recoil(0,0,0,0,0),recoil(.17,-.09,-.04,.04,0),recoil(.32,-.078,-.06,-.08,0),
      recoil(.55,.18,.16,.23,0),recoil(.74,.15,.13,.17,0),recoil(1,0,0,0,0)],
  },
];
