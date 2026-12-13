import {PerspectiveCamera,Vector3} from "../../../../channel/h3/vendor/three.module.js";
import {blocked,distance,eye,intersect,mix,point,standing} from "./rehearsal-space.mjs";

const raise=([x,y,z],h)=>[x,y+h,z];
const actor=p=>[p,raise(p,1.83),...[-.27,.27].map(dx=>[p[0]+dx,p[1]+1.4,p[2]])];
const corners=({p,s})=>Array.from({length:8},(_,k)=>p.map((x,i)=>x+((k>>i)&1?.5:-.5)*s[i]));

function fits({pos,look,fov},subjects,aspect) {
  const camera=new PerspectiveCamera(fov,aspect,.05,1000);
  camera.position.set(...pos);
  camera.lookAt(...look);
  camera.updateMatrixWorld();
  return subjects.every(p=>{
    const {x,y,z}=new Vector3(...p).project(camera);
    return Math.abs(x)<=.98 && Math.abs(y)<=.98 && z>=-1 && z<=1;
  });
}

export function sightline(block,boxes,{from,to},glass) {
  const a=block.views?.[from],b=block.views?.[to];
  if (!point(a)||!point(b)||from===to) return {issue:"missing observer positions"};
  const subjects=[a,b];
  for (const [p,q] of [[a,b],[b,a]]) {
    const hit=standing(boxes,p) || blocked(boxes,eye(p),eye(q))?.id;
    if (hit) return {issue:"blocked sightline "+hit,subjects};
  }
  const panes=boxes.filter(bx=>bx.kind==="glass" && bx.transparent && intersect(bx,eye(a),eye(b))).map(bx=>bx.id);
  if (glass && !panes.length) return {issue:"missing intervening glass",subjects};
  return {from,to,subjects,panes,bidirectional:true};
}

function exhibit({display},boxes,orbit,lens) {
  const model=boxes.find(b=>b.id===display?.id && b.kind==="display");
  if (!model || !Number.isFinite(display.orbitRadius) || display.orbitRadius<=0)
    return {issue:"missing display or orbit radius"};
  const [x,y,z]=model.p, r=display.orbitRadius;
  const poses=[], count=orbit?Math.max(72,Math.ceil(2*Math.PI*r/.3)):1;
  if (count>10000) throw new TypeError("Orbit exceeds blockout limit");
  const targets=corners(model);
  for (let i=0;i<=(orbit?count:0);i++) {
    const angle=2*Math.PI*i/count;
    const pos=[x+Math.sin(angle)*r,y,z-Math.cos(angle)*r];
    const pose={pos,look:model.p,fov:lens.fov};
    if (!fits(pose,targets,lens.aspect)) return {issue:"clipped display",pose};
    const prev=poses.at(-1)?.pos??pos;
    const obstruction=boxes.find(b=>intersect(b,prev,pos,.1)) ||
      [...targets,model.p].map(p=>blocked(boxes,pos,mix(pos,p,.99999),model.id)).find(Boolean);
    if (obstruction) return {issue:"obstructed display "+obstruction.id,pose};
    poses.push(pose);
  }
  return {poses};
}

function actors(block,boxes,subjects,kind,lens) {
  const centre=subjects[0].map((_,i)=>subjects.reduce((v,p)=>v+p[i],0)/subjects.length);
  const look=raise(centre,.915);
  const samples=subjects.flatMap(actor);
  const probes=subjects.flatMap(p=>[eye(p),raise(p,1.3)]);
  const {box:[a,b]}=Object.values(block.rooms).find(r=>r.box[0][1]===subjects[0][1])??{};
  if (!a) return {issue:"missing camera volume"};
  for (const fy of kind==="high"? [0.83,.72]:[.44,.65,.28]) {
    for (const fx of [.5,.25,.75,.08,.92]) for (const fz of [.05,.18,.7,.92]) {
      const pos=[a[0]+fx*(b[0]-a[0]),a[1]+fy*(b[1]-a[1]),a[2]+fz*(b[2]-a[2])];
      if (kind==="reverse" && pos[2]<=look[2]) continue;
      if (kind==="high" && pos[1]<=look[1]+1) continue;
      const pose={pos,look,fov:lens.fov};
      if (!boxes.some(box=>intersect(box,pos,pos,.1)) && fits(pose,samples,lens.aspect) &&
          probes.every(p=>!blocked(boxes,pos,p))) return {poses:[pose],subjects};
    }
  }
  return {issue:"no camera frames visible actors"};
}

// Include the feature and the actor together. Test the visible water surface or
// three points down the exposed flight, rather than aiming at the room anchor.
function feature(block,boxes,subjects,lens) {
  const probes=subjects.map(eye), samples=subjects.flatMap(actor);
  let pos,look,targets;
  if (block.pool) {
    const {p:[x,y,z],s:[w,h,d]}=block.pool;
    const top=y+h/2+.005;
    targets=[-1,1].flatMap(a=>[-1,1].map(b=>[x+a*w*.4,top,z+b*d*.4]));
    pos=[x+w*.87,top+d*1.25,z-d*.9];
    look=[x-.8,top,z-1.2];
  } else {
    const opening=block.openings?.find(o=>o.room===block.hatch.connects[1]);
    if (!opening) return {issue:"missing hatch opening"};
    const [a,b,c,d]=opening.rect;
    const steps=boxes.filter(q=>q.kind==="tread" && q.p[0]>a && q.p[0]<c && q.p[2]>b && q.p[2]<d && q.max[1]<=.001)
      .sort((a,b)=>a.p[2]-b.p[2]);
    if (!steps.length) return {issue:"missing stairs through hatch"};
    targets=[.4,.6,.75].map(t=>{
      const step=steps[Math.floor(steps.length*t)];
      return [step.p[0],step.max[1]+.005,step.p[2]];
    });
    pos=[(a+c)/2,3.25,d+.8];
    look=[(a+c)/2+.6,-.35,(b+d)/2];
  }
  const pose={pos,look,fov:lens.fov};
  if (boxes.some(box=>intersect(box,pos,pos,.1)) || !fits(pose,[...samples,...targets],lens.aspect) ||
      [...probes,...targets].some(p=>blocked(boxes,pos,p))) return {issue:"feature or actor outside clear view"};
  return {poses:[pose],subjects,targets};
}

// Look along the next few metres of the path, including turns at landings.
// Preserve the measured eye path and timestamps, and continue the final heading.
function ahead(poses,i) {
  let remaining=2.6;
  for (let j=i+1;j<poses.length;j++) {
    const a=poses[j-1].pos,b=poses[j].pos,span=distance(a,b);
    if (span>=remaining || j===poses.length-1) return raise(mix(a,b,remaining/span),-.78);
    remaining-=span;
  }
  return raise(mix(poses[i-1].pos,poses[i].pos,1+remaining/distance(poses[i-1].pos,poses[i].pos)),-.78);
}

// A continuous first-person take follows every segment in one shared volume.
function tracking(route,boxes,lens) {
  if (!route?.seconds) return {issue:"missing moving subject"};
  const poses=[];
  for (let i=1;i<route.points.length;i++) {
    const a=eye(route.points[i-1]),b=eye(route.points[i]);
    if (distance(a,b)<.001) continue;
    const hit=boxes.find(box=>intersect(box,a,b,.09));
    if (hit) return {issue:"camera track hits "+hit.id};
    const n=Math.ceil(distance(a,b)/.25);
    for (let j=0;j<n;j++) poses.push({pos:mix(a,b,j/n),look:b,fov:lens.fov,
      t:route.times[i-1]+(route.times[i]-route.times[i-1])*j/n});
  }
  const last=poses.at(-1);
  if (!last) return {issue:"empty tracking take"};
  poses.push({pos:last.look,fov:lens.fov,t:route.times.at(-1)});
  for (const [i,p] of poses.entries()) p.look=ahead(poses,i);
  return {poses,mode:"first-person",seconds:route.seconds};
}

export function camera(kind,block,boxes,subjects,route,{fov=60,aspect=16/9}={}) {
  if (!Number.isFinite(fov)||fov<5||fov>160||!Number.isFinite(aspect)||aspect<=0) throw new TypeError("Invalid lens");
  const lens={fov,aspect};
  let result;
  if (kind==="track") result=tracking(route,boxes,lens);
  else if (kind==="orbit" || (kind==="wide" && block.display)) result=exhibit(block,boxes,kind==="orbit",lens);
  else if ((kind==="high" && block.pool) || (kind==="wide" && block.hatch)) result=feature(block,boxes,subjects,lens);
  else if (subjects.length) result=actors(block,boxes,subjects,kind,lens);
  else result={issue:"missing subjects"};
  return {kind,aspect,...result};
}
