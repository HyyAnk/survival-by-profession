import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id: "pharmacy", author: "codex-pharmacy", status: "review", version: 1,
  types: ["pharmacy"], sites: [],
  research: [
    "Victorian Pharmacy Authority, sample floor plan 1 — https://pharmacy.vic.gov.au/wordpress/wp-content/uploads/2026/02/Sample-Pharmacy-Floor-Plan-1.pdf",
    "PSI, retail premises guidance — https://www.psi.ie/practice-supports/guidance-and-guidelines-pharmacists-and-pharmacies/guidelines-premises",
    "Community chemist, 15 × 13 m set, 3.45 m clear height. Dimensions are scene design choices.",
    "Public shop 10 × 7.5 m. Low parallel gondolas leave a central sight line and an open cross aisle to consultation.",
    "Colour-coded first aid, infant supplies and OTC cartons. Street shutter beside glazed entrance, cashier and waiting chairs.",
    "A long collection counter fronts the dispensary. Its staff half-gate is parked open along the right jamb.",
    "Restricted 6.5 × 5.5 m dispensary. Pick from shallow shelf bays and pull-out drawers, check and label at a separate bench.",
    "Controlled stock stays in a steel safe. The medicines fridge is separate from the staff refrigerator.",
    "Private 5 × 4.3 m consultation room off the public floor, with handwash, seated interview and exam couch.",
    "Receiving room 4.5 × 5.5 m, with incoming cartons, sorting surface, returns and separate rear van exit.",
    "Fixed ladder at the delivery end leads to a closed roof hatch. A separate staff fire exit opens to the side.",
    "Staff break room 4 × 5.5 m with kettle, dining table, bag cupboard and rota. Staff WC and cleaning supplies next door.",
  ],
};

const C = (id, kind, x, z, turn = 0, options = {}) => ({ id, kind, at: [x, options.y ?? 0, z], turn,
  ...(options.size && { size: options.size }), ...(options.material && { material: options.material }) });
const spec = (id, name, rect, words, components, points, row = "front") => {
  const [a,b,c,d] = rect;
  // The complete furniture layout is provided here. Suppress the generic office and shop furniture.
  return { id, name, kind: id, building: "chemist", row, rect, words, components, furnish: false,
    marks: points.map(([key,x,z,description,kind = "point"]) => [
      key, kind, (x-a)/(c-a), (row === "front" ? d-z : z-b)/(d-b), { description },
    ]) };
};

const sales = spec("sales", "sales floor", [-5,0,5,7.5],
  ["sales floor","drugstore","chemist's shop","pharmacy","front roller shutter","OTC aisles","baby aisle","first aid aisle","till","checkout"], [
    C("till","checkout",8.24,5.98,2,{ material:"steel_green" }),
    ...[2.3,7.22].flatMap((x,i) => [2.94,4.23].map((z,j) =>
      C((i ? "infant" : "otc")+j,"stocked_rack",x,z,1,{size:[1.25,1.26,.78]}))),
    ...[5.5,6.15,6.8].map((z,i)=>C("wait"+i,"chair",.62,z,1,{material:"car_9"})),
    C("air","ac",5.1,.24,0,{y:2.7}), C("returns","notice_board",9.87,4.32,3,{y:1.18}),
  ], [
    ["entry_line",0,1,"Inside the glass street entrance"], ["shutter_brace",2.48,1,"Brace the rolling shopfront"],
    ["west_glass",-2.62,.88,"Board the street display"], ["queue",-2.1,6.25,"Prescription collection queue"],
    ["till_hide",3.57,6.78,"Crouch behind checkout"], ["baby",3.18,3.64,"Infant-care side of the low rack"],
    ["first_aid",-3.82,2.36,"Dressings and bandages"], ["otc",-1.73,3.66,"Non-prescription aisle"],
    ["consult_brace",4.07,2.02,"Brace the consultation door"], ["counter_brace",-2.5,6.48,"Secure the collection opening"],
  ]);

const dispensary = spec("dispensary","prescription dispensary",[-5,7.5,1.5,13],
  ["dispensary","behind the counter","pharmacist's counter","prescription counter","dispensing bench","controlled-drugs safe","medicine drawers","dispensary half-door","prescription pickup"], [
    C("cold_chain","fridge",.62,4.84,2,{material:"glass_shop"}),
    C("wash","basin",.42,1.79,1), C("labels","printer",1.7,2.94,1,{y:.92}),
    C("records","computer",1.7,3.78,1,{y:.92}), C("air","ac",3.11,5.25,2,{y:2.73}),
    C("sample","bottle",1.73,2.36,0,{y:.92}), C("dispensing_socket","socket",.12,3.1,1,{y:1.25}),
  ], [
    ["half_door",.02,8.55,"Staff gate and narrow crossing"], ["safe",-0.05,11.65,"Controlled medicines vault"],
    ["pull_out",-2.14,11.63,"Shallow prescription drawers"], ["counting",-2.44,10.3,"Label and checking station"],
    ["cold_store",-4.38,11.39,"Refrigerated medicines"], ["transfer_brace",.55,10.07,"Brace the receiving door"],
  ],"back");


const consultation = spec("consultation","consultation room",[5,0,10,4.3],
  ["consultation room","consulting room","private consultation","counselling room","counseling room","exam room","patient interview"], [
    C("exam","bed",4.29,2.66,0,{size:[.93,.69,2.12], material:"car_9"}),
    C("sink","basin",4.5,.55,3), C("records","file_cabinet",.53,.56),
    C("patient","chair",1.31,2.97,1,{material:"fabric"}), C("pharmacist","chair",3.22,3.04,3),
    C("patient_notes","paper",2.25,3.22,0,{y:.76}), C("air","ac",2.5,.23,0,{y:2.54}),
    C("advice","notice_board",2.33,4.16,2,{y:1.23}),
  ], [
    ["quiet_corner",5.87,3.48,"Concealment behind patient seating"], ["exam_couch",8.55,2.08,"Approach beside the examination couch"],
    ["privacy_glass",7.28,.95,"Brace the frosted front pane"],
  ]);

const stock = spec("stock","stock room",[1.5,7.5,6,13],
  ["stock room","storeroom","stockroom","goods in","receiving","delivery bay","back door","roof ladder","supplies"], [
    C("unpack","stocked_rack",1.27,.64,0,{size:[1.96,1.85,.7]}),
    C("returns","cabinet",.55,4.67,1,{size:[1,1.78,.59]}),
    C("manifest","notice_board",3.47,.14,0,{y:1.13}),
    C("carton_a","carton",3.85,1.02), C("carton_b","carton",3.36,1.32,1),
    C("carton_c","carton",3.85,1.02,0,{y:.34}), C("carton_d","carton",3.64,4.34,1,{y:.84}),
    C("seal","paper",3.66,3.77,0,{y:.84}),
  ], [
    ["stash",2.84,9.12,"Reserve medical stock"], ["van",3.57,11.98,"Unload the delivery van at the rear exit"],
    ["roof_ladder",4.59,12.7,"Fixed access to roof hatch","ladder"], ["high_ground",4.55,11.9,"Foot of the high roof lookout"],
    ["staff_brace",5.06,10.09,"Brace the staff threshold"], ["returns_hide",2.64,11.48,"Blind corner by returns"],
  ],"back");

const staff = spec("staff","staff room",[6,7.5,10,13],
  ["staff room","break room","staff lounge","tea room","lunch room","staff kitchen","side exit","fire door"], [
    C("food","fridge",.62,4.83,2), C("sink","basin",3.44,5.04,2), C("coats","cabinet",.59,.67),
    C("lunch","table",1.55,3.63,0,{size:[1.15,.75,.72],material:"wood_light"}),
    C("seat_a","chair",1.54,2.86,0), C("seat_b","chair",2.49,3.64,3),
    C("rota","notice_board",.16,1.17,1,{y:1.26}), C("air","ac",2.05,5.26,2,{y:2.63}),
    C("flask","bottle",2.6,4.99,0,{y:.9}),
  ], [
    ["staff_exit",9.08,9.67,"Side fire exit and barricade"], ["wash_brace",8.24,8.42,"Brace the washroom door"],
    ["ration",7.28,11.83,"Preserved food and drinking water"],
  ],"back");

const washroom = spec("washroom","staff washroom",[5,4.3,10,7.5],
  ["staff toilet","staff WC","washroom","restroom","lavatory","cleaning cupboard","toilets"], [
    C("wc","toilet",.64,1.07,1), C("basin","basin",2.65,.49),
    C("cleaners","cabinet",.78,2.62,0,{size:[1.02,1.92,.55]}),
    C("extract","ac",4.77,1.5,3,{y:2.41}), C("outlet","socket",3.4,.12,0,{y:1.17}),
  ], [["wash_hide",6.78,6.74,"Screened by cleaning cupboard"],["wash_glass",9.12,5.71,"Brace the side ventilation pane"]]);

const link = (id, a, b, at, extra = {}) => ({id, between:[a,b], at, kind:"hinged", width:.99, height:2.1, glass:false, ...extra});
export const program = {
  site: {buildings:[{id:"chemist",rect:[-5,0,10,13]}]}, storeyHeight:3.6,
  rooms:[sales,dispensary,consultation,stock,staff,washroom],
  links:[
    link("main_entry","sales","outside",0,{wall:"back",glass:"full"}),
    link("front_shutter","sales","outside",2.48,{wall:"back",kind:"roller",width:2.27,height:2.65}),
    link("pickup_hatch","sales","dispensary",-2.47,{kind:"open",state:"open",width:3.49,height:2.33}),
    link("staff_gate","sales","dispensary",.03,{kind:"open",state:"open",width:1.05}),
    link("privacy_door","sales","consultation",2.02),
    link("transfer","dispensary","stock",10.07), link("staff_door","stock","staff",10.09),
    link("back_door","stock","outside",3.57,{wall:"front"}), link("side_exit","staff","outside",9.67,{wall:"right"}),
    link("wc_door","staff","washroom",8.24),
  ],
  windows:[
    {id:"display",room:"sales",wall:"back",at:-2.62,w:2.9,h:1.54},
    {id:"privacy",room:"consultation",wall:"back",at:7.28,w:1.87,h:1.05},
    {id:"fanlight",room:"washroom",wall:"right",at:5.71,w:1.19,h:.83},
  ],
};
export const marks = Object.fromEntries([
  ...program.rooms.flatMap(r=>r.marks.map(([id,,,,info])=>[id,info.description])),
  ...program.links.map(d=>[d.id,"Entrance or barricade at "+d.id.replaceAll("_"," ")]),
  ...program.windows.map(w=>[w.id,"Board the "+w.id+" window"]),
]);

// Draw in local metres along one face. The lower back edge is the origin, +depth faces the customer.
function furniture(api, ctx, room, id, side, u, inset = .045) {
  const f = ctx.faces.find(f=>f.room === room && f.side === side);
  const parts = [], colliders = [], goods = [];
  const colors = resolvePalette(palette,ctx.world.city?.layout?.split("_")[0],ctx.seed);
  const box = (x,y,z,w,h,d,slot) => api.faceBox(f,u+x,y,inset+z,w,h,d,colors[slot]);
  const add = (...args) => parts.push(box(...args));
  const solid = (w,h,d) => {
    const {p,s} = box(0,h/2,d/2,w,h,d,"metal");
    colliders.push({p,s});
  };
  const finish = () => {
    const base = {tier:"base",room,at:api.onFace(f,u,0,inset)};
    ctx.add({...base,id,parts,colliders});
    if (goods.length) ctx.add({...base,id:id+"_goods",parts:goods});
  };
  return { add, box, solid, goods, finish, random:api.rng(api.hash32(ctx.seed+":"+id)) };
}

const bays = [
  ["sales","first_aid","left",1.74,2.15,"plastic_red"],
  ["sales","skin_care","left",3.97,2.12,"plastic_blue"],
  ["dispensary","dispense_a","front",-3.2,1.31,"car_9"],
  ["dispensary","dispense_b","front",-1.8,1.37,"plastic_green"],
  ["dispensary","dispense_c","left",10.82,1.62,"plastic_orange"],
];

function shelf(api,ctx,[room,id,side,u,w,tint]) {
  const {add,box,goods,solid,finish,random} = furniture(api,ctx,room,id,side,u);
  const rx = room === "dispensary" && side === "front";
  const bottom = rx ? .94 : .14, step = rx ? .25 : .32, count = rx ? 4 : 6;
  add(0,1,.025,w,2,.05,"glass_dark");
  add(0,bottom/2,.22,w-.08,bottom,.34,rx ? "metal_dark" : "steel_green");
  for (const end of [-1,1]) add(end*(w/2-.02),1.04,.225,.04,2.08,.35,"chrome");
  for (let i=0;i<count;i++) {
    const y = bottom+i*step;
    add(0,y+.018,.235,w-.08,.036,.37,"plastic_white");
    add(0,y+.018,.426,w-.08,.032,.012,tint);
    const n = Math.floor((w-.13)/(rx ? .133 : .191)), cell = (w-.13)/n;
    for (let j=0;j<n;j++) {
      if (random()<.09) continue;
      const x=(j-(n-1)/2)*cell, h=step*(.48+random()*.29), z=.27+random()*.026;
      const label = [tint,"plastic_orange","glass_shop","car_8","plastic_green"][(Math.floor(j/3)+i)%5];
      const wide=cell-.018;
      goods.push(box(x,y+.036+h/2,z,wide,h,.197,random()<.76 ? "paper" : "glass_shop"),
        box(x,y+.036+h*.32,z+.105,wide*.89,h*.27,.013,label));
    }
  }
  if (rx) for (let i=0;i<5;i++) for (const col of [-1,1]) {
    const x=col*w*.237, y=.117+i*.178, slide=i===3 && col===1 && id==="dispense_b" ? .16 : 0;
    add(x,y,.42+slide/2,w*.45,.158,.06+slide,"plastic_white");
    add(x,y,.47+slide,.22,.032,.04,"metal_dark");
    add(x-w*.13,y+.038,.457+slide,.059,.047,.014,tint);
  }
  add(0,2.045,.232,w-.08,.09,.364,tint);
  solid(w,2.09,.45);
  finish();
}

function collection(api,ctx) {
  const {add,solid,finish} = furniture(api,ctx,"sales","collection","front",-2.47,-.51);
  add(0,.485,.43,3.42,.97,.76,"steel_green");
  add(0,1.01,.43,3.48,.08,.86,"paper");
  for (const x of [-1.1,0,1.1]) {
    add(x,.51,.819,1.02,.71,.018,"car_9");
    for (const y of [.41,.61]) add(x,y,.837,.38,.032,.018,"glass_shop");
  }
  add(-.92,1.097,.45,.58,.094,.32,"plastic_black");
  add(-.92,1.224,.46,.05,.16,.065,"metal_dark");
  add(-.92,1.458,.46,.52,.308,.068,"plastic_black");
  add(-.92,1.458,.419,.466,.26,.014,"screen_on");
  for (let i=0;i<5;i++) {
    add(.44+i*.19,1.18,.34,.16,.26,.142,i===3 ? "tan" : "paper");
    add(.44+i*.19,1.221,.418,.12,.062,.014,"glass_shop");
  }
  solid(3.46,1.05,.86);
  finish();
}

function gate(api,ctx) {
  const {add,solid,finish} = furniture(api,ctx,"dispensary","half_leaf","right",8.06,.812);
  add(0,.535,.032,.95,.934,.064,"steel_green");
  add(0,.545,.076,.81,.76,.024,"car_9");
  add(0,1.025,.048,.98,.046,.098,"wood_light");
  for (const y of [.24,.82]) add(-.42,y,.099,.116,.08,.022,"chrome");
  add(.357,.794,.106,.087,.108,.036,"brass");
  solid(.96,1.05,.12);
  finish();
}

function vault(api,ctx) {
  const {add,solid,finish} = furniture(api,ctx,"dispensary","vault","front",-.26);
  add(0,.765,.336,1.1,1.53,.672,"metal_dark");
  add(0,.775,.694,.995,1.386,.044,"rubber");
  add(0,.775,.736,.926,1.32,.04,"metal");
  for (const y of [.35,1.2]) add(-.473,y,.779,.08,.17,.077,"chrome");
  add(.176,1.094,.771,.249,.354,.03,"plastic_black");
  add(.176,1.21,.792,.188,.052,.012,"screen_on");
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) add(.109+i*.067,.97+j*.069,.796,.044,.046,.02,"paper");
  add(.203,.73,.807,.049,.21,.102,"chrome");
  add(.052,.73,.886,.36,.046,.056,"plastic_black");
  solid(1.1,1.53,.88);
  finish();
}
function bench(api,ctx,room,side,u,inset,w,h,d) {
  const {add,solid,finish} = furniture(api,ctx,room,room+"_worktop",side,u,inset);
  add(0,h-.036,d/2,w,.072,d,room==="staff" ? "wood_light" : "paper");
  add(0,(h-.072)/2,d*.47,w-.08,h-.072,d-.1,"car_9");
  for (const x of [-w*.23,w*.23]) {
    add(x,h*.5,d-.04,w*.44,h*.74,.042,"glass_shop");
    add(x,h*.74,d,.2,.035,.038,"metal_dark");
  }
  solid(w,h,d);
  if (room==="staff") {
    add(.02,1.035,.35,.19,.27,.19,"chrome");
    add(.02,1.189,.35,.15,.038,.15,"plastic_black");
    add(-.115,1.054,.35,.08,.151,.062,"rubber");
    for (const x of [-.43,-.29]) add(x,.96,.36,.112,.12,.112,"paper");
  }
  finish();
}

function medicalSign(api,ctx,room,side,u,y,w) {
  const f=ctx.faces.find(f=>f.room===room && f.side===side);
  const slots=resolvePalette(palette,null,ctx.seed);
  const box=(x,v,z,a,b,d,slot)=>api.faceBox(f,u+x,y+v,z,a*w,b*w,d,slots[slot]);
  const parts=[box(0,0,.04,1,1,.08,"steel_green"),box(0,0,.091,.7,.21,.022,"paper")];
  for(const s of [-1,1]) parts.push(box(0,s*w*.2275,.091,.21,.245,.022,"paper"));
  api.markUsed(ctx.used,f.wall,u-w/2,u+w/2,y-w/2,y+w/2);
  ctx.add({id:"cross_"+room+"_"+side,tier:"base",room,wall:f.wall,at:api.onFace(f,u,y,0),parts});
}

function fittings(api,ctx,room) {
  // Backing volumes of adjoining, unfilmed rooms can also contribute faces. Use the inner wall only.
  const [[a,,b],[c,,d]]=ctx.world.rooms[room].box;
  const slots=resolvePalette(palette,null,ctx.seed);
  for (const f of ctx.faces.filter(f=>f.room===room)) {
    if (f.line < (f.along==="x" ? b : a) || f.line > (f.along==="x" ? d : c)) continue;
    const u=(f.s0+f.s1)/2;
    const parts=[];
    const add=(x,y,z,w,h,depth,color)=>parts.push(api.faceBox(f,x,y,z,w,h,depth,slots[color]));
    const trim=room==="staff" ? "wood_light" : room==="stock" ? "metal" : "car_9";
    add(u,3.26,.022,f.s1-f.s0-.34,.138,.076,trim);
    add(u,3.145,.02,f.s1-f.s0-.34,.036,.066,"glass_shop");
    for (const [x0,x1] of f.holes) {
      if (x1-x0>2) continue;
      const x=(x0+x1)/2;
      add(x,2.49,.042,.46,.224,.084,"plastic_white");
      parts.push(api.faceDecal(f,x,2.49,.096,.41,.176,"exit"));
    }
    ctx.add({id:"rail_"+room+"_"+f.side,room,tier:"base",wall:f.wall,at:api.onFace(f,u,3.26,0),parts});
  }
}

function dispensaryKit(api,ctx) {
  gate(api,ctx);
  vault(api,ctx);
  bench(api,ctx,"dispensary","left",10.56,1.16,2.1,.92,.84);
  medicalSign(api,ctx,"dispensary","front",-.26,2.08,.72);
}

function washKit(api,ctx) {
  const {add,finish}=furniture(api,ctx,"washroom","mirror","back",7.65,.018);
  add(0,1.527,.03,.89,.94,.06,"chrome");
  add(0,1.527,.067,.793,.839,.014,"glass_shop");
  add(0,1.035,.091,.88,.044,.182,"plastic_white");
  add(-.64,1.37,.092,.222,.366,.184,"plastic_white");
  add(-.64,1.37,.193,.072,.163,.018,"glass_dark");
  for (const y of [.62,.97]) add(-1.64,y,.055,.71,.044,.11,"chrome");
  add(-1.64,.782,.125,.47,.43,.03,"glass_shop");
  finish();
}

function firePoint(api,ctx,room,side,u) {
  const {add,finish}=furniture(api,ctx,room,"fire_"+room,side,u);
  add(0,1,.105,.19,.54,.21,"plastic_red");
  add(0,1.01,.216,.135,.185,.012,"paper");
  add(0,1.297,.099,.098,.054,.08,"metal_dark");
  add(-.035,1.337,.099,.216,.026,.042,"rubber");
  add(-.132,1.083,.098,.028,.48,.029,"rubber");
  add(0,1.637,.023,.251,.272,.046,"plastic_red");
  add(0,1.643,.056,.073,.15,.02,"paper");
  finish();
}

function streetDisplay(api,ctx) {
  const drum=furniture(api,ctx,"sales","shutter_guides","back",2.48,.03);
  for(const x of [-1.18,1.18]) drum.add(x,1.346,.051,.082,2.692,.102,"metal");
  drum.add(0,2.829,.108,2.525,.27,.216,"metal_dark");
  drum.add(0,2.815,.226,2.37,.088,.02,"metal");
  drum.finish();
  // Narrow endcap to identify the baby aisle even from the street door.
  const cap=furniture(api,ctx,"sales","nursery","front",2.22,5.1);
  cap.add(0,.64,.024,.73,1.28,.048,"glass_shop");
  cap.add(0,.62,.063,.595,.88,.03,"paper");
  cap.add(0,.58,.09,.232,.416,.024,"plastic_blue");
  cap.add(0,.816,.09,.264,.056,.024,"plastic_orange");
  cap.add(0,.897,.09,.098,.106,.024,"plastic_orange");
  for(const y of [.49,.59,.69]) cap.add(.066,y,.108,.072,.022,.012,"paper");
  cap.finish();
}

function roofHatch(api,ctx) {
  const hatch=furniture(api,ctx,"stock","roof_hatch","front",4.59,.05);
  hatch.add(0,3.393,.456,.95,.09,.912,"metal_dark");
  hatch.add(0,3.332,.456,.79,.032,.75,"metal");
  hatch.add(0,3.291,.692,.258,.05,.047,"plastic_yellow");
  hatch.finish();
}

export function dress(api,ctx) {
  for (const room of Object.keys(ctx.world.rooms)) {
    fittings(api,ctx,room);
    for (const bay of bays.filter(b=>b[0]===room)) shelf(api,ctx,bay);
    switch (room) {
      case "sales":
        streetDisplay(api,ctx);
        collection(api,ctx);
        medicalSign(api,ctx,room,"front",-2.47,2.653,.51);
        medicalSign(api,ctx,room,"left",1.82,2.49,.58);
        firePoint(api,ctx,room,"front",1.73);
        break;
      case "dispensary": dispensaryKit(api,ctx); break;
      case "consultation":
        bench(api,ctx,room,"front",7.25,.523,1.18,.76,.78);
        medicalSign(api,ctx,room,"right",2.68,1.68,.62);
        break;
      case "stock":
        roofHatch(api,ctx);
        bench(api,ctx,room,"right",11.53,.32,1.41,.84,.86);
        firePoint(api,ctx,room,"front",2.67);
        break;
      case "staff":
        bench(api,ctx,room,"front",8.24,.048,1.54,.9,.69);
        firePoint(api,ctx,room,"right",11.14);
        break;
      case "washroom": washKit(api,ctx); break;
    }
  }
}

const goods=bays.map(([,id])=>id+"_goods");

// Keep the door route and the two sides of the counter visually consistent across adjacent stages.
function disturbance({world,state}) {
  const block = state === "barricaded", add = [];
  const remove = block ? ["half_leaf"] : ["half_leaf", ...goods.filter(id=>!id.startsWith("first_aid"))];
  if (world.rooms.dispensary || world.rooms.sales) {
    const slots=resolvePalette(palette,null,1);
    const parts = [], colliders = [];
    const panel = (x,y,z,w,h,d,color) => {
      const p=[x,y,z],s=[w,h,d];
      parts.push({id:"gate_"+parts.length,k:"box",p,s,c:slots[color]});
      colliders.push({p,s});
    };
    if (block) {
      panel(.03,.53,7.51,.99,1.06,.08,"steel_green");
      for (const y of [.34,.86,1.48]) panel(.03,y,7.35,1.34,.133,.08,"wood_light");
      for (const y of [1.41,1.87,2.23]) panel(-2.47,y,7.34,3.62,.18,.076,"wood");
    } else {
      panel(-.23,.04,8.24,.944,.08,.915,"steel_green");
      panel(-.23,.095,8.24,.808,.03,.76,"car_9");
    }
    add.push({id:"displaced_gate",type:"dressing",cut:"keep",parts,colliders});
  }
  return {remove,add};
}
export const states = {
  clean:{},
  abandoned:{remove:["skin_care_goods"]},
  looted:{remove:goods},
  barricaded:disturbance,
  overrun:disturbance,
};
