import { tableEdge } from "../../../channel/h3/engine/table-edge.js";

// Specific cues precede generic sit / lie and keyboard verbs. Preserve all other matching.
export const postureStates=[
  [/\b(?:lies?|lying|resting) (?:flat )?(?:face[- ]down|prone|on (?:his|her|your|their) stomach)\b/,"lie_prone"],
  [/\b(?:lies?|lying|resting) (?:flat )?(?:face[- ]up|supine|on (?:his|her|your|their) back)\b/,"lie_supine"],
  [/\b(?:lies?|lying|resting) on (?:his|her|your|their) left side\b/,"lie_left"],
  [/\b(?:lies?|lying|resting) on (?:his|her|your|their) right side\b/,"lie_right"],
  [/\b(?:sits?|sitting|seated) cross[- ]legged\b/,"ground_cross"],
  [/\b(?:sits?|sitting|seated) (?:on )?(?:a |the )?(?:sofa|couch)\b/,"sit_sofa_sink"],
  [/\b(?:sits?|sitting|seated) (?:on )?(?:a |the )?(?:high |bar )stool\b/,"sit_high_stool"],
  [/\b(?:sits?|sitting|seated) (?:on )?(?:a |the )?curb\b/,"ground_curb"],
  [/\b(?:dozes?|dozing|asleep) (?:off )?at (?:a |the )?desk\b/,"desk_nap"],
  [/\b(?:types?|typing) at (?:a |the )?desk\b/,"desk_type"],
].map(([re,full])=>({re,full,posture:true}));
export const postureVerbs=[
  ...postureStates,
  {re:/\brolls? (?:over )?onto (?:his|her|your|their) (left|right) side\b/,full:"roll_left",posture:true},
  {re:/\b(?:sits? up|rises?) (?:in|from) bed\b/,full:"bed_rise",posture:true},
  {re:/\b(?:lies?|lying) down (?:in|on) (?:the |a )?bed\b/,full:"bed_recline",posture:true},
  {re:/\b(?:leans?|leaning) back (?:in|on) (?:a |the |his |her |your )?chair\b/,full:"sit_lean_back",posture:true},
];

// Same local sit/lie points as City Kit furniture and the venue component catalog.
const points={chair:[.515,.02],office_chair:[.54,.02],sofa:[.42,.11],bed:[.44,.05]};
function furniture(p) {
  const kind=p.type==="kit_item" && p.item==="furniture"?p.params?.variant:p.type;
  if (!p.pos || ["broken","toppled"].includes(p.params?.state)) return null;
  const [x,y,z]=p.pos,yaw=p.rotY??p.yaw??(kind==="holding_bench"?Math.PI:0);
  if (["desk","table"].includes(kind) && p.size) return {kind:"table",at:p.pos,yaw,size:p.size};
  let local=p.type==="chair" ? [p.seatH??.42,0] : kind==="holding_bench" ? [p.seatH??.5,0] : points[kind];
  if(!local) return null;
  const [h,d]=local.map(n=>n*(p.scale??1));
  return {kind,at:[x+Math.sin(yaw)*d,y+h,z+Math.cos(yaw)*d],floor:y,yaw,size:p.size};
}
function nearest(items,from,predicate) {
  const dist=p=>Math.hypot(p.at[0]-from[0],p.at[2]-from[1]);
  return items.filter(p=>predicate(p)&&dist(p)<1.35).sort((a,b)=>dist(a)-dist(b))[0];
}

export function postureSegment(clip,text,from,world,previous=null) {
  if (clip==="roll_left") {
    const side=/right side/.test(text)?"right":"left";
    const prone=/^(lie_prone|left_to_prone|right_to_prone)/.test(previous?.clip);
    clip=(prone?"prone_to_":"roll_")+side;
    if(previous?.support?.kind==="bed")
      return {clip,support:previous.support,yaw:previous.yaw};
  }
  const bed=/^bed_/.test(clip)||(/^(lie_|roll_|prone_to_)/.test(clip)&&/\b(?:bed|mattress)\b/.test(text));
  if (!bed && !/^(sit_|desk_|ground_curb)/.test(clip)) return {clip};
  const items=(world.prefabs??[]).map(furniture).filter(Boolean);
  const seat=nearest(items,from,p=>bed?p.kind==="bed":clip==="sit_sofa_sink"?p.kind==="sofa":
    clip==="ground_curb"?p.kind==="holding_bench" && p.at[1]-p.floor<.26:
    ["chair","office_chair","holding_bench","sofa"].includes(p.kind));
  if (!seat || (clip==="sit_high_stool" && seat.at[1]-seat.floor<.59))
    return {error:clip+" requires a matching nearby support"};
  const {at,floor,yaw,size}=seat;
  const support={kind:bed?"bed":"seat",at,floor,...(size?{width:size[0],depth:size[2]}:{})};
  if (clip.startsWith("desk_")) {
    const table=nearest(items,[at[0],at[2]],p=>p.kind==="table");
    if(!table) return {error:clip+" requires a table"};
    const edge=tableEdge(at,yaw,table.at,table.yaw,table.size);
    const height=table.at[1]+table.size[1]-floor;
    if(edge==null || edge<.08 || edge>.55 || height+floor-at[1]<.22)
      return {error:"Desk out of reach or too low for "+clip};
    support.table={height,edge};
  }
  return {clip,support,yaw};
}
