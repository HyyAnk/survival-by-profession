import * as THREE from "../vendor/three.module.js";
import { solveArmIK } from "./rig.js";
import { ease, fraction, progress } from "./venue-route.js";

const vec = pos => new THREE.Vector3(...pos);
const blend = (a,b,k) => a.map((n,i)=>n+(b[i]-n)*k);
const fade = (e,t) => ease(Math.min(t-e.t0,e.t1-t)/Math.min(.28,(e.t1-e.t0)*.4));

function hingeFridge(inst,c) {
  const pivot=new THREE.Group(), [w,,d]=c.size, yaw=c.rotY;
  pivot.position.copy(vec(c.at)).add(new THREE.Vector3(w*.495,0,d*.38).applyAxisAngle(new THREE.Vector3(0,1,0),yaw));
  const parts=inst.group.children.slice(1,5);
  inst.group.add(pivot);
  for(const part of parts) pivot.attach(part);
  return u=>{pivot.rotation.y=u*1.48;};
}

function shiftObject(c,inst,events,figures,colliders) {
  const group=inst.group, initial=group.position.clone(), id=c.id;
  const grip=(c.anchors.grip||c.at).map((v,i)=>v-c.at[i]);
  function hand(actor) {
    const fig=figures.get(actor);
    fig.root.updateMatrixWorld(true);
    const palm=fig.handR.getWorldPosition(new THREE.Vector3());
    if(c.kind==="carton") {
      // Hold the upper edge closest to the hip, keeping the bulk of the box outside the arm.
      const yaw=fig.root.rotation.y, angle=yaw-c.rotY, [w,h,d]=c.size;
      const reach=Math.min(w/Math.abs(Math.cos(angle)),d/Math.abs(Math.sin(angle)))/2;
      return [palm.x-reach*Math.cos(yaw),Math.max(0,palm.y-.8*h),palm.z+reach*Math.sin(yaw)];
    }
    return palm.toArray().map((v,i)=>v-grip[i]);
  }
  return t=>{
    let pos=c.at, carrier=null;
    for(const e of events) {
      if(t<e.t0) break;
      if(e.op==="pickup") {
        if(t<e.t1) {
          const u=c.kind==="carton"?ease(((t-e.t0)/(e.t1-e.t0)-.53)/.47):progress(e,t);
          pos=blend(pos,hand(e.actor),u);
        }
        else carrier=e.actor;
      } else if(e.op==="place") {
        carrier=null;
        const u=c.kind==="carton"?ease((t-e.t0)/(.47*(e.t1-e.t0))):progress(e,t);
        pos=t>=e.t1?e.to:blend(hand(e.actor),e.to,u);
      } else if(e.op==="push" || e.op==="move") pos=blend(pos,e.to,progress(e,t));
    }
    if(carrier) pos=hand(carrier);
    const delta=vec(pos).sub(vec(c.at));
    group.position.copy(initial).add(delta);
    const key=inst.item?id:id+":c0";
    if(carrier) colliders.map.delete(key);
    else {
      const [w,h,d]=c.size;
      colliders.setObb(key,[pos[0],pos[1]+h/2,pos[2]],[w/2,h/2,d/2],c.rotY);
    }
  };
}

function lift(scene,world,event,colliders) {
  const [lo,hi]=world.rooms[event.landing].box;
  const group=new THREE.Group(), x=(lo[0]+hi[0])/2,z=(lo[2]+hi[2])/2;
  const w=hi[0]-lo[0]-.18,d=hi[2]-lo[2]-.65;
  group.name="lift_"+event.landing;
  const panel=(width,h,depth,y,dz,color)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,h,depth),new THREE.MeshLambertMaterial({color}));
    mesh.position.set(x,y,z+dz);
    group.add(mesh);
  };
  panel(w,.12,d,-.045,0,0x5a6772);
  panel(w,2.3,.08,1.15,d/2,0x8a959b);
  panel(w,.08,d,2.35,0,0xb2bbbd);
  for(const sign of [-1,1]) {
    panel(.07,2.3,d,1.15,0,0x919fa4);
    group.children.at(-1).position.x+=sign*(w/2-.035);
    panel(.05,.05,d-.18,1,0,0x43565f);
    group.children.at(-1).position.x+=sign*(w/2-.115);
  }
  const lamp=new THREE.PointLight(0xf1f6ff,4,6);
  lamp.position.set(x,2.1,z);
  group.add(lamp);
  scene.add(group);
  return t=>{
    const u=Math.max(0,Math.min(1,(t-event.t0)/(event.t1-event.t0)));
    group.position.y=event.rise*u;
    colliders.setBox(group.name,[x,group.position.y-.045,z],[w,.12,d],"surface");
  };
}

function contact(fig,e,t) {
  const w=fade(e,t);
  if(e.op==="sit" || e.op==="rest") {
    if(e.posture) return; // already fitted by evalTrack, including planted feet
    fig.root.updateMatrixWorld(true);
    const target=vec(e.contact), pelvis=fig.pelvis.getWorldPosition(new THREE.Vector3());
    target.y+=e.op==="sit"?.105:.15;
    fig.root.position.addScaledVector(target.sub(pelvis),w);
    return;
  }
  if(!e.contact) return;
  const target=vec(e.contact);
  if(e.leaf) {
    const {pivot,angle,arm,turn}=e.leaf;
    const yaw=angle+turn*(e.op==="open"?progress(e,t):1-progress(e,t));
    target.set(pivot[0]+arm*Math.cos(yaw),1.03,pivot[1]-arm*Math.sin(yaw));
  }
  if(e.op==="push" || e.op==="move") {
    target.x=fig.root.position.x+Math.sin(fig.root.rotation.y)*.52;
    target.z=fig.root.position.z+Math.cos(fig.root.rotation.y)*.52;
    solveArmIK(fig,"L",target,null,w,.03);
  }
  solveArmIK(fig,"R",target,null,w,.03);
}

// The scene's normal actor pass resets the rig. This pass only samples functions of absolute time.
export function venueRuntime({world,scene,events,figures,prefabsById,colliders}) {
  const samplers=[];
  const byTarget=Map.groupBy(events.filter(e=>e.target),e=>e.target);
  for(const c of world.components||[]) if((c.open || c.on) && !byTarget.has(c.id)) byTarget.set(c.id,[]);
  for(const [id,list] of byTarget) {
    const c=world.components?.find(item=>item.id===id);
    const inst=prefabsById.get(c?.prefabIds[0] || id);
    const has=(...ops)=>list.some(e=>ops.includes(e.op));
    if(has("lift")) samplers.push(lift(scene,world,list[0],colliders));
    if(!c) continue;
    if(c.open || has("open","close")) {
      if(c.kind==="fridge") {
        const turn=hingeFridge(inst,c);
        samplers.push(t=>turn(fraction(list,t,Number(!!c.open))));
      } else if(c.kind==="cabinet" || c.kind==="file_cabinet") {
        samplers.push(t=>{
          const u=fraction(list,t,Number(!!c.open));
          if(c.kind==="cabinet") for(const key of ["door_l","door_r"]) inst.item.setJoint(key,90*u);
          else inst.item.setJoint("drawer_1",.32*u);
        });
      }
    }
    if(has("pickup","place","move","push")) samplers.push(shiftObject(c,inst,list,figures,colliders));
    if((c.on || has("light")) && (!world.venueEnvironment || world.venueEnvironment.power==="normal")) {
      const [a,b]=world.rooms[c.room].box;
      const lamp=new THREE.PointLight(0xffedc2,0,Math.max(6,b[0]-a[0],b[2]-a[2]));
      lamp.position.set((a[0]+b[0])/2,b[1]-.3,(a[2]+b[2])/2);
      scene.add(lamp);
      samplers.push(t=>{
        let value=Number(!!c.on);
        for(const e of list) if(e.op==="light" && t>=e.t0) value+=(Number(e.on)-value)*progress(e,t);
        lamp.intensity=12*value;
      });
    }
  }
  return t=>{
    for(const e of events) if(t>=e.t0 && t<e.t1) contact(figures.get(e.actor),e,t);
    for(const sample of samplers) sample(t);
  };
}
