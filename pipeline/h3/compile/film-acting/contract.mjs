import { handModelError } from "../../../../channel/h3/engine/hand-performance.js";

// Keep the pre-contact rehearsal as a reproducible comparison. Archived
// scenes are read as written and never pass through this compiler default.
export function stageHandModel({rehearse, fingerContact}) {
  return rehearse && !fingerContact ? {} : {handModel:"grouped"};
}

const roles = new Set(["speak","hear","offer","receive","strain","brace","attend","project","listen","lower","settle"]);
const known = (scene,id) => typeof id==="string" && Object.hasOwn(scene.actors??{},id) && scene.actors[id]?.motion;

export function actingErrors(scene) {
  const problem=handModelError(scene);
  const plan=scene.filmActing, errors=problem?[problem]:[];
  if(plan===undefined) return errors;
  if(!Array.isArray(plan?.cues) || plan.version!==1) return [...errors,"Invalid film acting plan"];
  const ends=new Map();
  for(const [i,c] of plan.cues.entries()) {
    const tag="cue "+i+" ";
    if(!roles.has(c?.role) || !known(scene,c.actor) || c.other!=null && (!known(scene,c.other) || c.actor===c.other))
      errors.push(tag+"invalid role or participants");
    else if(![c.t0,c.t1].every(Number.isFinite) || c.t0<(ends.get(c.actor)??0) || c.t1<=c.t0 || c.t1>scene.duration)
      errors.push(tag+"invalid or overlapping window");
    else {
      ends.set(c.actor,c.t1);
      if(["offer","receive","strain","brace"].includes(c.role) && !known(scene,c.other))
        errors.push(tag+"missing partner");
      if(["speak","hear"].includes(c.role)) {
        const [actor,to]=c.role==="speak"?[c.actor,c.other]:[c.other,c.actor];
        if(!known(scene,c.other) || !c.line || !Array.isArray(scene.speech) ||
           !scene.speech.some(l=>l?.line===c.line && l.actor===actor && l.to===to && l.t1>c.t0 && l.t0<c.t1))
          errors.push(tag+"missing dialogue");
      }
    }
  }
  const h=plan.hold;
  if(h!==undefined) {
    const timer=Array.isArray(scene.items) && scene.items.find(i=>i?.name===h?.prop);
    const states=Array.isArray(timer?.attach)?timer.attach:[];
    const owner=states.findLast(a=>a?.t<=h?.t0);
    if(!h || !known(scene,h.actor) || !known(scene,h.other) || h.actor===h.other ||
      ![h.t0,h.press,h.release,h.t1].every(Number.isFinite) ||
      !(0<=h.t0 && h.t0<h.press && h.press<h.release && h.release<h.t1 && h.t1<=scene.duration) ||
      timer?.id!=="stopwatch" || timer.screen?.stop!==h.press ||
      owner?.actor!==h.actor || owner?.mount!=="wrist_l" ||
      states.some(a=>a?.t>h.t0 && a.t<h.t1 && (a.actor!==h.actor || a.mount!=="wrist_l")))
      errors.push("Invalid seated watch contact");
    if(h?.fingers!==undefined) {
      const {lift,hook}=h.fingers??{};
      if(!["index","thumb",undefined].includes(h.fingers?.pressFinger)) errors.push("Invalid pressing finger");
      const keys=timer?.joints?.start;
      if(![lift,hook].every(Number.isFinite) || !(h.t0+1<h.press && h.press<lift && lift+.7<hook && hook<h.release && h.release+1<h.t1) ||
        !Array.isArray(keys) || keys[1]?.[0]!==h.press || keys[1]?.[1]!==.003 || keys[2]?.[0]!==lift ||
        keys[3]?.[0]!==lift+.24 || keys[3]?.[1]!==0 || owner?.mountAnchor!=="wrist" || owner.mode!=="stow")
        errors.push("Invalid finger contact timing or watch binding");
    }
  }
  return errors;
}
