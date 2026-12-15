const types=new Set(["pass","speak","ear","reach","pull","land"]);
const vector=p=>Array.isArray(p) && p.length===3 && p.every(Number.isFinite);

export function rehearsalErrors(scene) {
  if(scene.rehearsal===undefined) return [];
  if(!Array.isArray(scene.rehearsal)) return ["Expected rehearsal event list"];
  const errors=[];
  for(const [i,e] of scene.rehearsal.entries()) {
    const tag="rehearsal["+i+"] ";
    if(!types.has(e?.kind) || ![e.t0,e.t,e.t1].every(Number.isFinite) ||
       !(e.t0>=0 && e.t0<e.t && e.t<e.t1 && e.t1<=scene.duration)) {
      errors.push(tag+"invalid kind or cue window");
      continue;
    }
    const participants=e.kind==="pass"?[e.from,e.to]:e.kind==="pull"?[e.actor,e.other]:e.kind==="land"?[]:[e.actor];
    if(new Set(participants).size!==participants.length || participants.some(id=>!id || !Object.hasOwn(scene.actors??{},id)))
      errors.push(tag+"invalid participants");
    const items=Array.isArray(scene.items)?scene.items.filter(it=>it?.name===e.prop):[];
    const item=items[0];
    if(e.pressFinger!==undefined && (e.kind!=="pass" || e.mount!=="wrist_l" ||
        item?.id!=="stopwatch" || !["index","thumb"].includes(e.pressFinger))) errors.push(tag+"invalid pressing finger");
    if(!e.prop || items.length!==1 || item.kit || item.at || !Array.isArray(item.attach)) {
      errors.push(tag+"unbound prop");
      continue;
    }
    if(e.kind!=="land" && e.side!=="L") errors.push(tag+"unsupported contact side");
    if(e.kind==="speak" && item.id!=="megaphone" || ["ear","pull"].includes(e.kind) && item.id!=="stopwatch")
      errors.push(tag+"wrong model");
    if(e.kind==="reach" && !vector(e.pos)) errors.push(tag+"invalid target");
    const state=item.attach.findLast(a=>a?.t<=e.t);
    if(e.kind==="pass") {
      const prev=item.attach.findLast(a=>a?.t<e.t);
      if(prev?.actor!==e.from || state?.actor!==e.to || state?.t!==e.t || prev?.hand!==e.side ||
        (e.mount?state?.mount!==e.mount:state?.hand!==e.side)) errors.push(tag+"missing handoff at cue");
    } else if(["land","reach"].includes(e.kind)) {
      if(state?.mode!=="world" || !vector(state.pos)) errors.push(tag+"missing world placement");
    } else if(state?.actor!==e.actor) errors.push(tag+"wrong owner");
  }
  return errors;
}
