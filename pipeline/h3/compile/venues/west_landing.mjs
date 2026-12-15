import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "west_landing", author: "codex-landing", status: "review", version: 1,
  types: ["west_landing"], sites: [],
  research: [
    "Fictional Bellhaven exterior for E047 scene 52. Dimensions follow the adjacent Southport Bridge set.",
    "A half-turn maps the bridge's west pavement to local coordinates (25 − x, 23 − z).",
    "The footpath arrives 3.2 m below grade. Eighteen steel steps lead up to a level 9 m wide forecourt.",
    "Four 2.7 m stone seats have paired stone feet, a low rear rest and a clear approach on the road side.",
    "There is 1.3 m between the benches. The story bench has no arm divider between Nell and Evan.",
    "The coach door faces the pavement. The white kerb break leads from the stop to the passenger queue.",
    "A clear road loop separates the coach from the footbridge stair and the market stands.",
    "Four adjoining market canopies cover the public counters and a sheltered pedestrian walk.",
    "A delivery path behind the stalls separates the trader's crates and return bins from passenger traffic.",
    "A side passage links the market service gate with the warehouse loading lane.",
    "The parapet, green steel balustrade and yellow rail carry through from the bridge reverse angle.",
  ],
};

const points = {
  bench: [7.22, 0, "Road side of the middle stone bench, with space to share the seat"],
  bus_stop: [13.82, 4.75, "Passenger side of the stopped coach"],
  entry: [10.6, 7.26, "Top of the stair from the low crossing"],
  market: [6.8, -12.95, "Public aisle under the striped canopy"],
  loading: [4.25, -22.4, "Deliveries behind the stalls and market service exit"],
  supplies: [2.5, -14.45, "Stack of produce crates beside the counter"],
  refuge: [4.45, -5.8, "Blind side of the raised planter"],
  turn: [24, -14, "Coach turnaround, reached from the roadway"],
};
export const marks = Object.fromEntries(Object.entries(points).map(([id,p]) => [id,p[2]]));
export const program = {
  rooms: [{id:"landing_zone", kind:"grounds", outdoor:true, furnish:false, rect:[-10,-26,40,12],
    words:["west landing","stone benches","coach stop","bus stop","footbridge steps","covered market","coach turn","market square"],
    marks:Object.entries(points).map(([id,[x,z,description]]) => [id,"point",(x+10)/50,(z+26)/38,{description}])}],
  links:[{id:"entry",kind:"opening",between:["landing_zone","outside"],state:"open",width:3.2},
    {id:"service_exit",kind:"opening",between:["landing_zone","outside"],state:"open",width:3.6}],
};

const colors = resolvePalette(palette,"BEL",47);
function group(id, draw, setFeature) {
  const parts=[], colliders=[];
  function box(x,y,z,w,h,d,slot,r=0) {
    const p=[x,y,z], s=[w,h,d];
    parts.push({k:"box",p,s,c:colors[slot],...(r?{r}:{})});
    return {p,s};
  }
  draw(box,(...args)=>colliders.push(box(...args)));
  return {id,type:"dressing",cut:"keep",parts,colliders,...(setFeature?{setFeature}:{})};
}

function bench(z,i) {
  return group("stone_bench_"+i,(box,solid)=>{
    solid(6.6,.43,z,.68,.18,2.7,"concrete");
    for (const d of [-.91,.91]) box(6.6,.17,z+d,.52,.34,.36,"stone");
    solid(6.315,.71,z,.11,.38,2.58,"stone");
    box(6.315,.92,z,.14,.04,2.62,"concrete");
    box(6.953,.43,z-1.03,.026,.078,.32,"metal_dark");
    if (i===0 || i===3) {
      box(6.68,.56,z+.86,.4,.08,.56,i?"car_2":"olive");
      box(6.68,.629,z+.84,.36,.058,.46,"canvas");
    }
  },"bench");
}

function square(box,solid) {
  box(8.5,-.26,-13.5,9,.52,43,"sidewalk");
  box(-15,-.42,-13.5,38,.8,43,"concrete");
  box(25,-.26,-10.5,24,.52,41,"asphalt");
  box(25,-.31,-40.5,24,.62,19,"asphalt");
  box(49,-.29,-10,24,.54,50,"sidewalk");
  for (let x=16; x<35; x+=3.6)
    for (const z of [-26,-20,-14,-8,1,7]) box(x+1.8,.014,z,.115,.022,2.6,"line");
  for (let i=0;i<18;i++) {
    const a=(i+.5)*Math.PI/18;
    box(25+8*Math.cos(a),.017,-13-8*Math.sin(a),1.19,.024,.16,"plastic_yellow",a-Math.PI/2);
  }
  for (let i=0;i<12;i++) box(13.6+i,.017,7.8,.57,.025,2.2,"line");
  for (const [z,d] of [[-11,27],[7,2]]) box(12.92,.065,z,.16,.13,d,"stone");
  for (const z of [-9.8,5.1]) {
    solid(4.7,.35,z,1.34,.7,3.2,"stone");
    box(4.7,.76,z,1.44,.12,3.3,"wall_a");
    for (let i=0;i<7;i++) box(4.64+.24*Math.cos(i),1+i%3*.145,z-1.24+i*.41,.79,.45+i%3*.27,.46,
      ["leaf_dark","leaf_a","leaf_b"][i%3],i*.45);
  }
  for (const z of [-8.6,5.3]) {
    solid(12.45,2.85,z,.13,5.7,.13,"metal_dark");
    box(13.25,5.64,z,1.47,.12,.14,"metal");
    box(14,5.48,z,.98,.2,.47,"metal_dark");
    box(14,5.356,z,.84,.048,.4,"lamp_glow");
  }
  box(12.45,2.85,5.19,.85,.98,.08,"car_2");
  box(12.45,2.85,5.135,.59,.55,.03,"line");
  box(12.45,2.94,5.107,.46,.2,.026,"car_2");
  for (const x of [12.26,12.64]) box(x,2.56,5.102,.1,.16,.032,"metal_dark");
}

function crossing(box,solid) {
  for (const x of [8.02,12.81]) solid(x,.52,10.78,1.12,1.04,5.56,"concrete");
  box(10.6,-3.34,23,3.2,.28,19.2,"metal");
  for (const x of [9.06,12.14]) {
    for (let z=13.5;z<33;z+=1.9) box(x,-2.69,z,.098,1.02,.098,"steel_green");
    box(x,-2.14,23,.13,.08,19.2,"plastic_yellow");
    box(x,-2.7,23,.065,.065,19.2,"steel_green");
    for (let i=0;i<9;i++) {
      const z=8.3+i*.6, y=-(i+.5)*3.2/9;
      box(x,y+.52,z,.085,1.04,.085,"steel_green");
      box(x,y+1.06,z,.115,.065,.62,"plastic_yellow");
    }
  }
  for (const z of [8.3,13.1]) for (const x of [8.75,12.45]) box(x,.42,z,.15,.84,.15,"metal_dark");
  box(25,-.54,48,24,1.08,24,"asphalt");
  box(17,-6.4,39,85,12.8,2,"wall_c");
  box(10.6,-.22,49,7.2,.44,22,"sidewalk");
  for (const [i,x] of [-9,1,11,21,31,41].entries()) {
    const h=[14,8,5,11,9,16][i];
    box(x,h/2,48+i%3,9.9,h,8,i%2?"wall_b":"chimney");
    for (let y=2;y<h;y+=3) box(x,y,43.93+i%3,7.8,1,.14,"glass_dark");
    box(x,h+.18,48+i%3,10,.36,8.3,"metal_dark");
  }
  for (const x of [9.06,12.14]) for (let i=0;i<9;i++) {
    const z=32.9+i*.6, y=-(8.5-i)*3.2/9;
    box(x,y+.52,z,.085,1.04,.085,"steel_green");
    box(x,y+1.06,z,.115,.065,.62,"plastic_yellow");
  }
  box(10.6,-12.34,23,92,.68,30,"soil");
  for (const z of [18.2,23,27.8]) {
    box(10.6,-11.9,z,90,.2,3.55,"metal_dark");
    for (const dz of [-.72,.72]) box(10.6,-11.66,z+dz,90,.28,.12,"chrome");
  }
  for (let i=0;i<6;i++) {
    const x=32-i*13;
    box(x,-9.4,23,12.25,2.3,2.88,i%2?"car_1":"rust");
    box(x,-8.175,23,12.45,.15,3.06,"metal");
    for (const dx of [-4.8,4.8]) box(x+dx,-11.1,23,2.2,1.4,1.94,"tire");
  }
  box(-11,.4,9.3,36,.8,2.6,"wall_c");
}

function market(box,solid) {
  for (let i=0;i<4;i++) {
    const x=11-i*4.2, shade=i%2?"car_10":"car_1";
    box(x,4.68,-17,4.2,.36,10,i%2?"car_9":"steel_green");
    box(x,4.18,-12.12,4.2,.64,.24,shade);
    for (let j=0;j<7;j++) box(x-1.8+j*.6,3.775,-12.12,.6,.17,.22,j%2?"sign":shade);
    for (const z of [-12.4,-21.4]) solid(x+1.85,2.25,z,.22,4.5,.22,"metal_dark");
    solid(x,1.32,-18,3.52,2.64,3.8,i%2?"wall_a":"wall_c");
    box(x,1.73,-16.04,3.04,1.39,.12,"door");
    box(x,2.66,-15.83,3.34,.12,.61,shade);
    solid(x,.49,-15.65,3.28,.98,.88,"wood");
    box(x,1.013,-15.65,3.36,.066,.93,"wood_light");
    for (let j=0;j<=i;j++) {
      const u=x-1.18+.75*j;
      box(u,1.163,-15.6,.66,.234,.56,j%2?"cardboard":"trunk");
      for (let k=0;k<3;k++) box(u-.19+k*.19,1.338,-15.58,.158,.116,.26,["plastic_orange","leaf_b","car_1"][i%3]);
    }
    box(x,4.43,-14.8,1.48,.14,.26,"lamp_glow");
  }
}

function skyline(box) {
  for (const side of [-1,1]) for (let i=0;i<7;i++) {
    const x=side===1?44:-10-i%2*2, z=-30+i*9.5, h=[8,16,11,6.7,12,9,15][i];
    box(x,h/2,z,9,h,9.35,i%3===0?"chimney":"wall_b");
    box(x,h+.12,z,9.22,.24,9.44,"roof_pitch");
    for (let y=2.8;y<h;y+=3.3) {
      box(x-4.55*side,y,z,.1,1.45,7.84,"glass_dark");
      for (const d of [-2,0,2]) box(x-4.65*side,y,z+d,.1,1.46,.095,"metal");
    }
  }
  for (let i=0;i<9;i++) {
    const x=-10+i*6.8, h=10+i*5%14;
    box(x,h/2,-33,6.65,h,6,i%2?"wall_a":"wall_c");
    for (let y=3;y<h;y+=3) box(x,y,-29.93,5,1.51,.14,"glass_dark");
  }
  for (const z of [-8.3,1.5,9]) {
    box(-3,1.7,z,.29,3.4,.29,"trunk");
    for (let i=0;i<7;i++) box(-3+Math.sin(i)*1.24,4+.67*Math.cos(i*2),z+Math.cos(i)*1.15,
      2.28,2+.35*Math.sin(i),1.77,["leaf_a","leaf_b","leaf_dark"][i%3],i*.63);
  }
}

function geometry() {
  return [group("landing_square",square),group("low_bridge",crossing,"walkway"),
    group("covered_market",market),group("market_district",skyline),...[4,0,-4,-8].map(bench)];
}
export function dress(api,ctx) {
  for (const p of geometry()) ctx.add({id:p.id,room:"landing_zone",tier:"base",at:p.parts[0].p,parts:p.parts,colliders:p.colliders});
}
function statePatch({state}) {
  const debris = group("landing_"+state,box=>{
    if (state==="barricaded") {
      for (let i=0;i<4;i++) box(10.6,.16+i*.32,7.88,3.3,.29,.27,"wood");
    } else for (let i=0;i<9;i++) box(8.35+Math.cos(i),.025,-8+i*1.48,.32,.035,.22,
      state==="overrun"?"soot":state==="looted"?"cardboard":"paper",i*.78);
  });
  return {add:[debris],remove:[]};
}
export const states = {clean:{},abandoned:statePatch,looted:statePatch,barricaded:statePatch,overrun:statePatch};

const views = [
  {eye:[19.1,7.4,10.9],target:[7.9,1,-3.5],fov:54},
  {eye:[10.8,1.7,4.5],target:[6.68,.94,-.62],fov:48},
  {eye:[8.56,1.17,-1.43],target:[6.8,.82,.08],fov:35},
  {eye:[8.18,1.64,-3.45],target:[13.9,1.36,4.12],fov:53},
  {eye:[10.58,2.11,5.51],target:[10.6,-1.9,14.1],fov:53},
];

export function filmSet({place,layout,coaches}) {
  if (place!=="west landing") return null;
  const plan={...layout,category:"street",outdoor:true,
    zones:layout.zones.map(z=>({...z,outdoor:true,at:[10,0],size:[12,16],furnish:false}))};
  return {layout:plan,views,build(set) {
    const out=set.world.prefabs=geometry();
    out.push({id:"landing_steps",type:"stairs",from:[10.6,-3.2,13.4],dir:[0,-1],steps:18,run:5.4,rise:3.2,width:3.2,style:"steel"});
    out.push({id:"opposite_steps",type:"stairs",from:[10.6,-3.2,32.6],dir:[0,1],steps:18,run:5.4,rise:3.2,width:3.2,style:"steel"});
    if (!coaches?.length) out.push({id:"coach_preview_6",type:"kit_item",item:"bus",pos:[16,0,0],
      size:[2.55,3.5,12.5],params:{variant:"coach",state:"clean",city:"BEL",seed:6}});
    set.road={axis:"z",coord:16,width:3.6};
    for (const [id,[x,z]] of Object.entries(points)) {
      const face=id==="bench"?Math.PI/2:id==="bus_stop"?-Math.PI/2:Math.PI;
      set.marks.set(id,{id,zone:"landing_zone",kind:id==="entry"?"door":"point",x,z,stand:[x,z],face,facing:face});
    }
    set.openings=[{id:"entry",kind:"opening",zone:"landing_zone",pos:[10.6,0,8],width:3.2,state:"open"}];
  }};
}
