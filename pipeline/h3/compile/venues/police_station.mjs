import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "police_station", author: "codex-pilot-police", status: "review", version: 2,
  types: ["police_station"], sites: [],
  research: [
    "Room uses informed by Provincetown's municipal FAQ, What's inside and why? https://www.provincetown-ma.gov/m/FAQ",
    "Wilton Police and Town Hall Building Committee, Statement of Requirements, public access, records and administration. https://www.wiltonct.gov/sites/g/files/vyhlif10026/f/agendas/edited-statement_of_requirements_10-4-21.pdf",
    "Bellhaven is fictional. Dimensions below are for the set and its 1.83 m scale figure.",
    "A 47 × 18 m municipal block faces the street, with a single-storey rear wing below an upper radio terrace.",
    "The 10 × 7 m walk-in lobby has a report counter, queue seats, street map and access to a private interview room and public WC.",
    "A separate observation room faces the interview table. The adjoining staff wing has a duty desk, log printer and radio office.",
    "Two 3 m cross halls run between the street offices and the rear wing. A west escape, front glazing and rear service yard give independent exits.",
    "An enclosed stair and passenger lift connect the two 3.6 m storeys. A second-floor landing serves the roof door.",
    "Back of house has a 7 × 8 m uniform store, a property intake table and a separate locked store with opaque cabinets.",
    "The 8 × 8 m van dock opens to a marked vehicle court and a booking suite with a seated waiting area and paperwork desk.",
    "Four 4 × 5 m holding rooms each have a sleeping platform, WC, basin and folded bedding. A separate custody corridor joins them.",
    "The upper floor has a briefing classroom, a shared investigation office, an archive with index drawers and a chief's office for private meetings.",
    "The mess has cold storage and dining tables. A changing room with shower partitions adjoins the training gym.",
    "The rear court includes a motor pool, fuel island, deliveries and a vehicle gate. The open roof above the east wing has a mast and perimeter rails.",
  ],
};

const rooms = [], links = [], windows = [], verticalLinks = [];
const byId = new Map();
export const marks = {};
export const program = {
  floors:2, storeyHeight:3.6, site:{buildings:[{id:"station",rect:[-23,0,24,18]}]},
  rooms, links, windows, verticalLinks,
};

function room(id,floor,rect,phrases,kind="station") {
  const words = phrases.split("|");
  const row = kind==="corridor" ? "spine" : rect[1]>=10 ? "back" : "front";
  // Explicit furniture also keeps automatically added corridor bins out of the cross-hall doors.
  const r = {id,floor,rect,words,name:words[0],row,kind,marks:[],components:[]};
  if (kind==="grounds") r.outdoor=true;
  else r.building="station";
  if (kind==="corridor") r.axis="x";
  r.furnish=false;
  rooms.push(r);
  byId.set(id,r);
  return r;
}

function mark(roomId,id,x,z,description) {
  const r=byId.get(roomId), [a,b,c,d]=r.rect;
  r.marks.push([id,"point",(x-a)/(c-a),(r.row==="front" ? d-z : z-b)/(d-b),{description}]);
  marks[id]=description;
}

function threshold(roomId,id,side,at,entry=false) {
  const [a,b,c,d]=byId.get(roomId).rect;
  const x=side==="left"?a+.85:side==="right"?c-.85:at;
  const z=side==="back"?b+.85:side==="front"?d-.85:at;
  mark(roomId,"brace_"+id,x,z,"Barricade point at "+id.replaceAll("_"," "));
  if (entry) mark(roomId,"entry_"+id,(side==="left"?a:side==="right"?c:x)*.5+x*.5,
    (side==="back"?b:side==="front"?d:z)*.5+z*.5,"Enter by "+id.replaceAll("_"," "));
}

function door(id,a,b,at,options={}) {
  const [x,z,X]=byId.get(a).rect, peer=byId.get(b);
  const side=options.wall ?? (x===peer.rect[2]?"left":X===peer.rect[0]?"right":z===peer.rect[3]?"back":"front");
  links.push({id,between:[a,b],at,width:1,height:2.14,kind:"hinged",state:"closed",...options});
  threshold(a,id,side,at,!peer||peer.outdoor);
}
function windowBay(room,at,wall="back",w=1.65) {
  const id=room+"_pane_"+windows.length;
  windows.push({room,id,wall,at,w,h:1.18});
  threshold(room,id,wall,at);
}

const double={kind:"double",width:1.88}, locked={state:"locked"};
for (const f of [0,1]) {
  const level=f?"upstairs":"ground floor", west="west_"+f, east=f?"upper_hall":"corridor";
  room(west,f,[-23,7,-1,10],["west hall","west corridor","stair lobby","west passage","west landing","west hallway"].map(w=>level+" "+w).join("|"),"corridor");
  room(east,f,[-1,7,24,10],f?"upper hall|executive hallway|upstairs corridor|first floor hall|second floor passage|roof access corridor":
    "main corridor|hallway|east wing|inner doors|main hall|station corridor|corridor","corridor");
  door("cross_hall_"+f,west,east,8.5,{...double,glass:true,state:"open"});
  for (const [key,x,kind] of [["stair",-23,"stairs"],["lift",-19,"lift"]]) {
    const id=key+"_"+f;
    const aliases=key==="stair"?["stair","stairs","staircase","stairwell","fire stair","stair landing"]:
      ["lift","elevator","passenger lift","lift lobby","elevator landing","lift doors"];
    room(id,f,[x,10,x+4,18],aliases.map(w=>level+" "+w).join("|"),key+"_core");
    door(id+"_door",id,west,x+1.65,{width:1.2});
    if(f) verticalLinks.push({id:key+"_transfer",kind,between:[key+"_0",id]});
  }
}

function bay(f,x,X,phrases,back=false,options={}) {
  const [id,...terms]=phrases.split("|");
  room(id,f,back?[x,10,X,18]:[x,0,X,7],terms.join("|"));
  const at=options.at??(x+X)/2;
  door(options.id??id+"_door",id,at < -1?"west_"+f:f?"upper_hall":"corridor",at,options);
}

bay(0,-23,-16,"evidence|property store|evidence room|evidence locker|property room|exhibits store|lost property|evidence intake",false,locked);
bay(0,-16,-11,"observation|observation room|viewing room|observation booth|interview monitor|observation office|behind the glass");
bay(0,-11,-5,"interview|interview room|interrogation room|witness interview|report room|statement room|interview table");
bay(0,-5,5,"lobby|public lobby|reception|foyer|front desk|front counter|front office|waiting area|main entrance",false,
  {...double,id:"lobby_doors",at:1,glass:true,state:"locked"});
room("washroom",0,[5,0,9,7],"public toilet|public restroom|washroom|visitor WC|accessible toilet|visitor bathroom");
bay(0,9,16,"duty_office|duty office|sergeant's office|watch desk|duty sergeant|patrol desk|duty room");
bay(0,16,24,"control|control room|dispatch|radio room|communications centre|comms|dispatch center|radio desk");
door("front_doors","lobby","outside",0,{...double,wall:"back",width:2.4,glass:true});
door("west_escape","west_0","outside",8.5,{wall:"left"});
door("visitor_wc","lobby","washroom",2.2);
door("statement_entry","lobby","interview",3.7);
bay(0,-15,-8,"riot_store|riot gear store|riot unit wing|uniform store|equipment room|kit store|public order store|riot unit base",true,locked);
room("sally_port",0,[-8,10,0,18],"sally port|van dock|van bay|vehicle bay|garage|transport bay|dock shutter");
bay(0,0,8,"custody|custody suite|booking|booking desk|charge room|intake room|custody desk",true,{at:2,...locked});
room("cells",0,[8,10,24,13],"cell corridor|cell block|holding corridor|holding cells|custody passage|cell gate|cell hatches","corridor");
door("cell_gate","custody","cells",11.55,locked);
for (let i=0;i<4;i++) {
  const x=8+i*4, n=i+1;
  const words=["holding cell","cell","detention room","custody cell","lockup","holding room"].map(w=>w+" "+n);
  room("holding_"+n,0,[x,13,x+4,18],words.join("|"),"holding");
  door("cell_gate_"+n,"holding_"+n,"cells",x+2,locked);
  mark("holding_"+n,"cell_"+n,x+2,15.1,"Standing position inside holding room "+n);
}
room("yard",0,[-15,18,24,29.5],"rear yard|vehicle park|motor pool|fuel pump|car park|parking lot|rear gate|service court","grounds");
door("dock_passage","sally_port","custody",15.4,{width:1.18});
door("dock_shutter","sally_port","yard",-4,{kind:"roller",width:3.7,height:2.93});
door("service_entry","riot_store","yard",-10);
door("yard_gate","yard","outside",-4,{wall:"front",kind:"roller",width:4.3,height:3.06});

bay(1,-23,-12,"briefing|briefing room|roll call|parade room|briefing hall|training classroom|shift meeting",false,double);
bay(1,-12,1,"cid_office|CID office|detectives|CID|squad room|open plan office|investigations|detective bureau",false,{at:-4});
bay(1,1,9,"chief|chief's office|chief of police|command office|superintendent's office|chief office|commissioner's office");
bay(1,9,16,"records|records room|archive|records office|file room|case archive|archives");
bay(1,16,24,"canteen|canteen|mess|break room|lunch room|staff kitchen|cafeteria|tea room");
bay(1,-15,-7,"armoury|armoury|armory|secure store|locked cage|equipment vault|secure storage",true,locked);
bay(1,-7,2,"lockers|locker room|lockers|changing room|showers|locker bench|shower room",true,{at:-4});
bay(1,2,13,"gym|gymnasium|gym|training hall|fitness room|exercise room|gym doors",true,{...double,id:"gym_doors"});
room("roof",1,[13,10,24,18],"roof access|roof terrace|radio mast|roof deck|rooftop|roof exit|aerial","grounds");
door("roof_door","upper_hall","roof",18.5);
for (const [id,...xs] of [
  ["interview",-8],["lobby",-3.25,3.25],["duty_office",12.6],["control",18.7],
  ["briefing",-20.4,-14.5],["cid_office",-9,-3],["chief",5],["records",12.4],["canteen",18.5,21.5],
]) for (const x of xs) windowBay(id,x);
windowBay("gym",5.1,"front",2.2);
windowBay("gym",10.2,"front",2.2);
windowBay("washroom",7,"back",1);

for (const args of [
  ["lobby","front_desk",-2.5,4.04,"Visitor side of the report counter"],
  ["lobby","lobby_bench",3.34,4.8,"Waiting area between the visitor chairs and glazed doors"],
  ["duty_office","shift_log",11,3.35,"Sergeant's log and shift printer"],
  ["control","screen_wall",21.7,1.28,"Approach to the dispatch wall display"],
  ["control","radio_desk",18.15,4.75,"Dispatcher's chair and radio console"],
  ["custody","booking_desk",3.25,13.05,"Booking paperwork at the intake counter"],
  ["custody","bench",6.21,15.12,"Seating along the booking wall"],
  ["cells","cell_hatches",15.5,11.95,"Centre of the holding-room corridor"],
  ["cells","custody_choke",9.17,11.55,"Narrow crossing by the custody door"],
  ["riot_store","uniform_cache",-13,13.7,"Reserve uniform packs in the west bank"],
  ["lockers","locker_bench",-2.1,13.85,"Changing bench beside the lockers"],
  ["armoury","sealed_cage",-11,14.1,"Closed mesh partition around the supply cabinets"],
  ["evidence","property_intake",-19.2,3.84,"Property bags and tagging forms"],
  ["records","file_hide",10.58,5.69,"Concealed corner between the archive rows"],
  ["canteen","supply_stash",17.72,1.4,"Water and food beside cold storage"],
  ["stair_0","main_stair",-22,11.3,"West stair up or out through the fire exit"],
  ["upper_hall","roof_route",18.5,8.6,"Cross the upper hall to the terrace"],
  ["roof","high_ground",21.9,16.8,"Lookout above the rear motor court"],
  ["roof","radio_mast",15.42,15.32,"Radio mast service pedestal"],
  ["sally_port","van_access",-4.17,15.6,"Van passenger side at the dock"],
  ["yard","vehicle_access",-4,25.6,"Vehicle lane between the gate and dock"],
  ["yard","fuel_island",19.62,22.4,"Pump on the motor pool island"],
]) mark(...args);

function fit(roomId,kind,x,z,turn=0,options={}) {
  const list=byId.get(roomId).components;
  const {y=0,id=kind+"_"+list.length,...rest}=options;
  list.push({id,kind,at:[x,y,z],turn,...rest});
}
function desk(r,x,z,turn=0,printer=false) {
  fit(r,"table",x,z,turn,{size:[2.18,.78,.92],material:"wood_light"});
  fit(r,"computer",x,z,turn,{y:.78});
  fit(r,"chair",x,z+(turn===0?.95:-.95),(turn+2)%4,{material:"car_11"});
  fit(r,printer?"printer":"paper",x+.7,z,turn,{y:printer?.78:.79});
  fit(r,"bottle",x-.79,z,0,{y:.78});
}
function bank(id,kind,n,x,z,turn,step,material) {
  for (let i=0;i<n;i++) fit(id,kind,x+(turn%2?0:i*step),z+(turn%2?i*step:0),turn,{material});
}
for (const r of rooms.filter(r=>!r.outdoor)) {
  fit(r.id,"ac",1.1,.28,0,{id:"supply_air",y:2.86});
  if (!r.kind.endsWith("_core")) fit(r.id,"socket",.14,1.06,1,{id:"power",y:.39});
}

desk("lobby",2.5,5.03,0,true);
bank("lobby","chair",5,9.32,3.58,3,.63,"car_2");
fit("lobby","vending",.84,1.1,1);
bank("lobby","file_cabinet",3,.62,4.9,1,.63,"steel_green");
fit("washroom","toilet",1.04,6.25,2);
fit("washroom","toilet",3,6.25,2);
fit("washroom","wall",2,5.82,1,{size:[1.97,1.89,.08],material:"glass_shop"});
for (const x of [1,2.15]) fit("washroom","basin",x,.47);
fit("washroom","cabinet",3.42,2.4,3);
fit("interview","table",2.51,3.37,0,{size:[1.67,.75,.91],material:"wood"});
fit("interview","paper",2.65,3.37,0,{y:.76});
fit("interview","bottle",2.01,3.38,0,{y:.75});
fit("interview","chair",2.4,2.35);
fit("interview","chair",2.4,4.36,2);
fit("interview","chair",3.37,4.36,2);
desk("observation",1.87,2.45);
fit("observation","file_cabinet",.7,5.25,1);
desk("duty_office",2.17,2.37,0,true);
fit("duty_office","sofa",6.21,3.52,3,{material:"car_9"});
bank("duty_office","file_cabinet",4,.59,3.85,1,.61,"chrome");
for (const x of [2.05,5.81]) desk("control",x,3.04);
bank("control","cabinet",2,7.37,4.85,3,1.13,"car_11");
fit("control","table",1.92,6.18,2,{size:[2.32,.89,.83],material:"car_9"});
fit("control","printer",1.28,6.18,2,{y:.89});

bank("evidence","shelf",5,1,.56,0,1.18,"metal");
bank("evidence","file_cabinet",7,6.4,1.8,3,.63,"metal_dark");
fit("evidence","table",3.38,3.02,0,{size:[2.47,.89,1],material:"chrome"});
fit("evidence","carton",2.62,3.09,0,{y:.89});
fit("evidence","paper",3.68,2.92,0,{y:.9});
bank("riot_store","cabinet",5,.48,1.45,1,1.2,"car_11");
bank("riot_store","cabinet",4,6.41,1.47,3,1.13,"metal_dark");
fit("riot_store","table",2.87,5.55,0,{size:[2.3,.8,.88],material:"metal"});
bank("sally_port","cabinet",3,.48,1.11,1,1.19,"metal_dark");
fit("sally_port","basin",7.52,2.09,3);
desk("custody",3.42,4.03,0,true);
bank("custody","chair",4,7.39,3.48,3,.68,"car_9");
bank("custody","cabinet",3,1.17,7.39,2,1.21,"metal_dark");
fit("custody","basin",6.52,7.55,2);

for (let n=1;n<=4;n++) {
  const id="holding_"+n, side=n%2?.75:3.25;
  const cross=n===3, end=n===4;
  fit(id,"bed",cross?2:side,cross?4.24:end?1.78:3.32,cross?1:end?2:0,
    {id:"bunk",size:[.88,.52,2.07],material:["car_9","car_2","canvas","olive"][n-1]});
  fit(id,"toilet",4-side,cross?1.38:4.33,cross?3:2);
  fit(id,"basin",side<2?3.54:.46,cross?2.75:end?1.57:2.63,side<2?3:1);
}

for (const x of [2.68,7.72]) for (const z of [2.38,4.51]) {
  fit("briefing","table",x,z,2,{size:[2.65,.75,.75],material:"wood_light"});
  for (const dx of [-.86,0,.86]) fit("briefing","chair",x+dx,z+.84,2,{material:"car_2"});
  fit("briefing","paper",x,z,0,{y:.76});
}
for (const x of [2.4,6,10.5]) for (const z of [1.72,5.18]) desk("cid_office",x,z,z<3?0:2,x===6);
bank("cid_office","file_cabinet",5,.61,1.46,1,.76,"metal");
desk("chief",3.95,2.78,2,true);
fit("chief","sofa",.88,3.68,1,{material:"leather"});
for (const x of [3.42,4.57]) fit("chief","chair",x,3.98,2,{material:"leather"});
bank("chief","shelf",4,7.49,1.32,3,1.13,"wood");
for (const x of [.68,6.32]) bank("records","file_cabinet",8,x,1.23,x<1?1:3,.66,"metal_dark");
bank("records","shelf",4,2.62,1.36,1,1.1,"wood");
desk("records",4.71,3.77,0,true);
fit("canteen","fridge",.79,1.05,1);
fit("canteen","basin",.44,2.44,1);
fit("canteen","vending",7.22,5.62,3);
for (const x of [2.26,5.85]) {
  fit("canteen","table",x,3.59,0,{size:[2.12,.78,.96],material:"wood_light"});
  for (const z of [2.62,4.56]) for (const dx of [-.48,.48]) fit("canteen","chair",x+dx,z,z<3?0:2,{material:"car_9"});
  fit("canteen","bottle",x,3.62,0,{y:.78});
}
bank("armoury","cabinet",6,1.07,7.24,2,1.16,"metal_dark");
bank("armoury","file_cabinet",4,.64,1.13,1,.72,"steel_green");
fit("armoury","table",5.95,2.46,0,{material:"metal"});
bank("lockers","cabinet",5,1,7.32,2,1.1,"car_2");
bank("lockers","cabinet",4,.62,1.68,1,1.13,"metal");
fit("lockers","table",3.76,4.87,0,{size:[2.79,.46,.53],material:"wood_light"});
fit("lockers","basin",8.53,1.27,3);
fit("gym","vending",.86,1.25,1);
fit("gym","table",1.84,6.28,1,{size:[2.19,.52,.65],material:"car_11"});
bank("gym","shelf",3,10.52,1.58,3,1.09,"metal_dark");

function rail(r,x,z,length,turn=0,y=0,height=1.1) {
  fit(r,"rail",x,z,turn,{y,size:[length,height,.098],material:"metal_dark"});
}
rail("roof",5.5,7.74,10.54);
for (const x of [.25,10.75]) rail("roof",x,3.91,7.45,1);
fit("roof","wall",2.37,5.99,0,{id:"plinth",size:[1.27,.84,.97],material:"concrete"});
rail("roof",2.37,5.99,.62,0,.84,2.46);
rail("roof",2.37,6.08,1.83,0,2.39,.48);
for (const x of [1.52,3.22]) fit("roof","socket",x,6.15,0,{y:2.82,material:"light_red"});
for (const x of [7.2,8.85]) fit("roof","ac",x,7.44,2,{size:[1.46,.6,.51],material:"metal"});
for (const x of [3.82,21.35,32.93]) rail("yard",x,11.25,x<5?7.29:11.4);
for (const x of [.26,38.74]) rail("yard",x,5.52,10.91,1);
for (const x of [16,19,22,25,28,31]) {

  rail("yard",x+1.5,.58,2.28,0,0,.31);
}
fit("yard","wall",35.8,4.4,0,{id:"pump_base",size:[1.17,.92,.75],material:"car_1"});
fit("yard","wall",35.8,4.4,0,{id:"pump_head",y:.92,size:[1.29,.85,.72],material:"plastic_white"});
fit("yard","socket",35.8,4.79,0,{y:1.34,size:[.24,.18,.06],material:"screen_on"});
rail("yard",34.49,4.38,2.47,1);
rail("yard",37.12,4.38,2.47,1);

// A continuous coloured service band ties adjoining shots together. Panels vary by room and
// respect the actual cut wall spans, including when only one side of a door is in the scene.
function fitWalls(api,ctx,r,colors) {
  const custody=r.kind==="holding"||r.id==="cells"||r.id==="custody";
  const accent=custody?"car_5":r.floor?"car_9":"car_2";
  const choices=custody?["tally","notice"]:r.id==="lobby"?["wanted","map","notice"]:
    ["control","briefing","cid_office","duty_office"].includes(r.id)?["map","roster","wanted"]:["roster","notice","poster","map"];
  for (const f of ctx.faces.filter(f=>f.room===r.id && !f.wall.startsWith("backing_"))) {
    if(r.kind==="lift_core" && f.side==="front") continue;
    const panes=windows.filter(w=>w.room===r.id && w.wall===f.side);
    const random=api.rng(api.hash32(ctx.seed+":"+f.key));
    for(const [i,{x0,x1}] of f.spans.entries()) {
      const width=x1-x0-.38, mid=(x0+x1)/2;
      if(width<.19) continue;
      const parts=[];
      const box=(u,y,off,w,h,d,key)=>parts.push(api.faceBox(f,u,y,off,w,h,d,colors[key]));
      box(mid,2.51,.055,width,.125,.042,accent);
      box(mid,2.405,.053,width,.035,.038,"metal");
      box(mid,.187,.022,width,.105,.044,"metal_dark");
      const count=Math.ceil(width/2.68);
      for(let j=0;j<count;j++) {
        const u=x0+.19+width*(j+.5)/count, w=Math.min(1.12,width/count*.68);
        if(w<.24 || !api.wallFree(f,u,w/2,1.21,2.05,ctx.feet)) continue;
        const panel=choices[Math.floor(random()*choices.length)];
        const glass=panes.find(p=>Math.abs(u-p.at)<(w+p.w)/2+.08);
        if(glass) {
          // Upright outer jambs and a projecting internal sill define the window in wide shots.
          if(Math.abs(u-glass.at)>width/count/2) continue;
          for(const s of [-1,1]) box(glass.at+s*(glass.w/2+.052),1.56,.056,.084,1.39,.112,"chrome");
          box(glass.at,.844,.108,glass.w+.23,.042,.216,"metal_dark");
          continue;
        }
        const height=panel==="tally"?.29:panel==="wanted"?.88:.63;
        const y=panel==="tally"?1.27:1.58;
        if(panel!=="tally") {
          box(u,y,.027,w,height,.054,panel==="map"?"car_11":"chrome");
          box(u,y+height/2+.028,.021,w,.056,.042,accent);
        }
        parts.push(api.faceDecal(f,u,y,panel==="tally"?.017:.068,w-.052,height-.049,panel,Math.floor(random()*4)));
        api.markUsed(ctx.used,f.wall,u-w/2,u+w/2,y-height/2-.04,y+height/2+.08);
      }
      if(width>1.32 && f.side!=="back") {
        box(mid,2.93,.041,.75,.26,.082,"metal_dark");
        for(let j=0;j<4;j++) box(mid,2.843+j*.058,.094,.69,.024,.024,"chrome");
      }
      ctx.add({id:"station_"+f.key+"_"+i,tier:"base",room:r.id,wall:f.wall,at:api.onFace(f,mid,1.6,0),parts});
    }
    for(const [i,[lo,hi]] of f.holes.entries()) {
      const u=(lo+hi)/2;
      if(hi-lo>3) continue;
      ctx.add({id:"portal_"+f.key+"_"+i,tier:"base",room:r.id,wall:f.wall,at:api.onFace(f,u,2.39,0),
        parts:[api.faceBox(f,u,2.39,.041,.57,.21,.082,colors.steel_green),api.faceDecal(f,u,2.39,.095,.53,.17,"exit")]});
    }
  }
}

function tradeDetails(r,box,solid,variant) {
  if (r.id==="lobby" || r.id==="canteen" || r.id==="gym") {
    const x=r.rect[2]-r.rect[0]-.365, z=r.id==="lobby"?1.17:r.id==="gym"?6.25:1.25;
    box(x,.78,z,.25,.65,.24,"plastic_red");
    box(x,1.15,z,.116,.09,.115,"metal_dark");
    box(x-.065,1.22,z,.243,.05,.069,"plastic_black");
    box(x-.135,.86,z,.02,.14,.114,"paper");
    box(x+.19,.78,z,.13,.34,.09,"metal");
  }
  if(r.id==="roof") {
    box(2.37,2.135,5.79,.128,2.59,.128,"metal_dark");
    for(const x of [1.75,2.99]) {
      box(x,2.15,5.81,.22,1.46,.116,"chrome");
      box(x,2.51,5.88,.176,.088,.024,"car_8");
    }
    box(2.37,2.24,5.68,1.61,.085,.092,"metal");
  }
  if(r.id==="yard") {
    for(let i=0;i<7;i++) box(15.99+i*3,.021,3.46,.12,.042,5.57,"line");
    box(35.8,1.817,4.4,1.36,.094,.82,"car_1");
    box(35.8,1.123,4.78,.72,.16,.04,"screen_off");
    for(let i=0;i<4;i++) box(35.55+i*.164,1.122,4.81,.1,.073,.02,"light_amber");
    box(36.61,.87,4.49,.052,1.28,.052,"rubber");
    box(36.53,1.535,4.49,.213,.05,.052,"rubber");
    box(36.47,.2,4.49,.33,.06,.052,"rubber");
  }
  if (r.id==="control") {
    for (const x of [4.45,5.6,6.75]) for (const y of [1.32,2.04]) {
      box(x,y,.215,1.12,.69,.122,"screen_off");
      box(x,y,.285,1.024,.583,.018,"glass_dark");
      for(let i=0;i<6;i++) box(x-.422+i*.16,y-.19,.307,.096,.066+((i+variant)%4)*.063,.026,i%2?"glass_shop":"screen_on");
    }
    for(let i=0;i<6;i++) {
      const x=2.03+i*.188;
      box(x,.928,6.18,.15,.076,.16,"metal_dark");
      box(x,1.08,6.18,.095,.228,.084,"plastic_black");
      box(x-.025,1.255,6.18,.019,.122,.019,"metal_dark");
      box(x,1.153,6.131,.054,.025,.014,i===2?"light_amber":"plastic_green");
    }
  }
  if(r.id==="lobby"||r.id==="custody") {
    const x=r.id==="lobby"?2.5:3.42, z=r.id==="lobby"?4.51:3.51;
    box(x,.48,z,2.95,.96,.113,"car_11");
    box(x,1.011,z,3.11,.102,.37,"wood_light");
    box(x,.74,z-.07,2.92,.082,.027,"car_5");
    solid(x,.51,z,3.11,1.02,.37);
    for(const s of [-1,1]) box(x+s*1.274,.45,z+.41,.123,.9,.707,"car_11");
  }
  if(r.id==="interview"||r.id==="observation") {
    const s=r.id==="interview"?1:-1, x=s===1?.186:4.814;
    box(x,1.54,3.27,.12,1.42,2.47,"metal_dark");
    box(x+s*.075,1.54,3.27,.03,1.278,2.31,"glass_dark");
    box(x+s*.113,1.54,3.27,.046,1.278,.055,"chrome");
  }
  if(r.id==="armoury") {
    for(let i=0;i<35;i++) box(.49+i*.206,1.28,5.26,.035,2.56,.052,"metal_dark");
    for(const y of [.12,1.25,2.47]) box(4,y,5.197,7.14,.077,.074,"metal");
    solid(4,1.28,5.23,7.14,2.56,.15);
  }
  if (r.id==="riot_store" || r.id==="evidence") {
    const x=r.id==="riot_store"?2.14:3.65,z=r.id==="riot_store"?5.55:3.23;
    for(let i=0;i<3;i++) {
      const px=x+i*.46, y=r.id==="riot_store"?.8:.89;
      box(px,y+.126,z,.407,.252,.49,i===1?"canvas":"car_9");
      box(px,y+.276,z,.429,.048,.508,"metal_dark");
      box(px,y+.136,z-.259,.176,.078,.028,"paper");
    }
  }
  if(r.id==="lockers") {
    for(const x of [6.14,7.45,8.76]) {
      box(x,1.09,6.24,.067,2.18,2.56,"glass_shop");
      solid(x,1.09,6.24,.067,2.18,2.56);
    }
    for(const x of [6.8,8.1]) {
      box(x,2.84,6.6,.044,1.28,.044,"chrome");
      box(x,2.16,6.6,.29,.08,.29,"metal");
      for(let i=0;i<7;i++) box(x-.27+i*.09,.014,6.61,.052,.028,.57,"metal_dark");
    }
  }
  if(r.id==="gym") {
    for(const x of [3.43,5.72,8.01]) box(x,.039,5.73,1.95,.078,3.25,"car_2");
    for(const x of [3.23,5.78,8.33]) {
      box(x,2.965,1.71,.052,.98,.052,"metal_dark");
      box(x,1.56,1.71,.54,1.68,.54,"leather");
      box(x,2.45,1.71,.57,.05,.57,"car_8");
      solid(x,1.56,1.71,.54,1.68,.54);
    }
  }
  if(r.id==="briefing") {
    box(5.52,1.795,.184,3.14,1.61,.108,"car_11");
    box(5.52,1.795,.254,3.01,1.48,.032,"glass_clear");
    for(let i=0;i<6;i++) box(4.59+i*.36,1.78+Math.sin(i)*.22,.291,.29,.175,.042,i%3?"car_2":"car_5");
    box(5.52,3.19,3.91,.067,.58,.067,"metal_dark");
    box(5.52,2.82,3.91,.59,.16,.42,"chrome");
    box(5.52,2.82,3.67,.13,.116,.06,"lens");
  }
}

export function dress(api,ctx) {
  const colors=resolvePalette(palette,ctx.world.city?.layout?.split("_")[0],ctx.seed);
  for(const roomId of Object.keys(ctx.world.rooms)) {
    const r=byId.get(roomId);
    if(!r) continue;
    if (!r.outdoor) fitWalls(api,ctx,r,colors);
    const [a,b]=r.rect,parts=[],colliders=[];
    const shape=(x,y,z,w,h,d)=>({p:[a+x,y,b+z].map(api.r3),s:[w,h,d]});
    const box=(x,y,z,w,h,d,key)=>parts.push({k:"box",...shape(x,y,z,w,h,d),c:colors[key]});
    const solid=(...args)=>colliders.push(shape(...args));
    tradeDetails(r,box,solid,api.hash32(ctx.seed+roomId)%4);
    if(parts.length) ctx.add({id:"fitout_"+roomId,tier:"base",room:roomId,at:parts[0].p,parts,colliders});
    if(roomId==="yard") {
      for(const [i,x] of [2.5,5.5,11.5,14.5].entries()) {
        const p=[x,0,21.61];
        ctx.add({id:"fleet_"+i,tier:"base",room:roomId,at:p,kit:api.kitItem("car",p,[1.87,1.55,4.58],
          {variant:i===1?"sedan":"police",state:"clean",seed:api.hash32(ctx.seed+":fleet:"+i)},i===2?Math.PI:0)});
      }
    }
    if (roomId==="sally_port") {
      const p=[-5.89,0,13.72];
      ctx.add({id:"transport_van",tier:"base",room:roomId,at:p,
        kit:api.kitItem("van",p,[2.08,2.23,5.1],{variant:"panel",state:"clean",seed:ctx.seed},0)});
    }
    if(roomId==="evidence" || roomId==="canteen" || roomId==="riot_store") {
      api.component(ctx,{room:roomId,kind:"carton",id:"reserve",at:[roomId==="canteen"?1.1:1.32,0,5.9]});
    }
  }
}

// P0f owns damaged openings and displaced furniture. A named pool loss must also
// disappear from shots looking through a neighbouring doorway.
function aftermath({world,state}) {
  const add=[],remove=[];
  for(const id of Object.keys(world.rooms)) {
    const room=byId.get(id);
    if(!room || room.outdoor || room.kind!=="station") continue;
    if(["looted","overrun"].includes(state)) remove.push(id+"__reserve");
    if(id==="sally_port" && state==="looted") remove.push("transport_van");
    if(state==="barricaded") continue;
    const [x,z,X,Z]=room.rect;
    const key="scattered_"+id;
    add.push({id:key,type:"dressing",cut:"keep",parts:Array.from({length:5},(_,i)=>({
      id:key+"_"+i,k:"decal",n:"y",p:[(x+X)/2-1+i*.44,.021,(z+Z)/2+.75*Math.sin(i*2)],
      t:state==="overrun"?"scuff":state==="looted"?"stain":"paper",v:i%4,s:[.25,.34],r:i*.61,
    }))});
  }
  return {add,remove};
}
export const states={clean:{},abandoned:aftermath,looted:aftermath,barricaded:aftermath,overrun:aftermath};
