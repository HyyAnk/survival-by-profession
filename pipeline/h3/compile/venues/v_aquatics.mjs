import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id:"v_aquatics", author:"codex-aquatics", status:"review", version:1,
  types:["aquatics"], sites:["BEL-aquatics"],
  research:[
    "Bellhaven's fictional meet campus uses the dimensions and circulation in the E047 production design brief.",
    "The long course is 50 m by 20 m. Eight 2.5 m lanes terminate at the west starting blocks.",
    "Four metres of deck separate the ends from the changing-room and diving-hall walls.",
    "The 20 m public foyer has a staff desk behind glazing and a suspended clock visible from both sides.",
    "An independent team drop-off skirts the west facade. A retaining wall conceals the bend.",
    "The changing room under the west stand has benches, vented lockers and a low window at lane four.",
    "The laundry has a dry linen cabinet, folding table and wheeled hamper beside a door to the service passage.",
    "The service passage links the dry stores and stair to a delivery yard behind the stands.",
    "The detached coach shed has six yard windows, a staff booth and stacked clean linen.",
    "A 50 m glazed walk runs beside six banks of seats. The narrow yard turn is next to the wide spectator doors.",
    "An upper timing office is reached by a separate stair behind the changing wing.",
    "The diving basin has stepped platforms. The adjoining plant room contains filters and service pipework.",
  ],
};

export const marks = {};
const rooms=[], links=[], windows=[];
export const program = {
  floors:2, storeyHeight:4.8, rooms, links, windows,
  site:{buildings:[{id:"centre",rect:[-52,0,43,48]},{id:"annex",rect:[-29,54,-11,64]}]},
  verticalLinks:[{id:"timing_stairs",kind:"stairs",between:["stair","landing"]}],
};
function room(id,rect,terms,kind="room",floor=0) {
  const words=terms.split("|");
  rooms.push({id,rect,words,name:words[0],kind,floor,row:"back",marks:[],components:[],furnish:false,
    ...(kind==="grounds"?{outdoor:true}:{building:id==="shelter"?"annex":"centre"})});
}
room("lobby",[-10,0,10,9],"pool dispatch|dispatch booth|reception|clock lobby|timing desk|entrance foyer");
room("gate",[-40,-5,-10,9],"bayfront gate|team lane|coach drop off|entrance gate|team entrance|bus lane","grounds");
room("pool",[-29,9,29,37],"competition pool|main pool|race pool|swimming hall|starting blocks|pool deck|lane four","hall");
room("change",[-41,15,-29,28],"team room|changing rooms|locker room|team lockers|changing room|dressing room");
room("towels",[-41,28,-29,37],"towel room|laundry|linen room|wash room|folding tables|wash hall");
room("service",[-52,9,-41,48],"service hall|service passage|service corridor|dry stores|return rail|maintenance hall","corridor");
room("gallery",[-29,37,29,48],"east gallery|stands|spectator seating|commentary booth|glass gallery|grandstand|bleachers","hall");
room("yard",[-52,48,-11,54],"delivery yard|loading court|back yard|service court|coach yard|yard ramp","grounds");
room("shelter",[-29,54,-11,64],"coach shed|shed office|bus shed|coach house|linen store|yard office");
room("dive",[29,9,43,37],"diving pool|diving well|diving hall|diving towers|diving boards|platform pool","hall");
room("plant",[29,0,43,9],"plant room|filter room|pump room|pool plant|mechanical room|water treatment");
for (const floor of [0,1]) room(floor?"landing":"stair",[-35,37,-29,48],
  (floor?"upper":"lower")+" stair|fire stair|stairwell|west stair|stair landing|staircase","stair_core",floor);
room("timing",[-41,37,-35,48],"timing room|officials office|timekeepers|timing suite|judges room|meet office","room",1);

const byId=new Map(rooms.map(r=>[r.id,r]));
function door(id,a,b,at,width=1.15,wall) {
  links.push({id,between:[a,b],at,width,kind:width>=1.6?"double":"hinged",height:2.24,state:"closed",...(wall?{wall}:{})});
}
door("public_entry","lobby","outside",0,2.4,"back");
door("main_gate","gate","outside",3,4.8,"left");
door("booth","lobby","gate",3);
door("pool_door","pool","lobby",7,2.4);
door("team_door","change","pool",18.2,2);
door("change_wash","change","towels",-34);
door("wash_door","towels","service",34,1.35);
door("return_gate","service","yard",-45,1.4);
door("yard_exit","gallery","yard",-25,.96);
door("stand_exit","gallery","yard",-22,2.5);
door("office_glass","shelter","yard",-12.5);
door("tower_entry","pool","dive",11,1.9);
door("plant_access","dive","plant",39);
door("gallery_access","pool","gallery",27,1.8);
door("stairs_entry","gallery","stair",45);
door("timing_entry","landing","timing",47.23,1);
for(const [id,wall,locations] of [["shelter","back",[-27,-24.6,-22.2,-19.8,-17.4,-15]],["lobby","back",[-7,-4,4,7]],["timing","left",[40,43]],["plant","back",[32,35]]])
  for(const at of locations) windows.push({id:id+"_pane_"+windows.length,room:id,at,w:1.9,h:1.45,wall});

const points={
  gate:{clock:[-11.6,5],curb:[-20,1.1],ramp:[-32,4]},
  lobby:{desk:[-3,5.45],window:[.5,7.9],threshold:[-8.8,3]},
  pool:{edge:[-26.6,21.75],wall:[-27.8,24.3],clock_face:[-6,10.7]},
  change:{bench:[-35,21],lockers:[-37,16.5],tiles:[-32,21.75]},
  towels:{cabinet:[-38.5,29.7],table:[-35,32],cart:[-31.9,33.6]},
  service:{rail:[-46,22],steps:[-45,20],stores:[-49.5,36]},
  gallery:{fifteen:[-10,45],halfway:[0,45],booth_end:[25,45],steps_end:[.6,43.7]},
  shelter:{window:[-22,55.1],linen:[-26,61.7],desk:[-15,60.5],slope:[-12.5,55.4]},
  dive:{ladder:[31,13]},plant:{filters:[35,2]},timing:{scores:[-38,39]},yard:{rendezvous:[-32,51]},
};
for(const [id,pointsInRoom] of Object.entries(points)) {
  const r=byId.get(id),[a,b,c,d]=r.rect;
  for(const [key,[x,z]] of Object.entries(pointsInRoom)) {
    const name=id+"_"+key;
    marks[name]=r.name+" · "+key.replaceAll("_"," ");
    r.marks.push([name,"point",(x-a)/(c-a),(z-b)/(d-b),{description:marks[name]}]);
  }
}

// Both the review plan and the episode use these same world-space dimensions.
const color=resolvePalette(palette,"BEL",322);
function group(id,setFeature) {
  return {type:"dressing",id,cut:"keep",parts:[],colliders:[],...(setFeature?{setFeature}:{})};
}
function box(g,x,y,z,w,h,d,key,solid=false) {
  const p=[x,y,z],s=[w,h,d];
  g.parts.push({id:g.id+"_"+g.parts.length,k:"box",p,s,c:color[key]});
  if(solid) g.colliders.push({p,s});
}
function pane(id,x,y,z,width,height,wall="back",feature="glazing",mullions=0) {
  return {id,type:"window_frame",pos:[x,y,z],width,height,wall,clear:true,mullions,depth:.1,setFeature:feature};
}
function table(g,x,z,w=2.8) {
  for(const dx of [-1,1]) box(g,x+dx*(w/2-.15),.4,z,.09,.8,.77,"metal_dark");
  box(g,x,.845,z,w,.09,.98,"wood_light",true);
  g.colliders.push({p:[x,.4,z],s:[w,.8,.96]});
}
function office(g,x,z) {
  table(g,x,z);
  box(g,x,.97,z,.38,.16,.22,"metal_dark");
  box(g,x,1.34,z,1.16,.62,.13,"screen_off");
  box(g,x,1.34,z+.08,1.07,.53,.028,"screen_on");
  for(let i=0;i<5;i++) box(g,x-.32+i*.16,1.33,z+.106,.076,.16+.055*i,.014,"car_2");
  box(g,x,.916,z+.32,.67,.05,.2,"rubber");
  box(g,x-.98,.91,z,.37,.032,.28,"paper");
}
function linens(g,x,z,n) {
  for(let i=0;i<n;i++) {
    box(g,x+i*.79,.98,z,.74,1.96,.64,"metal_dark",true);
    const front=z<30?1:-1;
    for(let j=0;j<4;j++) for(let k=0;k<3;k++)
      box(g,x+i*.79,.18+j*.45+k*.115,z+front*.1,.64-k*.025,.105,.55,["paper","glass_clear","car_2"][(i+j)%3]);
  }
}
function fitRoom(id,{builtInStair=false}={}) {
  const g=group("aquatics_"+id);
  if(id==="change") {
    for(let i=0;i<17;i++) {
      const x=-40.35+i*.64;
      box(g,x,1,15.5,.62,2,.65,"metal_dark",true);
      box(g,x,1.04,15.85,.54,1.83,.04,i%4===0?"car_2":"plastic_blue");
      box(g,x+.17,1.07,15.898,.048,.18,.04,"chrome");
      for(let j=0;j<3;j++) box(g,x,1.69+j*.057,15.885,.34,.023,.017,"car_11");
    }
    for(const z of [20,24]) {
      for(const x of [-38,-34]) box(g,x,.22,z,.16,.44,.47,"metal_dark");
      box(g,-36,.49,z,5,.1,.59,"wood_light",true);
      box(g,-37,.61,z,.64,.13,.46,"paper");
    }
  } else if(id==="towels") {
    linens(g,-40.2,28.53,5);
    table(g,-35,31);
    for(let j=0;j<4;j++) box(g,-35.8,.96+j*.115,31,.79,.11,.54,j%2?"paper":"glass_clear");
    for(const x of [-31.1,-30.1]) for(const z of [33.35,34.05]) box(g,x,.095,z,.11,.19,.17,"rubber");
    box(g,-30.6,.56,33.7,1.25,.74,.86,"chrome",true);
    box(g,-30.6,.96,33.7,1.33,.06,.92,"car_2");
    box(g,-30.6,1.08,33.7,1.13,.18,.75,"paper");
  } else if(id==="service") {
    linens(g,-50.7,39,4);
    if(!builtInStair) for(let i=0;i<11;i++) {
      const z=21+i*.34;
      box(g,-44.45,.085*(i+1),z,2.2,.17*(i+1),.335,"concrete",true);
      box(g,-45.4,1.06+.17*i,z,.1,.08,.335,"chrome");
      box(g,-45.4,.595+.17*i,z,.068,.85,.068,"metal_dark");
      if(i<10) box(g,-45.4,1.145+.17*i,z+.17,.074,.18,.07,"chrome");
    }
    for(let i=0;i<8;i++) box(g,-51.42,1.12,11+i*3.6,.38,2.24,2.9,i%2?"car_9":"metal",true);
    box(g,-44.45,.935,26.7,2.22,1.87,4.25,"concrete",true);
  } else if(id==="shelter") {
    linens(g,-28.25,63.4,8);
    office(g,-15,59.4);
    box(g,-18,1.38,60.89,.13,2.76,5.52,"wall_a",true);
    box(g,-15.6,.42,58,4.88,.84,.14,"car_2",true);
  } else if(id==="lobby") {
    office(g,-3,6.5);
    box(g,-2,.48,4.5,9,.96,.16,"car_2",true);
    for(let i=0;i<5;i++) box(g,3+i*1.15,.26,1.2,.95,.52,.74,"car_2",true);
  } else if(id==="timing") office(g,-38,40);
  else if(id==="plant") {
    for(const x of [31,34,37,40]) {
      box(g,x,1.2,4,2,2.4,1.6,"car_9",true);
      for(const y of [.35,2.05]) box(g,x,y,4,2.12,.09,1.76,"chrome");
      box(g,x,2.86,4,.22,.92,.22,"metal");
    }
    box(g,35.5,3.45,4,10.2,.26,.26,"plastic_blue");
  } else if(id==="dive") {
    box(g,36,.022,24,11,.04,15,"water",true);
    for(let i=0;i<3;i++) {
      const x=32+i*3.4,h=1.4+i*1.25;
      box(g,x,h/2,15,.72,h,.9,"concrete",true);
      box(g,x,h+.09,16.3,1.55,.18,3.68,"car_2");
    }
  } else if(id==="yard") {
    for(let i=0;i<9;i++) box(g,-48+i*2,.04,50,.95,.06,.12,"line");
  }
  return g;
}

function lanes(depth) {
  const groups=[];
  for(let i=0;i<8;i++) {
    const g=group("bayfront_lane_"+(i+1),"lanes"), z=14.25+i*2.5;
    const accent=i===3?"plastic_yellow":"plastic_blue";
    box(g,0,depth,z,46,.022,.23,"car_11");
    for(const x of [-23,23]) box(g,x,depth+.024,z,.26,.02,1.2,"car_11");
    box(g,-25.58,.29,z,.52,.58,.55,"chrome",true);
    box(g,-25.58,.64,z,.83,.12,.81,accent);
    // The fourth block is also marked by a raised three-stroke numeral.
    if(i===3) {
      box(g,-25.855,.355,z+.11,.02,.35,.05,"car_11");
      box(g,-25.855,.305,z-.035,.02,.05,.24,"car_11");
      box(g,-25.855,.41,z-.13,.02,.16,.05,"car_11");
    }
    for(const line of i===7?[z-1.25,z+1.25]:[z-1.25]) {
      for(let j=0;j<50;j++) box(g,j-24.5,.035,line,.96,.085,.095,
        j<5||j>=45?"plastic_red":j%2?"paper":i===3||i===4?"plastic_yellow":"plastic_blue");
    }
    groups.push(g);
  }
  return groups;
}

function seats() {
  return Array.from({length:6},(_,i)=>{
    const g=group("stand_bay_"+i,"stands"), x=-25+(i+.5)*50/6;
    for(let row=0;row<5;row++) {
      const z=37.8+row*.92,h=.23+row*.33;
      box(g,x,h/2,z,7.12,h,.91,"concrete",true);
      for(let seat=0;seat<10;seat++) {
        const u=x+(seat-4.5)*.68,c=(row+seat)%7?"plastic_blue":"car_2";
        box(g,u,h+.18,z,.11,.36,.22,"metal_dark");
        box(g,u,h+.41,z,.53,.1,.47,c);
        box(g,u,h+.64,z+.28,.52,.55,.085,c);
      }
    }
    return g;
  });
}
function gallery() {
  const g=group("commentary");
  for(const x of [-10,0,25]) {
    box(g,x,.033,45.52,.14,.024,4.47,x===0?"plastic_yellow":"paper");
    box(g,x,1.62,43.06,.19,3.24,.09,x===0?"plastic_yellow":"car_2");
  }
  // Perpendicular return leaves a 1.26 m pocket at the narrow door.
  box(g,-25.6,1.14,46.65,2.7,2.28,.16,"car_2",true);
  box(g,26.8,.51,43.25,3.55,1.02,.2,"metal",true);
  office(g,26.56,41.7);
  return [g,...seats(),pane("stand_glass",0,1.62,43,50,3.24,"back","glazing",23),
    pane("commentary_glass",26.8,1.93,43.25,3.55,1.82)];
}
function gate() {
  const g=group("team_lane");
  box(g,-25,-.10,2,30,.18,14,"asphalt");
  box(g,-10,-.34,2,140,.39,110,"sidewalk");
  for(let i=0;i<18;i++) {
    const h=6+i*7%12;
    box(g,-57+i*5.2,h/2,-14-i%3*2,5,h,9,i%2?"wall_b":"wall_c");
    for(let j=0;j<h-2;j+=3) box(g,-57+i*5.2,j+1.6,-9.42-i%3*2,4.7,1.28,.1,"glass_dark");
  }
  for(let i=0;i<10;i++) box(g,-47,3+i%3, -11+i*4.5,8,6+2*(i%3),4.37,i%2?"wall_b":"wall_a");
  for(let i=0;i<10;i++) box(g,-37+i*2.66,.018,5.6,1.55,.024,.14,"plastic_yellow");
  box(g,-33,1.56,8.8,13,3.12,.3,"wall_a");
  box(g,-35.3,.95,6.3,.64,1.9,.55,"metal_dark");
  box(g,-35.3,1.64,5.99,.48,.32,.034,"light_amber");
  box(g,-26,.09,.3,24,.18,.41,"concrete",true);
  for(let j=0;j<11;j++) box(g,-36+j*2.2,.02,-2,1.1,.022,.13,"line");
  box(g,-31,1.68,1.18,9,3.36,.28,"wall_b",true);
  for(const x of [-35.4,-29,-20,-14]) {
    box(g,x,1.7,7,.26,3.4,.26,"metal",true);
    box(g,x,1.1,7,.3,.2,.3,"plastic_yellow");
  }
  box(g,-24.7,3.52,7,22,.24,1.84,"car_2");
  for(let i=0;i<12;i++) box(g,-39.94,1.12,5.68+i*.26,.14,2.24,.08,"metal_dark",true);
  return [g,{id:"team_ramp",type:"ramp",from:[-26,.04,3.9],to:[-37,1.1,3.9],width:4.3,setFeature:"ramp"}];
}
function clock(minutes=45) {
  const g=group("lobby_clock");
  box(g,-6,1.4,5.6,.13,2.8,.13,"metal_dark",true);
  box(g,-6,2.88,5.6,1.39,1.39,.21,"car_11");
  for(const sign of [-1,1]) {
    box(g,-6,2.88,5.6+sign*.13,1.23,1.23,.04,"paper");
    for(let i=0;i<12;i++) {
      const a=Math.PI*i/6;
      box(g,-6+.51*Math.sin(a),2.88+.51*Math.cos(a),5.6+sign*.17,.052,.065,.023,"metal_dark");
    }
    for(const [angle,n,ink,offset] of [[minutes*Math.PI/30,10,"car_11",.186],[(4+minutes/60)*Math.PI/6,7,"car_1",.221]]) {
      const dx=Math.sin(angle), dy=Math.cos(angle), step=.044*Math.max(Math.abs(dx),Math.abs(dy));
      for(let j=0;j<n;j++) box(g,-6+sign*j*.044*dx,2.88+j*.044*dy,5.6+sign*offset,step-.001,step-.001,.023,ink);
    }
  }
  return g;
}
function pool(scene) {
  const g=group("race_deck");
  for(const z of [11,35]) box(g,0,-.12,z,58,.24,4,"glass_clear");
  for(const x of [-27,27]) box(g,x,-.12,23,4,.24,20,"glass_clear");
  for(const z of [12.8,33.2]) box(g,0,.02,z,50,.034,.22,"chrome");
  for(const x of [-24,-16,-8,0,8,16,24]) {
    box(g,x,6.8,23,.25,.36,27.8,"metal");
    for(const z of [9.3,36.7]) box(g,x,3.3,z,.31,6.6,.33,"car_2");
  }
  const tray=group("medal_tray");
  if(scene>=7) {
    box(tray,-24.1,-1.99,21.75,.46,.051,.32,"chrome");
    box(tray,-23.6,-1.99,21.87,.13,.055,.13,"brass");
    box(tray,-23.3,-.022,21.74,.24,.14,.19,"plastic_yellow");
  } else {
    table(tray,-27.1,19.3,1.45);
    box(tray,-27.1,.925,19.3,.84,.065,.44,"chrome");
    for(let i=-1;i<=1;i++) box(tray,-27.1+i*.22,.98,19.3,.13,.04,.13,["metal","brass","rust"][i+1]);
  }
  return [g,tray,...lanes(-2.02),{id:"competition_water",type:"water_surface",pos:[0,-.055,23],size:[50,20],
    depth:2,bedColor:color.glass_clear,opacity:.71,rim:true,rimWidth:.1,flow:[.006,.002],setFeature:"water"}];
}

export function dress(api,ctx) {
  for(const id of Object.keys(ctx.world.rooms)) {
    if(!byId.has(id)) continue;
    const groups=id==="pool"?lanes(.061):id==="gallery"?gallery():id==="gate"?gate():[fitRoom(id)];
    if(id==="lobby") groups.push(clock());
    if(id==="dive") groups.push({id:"dive_water",type:"water_surface",pos:[36,.075,24],size:[11,15],depth:4,opacity:.85});
    if(id==="pool") groups.push({id:"meet_water",type:"water_surface",pos:[0,.035,23],size:[50,20],depth:2,opacity:.8});
    for(const model of groups) {
      const at=model.parts?.[0]?.p??model.pos??model.from;
      if(!at) continue;
      const data=model.parts?{parts:model.parts,colliders:model.colliders}:{kit:model};
      ctx.add({id:model.id,tier:"base",room:id,at,...data});
    }
  }
}
function wear({world,state}) {
  const add=[];
  for(const id of Object.keys(world.rooms)) {
    const r=byId.get(id);
    if(!r||r.outdoor||id==="pool") continue;
    const [a,b]=r.rect,g=group("wear_"+id);
    for(let i=0;i<5;i++) g.parts.push({id:g.id+i,k:"decal",n:"y",p:[a+1+i*.57,.026,b+1+i*.49],
      t:state==="overrun"?"stain":state==="looted"?"paper":"scuff",s:[.42,.37],v:i%4,r:i*.8});
    add.push(g);
  }
  return {add,remove:[]};
}
export const states={clean:{},abandoned:wear,looted:wear,barricaded:{},overrun:wear};

const views={
  gate:[[[-15,3.1,4.6],[-34,1.4,3.3],56],[[-13,2.1,-3.1],[-6,2.5,5.6],41]],
  lobby:[[[-8,2.4,1.7],[-2,1.4,7.45],57],[[-1.55,1.74,7.92],[-3,1.27,6.51],57]],
  pool:[[[-28,5.7,11],[1,.5,24],52],[[-27.6,1.8,21.75],[-18,.1,21.75],51]],
  change:[[[-40,2.4,26],[-34,1,17],59],[[-35.7,1.56,21.4],[-26,1.2,21.75],47]],
  towels:[[[-34.9,2.18,35.9],[-38,1,29.8],54],[[-30,1.9,35],[-37,1.1,30],60]],
  service:[[[-42,2.1,15],[-46,1.26,24],55],[[-48,1.6,26],[-44.5,1.1,21.5],56]],
  gallery:[[[-23,2.1,45.65],[0,1.5,39.2],56],[[-17.1,2.23,43.6],[-24.5,1.4,47.5],55]],
  shelter:[[[-27.8,2.4,61.6],[-16,1.36,56.2],58],[[-15.6,1.83,61.4],[-21,1.4,54],58]],
};
const exits={
  main_gate:["left",3,4.8,"open"],booth:["left",3,1.25],pool_door:["back",7,2.4,"double"],
  team_door:["right",18.2,2,"double"],wash_door:["left",34,1.35],return_gate:["front",-45,1.4],
  yard_exit:["front",-25,.96],stand_exit:["front",-22,2.5,"double"],office_glass:["back",-12.5,1.15],
};
function episodeLayout(layout,id) {
  const [a,b,c,d]=byId.get(id).rect;
  const zones=layout.zones.map(z=>({...z,at:[(a+c)/2,(b+d)/2],size:[c-a,d-b],h:id==="pool"?7.3:4.6,
    plan:true,openSide:"none",furnish:false,outdoor:id==="gate"}));
  const doors=layout.doors.map(dr=>{
    const [wall,at,width,kind=dr.kind]=exits[dr.id];
    return {...dr,wall,at,width,kind};
  });
  const marks=layout.marks.map(m=>{
    if(exits[m.id]) return {...m,side:exits[m.id][0]};
    const pos=points[id][m.id]??Object.values(points[id])[0];
    return {...m,name:"position",pos,kind:m.kind==="zone"?"zone":"point"};
  });
  return {...layout,zones,doors,marks,outdoor:id==="gate",category:"aquatics"};
}
function buildRoom(set,id,scene) {
  const {world}=set;
  if(id==="gate") world.prefabs=world.prefabs.filter(p=>p.id==="main_gate");
  const models=world.prefabs;
  const discard=(...ids)=>{
    for(let i=models.length-1;i>=0;i--) if(ids.includes(models[i].id)) models.splice(i,1);
  };
  discard("set_clock");
  // Undo the generic street window and its opening before adding the scripted glazing.
  const autoWindow=models.find(p=>p.id==="street_window_"+id);
  if(autoWindow) {
    const wall=models.find(p=>p.id===autoWindow.on);
    if(wall) wall.openings=(wall.openings??[]).filter(o=>o.y!==.9);
    discard(autoWindow.id);
  }
  const height=id==="pool"?7.3:4.6;
  for(const p of models) {
    if(p.id?.startsWith("wall_"+id+"_")) { p.pos[1]=height/2+.015; p.size[1]=height; }
    if(p.id==="ceil_"+id) p.pos[1]=height+.03;
    if(p.id?.startsWith("lamp_"+id+"_")) p.pos[1]=height-.04;
    if(p.type==="gym_double_doors") { p.setFeature="double"; p.hideSilhouettes=true; }
  }
  const add=(...prefabs)=>{
    for(const p of prefabs) {
      if(p.parts&&!p.parts.length) continue;
      p.pos??=p.parts?.[0]?.p??p.from;
      models.push(p);
    }
  };
  add(fitRoom(id,{builtInStair:true}));
  if(id==="service") add({id:"return_stairs",type:"stairs",from:[-44.45,0,20.83],to:[-44.45,1.87,24.57],
    width:2.2,steps:11,setFeature:"stairs"});
  if(id==="towels"||id==="service"||id==="gallery") {
    const beyond=group("exit_landing");
    if(id==="towels") {
      box(beyond,-46.5,-.13,34,11,.26,11,"concrete");
      box(beyond,-51.8,2.3,34,.25,4.6,11,"car_9");
      box(beyond,-46.5,2.3,28.6,11,4.6,.22,"wall_b");
    } else {
      box(beyond,-32,-.14,51,42,.28,6,"concrete");
      box(beyond,-32,2.2,54,42,4.4,.18,"wall_a");
      for(let j=0;j<6;j++) box(beyond,-27+j*2.4,1.78,53.88,1.94,1.75,.04,"glass_dark");
    }
    add(beyond);
  }
  if(id==="gate") {
    add(...gate(),clock(scene===4?26:45),pane("foyer_entry",-10,1.95,4.5,8.7,3.9,"left","glazing",4));
    const facade=group("gate_facade");
    box(facade,-5,4.18,4.5,10,.36,9,"car_2");
    box(facade,-5,-.125,4.5,10,.25,9,"glass_clear");
    box(facade,-.18,2,4.5,.36,4,9,"wall_a");
    box(facade,-5,2,9,10,4,.15,"car_2");
    box(facade,1,3.5,11,24,7,.4,"wall_b");
    add(fitRoom("lobby"));
    add(facade);
  }
  if(["pool","change","lobby","gallery"].includes(id)) {
    discard("floor_pool");
    add(...pool(scene));
    if(id!=="pool") {
      add({id:"natorium_roof",type:"ceiling_plane",pos:[0,7.36,23],size:[58,28]});
      const surround=group("pool_surround");
      if(id!=="change") box(surround,-29,3.55,23,.18,7.1,28,"wall_a");
      box(surround,29,3.55,23,.18,7.1,28,"wall_b");
      if(id!=="lobby") box(surround,0,3.55,9,58,7.1,.16,"wall_a");
      else for(const x of [-19.5,19.5]) box(surround,x,3.6,9,19,7.2,.2,"wall_a");
      if(id!=="gallery") {
        box(surround,0,3.6,48,58,7.2,.24,"car_2");
        box(surround,0,-.15,42.5,58,.3,11,"concrete");
        box(surround,0,7.15,42.5,58,.18,11,"metal");
      }
      add(surround);
    }
    if(id==="lobby") {
      discard("wall_lobby_front");
      const edge=group("lobby_lintel");
      box(edge,0,4.17,9,20,.74,.2,"wall_b");
      add(edge);
      add(clock(0),pane("dispatch_glass",0,1.9,9,20,3.8,"front","glazing",7),
        pane("counter_glass",-2,1.92,4.5,9,1.92,"back","glazing",2),{id:"dome",type:"cctv_dome",pos:[-6,3.74,5.6]});
    }
    if(id==="change") {
      const wall=models.find(p=>p.id==="wall_change_right");
      (wall.openings??=[]).push({x:wall.pos[2]-21.75,y:.67,w:4.2,h:1.72});
      add(pane("lane_four_window",-29,1.545,21.75,4.2,1.72,"right","windows"));
    }
    if(id==="pool"||id==="gallery") {
      discard("wall_pool_front","wall_gallery_back");
      add(...gallery());
      if(id==="pool") {
        discard("wall_pool_back");
        add(clock(scene===3?2:45),pane("foyer_glass",-2.13,1.9,9,15.74,3.8,"front","glazing",6),
          pane("foyer_return",9.14,1.9,9,1.72,3.8,"front"),fitRoom("lobby"));
        const wall=group("north_end");
        for(const x of [-19.5,19.5]) box(wall,x,3.6,9,19,7.2,.2,"wall_a",true);
        box(wall,0,5.55,9,20,3.5,.21,"wall_b");
        box(wall,0,2,0,20,4,.21,"wall_a");
        box(wall,0,-.095,4.5,20,.19,9,"glass_clear");
        box(wall,0,-.16,42.5,58,.32,11,"wall_b");
        box(wall,0,3.55,48,58,7.1,.2,"car_2");
        box(wall,0,7.15,42.5,58,.18,11,"metal");
        for(const x of [-29,29]) box(wall,x,3.56,42.5,.2,7.12,11,"wall_b");
        add(wall);
      }
    } else add(...seats());
  }
  if(id==="shelter") {
    const wall=models.find(p=>p.id==="wall_shelter_back");
    for(const w of windows.filter(w=>w.room==="shelter")) {
      (wall.openings??=[]).push({x:w.at-wall.pos[0],y:.89,w:w.w,h:1.75});
      add(pane(w.id,w.at,1.78,54,w.w,1.75,"back","windows"));
    }
    add(pane("office_partition",-15.6,1.82,58,4.86,1.96,"back","glazing",2),
      {id:"shed_ramp",type:"ramp",from:[-12.5,.015,54],to:[-12.5,-.8,48],width:2.5,setFeature:"ramp"},
      ...seats(),pane("stand_glass",0,1.62,43,50,3.24,"back","glazing",23));
    const yard=group("yard_deck");
    box(yard,-21,-.22,51,14.5,.42,6,"concrete");
    box(yard,-14.1,.98,51,.21,1.96,5.9,"wall_b",true);
    box(yard,0,-.16,42.5,58,.32,11,"wall_b");
    box(yard,0,3.8,36.8,58,7.6,.32,"car_2");
    box(yard,0,5.1,42.5,58,.28,11,"metal");
    for(let i=0;i<=6;i++) box(yard,-25+i*50/6,2.5,47.76,.28,5,.28,"metal");
    add(yard);
  }
}

export function filmSet({place,scene,layout}) {
  const room=rooms.find(r=>r.name===place);
  if(!room||!views[room.id]) return null;
  const id=room.id;
  return {layout:episodeLayout(layout,id),build:set=>buildRoom(set,id,scene),
    views:views[id].map(([eye,target,fov])=>({eye,target,fov}))};
}
