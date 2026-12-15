import {checkPaths,frame,handoff} from "./space.mjs";
import {reviewRefs} from "../catalog.mjs";
import {rehearsalErrors} from "./contract.mjs";

const west=-Math.PI/2, east=Math.PI/2;
const idle=(t0,yaw)=>({t0,clip:"idle_alert",yaw,fade:0.28});
const walk=(t0,to,arrive)=>({t0,clip:"walk",to,arrive,fade:0.25});
const item=(s,name)=>s.items.find(i=>i.name===name);
function mark(s,id,pos,yaw,route) {
  const motion=s.actors[id]?.motion;
  if(!motion) throw new Error("Missing rehearsal actor "+id);
  motion.start={...motion.start,pos,yaw};
  if(route) motion.segs=[idle(0,yaw),...route];
}

function speak(s,prop,t0,t1) {
  const motion=s.actors.you.motion;
  // A call through a horn can otherwise trigger the generic telephone gesture.
  if(motion.upper) motion.upper=motion.upper.filter(k=>k.clip!=="phone_to_ear" || k.t0<t0 || k.t0>t1);
  return {kind:"speak",prop,actor:"you",side:"L",t0:t0-0.45,t1:t1+0.45,t:(t0+t1)/2};
}

function gate(s,at) {
  const ray=[-20.84,1.15], nell=[-20.78,1.32];
  const give=at("s1_064"), strap=at("s1_081",0.35);
  mark(s,"you",[-20,1.1],west);
  mark(s,"ray",[-23.1,1.25],east,[
    walk(give-2.9,ray,give-1),idle(give-1,east),
    walk(give+2.1,[-22.9,1.15],give+4),idle(give+4,east)]);
  mark(s,"nell",[-21.3,3.6],2.8,[
    walk(strap-3.15,nell,strap-1.08),idle(strap-1.08,1.84),
    walk(strap+3.4,[-21.3,3.6],strap+5.5),idle(strap+5.5,2.8)]);
  const horn=handoff(s,"horn","ray","you",ray), watch=handoff(s,"timer","nell","you",nell);
  watch.t1=item(s,"timer").screen.start+0.65;
  const talk=item(s,"horn").joints.talk;
  const call=speak(s,"horn",talk[0][0],talk.at(-1)[0]);
  frame(s,horn.t,["ray","you"],[-20.45,1.6,3.48],[-20.4,1.33,1.1],35);
  frame(s,watch.t,["nell","you"],[-20.1,2.15,2.48],[-20.38,1.21,1.16],31);
  frame(s,call.t,["you"],[-21.08,1.66,2.41],[-20.04,1.48,1.1],34);
  return [horn,watch,call];
}

function pool(s) {
  const talk=item(s,"horn").joints.talk;
  const call=speak(s,"horn",talk[0][0],talk.at(-1)[0]);
  frame(s,call.t,["you"],[-25.18,1.7,21.25],[-26.54,1.49,21.67],38);
  return [call];
}

function desk(s,at) {
  const t=at("s5_051"), fall=at("s5_064",0.24);
  const place=[-13.25,59.65], pos=[-13.79,0.986,59.54];
  const turn=[-12.8,58.56];
  mark(s,"you",[-12.8,55.3],0,[walk(t-5.6,turn,t-2.72),walk(t-2.72,place,t-1.65),idle(t-1.65,west),
    walk(fall+0.65,turn,fall+1.7),walk(fall+1.7,[-12.8,56],fall+3.9),idle(fall+3.9,Math.PI)]);
  item(s,"horn").attach[0].pos=pos;
  // Evan's set is separate from Nell's named walkie.
  s.items.push({id:"radio",name:"evan_radio",params:{variant:"walkie",seed:1},attach:[
    {t:0,mode:"stow",actor:"you",mount:"chest"},
    {t:fall,mode:"world",pos:[-14.17,0.93,59.6],rot:[0,0,Math.PI/2],blend:0.38},
  ]});
  frame(s,t,["you","ray"],[-13.86,1.86,61.22],[-13.69,1.23,59.55],37);
  frame(s,fall,["you"],[-13.81,1.84,60.49],[-14,1,59.55],36);
  return [{kind:"reach",actor:"you",side:"L",prop:"horn",pos,t,t0:t-0.85,t1:t+1.2},
    {kind:"land",prop:"evan_radio",t:fall+0.55,t0:fall,t1:fall+1.2}];
}

function stadium(s,at) {
  const ear=at("s7_044"), pull=at("s7_057",0.45);
  mark(s,"cal",[3.66,2.98],east,[walk(pull+1.9,[2.45,1.58],pull+3.6),idle(pull+3.6,-2.4)]);
  frame(s,ear,["cal","you"],[4.08,1.76,1.35],[4.13,1.48,2.97],35);
  frame(s,pull,["cal","you"],[4.03,1.58,1.96],[4.04,1.25,2.99],34);
  return [{kind:"ear",prop:"timer",actor:"you",side:"L",t:ear,t0:at("s7_043",0),t1:ear+1.32},
    {kind:"pull",prop:"timer",actor:"you",other:"cal",side:"L",t:pull,t0:at("s7_056",0.2),t1:at("s7_057",0.92)}];
}

function bridge(s,at) {
  // Keep both actors and the complete drop on the actual 24 m bridge deck.
  const hale=[9.64,-15.27];
  mark(s,"you",[10.48,-15.27],west,[idle(at("s9_093",0),-2.15)]);
  mark(s,"hale",hale,east,[{t0:at("s9_087",0.91),clip:"kneel",yaw:east,fade:0.65}]);
  const pass=handoff(s,"depot_horn","hale","you",hale);
  const call=speak(s,"depot_horn",at("s9_089",0.1),at("s9_092",0.96));
  const states=item(s,"depot_horn").attach, drop=states.at(-2);
  drop.pos=[10.06,0.11,-14.84];
  states.at(-1).pos=[9.42,0.11,-14.61];
  frame(s,pass.t,["hale","you"],[10.08,1.5,-13.13],[10.06,1.29,-15.27],39);
  frame(s,call.t,["you"],[9.57,1.73,-13.92],[10.38,1.49,-15.27],36);
  frame(s,drop.t,["you"],[9.6,0.68,-13.27],[9.91,0.28,-14.83],39);
  return [pass,call,{kind:"land",prop:"depot_horn",t:states.at(-1).t+states.at(-1).blend+0.1,t0:drop.t,t1:drop.t+2.5}];
}

const beats=new Map([[4,gate],[7,pool],[31,desk],[38,stadium],[50,bridge]]);
const detours=new Map([
  [11,[[-33.15,20.69],[-33.15,19.31]]],
  [30,[[-12.79,60.34],[-12.79,57.36]]],
]);

// Preserve the arrival beat. Borrow only idle time and keep the original route
// for review if the current set no longer admits the checked bypass.
function reroute(scene,world,before) {
  const points=detours.get(scene.compiled.scene);
  const blocked=before.find(r=>r.actor==="you" && r.blockers.length);
  if(!points || !blocked) return [];
  const m=scene.actors.you.motion, seg=m.segs[1];
  if(seg?.t0!==blocked.t || seg.clip!=="walk" || m.segs[0].clip!=="idle_alert") return [];
  const path=[blocked.from,...points,blocked.to];
  const lengths=path.slice(1).map(([x,z],i)=>Math.hypot(x-path[i][0],z-path[i][1]));
  const length=lengths.reduce((a,b)=>a+b,0);
  const start=Math.min(seg.t0,seg.arrive-length/1.65);
  if(start<=m.segs[0].t0) return [];
  let t=start;
  const steps=lengths.map((d,i)=>{
    const from=t;
    t=i===lengths.length-1?seg.arrive:t+d/length*(seg.arrive-start);
    return walk(+from.toFixed(3),path[i+1],+t.toFixed(3));
  });
  m.segs.splice(1,1,...steps);
  if(checkPaths(scene,world).some(r=>r.actor==="you" && r.blockers.length)) {
    m.segs.splice(1,steps.length,seg);
    return [];
  }
  return [blocked];
}

export function rehearseScene(scene,world,lines) {
  if(scene.compiled.episode!=="H3-E047" || !world.filmSet || !Array.isArray(scene.compiled.filmProps) || scene.rehearsal)
    throw new Error("Expected a fresh E047 film prop stage");
  reviewRefs(scene);
  const at=(id,f=0.5)=>{
    const line=lines.find(l=>l.id===id);
    if(!line || !(line.b>line.a && line.a>=0 && line.b<=scene.duration+0.001)) throw new Error("Missing rehearsal cue "+id);
    return +(line.a+f*(line.b-line.a)).toFixed(3);
  };
  const plan=beats.get(scene.compiled.scene);
  const events=plan?plan(scene,at):[];
  if(events.length) scene.rehearsal=events;
  const errors=rehearsalErrors(scene);
  if(errors.length) throw new Error(errors.join(", "));
  const routes=checkPaths(scene,world);
  const replaced=reroute(scene,world,routes);
  return {events,routes:replaced.length?checkPaths(scene,world):routes,...(replaced.length?{replaced}:{})};
}
