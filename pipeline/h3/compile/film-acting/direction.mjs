import { checkPaths } from "../../film-props/rehearsal/space.mjs";
import { landing } from "./ending.mjs";
import { actingErrors } from "./contract.mjs";

const round=n=>+n.toFixed(3);
const overlap=(a,b)=>a.t0<b.t1 && b.t0<a.t1;
const remote=/radio|amplif|phone|over (the )?pa\b|loudspeaker|megaphone|intercom|broadcast|off.?screen/i;
const still=/^(idle(_.*)?|stand|sit_chair)$/;

function mark(actor,window) {
  const m=actor?.motion;
  if(!m?.segs?.length || m.freeze || m.actions?.length || window.t0<(actor.showAt??0) || window.t1>(actor.hideAt??Infinity)) return;
  let pos=m.start?.pos;
  for(const [i,k] of m.segs.entries()) {
    if(k.t0>window.t1) break;
    if((m.segs[i+1]?.t0??Infinity)>window.t0 && !still.test(k.clip)) return;
    if(k.to) pos=k.to;
  }
  if(m.upper?.some((k,i)=>k.clip && k.clip!=="talk" && k.t0<window.t1 && (m.upper[i+1]?.t0??Infinity)>window.t0)) return;
  if(m.add?.some(k=>overlap(k,window))) return;
  return Array.isArray(pos)?pos:undefined;
}

function contact(e,add) {
  const cue=(actor,role,other,offset=0)=>add({actor,role,other,t0:e.t0+offset,t1:e.t1});
  if(e.kind==="pass") {
    cue(e.from,"offer",e.to,-.26);
    cue(e.to,"receive",e.from,-.07);
  } else if(e.kind==="pull") {
    cue(e.other,"strain",e.actor,-.16);
    cue(e.actor,"brace",e.other,.14);
  } else if(e.actor) cue(e.actor,({ear:"listen",reach:"attend",speak:"project"})[e.kind]);
}

export function directFilmActing(scene,world,lines,living,rehearsal,options={}) {
  if(scene.filmActing!==undefined) throw Error("Expected an undirected scene");
  const cues=[], eligible=new Set(living), skipped=[];
  const add=raw=>{
    const {actor,role,other}=raw;
    const c={...raw,t0:round(Math.max(0,raw.t0)),t1:round(Math.min(scene.duration,raw.t1))};
    if(!role || !eligible.has(actor) || other && !eligible.has(other) || c.t1-c.t0<.4 ||
        scene.actors[actor]?.motion?.freeze || cues.some(k=>k.actor===actor && overlap(k,c))) return false;
    cues.push(c);
    return true;
  };
  const ending=scene.compiled.episode==="H3-E047" && scene.compiled.scene===52;
  const hold=ending?landing(scene,world,lines,options):undefined;
  if(hold) {
    rehearsal.routes=checkPaths(scene,world);
    for(const [actor,delay] of [["you",.27],["nell",0]]) {
      add({actor,role:"lower",t0:hold.t0-.35+delay,t1:hold.press+1.49});
      add({actor,role:"settle",t0:hold.release-.94+delay,t1:hold.t1+1});
    }
  }
  for(const e of scene.rehearsal??[]) contact(e,add);
  for(const line of scene.speech??[]) {
    const {actor,to,t0,t1}=line;
    const window={t0:Math.max(0,t0-.23),t1:Math.min(scene.duration,t1+.44)};
    const a=mark(scene.actors[actor],window), b=mark(scene.actors[to],window);
    if(!eligible.has(actor) || !eligible.has(to) || actor===to || line.acting===false || line.turn===false || line.listen===false ||
      remote.test(line.manner) || !a || !b || !(Math.hypot(a[0]-b[0],a[1]-b[1])<=3.6)) {
      skipped.push(line.line);
      continue;
    }
    const quiet=!!(hold && t0>hold.t0) || /quiet|soft|whisper|under.*breath/i.test(line.manner);
    const base={line:line.line,quiet};
    const speaking=add({...base,actor,other:to,role:"speak",t0:window.t0,t1:t1+.18});
    const hearing=add({...base,actor:to,other:actor,role:"hear",t0:t0+(quiet?.3:.16),t1:window.t1});
    if(!speaking && !hearing) skipped.push(line.line);
  }
  cues.sort((a,b)=>a.t0-b.t0);
  for(const c of cues) {
    const a=scene.actors[c.actor];
    const down=["lower","settle","attend","receive","offer","strain","brace"].includes(c.role);
    const seated=hold && c.t0>=hold.t0-.4 && c.t0<hold.t1;
    const x=seated?(c.actor===hold.actor?.56:-.56):0;
    const glance={t0:c.t0,t1:round(Math.min(c.t0+.67,c.t1)),x,y:down?.86:c.quiet?.38:0};
    if(!a.eyes?.some(k=>overlap(k,glance))) (a.eyes??=[]).push(glance);
    a.eyes.sort((x,y)=>x.t0-y.t0);
  }
  if(cues.length || hold || options.fingerContact) scene.filmActing={version:1,cues,...(hold?{hold}:{}),
    ...(options.fingerContact?{hands:"grouped"}:{})};
  const errors=actingErrors(scene);
  if(errors.length) throw Error(errors.join(", "));
  return {cues:cues.length,lines:new Set(cues.map(c=>c.line).filter(Boolean)).size,skipped,hold};
}
