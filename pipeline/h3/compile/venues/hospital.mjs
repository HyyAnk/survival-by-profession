import { readFileSync } from "node:fs";
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "hospital", author: "codex-pilot-hospital", status: "review", version: 2,
  types: ["hospital"], sites: [],
  research: [
    "Planning references: NHS England HBN 15-01, Accident and emergency departments, §§ 17–18, and HBN 04-01 Adult in-patient facilities, schedule of accommodation.",
    "Film dimensions for the Aldercrest acute campus, not a construction specification. The mapped entrance stays at the east end of the street facade.",
    "Four clinical floors and a fifth roof transfer level, 3.6 m floor to floor. Paired 3 m bed streets meet at cross-wing double fire doors.",
    "Level 0. Walk-in arrivals pass the cafe and flower stand to registration. A planted open-air atrium sits behind the concourse.",
    "Separate ambulance hardstand, wash-down room, triage desk, monitored resuscitation trolleys and curtained assessment bays with a charting base.",
    "The secure dispensary has a medication cage, issue counter, cold storage and shelves. A service corridor separates deliveries and the mortuary from treatment.",
    "The cold room has banks of latched stainless drawers and a transfer table. The adjacent plant room has two generator skids with control faces.",
    "Level 1. Controlled imaging rooms have gantries and sliding tables or an overhead tube and detector. The specimen lab has benches and racks.",
    "Closed service rooms across the bed street contain tray preparation, cold storage, laundry machines and clean carts.",
    "Level 2. Two scrub positions feed operating suites. Recovery and critical care have independent monitoring, IV stands and an observation desk.",
    "Level 3. A six-bed bay has three beds each side of a clear central aisle. A quiet single room, nurse base, dirty utility and clean linen store support it.",
    "Maternity beds and a nursery of raised cots are separate from the public chapel. Visitor seating faces a low timber lectern.",
    "Level 4. The stair and bed lift discharge beside the roof transfer lobby and a marked 20 by 19 m landing deck with edge protection.",
    "Public front doors, west ambulance doors, service dock and east escape are independent openings. The lift and enclosed stair line up throughout.",
  ],
};

const palette = JSON.parse(readFileSync(new URL("../../../../channel/atlas/kit/palette.json", import.meta.url)));
const rooms = [], links = [], verticalLinks = [], windows = [];
const byId = new Map();
export const marks = {};
const building = "acute";
const lines = ["emergency", "diagnostics", "surgery", "inpatient", "roof"];
const wayfinding = ["plastic_red", "plastic_blue", "steel_green", "car_9", "plastic_orange"];

function point(room, id, x, z, name) {
  const [a,b,c,d] = room.rect;
  room.marks.push([id, "point", (x-a)/(c-a), room.row === "front" ? (d-z)/(d-b) : (z-b)/(d-b)]);
  marks[id] = name;
}

function piece(r, kind, x, z, extra = {}) {
  const { id = kind + "_" + r.components.length, y = 0, ...opt } = extra;
  r.components.push({ id, kind, at:[x,y,z], ...opt });
}

// Medical equipment is placed explicitly. The stock hospital fallback would add patient beds even in plant and imaging rooms.
function room(id, floor, rect, phrases, kind = "clinical") {
  const words = phrases.split("|");
  const row = kind === "corridor" ? "spine" : rect[1] >= 11 ? "back" : "front";
  const r = { id, floor, rect, words, name:words[0], row, kind, building, marks:[], components:[] };
  if (kind === "grounds") { r.outdoor = true; delete r.building; }
  else if (kind === "corridor") r.axis = "x";
  else r.furnish = false;
  rooms.push(r);
  byId.set(id,r);
  if (!r.outdoor) piece(r, "ac", 1.06, .225, { id:"supply_air", y:2.81, material:"plastic_white" });
  return r;
}

function door(id, a, b, opts = {}) {
  const r = byId.get(a), [x,z,X,Z] = r.rect, peer = byId.get(b);
  const [u,v,U,V] = peer?.rect || [];
  const wall = opts.wall ?? (x === U ? "left" : X === u ? "right" : z === V ? "back" : "front");
  const across = wall === "left" || wall === "right";
  const mid = (l,h,L,H) => peer ? (Math.max(l,L)+Math.min(h,H))/2 : (l+h)/2;
  const at = opts.at ?? (across ? mid(z,Z,v,V) : mid(x,X,u,U));
  links.push({ id, between:[a,b], kind:"double", width:1.92, height:2.18, at, ...opts });
  const px = across ? (wall === "left" ? x+.85 : X-.85) : at;
  const pz = across ? at : (wall === "back" ? z+.85 : Z-.85);
  point(r,"brace_"+id,px,pz,"Barricade the "+id.replaceAll("_"," ")+" from "+r.name);
  if (!peer) point(r,"entry_"+id,(px+(across ? (wall==="left"?x:X) : px))/2,
    (pz+(!across ? (wall==="back"?z:Z) : pz))/2,"Access via "+id.replaceAll("_"," "));
}

function windowBay(r, at, wall = "back") {
  const id = r.id + "_glazing_" + windows.length;
  windows.push({ room:r.id, id, at, wall, w:1.65, h:1.22 });
  point(r,"board_"+id,at,wall==="front" ? r.rect[3]-.84 : r.rect[1]+.84,"Board the "+r.name+" window at "+at+" m");
}

function level(f) {
  const n = lines[f], west = "west_"+f, east = "east_"+f;
  if (f < 4) room(west,f,[-37,8,-17,11],n+" west corridor|west wing "+f+"|west hall "+f+"|west passage "+f+"|west fire doors "+f+"|west bed street "+f,"corridor");
  room(east,f,[-17,8,f===4 ? -9 : 5,11],n+" east corridor|east wing "+f+"|east hall "+f+"|east passage "+f+"|east fire doors "+f+"|east bed street "+f,"corridor");
  if (f < 4) door("fire_doors_"+f,west,east,{glass:true,width:1.72,at:10.08});
  for (const [key,x,name,alias] of [["stair",-17,"fire stairs","stairwell"],["lift",-13,"bed lift","elevator"]]) {
    const id = key+"_"+f;
    const core = room(id,f,[x,11,x+4,19],n+" "+name+"|"+n+" "+alias+"|"+name+" "+f+"|"+alias+" "+f+"|"+n+" landing|"+name+" level "+f,key+"_core");
    door(id+"_door",id,east,{width:1.8,at:x+1.65});
    if (f) verticalLinks.push({id:key+"_to_"+f,kind:key==="stair"?"stairs":"lift",between:[key+"_"+(f-1),id]});
    point(core,id+"_landing",x+2.75,12.2,n+" "+name+" to roof or ground exit");
  }
}

// Coordinates follow the real ALD-N20-1444 street edge. The rear service wing steps in from the diagonal lot boundary.
function unit(f, a, c, phrases, back = false, options = {}) {
  const [id,...words] = phrases.split("|");
  const r = room(id,f,[a,back?11:0,c,back?19:8],words.join("|"));
  door(id+"_doors",id,(a < -17 ? "west_" : "east_")+f,options);
  if (!back && !["ct","mri","xray","theatre","scrub","pharmacy"].includes(id)) {
    windowBay(r,a+2.2);
    if (c-a>=9 && id!=="lobby") windowBay(r,c-2.2);
  }
  return r;
}

level(0);
unit(0,-37,-27,"resus|resuscitation bays|resus|trauma room|trauma bay|ER resus|emergency treatment");
unit(0,-27,-17,"triage|triage|emergency reception|ER intake|emergency department|A and E|casualty|triage desk");
unit(0,-17,-7,"pharmacy|hospital pharmacy|dispensary|medication cage|drug store|pharmacy cage|prescription counter",false,{state:"locked"});
unit(0,-7,5,"lobby|main lobby|reception|gift shop|café|cafe|main entrance|hospital foyer|registration desk",false,{at:0,glass:true});
unit(0,-37,-30,"decon|decontamination room|decon|wash down|decontamination shower|decon bay|shower room",true);
unit(0,-30,-17,"cubicles|ER cubicles|curtained bays|emergency nurses station|assessment bays|ER nurses' station|casualty cubicles",true);
room("atrium",0,[-9,11,4,15.5],"garden atrium|atrium|light well|hospital garden|open courtyard|visitor garden","grounds");
room("ambulance",0,[-48,0,-37,11],"ambulance bay|ambulance entrance|ambulance ramp|paramedic drop off|ambulance apron|ambulance parking","grounds");
room("dock",0,[-48,11,-37,23],"loading dock|delivery yard|service entrance|loading bay|goods yard|truck dock","grounds");
room("service",0,[-37,19,-17,22],"service corridor|service passage|porters hall|back hall|mortuary access|plant access","corridor");
room("morgue",0,[-37,22,-27,30],"morgue|mortuary|body store|cold store|morgue drawers|mortuary refrigerator");
room("plant",0,[-27,22,-17,30],"generator room|plant room|backup generators|generator hall|power room|mechanical room");
door("front_doors","lobby","outside",{wall:"back",at:0,glass:true,width:2.4});
door("east_escape","east_0","outside",{wall:"right",kind:"hinged",width:1,at:10});
door("garden_doors","atrium","east_0",{glass:true});
door("ambulance_gate","ambulance","outside",{wall:"back",kind:"passage",width:5});
door("trauma_entry","resus","ambulance",{at:4,glass:true,width:2.4});
door("paramedic_entry","west_0","ambulance",{at:9.5});
door("shower_entry","decon","dock",{at:14});
door("service_gate","dock","outside",{wall:"left",kind:"passage",width:4,at:20});
door("goods_entry","service","dock",{width:2.2});
door("clinical_transfer","cubicles","service",{at:-23.3,width:1.72});
door("cold_store","morgue","service",{state:"locked"});
door("power_access","plant","service",{state:"locked"});

level(1);
unit(1,-37,-27,"ct|CT scanner|CT suite|computerised tomography|computed tomography|CT room|radiology");
unit(1,-27,-17,"mri|MRI scanner|MRI suite|magnetic resonance|MRI room|magnet room|MRI control");
unit(1,-17,-7,"xray|X-ray|X ray room|radiography|plain film|X-ray suite|radiology room");
unit(1,-7,5,"lab|hospital laboratory|pathology|specimen reception|lab|sample bench|blood sample room");
unit(1,-37,-27,"laundry|hospital laundry|wash room|washroom|laundrette|linen processing|linen carts",true);
unit(1,-27,-17,"kitchen|hospital kitchen|tray line|diet kitchen|catering|food service|meal prep",true);

level(2);
unit(2,-37,-25,"theatre|operating theatre|operating room|operating theater|surgical suite|OR|surgery");
unit(2,-25,-17,"scrub|scrub room|scrub sinks|scrub up|wash station|scrub area|scrub bay");
unit(2,-17,-6,"recovery|recovery room|PACU|postoperative care|recovery bay|anaesthesia recovery|anesthesia recovery");
unit(2,-6,5,"icu|intensive care|ICU|critical care|intensive therapy|ITU|intensive care unit");
unit(2,-37,-27,"sterile|sterile supply|sterile store|sterilisation|sterilization|clean utility|instrument store",true);
unit(2,-27,-17,"changing|staff changing|locker room|staff toilet|staff washroom|staff WC|changing room",true);
door("sterile_transfer","theatre","scrub");

level(3);
unit(3,-37,-23,"ward|six bed ward|six-bed bay|general ward|medical ward|ward bay|inpatient ward");
unit(3,-23,-17,"side_room|side room|single room|private room|isolation room|single patient room|patient room");
unit(3,-17,-5,"maternity|maternity ward|labour room|labor room|birthing suite|delivery room|obstetrics");
unit(3,-5,5,"nursery|nursery|newborn nursery|baby room|neonatal unit|newborn cots|bassinet room");
unit(3,-37,-31,"sluice|sluice room|dirty utility|washout room|soiled utility|sluice|soiled linen",true);
unit(3,-31,-25,"linen|linen store|clean linen|linen cupboard|linen closet|sheet store|clean sheets",true);
unit(3,-25,-17,"nurses|nurses' station|nursing station|ward desk|nurses station|nurse base|charting station",true);
room("chapel",3,[-9,11,4,15.5],"chapel|quiet room|prayer room|sanctuary|reflection room|hospital chapel");
door("chapel_door","chapel","east_3",{kind:"hinged",width:1});
door("nursery_access","maternity","nursery",{glass:true});

level(4);
room("helipad",4,[-37,0,-17,19],"roof helipad|helipad|landing pad|helicopter pad|roof escape|air ambulance|roof deck","grounds");
unit(4,-17,-9,"admin|administration|admin|records office|hospital manager|administrative office|medical records");
door("roof_escape","east_4","helipad",{width:2.1,glass:true});

export const program = {
  floors:5, storeyHeight:3.6, site:{buildings:[
    {id:building,rect:[-37,0,5,11]}, {id:"clinical_wing",rect:[-37,11,-9,19]},
    {id:"service_wing",rect:[-37,19,-17,30]}, {id:"garden_wing",rect:[-9,11,4,15.5]},
  ]}, rooms, links, verticalLinks, windows,
};
for (const r of rooms) if (!r.outdoor) {
  r.building = program.site.buildings.find(({rect:[x,z,X,Z]}) =>
    r.rect[0]>=x && r.rect[1]>=z && r.rect[2]<=X && r.rect[3]<=Z).id;
}


function station(r,x,z,turn = 0) {
  piece(r,"table",x,z,{size:[2.1,.84,.88],material:"car_9",turn});
  piece(r,"computer",x,z,{y:.84,turn});
  piece(r,"chair",x,z+(turn===0?.94:-.94),{turn:(turn+2)%4,material:"car_2"});
  piece(r,"bottle",x-.7,z,{y:.84});
}

function beds(r, xs, z, turn = 0) {
  for (const x of xs) {
    piece(r,"bed",x,z,{size:[1.03,.78,2.18],turn,material:"glass_shop"});
  }
}

function placeFurniture(r) {
  const w = r.rect[2]-r.rect[0], d = r.rect[3]-r.rect[1];
  const put = (kind,x,z,turn = 0,material) => piece(r,kind,x,z,{turn,material});
  const store = (count,kind = "stocked_rack",z = d-.72) => {
    for (let i=0;i<count;i++) put(kind,1.09+i*1.5,z,2,"chrome");
  };
  const wash = (x,z,turn=0) => put("basin",x,z,turn);
  switch (r.id) {
    case "lobby":
      station(r,3.1,4.9,2);
      put("vending",.87,1.45,1);
      put("stocked_rack",1,6.5,1,"wood_light");
      put("stocked_rack",2.5,7.22,2,"wood");
      put("checkout",10.65,2.25,3,"wood_light");
      put("fridge",11.3,4.04,3);
      put("table",9.7,5.8); put("chair",9.7,6.58,2); put("chair",9.7,5);
      for (let i=0;i<4;i++) put("chair",3+i*.67,1.13,0,"car_9");
      break;
    case "triage":
      station(r,2.45,4.6,2);
      for (let i=0;i<5;i++) put("chair",w-.73,1.8+i*.73,3,"car_2");
      beds(r,[6.95],1.64); wash(.47,2.7,1); put("file_cabinet",1,6.5,1);
      break;
    case "resus": beds(r,[2.9,6.5],1.84); put("cabinet",.83,6,1); wash(w-.47,4.9,3); break;
    case "cubicles": beds(r,[1.8,5.05,8.35],6.26,2); station(r,10.9,2.55); wash(12.52,6.25,3); break;
    case "pharmacy":
      store(5,"stocked_rack",.63);
      for (const item of r.components.filter(c=>c.kind==="stocked_rack")) item.turn=0;
      put("fridge",8.9,.8); put("cabinet",9.35,2.42,3);
      put("checkout",2.65,5.68,0,"car_9"); put("stocked_rack",.64,5.82,1);
      break;
    case "decon": wash(.49,6.4,1); put("cabinet",6.22,2.8,3); put("shelf",6.5,4.6,3); break;
    case "morgue":
      piece(r,"table",2.7,3.68,{turn:1,size:[2.2,.87,.78],material:"metal"});
      wash(w-.52,3,3); put("file_cabinet",.75,1.7,1); break;
    case "plant": put("cabinet",.58,3.85,1); put("file_cabinet",9.22,2,3); break;
    case "ct": case "mri": case "xray":
      station(r,1.95,r.id==="mri"?5.84:2.35);
      put("cabinet",.82,r.id==="mri"?1.9:5.6,1); break;
    case "lab":
      station(r,2.3,5.52,2); put("fridge",.92,2.15,1);
      for (const x of [3,5.5,8]) piece(r,"table",x,1.18,{size:[2.45,.9,.84],material:"chrome"});
      wash(11.5,2.1,3); put("cabinet",11.22,5.65,3); break;
    case "kitchen":
      for (const x of [1.04,2.1]) put("fridge",x,7.1,2);
      for (const x of [4.4,6.86]) piece(r,"table",x,5.65,{size:[2.4,.9,1],material:"chrome"});
      wash(.51,3.2,1); put("stocked_rack",9.2,2.2,3); put("shelf",9.5,4,3); break;
    case "laundry": store(2,"shelf"); put("table",2.48,3.93); wash(.5,2.1,1); break;
    case "theatre":
      for (const x of [3.35,8.65]) piece(r,"table",x,3.95,{size:[2.17,.96,.78],turn:1,material:"steel_green"});
      put("cabinet",.83,2.4,1); put("file_cabinet",11.13,1.36,3); break;
    case "scrub": case "sluice":
      for (const x of [1.58,2.78,3.98]) wash(x,r.id==="scrub"?.52:7.5,r.id==="scrub"?0:2);
      put("cabinet",w-.77,5.47,3); put("shelf",w-.48,3.54,3); break;
    case "icu": beds(r,[2.22,5.35,8.57],1.85); station(r,2.45,5.76,2); wash(10.55,6,3); break;
    case "recovery": beds(r,[2.1,5.54,9],1.84); put("chair",.8,4.8,1); put("sofa",8.48,6.95,2,"car_9"); break;
    case "sterile": store(6); put("table",2.55,4); put("fridge",9.22,3.1,3); break;
    case "changing": store(6,"cabinet"); put("toilet",.87,4.75,1); wash(.5,2.72,1); put("sofa",6.4,4.62,2); break;
    case "ward": beds(r,[2,5.5,9.25],1.8); beds(r,[2.5,9.22,12.14],6.2,2); wash(13.46,2.43,3); break;
    case "side_room": beds(r,[1.95],2.02); put("chair",4,2,3); put("cabinet",5.25,5,3); wash(.46,5.15,1); break;
    case "maternity": beds(r,[2.15,8.95],1.96); put("sofa",2.72,7.1,2,"blossom"); wash(11.55,6,3); break;
    case "nursery": put("chair",.75,6,1); put("chair",9.15,5.06,3); wash(.52,2.11,1); put("cabinet",9.25,2.73,3); break;
    case "linen": store(3,"shelf"); put("cabinet",.81,3,1); put("table",4.47,4); break;
    case "nurses": station(r,2.4,3.62); station(r,5.76,5.5,2); store(3,"file_cabinet"); break;
    case "chapel":
      for (const x of [2.7,5.4,8.1,10.8]) put("sofa",x,3.65,2,"wood");
      put("table",3.2,.91,0,"wood_light"); break;
    case "admin":
      station(r,2.17,2.15); station(r,5.71,5.5,2);
      put("table",2.05,5.9); piece(r,"printer",2.05,5.9,{y:.75}); put("file_cabinet",.68,5.88,1); put("cabinet",7.19,1.71,3); break;
  }
}
for (const r of rooms) placeFurniture(r);

function outside() {
  const pad = byId.get("helipad"), yard = byId.get("ambulance"), dock = byId.get("dock"), garden = byId.get("atrium");
  // Hard barriers and clearances are part of the floor plan before camera placement.

  const rail = (r,x,z,w,turn=0) => piece(r,"rail",x,z,{turn,size:[w,1.12,.09],material:"chrome"});
  for (const z of [.24,18.76]) {
    for (const x of [5.15,14.85]) rail(pad,x,z,9.66);
    for (const x of [1,4,7,10,13,16,19]) piece(pad,"socket",x,z,{y:1.12,size:[.24,.16,.06],material:"light_amber"});
  }
  for (const z of [4.92,14.08]) rail(pad,.22,z,9.12,1);
  for (const z of [4.24,14.76]) rail(pad,19.75,z,7.8,1);
  for (const x of [1.85,5.5,9.15]) rail(yard,x,10.71,3.35);
  for (const [i,z] of [2.25,4.75,7.25].entries()) {
    piece(yard,"chair",.44,z,{turn:1,material:"car_9"});
    piece(dock,"stocked_rack",1.4+i*1.9,.82,{material:"metal"});
    for (let j=0;j<3;j++) piece(dock,"carton",8+i*.72,5.65+j*.65,{size:[.68,.52,.59]});
  }
  rail(dock,5.6,11.78,10.5);
  for (let i=0;i<4;i++) piece(dock,"carton",3+i*1.12,10.41,{size:[.95,.62,.71]});
  for (const x of [1.7,4.6,8.6,11.4]) {
    piece(garden,"sofa",x,3.64,{turn:2,material:"wood"});
    piece(garden,"rail",x,4.3,{size:[2.68,1,.12],material:"steel_green"});
  }
  for (const x of [1.24,11.76]) piece(garden,"table",x,1.35,{material:"wood"});
}
outside();

// Coordinates below are usable standing positions. Descriptions stay in the glossary because the set
// compiler resolves object words in mark names to physical fixtures.
for (const [roomId,id,x,z,description] of [
  ["lobby","registration",-3.9,6.15,"Visitor side of the registration counter"],
  ["lobby","gift_cache",-5.1,5.98,"Concealed stock behind the gift counter"],
  ["ambulance","ambulance_stop",-44.5,4,"Unload a stretcher from a road ambulance"],
  ["dock","truck_stop",-42,19.85,"Utility vehicle reversing to the service doors"],
  ["resus","monitor_bank",-33.1,2.55,"Resuscitation monitor and IV controls"],
  ["cubicles","curtain_hide",-25.7,16.5,"Hide between the privacy curtains"],
  ["pharmacy","drug_cage",-9.25,3.5,"Controlled medicine cage at the dispensary"],
  ["pharmacy","drug_stash",-14.8,1.88,"Boxed supplies on the dispensing shelves"],
  ["morgue","drawer_bank",-32,27.4,"Cold store drawer handles"],
  ["plant","generator_panel",-23.9,25.78,"Generator control face and service aisle"],
  ["theatre","operating_lamps",-32.52,3.8,"Reach the ceiling pendant over the west table"],
  ["ward","bedside_call",-33.85,2,"Nurse call panel at the first bed"],
  ["linen","linen_hide",-29.65,16.43,"Hide behind the folded sheet cart"],
  ["west_0","wing_choke",-18.4,9.5,"Cross-wing fire door choke point"],
  ["helipad","high_ground",-35.55,9.5,"Look out from the west roof parapet"],
  ["helipad","air_escape",-27,9.5,"Evacuation at the centre of the helipad"],
  ["east_4","roof_route",-15.64,9.5,"Roof exit from the lift and fire stair"],
]) point(byId.get(roomId),id,x,z,description);

function plantEquipment(r, box, solid) {
  if (r.id === "morgue") {
    box(5,1.2,6.57,8.16,2.4,2.42,"metal_dark");
    solid(5,1.2,6.57,8.16,2.4,2.42);
    for (let i=0;i<7;i++) for (let j=0;j<3;j++) {
      const x=1.55+1.15*i,y=.44+.76*j;
      box(x,y,5.31,1.1,.705,.1,"chrome");
      box(x,y,5.231,.45,.065,.058,"metal_dark");
      box(x-.31,y+.2,5.25,.29,.092,.02,"paper");
      for (const side of [-1,1]) box(x+side*.49,y,5.237,.05,.16,.046,"metal");
    }
  }
  if (r.id === "plant") for (const x of [2.8,6.92]) {
    solid(x,1,5.55,2.85,2,3.48);
    box(x,.175,5.55,2.85,.35,3.48,"metal_dark");
    box(x,1.16,5.55,2.62,1.62,3.25,"car_5");
    box(x+.65,1.22,3.86,1.05,1.1,.13,"metal_dark");
    box(x+.65,1.44,3.773,.74,.36,.044,"screen_on");
    for (let i=0;i<8;i++) box(x-.64,.67+i*.144,3.9,1.03,.079,.05,"tire");
    for (let i=0;i<4;i++) box(x+.34+i*.21,.97,3.762,.11,.11,.066,i?"plastic_green":"light_red");
    box(x,2.27,6.49,.39,.6,.4,"metal");
    box(x,2.7,6.49,2.15,.26,.45,"metal_dark");
  }
}

function patientEquipment(r,box,solid,variant) {
  const beds = r.components.filter(c=>c.kind==="bed");
  for (const [i,bed] of beds.entries()) {
    const [x,,z] = bed.at, s = bed.turn===2 ? -1 : 1;
    const head = z-1.17*s;
    const tint = ["glass","glass_shop","car_9"][(i+variant)%3];
    box(x,.67,head,1.15,1.34,.12,"chrome");
    box(x,1.15,head+.084*s,1,.17,.048,"car_9");
    for (const dx of [-.29,0,.29]) box(x+dx,1.15,head+.128*s,.115,.104,.04,dx?"plastic_white":"plastic_red");
    box(x-.86,.045,z-.53*s,.37,.09,.35,"metal_dark");
    box(x-.86,1.015,z-.53*s,.042,1.85,.042,"metal");
    box(x-.86,1.95,z-.53*s,.42,.02,.05,"chrome");
    box(x-.72,1.79,z-.53*s,.128,.3,.067,"liquid_water");
    box(x-.72,1.41,z-.53*s,.015,.46,.016,"chrome");
    box(x+.36,1.48,head,.06,.28,.06,"metal_dark");
    box(x+.36,1.83,head,.61,.42,.16,"screen_off");
    for (let j=0;j<7;j++) box(x+.134+j*.073,1.83+[0,.02,.06,-.085,.1,.02,0][j],head+.09*s,.071,.029,.02,"screen_on");
    if (!["cubicles","resus","ward","recovery","maternity"].includes(r.id)) continue;
    const cx=x+(r.id==="resus" && i===1 ? 1.03 : 1.18);
    box(cx,3.38,z,.054,.14,2.94,"metal");
    const count = r.id==="resus" && i===1 ? 4 : 4+((variant+3*i)%8);
    for (let j=0;j<count;j++) {
      const cz=z+s*(j*.165-1.22);
      box(cx,3.205,cz,.023,.21,.022,"chrome");
      box(cx+(j%2)*.032,1.785,cz,.054,2.63,.165,j%2?"glass_clear":tint);
    }
  }
  if (r.id==="nursery") for (const x of [2.45,5,7.55]) for (const z of [1.74,5.92]) {
    solid(x,.54,z,1.04,1.08,.67);
    box(x,.11,z,.84,.22,.54,"metal_dark");
    box(x,.45,z,.17,.46,.17,"chrome");
    box(x,.755,z,1.04,.15,.67,"plastic_white");
    box(x,.884,z,.92,.108,.45,x===5?"blossom":"glass_shop");
    for (const s of [-1,1]) box(x,.96,z+.293*s,1.04,.26,.084,"glass_clear");
  }
}

function imaging(r,box,solid) {
  if (!["ct","mri","xray"].includes(r.id)) return;
  const x=6.54, z=2.13, depth = r.id==="mri" ? 1.86 : .81;
  if (r.id==="xray") {
    box(x,2.78,4,.24,1.34,.27,"metal");
    box(x,1.98,4,.85,.26,.59,"plastic_white");
    box(x,1.77,4,.35,.16,.29,"metal_dark");
    box(x,1.42,1.1,1.12,2.84,.29,"chrome");
    box(x,1.52,1.28,.87,.83,.07,"glass_dark");
  } else {
    for (const s of [-1,1]) {
      box(x+s,1.22,z,.77,2.44,depth,"plastic_white");
      box(x+s,1.38,z+depth/2+.023,.43,.34,.046,"car_9");
      box(x+s,1.38,z+depth/2+.061,.25,.19,.03,"screen_on");
    }
    box(x,2.21,z,1.23,.46,depth,"plastic_white");
    box(x,.36,z,1.23,.72,depth,"plastic_white");
    solid(x,1.22,z,2.77,2.44,depth);
    // Segmented bore liner, with a wider cushion and longer tunnel in the MR suite.
    for (let j=0;j<15;j++) {
      const dx=-.615+(j+.5)*.082;
      const half=Math.sqrt(.615**2-dx*dx);
      const trim=.63-half;
      for(const side of [-1,1])
        box(x+dx,1.35+side*(.63-trim/2),z,.082,trim,depth+.05,r.id==="mri"?"car_9":"glass");
    }
  }
  box(x,.41,4.69,.62,.82,1.62,"metal");
  box(x,.91,4.22,.84,.18,3.32,"glass_shop");
  box(x,1.045,3.21,.58,.09,.48,"plastic_white");
  solid(x,.5,4.53,.84,1,2.72);
}

function specialist(r,box,solid,variant) {
  if (r.id === "theatre") for (const x of [3.35,8.65]) {
    box(x,3.06,3.35,.12,.78,.12,"metal");
    box(x,2.6,3.86,.18,.14,1.22,"chrome");
    box(x,2.42,4.35,1.22,.22,.96,"plastic_white");
    for (const dx of [-.42,0,.42]) for (const dz of [-.21,.21])
      box(x+dx,2.29,4.35+dz,.29,.04,.31,"lamp_glow");
    box(x,.999,3.17,.69,.078,.28,"glass_shop");
  }
  if (r.id === "pharmacy") {
    for (let i=0;i<29;i++) box(.62+i*.2,1.25,3.21,.034,2.5,.038,"metal_dark");
    for (const y of [.12,1.22,2.45]) box(3.42,y,3.17,5.75,.073,.042,"metal");
    solid(3.42,1.25,3.21,5.75,2.5,.1);
    for (let j=0;j<12;j++) box(8.22,.98,.21+j*.26,.038,1.96,.038,"metal_dark");
    for (const y of [.12,1.86]) box(8.26,y,1.65,.041,.073,3.06,"metal");
    solid(8.22,.98,1.65,.09,1.96,3.06);
  }
  if (r.id === "laundry" || r.id === "sluice" || r.id === "sterile") {
    const start = r.id==="laundry" ? 5 : 1.13;
    for (let i=0;i<(r.id==="laundry"?4:2);i++) {
      const x=start+i*1.27,z=r.id==="laundry"?7.13:2.23;
      box(x,.72,z,1.19,1.44,1.14,"chrome");
      box(x,.67,z-.61,.85,.85,.08,"metal_dark");
      box(x,.67,z-.67,.65,.65,.04,"glass_dark");
      box(x,1.25,z-.58,.58,.12,.02,"screen_on");
      solid(x,.72,z,1.19,1.44,1.14);
    }
  }
  if (r.id === "decon") for (const x of [2.2,4.5]) {
    box(x,3.12,5.38,.063,.66,.063,"chrome");
    box(x,2.75,5.38,.45,.08,.45,"metal");
    for (let i=0;i<9;i++) box(x-.4+i*.1,.019,5.38,.065,.038,.9,"metal_dark");
    for (const side of [-1,1]) {
      box(x+side*.94,1.07,5.45,.07,2.14,1.98,"glass_shop");
      solid(x+side*.94,1.07,5.45,.07,2.14,1.98);
    }
  }
  if (["lab","kitchen","linen"].includes(r.id)) {
    for (const {at:[x,,z],size} of r.components.filter(p=>p.kind==="table" && p.material!=="car_9")) {
      const y=size?.[1]??.75;
      if (r.id==="lab") {
        box(x,y+.038,z,.86,.076,.38,"metal");
        for (let j=0;j<8;j++) {
          box(x-.35+j*.1,y+.176,z,.065,.2,.065,"glass_clear");
          box(x-.35+j*.1,y+.295,z,.077,.038,.077,j%2?"car_9":"blossom");
        }
      } else for (let j=0;j<5;j++) box(x,y+.043+j*.086,z,1.05,.086,.61,(j+variant)%2?"glass_shop":"paper");
    }
  }
  if (r.id==="chapel") {
    box(3.2,1.03,.91,.69,.56,.43,"wood");
    box(3.2,1.36,.91,1,.1,.58,"wood_light");
    box(3.2,1.443,.91,.61,.066,.36,"paper");
  }
}

function wallKit(api,ctx,r,colors,variant) {
  const tint = colors[wayfinding[r.floor]];
  for (const f of ctx.faces.filter(f=>f.room===r.id)) {
    for (const [index,{x0,x1}] of f.spans.entries()) {
      const w = x1-x0-.58, u = (x0+x1)/2;
      if (w<.38) continue;
      const parts = [api.faceBox(f,u,2.61,.022,w,.116,.044,tint)];
      const count = Math.ceil(w/2.35);
      for (let i=0;i<count;i++) {
        const at = api.r3(u+w*((i+.5)/count-.5));
        const ww = Math.min(w/count*.76,.87);
        const window = windows.some(item=>item.room===r.id && item.wall===f.side && Math.abs(at-item.at)<.87+ww/2);
        if ((r.kind==="lift_core" && f.side==="front") || (["scrub","sluice"].includes(r.id) && f.side===(r.id==="scrub"?"back":"front") && at<r.rect[0]+4.8) || window || !api.wallFree(f,at,ww/2,1.25,2.1,ctx.feet)) continue;
        const v = (variant+index+i)%4;
        if (v===2 && ww>.64) {
          parts.push(api.faceBox(f,at,1.63,.028,.64,.57,.056,tint));
          parts.push(api.faceBox(f,at,1.63,.072,.108,.336,.032,colors.paper));
          for (const side of [-1,1]) parts.push(api.faceBox(f,at+side*.111,1.63,.072,.114,.108,.032,colors.paper));
        } else {
          parts.push(api.faceBox(f,at,1.63,.028,ww,.65,.056,colors.chrome));
          parts.push(api.faceDecal(f,at,1.63,.07,ww-.05,.6,["map","roster","poster","notice"][v],v));
        }
        api.markUsed(ctx.used,f.wall,at-ww/2,at+ww/2,1.29,2);
      }
      if (index===0 && f.side==="left" && w>2.5 && r.kind==="corridor") {
        const x=x0+.72;
        parts.push(api.faceBox(f,x,.76,.107,.22,.62,.214,colors.plastic_red));
        parts.push(api.faceBox(f,x,1.102,.106,.076,.064,.086,colors.metal_dark));
        parts.push(api.faceBox(f,x,1.16,.11,.207,.052,.065,colors.rubber));
        parts.push(api.faceBox(f,x,.775,.223,.16,.19,.018,colors.paper));
      }
      if (w>1.1 && (f.side!=="back" || u>r.rect[0]+2.08)) {
        parts.push(api.faceBox(f,u,2.89,.046,.66,.245,.092,colors.metal_dark));
        for(let i=0;i<4;i++) parts.push(api.faceBox(f,u,2.814+i*.05,.104,.59,.024,.024,colors.chrome));
      }
      ctx.add({id:"way_"+f.key+"_"+index,tier:"base",room:r.id,wall:f.wall,at:api.onFace(f,u,2.61,0),parts});
    }
    for (const [i,[a,b]] of f.holes.entries()) {
      const u=(a+b)/2;
      ctx.add({id:"exit_"+f.key+"_"+i,tier:"base",room:r.id,wall:f.wall,at:api.onFace(f,u,2.4,0),
        parts:[api.faceBox(f,u,2.4,.036,.61,.24,.072,colors.steel_green),api.faceDecal(f,u,2.4,.086,.56,.2,"exit")]});
    }
  }
}


function forecourt(api, ctx, r, box, solid, variant) {
  const addKit = (id,item,variant,x,z,size,rotY=0,state="new") => {
    const at = [r.rect[0]+x,0,r.rect[1]+z];
    ctx.add({id:r.id+"_"+id,room:r.id,tier:"base",at,
      kit:api.kitItem(item,at,size,{variant,state,seed:api.hash32(ctx.seed+":"+r.id+":"+id)},rotY)});
  };
  const stripe = (x,z,w,d,slot="line") => box(x,.018,z,w,.036,d,slot);
  if (r.id==="ambulance") {
    addKit("vehicle","van","ambulance",3.35,5.3,[2.2,2.7,6],Math.PI,"clean");
    addKit("gurney","stretcher","stretcher",8.5,6.56,[.7,1.1,2.11],Math.PI/2);
    for (const x of [1.3,5.5,9.7]) stripe(x,4.9,.16,7.7,"car_5");
    for (const x of [1.29,5.51,9.68]) addKit("cone_"+Math.round(x),"barrier","cone",x,9.28,[.36,.66,.36]);
    for (const z of [2.22,5.87,8.17]) {
      box(10.6,.51,z,.16,1.02,.16,"plastic_yellow");
      box(10.6,1.09,z,.16,.14,.16,"plastic_white");
      solid(10.6,.58,z,.16,1.16,.16);
    }
    box(9.73,3.26,4.75,2.53,.16,7.78,"metal");
    box(8.399,3.25,4.75,.132,.32,7.78,"car_1");
    for (const z of [1.03,8.47]) {
      box(8.64,1.59,z,.16,3.18,.16,"chrome");
      solid(8.64,1.59,z,.16,3.18,.16);
    }
  }
  if (r.id==="dock") {
    for (let i=0;i<3;i++) {
      addKit("pallet_"+i,"barrier","pallet",1.51+i*1.48,4.2,[1.2,.17,1.05]);
      stripe(2.46+i*2.4,8.93,.13,3.04,"car_5");
    }
    box(7.2,.29,2.88,3.86,.58,1.72,"concrete");
    solid(7.2,.29,2.88,3.86,.58,1.72);
    for (let i=0;i<9;i++) box(5.49+i*.424,.425,3.769,.31,.23,.058,i%2?"plastic_yellow":"tire");
  }
  if (r.id==="helipad") {
    for (const x of [8,12]) stripe(x,9.5,.94,6);
    stripe(10,9.5,3.06,.85);
    for (const x of [2.5,17.5]) stripe(x,9.5,.33,13.67,"car_5");
    for (const z of [2.5,16.5]) stripe(10,z,15.33,.33,"car_5");
    for (const z of [1.23,17.77]) for (let i=0;i<9;i++) {
      box(2+i*2,.086,z,.32,.172,.32,"metal_dark");
      box(2+i*2,.23,z,.17,.116,.17,"light_amber");
    }
    box(18.24,1.64,2.05,.084,3.28,.084,"chrome");
    for (let i=0;i<6;i++) box(18.063-i*.27,3.08-i*.062,2.05,.27,.41-i*.042,.41-i*.042,i%2?"plastic_white":"plastic_orange");
  }
  if (r.id==="atrium") {
    for (const x of [.58,12.42]) {
      box(x,.24,2.52,.78,.48,1.33,"wood_light");
      box(x,.51,2.52,.69,.06,1.21,"soil");
      solid(x,.32,2.52,.78,.64,1.33);
      for (let j=0;j<5;j++) {
        const h=.38+((variant+j*3)%5)*.125;
        box(x+j%2*.2-.1,.54+h/2,2.02+j*.25,.27,h,.223,j%2?"leaf_b":"leaf_c");
        box(x+j%2*.2-.1,.59+h,2.02+j*.25,.13,.1,.16,j%3?"blossom":"leaf_gold");
      }
    }
    for (const x of [1.18,4.2,8.8,11.82]) {
      box(x,1.56,4.18,.11,3.12,.11,"wood");
      solid(x,1.56,4.18,.11,3.12,.11);
    }
    box(6.5,3.19,4.18,12.1,.14,.19,"wood_light");
    for (let j=0;j<18;j++) box(.9+j*.66,3.316,3.32,.108,.112,2.13,"wood");
  }
}

function crashCart(box,solid,x,z,slot) {
  for (const sx of [-.31,.31]) for (const sz of [-.225,.225]) {
    box(x+sx,.072,z+sz,.083,.144,.127,"tire");
    box(x+sx,.185,z+sz,.045,.082,.046,"metal_dark");
  }
  box(x,.58,z,.8,.71,.56,slot);
  for (let i=0;i<4;i++) {
    box(x,.319+i*.17,z+.302,.732,.146,.044,"chrome");
    box(x,.32+i*.17,z+.347,.24,.043,.046,"metal_dark");
  }
  box(x,.979,z,.9,.088,.66,"plastic_white");
  box(x,1.139,z,.51,.232,.42,"metal_dark");
  box(x-.05,1.14,z+.23,.292,.14,.04,"screen_on");
  box(x+.16,1.14,z+.23,.042,.049,.04,"light_red");
  solid(x,.64,z,.9,1.28,.71);
}

function extraFixtures(r,box,solid,variant) {
  const carts = {
    resus:[[8.65,5.97]], icu:[[8.42,5.81]], recovery:[[1.17,6.1]], triage:[[7.47,6.35]],
    cubicles:[[3.1,2.52]], theatre:[[5.7,1.48],[10.54,6.42]], maternity:[[7.91,5.8]],
    ward:[[12.06,1.57]], nurses:[[1.26,5.51]], side_room:[[4.51,3.19]],
  };
  for (const [x,z] of carts[r.id] || []) crashCart(box,solid,x,z,["car_1","car_9","car_2"][variant]);
  if (r.id==="lobby") {
    for (let i=0;i<3;i++) {
      const x=9.25+i*.24;
      box(x,.84,5.76,.144,.18,.144,i===1?"car_1":"paper");
      box(x,.94,5.76,.141,.02,.141,"wood");
    }
    for (let j=0;j<7;j++) {
      const x=2.39+j*.228;
      box(x,1.98,7.22,.037,.36,.034,"leaf_dark");
      box(x,2.21,7.22,.18,.1,.18,j%2?"blossom":"leaf_gold");
    }
  }
  if (r.id==="scrub" || r.id==="sluice") {
    const z=r.id==="scrub"?.165:7.835;
    for (const x of [1.58,2.78,3.98]) {
      box(x,1.63,z,.89,.94,.103,"metal");
      box(x,1.63,z+(z<1?.062:-.062),.79,.83,.021,"glass_shop");
    }
  }
}

function furnish(api,ctx,r) {
  const colors = resolvePalette(palette,ctx.world.city?.layout?.split("_")[0],ctx.seed);
  const variant=api.hash32(ctx.seed+":"+r.id)%3;
  if (!r.outdoor) wallKit(api,ctx,r,colors,variant);
  const [a,b] = r.rect;
  const parts=[],colliders=[];
  const geometry=(x,y,z,w,h,d)=>({p:[a+x,y,b+z].map(api.r3),s:[w,h,d]});
  const box=(x,y,z,w,h,d,key)=>parts.push({k:"box",...geometry(x,y,z,w,h,d),c:colors[key]});
  const solid=(...args)=>colliders.push(geometry(...args));
  if (r.outdoor) forecourt(api,ctx,r,box,solid,variant);
  extraFixtures(r,box,solid,variant);
  patientEquipment(r,box,solid,variant);
  plantEquipment(r,box,solid);
  imaging(r,box,solid);
  specialist(r,box,solid,variant);
  if (parts.length) ctx.add({id:"clinical_"+r.id,tier:"base",room:r.id,at:parts[0].p,parts,colliders});
  if (r.kind==="clinical") {
    const width = r.rect[2]-a;
    const spots=[[width-.78,3.46],[.8,5.49],[width-1.4,1.52],[1.22,2.38],[width-1.22,5.25]];
    const reserved = colliders.map(({p,s})=>({x:p[0],z:p[2],hw:s[0]/2,hd:s[2]/2}));
    const free = spots.slice(variant).concat(spots.slice(0,variant)).find(([x,z])=>
      z<r.rect[3]-b-.65 && api.floorFree(a+x,b+z,.34,[...ctx.feet,...reserved],[],ctx.doorFeet));
    if (!free) return;
    const [x,z] = free;
    api.component(ctx,{room:r.id,id:"supplies",kind:"carton",at:[x,0,z],condition:"worn"});
    api.component(ctx,{room:r.id,id:"hydration",kind:"bottle",at:[x,.34,z]});
  }
}

export function dress(api,ctx) {
  for (const key of Object.keys(ctx.world.rooms)) {
    const r = byId.get(key);
    if (r) furnish(api,ctx,r);
  }
}

// P0f supplies the damage to doors, windows, seats and storage. Hospital-specific losses are keyed
// by the same stable candidate ids in adjoining stages.
function disruption({world,state}) {
  const remove=[],add=[];
  for (const id of Object.keys(world.rooms)) {
    const r = byId.get(id);
    if (r?.kind!=="clinical") continue;
    const [a,b,c,d]=r.rect;
    if (state==="looted" || state==="overrun") remove.push(id+"__hydration",id+"__supplies");
    if (state==="abandoned" || state==="looted" || state==="overrun") {
      const key = "discarded_charts_"+id;
      add.push({type:"dressing",id:key,cut:"keep",parts:Array.from({length:4},(_,i)=>({
        id:key+"_"+i,k:"decal",n:"y",p:[(a+c)/2-1+i*.45,.015,(b+d)/2+Math.sin(i)*.69],
        s:[.26,.34],t:state==="overrun"?"scuff":"paper",v:i,r:i*.48,
      }))});
    }
    if (state==="barricaded") remove.push(id+"__hydration");
  }
  return {remove,add};
}
export const states = {clean:{},abandoned:disruption,looted:disruption,barricaded:disruption,overrun:disruption};
