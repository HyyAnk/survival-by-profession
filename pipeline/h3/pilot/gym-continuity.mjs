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
  world.sky.shelter.push([back,z-depth/2,x,z+depth/2]);
  const wall = (id,pos,size) => ({id,type:"wall_box",pos,size,tex:"concreteWall",color:0xa4b6b4});
  world.prefabs.push(
    {id:"gym_floor",type:"floor_plane",pos:[middle,0,z],size:[width,depth],tex:"woodFloor"},
    {id:"gym_ceiling",type:"ceiling_plane",pos:[middle,3.23,z],size:[width,depth],tex:"plaster"},
    wall("gym_back",[middle,1.6,z-depth/2-.1],[width,3.2,.2]),
    wall("gym_front",[middle,1.6,z+depth/2+.1],[width,3.2,.2]),
    wall("gym_end",[back-.1,1.6,z],[.2,3.2,depth]),
    {id:"gym_strip",type:"fluorescent_strip",pos:[middle,3.17,z]},
  );
  world.lights.push({type:"point",pos:[middle,3,z],color:"#b9d9ee",intensity:1.25,distance:10,decay:1.5});
  for (const shot of scene.camera.shots) (shot.cut.hide ??= []).push("gym_front");
  const call = scene.camera.shots.find(s => s.t0 === 19.72);
  Object.assign(call.frame,{from:102,size:2.42});
  const stair = scene.camera.shots.find(s => s.t0 === 42.632);
  stair.frame.from = 8;
}
