// H3 venue lighting acts on a stage copy. The weather engine owns rain and roof shelter.
const isLamp = p => ["fluorescent_strip", "corridor_lamp"].includes(p.type);
export function applyVenueLighting(world, { hour, weather, power }) {
  const daylight = Math.max(0, Math.sin((hour - 6) * Math.PI / 12)) * (weather === "rain" ? .46 : 1);
  const mains = power === "normal";
  const underground = !!world.underground;
  const windows = world.prefabs.filter(p => p.type === "window_frame" && p.clear !== false);
  const lamps = world.prefabs.filter(isLamp);
  if (world.lighting && !underground && !world.outdoor && windows.length) {
    world.lighting = { ...world.lighting, hour, weather, blackout: power === "blackout" };
  }
  for (const p of lamps) p.off = !mains;
  if (!mains) for (const p of world.prefabs) {
    if (p.type==="kit_item" && p.item==="workstation" && p.params?.state!=="broken")
      p.params = { ...p.params, state:"off" };
  }
  if (world.city) world.city.disaster = { ...world.city.disaster, blackout: !mains };
  if (!underground && !world.vessel) {
    const shelter = Object.values(world.rooms || {}).filter(r => !r.outdoor).map(({box:[a,b]}) => [a[0],a[2],b[0],b[2]]);
    world.sky = { ...world.sky, time:hour, weather, lights:!!world.outdoor, ground:!!world.outdoor, castWet:world.outdoor ? 1 : 0,
      shelter:world.sky?.shelter || (world.outdoor ? [] : shelter.slice(0,8)) };
    delete world.sky.keys;
  }
  if (!underground) world.background = daylight > .25 ? (weather === "rain" ? "#788793" : "#cfe2ec") : "#101929";
  const ambient = { type:"hemisphere", sky:mains ? "#dee8eb" : "#8099be", ground:"#354251",
    intensity:(mains ? .85 : .36) + (!underground && windows.length ? daylight * .44 : 0) };
  const lights = [ambient];
  if (!underground && (windows.length || world.outdoor)) {
    lights.push({ type:"directional", id:"keyDir", pos:[Math.cos(hour/12*Math.PI)*8,8,4],
      target:[0,0,0], color:daylight > .1 ? "#fff0cf" : "#7f9cc9", intensity:.14+daylight*.84 });
    // Sunlight enters on the room side. H3 window yaw points inwards.
    for (const w of windows.slice(0,3)) {
      const [x,y,z] = w.pos, yaw = w.rotY || 0;
      lights.push({ type:"point", pos:[x+.45*Math.sin(yaw),y,z+.45*Math.cos(yaw)],
        windowId:w.id, intensity:daylight * 6, color:"#ffefce", distance:7 });
    }
  }
  if (mains) {
    for (const lamp of lamps.slice(0,6))
      lights.push({ type:"point", pos:[lamp.pos[0],lamp.pos[1]-.32,lamp.pos[2]], color:"#ecf5f4", intensity:6, distance:11 });
  } else if (power === "emergency") {
    const beacons = lamps.length ? lamps : world.prefabs.filter(p=>p.type==="wall_box");
    for (const [i,p] of beacons.slice(0,4).entries()) {
      const [x,y,z] = p.pos;
      const pos = [x,y-.23,z];
      world.prefabs.push({ id:"emergency_"+i,type:"glow_orb",pos,color:0xff4e21 });
      lights.push({ type:"point", pos, color:"#ff5432", intensity:17, distance:11 });
    }
  }
  world.lights = lights;
}
