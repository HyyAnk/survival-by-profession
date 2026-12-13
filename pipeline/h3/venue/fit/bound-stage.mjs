import {loadVisit} from "./bindings.mjs";

// Film the measured positions. Rehearsal routes remain evidence, never inferred character animation.
function figures(subjects=[]) {
  const cast={actors:{}}, actors={};
  for (const [i,[x,y,z]] of subjects.entries()) {
    const id=i?"observer_"+i:"you";
    const other=subjects[1-i];
    const yaw=other?Math.atan2(other[0]-x,other[2]-z):0;
    cast.actors[id]={height:1.83/1.834,shirt:i?"#3b5f8a":"#b56139",trousers:"#293342",shoes:"#312820"};
    actors[id]={motion:{start:{pos:[x,z],y,yaw},segs:[{t0:0,clip:"idle_alert"}]}};
  }
  return {cast,actors};
}

function buildCamera({poses,seconds},duration) {
  const steps=Math.max(1,poses.length-1);
  const first=poses[0].t??0;
  const interval=(poses.at(-1).t??seconds??0)-first;
  const time=i=>interval>0?(poses[i].t-first)/interval*duration:i/steps*duration;
  const shots=Array.from({length:steps},(_,i)=>{
    const a=poses[i],b=poses[i+1]??a;
    const t0=time(i),t1=time(i+1);
    if (!(t1>t0)) throw new Error("Invalid bound camera times");
    return {t0,t1,ease:"linear",pos0:a.pos,pos1:b.pos,look0:a.look,look1:b.look,fov:a.fov};
  });
  return {fov:poses[0].fov,shots};
}

export function boundStage(directory,episode,sceneNumber,{camera,seconds}={}) {
  const {visit,blockout}=loadVisit(directory,episode,sceneNumber);
  const {proof,checks,exhibit,...binding}=visit;
  const take=proof.cameras.find(c=>c.poses?.length && (!camera || c.kind===camera));
  if (!take) throw new Error("Missing measured camera "+(camera??""));
  if (Math.abs(take.aspect-16/9)>1e-8) throw new Error("Rehearse the H3 stage at 16:9");
  if (take.seconds!=null && seconds!=null && seconds!==take.seconds) throw new Error("Cannot retime a measured track");
  const duration=seconds??take.seconds??(take.kind==="orbit"?12:4);
  if (!Number.isFinite(duration) || duration<=0) throw new TypeError("Invalid preview duration");
  const {cast,actors}=figures(take.mode==="first-person"?[]:take.subjects);
  const world={name:binding.site,venueId:binding.venueId,activeRoom:binding.roomId,rooms:blockout.rooms,
    prefabs:blockout.prefabs,textures:{},background:"#cfe2ec",lights:[
      {type:"hemisphere",sky:"#f1f2ee",ground:"#68747f",intensity:1.55},
      {type:"directional",pos:[6,10,8],target:[0,0,0],color:"#fff2d6",intensity:.85},
    ]};
  const scene={title:binding.site+" "+binding.roomId,duration,actors,camera:buildCamera(take,duration),
    venueBinding:binding,audio:{},silent:true};
  return {world,cast,scene,binding,proof};
}
