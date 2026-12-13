import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "gas_station", author: "codex-gas", status: "review", version: 1,
  types: ["gas_station"], sites: [],
  research: [
    "References for adjacency and scale, City of Ottawa Urban Design Guidelines for Gas Stations, p. 14, https://documents.ottawa.ca/sites/default/files/documents/con029025.pdf#page=14",
    "ORNL convenience store prototype, fig. 13, https://info.ornl.gov/sites/publications/Files/Pub189705.pdf#page=18",
    "Los Angeles planning packet, retail layout on p. 55, https://planning.lacity.gov/plndoc/Staff_Reports/2023/09-20-2023/ZA_2021_639_CUB_1A_Commission_Packet.pdf#page=55",
    "Original 36 × 33 m roadside set. The atlas threshold is the drive in the middle of the street frontage.",
    "A red and cream canopy clears 4.5 m. Four double-sided dispensers stand on two raised islands 7 m apart.",
    "An apron separates the kiosk from the cars. A wash queue runs up the east edge, clear of the air and water station.",
    "Flush fill covers occupy a striped strip off the public path. A return fence screens the refuse bins on the west.",
    "The 13 × 9 m public kiosk has central snack runs, chilled drinks, a cash machine, coffee urns and a roller grill.",
    "A glazed till faces the aisle. A second serving hatch overlooks the drive when the front shutter is down.",
    "The 5 × 5 m manager's office holds the deposit safe, surveillance desk, printer, files and shift records.",
    "The 8 × 5 m staff store has cartons, reserve stock, a roof ladder, a rear delivery exit and an internal door to the office.",
    "Two individually entered toilets open to the forecourt. The larger cubicle has a changing ledge and grab rails.",
    "A separate 6 × 12 m drive-through wash has two raised shutters, wheel guides, brush drums, dryer and drain grates.",
    "The kiosk, store and wash all have separate ways out. Personnel doors are 0.96 × 2.1 m.",
  ],
};

const rooms = [], links = [], windows = [];
export const marks = {};
export const program = {
  storeyHeight:3.6, floors:1, rooms, links, windows,
  site:{buildings:[{id:"shop",rect:[-8,19,5,33]},{id:"toilets",rect:[5,19,11.5,23]},{id:"wash",rect:[12,19,18,31]}]},
};

function room(id,building,rect,names,row="back") {
  const words=names.split("|");
  const r={id,rect,words,name:words[0],row,floor:0,marks:[],components:[],furnish:false,
    ...(building ? {building,kind:"station"} : {outdoor:true,kind:"grounds"})};
  rooms.push(r);
  return r;
}
const yard=room("forecourt",null,[-18,0,18,19],"forecourt|gas station|petrol station|fuel pumps|pump island|canopy|filling station|air and water|tank hatches|dumpster corner|service station");
const shop=room("kiosk","shop",[-8,19,5,28],"kiosk|convenience store|mini mart|cashier|shop floor|checkout|cooler wall|coffee counter|night hatch|ATM|till|hot dog counter");
const office=room("office","shop",[-8,28,-3,33],"back office|manager's office|CCTV|security monitor|cash safe|surveillance desk|office safe");
const stock=room("stock","shop",[-3,28,5,33],"stock room|stockroom|supply closet|delivery door|goods in|store room|roof hatch|storeroom");
const west=room("west_wc","toilets",[5,19,8,23],"west restroom|outside toilet|west bathroom|left lavatory|west loo|west washroom");
const east=room("east_wc","toilets",[8,19,11.5,23],"family restroom|east toilet|family bathroom|east lavatory|changing table|east washroom|accessible loo");
const wash=room("car_wash","wash",[12,19,18,31],"car wash|wash bay|vehicle wash|carwash|brush rollers|wash tunnel|drying arch");

function spot(r,id,x,z,description) {
  const [a,b,c,d]=r.rect;
  r.marks.push([id,"point",(x-a)/(c-a),(r.row==="front"?d-z:z-b)/(d-b),{description}]);
  marks[id]=description;
}
function threshold(r,id,wall,at,entry=false) {
  const [a,b,c,d]=r.rect;
  const x=wall==="left"?a+.88:wall==="right"?c-.88:at;
  const z=wall==="back"?b+.88:wall==="front"?d-.88:at;
  spot(r,"brace_"+id,x,z,"Barricade the "+id.replaceAll("_"," "));
  if(entry) spot(r,"entry_"+id,x,z,"Inside approach to the "+id.replaceAll("_"," "));
}
function door(id,a,b,side,at,extra={}) {
  links.push({id,between:[a.id,b?.id??"outside"],at,kind:"hinged",width:.96,height:2.1,state:"closed",...(!b?{wall:side}:{}),...extra});
  threshold(a,id,side,at,!b||b.outdoor);
}
function windowAt(id,r,wall,at,w,h=1.28) {
  windows.push({id,room:r.id,wall,at,w,h});
  threshold(r,id,wall,at);
}
door("street_drive",yard,null,"back",0,{kind:"passage",width:7,state:"open"});
door("wash_lane",yard,null,"back",15,{kind:"passage",width:4,state:"open"});
door("kiosk_shutter",shop,yard,"back",0,{kind:"roller",width:2.14,height:2.5,state:"open"});
door("office_door",office,shop,"back",-4.34);
door("stock_door",stock,shop,"back",2.5);
door("staff_door",office,stock,"right",30.15);
door("delivery_exit",stock,null,"front",3.8,{width:1});
door("side_exit",shop,null,"left",21.12);
door("west_door",west,yard,"back",6.36);
door("family_door",east,yard,"back",9.45);
const shutter={kind:"roller",width:3.44,height:3.04,state:"open"};
door("wash_entry",wash,yard,"back",15,shutter);
door("wash_exit",wash,null,"front",15,shutter);
windowAt("display_west",shop,"back",-5.81,3.1,1.54);
windowAt("display_east",shop,"back",-2.61,2.34,1.54);
windowAt("night_hatch",shop,"back",3.32,1.12,.85);
windowAt("office_light",office,"left",30.7,1.26);
windowAt("wash_light",wash,"right",25,2.33,1.54);

spot(yard,"air_water",-11.53,5.5,"Inflator and water hose at the west curb");
spot(yard,"fuel_source",-13.36,10.24,"Painted fill covers over the underground tanks");
spot(yard,"bin_hide",-14.72,16.48,"Concealment behind the refuse screen");
spot(yard,"pump_tools",-2.41,6.19,"Nozzle and hose by the first dispenser");
spot(yard,"pump_gap",0,9.5,"Open lane between the two islands");
spot(yard,"abandoned_cars",5.7,9.25,"Approach the car beside the east island");
spot(yard,"vehicle_access",15,14.15,"Queue for the drive-through wash");
spot(shop,"shut_off",1.56,20.09,"Emergency fuel shut-off beside the shutter");
spot(shop,"cashier",3.43,20.41,"Operator side of the screened register");
spot(shop,"night_service",3.32,19.82,"Serve through the night window");
spot(shop,"queue",3.4,22.51,"Public side of the cashier glass");
spot(shop,"coffee",-1.7,26.22,"Hot drinks and roller grill");
spot(shop,"cash_machine",-6.57,20.84,"ATM keypad near the entrance");
spot(shop,"aisle_hide",-4.54,24.24,"Hide across the aisle from the drinks cases");
spot(office,"cctv",-5.16,31.38,"Review the four forecourt feeds");
spot(office,"deposit",-7.05,29.91,"Safe for shift deposits");
spot(stock,"supply_stash",-1.51,31.25,"Cartons of bottled water beside the racking");
spot(stock,"roof_route",1.96,31.95,"Fixed ladder to the roof hatch and high ground");
spot(stock,"fire_escape",3.8,31.5,"Escape by the delivery door");
spot(wash,"choke",15,23.6,"Narrow route between the wash brushes");

function fit(r,id,kind,x,z,turn=0,options={}) {
  const {y=0,...spec}=options;
  r.components.push({id,kind,at:[x-r.rect[0],y,z-r.rect[1]],turn,...spec});
}
for(const x of [-5.75,-3.12,-.52]) for(const [i,z] of [23.36,24.75].entries())
  fit(shop,"snacks_"+shop.components.length,"stocked_rack",x,z,i?3:1,{size:[1.33,1.39,.88]});
for(let i=0;i<5;i++) fit(shop,"cooler_"+i,"fridge",-7.39,22.78+i,1,{size:[.93,2.12,.83],material:"steel_green"});
fit(shop,"checkout","checkout",3.35,21.46,0,{size:[2.72,1.28,.77],material:"car_9"});
fit(shop,"shield","window",3.36,21.75,0,{y:1.13,size:[2.69,1.32,.105]});
fit(shop,"drinks","vending",4.33,25.47,3);
fit(shop,"cold_case","fridge",4.37,24.19,3);
fit(shop,"service_air","ac",.22,27.77,2,{y:2.75});
fit(office,"desk","table",-5.55,32.35,2,{size:[2.38,.76,.91],material:"wood_light"});
fit(office,"terminal","computer",-6.03,32.39,2,{y:.76});
fit(office,"printer","printer",-4.82,32.39,2,{y:.76});
fit(office,"chair","chair",-5.94,31.42);
fit(office,"files","file_cabinet",-3.54,32.29,3);
fit(office,"roster","notice_board",-6.05,28.17,0,{y:1.21});
fit(office,"binder","cabinet",-7.37,32.17,1);
for(const [i,x] of [-2.27,-1.13,.01,1.15].entries()) fit(stock,"supplies_"+i,"shelf",x,28.41,0,{size:[1.09,2.15,.48]});
for(const [i,x] of [-2.24,-1.14,-.04].entries()) fit(stock,"reserve_"+i,"cabinet",x,32.48,2);
fit(stock,"bench","table",4.38,29.96,3,{size:[1.95,.78,.82],material:"metal"});
fit(stock,"water","bottle",4.35,30.32,3,{y:.78});
fit(stock,"manifest","paper",4.32,29.76,3,{y:.78});
for(const [i,x] of [-1.78,-1.17,-.56].entries()) fit(stock,"case_"+i,"carton",x,31.75);
for(const [r,x,b] of [[west,5.68,7.33],[east,10.69,8.86]]) {
  fit(r,"toilet","toilet",x,22.47,2);
  fit(r,"basin","basin",b,22.56,2);
  fit(r,"fan","ac",b,22.75,2,{y:2.67});
}

// Parts use site metres, so the same object stays put when seen through a neighbouring door.
function assembly(api,ctx,r,id,colors) {
  const parts=[],colliders=[];
  const shape=(x,y,z,w,h,d)=>({p:[x,y,z].map(api.r3),s:[w,h,d].map(api.r3)});
  const box=(x,y,z,w,h,d,key)=>parts.push({k:"box",...shape(x,y,z,w,h,d),c:colors[key]});
  const solid=(...args)=>colliders.push(shape(...args));
  const finish=()=>ctx.add({id,tier:"base",room:r.id,at:parts[0].p,parts,colliders});
  return {box,solid,finish};
}

function pump({box,solid},x,z,grade) {
  box(x,.565,z,.67,.87,1.16,"car_1");
  box(x,1.425,z,.7,.85,1.23,"plastic_white");
  box(x,1.905,z,.8,.11,1.32,"car_8");
  box(x,1.995,z,.14,.07,.62,"metal_dark");
  box(x,2.22,z,.09,.38,.59,grade);
  solid(x,1,z,.86,2,1.6);
  for(const sign of [-1,1]) {
    const side=(u,y,off,w,h,d,key)=>box(x+sign*off,y,z+u,d,h,w,key);
    side(0,.728,.35,1.07,.112,.03,"plastic_yellow");
    side(0,1.476,.366,1.06,.583,.032,"screen_off");
    side(-.12,1.54,.392,.627,.267,.02,"screen_on");
    for(let i=0;i<4;i++) side(-.32+i*.136,1.553,.41,.085,.068,.016,"glass_dark");
    side(.344,1.527,.399,.21,.235,.034,"metal");
    side(.345,1.58,.427,.166,.027,.022,"rubber");
    for(let i=0;i<3;i++) side(-.324+i*.258,1.285,.403,.195,.096,.042,["plastic_yellow","plastic_green","plastic_red"][i]);
    // The hanging hose forms a U below its bracket. The nozzle rests in a coloured cradle.
    side(sign*.68,1.485,.255,.13,.284,.16,"rubber");
    side(sign*.683,1.426,.35,.097,.225,.03,grade);
    side(sign*.82,1.133,.245,.044,1.39,.044,"rubber");
    side(sign*.68,.89,.245,.046,.9,.046,"rubber");
    side(sign*.75,.416,.245,.182,.044,.046,"rubber");
    side(sign*.705,1.85,.245,.277,.044,.046,"rubber");
  }
}

function canopy(a) {
  const {box,solid}=a;
  box(0,4.64,9.5,17.22,.28,13.4,"plastic_white");
  box(0,4.94,9.5,17.35,.32,13.56,"car_1");
  box(0,5.145,9.5,17.38,.09,13.59,"plastic_yellow");
  box(0,5.245,9.5,17.4,.11,13.62,"car_8");
  for(const x of [-3.5,3.5]) {
    box(x,.065,9.5,1.36,.13,10.41,"concrete");
    solid(x,.08,9.5,1.36,.16,10.41);
    for(const s of [-1,1]) {
      box(x+s*.655,.146,9.5,.05,.032,10.38,"plastic_yellow");
      box(x,2.315,9.5+s*1.03,.51,4.37,.51,"metal");
      box(x,2.96,9.5+s*1.03,.557,.43,.557,"car_1");
      solid(x,2.315,9.5+s*1.03,.557,4.37,.557);
      for(const dx of [-.43,.43]) {
        const px=x+dx,z=9.5+s*4.86;
        box(px,.609,z,.142,.958,.142,"plastic_yellow");
        box(px,.896,z,.161,.127,.161,"rubber");
        solid(px,.565,z,.17,1.13,.17);
      }
      pump(a,x,9.5+s*3.34,x*s>0?"plastic_green":"plastic_yellow");
    }
    for(const z of [6.16,9.5,12.84]) for(const px of [x-1.94,x+1.94]) {
      box(px,4.457,z,.72,.086,1.45,"metal_dark");
      box(px,4.394,z,.64,.04,1.36,"lamp_glow");
    }
  }
  for(const x of [-7.68,-.99,.99,7.68,12.74,17.26]) for(let z=2;z<18;z+=3.2)
    box(x,.014,z,.086,.028,1.78,"line");
}

function serviceCorner({box,solid}) {
  // West kerb, inflator pedestal and return hose.
  box(-12.6,.068,5.5,1.66,.136,2.47,"concrete");
  box(-12.64,.799,5.5,.41,1.326,.62,"plastic_blue");
  box(-12.64,1.61,5.5,.534,.296,.83,"metal");
  box(-12.355,1.61,5.5,.036,.212,.522,"screen_on");
  box(-12.41,1.046,5.5,.05,.29,.29,"chrome");
  for(const z of [5.07,5.93]) box(-12.65,.953,z,.06,1.018,.06,"rubber");
  box(-12.65,.413,5.5,.06,.062,.92,"rubber");
  solid(-12.62,.88,5.5,.64,1.76,1.04);
  for(let i=0;i<3;i++) {
    const x=-15.7+1.31*i;
    box(x,.016,9,1.07,.032,1.07,"metal_dark");
    box(x,.049,9,.91,.034,.91,"metal");
    box(x,.078,9,.58,.024,.58,["car_1","steel_green","plastic_yellow"][i]);
    box(x,.105,9,.265,.03,.052,"rubber");
  }
  for(const z of [8.18,9.82]) box(-14.4,.014,z,4.53,.028,.08,"plastic_yellow");
  for(let i=0;i<14;i++) box(-17.42,1.1,13.68+i*.372,.106,2.2,.346,i%2?"wood":"wood_light");
  for(let i=0;i<12;i++) box(-17.15+i*.372,1.1,13.36,.346,2.2,.106,"wood");
  solid(-17.42,1.1,16.1,.106,2.2,5.25);
  solid(-15.1,1.1,13.36,4.5,2.2,.106);
  for(const z of [14.67,17.09]) {
    for(const s of [-1,1]) box(-16.04,.111,z+s*.76,1.08,.222,.165,"rubber");
    box(-16.04,.85,z,1.33,1.256,2.01,"steel_green");
    box(-16.04,1.53,z,1.39,.104,2.14,"car_11");
    box(-15.35,1.05,z,.05,.4,.69,"paper");
    solid(-16.04,.79,z,1.39,1.58,2.14);
  }
}

const autos=[
  ["island_sedan",[-5.78,0,6.39],[1.78,1.45,4.58],"sedan",Math.PI],
  ["island_estate",[5.9,0,12.47],[1.83,1.55,4.77],"estate",0],
];

function forecourt(api,ctx,colors) {
  const a=assembly(api,ctx,yard,"canopy",colors);
  canopy(a);
  // A horizontal fascia, lit night tray and short posts remain visible from the drive.
  const {box,solid}=a;
  box(-1.5,3.04,18.756,13,.412,.248,"car_1");
  box(-1.5,2.791,18.756,13,.086,.236,"plastic_yellow");
  box(-1.5,3.322,18.692,13.14,.152,.376,"plastic_white");
  box(3.32,.934,18.663,1.46,.108,.434,"chrome");
  box(3.32,1.038,18.676,.748,.1,.349,"metal_dark");
  box(3.32,2.164,18.636,1.61,.127,.488,"car_9");
  box(3.32,2.068,18.584,1.23,.065,.301,"lamp_glow");
  for(const x of [-7.71,-4.22,-1.57,1.57,4.72,8.05,11.27]) {
    box(x,.523,17.92,.151,1.046,.151,"plastic_yellow");
    box(x,.87,17.92,.177,.116,.177,"rubber");
    solid(x,.523,17.92,.177,1.046,.177);
  }
  serviceCorner(a);
  a.finish();
  for(const [id,pos,size,variant,yaw] of autos) ctx.add({id,room:yard.id,tier:"base",at:pos,
    kit:api.kitItem("car",pos,size,{variant,state:"clean",seed:api.hash32(ctx.seed+id)},yaw)});
}

function sales({box,solid}) {
  // The service shutter, night drawer and fuel cut-off are together on the public facade.
  box(0,2.759,19.245,2.453,.36,.326,"metal_dark");
  for(let i=0;i<3;i++) box(0,2.637+i*.108,19.425,2.374,.064,.034,"chrome");
  box(1.56,1.385,19.195,.302,.363,.17,"plastic_yellow");
  box(1.56,1.385,19.318,.193,.188,.076,"light_red");
  box(3.32,.886,19.289,1.5,.092,.479,"metal");
  box(3.32,.984,19.343,.65,.104,.333,"metal_dark");
  box(3.32,.981,19.531,.34,.048,.043,"chrome");
  // Recessed ATM at the west end.
  box(-6.66,.87,19.61,1.11,1.74,.745,"car_11");
  box(-6.66,1.669,20.003,1.02,.102,.041,"screen_on");
  box(-6.66,1.313,20.006,.846,.464,.047,"metal");
  box(-6.75,1.314,20.04,.513,.343,.021,"screen_on");
  box(-6.381,1.35,20.056,.16,.069,.052,"light_amber");
  box(-6.66,1.001,20.055,.96,.102,.235,"chrome");
  box(-6.66,.751,20.013,.464,.064,.061,"rubber");
  solid(-6.66,.87,19.693,1.11,1.74,.96);
  // Coffee station and grill on the rear wall.
  box(-1.55,.46,27.409,4.09,.92,.784,"car_9");
  box(-1.55,.968,27.409,4.17,.096,.858,"wood_light");
  solid(-1.55,.51,27.409,4.17,1.02,.86);
  for(const x of [-3.05,-2.44]) {
    box(x,1.057,27.42,.48,.082,.51,"rubber");
    box(x,1.412,27.504,.397,.628,.306,"chrome");
    box(x,1.761,27.504,.422,.07,.338,"plastic_black");
    box(x,1.461,27.318,.12,.234,.066,"leather");
    box(x,1.345,27.226,.082,.081,.121,"metal_dark");
    box(x,1.195,27.222,.119,.194,.12,"paper");
  }
  for(let i=0;i<4;i++) box(-1.932+i*.148,1.19,27.516,.123,.348,.123,"paper");
  box(-.526,1.112,27.47,1.37,.192,.628,"metal_dark");
  for(let i=0;i<6;i++) {
    const x=-1.079+i*.22;
    box(x,1.243,27.47,.099,.07,.528,"chrome");
    box(x,1.321,27.47,.083,.086,.412,"rust");
  }
  for(const x of [-1.174,.122]) box(x,1.493,27.706,.051,.57,.056,"chrome");
  box(-.526,1.827,27.47,1.422,.098,.661,"car_1");
  box(-.526,1.748,27.37,1.192,.06,.35,"lamp_glow");
}

function backOffice({box,solid},seed) {
  box(-7.26,.64,28.75,1.041,1.28,.812,"metal_dark");
  box(-7.26,.646,29.188,.937,1.143,.064,"metal");
  box(-7.11,.807,29.242,.253,.342,.044,"screen_off");
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) box(-7.18+i*.071,.717+j*.084,29.278,.045,.057,.028,"paper");
  box(-7.417,.554,29.27,.059,.32,.1,"chrome");
  solid(-7.26,.64,28.806,1.041,1.28,.952);
  for(const x of [-6.184,-5.038]) for(const y of [1.64,2.32]) {
    box(x,y,32.823,1.104,.649,.132,"screen_off");
    box(x,y,32.744,1.017,.568,.026,"glass_dark");
    box(x-.394,y+.198,32.72,.133,.04,.022,"light_red");
    for(let i=0;i<5;i++) {
      const h=.095+((i+Math.floor(y*10)+seed)%4)*.058;
      box(x-.373+i*.183,y-.2+h/2,32.715,.136,h,.032,i%2?"screen_on":"glass_shop");
    }
  }
}

function goodsIn({box,solid}) {
  box(1.96,3.424,32.29,1.12,.086,1.21,"metal_dark");
  box(1.96,3.358,32.29,.98,.046,1.07,"metal");
  for(const x of [1.625,2.295]) box(x,1.671,32.701,.063,3.342,.072,"metal_dark");
  for(let i=0;i<11;i++) box(1.96,.206+i*.285,32.701,.607,.043,.051,i===0?"plastic_yellow":"chrome");
  solid(1.96,1.67,32.701,.735,3.34,.082);
  for(let i=0;i<3;i++) {
    const x=-.38+i*.456;
    box(x,.26,30.059,.42,.52,.657,"cardboard");
    box(x,.533,30.059,.081,.026,.641,"tan");
    box(x,.305,29.711,.227,.139,.039,"paper");
    if(i!==1) box(x,.794,30.059,.406,.47,.615,"canvas");
  }
  solid(.076,.52,30.059,1.34,1.04,.66);
}

function restroom({box},family) {
  const x=family?8.86:7.33, side=family?11.32:5.18;
  box(x,1.62,22.828,.917,1.12,.103,"chrome");
  box(x,1.62,22.764,.827,1.007,.025,"glass_shop");
  box(x,1.041,22.728,.961,.038,.23,"plastic_white");
  const soap=x+(family?.654:-.654);
  box(soap,1.33,22.773,.214,.351,.196,"plastic_white");
  box(soap,1.323,22.662,.082,.13,.026,"plastic_blue");
  box(side,.834,21.87,.097,.061,1.214,"chrome");
  box(side,1.024,21.139,.125,.216,.242,"paper");
  box(side,1.601,20.269,.159,.483,.452,"plastic_white");
  box(side,1.334,20.269,.138,.051,.382,"screen_off");
  if(family) {
    box(8.262,1.29,20.51,.21,.967,1.17,"plastic_white");
    box(8.384,1.29,20.51,.034,.798,1.064,"glass_shop");
    box(8.423,1.602,20.51,.044,.067,.411,"metal_dark");
  }
}

function washBay({box,solid}) {
  for(const x of [13.89,16.11]) box(x,.046,25,.12,.092,10.28,"plastic_yellow");
  for(const z of [21.07,28.97]) {
    box(15,.013,z,1.93,.026,.424,"metal_dark");
    for(let i=0;i<16;i++) box(14.112+i*.118,.037,z,.063,.022,.383,"metal");
  }
  for(const z of [22.89,27.13]) {
    for(const x of [12.393,17.607]) {
      box(x,1.486,z,.451,2.972,.517,"car_2");
      box(x,1.653,z-.278,.313,.739,.039,"glass_dark");
      for(let i=0;i<3;i++) box(x,1.478+i*.177,z-.316,.159,.099,.037,["plastic_red","light_amber","plastic_green"][i]);
      solid(x,1.49,z,.46,2.98,.59);
    }
    box(15,3.136,z,5.675,.328,.72,"car_2");
    box(15,3.146,z-.386,3.982,.113,.052,"glass_clear");
    for(const x of [13.27,16.73]) {
      box(x,2.757,z,.142,.43,.141,"metal");
      for(let j=0;j<11;j++) {
        const w=j%2?.923:1.035;
        box(x,.351+j*.209,z,w,.187,w,j%3===0?"glass_shop":z<25?"car_9":"car_2");
      }
      solid(x,1.344,z,1.035,2.688,1.035);
    }
    for(let i=0;i<9;i++) box(14.124+i*.219,2.687,z,.191,.57,.056,"rubber");
  }
  for(const x of [12.24,17.76]) for(let i=0;i<4;i++)
    box(x,1.02,20.63+i*2.61,.213,.091,1.875,"plastic_yellow");
}

function walls(api,ctx,r,colors) {
  for(const f of ctx.faces.filter(f=>f.room===r.id&&!f.wall.startsWith("backing_"))) {
    const parts=[];
    const bar=(u,y,off,w,h,d,slot)=>parts.push(api.faceBox(f,u,y,off,w,h,d,colors[slot]));
    const choice=api.rng(api.hash32(ctx.seed+f.key));
    const accent=r===shop?"car_1":r===wash?"car_2":"car_9";
    for(const {x0,x1} of f.spans) {
      const u=(x0+x1)/2,w=x1-x0-.34;
      if(w<.1) continue;
      bar(u,2.55,.017,w,.153,.067,accent);
      bar(u,2.429,.013,w,.05,.06,r===shop?"plastic_yellow":"chrome");
      bar(u,.187,.014,w,.11,.028,"metal_dark");
      if(w>1.05 && !(r.building==="toilets" && f.side==="front")) {
        bar(u,3.063,.036,.853,.251,.072,"metal_dark");
        for(let i=0;i<4;i++) bar(u,2.977+i*.058,.085,.778,.023,.026,"chrome");
      }
      const count=Math.ceil(w/2.4);
      for(let i=0;i<count;i++) {
        const x=u+w*((i+.5)/count-.5),width=Math.min(.71,w/count*.64);
        if(r.building==="toilets" && (f.side==="front" || f.side===(r===west?"left":"right") && x<21)) continue;
        if(width<.29||!api.wallFree(f,x,width/2,1.2,2.1,ctx.feet)) continue;
        if(windows.some(q=>q.room===r.id&&q.wall===f.side&&Math.abs(x-q.at)<(q.w+width)/2+.15)) continue;
        const art=r===wash?"notice":r===shop?"poster":choice()<.48?"roster":"notice";
        bar(x,1.634,.023,width,.769,.046,"metal");
        parts.push(api.faceDecal(f,x,1.634,.061,width-.064,.705,art,Math.floor(choice()*4)));
        api.markUsed(ctx.used,f.wall,x-width/2,x+width/2,1.21,2.05);
      }
    }
    for(const [lo,hi] of f.holes) {
      const u=(lo+hi)/2;
      if(hi-lo>2.05) continue;
      bar(u,2.388,.052,.531,.221,.104,"steel_green");
      parts.push(api.faceDecal(f,u,2.388,.119,.48,.183,"exit"));
    }
    if(parts.length) ctx.add({id:"trim_"+f.key,room:r.id,tier:"base",wall:f.wall,at:api.onFace(f,(f.s0+f.s1)/2,1.3,0),parts});
  }
}

function extinguisher({box},x,z) {
  box(x,.979,z,.202,.593,.225,"plastic_red");
  box(x,1,z-.127,.131,.223,.029,"paper");
  box(x,1.315,z,.095,.079,.093,"metal_dark");
  box(x-.057,1.374,z,.205,.039,.051,"rubber");
  box(x-.157,1.121,z,.03,.463,.037,"rubber");
  box(x,1.672,z+.096,.277,.283,.051,"plastic_red");
  box(x,1.672,z+.055,.069,.152,.031,"paper");
}

export function dress(api,ctx) {
  const colors=resolvePalette(palette,ctx.world.city?.layout?.split("_")[0],ctx.seed);
  for(const r of rooms) {
    if(!ctx.world.rooms[r.id]) continue;
    if(r===yard) { forecourt(api,ctx,colors); continue; }
    walls(api,ctx,r,colors);
    const a=assembly(api,ctx,r,r.id+"_fittings",colors);
    if(r===shop) { sales(a); extinguisher(a,1.45,27.742); }
    if(r===office) backOffice(a,api.hash32(ctx.seed+r.id)%4);
    if(r===stock) { goodsIn(a); extinguisher(a,2.776,32.741); }
    if(r===west||r===east) restroom(a,r===east);
    if(r===wash) { washBay(a); extinguisher(a,12.71,30.743); }
    a.finish();
  }
}

function disruption({world,state}) {
  const add=[],remove=[];
  if(world.rooms.forecourt) for(const [id,pos,size,variant,rotY] of autos) {
    remove.push(id);
    add.push({id:"stranded_"+id,type:"kit_item",item:"car",pos,size,rotY,cut:"keep",
      params:{variant,seed:id===autos[0][0]?31:19,state:state==="overrun"?"wrecked":"abandoned"}});
  }
  for(const r of rooms.filter(q=>world.rooms[q.id])) {
    const [x,z,X,Z]=r.rect, key="trace_"+r.id;
    if(state==="barricaded") continue;
    add.push({id:key,type:"dressing",cut:"keep",parts:Array.from({length:r===yard?17:6},(_,i)=>({
      k:"decal",id:key+"_"+i,n:"y",p:[(x+X)/2+Math.sin(i*1.97)*(X-x)*.317,.023,(z+Z)/2+Math.cos(i*2.75)*(Z-z)*.32],
      t:state==="looted"?"stain":state==="overrun"?"scuff":"paper",v:i%4,s:[.24,.32],r:i*.73,
    }))});
  }
  return {add,remove};
}
export const states={clean:{},abandoned:disruption,looted:disruption,barricaded:disruption,overrun:disruption};
