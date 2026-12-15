import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "southport_bridge", author: "codex-bridge", status: "review", version: 1,
  types: ["southport_bridge"], sites: [],
  research: [
    "Fictional exterior designed from E047, scenes 42, 48, 50 and 51. Dimensions are staging choices in metres.",
    "Two carriageways share a 24 m deck. The six 3.6 m lane centres match the incoming coach paths.",
    "A broken edge crosses all six lanes. A different exposed length of steel remains under each strip of pavement.",
    "White dashes run on a common grid across both banks. There is no paint on the lower crossing.",
    "The near shoulder opens at the top of the stairs, ahead of the last uninterrupted curb.",
    "A 3.2 m steel footbridge sits one storey below the road, to the left facing the coaches.",
    "Two flights of 18 steps each join the crossing to level pedestrian aprons on either bank.",
    "The railway right of way lies 12 m below the deck. Three track beds cross the opening at right angles.",
    "The middle track holds a string of ribbed boxcars. The outside tracks and inspection strips stay clear.",
    "The service cabinet stands on the depot side of the road, outside the approach to the stairs.",
    "The opposite apron connects the stairs with the benches and continues towards the market canopy.",
    "The six coach positions are on the far bank. Their noses stop short of the landing and the rail cut.",
  ],
};

const points = {
  sign: [10.9, 0, -26, "Depot-side direction board and approach"],
  steps: [12.2, 0, -16.5, "Curb break at the stair head, room for the first handoff"],
  lip: [7.8, 0, -10.4, "Last white stripe before the open cut"],
  path: [14.4, -3.2, 0, "Midpoint on the unpainted steel deck"],
  landing: [14.4, -3.2, 8.5, "Lower landing at the far stairs"],
  train: [6, -8.1, 0, "Roof of the stalled freight car below the road"],
  far_bank: [11.6, 0, 17.6, "Beside coach six, clear of its approach lane"],
  walkway: [14.4, 0, 16.5, "Exit to the far pedestrian apron"],
  cabinet: [16.6, 0, -20.2, "Maintenance locker on the shoulder"],
  refuge: [17.4, 0, 19.2, "Bench-side shelter for the roll call"],
};
export const marks = Object.fromEntries(Object.entries(points).map(([id, p]) => [id, p[3]]));
export const program = {
  rooms: [{
    id: "bridge", outdoor: true, kind: "grounds", rect: [-20, -54, 20, 54], furnish: false,
    words: ["southport bridge", "broken freeway", "freight cut", "steel crossing", "footbridge", "pedestrian bridge", "far bank"],
    marks: Object.entries(points).map(([id, [x, , z, description]]) => [id, "point", (x+20)/40, (z+54)/108, {description}]),
  }],
  links: [{id: "walkway", kind: "opening", between: ["bridge", "outside"], width: 3.2, state: "open"}],
};

const colors = resolvePalette(palette, "BEL", 47);
const round = n => Math.round(n * 1000) / 1000;
function group(id, draw, feature) {
  const parts = [], colliders = [];
  function box(x, y, z, w, h, d, slot, rotation = 0) {
    const p = [x, y, z].map(round), s = [w, h, d].map(round);
    parts.push({ k: "box", p, s, c: colors[slot], ...(rotation ? {r: rotation} : {}) });
    return {p, s};
  }
  draw(box, (...args) => colliders.push(box(...args)));
  return { id, type: "dressing", cut: "keep", pos:parts[0].p, parts, ...(colliders.length ? {colliders} : {}),
    ...(feature ? {setFeature: feature} : {}) };
}

// Positive Z faces the far bank. Keep the stripe phase fixed across the missing span.
function deck(side) {
  return group(side < 0 ? "broken_span_near" : "broken_span_far", (box, solid) => {
    box(0, -.26, side*34, 24, .52, 48, "asphalt");
    box(0, -.82, side*34, 24, .6, 48, "concrete");
    for (let i = 0; i < 12; i++) {
      const x = i*2 - 11, len = .5 + ((i*7 + side*3 + 13) % 9)*.17;
      box(x, -.27, side*(10-len/2), 2, .54, len, "asphalt");
      box(x, -.81, side*(10-len*.36), 2, .54, len*.72, "stone");
      const length = 5.3 + len*1.35;
      box(x, -1.58, side*(14-length/2), .24, .92, length, "metal_dark");
      box(x, -2.09, side*(14-length/2), .64, .1, length, i%4 ? "metal" : "rust");
      if (i%3) box(x+.64, -.62, side*(9-len), .065, .065, 1.8, "rust", .13*side);
    }
    for (const x of [-7.2,-3.6,0,3.6,7.2]) {
      for (let z = 10.6; z < 57; z += 5.4) box(x, .018, side*z, .16, .018, 2.6, "line");
    }
    for (const x of [-10.8,10.8]) box(x, .018, side*33.8, .16, .018, 47.6, "line");
    solid(-11.73, .43, side*34, .4, .86, 48, "concrete");
    solid(11.78, .12, side*12.55, .36, .24, 5.1, "sidewalk");
    solid(11.78, .12, side*39, .36, .24, 38, "sidewalk");
    for (const z of [14,32,50]) {
      const x = z===32 ? 11.48 : -11.45, reach = Math.sign(x);
      box(x, 3.6, side*z, .17, 7.2, .17, "metal_dark");
      box(x-reach*1.22, 7.23, side*z, 2.6, .14, .15, "metal");
      box(x-reach*2.45, 7.08, side*z, 1, .16, .5, "metal_dark");
      box(x-reach*2.45, 6.98, side*z, .86, .04, .42, "lamp_glow");
    }
  }, side < 0 ? "gap" : undefined);
}

function railway(box) {
  box(0, -12.5, 0, 122, 1, 30, "soil");
  for (const z of [-4.8,0,4.8]) {
    box(0, -11.92, z, 118, .16, 3.55, "metal_dark");
    for (let x = -24; x <= 42; x += 1.2) box(x, -11.76, z, .28, .16, 2.58, "trunk");
    for (const dz of [-.72,.72]) box(0, -11.59, z+dz, 116, .18, .125, "chrome");
  }
  for (const side of [-1,1]) {
    box(0, -7.85, side*12.6, 118, 8.3, 5.8, "wall_c");
    box(0, -2.41, side*37, 118, 2.58, 43, "wall_b");
    box(-35.5,-.32,side*37,47,.6,43,"wall_b");
    box(40,-.32,side*37,38,.6,43,"wall_b");
    box(-35.5,-.87,side*37,47,.5,43,"wall_b");
    box(40,-.87,side*37,38,.5,43,"wall_b");
    box(16.5,-.82,side*37,9,.6,43,"wall_b");
    box(-23.5, -2.41, side*12.8, 71, 2.58, 5.4, "wall_c");
    box(37.5, -1.85, side*12.8, 43, 3.7, 5.4, "wall_b");
    for (let x = -32; x < 38; x += 7) {
      box(x, -7.85, side*9.45, .8, 8.3, .5, "stone");
      box(x, -3.88, side*9.44, 1.3, .44, 1, "concrete");
    }
    box(0,-7.3,side*9.05,96,.16,.16,"rust");
  }
}

// A second overpass closes the cutting in the distance. The warehouses are
// silhouettes only, outside the set's public routes and the camera at the lip.
function freightDistrict(box) {
  box(-32,-2.8,0,16,5.6,19.4,"wall_c");
  box(-32,.25,0,16,.5,19.4,"asphalt");
  box(-24.2,.94,0,.4,.88,19.4,"concrete");
  for (const z of [-7,-4,0,4,7]) box(-32,.52,z,3,.018,.14,"line");
  box(-23.8,-4.96,0,.4,1.28,19.2,"concrete");
  for (const z of [-8,-2.4,2.4,8]) box(-24.5,-8.8,z,1,6.4,1,"stone");
  for (const side of [-1,1]) {
    for (const [i,x] of [-29,-18,29,40].entries()) {
      const h = [8.5,5.3,6.7,10][i], z = side*(17 + i%2);
      box(x,h/2,z,10,h,10,i%2 ? "wall_b" : "chimney");
      box(x,h+.16,z,10.32,.32,10.32,"roof_pitch");
      box(x+2.6,h+.87,z+1,2,1.1,2.7,"metal_dark");
      box(x,h-1.6,z-side*5.04,8.6,1.32,.08,"glass_dark");
      for (let k=-3; k<=3; k+=1.5) box(x+k,h-1.6,z-side*5.1,.12,1.32,.04,"metal");
    }
    for (const [i,x] of [-26,-17,18,29].entries()) {
      const h = [10,16,18,14][i];
      box(x,h/2,side*48,8,h,7,i%2 ? "wall_c" : "wall_a");
      for (let y=3; y<h; y+=3) box(x,y,side*44.42,7.4,1.4,.16,"glass_dark");
    }
  }
}

function freight(box) {
  for (const [i,x] of [-33,-20,-7,6,19,32,45].entries()) {
    const paint = ["car_9","car_7","rust","car_1","car_11","car_10","car_8"][i];
    box(x,-10.67,0,12.8,.24,2.8,"tire");
    box(x,-9.4,0,12.25,2.3,2.88,paint);
    box(x,-8.175,0,12.45,.15,3.06,"metal");
    for (const dx of [-4.8,4.8]) box(x+dx,-11.145,0,2.2,.71,1.94,"tire");
    for (let rib=-5.6; rib<6; rib+=1.4) {
      box(x+rib,-8.055,0,.09,.09,2.95,"chrome");
      for (const z of [-1.48,1.48]) box(x+rib,-9.4,z,.1,2.3,.08,paint);
    }
    for (const side of [-1,1]) {
      box(x,-9.4,side*1.55,2.64,2.24,.08,"metal_dark");
      box(x,-9.4,side*1.62,2.38,2.03,.06,paint);
      box(x+3.52,-9.04,side*1.46,1.13,.52,.04,"sign");
    }
  }
}

function footbridge(box, solid) {
  box(14.4,-3.34,0,3.2,.28,19.2,"metal");
  for (let z=-9; z<=9; z+=1.5) box(14.4,-3.185,z,3.02,.018,.052,"metal_dark");
  for (const x of [12.86,15.94]) {
    box(x,-3.82,0,.18,.68,19.2,"steel_green");
    box(x,-4.2,0,.32,.08,19.2,"metal_dark");
    for (let z=-9.5; z<=9.5; z+=1.9) box(x,-2.69,z,.098,1.02,.098,"steel_green");
    solid(x,-2.14,0,.13,.08,19.2,"plastic_yellow");
    box(x,-2.7,0,.065,.065,19.2,"steel_green");
    box(x,-3.13,0,.12,.14,19.2,"steel_green");
  }
  for (let z=-9; z<=9; z+=3) box(14.4,-3.78,z,2.9,.55,.16,"metal_dark");
  for (const side of [-1,1]) {
    box(14.4,-4.49,side*9.35,3.68,.5,.7,"concrete");
    for (const x of [12.86,15.94]) {
      box(x,-4.24,side*9.35,.48,.08,.52,"metal");
      box(x,-8.37,side*9.32,.58,7.26,.76,"stone");
    }
  }
}

function shore(box, solid) {
  for (const side of [-1,1]) {
    box(16.5,-.26,side*36.5,9,.52,43,"sidewalk");
    box(12.4,-.26,side*12.5,.8,.52,5,"concrete");
    solid(16.12,.5,side*12.6,.2,1,4.8,"concrete");
  }
  solid(17.4,.77,-20.2,1.12,1.54,.67,"steel_green");
  box(17.4,.78,-19.84,.94,1.36,.05,"metal");
  box(17.4,1.18,-19.79,.4,.22,.05,"plastic_yellow");
  for (const x of [12.9,16.1]) box(x,2.26,-26,.16,4.52,.16,"metal");
  box(14.5,4.14,-26,4.5,1.8,.2,"steel_green");
  for (const x of [13.3,14.5,15.7]) {
    box(x,4.04,-26.12,.15,.82,.04,"line");
    for (const d of [-1,1]) box(x+d*.155,4.34,-26.124,.16,.21,.048,"line");
  }
  for (const z of [19,23,27,31]) {
    solid(18.4,.43,z,.68,.18,2.7,"concrete");
    for (const d of [-.91,.91]) box(18.4,.17,z+d,.52,.34,.36,"stone");
  }
  // The canopy is a distant landmark. The reverse angle and close bench belong to West Landing.
  for (let i=0; i<4; i++) {
    const x = 14 + i*4.2;
    box(x,4.68,40,4.2,.36,10,i%2 ? "car_9" : "steel_green");
    box(x,4.18,35.12,4.2,.64,.24,i%2 ? "car_10" : "car_1");
    for (const z of [35.4,44.4]) box(x-1.85,2.25,z,.22,4.5,.22,"metal_dark");
    box(x,1.32,41,3.52,2.64,3.8,i%2 ? "wall_a" : "wall_c");
  }
}

function geometry() {
  return [deck(-1), deck(1), group("railway_track", railway, "rail"), group("freight_train", freight),
    group("freight_district", freightDistrict),
    group("footbridge", footbridge, "walkway"), group("stone_benches", shore),
    ...[-1,1].map(side => ({ id: side<0 ? "steps_stairs" : "landing_stairs", type: "stairs",
      from: [14.4,-3.2,side*9.6], dir: [0,side], steps: 18, run: 5.4, rise: 3.2, width: 3.2, style: "steel" }))];
}

export function dress(api, ctx) {
  for (const piece of geometry()) {
    if (piece.type !== "dressing") continue;
    ctx.add({id:piece.id, tier:"base", room:"bridge", at:piece.parts[0].p, parts:piece.parts, colliders:piece.colliders || []});
  }
}
function aftermath({state}) {
  const add = [group("bridge_" + state, (box, solid) => {
    if (state === "barricaded") solid(17.5,.48,-18.4,2,.96,.55,"wood");
    else for (let i=0; i<8; i++) box(9+Math.sin(i*3),.035,-13-i*.8,.27,.05,.19,
      state === "overrun" ? "soot" : state === "looted" ? "cardboard" : "paper", i*.72);
  })];
  return {add, remove:[]};
}
export const states = {clean:{}, abandoned:aftermath, looted:aftermath, barricaded:aftermath, overrun:aftermath};

const views = [
  {eye:[22,15,-17],target:[6,-5.6,1],fov:53},
  {eye:[12.2,1.65,-16.5],target:[8,-1,4],fov:55},
  {eye:[8,2.6,-9.6],target:[6,-7,0],fov:52},
  {eye:[14.4,-1.56,-7.8],target:[12.8,-1.18,4],fov:55},
  {eye:[16,2.5,21.6],target:[12.6,1.1,16],fov:48},
  {eye:[11,-4.9,-6.6],target:[5,-8.4,0],fov:58},
  {eye:[13.3,2.8,11],target:[9,1.5,18.4],fov:52},
];

export function filmSet({place, day, scene, coaches, layout = {}}) {
  if (place !== "southport bridge") return null;
  const zone = layout.zones?.find(z => z.id === "bridge");
  const plan = {...layout, outdoor:true, category:"street",
    zones:[{...zone,id:"bridge",outdoor:true,at:[0,0],size:[40,108],furnish:false}],
    marks:layout.marks ?? [], doors:layout.doors ?? program.links};
  return {layout:plan, views, build(set) {
    set.world.prefabs = geometry();
    if ([50,51].includes(scene) && !coaches?.length) {
      for (const [i,x] of [-9,-5.4,-1.8,1.8,5.4,9].entries()) {
        set.world.prefabs.push({id:"coach_preview_"+(i+1),type:"kit_item",item:"bus",rotY:Math.PI,
          pos:[x,0,23],size:[2.55,3.5,12.5],params:{variant:"coach",state:"clean",city:"BEL",seed:i+1}});
      }
    }
    delete set.world.city;
    set.world.sky = {...set.world.sky, weather:day >= 57 ? "haze" : "clear"};
    set.world.fog = day >= 57 ? {near:4,far:42} : {near:32,far:64};
    set.road = {axis:"z",coord:0,width:21.6};
    for (const [id, [x,y,z]] of Object.entries({...points,bridge:points.steps})) {
      const face = z>0 ? Math.PI : 0;
      set.marks.set(id,{id,kind:id==="walkway" ? "door" : id==="bridge" ? "zone" : "point",
        zone:"bridge",x,y,z,stand:[x,z],face,facing:face});
    }
    set.openings = [{id:"walkway",kind:"opening",zone:"bridge",pos:points.walkway.slice(0,3),width:3.2,state:"open"}];
  }};
}
