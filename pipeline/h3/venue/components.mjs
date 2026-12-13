import { resolveComponent } from "./component-catalog.mjs";
import { fixtureGeometry } from "./component-fixtures.mjs";

const round = n => Math.round(n * 1e5) / 1e5;
const turnSize = ([x,y,z], turn) => turn % 2 ? [z,y,x] : [x,y,z];
function frame({ at, size, turn }) {
  const co = [1,0,-1,0][turn], si = [0,1,0,-1][turn];
  return (u,v,w) => {
    const [x,y,z] = [u*size[0],v*size[1],w*size[2]];
    return [at[0]+x*co+z*si,at[1]+y,at[2]-x*si+z*co].map(round);
  };
}

function kitPrefab({ id, model, condition, color, material, roll, at, size, rotY }) {
  const { variant, model:item } = model;
  const broken = condition === "broken";
  const states = { furniture:broken ? "broken" : condition === "worn" ? "worn" : "new",
    workstation:broken ? "broken" : "on", bottle:broken ? "empty" : "closed", crate:broken ? "broken" : "closed" };
  return { id, type:"kit_item", item, params:{ variant, seed:roll, state:states[item] }, pos:at, size, rotY,
    venueFit:{ toppled:condition === "toppled", ...(material ? { color } : {}) } };
}

function architecture({ id, kind, at, size, extent, point, color, rotY, condition }) {
  const [width,height,depth] = size;
  switch (kind) {
    case "wall": return { id,type:"wall_box",pos:point(0,.5,0),size:extent,color };
    case "door": return { id,type:"hinged_door",pos:at,width,height,thickness:depth,rotY,color,
      state:condition === "broken" ? "broken" : "closed" };
    case "window": return { id,type:"window_frame",pos:point(0,.5,0),width,height,depth,rotY };
    case "ceiling": return { id,type:"ceiling_plane",pos:point(0,1,0),size:[extent[0],extent[2]],color };
    case "stairs": return { id,type:"stairs",from:point(0,0,-.5),to:point(0,1,.5),width,steps:Math.ceil(height/.18) };
  }
}

function geometry(c, point) {
  const primary = c.model ? kitPrefab(c) : architecture({ ...c, point });
  const parts = [], prefabs = primary ? [primary] : [];
  const box = (x,y,z,w,h,d,color) => parts.push({ k:"box", p:point(x,y,z), c:color,
    s:turnSize([w*c.size[0],h*c.size[1],d*c.size[2]],c.turn).map(round) });
  const decal = (t,x,y,z,w,h,floor=false,o=1) => {
    const p = point(x,y,z);
    const n = floor ? "y" : ["+z","+x","-z","-x"][c.turn];
    const axis = floor ? 1 : c.turn % 2 ? 0 : 2;
    p[axis] += n.startsWith("-") ? -.012 : .012;
    parts.push({ k:"decal", t, n, p, v:c.roll%4, o, s:[w*c.size[0],h*c.size[floor?2:1]], r:floor ? c.rotY : 0 });
  };
  if (!primary) fixtureGeometry({ ...c, box, decal });
  if (c.kind === "window" && c.condition === "broken") decal("crack",-.16,.58,0,.48,.57);
  if (c.condition === "worn" && !c.model) decal("smudge",0,.55,.5,.42,.27,false,.58);
  if (c.condition === "broken" && !primary) decal("crack",.12,.63,.5,.46,.39);
  if (parts.length) {
    const solid = !["paper","dust","crack","socket","notice_board","ac"].includes(c.kind) && !primary;
    prefabs.push({ id:primary ? c.id+"__finish" : c.id, type:"dressing", cut:"keep", pos:point(0,.5,0),
      size:c.extent, parts:parts.map((p,i) => ({ ...p,id:c.id+"_"+i })),
      ...(solid ? { colliders:[{ p:point(0,.5,0), s:c.extent }] } : {}) });
  }
  return prefabs;
}

function anchorsFor(c, point) {
  const { kind, size:[,h,d] } = c;
  const anchors = { front:point(0,0,.5+.54/d), top:point(0,1,0) };
  if (c.condition === "toppled") return anchors;
  // Normalized atlas furniture sit/lie anchors survive non-uniform fitting.
  if (kind === "chair") anchors.seat = point(0,.515/.9,.02/.48);
  if (kind === "sofa") anchors.seat = point(0,.42/.85,.11/.9);
  if (kind === "bed") anchors.rest = point(0,.44/.61,.05/2.01);
  if (["fridge","file_cabinet","cabinet","door","window"].includes(kind))
    anchors.handle = point(kind === "fridge" ? -.38 : .36,Math.min(.65,1.05/h),.5);
  if (["paper","bottle","carton"].includes(kind)) anchors.grip = point(0,.5,0);
  if (["computer","printer","checkout","vending","socket","basin","ac"].includes(kind)) anchors.control = point(0,.71,.5);
  if (kind === "stairs") Object.assign(anchors, { bottom:point(0,0,-.5), landing:point(0,1,.5) });
  return anchors;
}

export function compileComponent(spec, world, seed) {
  const c = resolveComponent(spec,world,seed);
  const { id, kind, room, at, size, rotY, condition } = c;
  const point = frame(c), prefabs = geometry(c,point);
  const anchors = anchorsFor(c,point);
  const meta = { id, kind, room, at, size, rotY, condition, anchors, prefabIds:prefabs.map(p=>p.id) };
  return { id, room, tier:"base", at, component:{ meta, prefabs } };
}

export function addComponent(ctx, spec) {
  if (ctx.world.onlyRoom && ctx.world.onlyRoom !== spec.room) return;
  const candidate = compileComponent(spec,ctx.world,ctx.seed);
  ctx.add(candidate);
  return candidate.component.meta;
}

export function installComponent(world, { meta, prefabs }, marks) {
  if (world.components?.some(c=>c.id === meta.id) || world.prefabs.some(p=>meta.prefabIds.includes(p.id)))
    throw new Error("Duplicate component " + meta.id);
  const openings = world.storey?.voids.filter(v => v.floor) || [];
  const [x,y,z] = meta.at, [w,,d] = turnSize(meta.size,Math.round(meta.rotY/(Math.PI/2)));
  if (y < .5 && openings.some(({rect:[a,b,c,t]})=>x+w/2>a && x-w/2<c && z+d/2>b && z-d/2<t))
    throw new Error("Component over floor opening " + meta.id);
  if (marks) {
    const [sx,,sz] = meta.anchors.front;
    const facing = meta.rotY + Math.PI;
    if (marks.has(meta.id)) throw new Error("Component mark already exists " + meta.id);
    marks.set(meta.id,{id:meta.id,zone:meta.room,kind:meta.kind,x,y,z,stand:[sx,sz],face:facing,facing});
  }
  (world.components ??= []).push(meta);
  world.prefabs.push(...prefabs);
}

export function installProgramComponents(layout, world, seed, marks) {
  for (const zone of layout.zones || []) {
    for (const spec of zone.components || []) {
      const candidate = compileComponent({ ...spec,room:zone.id },world,seed);
      installComponent(world,candidate.component,marks);
    }
  }
}
