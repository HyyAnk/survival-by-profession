import { REACH, LIFT, RELEASE } from "./hat-cue.js";

const needsFingers=scene=>scene.filmActing?.hands==="grouped" || !!scene.filmActing?.hold?.fingers;

function validClasp(c) {
  if(c.kind!=="hold" || !/^hand[LR]$/.test(c.limb) || !c.by || !c.on || c.by===c.on ||
    c.keepHand || c.frame || c.release!=null || c.weight!=null && c.weight!==1 ||
    c.offset!=null && (!Array.isArray(c.offset) || c.offset.length!==3 || c.offset.some(x=>x!==0))) return false;
  const other=c.limb==="handL"?"R":"L";
  if(c.clasp==="shoulder") return c.point==="shoulder"+other && c.hand==="open";
  return ["wrist","interlace"].includes(c.clasp) && c.point==="hand"+other && c.hand==="grip";
}

// The compiler and the player must accept the same archived and review stages.
export function handModelError(scene) {
  if(scene.handModel!==undefined && !["grouped","classic"].includes(scene.handModel))
    return "Unknown hand model in scene.handModel";
  if(scene.filmActing?.hands!==undefined && scene.filmActing.hands!=="grouped")
    return "Unknown human hand model in filmActing.hands";
  if(scene.handModel==="classic" && needsFingers(scene)) return "Finger contact requires grouped hands";
  if(Array.isArray(scene.contacts)) for(const [i,c] of scene.contacts.entries()) {
    if(c?.clasp===undefined) continue;
    if(scene.handModel!=="grouped" && !needsFingers(scene)) return "Directed clasp requires grouped hands";
    if(!validClasp(c)) return "Invalid hand pairing or clasp at contacts["+i+"]";
  }
  return null;
}

export function usesHumanHands(scene) {
  const problem=handModelError(scene);
  if(problem) throw Error(problem);
  return needsFingers(scene) || scene.handModel==="grouped";
}

const active=(e,t)=>t>=e.t0 && t<e.t1;
const both=3;
const bit=side=>side==="L"?1:2;

// All procedural hand layers use the same ownership timeline. Item transforms
// are evaluated later, so reading entry.active here would use the previous seek.
export function handSchedule({scene,figures,turns,sceneItems,wave7Items,itemsApi}) {
  const entries=[...(sceneItems?.entries??[]),...(wave7Items?.entries??[])];
  const reserved=new Map();
  const mark=(id,side)=>reserved.set(id,(reserved.get(id)??0)|(side?bit(side):both));
  function itemHands(id,hand,state,spec,item,t) {
    const two=state.twoHand??spec.twoHand;
    // Automatic support only claims a wrist if the item solver can attach it.
    const grip=state.supportGrip??spec.supportGrip??(hand==="R"?"grip_l":"grip_r");
    const paired=two!=null?itemsApi.evalKeys(two,t,0)>.001
      :state.stance!=="carry" && itemsApi.isAutoTwoHandItem(item,!!state.aim) &&
        (spec.id==="crate" || !!item?.anchor?.(grip));
    mark(id,paired?null:hand);
  }
  function reserveItem({states,spec,item},t) {
    if(t<(spec.showAt??0) || t>=(spec.hideAt??Infinity)) return;
    const i=states.findLastIndex(s=>s.t<=t);
    if(i<0) return;
    const current=states[i];
    const reserve=s=>{
      if(!s?.actor) return;
      if(s.mode==="wrists") mark(s.actor,s.rail?s.hand??"R":null);
      else if(!s.mode || s.mode==="hand") itemHands(s.actor,s.hand??"R",s,spec,item,t);
    };
    reserve(current);
    if(t<current.t+current.blend) reserve(states[i-1]);
  }
  function sample(t) {
    reserved.clear();
    for (const h of scene.hatMotions ?? []) {
      if (!h.resting && h.mode === "remove" && t >= h.at-REACH && t < h.at+LIFT+RELEASE) mark(h.actor,h.side);
    }
    for(const [id,fig] of figures) {
      if(!fig.root.visible || fig.isZombie || turns?.isDead(id,t)) {mark(id);continue;}
      for(const h of fig.heldItems??[]) if(h.visible) {
        const {hand,opts={},item}=h.userData;
        itemHands(id,hand??"R",opts,opts,item,t);
      }
      if(fig.shieldGroup?.visible) mark(id,"L");
      if(fig.melee || fig.pistolGroup?.visible && fig.pistolGroup.parent===fig.handR) mark(id,"R");
    }
    for(const e of entries) reserveItem(e,t);
    for(const w of wave7Items?.grip2Windows??[]) if(active(w,t)) mark(w.actor,w.hand);
    for(const ik of scene.ik??[]) if(active(ik,t)) mark(ik.actor,ik.side);
    for(const e of scene.rehearsal??[]) if(active(e,t)) {
      if(e.kind==="pass") {mark(e.from,e.side);mark(e.to,e.side);}
      else if(e.actor) mark(e.actor,e.side);
      if(e.kind==="pull") mark(e.other,"R");
    }
  }
  return {sample,busy:(id,side)=>!!(reserved.get(id)&bit(side))};
}

// Compile once per stage. The order allows a deliberate support or contact
// to take over from the free-hand movement without sampling another frame.
export async function handPerformance(context) {
  const {scene,figures,motionTracks,castById}=context;
  const {sample,busy}=handSchedule(context);
  const [{gestureHands},{seatedHands},{traversalHands},{partnerHands},
    {handAudit},{boardHands},{wristComfort},{handTasks},{handChecks}]=await Promise.all([
    import("./gesture-hands.js"), import("./seated-hands.js"),
    import("./traversal-hands.js"), import("./partner-hands.js"),
    import("./hand-audit.js"), import("./board-hands.js"), import("./wrist-comfort.js"),
    import("./hand-tasks.js"), import("./hand-checks.js"),
  ]);
  const gesture=gestureHands(scene,figures,motionTracks,busy,castById);
  const seated=seatedHands(scene,figures,motionTracks,busy);
  const traversal=traversalHands(scene,figures,motionTracks,busy);
  const partner=partnerHands(scene,figures,motionTracks,busy,castById);
  const board=boardHands(context,busy);
  const tasks=handTasks(context,busy);
  const relax=wristComfort(context,busy);
  function pose(t) {
    sample(t);
    gesture(t);
    seated(t);
    traversal(t);
    partner(t);
  }
  function finish(t) {
    board(t);
    relax(t);
  }
  return Object.assign(pose,{finish,present:tasks,audit:handAudit(context,handChecks(context))});
}
