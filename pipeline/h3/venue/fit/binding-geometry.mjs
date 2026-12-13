import {digest} from "./binding-store.mjs";

export function geometryOf(candidate) {
  const {plan,geometry,blockout}=candidate;
  const version=digest({plan,geometry,blockout});
  if (version!==candidate.version) throw new Error("Stale or missing variant hash for "+candidate.id);
  const base=structuredClone({plan,geometry,blockout});
  const exhibit=extractDisplay(base);
  return {base,exhibit,version:digest(base)};
}

// A display is a temporary installation. Keep the measured room, shell and entrance unchanged.
function extractDisplay({blockout,geometry}) {
  const {display}=blockout;
  if (!display) return null;
  const room=blockout.entrance.room;
  const drawing=blockout.prefabs.find(p=>p.id==="blockout");
  const box=blockout.boxes.find(b=>b.id===display.id && b.kind==="display");
  const part=drawing?.parts.find(p=>p.id===display.id);
  const matches=v=>JSON.stringify([v.p,v.s])===JSON.stringify([display.p,display.s]);
  const index=drawing?.colliders.findIndex(matches);
  if (!box || !part || !matches(box) || !matches(part) || !(index>=0))
    throw new Error("Exhibit geometry does not match the measured volume");
  const [collider]=drawing.colliders.splice(index,1);
  drawing.parts=drawing.parts.filter(v=>v!==part);
  blockout.boxes=blockout.boxes.filter(v=>v!==box);
  delete blockout.display;
  geometry[room].props=geometry[room].props.filter(p=>p!=="display");
  return {display,room,box,part,collider};
}

export function visitGeometry(site,exhibit) {
  if (digest(site.base)!==site.version) throw new Error("Stale pinned geometry for "+site.site);
  const geometry=structuredClone(site.base);
  if (exhibit) {
    const {room,display,box,part,collider}=structuredClone(exhibit);
    const drawing=geometry.blockout.prefabs.find(p=>p.id==="blockout");
    geometry.blockout.display=display;
    geometry.blockout.boxes.push(box);
    geometry.geometry[room].props.push("display");
    drawing.parts.push(part);
    drawing.colliders.push(collider);
  }
  return geometry;
}
