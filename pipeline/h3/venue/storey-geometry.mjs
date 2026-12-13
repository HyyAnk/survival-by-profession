import { panel, verticalGeometry } from "./vertical-geometry.mjs";

function structure(prefabs, room) {
  const id = "structure_" + room.id;
  const parts = [], colliders = [];
  const box = (p,s,c,solid=false) => {
    parts.push({ id:id+"_"+parts.length, k:"box", p, s, c });
    if (solid) box.collider(p,s);
  };
  box.collider = (p,s) => colliders.push({ p,s });
  prefabs.push({ id, type:"dressing", parts, colliders });
  return box;
}

function yardGeometry({ room, box, prefabs }) {
  const [a,b,c,d] = room.rect;
  const steel = "#496267", stripe = "#ebe0ac";
  prefabs.push(panel(room.id+"_paving",room.rect,0));
  for (const x of [-1.85,1.85]) box([x,1.45,d-0.08],[0.18,2.9,0.18],steel,true);
  box([0,2.86,d-0.08],[3.52,0.15,0.18],steel);
  for (const x of [a+0.08,c-0.08]) box([x,1,(b+d)/2],[0.13,2,d-b-0.24],steel,true);
  for (const [x,X] of [[a,-1.85],[1.85,c]]) box([(x+X)/2,1,d-0.08],[X-x,2,0.13],steel,true);
  for (let x = a+0.5; x < -2; x += 2.5) {
    box([x,0.014,d-2.75],[0.08,0.018,4.8],stripe);
    box([x+1.15,0.1,d-0.6],[1.85,0.2,0.2],steel,true);
  }
  box([c-1.65,0.32,d-2.4],[2.8,0.64,4],"#7d817d",true);
  for (const x of [c-2.8,c-0.5]) box([x,0.89,d-0.68],[0.14,0.5,0.14],stripe,true);
}

export function fitStorey(layout, world, marks) {
  const { storey } = layout;
  const { level, elevation, height, connections } = storey;
  const prefabs = world.prefabs;
  const remove = new Set();
  world.storey = { level, elevation, height, box:layout.planBox, connections, voids:[] };
  world.levels = [{ id:level, y:[-0.2,height] }];
  if (world.outdoor && !world.city) {
    const [a,b,c,d] = layout.planBox;
    prefabs.push(panel("yard_test_ground",[a-180,b-180,c+180,d+180],-0.045));
  }
  if (world.city) world.city.floorElevation = elevation;
  for (const room of storey.rooms) {
    const { id, rect, kind } = room;
    if (!world.rooms[id]) {
      // A cutaway or an outdoor shot can see the sides of adjoining, unfilmed rooms.
      // Recess the proxy behind the actual wall so no face coincides with a door or a return.
      if (!room.outdoor) {
        const [a,b,c,d] = rect;
        prefabs.push({ id:"backing_"+id, type:"wall_box", color:"#899290",
          pos:[(a+c)/2,height/2-0.05,(b+d)/2],size:[c-a-0.22,height-0.06,d-b-0.22] });
        prefabs.push(panel("slab_"+id,rect,-0.02));
      }
      continue;
    }
    world.rooms[id].level = level;
    // Yard paving and site ground panels are stage meshes, outside the city's
    // own grass mask. Clear only their footprint, leaving landscaped props intact.
    if (world.city && level === 0 && room.outdoor && (kind === "yard" || (kind === "grounds" && layout.campus)))
      (world.city.paving ??= []).push([...rect]);
    if (!["atrium","gallery","stair_core","lift_core","mezzanine","yard"].includes(kind)) continue;
    const box = structure(prefabs,room);
    if (room.outdoor) yardGeometry({ room, box, prefabs });
    else {
      const hole = verticalGeometry({ room, storey, prefabs, box, remove });
      if (hole) {
        world.storey.voids.push({ room:id, rect:hole, floor:remove.has("floor_"+id), ceiling:remove.has("ceil_"+id) });
        for (const p of prefabs.filter(p => p.id?.startsWith("lamp_"+id+"_"))) {
          if (p.pos[0] >= hole[0] && p.pos[0] <= hole[2] && p.pos[2] >= hole[1] && p.pos[2] <= hole[3])
            p.pos[0] = (hole[2]+rect[2])/2;
        }
      }
    }
    for (const link of connections.filter(l => l.between.includes(id))) {
      const spot = [rect[2]-0.85,rect[1]+1];
      const key = id + (link.between[0] === id ? "_up" : "_down");
      marks.set(key, { id:key, zone:id, kind:"point", x:spot[0], y:0, z:spot[1], stand:spot, facing:0, face:0, link:link.id });
    }
  }
  world.prefabs = prefabs.filter(p => !remove.has(p.id) && !(p.type === "dressing" && !p.parts.length));
}
