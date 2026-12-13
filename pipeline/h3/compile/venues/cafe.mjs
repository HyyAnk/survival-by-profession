import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "cafe", author: "codex-cafe", status: "review", version: 1, types: ["cafe"], sites: [],
  research: [
    "Espresso Services, Coffee Shop Design and Layout Guide, order and collection flow. https://www.espresso-services.com/hubfs/ESI%20Coffee%20Shop%20Design%20and%20Layout%20Guide.pdf",
    "Short Courses Australia, SITHFAB005, espresso workstation and cleaning plan. https://shortcoursesau.edu.au/pdf/sca/barista/SITHFAB005-Learning-Guide.pdf",
    "Original end tenancy in a shopping arcade, 11.4 × 13.7 m inside the pilot site, with a 3.6 m storey.",
    "The street entrance lands at the atlas threshold. A separate west door connects to the shopping concourse.",
    "The 11.4 × 9.4 m coffeehouse has a window ledge, lounge sofa, two smaller tables and a clear through aisle.",
    "Customers see the pastry case first, order at the register, then collect at the west end of a green ribbed bar.",
    "A staff lane behind the bar reaches twin grinders, a two-group espresso machine, syrup pumps and two milk fridges.",
    "A back door beside the espresso bench isolates the 5 × 4.3 m kitchen, with a pastry oven, cooling trays, wash-up sink and prep island.",
    "The 3.36 × 4.3 m secure store has a delivery door to the van lane, rotation shelves, bean sacks and a ladder to the roof hatch.",
    "The 3.04 × 4.3 m public WC opens off the east aisle, separate from food preparation, with basin, grab rails and a cleaning locker.",
    "The side patio is a 4.1 × 9.4 m W5 terrace footprint with paired outdoor seats, striped parasols and rails around an open gate.",
    "Staff can leave by the service door. The public exit routes lead independently to the street, the concourse and the terrace.",
  ],
};

const rooms = [], links = [], windows = [];
export const program = {
  site: { buildings: [{id:"tenant",rect:[-7.7,0,3.7,13.7]}] },
  storeyHeight:3.6, rooms, links, windows,
};
export const marks = {};
function zone(id,rect,names,kind=id) {
  const words = names.split("|");
  // All stock, fixtures and seats are placed explicitly to preserve the queue and the staff aisle.
  const r = {id,rect,name:words[0],words,kind,row:rect[1] ? "back" : "front",marks:[],components:[],furnish:false};
  if (kind==="grounds") r.outdoor=true;
  else r.building="tenant";
  rooms.push(r);
  return r;
}
const cafe = zone("coffeehouse",[-7.7,0,3.7,9.4],
  "coffee shop|café|cafe|coffeehouse|espresso bar|pastry display|service counter|window bar|sofa corner|shopfront|barista station|coffee counter","hall");
const kitchen = zone("kitchen",[-7.7,9.4,-2.7,13.7],
  "small kitchen|kitchen|food prep|prep room|pastry oven|washing up|wash-up sink|baking station");
const store = zone("store",[-2.7,9.4,.66,13.7],
  "store room|store cupboard|stockroom|dry store|bean stash|storeroom|delivery entrance|roof hatch","storage");
const wc = zone("restroom",[.66,9.4,3.7,13.7],"restroom|toilet|washroom|public bathroom|WC|loo|lavatory","bathroom");
const patio = zone("terrace",[3.7,0,7.8,9.4],"café terrace|terrace|patio|pavement seating|sidewalk tables|outside seating|patio gate","grounds");

function point(r,id,x,z,description) {
  const [a,b,c,d]=r.rect;
  r.marks.push([id,"point",(x-a)/(c-a),(r.row==="front"?d-z:z-b)/(d-b),{description}]);
  marks[id]=description;
}
function opening(r,id,side,at,peer,details) {
  const [a,b,c,d]=r.rect;
  const x=side==="left"?a+.88:side==="right"?c-.88:at;
  const z=side==="back"?b+.88:side==="front"?d-.88:at;
  point(r,"brace_"+id,x,z,"Secure the "+id.replaceAll("_"," ")+" from inside the "+r.name);
  if (peer==="glass") {
    windows.push({id,room:r.id,wall:side,at,...details});
    return;
  }
  if (!peer || peer.outdoor) point(r,"entry_"+id,x,z,"Enter through the "+id.replaceAll("_"," "));
  links.push({id,between:[r.id,peer?.id ?? "outside"],at,kind:"hinged",width:.98,height:2.1,state:"closed",
    ...(!peer && {wall:side}),...details});
}
opening(cafe,"street_doors","back",0,null,{kind:"double",width:1.8,glass:"full"});
opening(cafe,"arcade_entry","left",2.58,null,{glass:"full"});
opening(cafe,"terrace_door","right",4.65,patio,{glass:"full"});
opening(patio,"pavement_gate","back",4.72,null,{kind:"open",state:"open",width:1.57});
opening(cafe,"prep_door","front",-6.86,kitchen);
opening(cafe,"toilet_door","front",1.68,wc);
opening(kitchen,"stock_door","right",11.42,store);
opening(store,"delivery_exit","front",-1.44,null);
for (const [id,at,w] of [["display_west",-5.92,2.8],["display_centre",-2.72,2.79],["display_east",2.28,2.06]])
  opening(cafe,id,"back",at,"glass",{w,h:1.84});
opening(cafe,"patio_pane","right",7.24,"glass",{w:2.76,h:1.52});
opening(kitchen,"bake_window","front",-5.61,"glass",{w:1.91,h:1.04});

point(cafe,"order_line",-3.54,5.81,"Place an order beside the pastry case");
point(cafe,"pickup",-5.93,5.83,"Collect drinks at the west end of the counter");
point(cafe,"espresso_machine",-4.8,7.98,"Steam wand and two group heads on the espresso bench");
point(cafe,"grinders",-3.74,7.98,"Decaf and house grinders beside the knock box");
point(cafe,"milk",-2.27,7.97,"Cold milk at the end of the barista lane");
point(cafe,"syrups",-5.46,7.98,"Flavour pumps on the back bar");
point(cafe,"case_hide",-1.68,7.74,"Crouch behind the pastry cabinet");
point(cafe,"staff_choke",-.28,7.09,"Narrow passage onto the staff side of the counter");
point(cafe,"concourse",-6.53,2.58,"Route to the adjoining shopping arcade");
point(kitchen,"baking_tools",-6.35,12.57,"Oven mitts and sheet trays at the pastry station");
point(store,"supply_stash",-1.82,10.53,"Reserve cartons, beans and bottled water");
point(store,"van_access",-1.44,12.36,"Unload deliveries in the rear lane");
point(store,"roof_ladder",.01,12.95,"Mounted ladder to the roof hatch");
point(store,"high_ground",-.12,12.29,"Access the roof lookout above the arcade");
point(wc,"locker_hide",1.31,12.35,"Concealment beyond the cleaners' locker");
point(patio,"w5_terrace",4.72,4.65,"Cross onto the paved W5 terrace beside the street frontage");

// The plan, marks, details and P0f patches share site metres. Only P0d uses room-local coordinates.
function fit(r,id,kind,x,z,turn=0,options={}) {
  const {y=0,...spec}=options;
  r.components.push({id,kind,at:[x-r.rect[0],y,z-r.rect[1]],turn,...spec});
}
function bistro(r,id,x,z,turn,material) {
  fit(r,id,"table",x,z,turn,{size:[.91,.75,.72],material:"wood_light"});
  for (const s of [-1,1]) fit(r,id+(s<0?"_a":"_b"),"chair",x+(turn?0:s*.8),z+(turn?s*.8:0),
    turn?(s<0?0:2):(s<0?1:3),{material});
}
bistro(cafe,"pair",-5.56,3.87,0,"car_9");
bistro(cafe,"duo",-2.64,3.86,1,"car_8");
fit(cafe,"papers","paper",-5.72,3.83,0,{y:.75});
fit(cafe,"lounge","sofa",3.06,1.96,3,{material:"car_9",size:[2.36,.89,.97]});
fit(cafe,"low_table","table",1.97,1.99,1,{size:[1.23,.48,.57],material:"wood_stock"});
fit(cafe,"journal","paper",1.89,2.1,1,{y:.48});
fit(cafe,"reading","chair",2.89,6.38,3,{material:"car_5"});
fit(cafe,"gazette","shelf",3.29,8.62,3,{size:[.92,1.79,.43],material:"wood"});
fit(cafe,"till","checkout",-3.56,6.92,2,{size:[1.83,1.35,.84],material:"steel_green"});
for (const [i,x] of [-2.77,-1.85].entries()) fit(cafe,"milk_"+i,"fridge",x,8.84,2,{material:"metal"});
for (const [i,x] of [-6.56,-5.22,-3.78,-2.31].entries())
  fit(cafe,"window_seat_"+i,"chair",x,1.14,2,{material:i%2?"wood":"car_9",size:[.44,1.03,.45]});
fit(cafe,"cooling","ac",3.46,3.12,3,{y:2.56});
fit(cafe,"outlet","socket",-7.54,4.26,1,{y:.62});
fit(cafe,"switch","socket",.83,9.26,2,{y:1.23});

fit(kitchen,"wash_up","basin",-5.52,13.26,2,{size:[1.07,.93,.6]});
fit(kitchen,"chiller","fridge",-3.33,13.13,2,{size:[.89,.96,.74],material:"metal"});
fit(kitchen,"pastry_block","table",-5.31,11.37,0,{size:[1.54,.91,.78],material:"wood_light"});
fit(kitchen,"water","bottle",-4.85,11.55,0,{y:.91});
fit(kitchen,"handwash","basin",-3.41,9.84);
fit(kitchen,"rota","notice_board",-4.89,9.55,0,{y:1.31});
fit(kitchen,"socket","socket",-7.56,11.34,1,{y:1.19});
fit(kitchen,"extraction","ac",-7.45,12.62,1,{y:2.62});
fit(store,"dry_goods","stocked_rack",-1.51,9.98,0,{size:[1.93,1.98,.64],material:"wood"});
fit(store,"reserve","cabinet",.18,11.31,3,{size:[1.46,1.9,.56],material:"steel_green"});
fit(store,"inventory","notice_board",-2.55,12.78,1,{size:[.96,.71,.06],y:1.23});
fit(store,"sack","carton",.11,10.02);
fit(store,"cups","carton",.11,10.02,0,{y:.34});
fit(store,"socket","socket",-2.56,10.35,1,{y:1.24});
fit(wc,"toilet","toilet",2.88,13.13,2);
fit(wc,"hand_basin","basin",3.27,10.63,3);
fit(wc,"cleaners","cabinet",1.12,11.56,1,{size:[.94,1.94,.52],material:"car_9"});
fit(wc,"vent","ac",1.59,13.45,2,{y:2.56});
fit(wc,"switch","socket",2.78,9.53,0,{y:1.17});
bistro(patio,"parasol_a",6.42,1.92,1,"car_1");
bistro(patio,"parasol_b",6.39,6.55,0,"steel_green");
fit(patio,"spring_water","bottle",6.65,2.03,0,{y:.75});
fit(patio,"bench","sofa",5.69,8.57,2,{size:[2.15,.84,.78],material:"wood"});
for (const [id,x,z,w,t] of [["street",6.53,.2,1.97,0],["east",7.58,4.68,8.85,1],["rear",5.71,9.23,3.6,0]])
  fit(patio,id+"_rail","rail",x,z,t,{size:[w,1.04,.11],material:"steel_green"});

// The case, syrup pumps and brewed drinks are separate pool records so their stock can disappear independently.
function fixture(ctx,r,id,colors) {
  const parts=[],colliders=[];
  function box(x,y,z,w,h,d,slot) {
    parts.push({id:id+"_"+parts.length,k:"box",p:[x,y,z],s:[w,h,d],c:colors[slot]});
  }
  function solid(x,z,w,h,d) { colliders.push({p:[x,h/2,z],s:[w,h,d]}); }
  function finish() { ctx.add({id,room:r.id,tier:"base",parts,colliders,at:parts[0].p}); }
  return {box,solid,finish};
}
function cup(box,x,y,z,slot="paper") {
  box(x,y+.012,z,.172,.024,.156,"chrome");
  box(x,y+.073,z,.107,.098,.107,slot);
  box(x,y+.128,z,.087,.012,.087,"liquid_dark");
  box(x+.071,y+.078,z,.035,.048,.035,slot);
}
function counter({box,solid,finish}) {
  for (const [x,w,h] of [[-5.94,2.82,.96],[-1.78,1.65,.69]]) {
    box(x,(h-.065)/2,6.92,w-.09,h-.065,.77,"steel_green");
    box(x,h-.0325,6.92,w,.065,.88,"wood_light");
    for (let i=0;i<Math.floor((w-.16)/.123);i++)
      box(x-w/2+.13+i*.123,h*.5+.03,6.521,.041,h-.21,.028,"wood_stock");
    box(x,.082,6.505,w-.086,.061,.052,"brass");
    solid(x,6.92,w,h===.69?1.458:h,.88);
  }
  // Display base at 690 mm, three staggered trays and transparent guest-side glazing.
  for (const y of [.714,.962,1.21]) box(-1.78,y,6.92,1.55,.048,.727,"chrome");
  for (const x of [-2.57,-.99]) for (const z of [6.53,7.31]) box(x,1.056,z,.046,.732,.046,"brass");
  box(-1.78,1.44,6.92,1.65,.036,.866,"metal_dark");
  // Edge reflections leave each shelf visible even under the opaque ink pass.
  for (const y of [.716,.964,1.212]) box(-1.78,y,6.519,1.522,.032,.014,"glass_clear");
  for (const x of [-2.57,-.99]) box(x,1.372,6.92,.014,.065,.714,"glass_clear");
  box(-1.78,1.395,6.884,1.42,.054,.078,"lamp_glow");

  finish();
}
function pastries({box,finish},random) {
  for (let row=0;row<3;row++) for (let j=0;j<6;j++) {
    if (random()<.11 && j!==2) continue;
    const x=-2.39+j*.244, y=.738+row*.248;
    const icing=["blossom","paper","wood_light"][row];
    box(x,y+.041,6.8,.182,.082,.221,row===1?"liquid_dark":"cardboard");
    box(x,y+.094,6.8,.154,.024,.203,icing);
    box(x-.021,y+.121,6.8,.059,.03,.059,row===2?"liquid_dark":"car_1");
  }
  finish();
}
function espresso({box,solid,finish}) {
  box(-4.66,.424,8.916,2.77,.848,.69,"wood_stock");
  box(-4.66,.884,8.916,2.87,.072,.783,"chrome");
  solid(-4.66,8.916,2.87,.92,.783);
  // Machine body, drip tray, illuminated fascia, group heads and steam wand.
  box(-4.85,.961,8.886,1.071,.082,.624,"metal_dark");
  box(-4.85,1.134,9.042,1.026,.264,.288,"car_1");
  box(-4.85,1.388,8.91,1.118,.244,.563,"car_1");
  box(-4.85,1.381,8.606,1.047,.143,.045,"chrome");
  box(-4.85,1.395,8.572,.196,.084,.023,"screen_on");
  for (const x of [-5.093,-4.607]) {
    box(x,1.217,8.788,.16,.098,.16,"metal_dark");
    box(x,1.205,8.613,.045,.048,.19,"plastic_black");
    for (let i=-1;i<=1;i++) box(x+i*.079,1.372,8.566,.048,.042,.035,i?"soot":"lamp_glow");
    cup(box,x,1.002,8.78);
    cup(box,x,1.51,8.92);
  }
  box(-5.324,1.154,8.688,.03,.224,.032,"chrome");
  for (const x of [-4.02,-3.62]) {
    box(x,.947,8.89,.297,.054,.407,"rubber");
    box(x,1.124,8.955,.196,.3,.206,"metal_dark");
    box(x,1.204,8.801,.119,.092,.102,"chrome");
    box(x,1.375,8.955,.257,.202,.25,"liquid_dark");
    box(x,1.492,8.955,.288,.032,.276,"soot");
    box(x,1.403,8.824,.196,.048,.012,"brass");
  }
  for (const y of [1.697,2.132]) box(-4.665,y,9.091,2.794,.052,.337,"wood_light");
  finish();
}
function drinks({box,finish},random) {
  for (const [i,y] of [1.723,2.158].entries()) for (let j=0;j<12;j++) {
    const x=-5.866+j*.217, h=.195+random()*.067;
    const slot=["car_8","brass","steel_green","liquid_dark","leaf_red"][Math.floor(j/3)+i];
    box(x,y+h/2,9.116,.104,h,.107,slot);
    box(x,y+h+.038,9.116,.044,.076,.045,"plastic_black");
    box(x-.018,y+h+.087,9.116,.104,.022,.038,"chrome");
    box(x,y+h*.53,9.054,.088,.077,.017,"paper");
  }
  cup(box,-5.88,.96,6.85,"car_1");
  cup(box,-5.54,.96,6.86);
  cup(box,-2.68,.75,3.92);
  cup(box,-5.31,.75,3.96,"car_9");
  cup(box,-5.45,.866,.389);
  finish();
}
function seating({box,solid,finish}) {
  box(-4.45,.83,.414,5.38,.072,.503,"wood_light");
  for (const x of [-6.96,-4.45,-1.94]) box(x,.397,.399,.094,.794,.416,"wood_stock");
  solid(-4.45,.414,5.38,.866,.503);
  box(1.987,.012,2.142,2.018,.024,2.352,"car_8");
  for (const x of [1.11,2.864]) box(x,.032,2.142,.044,.016,2.213,"tan");
  for (const [x,z] of [[-6.28,6.91],[-4.91,6.91],[-3.55,6.91],[-2.18,6.91],[-5.56,3.87],[-2.64,3.86]]) {
    box(x,2.961,z,.025,1.006,.025,"soot");
    box(x,2.395,z,.264,.126,.264,"brass");
    box(x,2.297,z,.398,.07,.398,"steel_green");
    box(x,2.222,z,.216,.08,.216,"lamp_glow");
  }
  finish();
}
function bake({box,solid,finish}) {
  box(-7.125,.808,12.49,.794,1.616,1.19,"metal");
  for (const y of [.482,1.125]) {
    box(-6.689,y,12.49,.078,.552,1.084,"metal_dark");
    box(-6.638,y,12.408,.024,.37,.814,"glass_dark");
    box(-6.597,y+.207,12.405,.106,.044,.84,"plastic_black");
    for (const h of [-.126,.012,.15]) box(-6.633,y+h,12.941,.034,.071,.067,h>0?"light_red":"chrome");
  }
  solid(-7.125,12.49,.912,1.616,1.19);
  box(-7.23,.444,11.032,.592,.888,1.298,"steel_green");
  box(-7.23,.92,11.032,.674,.064,1.386,"chrome");
  for (let i=0;i<5;i++) box(-7.21,.976+i*.048,10.768,.43,.048,.711,i%2?"metal":"metal_dark");
  solid(-7.23,11.032,.674,.952,1.386);
  box(-3.33,.991,13.13,.949,.062,.785,"wood_light");
  for (const z of [13.02,13.26]) cup(box,-3.57,1.022,z);
  box(-5.56,.93,11.37,.79,.04,.534,"metal");
  for (const x of [-5.792,-5.56,-5.328]) for (const z of [11.256,11.476])
    box(x,.998,z,.168,.096,.145,"cardboard");
  finish();
}
function access({box,solid,finish}) {
  box(-.057,3.357,13.042,1.015,.089,.962,"metal_dark");
  box(-.057,3.29,13.042,.901,.045,.842,"metal");
  box(-.057,3.242,12.774,.279,.051,.056,"brass");
  for (const x of [-.367,.253]) box(x,1.634,13.338,.054,3.268,.069,"metal_dark");
  for (let i=0;i<11;i++) box(-.057,.236+i*.27,13.338,.566,.044,.048,"chrome");
  for (const y of [.88,2.62]) for (const x of [-.367,.253])
    box(x,y,13.484,.044,.062,.223,"metal");
  solid(-.057,13.338,.668,3.268,.087);
  finish();
}
function washroom({box,finish}) {
  box(3.538,1.515,10.63,.067,.937,.838,"chrome");
  box(3.496,1.515,10.63,.017,.85,.744,"glass_shop");
  box(3.477,1.32,11.295,.162,.34,.204,"paper");
  box(3.383,1.286,11.295,.026,.094,.111,"glass_dark");
  for (const y of [.75,1.02]) box(3.408,y,12.836,.052,.052,.95,"chrome");
  for (const z of [12.391,13.28]) for (const y of [.75,1.02])
    box(3.528,y,z,.188,.039,.039,"metal");
  box(2.146,1.096,13.504,.241,.208,.146,"plastic_white");
  box(2.146,.94,13.419,.171,.224,.024,"paper");
  finish();
}
function shades({box,finish}) {
  for (const [x,z,tone] of [[6.42,1.92,"car_1"],[6.39,6.55,"steel_green"]]) {
    box(x,1.506,z,.062,1.512,.062,"wood_stock");
    for (let i=-4;i<=4;i++) {
      const depth=2.28-.122*Math.max(0,Math.abs(i)-2);
      box(x+i*.25,2.306,z,.25,.088,depth,i%2?tone:"paper");
      for (const s of [-1,1]) box(x+i*.25,2.201,z+s*(depth/2-.032),.25,.122,.064,i%2?tone:"paper");
    }
    box(x,2.403,z,.36,.106,.36,tone);
  }
  finish();
}

// Wall-mounted pieces follow their own cut wall. The green and brass band continues through the service rooms.
function wallKit(api,ctx,r,colors) {
  for (const f of ctx.faces.filter(f=>f.room===r.id && !f.wall.startsWith("backing_"))) {
    const parts=[];
    const panel=(u,y,depth,w,h,d,slot)=>parts.push(api.faceBox(f,u,y,depth,w,h,d,colors[slot]));
    const mount=(u,y,w,h)=>api.markUsed(ctx.used,f.wall,u-w/2,u+w/2,y-h/2,y+h/2);
    const mid=(f.s0+f.s1)/2, length=f.s1-f.s0-.47;
    panel(mid,3.144,.062,length,.183,.064,"steel_green");
    panel(mid,3.028,.06,length,.049,.06,"brass");
    for (const {x0,x1} of f.spans) {
      if (x1-x0>.43) panel((x0+x1)/2,.161,.021,x1-x0-.36,.088,.042,"wood_stock");
    }
    for (const [lo,hi] of f.holes) {
      const u=(lo+hi)/2;
      if (hi-lo>2) continue;
      panel(u,2.39,.052,.528,.219,.104,"steel_green");
      parts.push(api.faceDecal(f,u,2.39,.117,.48,.188,"exit"));
    }
    for (const w of windows.filter(w=>w.room===r.id && w.wall===f.side)) {
      for (const s of [-1,1]) panel(w.at+s*(w.w/2+.036),.9+w.h/2,.02,.054,w.h+.035,.04,"wood_stock");
      panel(w.at,.9+w.h/2,.02,.044,w.h,.04,"wood");
      mount(w.at,1.71,w.w+.178,w.h+.32);
    }
    if (r===cafe && f.side==="front") {
      // Two chalkboards above the milk coolers. Cup pictograms and menu strokes, no logos.
      for (const u of [-2.519,-.946]) {
        panel(u,2.464,.054,1.49,.833,.108,"wood_light");
        panel(u,2.464,.122,1.396,.747,.028,"soot");
        for(let j=0;j<5;j++) {
          const y=2.69-j*.113;
          panel(u-.182,y,.145,.573+(j*3%5)*.081,.024,.018,j?"paper":"brass");
          panel(u+.478,y,.145,.127,.024,.018,"paper");
        }
        mount(u,2.464,1.49,.833);
      }
      mount(-4.665,1.984,2.83,1.14);
    }
    if (r===cafe && f.side==="left") {
      for (const u of [1.14,4.46,6.29,8.01]) {
        panel(u,1.704,.04,1.076,1.189,.08,"wood_stock");
        panel(u,1.704,.093,.978,1.09,.026,u>5?"car_9":"car_8");
        panel(u,1.642,.119,.453,.307,.026,"paper");
        panel(u+.281,1.666,.12,.109,.14,.024,"brass");
        panel(u,1.418,.119,.635,.039,.026,"paper");
        for (const s of [-1,1]) panel(u+s*.089,1.943,.119,.035,.18,.026,"tan");
        mount(u,1.704,1.11,1.21);
      }
    }
    if ((r===cafe && f.side==="right") || (r===kitchen && f.side==="front")) {
      const u=r===cafe?3.59:-4.185;
      panel(u,1.04,.126,.18,.552,.24,"plastic_red");
      panel(u,1.072,.255,.128,.159,.018,"paper");
      panel(u,1.349,.127,.062,.066,.061,"chrome");
      panel(u-.04,1.403,.127,.223,.042,.054,"soot");
      panel(u-.129,1.104,.127,.028,.556,.033,"rubber");
      panel(u,1.672,.033,.226,.288,.066,"plastic_red");
      panel(u,1.672,.077,.086,.174,.022,"paper");
      mount(u,1.299,.365,1.166);
    }
    if (r===kitchen && f.side==="right" || r===store && f.side==="right" || r===wc && f.side==="left") {
      const u=r===kitchen?10.13:r===store?11.22:10.503;
      panel(u,2.571,.054,.76,.254,.108,"metal_dark");
      for (let j=0;j<4;j++) panel(u,2.479+j*.061,.124,.687,.029,.032,"chrome");
    }
    ctx.add({id:"cafe_wall_"+f.key,room:r.id,wall:f.wall,tier:"base",at:api.onFace(f,mid,1.7,0),parts});
  }
}
export function dress(api,ctx) {
  const colors=resolvePalette(palette,ctx.world.city?.layout?.split("_")[0],ctx.seed);
  for (const r of rooms) {
    if (!ctx.world.rooms[r.id]) continue;
    if (r!==patio) wallKit(api,ctx,r,colors);
    const group=id=>fixture(ctx,r,id,colors);
    if (r===cafe) {
      counter(group("fluted_bar"));
      espresso(group("coffee_bench"));
      pastries(group("fresh_pastries"),api.rng(api.hash32(ctx.seed+":pastries")));
      drinks(group("fresh_drinks"),api.rng(api.hash32(ctx.seed+":syrup")));
      seating(group("ledge_pendants"));
    } else if (r===kitchen) bake(group("bakery"));
    else if (r===store) access(group("roof_access"));
    else if (r===wc) washroom(group("mirror_rails"));
    else if (r===patio) shades(group("parasols"));
  }
}

function disruption({world,state}) {
  const add=[],remove=[];
  // P0f owns chairs, stock, doors and glazing. These patches concern only the counter and its contents.
  if (world.rooms.coffeehouse) {
    if (state!=="barricaded") remove.push("fresh_pastries");
    if (state==="looted" || state==="overrun") remove.push("fresh_drinks");
    if (state==="barricaded") {
      const p=[2.112,.481,.511],s=[1.946,.962,.531];
      add.push({type:"dressing",id:"window_trunk",cut:"keep",colliders:[{p,s}],parts:[
        {k:"box",id:"trunk",p,s,c:palette.slots.wood_stock},
        {k:"box",id:"trunk_rim",p:[2.112,.998,.511],s:[1.996,.072,.567],c:palette.slots.brass},
      ]});
    } else {
      const id=state==="looted"?"torn_labels":"lost_receipts";
      add.push({type:"dressing",id,cut:"keep",parts:Array.from({length:7},(_,i)=>({
        id:id+i,k:"decal",n:"y",p:[-2.79+i*.297,.016,5.77+Math.sin(i)*.32],s:[.16,.241],
        t:state==="overrun"?"scuff":"paper",r:i*.94,v:i%3,
      }))});
    }
  }
  if (world.rooms.terrace && state==="overrun") remove.push("parasols");
  return {add,remove};
}
export const states={clean:{},abandoned:disruption,looted:disruption,barricaded:disruption,overrun:disruption};
