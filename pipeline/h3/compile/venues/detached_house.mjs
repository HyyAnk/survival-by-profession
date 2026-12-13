// A family of amateur sailors and gardeners. The red boat turns up in the
// holiday pictures, on the landing and as a model over the guest bed.
import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };

export const meta = {
  id: "detached_house", author: "codex-pilot-house", status: "review", version: 1,
  types: ["houses","detached_house"], sites: [],
  research: [
    "References for adjacency and scale, Architectural Designs 623644DJ and Houseplans 51-1377.",
    "https://www.architecturaldesigns.com/house-plans/3-bedroom-traditional-farmhouse-house-plan-with-2-car-garage-623644dj",
    "https://www.houseplans.com/plan/2216-square-feet-3-bedroom-2-5-bathroom-2-garage-farmhouse-sp355847",
    "Original layout on a 14.8 × 9.9 m footprint with 3.2 m storeys and a partial basement.",
    "Street visitors use a glazed 3.6 × 2.7 m storm porch with a seat for taking off boots.",
    "A 3.6 m stair hall leaves a side passage along the stacked flights. Interior leaves are 0.94 × 2.1 m.",
    "The 5.6 × 5.1 m sitting room gathers the family around a hearth, holiday gallery and books.",
    "Dinner is served at a four-place table by the rear garden door, away from the sink and range.",
    "The 5.6 × 6.6 m attached garage has a single rolling door, short hatchback and deep workbench.",
    "A laundry with two front loaders and a wash basin buffers the car bay from the rest of the house.",
    "An independent service exit leads to the fenced vegetable garden, potting shed and alley gate.",
    "Three upstairs bedrooms have separate sleeping, reading and work corners, with a private bath off the double.",
    "The shared bath sits above the porch. The roof hatch and bedding cache are in the walk-in eaves.",
    "The basement preserves and water reserve share space with a mending bench below the living room.",
  ],
};

const room = (id, kind, floor, rect, names, row = "front") => {
  const words = names.split("|");
  // All furniture is authored here. The stock room pass would add office PCs and filing cabinets.
  return { id, kind, floor, rect, row, name: words[0], words, furnish: false, marks: [], components: [],
    ...(kind === "grounds" ? {} : { building: id === "shed" ? "outbuilding" : "house" }) };
};
const core = [-1.8, 2.7, 1.8, 9.9];
const rooms = [
  room("porch", "entry", 0, [-1.8,0,1.8,2.7], "front porch|vestibule|front stoop|storm porch|front door|porch steps|entryway"),
  room("hall", "stair_core", 0, core, "entrance hall|stairs|stairwell|front hall|main staircase|foyer|downstairs landing"),
  room("living", "living", 0, [-7.4,0,-1.8,5.1], "living room|lounge|sitting room|family room|drawing room|fireplace|front room"),
  room("kitchen", "kitchen", 0, [-7.4,5.1,-1.8,9.9], "kitchen|dining room|breakfast nook|eat-in kitchen|dining table|kitchen diner|back door", "back"),
  room("garage", "garage", 0, [1.8,0,7.4,6.6], "attached garage|car bay|garage door|garage workshop|family car|workbench|driveway"),
  room("laundry", "utility", 0, [1.8,6.6,7.4,9.9], "laundry room|utility room|mudroom|wash house|back entrance|boot room|washing machine","back"),
  room("garden", "grounds", 0, [-7.4,9.9,7.4,17.1], "back yard|backyard|back garden|vegetable patch|garden fence|garden gate|patio","back"),
  room("shed", "storage", 0, [2.8,17.1,7.4,20.7], "garden shed|tool shed|potting shed|garden store|outbuilding|potting bench","back"),
  room("landing", "stair_core", 1, core, "upstairs landing|upper hallway|top of the stairs|upstairs hall|upper landing|stair head","back"),
  room("primary", "bedroom", 1, [-7.4,0,-1.8,5.4], "main bedroom|master bedroom|parents' room|primary bedroom|double bedroom|owner's suite|bedroom one"),
  room("ensuite", "bathroom", 1, [-7.4,5.4,-4.6,9.9], "en suite|ensuite|private bathroom|master bath|primary bathroom|shower room","back"),
  room("attic", "loft", 1, [-4.6,5.4,-1.8,9.9], "attic|loft|attic hatch|eaves|attic hideout|roof access|loft hatch","back"),
  room("studio", "bedroom", 1, [1.8,0,7.4,4.95], "second bedroom|artist's bedroom|kids' room|bedroom two|child's room|teenager's bedroom|art desk"),
  room("guest", "bedroom", 1, [1.8,4.95,7.4,9.9], "guest bedroom|spare room|third bedroom|guest room|box room|bedroom three|spare bed","back"),
  room("bath", "bathroom", 1, [-1.8,0,1.8,2.7], "family bathroom|shared bathroom|upstairs bath|bathroom|bathtub|loo|toilet"),
  room("cellar_steps", "stair_core", -1, core, "cellar stairs|basement stairwell|basement steps|cellar landing|bottom of the stairs|lower landing"),
  room("basement", "storage", -1, [-7.4,2.7,-1.8,9.9], "basement|cellar|cold store|root cellar|canning shelves|basement workshop|storm shelter","back"),
];
const byId = Object.fromEntries(rooms.map(r => [r.id,r]));
const door = (id,a,b,at,options={}) => ({id,between:[a,b],at,width:.94,height:2.1,kind:"hinged",state:"closed",...options});
const links = [
  door("front_door","porch","outside",0,{wall:"back",glass:true,width:1}),
  door("storm_door","porch","hall",0,{glass:true}), door("lounge_door","living","hall",3.32),
  door("dining_door","living","kitchen",-3.12,{kind:"double",width:1.7}),
  door("kitchen_door","kitchen","hall",9.28), door("patio_door","kitchen","garden",-5.95,{glass:true}),
  door("garage_shutter","garage","outside",5.68,{wall:"back",kind:"roller",width:2.95,height:2.4}),
  door("fire_door","garage","laundry",3.18), door("wash_door","laundry","hall",7.8),
  door("service_door","laundry","garden",4.2), door("shed_door","shed","garden",4.45),
  door("alley_gate","garden","outside",-4.8,{wall:"front",width:1.2}),
  door("main_door","primary","landing",3.32), door("private_door","ensuite","primary",-6.38),
  door("loft_door","attic","landing",9.28), door("studio_door","studio","landing",4.24),
  door("guest_door","guest","landing",6.35), door("bath_door","bath","landing",.12),
  door("cellar_door","basement","cellar_steps",3.32),
];
const win = (room,wall,at,w=1.5,h=1.18) => ({id:room+"_"+wall+"_window",room,wall,at,w,h});
const windows = [
  {...win("porch","back",-1.08,.65),id:"porch_west_window"},{...win("porch","back",1.08,.65),id:"porch_east_window"},
  win("living","back",-4.5,2.45),win("living","left",3.7,1.35),
  win("kitchen","left",7.7,1.6), win("garage","right",4.05,1.45,.84),
  win("laundry","right",8.35,1.35),win("shed","front",5.5,1.6),
  win("primary","back",-4.5,2.1),win("studio","back",4.45,1.8),win("guest","right",7.4,1.7),
  win("bath","back",0,1.16,.65),win("ensuite","left",7.5,1,.75),win("attic","front",-3.18,.85),
  win("landing","front",.5,1.42),
];
export const program = {
  site:{buildings:[{id:"house",rect:[-7.4,0,7.4,9.9]},{id:"outbuilding",rect:[2.8,17.1,7.4,20.7]}]},
  storeyHeight:3.2, underground:true, rooms, links, windows,
  verticalLinks:[{id:"cellar_flight",kind:"stairs",between:["cellar_steps","hall"]},
    {id:"family_flight",kind:"stairs",between:["hall","landing"]}],
};

export const marks = {};
function spot(room,id,x,z,description) {
  const {rect:[a,b,c,d],row,marks:list} = byId[room];
  list.push([id,"point",(x-a)/(c-a),row === "back" ? (z-b)/(d-b) : (d-z)/(d-b)]);
  marks[id] = description;
}
function threshold(room,id,wall,at,entrance=false) {
  const [a,b,c,d] = byId[room].rect;
  const x = wall === "left" ? a+.86 : wall === "right" ? c-.86 : at;
  const z = wall === "back" ? b+.86 : wall === "front" ? d-.86 : at;
  spot(room,"brace_"+id,x,z,"Inside position for boarding the "+id.replaceAll("_"," "));
  if (entrance) spot(room,"entry_"+id,x,z,"Approach to the "+id.replaceAll("_"," "));
}
for (const {id,between:[a,b],wall,at} of links) {
  const [x,z,X,Z] = byId[a].rect, other = byId[b]?.rect;
  threshold(a,id,wall ?? (x===other[2] ? "left" : X===other[0] ? "right" : z===other[3] ? "back" : "front"),at,b==="outside" || b==="garden");
}
for (const w of windows) threshold(w.room,w.id,w.wall,w.at);
spot("porch","street_exit",0,1.13,"Look out through the storm porch to the drive");
spot("garage","car_access",4.12,3.3,"Driver side of the family hatchback");
spot("garage","tool_bench",2.99,3.56,"Repair bench and hand tools");
spot("garden","fence_escape",-4.8,16,"Alley exit through the rear fence");
spot("kitchen","pantry_cache",-5.9,6.5,"Staples beside the refrigerator");
spot("landing","high_ground",.8,8.96,"Look down over the gallery rail");
spot("hall","stair_choke",.76,4.06,"Narrow passage beside the stair flight");
spot("attic","attic_hideout",-3.47,7.42,"Bedding recess behind the eaves trunks");
spot("attic","roof_hatch",-2.58,6.65,"Pull-down ladder to roof hatch");
spot("basement","supply_stash",-5.7,8.84,"Canned fruit and emergency water reserve");
spot("shed","potting_tools",3.95,19.62,"Hand tools beside the seed trays");

// Programme pieces participate in camera placement, collision and P0e interactions.
function fit(room,kind,id,x,z,turn=0,size,material,y=0) {
  const r = byId[room];
  r.components.push({kind,id,at:[x,y,z],turn,...(size && {size}),...(material && {material})});
}
fit("porch","chair","boot_seat",.5,1.75,1);
fit("porch","table","shoe_bench",3.06,1.52,3,[1.26,.48,.53],"wood");
fit("living","sofa","chesterfield",1.97,4.42,2,[2.12,.89,.96],"car_9");
fit("living","chair","reading_chair",.56,3.59,1,undefined,"car_5");
fit("living","table","coffee_table",2.42,2.95,0,[1.26,.46,.65],"wood_stock");
fit("living","paper","album",2.14,2.97,0,undefined,undefined,.46);
fit("living","shelf","novels",4.78,.31);
fit("living","ac","air",5.45,1.55,3,undefined,undefined,2.36);
fit("kitchen","fridge","icebox",.57,.57);
fit("kitchen","basin","sink",.45,2.39,1,[.93,.92,.59]);
fit("kitchen","table","dining",3.48,2.76,1,[1.7,.77,.87],"wood_light");
for (const x of [2.65,4.31]) for (const z of [2.22,3.27])
  fit("kitchen","chair","seat_"+Math.round(x*10)+"_"+Math.round(z*10),x,z,x<3 ? 1 : 3);
fit("kitchen","bottle","water",3.49,2.57,0,undefined,undefined,.77);
fit("garage","table","bench",.55,3.15,1,[2.45,.91,.78],"wood");
fit("garage","cabinet","spares",.48,1.02,1,[1.19,1.88,.58],"metal_dark");
fit("garage","carton","parts",.51,3.95,1,undefined,undefined,.91);
fit("laundry","basin","laundry_sink",4.93,.37,0,[.87,.94,.59]);
fit("laundry","cabinet","linen",4.73,2.89,2,[1.22,2.09,.62],"steel_green");
fit("laundry","carton","wash_powder",.7,2.8);
fit("garden","table","picnic",10.85,3.3,0,[2,.8,.94],"wood_light");
fit("garden","chair","patio_seat",10.36,4.2,2);
fit("garden","chair","folding_seat",11.4,2.4);
fit("shed","table","potting",.56,2.04,1,[2.12,.9,.76],"wood");
fit("shed","cabinet","compost",4.14,1.6,3,[1.58,1.83,.56],"steel_green");
fit("shed","carton","seed_box",.52,1.54,0,undefined,undefined,.9);
fit("primary","bed","double",1.38,2.65,1,[1.93,.67,2.12],"car_9");
fit("primary","cabinet","wardrobe",5.14,1.34,3,[1.92,2.21,.7],"wood_stock");
fit("primary","table","nightstand",.65,1.17,0,[.74,.59,.58],"wood_light");
fit("primary","bottle","bedside_water",.72,1.17,0,undefined,undefined,.59);
fit("primary","chair","vanity_stool",3.08,4.6,2);
fit("studio","bed","single",4.65,1.37,0,[1.19,.63,2.06],"car_5");
fit("studio","table","art_desk",1.87,.61,0,[1.83,.78,.74],"wood_light");
fit("studio","computer","display",1.5,.56,0,undefined,undefined,.78);
fit("studio","paper","sketch",2.4,.66,0,undefined,undefined,.78);
fit("studio","chair","desk_seat",1.9,1.39,2);
fit("studio","shelf","paint",3.84,4.62,2,[1.52,1.72,.4],"car_2");
fit("guest","bed","daybed",3.38,4.06,3,[1.28,.59,1.96],"car_2");
fit("guest","cabinet","coats",1.21,4.46,2,[1.3,1.95,.65],"wood");
fit("guest","table","writing_desk",3.7,.55,0,undefined,"wood_stock");
fit("guest","chair","writer",3.82,1.35,2);
fit("guest","paper","letter",3.93,.58,0,undefined,undefined,.75);
fit("bath","toilet","wc",3.01,.53);
fit("bath","basin","vanity",3.24,1.83,3);
fit("ensuite","toilet","wc",.49,1.93,1);
fit("ensuite","basin","vanity",2.45,1.65,3);
fit("attic","bed","camp_bed",.79,2.07,0,[1.03,.36,1.92],"canvas");
fit("attic","carton","trunk",.52,3.93);
fit("attic","carton","linens",.49,.47);
fit("basement","stocked_rack","preserves",.63,4.36,1,[1.78,1.97,.72],"wood");
fit("basement","table","repair_table",2.91,6.59,2,[2.39,.92,.81],"wood_light");
fit("basement","chair","stool",3.64,5.73);
fit("basement","cabinet","locker",4.99,3.38,3,[1.57,2.14,.66],"steel_green");
fit("basement","carton","rations",.52,5.94);
fit("basement","carton","woolens",.98,6.55);
fit("basement","bottle","drinking_water",2.28,6.52,0,undefined,undefined,.92);
for (const id of ["hall","landing","cellar_steps"]) fit(id,"socket","switch",3.463,2.47,3,[.228,.18,.05],"plastic_white",1.13);

const C = palette.slots;
function box(x,y,z,w,h,d,slot) {
  return {k:"box",p:[x,y,z],s:[w,h,d],c:C[slot]};
}
function group(room,id,parts,colliders=[]) {
  return {id:room+"_"+id,room,parts,colliders,at:parts[0].p,tier:"base"};
}

// All offsets use the inside face. The sky, dunes and three faceless silhouettes
// occupy separate depth planes inside the frame, so the prints survive close-ups.
function picture(put,w,theme) {
  put(0,0,.025,w,.64,.05,"wood_stock");
  put(0,0,.062,w-.06,.58,.024,"paper");
  put(0,.078,.085,w-.15,.315,.022,"glass");
  put(0,-.132,.085,w-.15,.105,.022,"car_9");
  put(-w*.22,.146,.105,.086,.086,.018,"lamp_glow");
  if (theme===0) {
    [0,1,2].forEach(i=>{
      const x=(i-1)*w*.158, h=[.16,.246,.2][i];
      put(x,h/2-.185,.107,.087,h,.022,["car_1","car_11","car_5"][i]);
      put(x,h-.145,.107,.068,.08,.022,"leather");
    });
  } else {
    put(.015,-.09,.108,w*.5,.07,.024,"car_1");
    put(0,.071,.108,.027,.252,.024,"wood_stock");
    for (let i=0;i<4;i++) put(.04+i*.042,.058-i*.033,.11,.041,.222-i*.066,.02,"paper");
  }
}
function towel(put,w,slot) {
  put(0,.23,.07,w,.048,.054,"chrome");
  put(0,-.07,.112,w*.77,.56,.03,slot);
  for (const y of [-.22,-.275]) put(0,y,.137,w*.72,.026,.02,"paper");
}
function pegboard(put,w,slot) {
  put(0,0,.029,w,.53,.058,"wood");
  for (const y of [-.105,.09]) {
    put(0,y,.13,w-.035,.035,.145,"wood_light");
    for(let i=-1;i<=1;i++){
      const x=i*w*.24, h=.104+(i+1)*.016;
      put(x,y+.018+h/2,.133,.086,h,.092,[slot,"car_5","glass_bottle"][i+1]);
      put(x,y+.03+h,.133,.062,.024,.06,"paper");
    }
  }
}
function timepiece(put,w,tone) {
  put(0,0,.052,.48,.56,.104,"wood_stock");
  put(0,0,.114,.41,.49,.02,"paper");
  for (const side of [-1,1]) {
    put(.167*side,0,.132,.04,.018,.016,tone);
    put(0,.207*side,.132,.018,.04,.016,tone);
  }
  put(0,.076,.133,.023,.17,.018,"soot");
  put(.057,0,.155,.137,.018,.018,"soot");
  put(0,0,.175,.043,.043,.022,"brass");
}
function books(put,w,tone) {
  put(0,-.14,.144,w,.05,.288,"wood_stock");
  const bindings = ["car_2","paper",tone,"leather","car_9","canvas","car_8"];
  for (const [i,color] of bindings.entries()) {
    const h=.218+(i*3%5)*.026, x=(i-3)*w*.101;
    put(x,h/2-.115,.15,w*.09,h,.186,color);
    put(x,.015,.252,w*.083,.02,.018,"brass");
  }
}
function hooks(put,w,tone) {
  put(0,.126,.031,w,.125,.062,"wood");
  for (const i of [-1,0,1]) {
    put(i*w*.316,.13,.108,.034,.038,.092,"brass");
    put(i*w*.316,.15,.167,.044,.08,.026,"brass");
  }
  put(-w*.316,-.106,.19,.14,.484,.02,tone);
  put(-w*.316,-.27,.212,.125,.042,.024,"paper");
}
function landscape(put,w,tone) {
  put(0,0,.03,w,.53,.06,"wood");
  put(0,.09,.072,w-.08,.28,.024,"glass_clear");
  put(0,-.14,.072,w-.08,.18,.024,tone);
  for (const [i,h] of [.16,.31,.21,.26].entries())
    put((i-1.5)*w*.158,h/2-.119,.096,w*.158-.002,h,.024,i%2?"leaf_dark":"leaf_b");
  put(w*.324,.136,.112,.083,.083,.032,"car_5");
}
function hangingTools(put,w) {
  put(0,0,.03,w,.56,.06,"metal_dark");
  for(const i of [-1,0,1]){
    const x=i*w*.25;
    put(x,-.081,.09,.052,.262,.06,i ? "wood_light":"car_1");
    put(x,.115,.09,i===0?.052:.158,.13,.06,"chrome");
  }
}
const family = (put,w)=>picture(put,w,0);
const sailing = (put,w)=>picture(put,w,1);
const wallSets = {
  garage:[hangingTools,timepiece,hooks,pegboard], shed:[hooks,hangingTools,pegboard],
  kitchen:[timepiece,pegboard,hooks,books], basement:[pegboard,hangingTools,hooks,timepiece],
  cellar_steps:[hooks,pegboard,hangingTools], porch:[hooks,family,sailing],
  hall:[family,timepiece,landscape,hooks,sailing],landing:[sailing,books,timepiece,landscape,family],
  living:[family,sailing,landscape],primary:[landscape,family,books,hooks,timepiece],
  studio:[sailing,books,timepiece,landscape,hooks],guest:[books,landscape,sailing,timepiece,hooks],
  attic:[hooks,landscape,books,timepiece],laundry:[towel,hooks,pegboard],
  bath:[towel,hooks],ensuite:[hooks,towel],
};
function decorateFace(api,ctx,F,sequence) {
  const {room,wall}=F, R=api.rng(api.hash32(ctx.seed+":"+F.key));
  if (wall.startsWith("backing_")) return;
  const glass=windows.filter(w=>w.room===room && w.wall===F.side);
  const furniture=[...ctx.feet,...ctx.world.components.filter(c=>c.room===room && c.kind==="fridge")
    .map(c=>({x:c.at[0],z:c.at[2],y:c.at[1],hw:c.size[0]/2,hd:c.size[2]/2,h:c.size[1]}))];
  if(room==="attic") furniture.push({x:-2.19,z:6.63,y:0,hw:.09,hd:.37,h:2.9});
  if((room==="bath" || room==="ensuite") && F.side==="right") return;
  const tone = ["car_2","car_9","car_1","car_5"][Math.floor(R()*4)];
  for (const [i,span] of F.spans.entries()) {
    const length = span.x1-span.x0;
    if (length < 1.05) continue;
    const count = Math.ceil(length/4.5);
    for(let j=0;j<count;j++) {
      const width=Math.min(length/count-.39,.75+R()*.46);
      const mid=span.x0+(j+.5)*length/count;
      const u=[0,.29,-.29,.59,-.59].map(t=>mid+t).find(x=>
        x-width/2>Math.max(span.x0+.13,F.corners[0]+.38) && x+width/2<Math.min(span.x1-.13,F.corners[1]-.38) &&
        glass.every(w=>Math.abs(w.at-x)>(w.w+width)/2+.08) && api.wallFree(F,x,width/2,1.21,1.95,furniture));
      if(u===undefined) continue;
      const parts=[];
      const put=(x,y,off,w,h,d,slot)=>parts.push(api.faceBox(F,u+x,1.62+y,off,w,h,d,C[slot]));
      const n=sequence.get(room) ?? 0;
      const options=wallSets[room];
      options[n%options.length](put,width,tone);
      sequence.set(room,n+1);
      api.markUsed(ctx.used,wall,u-width/2-.07,u+width/2+.07,1.16,2.06);
      ctx.add({...group(room,"wall_"+F.side+"_"+i+"_"+j,parts),wall,at:api.onFace(F,u,1.62,0)});
    }
  }
}


// The outdoor stage uses declared components even when the interior pool is absent.
for (const [id,x,z,len,turn] of [
  ["west",.22,3.58,6.76,1],["east",14.58,3.58,6.76,3],
  ["alley_west",1.01,7.03,1.45,0],["alley_east",6.81,7.03,6.18,0],
]) fit("garden","rail",id,x,z,turn,[len,1.41,.12],"wood_stock");
fit("garden","bottle","lemonade",10.56,3.28,0,undefined,undefined,.8);

function vegetableBeds(api,ctx) {
  const R=api.rng(api.hash32(ctx.seed+":vegetables"));
  const parts=[box(-1.14,.016,13.6,7.17,.032,6.51,"grass"),box(-6.39,.016,13.99,.95,.032,5.68,"grass")];
  const colliders=[];
  for(const [i,x] of [-3.55,-1.51].entries()) {
    const z=12.42+i*.56;
    parts.push(box(x,.19,z,1.16,.31,2.54,"soil"));
    for(const s of [-1,1]) {
      parts.push(box(x+s*.63,.221,z,.1,.376,2.76,"wood_light"));
      parts.push(box(x,.221,z+s*1.325,1.16,.376,.11,"wood"));
    }
    colliders.push({p:[x,.22,z],s:[1.36,.38,2.76]});
    for (let j=0;j<5;j++) for(const column of [-1,1]) {
      const X=x+column*.265+(R()-.5)*.115, Z=z+(j-2)*.478+(R()-.5)*.054;
      const h=.18+R()*.26;
      parts.push(box(X,.345+h/2,Z,.095,h,.092,"leaf_dark"),
        box(X-.112,.315+h,Z,.202,.084,.19,"leaf_b"),
        box(X+.103,.35+h,Z+.014,.185,.096,.157,"leaf_a"),
        box(X,.438+h,Z,.135,.11,.096,i ? "leaf_c" : "car_1"));
    }
  }
  for(let i=0;i<8;i++) parts.push(box(1.24-.061*(i%3),.05,10.94+i*.75,1.23,.036,.61,"stone"));
  return group("garden","vegetables",parts,colliders);
}

function gardenEdges() {
  const parts=[box(5.1,3.14,18.9,4.9,.19,3.93,"steel_green"),
    box(5.1,2.77,16.94,4.68,.17,.22,"wood_stock")];
  for(const x of [-7.035,7.035]) for(const y of [.39,1.09])
    parts.push(box(x,y,13.49,.085,.096,6.77,"wood"));
  for(let j=0;j<23;j++) for(const x of [-6.945,6.945])
    parts.push(box(x,.67,10.28+j*.292,.095,1.34,.253,j%3 ? "wood_light" : "wood"));
  for(const x of [3.03,6.73]) parts.push(box(x,1.38,16.76,.16,2.76,.15,"wood"));
  for(const x of [-.44,.35,1.14]) {
    parts.push(box(x,.946,10.227,.104,1.82,.099,"wood"),
      box(x,1.73,10.15,.41,.28,.23,"leaf_b"),box(x+.07,1.36,10.163,.31,.24,.21,"leaf_c"));
  }
  return group("garden","trellis",parts);
}

function bedsideMirror(room) {
  const x=room==="bath"?1.658:-4.743,z=room==="bath"?1.83:7.05;
  return group(room,"mirror",[
    box(x,1.64,z,.058,.95,.794,"wood_stock"),box(x-.044,1.64,z,.03,.857,.702,"glass_shop"),
    box(x-.11,1.109,z,.221,.054,.782,"wood_light"),
    box(x-.11,1.217,z+.166,.086,.162,.089,"steel_green"),
    box(x-.11,1.31,z+.166,.05,.024,.052,"paper"),
    box(x-.11,1.196,z-.167,.081,.12,.094,"paper"),
  ]);
}

function benchGarden() {
  const parts=[];
  for(const [i,z] of [19.19,19.61,20.02].entries()) {
    parts.push(box(3.3,1.016,z,.221,.232,.215,"leaf_red"),
      box(3.3,1.153,z,.265,.042,.245,"chimney"),box(3.3,1.277,z,.036,.206,.033,"leaf_b"),
      box(3.247,1.351,z,.116,.076,.109,"leaf_c"),box(3.358,1.427,z,.119,.076,.081,i ? "leaf_b" : "car_5"));
  }
  return group("shed","seedlings",parts);
}

function hearth() {
  const p = [box(-6.98,.095,1.72,.56,.19,2.14,"stone"),
    box(-7.09,.56,1.72,.31,.74,1.06,"soot"),
    box(-6.975,1.1,1.72,.55,.16,2.15,"wood_stock")];
  for (const z of [1,2.44]) for (let i=0;i<5;i++)
    p.push(box(-7.01,.27+i*.164,z,.43,.16,.37,"chimney"));
  for(const z of [1.52,1.93]) p.push(box(-6.86,.285,z,.15,.19,.36,"trunk"));
  return group("living","hearth",p,[{p:[-6.98,.59,1.72],s:[.56,1.18,2.14]}]);
}
function appliances() {
  const parts=[];
  for(const x of [4.38,5.25]){
    parts.push(box(x,.475,7.166,.83,.95,.8,"plastic_white"),
      box(x,.438,7.589,.56,.56,.046,"metal"),box(x,.438,7.629,.45,.45,.034,"glass_dark"),
      box(x,.438,7.659,.37,.32,.026,"glass"),box(x,.845,7.584,.64,.09,.036,"metal_dark"),
      box(x+.18,.845,7.614,.14,.04,.024,"light_amber"));
  }
  parts.push(box(4.815,.992,7.19,1.8,.084,.89,"wood_light"));
  for (let i=0;i<3;i++) parts.push(box(5.13,1.076+i*.084,7.16,.56,.084,.43,["car_9","paper","car_5"][i]));
  return group("laundry","wash_pair",parts,[{p:[4.815,.51,7.19],s:[1.8,1.02,.89]}]);
}
function cooktop() {
  const p=[box(-6.91,.43,6.51,.65,.86,.84,"metal"),
    box(-6.56,.42,6.51,.05,.55,.69,"screen_off"),
    box(-6.51,.63,6.51,.05,.052,.58,"chrome"),box(-6.91,.89,6.51,.72,.06,.91,"metal_dark")];
  for (const x of [-7.18,-6.87]) for (const z of [6.34,6.68]) p.push(box(x,.935,z,.23,.03,.25,"tire"));
  return group("kitchen","range",p,[{p:[-6.91,.47,6.51],s:[.72,.94,.91]}]);
}
function wetArea(room) {
  const bath=room==="bath",x=bath?-1.12:-6.19,z=bath?1.17:9.15;
  const w=bath?.94:1.88,d=bath?1.88:1.04,h=bath?.51:.18;
  const p=[box(x,h/2,z,w,h,d,"plastic_white"),box(x,h+.012,z,w-.16,.024,d-.18,"glass_clear")];
  if(!bath) {
    p.push(box(x,1.17,9.74,.045,1.98,.06,"chrome"),box(x,2.15,9.55,.27,.07,.32,"metal"),
      {...box(x-.49,1.07,8.63,.88,1.78,.04,"glass"),o:.5});
  }
  return group(room,"wash",p,[{p:[x,h/2,z],s:[w,h,d]}]);
}
function hatch() {
  const p=[box(-2.52,2.98,6.63,1.08,.078,1.53,"wood_stock"),
    box(-2.52,2.92,6.63,.94,.042,1.39,"wood_light"),box(-2.52,2.86,7.18,.26,.078,.05,"metal_dark")];
  for(const z of [6.34,6.92]) p.push(box(-2.19,1.45,z,.064,2.9,.069,"wood_stock"));
  for(let i=0;i<10;i++) p.push(box(-2.19,.24+i*.274,6.63,.061,.055,.511,"wood_light"));
  return group("attic","pull_down",p,[{p:[-2.19,1.45,6.63],s:[.07,2.9,.65]}]);
}
function runner(room,x,z,w,d,tone) {
  const p=[box(x,.011,z,w,.022,d,tone)];
  for(const sign of [-1,1]) for(const shift of [.09,.16])
    p.push(box(x,.028,z+sign*(d/2-shift),w-.09,.012,.035,"paper"));
  return group(room,"runner",p);
}
function roomDressing(api,ctx,id) {
  const extras = { living:hearth, laundry:appliances, kitchen:cooktop, attic:hatch, bath:wetArea, ensuite:wetArea };
  if(extras[id]) ctx.add(extras[id](id));
  if(id==="garden") {
    ctx.add(vegetableBeds(api,ctx));
    ctx.add(gardenEdges());
  }
  if(id==="shed") ctx.add(benchGarden());
  if(id==="cellar_steps") ctx.add(group(id,"breaker",[
    box(-1.62,1.57,6.22,.14,.74,.57,"metal_dark"),
    box(-1.535,1.57,6.22,.03,.66,.49,"metal"),
    box(-1.504,1.57,6.37,.032,.2,.043,"car_1"),
  ]));
  if(id==="bath" || id==="ensuite") ctx.add(bedsideMirror(id));
  if(id==="hall" || id==="landing" || id==="cellar_steps") {
    ctx.add(group(id,"rocker",[
      box(1.62,1.236,5.17,.033,.114,.087,"car_9"),
      box(1.599,1.275,5.17,.012,.016,.043,"lamp_glow"),
    ]));
  }
  if(id==="garage") {
    const pos=[5.93,0,3.38];
    ctx.add({room:id,id:"family_car",tier:"base",at:pos,kit:api.kitItem("car",pos,[1.75,1.5,4],
      {variant:"hatchback",seed:api.hash32(ctx.seed+":family"),state:"parked"},Math.PI)});
  }
  const rugs={
    living:[-5.03,2.95,2.88,1.88,"car_8"],primary:[-4.27,2.48,1.29,3.34,"car_9"],
    studio:[5.41,2.9,1.68,2.19,"car_5"],guest:[4.19,7.52,2.24,1.46,"car_2"],
    porch:[0,1.3,1.69,1.07,"canvas"],bath:[.22,1.13,.93,1.27,"car_9"],
    landing:[.92,6.11,1.31,4.6,"car_8"],
  };
  if(rugs[id]) ctx.add(runner(id,...rugs[id]));
}

export function dress(api,ctx) {
  for(const id of Object.keys(ctx.world.rooms)) roomDressing(api,ctx,id);
  const sequence=new Map();
  for(const face of ctx.faces) if(face.room!=="garden") decorateFace(api,ctx,face,sequence);
}

// P0f operates on doors, glass, chairs, cartons and cupboards. These changes
// follow the family possessions that aren't represented by generic components.
function debris(id,x,z,slot,surface=0) {
  return {id,type:"dressing",parts:Array.from({length:5},(_,i)=>({
    ...box(x+i*.157,surface+.012,z+(i%2)*.23,.13,.024,.2,slot),id:id+"_"+i,
  }))};
}
export const states = {
  clean:{},
  abandoned:{porch:{add:[debris("unopened_post",-.72,1.19,"paper",.022)]}},
  looted:{garage:{remove:["family_car"]}, kitchen:{add:[debris("broken_plates",-5.8,7.95,"glass_clear")]}},
  barricaded:{living:{add:[{id:"window_chest",type:"dressing",parts:[
    {...box(-4.45,.42,.5,1.84,.84,.73,"wood_stock"),id:"trunk"},
    {...box(-4.45,.88,.5,1.91,.08,.78,"wood_light"),id:"lid"}],
    colliders:[{p:[-4.45,.46,.5],s:[1.91,.92,.78]}]}]}},
  overrun:{living:{add:[debris("torn_album",-5.4,1.55,"paper")]},attic:{remove:["attic_pull_down"]}},
};
