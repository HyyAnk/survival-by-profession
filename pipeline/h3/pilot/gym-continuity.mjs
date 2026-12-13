import { gymCoverage } from "./gym-coverage.mjs";
import { stageGym } from "./gym-blocking.mjs";
/** Supply the reverse side of the existing gym flats for the wide cutaways.
 * The compiler normally culls the unmarked room behind the double doors.
 */
export function gymContinuity({scene,world}) {
  const door = world.prefabs.find(p => p.id === "gym_doors");
  const group = scene.crowds.find(c => c.held === door.id);
  if (!group || door.type !== "gym_double_doors" || !door.openAnim)
    throw new Error("Review gym crowd, opening and camera marks");
  // A cracked leaf moves on screen. The background group stays behind it for
  // this whole scene. The staged foreground actors have independent tracks.
  door.openInterior = true;
  door.openAt = scene.duration;
  Object.assign(door.openAnim,{closeStart:43.05,closeDur:2.4,restAngle:.085});
  const [x,,z] = door.pos;
  const back = group.spawn.box[0] - 1.3, middle = (x+back)/2, width = x-back;
  const depth = 3.4;
  // Cutaways see past the removable front wall. Continue the floor to the
  // camera, keeping the simulation walls and the door opening at their marks.
  const apron = 8;
  const corridor = world.prefabs.find(p => p.id === "floor_corridor");
  const edge = corridor.pos[0] - corridor.size[0]/2;
  corridor.size[1] += apron;
  corridor.pos[2] += apron/2;
  corridor.repeat = [1,corridor.size[1]/depth];
  world.sky.shelter.push([back,z-depth/2,x,z+depth/2]);
  const wall = (id,pos,size) => ({id,type:"wall_box",pos,size,tex:"concreteWall",color:0xa4b6b4});
  // From an oblique angle the cut exposes the lawn beside the door. Return
  // the corridor wall along the apron without extending its collision shell.
  const host=world.prefabs.find(p=>p.id==="wall_corridor_left");
  const [thickness,height,length]=host.size;
  const [wx,wy,wz]=host.pos;
  const join=wz+length/2;
  const flat={type:"wall_box",tex:host.tex,collider:false,cut:"keep"};
  world.prefabs.push(
    {...flat,id:"corridor_return",pos:[wx,wy,join+apron/2],size:[thickness,height,apron],repeat:[apron/length,1]},
    {...flat,id:"corridor_cap",pos:[wx,wy+height/2+1,wz+apron/2],size:[thickness,2,length+apron]},
    {id:"gym_floor",type:"floor_plane",pos:[(edge+back)/2,0,z+apron/2],size:[edge-back,depth+apron],tex:"woodFloor",repeat:[1,(depth+apron)/depth]},
    {id:"gym_ceiling",type:"ceiling_plane",pos:[middle,3.23,z],size:[width,depth],tex:"plaster"},
    wall("gym_header",[middle,4.2,z-depth/2-.1],[width,2,.2]),
    wall("corridor_header",[0,4.215,z-depth/2-.11],[14,2,.22]),
    wall("gym_back",[middle,1.6,z-depth/2-.1],[width,3.2,.2]),
    wall("gym_front",[middle-thickness/4,1.6,z+depth/2+.1],[width-thickness/2,3.2,.2]),
    wall("gym_end",[back-.1,1.6,z],[.2,3.2,depth]),
    {id:"gym_strip",type:"fluorescent_strip",pos:[middle,3.17,z]},
  );
  // Paint uses the city terrain under the stage. Clear the full floor,
  // including the part exposed when a wall is removed for the camera.
  for (const p of [corridor,world.prefabs.find(p => p.id === "gym_floor")]) {
    const [cx,,cz] = p.pos;
    world.city.clear.push([cx,cz,Math.hypot(...p.size)/2+.4]);
  }
  world.lights.push({type:"point",pos:[middle,3,z],color:"#b9d9ee",intensity:1.25,distance:10,decay:1.5});
  // The automatic stretcher occupies both the return route and Kit's mark.
  const stretcher=world.prefabs.find(p=>p.id==="auto_corridor_stretcher");
  if (stretcher) stretcher.pos=[3.6,0,-.61];
  stageGym(scene,door,group);
  scene.camera=gymCoverage(world,scene.duration);
}
