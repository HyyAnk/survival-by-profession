import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";

const stores = new Set(["shopfront_walkup","big_box_store","gas_station"]);
const housing = new Set(["office_midrise","rowhouse","detached_house","apartment_block"]);
const fixtures = new Set(["lamp","hydrant","bin","cafe_set"]);
const random = key => mulberry32(hash32(key));
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

function offset([x,z], degrees, across, forward) {
  const rad = degrees*Math.PI/180, c = Math.cos(rad), s = Math.sin(rad);
  return [x+c*across+s*forward, z-s*across+c*forward];
}

// The lamp base on the fallen model is 1.75 m behind its pivot. Try both
// directions down the kerb before giving up a crowded site.
function replaceFixture(writer, entry) {
  const { pl, idx, rnd, nearby } = entry;
  const piece = pl.p.piece;
  writer.begin("fixture", pl.at, { replaces: idx, nearby });
  const rot = (pl.rot ?? 0) + (rnd() < .5 ? 180 : 0);
  const place = details => writer.streetProp({ source: pl, at: pl.at, rot, ...details });
  if (piece === "lamp") {
    const tilt = (rnd()-.5)*28;
    return [rot,rot+180].some(angle => place({
      at: offset(pl.at,angle+tilt,0,1.75), rot: angle+tilt, piece: "fallen_pole",
      variant: "a", half: [1.05,2.72], solid: true,
    }));
  }
  if (piece === "hydrant") return place({ piece: "broken_hydrant", half: [1.45,1.92] });
  if (piece === "bin") return place({ piece: "trash_pile", variant: "a", half: [1,.94], solid: true });
  return place({ piece: "looted_shelf", variant: "b", half: [1.55,2.05], solid: true });
}

function frontage(writer, entry, density) {
  const { pl, idx, rnd, nearby } = entry;
  const rot = pl.rot ?? 0, width = pl.p?.w ?? 10, depth = pl.p?.d ?? 12;
  const at = (u,v) => offset(pl.at,rot,u,depth/2+v);
  const side = rnd() < .5 ? 1 : -1;
  const shop = stores.has(pl.m);
  writer.begin("storefront",pl.at,{ building: idx, shop, nearby });
  const place = (u,v,piece,half,options) => writer.streetProp({
    at: at(u,v), rot: rot+(rnd()-.5)*14, piece, half, ...options,
  });
  const edge = width*.29*side;
  let count = 0;
  if (shop && rnd() < density.debris) {
    if ([edge,0,-edge].some(u => place(u,1.35,"glass_spill",[1.36,1.02],{ minDamage: 1 }))) count++;
    const shelf = rnd() < .66 && width >= 9;
    const variant = ["a","b","c","d"][Math.floor(4*rnd())];
    if (shelf && place(-edge,2.32,"looted_shelf",[1.92,2.06],{ variant, solid: true, minDamage: 1, delay: .6 })) count++;
    else if (place(-edge,1.64,"cart_tipped",[1.32,.98],{ solid: true, minDamage: 1, delay: .6 })) count++;
    if (place(edge*.62,3.14,"paper_scatter",[.9,.78],{ delay: 1.2, minDamage: 1 })) count++;
  }
  if (rnd() < .84*density.debris && place(shop ? 0 : edge,1.66,"rubble_mound",[1.35,1.3],
    { solid: true, minDamage: 3 })) count++;
  if (rnd() < (shop ? .78 : .32)*density.debris &&
      place(shop ? -edge*.42 : -edge,1.45,"trash_pile",[1.03,1.02],{ delay: 9+rnd()*32 })) count++;
  if (rnd() < .05*density.bodies) writer.addBody(...at(edge*.37,.95),rot,"wall_sit",1);
  return count;
}

export function streetDamage(writer, layout, disaster) {
  const { density, seed, world } = disaster;
  const impacts = writer.events.filter(e => e.junction).map(e => e.at);
  const fronts = [], props = [];
  let mapped = false;
  layout.place.forEach((pl,idx) => {
    if (pl.submerged || pl.obsoleteFrontage || pl.bridge) return;
    const piece = pl.p?.piece;
    const fixture = pl.m === "street_kit" && fixtures.has(piece);
    if (!fixture && (pl.prop || !(stores.has(pl.m) || housing.has(pl.m)))) return;
    if (fixture && (piece === "lamp" || piece === "hydrant")) mapped = true;
    const rnd = random(`street:${world}:${layout.city}:${seed}:${pl.m}:${piece}:${pl.at}`);
    const nearby = impacts.some(p => distance(p,pl.at) < 48);
    const priority = rnd() + (nearby ? 2 : 0) + (stores.has(pl.m) ? .38 : 0);
    const entry = { pl, idx, rnd, nearby, priority };
    if (fixture) {
      const rate = piece === "lamp" ? .05 : piece === "hydrant" ? .29 : .14;
      if (rnd() < density.debris*(nearby ? .86 : rate)) props.push(entry);
    } else fronts.push(entry);
  });
  const order = (a,b) => b.priority-a.priority;
  let count = 0;
  for (const entry of props.sort(order)) {
    if (count >= 290) break;
    if (replaceFixture(writer,entry)) count++;
  }
  count = 0;
  for (const entry of fronts.sort(order)) {
    if (count >= 1050) break;
    count += frontage(writer,entry,density);
  }
  return mapped;
}
